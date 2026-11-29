import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { fetchMeteoTaviano } from "@/lib/meteo";

const GEMINI_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=";

interface SapereRow {
  id: number;
  titolo: string;
  coltura: string;
  tema: string;
  stagione: string;
  testimone: string;
  localita: string;
  racconto_originale: string;
  tecnica_sintesi: string;
  nota_agronomica: string;
}

function rankSaperi(saperi: SapereRow[], domanda: string, coltura?: string): SapereRow[] {
  const words = domanda
    .toLowerCase()
    .replace(/[^a-zàèéìòù0-9\s]/gi, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3);

  const scored = saperi.map((s) => {
    const hay = `${s.titolo} ${s.coltura} ${s.tema} ${s.stagione} ${s.racconto_originale} ${s.tecnica_sintesi}`.toLowerCase();
    let score = 0;
    if (coltura && coltura !== "TUTTE" && s.coltura.toLowerCase().includes(coltura.toLowerCase())) {
      score += 5;
    }
    words.forEach((w) => {
      if (hay.includes(w)) score += 2;
    });
    return { item: s, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const top = scored.filter((x) => x.score > 0).slice(0, 4).map((x) => x.item);
  return top.length > 0 ? top : saperi.slice(0, 3);
}

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            "Configura la variabile GEMINI_API_KEY su Vercel (Environment Variables) per attivare il Tutor Agronomico AI.",
        },
        { status: 503 }
      );
    }

    const body = await req.json();
    const domanda = String(body.domanda || "").trim();
    const coltura = body.coltura ? String(body.coltura) : undefined;

    if (domanda.length < 5) {
      return NextResponse.json(
        { error: "Scrivi una domanda un po' più dettagliata per il Tutor Agronomico." },
        { status: 400 }
      );
    }

    // 1. Recupera saperi locali reali da Supabase (RAG leggero territoriale)
    const sb = getSupabaseAdmin();
    let allSaperi: SapereRow[] = [];
    if (sb) {
      const { data } = await sb
        .from("saperi_salentini")
        .select(
          "id,titolo,coltura,tema,stagione,testimone,localita,racconto_originale,tecnica_sintesi,nota_agronomica"
        )
        .eq("pubblicato", true)
        .limit(60);
      allSaperi = (data ?? []) as SapereRow[];
    }

    const rilevanti = rankSaperi(allSaperi, domanda, coltura);
    const meteo = await fetchMeteoTaviano();

    const contestoSaperi =
      rilevanti.length > 0
        ? rilevanti
            .map(
              (s, idx) =>
                `[FONTE LOCALE #${idx + 1}] "${s.titolo}" (${s.coltura} · ${s.stagione} · ${s.testimone}, ${s.localita})\n` +
                `Racconto: ${s.racconto_originale}\n` +
                (s.tecnica_sintesi ? `Sintesi: ${s.tecnica_sintesi}\n` : "") +
                (s.nota_agronomica ? `Nota agronomica: ${s.nota_agronomica}` : "")
            )
            .join("\n\n")
        : "Nessuna scheda specifica trovata ancora nell'archivio locale per questo tema.";

    const contestoMeteo = meteo
      ? meteo.giorni
          .map(
            (g) =>
              `${g.data}: ${g.descrizione}, T ${g.tmin}°/${g.tmax}°C, pioggia ${g.pioggia_mm}mm, vento max ${g.vento_max_ms} m/s` +
              (g.rischio_vento ? " [VENTO FORTE]" : "") +
              (g.rischio_pioggia ? " [PIOGGIA]" : "")
          )
          .join(" | ")
      : "Dati meteo momentaneamente non disponibili.";

    const systemPrompt = `Sei il Tutor Agronomico del Salento di Agri-Hub Taviano.
La tua missione è favorire il passaggio generazionale in agricoltura: valorizzi e trasmetti il know-how pratico dei produttori salentini affiancandolo alle buone pratiche agronomiche moderne e sostenibili.

REGOLE FONDAMENTALI:
1. Dai sempre priorità alle FONTI LOCALI fornite sotto se pertinenti alla domanda, citandole esplicitamente (es. "Secondo la memoria raccolta su...").
2. Integra la risposta con consigli pratici adatti al microclima del Basso Salento (terra rossa, scirocco/tramontana, vicinanza al Mar Ionio, Xylella, risparmio idrico).
3. Se il METEO ATTUALE di Taviano incide sui lavori (es. vento >= 5 m/s per trattamenti, pioggia o caldo), segnalalo concretamente.
4. Struttura la risposta in italiano chiaro e concreto in 3 brevi blocchi:
   - **Cosa dice l'esperienza del territorio**
   - **Consiglio pratico (agronomia moderna & meteo)**
   - **Attenzione / Prossimo passo** (ricorda che per fitofarmaci o patologie gravi va sempre consultato un agronomo abilitato).
5. Mantieni la risposta concisa (max 220 parole), autorevole ma accessibile a un giovane agricoltore.`;

    const userPrompt = `DOMANDA DEL PRODUTTORE / GIOVANE AGRICOLTORE:
${domanda}
${coltura && coltura !== "TUTTE" ? `Coltura selezionata: ${coltura}` : ""}

FONTI DALL'ARCHIVIO DEI SAPERI DI TAVIANO:
${contestoSaperi}

METEO ATTUALE TAVIANO (PROSSIMI 3 GIORNI):
${contestoMeteo}`;

    const res = await fetch(GEMINI_URL + encodeURIComponent(apiKey), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ parts: [{ text: userPrompt }] }],
        generationConfig: { temperature: 0.35, maxOutputTokens: 700 },
      }),
    });

    if (!res.ok) {
      const errTxt = await res.text();
      return NextResponse.json(
        { error: `Errore Gemini (${res.status}): ${errTxt.slice(0, 160)}` },
        { status: 502 }
      );
    }

    const data = await res.json();
    const risposta = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!risposta) {
      return NextResponse.json(
        { error: "Il Tutor non ha generato una risposta. Riprova tra poco." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      risposta,
      fontiLocali: rilevanti.map((s) => ({
        id: s.id,
        titolo: s.titolo,
        coltura: s.coltura,
        testimone: s.testimone,
      })),
      meteoUsato: meteo?.giorni?.[0] ?? null,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Errore interno del Tutor" },
      { status: 500 }
    );
  }
}
