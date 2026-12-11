"use client";

/**
 * Motore Voce Naturale condiviso per Agri-Hub Salento:
 * 1) Prova prima /api/tts locale (Gemini 2.5 Neural TTS con cache client + server)
 * 2) Prova eventuale bridge esterno contascuola-app.vercel.app/api/tts
 * 3) Fallback browser intelligente che seleziona SOLO voci neurali/naturali
 *    (Microsoft Natural Online / Google Italiano / Elsa / Isabella), evitando
 *    la voce meccanica di default di Windows.
 */

const clientAudioCache = new Map<string, string>();
let activeAudio: HTMLAudioElement | null = null;

export function stopNaturalVoice() {
  if (activeAudio) {
    try {
      activeAudio.pause();
      activeAudio.currentTime = 0;
    } catch {
      // ignore
    }
    activeAudio = null;
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

function pickBestBrowserVoice(lang: string): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const shortLang = lang.slice(0, 2).toLowerCase();
  const matching = voices.filter((v) =>
    v.lang.toLowerCase().startsWith(shortLang)
  );
  if (!matching.length) return null;

  // Preferenza massima a voci neurali/naturali di Edge, Chrome e macOS/iOS
  const ranked = [...matching].sort((a, b) => {
    const score = (v: SpeechSynthesisVoice) => {
      const n = v.name.toLowerCase();
      let s = 0;
      if (n.includes("natural")) s += 100;
      if (n.includes("online")) s += 60;
      if (n.includes("google")) s += 50;
      if (n.includes("isabella") || n.includes("elsa") || n.includes("diego")) s += 40;
      if (n.includes("alice") || n.includes("federica") || n.includes("luca")) s += 35;
      if (n.includes("paloma") || n.includes("alvaro") || n.includes("elena")) s += 35;
      if (n.includes("sonia") || n.includes("libby") || n.includes("ryan")) s += 35;
      if (v.lang.toLowerCase() === lang.toLowerCase()) s += 10;
      return s;
    };
    return score(b) - score(a);
  });

  return ranked[0] || null;
}

function speakWithBestBrowserVoice(
  text: string,
  lang: string,
  onEnd?: () => void
) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    onEnd?.();
    return;
  }
  try {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    u.rate = 0.96;
    u.pitch = 1.02;
    const best = pickBestBrowserVoice(lang);
    if (best) u.voice = best;
    u.onend = () => onEnd?.();
    u.onerror = () => onEnd?.();
    window.speechSynthesis.speak(u);
  } catch {
    onEnd?.();
  }
}

export async function speakNatural(
  text: string,
  opts: {
    lang?: string;
    voice?: string;
    style?: string;
    onStart?: (engine: "neural" | "browser") => void;
    onEnd?: () => void;
  } = {}
): Promise<"neural" | "browser"> {
  stopNaturalVoice();
  const clean = String(text || "").trim().slice(0, 750);
  if (!clean) {
    opts.onEnd?.();
    return "browser";
  }

  const lang = opts.lang || "it-IT";
  const voice = opts.voice || "Aoede";
  const cacheKey = `${lang}|${voice}|${clean}`;

  // 1) Cache locale istantanea
  const cachedUrl = clientAudioCache.get(cacheKey);
  if (cachedUrl) {
    const audio = new Audio(cachedUrl);
    activeAudio = audio;
    opts.onStart?.("neural");
    audio.onended = () => {
      if (activeAudio === audio) activeAudio = null;
      opts.onEnd?.();
    };
    audio.onerror = () => {
      clientAudioCache.delete(cacheKey);
      speakWithBestBrowserVoice(clean, lang, opts.onEnd);
    };
    try {
      await audio.play();
      return "neural";
    } catch {
      // fall through
    }
  }

  // 2) Prova /api/tts locale (agrihub-pilota) e poi bridge contascuola
  const endpoints = ["/api/tts", "https://contascuola-app.vercel.app/api/tts"];
  for (const ep of endpoints) {
    try {
      const res = await fetch(ep, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: clean,
          voice,
          lang,
          style: opts.style || "",
        }),
      });
      if (!res.ok) continue;
      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("audio")) continue;

      const blob = await res.blob();
      if (blob.size < 1000) continue;

      const url = URL.createObjectURL(blob);
      if (clientAudioCache.size > 40) {
        const firstKey = clientAudioCache.keys().next().value;
        if (firstKey) {
          const oldUrl = clientAudioCache.get(firstKey);
          if (oldUrl) URL.revokeObjectURL(oldUrl);
          clientAudioCache.delete(firstKey);
        }
      }
      clientAudioCache.set(cacheKey, url);

      const audio = new Audio(url);
      activeAudio = audio;
      opts.onStart?.("neural");
      audio.onended = () => {
        if (activeAudio === audio) activeAudio = null;
        opts.onEnd?.();
      };
      audio.onerror = () => {
        speakWithBestBrowserVoice(clean, lang, opts.onEnd);
      };
      await audio.play();
      return "neural";
    } catch {
      // prova endpoint successivo
    }
  }

  // 3) Fallback voce naturale del browser (Edge Natural / Google)
  opts.onStart?.("browser");
  speakWithBestBrowserVoice(clean, lang, opts.onEnd);
  return "browser";
}
