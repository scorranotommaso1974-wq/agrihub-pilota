import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";

function generateShortCode(
  corso: string,
  kind: "tour" | "solar" | "night" = "tour"
): string {
  const prefix =
    kind === "night"
      ? "NM"
      : kind === "solar"
      ? "SO"
      : corso.toLowerCase().includes("erasmus")
      ? "ER"
      : "AH";
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${prefix}-${code}`;
}

export async function GET(req: NextRequest) {
  const sb = getSupabaseAdmin();
  if (!sb) {
    return NextResponse.json({ tours: [], connected: false });
  }

  const { searchParams } = new URL(req.url);
  const codice = searchParams.get("codice")?.trim();
  const corso = searchParams.get("corso")?.trim();
  const includeFull = searchParams.get("full") === "1";

  if (codice) {
    const { data, error } = await sb
      .from("tour_virtuali")
      .select("*")
      .eq("codice_breve", codice)
      .eq("pubblicato", true)
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    if (!data) {
      return NextResponse.json({ error: "Tour non trovato." }, { status: 404 });
    }
    return NextResponse.json({ tour: data, connected: true });
  }

  const selectCols = includeFull
    ? "*"
    : "id, created_at, codice_breve, titolo, slogan, team, classe_corso, territorio, piattaforma, lingua, cover_image, num_tappe, pubblicato";

  let query = sb
    .from("tour_virtuali")
    .select(selectCols)
    .eq("pubblicato", true)
    .order("created_at", { ascending: false })
    .limit(100);

  if (corso && corso !== "TUTTI") {
    query = query.eq("classe_corso", corso);
  }

  const { data, error } = await query;
  if (error) {
    // Graceful hint if SQL migration 011 has not been executed yet
    if (error.message.includes("tour_virtuali") || error.code === "42P01") {
      return NextResponse.json({
        tours: [],
        connected: true,
        needsMigration: true,
      });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ tours: data ?? [], connected: true });
}

export async function POST(req: NextRequest) {
  try {
    const sb = getSupabaseAdmin();
    if (!sb) {
      return NextResponse.json(
        { error: "Database Supabase non configurato su questo ambiente." },
        { status: 503 }
      );
    }

    const rawText = await req.text();
    if (rawText.length > 4_200_000) {
      return NextResponse.json(
        {
          error:
            "Il tour supera 4 MB (troppe foto pesanti caricate). Riduci una foto o usa la galleria integrata e riprova.",
        },
        { status: 413 }
      );
    }

    const body = JSON.parse(rawText) as {
      titolo?: string;
      slogan?: string;
      team?: string;
      classe_corso?: string;
      territorio?: string;
      piattaforma?: string;
      lingua?: string;
      scenes?: Array<{ image?: string }>;
      planets?: Array<{ image?: string }>;
      guardians?: Array<{ image?: string }>;
      tour_json?: unknown;
    };

    const titolo = String(body.titolo || "").trim();
    const team = String(body.team || "").trim();
    const classeCorso = String(body.classe_corso || "AgriHub").trim();
    const isNight =
      body.piattaforma === "notti-masseria" ||
      (Array.isArray(body.guardians) && body.guardians.length > 0);
    const isSolar =
      !isNight &&
      (body.piattaforma === "sistema-solare" ||
        (Array.isArray(body.planets) && body.planets.length > 0));
    const scenes = Array.isArray(body.scenes) ? body.scenes : [];
    const planets = Array.isArray(body.planets) ? body.planets : [];
    const guardians = Array.isArray(body.guardians) ? body.guardians : [];
    const itemCount = isNight
      ? guardians.length
      : isSolar
      ? planets.length
      : scenes.length;

    if (titolo.length < 3) {
      return NextResponse.json(
        { error: "Inserisci un titolo valido (almeno 3 caratteri)." },
        { status: 400 }
      );
    }
    if (team.length < 2) {
      return NextResponse.json(
        { error: "Inserisci il nome del Team o Codice Studente prima di consegnare." },
        { status: 400 }
      );
    }
    if (itemCount === 0) {
      return NextResponse.json(
        { error: "Aggiungi almeno un elemento prima di consegnare." },
        { status: 400 }
      );
    }

    const firstImg = isNight
      ? "/images/salento-hero.jpg"
      : isSolar
      ? "/images/salento-hero.jpg"
      : typeof scenes[0]?.image === "string" && scenes[0].image.length > 0
      ? scenes[0].image
      : "/images/salento-uliveto.jpg";
    const coverImage =
      firstImg.length > 180_000 ? "/images/salento-uliveto.jpg" : firstImg;

    const kindTag = isNight ? "night" : isSolar ? "solar" : "tour";
    const codiceBreve = generateShortCode(classeCorso, kindTag);
    const tourPayload =
      body.tour_json ??
      (isNight
        ? {
            kind: "notti-masseria",
            teamName: team,
            corso: classeCorso,
            guardians,
          }
        : isSolar
        ? {
            kind: "sistema-solare",
            teamName: team,
            corso: classeCorso,
            lang: body.lingua || "it-IT",
            planets,
          }
        : {
            platform: body.piattaforma || "pilota",
            lang: body.lingua || "it-IT",
            corso: classeCorso,
            title: titolo,
            slogan: String(body.slogan || "").trim(),
            team,
            place: String(body.territorio || "Salento (LE)").trim(),
            scenes,
          });

    const { data, error } = await sb
      .from("tour_virtuali")
      .insert({
        codice_breve: codiceBreve,
        titolo: titolo.slice(0, 140),
        slogan: String(body.slogan || "").trim().slice(0, 220),
        team: team.slice(0, 100),
        classe_corso: classeCorso.slice(0, 60),
        territorio: String(body.territorio || "Salento (LE)").trim().slice(0, 100),
        piattaforma: isNight
          ? "notti-masseria"
          : isSolar
          ? "sistema-solare"
          : String(body.piattaforma || "pilota").slice(0, 30),
        lingua: String(body.lingua || "it-IT").slice(0, 10),
        cover_image: coverImage,
        num_tappe: itemCount,
        tour_json: tourPayload,
        pubblicato: true,
      })
      .select("id, created_at, codice_breve, titolo, team, classe_corso, lingua, num_tappe")
      .single();

    if (error) {
      if (error.message.includes("tour_virtuali") || error.code === "42P01") {
        return NextResponse.json(
          {
            error:
              "Tabella tour_virtuali non ancora creata su Supabase: esegui supabase/011_tour_virtuali.sql nel SQL Editor.",
          },
          { status: 503 }
        );
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      {
        ok: true,
        tour: data,
        sharePath: `/tour/${data.codice_breve}`,
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Errore consegna tour" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const sb = getSupabaseAdmin();
  if (!sb) {
    return NextResponse.json(
      { error: "Database Supabase non configurato." },
      { status: 503 }
    );
  }

  const { searchParams } = new URL(req.url);
  const codice = searchParams.get("codice")?.trim();
  if (!codice) {
    return NextResponse.json({ error: "Codice tour mancante." }, { status: 400 });
  }

  // Autorizzazione: sessione Area Operatori Supabase OPPURE codice docente configurato
  let authorized = false;
  const serverSb = await createServerSupabaseClient();
  if (serverSb) {
    const {
      data: { user },
    } = await serverSb.auth.getUser();
    if (user) authorized = true;
  }

  const docentePin = req.headers.get("x-docente-pin")?.trim() || "";
  const expectedPin = process.env.TOUR_DOCENTE_PIN || "DEVITI-DOCENTE";
  if (docentePin && docentePin === expectedPin) {
    authorized = true;
  }

  if (!authorized) {
    return NextResponse.json(
      {
        error:
          "Solo il docente (login Area Operatori o codice moderazione) può rimuovere un tour consegnato.",
      },
      { status: 401 }
    );
  }

  const { error } = await sb
    .from("tour_virtuali")
    .delete()
    .eq("codice_breve", codice);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, deleted: codice });
}
