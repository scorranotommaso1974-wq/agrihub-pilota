import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

const GEMINI_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=";

function generaAnalisiFallback(nome: string, blocchi: Record<string, string>): string {
  const compilati = Object.values(blocchi).filter((v) => v.trim().length > 5).length;
  const haCultivar = /patata|sieglinde|carota|ippazio|mugnulo|oliv|olio|garofan|frisell|fico|salent|taviano|dop|pat/i.test(
    Object.values(blocchi).join(" ")
  );
  const haQrODigitale = /qr|web|app|hub|online|digitale|b2b|social/i.test(
    Object.values(blocchi).join(" ")
  );
  const haIvaOMargini = /iva|4%|10%|22%|margine|abbonamento|box|pacchett/i.test(
    `${blocchi.struttura_costi} ${blocchi.flussi_ricavi}`
  );

  return [
    `### Revisione Mentor Agri-Hub per «${nome}» (${compilati}/9 blocchi compilati)`,
    "",
    `1. **Punto di forza:** ${
      blocchi.proposta_valore
        ? `La Proposta di Valore è chiara e ben focalizzata (${blocchi.proposta_valore.slice(0, 120)}${blocchi.proposta_valore.length > 120 ? "…" : ""}).`
        : "Hai avviato la mappatura dei blocchi chiave dell'impresa: completa soprattutto la Proposta di Valore per distinguerti subito dai concorrenti."
    } ${haQrODigitale ? "Ottima l'integrazione di canali digitali e tracciabilità QR." : ""}`,
    "",
    `2. **Valorizzazione Made in Salento & Mercato di Taviano:** ${
      haCultivar
        ? "Stai già legando il modello alle cultivar storiche del Basso Salento: collega almeno 3 cultivar PAT/DOP nella tua scheda /aziende per ottenere il Bollino Digitale «100% Cultivar Salentina»."
        : "Inserisci esplicitamente nei blocchi Risorse e Proposta di Valore almeno 2–3 cultivar identitarie del Mercato di Taviano (es. Patata Sieglinde DOP, Carota di Sant'Ippazio, Cavolo Mugnulo, Garofano di Taviano) per difendere il prezzo dalla concorrenza industriale."
    }`,
    "",
    `3. **Sostenibilità economica & Margini:** ${
      haIvaOMargini
        ? "Buona attenzione alla diversificazione dei ricavi e alle aliquote IVA (4% ortofrutta, 10% trasformati/ristorazione, 22% merchandising)."
        : "Diversifica i Flussi di Ricavi combinando vendite B2B settimanali al Mercato (IVA 4%), prodotti trasformati o box degustazione ad alto margine (IVA 10%) ed esperienze in azienda, riducendo i costi fissi tramite i Mezzi Condivisi (Agri-Sharing)."
    }`,
    "",
    "4. **Prossimo passo concreto (30 giorni):** Collega la scheda aziendale su `/aziende`, stampa il tuo QR Code sulle cassette o locandine e raccogli le prime 5 prenotazioni o ordini pilota dal territorio.",
  ].join("\n");
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const aziendaNome = String(body.azienda_nome || "Impresa Agri-Hub").trim().slice(0, 120);
    const aziendaSlug = String(body.azienda_slug || "").trim().slice(0, 48);

    const blocchi = {
      partner_chiave: String(body.partner_chiave || "").trim(),
      attivita_chiave: String(body.attivita_chiave || "").trim(),
      risorse_chiave: String(body.risorse_chiave || "").trim(),
      proposta_valore: String(body.proposta_valore || "").trim(),
      relazioni_clienti: String(body.relazioni_clienti || "").trim(),
      canali: String(body.canali || "").trim(),
      segmenti_clienti: String(body.segmenti_clienti || "").trim(),
      struttura_costi: String(body.struttura_costi || "").trim(),
      flussi_ricavi: String(body.flussi_ricavi || "").trim(),
    };

    const nonVuoti = Object.values(blocchi).filter((v) => v.length >= 3).length;
    if (nonVuoti < 2) {
      return NextResponse.json(
        {
          error:
            "Compila almeno 2 blocchi del Business Model Canvas prima di chiedere l'analisi al Mentor AI.",
        },
        { status: 400 }
      );
    }

    const riepilogo = [
      `Azienda / Progetto: ${aziendaNome}`,
      `Partner Chiave: ${blocchi.partner_chiave || "(non compilato)"}`,
      `Attività Chiave: ${blocchi.attivita_chiave || "(non compilato)"}`,
      `Risorse Chiave: ${blocchi.risorse_chiave || "(non compilato)"}`,
      `Proposta di Valore: ${blocchi.proposta_valore || "(non compilato)"}`,
      `Relazioni Clienti: ${blocchi.relazioni_clienti || "(non compilato)"}`,
      `Canali: ${blocchi.canali || "(non compilato)"}`,
      `Segmenti Clienti: ${blocchi.segmenti_clienti || "(non compilato)"}`,
      `Struttura Costi: ${blocchi.struttura_costi || "(non compilato)"}`,
      `Flussi Ricavi: ${blocchi.flussi_ricavi || "(non compilato)"}`,
    ].join("\n");

    let analisi = "";
    let motore: "gemini" | "mentor-locale" = "mentor-locale";

    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey) {
      try {
        const prompt =
          "Sei un Mentor di Economia Agraria e Innovazione del progetto Agri-Hub Taviano (Salento). " +
          "Analizza questo Business Model Canvas in italiano chiaro, incoraggiante e concreto (massimo 220 parole). " +
          "Struttura la risposta esattamente in 4 punti numerati:\n" +
          "1. **Punto di forza**\n" +
          "2. **Valorizzazione delle cultivar storiche Made in Salento e del Mercato di Taviano**\n" +
          "3. **Sostenibilità economica, margini e sinergie B2B / Agri-Sharing**\n" +
          "4. **Un'azione concreta da fare nei prossimi 30 giorni**\n\n" +
          riepilogo;

        const gRes = await fetch(`${GEMINI_URL}${encodeURIComponent(apiKey)}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.5, maxOutputTokens: 700 },
          }),
        });

        if (gRes.ok) {
          const gJson = await gRes.json();
          const text =
            gJson?.candidates?.[0]?.content?.parts
              ?.map((p: { text?: string }) => p.text || "")
              .join("")
              .trim() || "";
          if (text.length > 30) {
            analisi = text;
            motore = "gemini";
          }
        }
      } catch {
        // fallback locale sotto
      }
    }

    if (!analisi) {
      analisi = generaAnalisiFallback(aziendaNome, blocchi);
    }

    // Salva l'ultima analisi AI se il canvas esiste già su Supabase
    const sb = getSupabaseAdmin();
    if (sb && aziendaSlug) {
      try {
        await sb
          .from("business_model_canvas")
          .update({
            ultima_analisi_ai: analisi,
            updated_at: new Date().toISOString(),
          })
          .eq("azienda_slug", aziendaSlug);
      } catch {
        // non bloccante
      }
    }

    return NextResponse.json({
      ok: true,
      motore,
      analisi,
    });
  } catch {
    return NextResponse.json(
      { error: "Errore tecnico durante l'analisi del Business Model Canvas." },
      { status: 500 }
    );
  }
}
