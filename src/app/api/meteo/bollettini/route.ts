import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { fetchMeteoTaviano } from "@/lib/meteo";
import {
  COLTURE_BOLLETTINO,
  generaTestoBollettinoAI,
  valutaAllertaMeteo,
} from "@/lib/bollettino-meteo";

export async function GET() {
  const sb = getSupabaseAdmin();
  if (!sb) {
    return NextResponse.json({ ok: true, fonte: "locale", bollettini: [] });
  }

  try {
    const { data, error } = await sb
      .from("bollettini_meteo")
      .select(
        "id,created_at,data_bollettino,livello_allerta,titolo_allerta,colture_target,testo_ai,email_inviate"
      )
      .order("id", { ascending: false })
      .limit(10);

    if (error || !data) {
      return NextResponse.json({ ok: true, fonte: "locale", bollettini: [] });
    }

    return NextResponse.json({ ok: true, fonte: "supabase", bollettini: data });
  } catch {
    return NextResponse.json({ ok: true, fonte: "locale", bollettini: [] });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const coltureInput = String(body.colture || "Colture miste").trim();
    const colture = (COLTURE_BOLLETTINO as readonly string[]).includes(coltureInput)
      ? coltureInput
      : "Colture miste";

    const meteo = await fetchMeteoTaviano();
    if (!meteo || meteo.giorni.length === 0) {
      return NextResponse.json(
        { error: "Servizio Open-Meteo temporaneamente non raggiungibile." },
        { status: 503 }
      );
    }

    const allerta = valutaAllertaMeteo(meteo.giorni);
    const { testo, motore } = await generaTestoBollettinoAI(meteo, colture, allerta);

    return NextResponse.json({
      ok: true,
      colture,
      allerta,
      testo,
      motore,
      giorni: meteo.giorni,
    });
  } catch {
    return NextResponse.json(
      { error: "Errore nella generazione del bollettino meteo agronomico." },
      { status: 500 }
    );
  }
}
