import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

const AREE_ESPERTI = [
  "Agronomo & Gestione Suolo / Irrigazione",
  "Maestro Potatore & Ulivi / Frutteti",
  "Floricoltura & Serre (Garofani di Taviano)",
  "Trasformazione Artigianale & Filiera Corta",
  "Tutor Digitale Agri-Hub & Mercati",
];

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const espertoArea = String(body.esperto_area || "").trim();
    const nome = String(body.nome_richiedente || "").trim();
    const aziendaOScuola = String(body.azienda_o_scuola || "").trim().slice(0, 120);
    const email = String(body.email_contatto || "").trim();
    const modalita = String(body.modalita || "In presenza a Taviano").trim().slice(0, 60);
    const dataPreferita = String(body.data_preferita || "").trim().slice(0, 40);
    const argomento = String(body.argomento || "").trim();

    if (!AREE_ESPERTI.includes(espertoArea)) {
      return NextResponse.json(
        { error: "Seleziona un'area di competenza valida per l'esperto." },
        { status: 400 }
      );
    }
    if (nome.length < 2) {
      return NextResponse.json(
        { error: "Inserisci il tuo nome o il nome della tua squadra/azienda." },
        { status: 400 }
      );
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Inserisci un indirizzo email valido per ricevere la conferma dell'incontro." },
        { status: 400 }
      );
    }
    if (argomento.length < 8) {
      return NextResponse.json(
        { error: "Descrivi brevemente (almeno 8 caratteri) di cosa vorresti parlare con l'esperto." },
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
            "Richiesta registrata in modalità anteprima locale. Su Supabase attivo verrà salvata nella tabella incontri_esperti.",
        },
        { status: 201 }
      );
    }

    const { error } = await sb.from("incontri_esperti").insert({
      esperto_area: espertoArea,
      nome_richiedente: nome.slice(0, 100),
      azienda_o_scuola: aziendaOScuola,
      email_contatto: email.slice(0, 120),
      modalita,
      data_preferita: dataPreferita,
      argomento: argomento.slice(0, 800),
      stato: "In attesa",
    });

    if (error) {
      return NextResponse.json(
        {
          error:
            "Tabella incontri_esperti non ancora creata: esegui supabase/007_feedback_studenti.sql in Supabase.",
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        salvatoSuDb: true,
        message:
          "Richiesta inviata con successo! Il coordinamento Agri-Hub ti confermerà data e luogo dell'incontro con l'esperto.",
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Errore tecnico nell'invio della richiesta di incontro." },
      { status: 500 }
    );
  }
}
