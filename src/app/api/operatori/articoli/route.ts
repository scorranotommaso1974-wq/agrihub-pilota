import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getAuthenticatedOperator } from "@/app/api/operatori/profilo/route";

export async function GET() {
  const auth = await getAuthenticatedOperator();
  const sb = getSupabaseAdmin();
  if (!auth || !sb) {
    return NextResponse.json({ error: "Non autenticato." }, { status: 401 });
  }

  const { data, error } = await sb
    .from("Articoli")
    .select("*")
    .eq("Codice Produttore", auth.profilo.codice_produttore)
    .order("Codice articolo", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ articoli: data ?? [] });
}

export async function POST(req: NextRequest) {
  const auth = await getAuthenticatedOperator();
  const sb = getSupabaseAdmin();
  if (!auth || !sb) {
    return NextResponse.json({ error: "Non autenticato." }, { status: 401 });
  }

  try {
    const d = await req.json();
    if (!d.nome || !d.cat || !d.prezzo) {
      return NextResponse.json(
        { error: "Nome prodotto, categoria e prezzo sono obbligatori." },
        { status: 400 }
      );
    }

    // Genera codice articolo atomico lato DB
    let nextCode = Math.floor(Date.now() / 1000);
    const rpc = await sb.rpc("next_article_code");
    if (typeof rpc.data === "number") {
      nextCode = rpc.data;
    } else {
      const { data: maxRow } = await sb
        .from("Articoli")
        .select('"Codice articolo"')
        .order("Codice articolo", { ascending: false })
        .limit(1);
      if (maxRow && maxRow.length > 0) {
        nextCode = Number((maxRow[0] as Record<string, unknown>)["Codice articolo"]) + 1;
      }
    }

    const payload = {
      "Codice articolo": nextCode,
      "Nome Prodotto": String(d.nome).trim(),
      Categoria: String(d.cat).trim(),
      "Prezzo al lotto": parseFloat(String(d.prezzo).replace(",", ".")),
      "Disponibilità": parseInt(String(d.dispo ?? 0), 10) || 0,
      "URL immagine": d.img ? String(d.img).trim() : "",
      Descrizione: d.desc ? String(d.desc).trim() : "",
      Latitudine: d.lat ? parseFloat(String(d.lat)) : 40.0333,
      Longitudine: d.lng ? parseFloat(String(d.lng)) : 18.0667,
      "Indirizzo Email del produttore": auth.email,
      Produttore: auth.profilo.nome_azienda,
      "Codice Produttore": auth.profilo.codice_produttore,
      Biologico: Boolean(d.bio),
      nichel_free: Boolean(d.nichelFree),
      pH: d.ph ? parseFloat(String(d.ph)) : null,
      paese_origine: d.paeseOrigine ? String(d.paeseOrigine).trim() : "Italia",
      regione_origine: d.regioneOrigine ? String(d.regioneOrigine).trim() : "Puglia — Salento",
      tipo_operatore: "produttore",
      numero_lotto: d.numeroLotto ? String(d.numeroLotto).trim() : `TAV-${nextCode}`,
      certificazioni: Array.isArray(d.certificazioni)
        ? d.certificazioni
        : String(d.certificazioni || "")
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
    };

    const { data, error } = await sb
      .from("Articoli")
      .insert(payload)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ ok: true, articolo: data }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Errore creazione lotto" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await getAuthenticatedOperator();
  const sb = getSupabaseAdmin();
  if (!auth || !sb) {
    return NextResponse.json({ error: "Non autenticato." }, { status: 401 });
  }

  const body = await req.json();
  const codice = parseInt(String(body.codice_articolo), 10);
  if (!Number.isFinite(codice)) {
    return NextResponse.json({ error: "Codice articolo non valido." }, { status: 400 });
  }

  const updates: Record<string, unknown> = {};
  if (body.disponibilita !== undefined) {
    updates["Disponibilità"] = Math.max(0, parseInt(String(body.disponibilita), 10) || 0);
  }
  if (body.nichel_free !== undefined) {
    updates["nichel_free"] = Boolean(body.nichel_free);
  }

  // Sicurezza lato server: l'operatore può aggiornare SOLO i propri lotti!
  const { error } = await sb
    .from("Articoli")
    .update(updates)
    .eq("Codice articolo", codice)
    .eq("Codice Produttore", auth.profilo.codice_produttore);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
