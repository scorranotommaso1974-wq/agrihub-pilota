import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getAuthenticatedOperator } from "@/app/api/operatori/profilo/route";

function generateQrCode(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `AGH-${y}${m}${d}-${rand}`;
}

export async function GET() {
  const sb = getSupabaseAdmin();
  if (!sb) {
    return NextResponse.json({
      connected: false,
      tipologie: [],
      isAuthenticated: false,
      passList: [],
      accessiOggi: 0,
    });
  }

  const tipRes = await sb
    .from("pass_tipologie")
    .select("*")
    .eq("attivo", true)
    .order("tipo", { ascending: true })
    .order("durata_giorni", { ascending: true });

  const auth = await getAuthenticatedOperator();
  if (!auth) {
    return NextResponse.json({
      connected: true,
      tipologie: tipRes.data ?? [],
      isAuthenticated: false,
      passList: [],
      accessiOggi: 0,
    });
  }

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const [passRes, accessiRes] = await Promise.all([
    sb
      .from("pass_operatori")
      .select("*")
      .order("id", { ascending: false })
      .limit(150),
    sb
      .from("log_accessi_mercato")
      .select("id", { count: "exact", head: true })
      .gte("timestamp_accesso", startOfDay.toISOString()),
  ]);

  return NextResponse.json({
    connected: true,
    tipologie: tipRes.data ?? [],
    isAuthenticated: true,
    passList: passRes.data ?? [],
    accessiOggi: accessiRes.count ?? 0,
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
    const nome = String(body.nome || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const tax = body.tax ? String(body.tax).trim().toUpperCase() : null;
    const telefono = body.telefono ? String(body.telefono).trim() : null;
    const tipologiaId = Number(body.tipologia_id);
    const metodo = String(body.metodo || "SPORTELLO_COMUNE").trim();

    if (!nome || !email || !Number.isFinite(tipologiaId)) {
      return NextResponse.json(
        { error: "Compila nome azienda/operatore, email e seleziona una tipologia di pass." },
        { status: 400 }
      );
    }

    // Verifica prezzo e durata autorevoli lato server da pass_tipologie
    const { data: tipRows, error: tipErr } = await sb
      .from("pass_tipologie")
      .select("*")
      .eq("id", tipologiaId)
      .eq("attivo", true)
      .limit(1);

    if (tipErr || !tipRows || tipRows.length === 0) {
      return NextResponse.json(
        { error: "Tipologia di pass selezionata non trovata o non attiva." },
        { status: 400 }
      );
    }

    const tip = tipRows[0] as {
      tipo: string;
      durata: string;
      durata_giorni: number;
      prezzo: number;
    };

    const durataGiorni = Number(tip.durata_giorni) || 1;
    const prezzo = Number(tip.prezzo) || 0;
    const codiceQr = generateQrCode();
    const now = new Date();
    const scadenza = new Date(now.getTime() + durataGiorni * 24 * 60 * 60 * 1000);

    // Sicurezza: un pass emesso dal form pubblico nasce sempre IN_ATTESA fino a verifica/incasso allo sportello (o PagoPA)
    const stato = "IN_ATTESA";

    const payload = {
      codice_qr: codiceQr,
      nome_operatore: nome,
      email_operatore: email,
      tax_code: tax,
      telefono,
      tipo: tip.tipo,
      durata: tip.durata,
      durata_giorni: durataGiorni,
      prezzo,
      data_scadenza: scadenza.toISOString(),
      stato,
      pagato: false,
      metodo_pagamento: metodo,
    };

    const { data: inserted, error } = await sb
      .from("pass_operatori")
      .insert(payload)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      {
        ok: true,
        pass: inserted,
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Errore emissione pass" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await getAuthenticatedOperator();
  const sb = getSupabaseAdmin();
  if (!auth || !sb) {
    return NextResponse.json(
      { error: "Accesso riservato agli operatori comunali autenticati." },
      { status: 401 }
    );
  }

  const body = await req.json();
  const codiceQr = String(body.codice_qr || "").trim();
  const action = String(body.action || "").toUpperCase();

  if (!codiceQr || !["ATTIVA", "SOSPENDI"].includes(action)) {
    return NextResponse.json({ error: "Richiesta non valida." }, { status: 400 });
  }

  const updates =
    action === "ATTIVA"
      ? { stato: "ATTIVO", pagato: true }
      : { stato: "SOSPESO" };

  const { data, error } = await sb
    .from("pass_operatori")
    .update(updates)
    .eq("codice_qr", codiceQr)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true, pass: data });
}
