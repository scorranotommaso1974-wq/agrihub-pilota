import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { fetchMeteoTaviano } from "@/lib/meteo";
import {
  buildBollettinoEmailHtml,
  formatGiornoMese,
  generaTestoBollettinoAI,
  valutaAllertaMeteo,
} from "@/lib/bollettino-meteo";
import {
  isGmailConfigured,
  sendGmailBollettino,
} from "@/lib/gmail-mailer";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

interface IscrittoRow {
  id: number;
  nome: string;
  email: string;
  colture: string;
  solo_allerte: boolean;
  unsubscribe_token: string;
}

export async function GET(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.get("authorization") || "";

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json(
      { error: "Non autorizzato. Imposta CRON_SECRET nelle Environment Variables di Vercel." },
      { status: 401 }
    );
  }

  const meteo = await fetchMeteoTaviano();
  if (!meteo || meteo.giorni.length === 0) {
    return NextResponse.json(
      { error: "Impossibile recuperare le previsioni Open-Meteo per Taviano." },
      { status: 503 }
    );
  }

  const allerta = valutaAllertaMeteo(meteo.giorni);
  const { testo: testoGenerale, motore } = await generaTestoBollettinoAI(
    meteo,
    "Colture miste",
    allerta
  );

  const sb = getSupabaseAdmin();
  const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "https://agrihub-pilota.vercel.app");

  let iscritti: IscrittoRow[] = [];
  if (sb) {
    const { data } = await sb
      .from("iscritti_bollettino_meteo")
      .select("id,nome,email,colture,solo_allerte,unsubscribe_token")
      .eq("attivo", true)
      .limit(200);
    iscritti = (data ?? []) as IscrittoRow[];
  }

  // Filtra chi vuole solo allerte se oggi il meteo è regolare
  const destinatari = iscritti.filter((u) => !u.solo_allerte || allerta.haAllerta);

  // Cache dei testi AI per tipologia di coltura (massimo 4-5 chiamate Gemini anche con 200 agricoltori)
  const testiPerColtura = new Map<string, string>();
  testiPerColtura.set("Colture miste", testoGenerale);

  const gmailAttivo = isGmailConfigured();
  let emailInviate = 0;
  let emailFallite = 0;

  if (gmailAttivo && destinatari.length > 0) {
    const giornoMese = formatGiornoMese();
    const prefisso = allerta.haAllerta ? "⚠️" : "🌱";
    const subject = `${prefisso} Agri-Hub Meteo — ${allerta.oggettoBreve} · ${giornoMese}`;

    for (const user of destinatari) {
      const coltura = user.colture || "Colture miste";
      let testo = testiPerColtura.get(coltura);
      if (!testo) {
        const gen = await generaTestoBollettinoAI(meteo, coltura, allerta);
        testo = gen.testo;
        testiPerColtura.set(coltura, testo);
      }

      const html = buildBollettinoEmailHtml({
        nomeDestinatario: user.nome,
        colture: coltura,
        allerta,
        testoAi: testo,
        meteo,
        baseUrl,
        unsubscribeToken: user.unsubscribe_token,
      });

      const plainText = `Agri-Hub Taviano — ${allerta.titolo}\n\nBuongiorno ${user.nome},\n\n${testo}\n\nPlancia completa: ${baseUrl}/ambiente`;

      try {
        await sendGmailBollettino({
          to: user.email,
          subject,
          html,
          text: plainText,
        });
        emailInviate += 1;
      } catch {
        emailFallite += 1;
      }
    }
  }

  // Salva il bollettino del giorno nello storico Supabase per /ambiente
  let archiviatoSuDb = false;
  if (sb) {
    const { error } = await sb.from("bollettini_meteo").insert({
      livello_allerta: allerta.livello,
      titolo_allerta: allerta.titolo,
      colture_target: "Colture miste",
      testo_ai: testoGenerale,
      dati_meteo: meteo.giorni,
      email_inviate: emailInviate,
    });
    if (!error) archiviatoSuDb = true;
  }

  return NextResponse.json({
    ok: true,
    motore,
    livello_allerta: allerta.livello,
    titolo_allerta: allerta.titolo,
    archiviato_su_db: archiviatoSuDb,
    gmail_configurato: gmailAttivo,
    iscritti_attivi: iscritti.length,
    destinatari_oggi: destinatari.length,
    email_inviate: emailInviate,
    email_fallite: emailFallite,
  });
}
