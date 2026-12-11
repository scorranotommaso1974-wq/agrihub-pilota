import { NextRequest, NextResponse } from "next/server";

const ALLOWED_VOICES = new Set([
  "Aoede",
  "Orus",
  "Leda",
  "Kore",
  "Puck",
  "Charon",
  "Fenrir",
  "Zephyr",
]);

const LANG_DIRECTIVES: Record<string, string> = {
  "it-IT":
    "Leggi ad alta voce in italiano naturale, caldo, espressivo e ben scandito come una guida culturale salentina:",
  "en-GB":
    "Read aloud in warm, natural, expressive British English like an enthusiastic heritage guide:",
  "es-ES":
    "Lee en voz alta en español de España natural, cálido y expresivo como un guía cultural:",
};

const audioCache = new Map<string, Buffer>();
const rateBuckets = new Map<string, { start: number; count: number }>();
const MAX_REQ_PER_HOUR = 600; // Dimensionato per intere classi dallo stesso IP scolastico
const MAX_CACHED_CLIPS = 250;

function checkRateLimit(key: string): boolean {
  const now = Date.now();
  const windowMs = 60 * 60 * 1000;
  const rec = rateBuckets.get(key);
  if (!rec || now - rec.start > windowMs) {
    rateBuckets.set(key, { start: now, count: 1 });
    return true;
  }
  if (rec.count >= MAX_REQ_PER_HOUR) return false;
  rec.count += 1;
  return true;
}

function ensureWavBuffer(rawBuf: Buffer, sampleRate = 24000): Buffer {
  if (
    rawBuf.length >= 12 &&
    rawBuf.toString("ascii", 0, 4) === "RIFF" &&
    rawBuf.toString("ascii", 8, 12) === "WAVE"
  ) {
    return rawBuf;
  }
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
  const blockAlign = numChannels * (bitsPerSample / 8);
  const dataSize = rawBuf.length;
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write("data", 36);
  header.writeUInt32LE(dataSize, 40);
  return Buffer.concat([header, rawBuf]);
}

async function callGeminiTtsModel(
  apiKey: string,
  model: string,
  promptText: string,
  voice: string
): Promise<{ wav: Buffer } | { error: string; status: number }> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [
        {
          role: "user",
          parts: [{ text: promptText }],
        },
      ],
      generationConfig: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: voice },
          },
        },
      },
    }),
  });

  const data = (await res.json()) as {
    error?: { message?: string };
    candidates?: Array<{
      content?: {
        parts?: Array<{
          inlineData?: { data?: string; mimeType?: string };
        }>;
      };
    }>;
  };

  if (!res.ok) {
    return {
      error: data?.error?.message || `Gemini TTS HTTP ${res.status}`,
      status: res.status,
    };
  }

  const parts = data?.candidates?.[0]?.content?.parts ?? [];
  const audioPart = parts.find((p) => p.inlineData?.data);
  if (!audioPart?.inlineData?.data) {
    return { error: "Nessun flusso audio dal modello TTS", status: 502 };
  }

  const rawBuf = Buffer.from(audioPart.inlineData.data, "base64");
  const mime = String(audioPart.inlineData.mimeType || "");
  const rateMatch = mime.match(/rate=(\d+)/i);
  const sampleRate = rateMatch ? parseInt(rateMatch[1], 10) : 24000;
  return { wav: ensureWavBuffer(rawBuf, sampleRate) };
}

export async function GET() {
  return NextResponse.json({
    ok: true,
    configured: Boolean(process.env.GEMINI_API_KEY),
    cachedClips: audioCache.size,
  });
}

export async function POST(req: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY || "";
  if (!apiKey) {
    return NextResponse.json(
      { error: "GEMINI_API_KEY non configurata su Vercel." },
      { status: 503 }
    );
  }

  try {
    const body = (await req.json()) as {
      text?: string;
      voice?: string;
      lang?: string;
      style?: string;
    };
    const text = String(body.text || "").trim().slice(0, 900);
    if (!text) {
      return NextResponse.json({ error: "Testo vuoto." }, { status: 400 });
    }

    const voice =
      body.voice && ALLOWED_VOICES.has(body.voice) ? body.voice : "Aoede";
    const lang =
      body.lang && body.lang in LANG_DIRECTIVES ? body.lang : "it-IT";
    const stylePrefix = LANG_DIRECTIVES[lang];
    const cacheKey = `${lang}|${voice}|${text}`;

    const cached = audioCache.get(cacheKey);
    if (cached) {
      return new NextResponse(new Uint8Array(cached), {
        status: 200,
        headers: {
          "Content-Type": "audio/wav",
          "X-TTS-Cache": "HIT",
          "Cache-Control": "public, max-age=86400",
        },
      });
    }

    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "classroom";
    if (!checkRateLimit(ip)) {
      return NextResponse.json(
        { error: "Limite orario sintesi vocale raggiunto." },
        { status: 429 }
      );
    }

    // Cascata automatica dei modelli Gemini Neural TTS ufficiali
    const candidateModels = [
      process.env.GEMINI_TTS_MODEL,
      "gemini-2.5-flash-preview-tts",
      "gemini-2.5-pro-preview-tts",
    ].filter((m, i, arr): m is string => Boolean(m) && arr.indexOf(m) === i);

    const promptText = `${stylePrefix}\n\n${text}`;
    let lastErr = "Errore TTS";

    for (const model of candidateModels) {
      const result = await callGeminiTtsModel(apiKey, model, promptText, voice);
      if ("wav" in result) {
        if (audioCache.size >= MAX_CACHED_CLIPS) {
          const oldest = audioCache.keys().next().value;
          if (oldest) audioCache.delete(oldest);
        }
        audioCache.set(cacheKey, result.wav);
        return new NextResponse(new Uint8Array(result.wav), {
          status: 200,
          headers: {
            "Content-Type": "audio/wav",
            "X-TTS-Model": model,
            "X-TTS-Cache": "MISS",
            "Cache-Control": "public, max-age=86400",
          },
        });
      }
      lastErr = `${model}: ${result.error}`;
    }

    return NextResponse.json({ error: lastErr }, { status: 502 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Errore interno TTS" },
      { status: 500 }
    );
  }
}
