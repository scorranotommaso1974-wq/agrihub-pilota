import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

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
    const action = body.action || "registra_terreno";

    if (action === "richiesta_comodato") {
      const { terreno_id, richiedente, email_richiedente, telefono, progetto } = body;
      if (!terreno_id || !richiedente || !email_richiedente || !progetto) {
        return NextResponse.json(
          { error: "Compila tutti i campi obbligatori per la richiesta di comodato." },
          { status: 400 }
        );
      }
      const { error } = await sb.from("richieste_comodato").insert({
        terreno_id: Number(terreno_id),
        richiedente: String(richiedente).trim(),
        email_richiedente: String(email_richiedente).trim().toLowerCase(),
        telefono: telefono ? String(telefono).trim() : "",
        progetto: String(progetto).trim(),
        stato: "in_attesa",
      });
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      return NextResponse.json({
        ok: true,
        message: "Richiesta di comodato inviata! Il Comune di Taviano verificherà la candidatura.",
      });
    }

    // Default: registra_terreno
    const { proprietario, email_proprietario, tipo, superficie_mq, indirizzo, descrizione, lat, lng } = body;
    if (!proprietario || !email_proprietario || !tipo || !superficie_mq) {
      return NextResponse.json(
        { error: "Compila proprietario, email, tipologia e superficie in mq." },
        { status: 400 }
      );
    }

    const { error } = await sb.from("terreni").insert({
      proprietario: String(proprietario).trim(),
      email_proprietario: String(email_proprietario).trim().toLowerCase(),
      tipo: String(tipo).trim(),
      superficie_mq: Number(superficie_mq),
      indirizzo: indirizzo ? String(indirizzo).trim() : "Taviano (LE)",
      descrizione: descrizione ? String(descrizione).trim() : "",
      lat: lat ? Number(lat) : null,
      lng: lng ? Number(lng) : null,
      disponibile: false, // In attesa verifica comunale
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      ok: true,
      message: "Terreno segnalato con successo! Sarà visibile sulla mappa dopo verifica del Comune di Taviano.",
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Errore interno" },
      { status: 500 }
    );
  }
}
