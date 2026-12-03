import type { MeteoGiorno, MeteoResponse } from "@/types/agrihub";

const GEMINI_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=";

export const COLTURE_BOLLETTINO = [
  "Colture miste",
  "Floricoltura & Serre (Garofani)",
  "Ortofrutta in Terra Rossa",
  "Uliveto & Frutteto",
  "Vite & Vigneti",
] as const;

export type LivelloAllerta = "regolare" | "attenzione" | "allerta";

export interface ValutazioneAllerta {
  livello: LivelloAllerta;
  titolo: string;
  oggettoBreve: string;
  haAllerta: boolean;
  motivi: string[];
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function valutaAllertaMeteo(giorni: MeteoGiorno[]): ValutazioneAllerta {
  const motivi: string[] = [];
  let maxVento = 0;
  let maxPioggia = 0;
  let minTemp = 99;
  let maxTemp = -99;

  for (const g of giorni) {
    if (g.vento_max_ms > maxVento) maxVento = g.vento_max_ms;
    if (g.pioggia_mm > maxPioggia) maxPioggia = g.pioggia_mm;
    if (g.tmin < minTemp) minTemp = g.tmin;
    if (g.tmax > maxTemp) maxTemp = g.tmax;
  }

  const gelo = giorni.some((g) => g.rischio_gelo);
  const vento = giorni.some((g) => g.rischio_vento);
  const pioggia = giorni.some((g) => g.rischio_pioggia);
  const caldo = giorni.some((g) => g.rischio_caldo);

  if (gelo) motivi.push(`rischio gelo notturno (${minTemp.toFixed(1)}°C)`);
  if (caldo) motivi.push(`caldo intenso fino a ${maxTemp.toFixed(1)}°C`);
  if (pioggia) motivi.push(`piogge intense fino a ${maxPioggia.toFixed(1)} mm`);
  if (vento) {
    const kmh = Math.round(maxVento * 3.6);
    motivi.push(`venti forti fino a ${kmh} km/h (${maxVento.toFixed(1)} m/s)`);
  }

  if (gelo || caldo || maxPioggia >= 25 || maxVento >= 11) {
    const titolo = gelo
      ? "ALLERTA GELO NOTTURNO NEL BASSO SALENTO"
      : caldo
        ? "ALLERTA CALDO ESTREMO NEL BASSO SALENTO"
        : pioggia
          ? "ALLERTA PIOGGE INTENSE NEL BASSO SALENTO"
          : "ALLERTA VENTI FORTI NEL BASSO SALENTO";
    return {
      livello: "allerta",
      titolo,
      oggettoBreve: titolo.charAt(0) + titolo.slice(1).toLowerCase(),
      haAllerta: true,
      motivi,
    };
  }

  if (vento || pioggia) {
    const titolo =
      vento && pioggia
        ? "ATTENZIONE A VENTO E PIOGGIA NEL BASSO SALENTO"
        : vento
          ? "ATTENZIONE AI VENTI FORTI NEL BASSO SALENTO"
          : "ATTENZIONE ALLE PIOGGE NEL BASSO SALENTO";
    return {
      livello: "attenzione",
      titolo,
      oggettoBreve: titolo.charAt(0) + titolo.slice(1).toLowerCase(),
      haAllerta: true,
      motivi,
    };
  }

  return {
    livello: "regolare",
    titolo: "CONDIZIONI METEO STABILI NEL BASSO SALENTO",
    oggettoBreve: "Bollettino meteo regolare su Taviano",
    haAllerta: false,
    motivi: [],
  };
}

function generaTestoFallback(
  meteo: MeteoResponse,
  colture: string,
  allerta: ValutazioneAllerta
): string {
  const g0 = meteo.giorni[0];
  const kmhMax = Math.round(
    Math.max(...meteo.giorni.map((g) => g.vento_max_ms)) * 3.6
  );
  const pioggiaTot = meteo.giorni
    .reduce((acc, g) => acc + g.pioggia_mm, 0)
    .toFixed(1);

  if (allerta.haAllerta) {
    return (
      `Le previsioni per i prossimi tre giorni su Taviano indicano ${allerta.motivi.join(" e ")} ` +
      `(oggi ${g0.descrizione.toLowerCase()}, ${g0.tmin.toFixed(0)}°/${g0.tmax.toFixed(0)}°C, raffiche fino a ${kmhMax} km/h, pioggia cumulata ${pioggiaTot} mm). ` +
      `Per chi coltiva ${colture.toLowerCase()}, consigliamo di verificare la tenuta di teli, sostegni e serre, programmare eventuali trattamenti solo nelle ore più calme del mattino e monitorare l'umidità fogliare.`
    );
  }

  return (
    `I prossimi tre giorni su Taviano presentano condizioni stabili e favorevoli ai lavori in campo ` +
    `(oggi ${g0.descrizione.toLowerCase()}, min ${g0.tmin.toFixed(0)}°C / max ${g0.tmax.toFixed(0)}°C, umidità max ${g0.umidita_max}%, pioggia prevista ${pioggiaTot} mm). ` +
    `È una finestra ideale per le lavorazioni su ${colture.toLowerCase()}, il controllo sanitario delle piante e una gestione equilibrata dell'irrigazione.`
  );
}

export async function generaTestoBollettinoAI(
  meteo: MeteoResponse,
  colture: string,
  allerta: ValutazioneAllerta
): Promise<{ testo: string; motore: "gemini" | "locale" }> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return {
      testo: generaTestoFallback(meteo, colture, allerta),
      motore: "locale",
    };
  }

  const riepilogoGiorni = meteo.giorni
    .map(
      (g) =>
        `- ${g.data}: ${g.descrizione}, min ${g.tmin}°C / max ${g.tmax}°C, pioggia ${g.pioggia_mm} mm, vento max ${g.vento_max_ms} m/s (${Math.round(g.vento_max_ms * 3.6)} km/h), umidità max ${g.umidita_max}%`
    )
    .join("\n");

  const prompt =
    `Sei l'agronomo digitale di Agri-Hub Taviano (Basso Salento, Lecce). ` +
    `Scrivi un breve bollettino meteo-agricolo operativo (massimo 85 parole, un solo paragrafo fluido senza elenchi puntati né saluti iniziali) ` +
    `pensato per un agricoltore che gestisce: "${colture}".\n` +
    `Livello allerta: ${allerta.titolo}.\n` +
    `Previsioni 3 giorni Taviano:\n${riepilogoGiorni}\n\n` +
    `Dai indicazioni concrete e pratiche (es. serre, coperture, irrigazione, trattamenti, evapotraspirazione, lavori in campo). Tono professionale, caldo e diretto.`;

  try {
    const res = await fetch(`${GEMINI_URL}${encodeURIComponent(apiKey)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.4, maxOutputTokens: 300 },
      }),
    });

    if (res.ok) {
      const json = await res.json();
      const text =
        json?.candidates?.[0]?.content?.parts
          ?.map((p: { text?: string }) => p.text || "")
          .join("")
          .trim() || "";
      if (text.length > 35) {
        return { testo: text, motore: "gemini" };
      }
    }
  } catch {
    // fallback sotto
  }

  return {
    testo: generaTestoFallback(meteo, colture, allerta),
    motore: "locale",
  };
}

export function formatDataItaliana(date = new Date()): string {
  return new Intl.DateTimeFormat("it-IT", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Europe/Rome",
  }).format(date);
}

export function formatGiornoMese(date = new Date()): string {
  return new Intl.DateTimeFormat("it-IT", {
    day: "2-digit",
    month: "2-digit",
    timeZone: "Europe/Rome",
  }).format(date);
}

export function buildBollettinoEmailHtml(params: {
  nomeDestinatario: string;
  colture: string;
  allerta: ValutazioneAllerta;
  testoAi: string;
  meteo: MeteoResponse;
  baseUrl: string;
  unsubscribeToken: string;
}): string {
  const {
    nomeDestinatario,
    colture,
    allerta,
    testoAi,
    meteo,
    baseUrl,
    unsubscribeToken,
  } = params;

  const dataLunga = formatDataItaliana();
  const bannerBg =
    allerta.livello === "allerta"
      ? "#b91c1c"
      : allerta.livello === "attenzione"
        ? "#d97706"
        : "#2d6a4f";
  const bannerIcon = allerta.haAllerta ? "&#9888;&#65039;" : "&#9989;";

  const righeGiorni = meteo.giorni
    .map((g) => {
      const kmh = Math.round(g.vento_max_ms * 3.6);
      const dayAlert =
        g.rischio_gelo || g.rischio_vento || g.rischio_pioggia || g.rischio_caldo;
      const cellBg = dayAlert ? "#fff7ed" : "#f8fafc";
      const cellBorder = dayAlert ? "#fed7aa" : "#e2e8f0";
      return `
        <td style="width:33.3%;padding:6px;vertical-align:top;">
          <div style="background:${cellBg};border:1px solid ${cellBorder};border-radius:10px;padding:10px;text-align:center;">
            <div style="font-size:11px;font-weight:700;color:#475569;">${escapeHtml(g.data)}</div>
            <div style="font-size:11px;color:#64748b;margin:4px 0;">${escapeHtml(g.descrizione)}</div>
            <div style="font-size:14px;font-weight:800;color:#1a241f;">${g.tmin.toFixed(0)}&deg; / ${g.tmax.toFixed(0)}&deg;C</div>
            <div style="font-size:11px;color:#475569;margin-top:4px;">Vento ${kmh} km/h &middot; Pioggia ${g.pioggia_mm.toFixed(0)} mm</div>
            <div style="font-size:10px;color:#64748b;">Umidit&agrave; ${g.umidita_max}%</div>
          </div>
        </td>`;
    })
    .join("");

  const unsubscribeUrl = `${baseUrl}/api/meteo/iscritti?unsubscribe=${encodeURIComponent(
    unsubscribeToken
  )}`;

  return `<!DOCTYPE html>
<html lang="it">
<head><meta charset="utf-8" /></head>
<body style="margin:0;padding:20px;background:#f3f4f6;font-family:Arial,Helvetica,sans-serif;color:#1f2937;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e5e7eb;">
    <tr>
      <td style="background:linear-gradient(135deg,#163628,#2d6a4f);padding:20px 24px;color:#ffffff;">
        <div style="font-size:18px;font-weight:800;letter-spacing:-0.2px;">&#127793; Agri-Hub Taviano</div>
        <div style="font-size:12px;opacity:0.85;margin-top:2px;">Bollettino Meteo-Agricolo &middot; ${escapeHtml(colture)}</div>
      </td>
    </tr>
    <tr>
      <td style="background:${bannerBg};padding:11px 24px;text-align:center;color:#ffffff;font-size:12px;font-weight:800;letter-spacing:0.6px;text-transform:uppercase;">
        ${bannerIcon} ${escapeHtml(allerta.titolo)}
      </td>
    </tr>
    <tr>
      <td style="padding:22px 24px 8px;">
        <p style="margin:0 0 14px;font-size:13px;color:#4b5563;">
          Buongiorno <strong style="color:#111827;">${escapeHtml(nomeDestinatario)}</strong> &mdash; ${escapeHtml(dataLunga)}
        </p>
        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:16px 18px;font-size:14px;line-height:1.65;color:#1f2937;">
          ${escapeHtml(testoAi)}
        </div>
      </td>
    </tr>
    <tr>
      <td style="padding:12px 18px 18px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
          <tr>${righeGiorni}</tr>
        </table>
      </td>
    </tr>
    <tr>
      <td style="padding:0 24px 22px;text-align:center;">
        <a href="${baseUrl}/ambiente" style="display:inline-block;background:#1b4332;color:#ffffff;text-decoration:none;font-size:12px;font-weight:700;padding:11px 20px;border-radius:8px;">
          Apri Plancia Meteo &amp; Satelliti Copernicus
        </a>
      </td>
    </tr>
    <tr>
      <td style="background:#f9fafb;border-top:1px solid #e5e7eb;padding:14px 24px;text-align:center;font-size:11px;color:#6b7280;">
        Agri-Hub Taviano &middot; Dati meteo Open-Meteo (Taviano, LE)<br/>
        <a href="${unsubscribeUrl}" style="color:#6b7280;text-decoration:underline;">Disiscriviti dal bollettino meteo</a>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
