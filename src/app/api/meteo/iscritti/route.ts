import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { COLTURE_BOLLETTINO } from "@/lib/bollettino-meteo";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("unsubscribe")?.trim() || "";
  if (!token || !UUID_REGEX.test(token)) {
    return new NextResponse(
      `<!DOCTYPE html><html lang="it"><body style="font-family:sans-serif;padding:40px;text-align:center;">
        <h2>Link di disiscrizione non valido</h2>
        <p>Se desideri gestire il bollettino meteo, torna su <a href="/ambiente">Agri-Hub Ambiente</a>.</p>
      </body></html>`,
      { status: 400, headers: { "Content-Type": "text/html; charset=utf-8" } }
    );
  }

  const sb = getSupabaseAdmin();
  if (sb) {
    await sb
      .from("iscritti_bollettino_meteo")
      .update({ attivo: false })
      .eq("unsubscribe_token", token);
  }

  return new NextResponse(
    `<!DOCTYPE html><html lang="it"><body style="font-family:sans-serif;padding:40px;max-width:520px;margin:0 auto;text-align:center;color:#1a241f;">
      <h2 style="color:#1b4332;">Disiscrizione completata</h2>
      <p>Non riceverai pi&ugrave; le email del Bollettino Meteo-Agricolo di Agri-Hub Taviano.</p>
      <p style="margin-top:24px;"><a href="/ambiente" style="background:#1b4332;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:600;">Torna alla Plancia Ambiente</a></p>
    </body></html>`,
    { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } }
  );
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const nome = String(body.nome || "").trim().slice(0, 80);
    const email = String(body.email || "").trim().toLowerCase().slice(0, 120);
    const coltureInput = String(body.colture || "Colture miste").trim();
    const colture = (COLTURE_BOLLETTINO as readonly string[]).includes(coltureInput)
      ? coltureInput
      : "Colture miste";
    const soloAllerte = Boolean(body.solo_allerte);

    if (nome.length < 2) {
      return NextResponse.json(
        { error: "Inserisci il tuo nome o il nome della tua azienda (almeno 2 caratteri)." },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Inserisci un indirizzo email valido per ricevere il bollettino meteo." },
        { status: 400 }
      );
    }

    const sb = getSupabaseAdmin();
    if (!sb) {
      return NextResponse.json(
        {
          ok: true,
          salvatoSuDb: false,
          message:
            "Iscrizione simulata in ambiente locale. Su Supabase attivo riceverai il bollettino automatico ogni mattina.",
        },
        { status: 201 }
      );
    }

    const { error } = await sb
      .from("iscritti_bollettino_meteo")
      .upsert(
        {
          nome,
          email,
          colture,
          solo_allerte: soloAllerte,
          attivo: true,
        },
        { onConflict: "email" }
      );

    if (error) {
      return NextResponse.json(
        {
          error:
            "Tabella iscritti_bollettino_meteo non ancora creata: esegui supabase/009_agente_meteo.sql in Supabase.",
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        salvatoSuDb: true,
        message: `Perfetto ${nome}! Riceverai il Bollettino Meteo-Agricolo per "${colture}" su ${email} (con disiscrizione in 1 clic).`,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Errore tecnico nella registrazione al bollettino meteo." },
      { status: 500 }
    );
  }
}
