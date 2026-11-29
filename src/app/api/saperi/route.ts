import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

const GEMINI_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=";

async function strutturaConGemini(racconto: string, coltura: string, tema: string) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const prompt = `Sei un agronomo e archivista della memoria agricola del Salento (Taviano, Puglia).
Hai ricevuto questa testimonianza orale/scritta di un agricoltore locale sulla coltura "${coltura}" (tema: "${tema}"):

"""
${racconto}
"""

Restituisci SOLO un oggetto JSON valido (senza markdown) con queste 3 chiavi:
{
  "titolo_suggerito": "titolo chiaro e dignitoso di max 75 caratteri",
  "tecnica_sintesi": "2 frasi operative che riassumono la pratica tradizionale in modo chiaro per un giovane agricoltore",
  "nota_agronomica": "1-2 frasi che collegano questa pratica all'agronomia moderna sostenibile (risparmio idrico, difesa integrata, sicurezza)"
}`;

  try {
    const res = await fetch(GEMINI_URL + encodeURIComponent(apiKey), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.2, responseMimeType: "application/json" },
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!raw) return null;
    const cleaned = raw.replace(/```json/gi, "").replace(/```/g, "").trim();
    return JSON.parse(cleaned) as {
      titolo_suggerito?: string;
      tecnica_sintesi?: string;
      nota_agronomica?: string;
    };
  } catch {
    return null;
  }
}

export async function GET() {
  const sb = getSupabaseAdmin();
  if (!sb) {
    return NextResponse.json({ saperi: [], connected: false });
  }

  const { data, error } = await sb
    .from("saperi_salentini")
    .select("*")
    .eq("pubblicato", true)
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ saperi: data ?? [], connected: true });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // Modalità anteprima strutturazione AI da trascrizione vocale
    if (body.action === "struttura_ai") {
      if (!body.racconto || String(body.racconto).trim().length < 20) {
        return NextResponse.json(
          { error: "Inserisci o detta almeno una frase completa prima di strutturare con l'AI." },
          { status: 400 }
        );
      }
      const ai = await strutturaConGemini(
        String(body.racconto),
        String(body.coltura || "Agricoltura salentina"),
        String(body.tema || "Tecnica tradizionale")
      );
      if (!ai) {
        return NextResponse.json(
          {
            error:
              "Chiave GEMINI_API_KEY non configurata su Vercel o servizio temporaneamente non disponibile.",
          },
          { status: 503 }
        );
      }
      return NextResponse.json({ ok: true, ai });
    }

    const sb = getSupabaseAdmin();
    if (!sb) {
      return NextResponse.json(
        { error: "Database Supabase non configurato." },
        { status: 503 }
      );
    }

    const {
      titolo,
      coltura,
      tema,
      stagione,
      mesi,
      testimone,
      localita,
      racconto_originale,
      tecnica_sintesi,
      nota_agronomica,
      media_url,
    } = body;

    if (!titolo || !coltura || !testimone || !racconto_originale) {
      return NextResponse.json(
        { error: "Titolo, coltura, nome del testimone e racconto sono obbligatori." },
        { status: 400 }
      );
    }

    const mesiArray = Array.isArray(mesi)
      ? mesi.map(String)
      : String(mesi || "")
          .split(",")
          .map((m) => m.trim())
          .filter(Boolean);

    const { error } = await sb.from("saperi_salentini").insert({
      titolo: String(titolo).trim(),
      coltura: String(coltura).trim(),
      tema: String(tema || "Tecnica tradizionale").trim(),
      stagione: String(stagione || "Tutto l'anno").trim(),
      mesi: mesiArray,
      testimone: String(testimone).trim(),
      localita: String(localita || "Taviano (LE)").trim(),
      racconto_originale: String(racconto_originale).trim(),
      tecnica_sintesi: String(tecnica_sintesi || "").trim(),
      nota_agronomica: String(nota_agronomica || "").trim(),
      media_url: String(media_url || "").trim(),
      pubblicato: false, // In attesa di moderazione prima della pubblicazione pubblica
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      {
        ok: true,
        message:
          "Testimonianza salvata nell'Archivio della Memoria Agricola! Sarà visibile pubblicamente dopo la verifica editoriale.",
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Errore salvataggio sapere" },
      { status: 500 }
    );
  }
}
