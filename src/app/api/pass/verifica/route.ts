import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import type { PassOperatore, PassVerificaResult } from "@/types/agrihub";

export async function POST(req: NextRequest) {
  try {
    const sb = getSupabaseAdmin();
    if (!sb) {
      return NextResponse.json(
        { valido: false, messaggio: "Database Supabase non configurato." },
        { status: 503 }
      );
    }

    const body = await req.json();
    const rawCode = String(body.codice_qr || "").trim();
    const varco = String(body.varco || "Varco Mercato Taviano").trim();

    if (!rawCode) {
      return NextResponse.json<PassVerificaResult>(
        { valido: false, messaggio: "Inserisci o scansiona un codice pass valido." },
        { status: 400 }
      );
    }

    // Supporta anche QR che contengono URL completi tipo .../pass?code=AGH-...
    const match = rawCode.match(/AGH-\d{8}-[A-Z0-9]+/i);
    const codice = (match ? match[0] : rawCode).toUpperCase();

    const { data, error } = await sb
      .from("pass_operatori")
      .select("*")
      .eq("codice_qr", codice)
      .limit(1);

    if (error) {
      return NextResponse.json<PassVerificaResult>(
        { valido: false, messaggio: "Errore database: " + error.message },
        { status: 500 }
      );
    }

    if (!data || data.length === 0) {
      return NextResponse.json<PassVerificaResult>({
        valido: false,
        stato: "NON_TROVATO",
        codice_qr: codice,
        messaggio: "Pass non trovato nel registro comunale.",
      });
    }

    const pass = data[0] as PassOperatore;
    const scadenzaDate = new Date(pass.data_scadenza);
    const scadenzaFormatted = Number.isNaN(scadenzaDate.getTime())
      ? "N/D"
      : scadenzaDate.toLocaleDateString("it-IT");

    if (pass.stato === "SOSPESO") {
      return NextResponse.json<PassVerificaResult>({
        valido: false,
        stato: "SOSPESO",
        nome: pass.nome_operatore,
        tipo: pass.tipo,
        durata: pass.durata,
        scadenza: scadenzaFormatted,
        codice_qr: pass.codice_qr,
        messaggio: "Pass SOSPESO. Rivolgersi all'ufficio direzione mercati.",
      });
    }

    if (pass.stato === "IN_ATTESA") {
      return NextResponse.json<PassVerificaResult>({
        valido: false,
        stato: "IN_ATTESA",
        nome: pass.nome_operatore,
        tipo: pass.tipo,
        durata: pass.durata,
        scadenza: scadenzaFormatted,
        codice_qr: pass.codice_qr,
        messaggio: "Pass NON ATTIVO — in attesa di conferma/incasso allo sportello comunale.",
      });
    }

    if (!Number.isNaN(scadenzaDate.getTime()) && new Date() > scadenzaDate) {
      await sb
        .from("pass_operatori")
        .update({ stato: "SCADUTO" })
        .eq("id", pass.id);
      return NextResponse.json<PassVerificaResult>({
        valido: false,
        stato: "SCADUTO",
        nome: pass.nome_operatore,
        tipo: pass.tipo,
        durata: pass.durata,
        scadenza: scadenzaFormatted,
        codice_qr: pass.codice_qr,
        messaggio: "Pass SCADUTO. È necessario richiedere un rinnovo.",
      });
    }

    // PASS VALIDO -> registra log ingresso (non bloccante)
    await sb.from("log_accessi_mercato").insert({
      pass_id: pass.id,
      codice_qr: pass.codice_qr,
      varco,
    });

    return NextResponse.json<PassVerificaResult>({
      valido: true,
      stato: "ATTIVO",
      nome: pass.nome_operatore,
      tipo: pass.tipo,
      durata: pass.durata,
      scadenza: scadenzaFormatted,
      codice_qr: pass.codice_qr,
      messaggio: "Accesso consentito — ingresso registrato.",
    });
  } catch (err) {
    return NextResponse.json<PassVerificaResult>(
      {
        valido: false,
        messaggio: err instanceof Error ? err.message : "Errore verifica pass",
      },
      { status: 500 }
    );
  }
}
