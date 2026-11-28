import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import type { ProfiloOperatore } from "@/types/agrihub";

export async function getAuthenticatedOperator(): Promise<{
  userId: string;
  email: string;
  profilo: ProfiloOperatore;
} | null> {
  const sbServer = await createServerSupabaseClient();
  const sbAdmin = getSupabaseAdmin();
  if (!sbServer || !sbAdmin) return null;

  const {
    data: { user },
  } = await sbServer.auth.getUser();
  if (!user || !user.email) return null;

  const { data: existing } = await sbAdmin
    .from("profili_operatori")
    .select("*")
    .eq("id", user.id)
    .limit(1);

  if (existing && existing.length > 0) {
    return {
      userId: user.id,
      email: user.email,
      profilo: existing[0] as ProfiloOperatore,
    };
  }

  // Auto-crea il profilo alla prima autenticazione collegandolo a un eventuale codice in Utenti
  let codiceProduttore: number | null = null;
  const legacy = await sbAdmin
    .from("Utenti")
    .select('"Codice","Nome Azienda","Partita IVA","Indirizzo Sede Legale"')
    .ilike("Indirizzo email", user.email)
    .limit(1);

  let nomeAzienda = String(user.user_metadata?.nome_azienda || user.email.split("@")[0]);
  let piva = String(user.user_metadata?.partita_iva || "");
  let sede = String(user.user_metadata?.sede || "Taviano (LE)");

  if (legacy.data && legacy.data.length > 0) {
    const row = legacy.data[0] as Record<string, unknown>;
    codiceProduttore = Number(row["Codice"]) || null;
    if (row["Nome Azienda"]) nomeAzienda = String(row["Nome Azienda"]);
    if (row["Partita IVA"]) piva = String(row["Partita IVA"]);
    if (row["Indirizzo Sede Legale"]) sede = String(row["Indirizzo Sede Legale"]);
  }

  if (!codiceProduttore) {
    const rpc = await sbAdmin.rpc("next_producer_code");
    codiceProduttore =
      typeof rpc.data === "number"
        ? rpc.data
        : Math.floor(100000 + Math.random() * 899999);
  }

  const nuovo: ProfiloOperatore = {
    id: user.id,
    codice_produttore: codiceProduttore,
    nome_azienda: nomeAzienda,
    email: user.email,
    ruolo: "PRODUTTORE",
    partita_iva: piva,
    sede,
    verificato: true,
  };

  const { data: inserted } = await sbAdmin
    .from("profili_operatori")
    .insert(nuovo)
    .select("*")
    .single();

  return {
    userId: user.id,
    email: user.email,
    profilo: (inserted as ProfiloOperatore) || nuovo,
  };
}

export async function GET() {
  const auth = await getAuthenticatedOperator();
  if (!auth) {
    return NextResponse.json({ error: "Non autenticato." }, { status: 401 });
  }
  return NextResponse.json({ profilo: auth.profilo });
}

export async function PATCH(req: NextRequest) {
  const auth = await getAuthenticatedOperator();
  const sbAdmin = getSupabaseAdmin();
  if (!auth || !sbAdmin) {
    return NextResponse.json({ error: "Non autenticato." }, { status: 401 });
  }
  const body = await req.json();
  const updates = {
    nome_azienda: body.nome_azienda
      ? String(body.nome_azienda).trim()
      : auth.profilo.nome_azienda,
    partita_iva:
      body.partita_iva !== undefined
        ? String(body.partita_iva).trim()
        : auth.profilo.partita_iva,
    sede: body.sede ? String(body.sede).trim() : auth.profilo.sede,
  };

  const { data, error } = await sbAdmin
    .from("profili_operatori")
    .update(updates)
    .eq("id", auth.userId)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ profilo: data });
}
