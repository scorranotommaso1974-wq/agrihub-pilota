import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { fetchCanvasList } from "@/lib/canvas";

function sanitizeSlug(raw: string): string {
  return raw
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

export async function GET() {
  const res = await fetchCanvasList();
  return NextResponse.json({ ok: true, ...res });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const aziendaNome = String(body.azienda_nome || "").trim().slice(0, 120);
    const aziendaSlug = sanitizeSlug(String(body.azienda_slug || aziendaNome));

    if (aziendaNome.length < 2 || aziendaSlug.length < 3) {
      return NextResponse.json(
        { error: "Seleziona o inserisci il nome dell'azienda (almeno 3 caratteri)." },
        { status: 400 }
      );
    }

    const record = {
      azienda_slug: aziendaSlug,
      azienda_nome: aziendaNome,
      partner_chiave: String(body.partner_chiave || "").trim().slice(0, 1500),
      attivita_chiave: String(body.attivita_chiave || "").trim().slice(0, 1500),
      risorse_chiave: String(body.risorse_chiave || "").trim().slice(0, 1500),
      proposta_valore: String(body.proposta_valore || "").trim().slice(0, 1500),
      relazioni_clienti: String(body.relazioni_clienti || "").trim().slice(0, 1500),
      canali: String(body.canali || "").trim().slice(0, 1500),
      segmenti_clienti: String(body.segmenti_clienti || "").trim().slice(0, 1500),
      struttura_costi: String(body.struttura_costi || "").trim().slice(0, 1500),
      flussi_ricavi: String(body.flussi_ricavi || "").trim().slice(0, 1500),
      updated_at: new Date().toISOString(),
    };

    const filledCount = [
      record.partner_chiave,
      record.attivita_chiave,
      record.risorse_chiave,
      record.proposta_valore,
      record.relazioni_clienti,
      record.canali,
      record.segmenti_clienti,
      record.struttura_costi,
      record.flussi_ricavi,
    ].filter((v) => v.length >= 3).length;

    if (filledCount < 1) {
      return NextResponse.json(
        { error: "Compila almeno un blocco del Business Model Canvas prima di salvare." },
        { status: 400 }
      );
    }

    const sb = getSupabaseAdmin();
    if (!sb) {
      return NextResponse.json(
        {
          ok: true,
          salvatoSuDb: false,
          canvas: { id: Date.now(), ...record, ultima_analisi_ai: "" },
          message:
            "Business Model Canvas salvato in anteprima locale. Su Supabase attivo viene sincronizzato in tempo reale.",
        },
        { status: 201 }
      );
    }

    const { data, error } = await sb
      .from("business_model_canvas")
      .upsert(record, { onConflict: "azienda_slug" })
      .select("*")
      .single();

    if (error) {
      return NextResponse.json(
        {
          error:
            "Tabella business_model_canvas non ancora creata: esegui supabase/008_business_model_canvas.sql in Supabase.",
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        salvatoSuDb: true,
        canvas: data,
        message: `Business Model Canvas di "${aziendaNome}" salvato con successo (${filledCount}/9 blocchi compilati)!`,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Errore tecnico nel salvataggio del Business Model Canvas." },
      { status: 500 }
    );
  }
}
