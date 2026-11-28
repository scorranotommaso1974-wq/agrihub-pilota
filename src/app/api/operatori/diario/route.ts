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
    .from("diario_operazioni")
    .select("*")
    .eq("codice_produttore", auth.profilo.codice_produttore)
    .order("data_operazione", { ascending: false })
    .limit(50);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ operazioni: data ?? [] });
}

export async function POST(req: NextRequest) {
  const auth = await getAuthenticatedOperator();
  const sb = getSupabaseAdmin();
  if (!auth || !sb) {
    return NextResponse.json({ error: "Non autenticato." }, { status: 401 });
  }

  const body = await req.json();
  if (!body.data_operazione || !body.tipo_operazione) {
    return NextResponse.json(
      { error: "Data e tipologia di operazione sono obbligatorie." },
      { status: 400 }
    );
  }

  const payload = {
    codice_produttore: auth.profilo.codice_produttore,
    produttore: auth.profilo.nome_azienda,
    data_operazione: String(body.data_operazione),
    tipo_operazione: String(body.tipo_operazione).trim(),
    coltura: body.coltura ? String(body.coltura).trim() : null,
    appezzamento: body.appezzamento ? String(body.appezzamento).trim() : null,
    note: body.note ? String(body.note).trim() : null,
    quantita: body.quantita ? parseFloat(String(body.quantita)) : null,
    unita_misura: body.unita_misura ? String(body.unita_misura).trim() : null,
    prodotto_usato: body.prodotto_usato ? String(body.prodotto_usato).trim() : null,
    codice_lotto: body.codice_lotto ? parseInt(String(body.codice_lotto), 10) : null,
    nome_lotto: body.nome_lotto ? String(body.nome_lotto).trim() : null,
  };

  const { data, error } = await sb
    .from("diario_operazioni")
    .insert(payload)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true, operazione: data }, { status: 201 });
}
