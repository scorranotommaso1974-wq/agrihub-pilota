import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export async function GET() {
  const sb = getSupabaseAdmin();
  if (!sb) {
    return NextResponse.json({ connected: false, mezzi: [], dateOccupate: [] });
  }

  const oggi = new Date().toISOString().slice(0, 10);
  const [mezziRes, prenRes] = await Promise.all([
    sb
      .from("mezzi_agricoli")
      .select("*")
      .eq("disponibile", true)
      .order("categoria", { ascending: true })
      .order("tariffa_giorno", { ascending: true }),
    sb
      .from("prenotazioni")
      .select("attrezzatura,data_prenotazione,stato")
      .gte("data_prenotazione", oggi)
      .order("data_prenotazione", { ascending: true })
      .limit(200),
  ]);

  return NextResponse.json({
    connected: true,
    mezzi: mezziRes.data ?? [],
    dateOccupate: prenRes.data ?? [],
  });
}

export async function POST(req: NextRequest) {
  try {
    const sb = getSupabaseAdmin();
    if (!sb) {
      return NextResponse.json(
        { error: "Database Supabase non configurato." },
        { status: 503 }
      );
    }

    const body = await req.json();

    // Azione 1: Proponi un mezzo aziendale in condivisione
    if (body.action === "proponi_mezzo") {
      const { nome, categoria, descrizione, tariffa_giorno, proprietario, localita, richiede_patentino } = body;
      if (!nome || !categoria || !tariffa_giorno || !proprietario) {
        return NextResponse.json(
          { error: "Compila nome mezzo, categoria, tariffa giornaliera e proprietario." },
          { status: 400 }
        );
      }

      const { error } = await sb.from("mezzi_agricoli").insert({
        nome: String(nome).trim(),
        categoria: String(categoria).trim(),
        descrizione: String(descrizione || "").trim(),
        tariffa_giorno: Number(tariffa_giorno),
        richiede_patentino: Boolean(richiede_patentino),
        proprietario: String(proprietario).trim(),
        localita: String(localita || "Taviano (LE)").trim(),
        disponibile: false, // Verifica sicurezza/documenti prima della pubblicazione
      });

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      return NextResponse.json(
        {
          ok: true,
          message:
            "Mezzo proposto per la rete Agri-Sharing! Sarà pubblicato dopo la verifica di sicurezza e assicurazione.",
        },
        { status: 201 }
      );
    }

    // Azione 2 (default): Prenota un mezzo agricolo
    const attrezzatura = String(body.attrezzatura || "").trim();
    const dataPren = String(body.data_prenotazione || "").trim();
    const utente = String(body.utente || "").trim();
    const email = String(body.email_utente || "").trim().toLowerCase();
    const conOperatore = Boolean(body.con_operatore);

    if (!attrezzatura || !dataPren || !utente || !email) {
      return NextResponse.json(
        { error: "Seleziona mezzo, data richiesta, azienda/operatore ed email." },
        { status: 400 }
      );
    }

    // Controllo anti-sovrapposizione sulla stessa data per lo stesso mezzo
    const { data: conflict } = await sb
      .from("prenotazioni")
      .select("id")
      .eq("attrezzatura", attrezzatura)
      .eq("data_prenotazione", dataPren)
      .neq("stato", "Annullata")
      .limit(1);

    if (conflict && conflict.length > 0) {
      return NextResponse.json(
        {
          error: `Il mezzo "${attrezzatura}" risulta già prenotato per il ${dataPren}. Scegli un'altra data.`,
        },
        { status: 409 }
      );
    }

    const labelAttrezzatura = conOperatore
      ? `${attrezzatura} (con operatore abilitato)`
      : attrezzatura;

    const { error } = await sb.from("prenotazioni").insert({
      attrezzatura: labelAttrezzatura,
      data_prenotazione: dataPren,
      utente,
      email_utente: email,
      stato: "In attesa",
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      {
        ok: true,
        message: `Prenotazione registrata per "${labelAttrezzatura}" il ${dataPren}. Riceverai conferma dal coordinamento del Parco Macchine.`,
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Errore prenotazione mezzo" },
      { status: 500 }
    );
  }
}
