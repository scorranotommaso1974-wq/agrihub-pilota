import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getAuthenticatedOperator } from "@/app/api/operatori/profilo/route";

export async function POST(req: NextRequest) {
  const auth = await getAuthenticatedOperator();
  const sb = getSupabaseAdmin();
  if (!auth || !sb) {
    return NextResponse.json({ error: "Non autenticato." }, { status: 401 });
  }

  const body = await req.json();
  if (!body.tipologia_scarto || !body.volume_stimato) {
    return NextResponse.json(
      { error: "Tipologia scarto e volume stimato sono obbligatori." },
      { status: 400 }
    );
  }

  const { error } = await sb.from("logistica_scarti").insert({
    produttore: auth.profilo.nome_azienda,
    tipologia_scarto: String(body.tipologia_scarto).trim(),
    volume_stimato: String(body.volume_stimato).trim(),
    posizione_gps: body.posizione_gps ? String(body.posizione_gps).trim() : "Taviano (LE)",
    stato_ritiro: "in_attesa",
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true }, { status: 201 });
}
