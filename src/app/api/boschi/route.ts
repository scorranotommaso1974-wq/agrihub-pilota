import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export interface AdesioneBoscoPubblica {
  id: number;
  created_at: string;
  titolo_progetto: string;
  ruolo_adesione: string;
  comune: string;
  superficie_mq: number;
  stato_terreno: string;
  specie_scelte: string[];
  note_pubbliche: string;
}

export const BOSCHI_FALLBACK: AdesioneBoscoPubblica[] = [
  {
    id: 1,
    created_at: "2026-12-01T08:00:00Z",
    titolo_progetto: "Bosco Didattico FSE+ · Corridoio Impollinatori",
    ruolo_adesione: "Scuola / Progetto FSE+ Cittadinanza Ambientale",
    comune: "Taviano — Casarano (LE)",
    superficie_mq: 3500,
    stato_terreno: "Terreno incolto / post-Xylella",
    specie_scelte: [
      "Leccio",
      "Quercia Vallonea",
      "Corbezzolo",
      "Prato Edibile Coltivato",
    ],
    note_pubbliche:
      "Percorso scolastico di cittadinanza ambientale per ricreare ombra, microclima e rifugio per api, farfalle, ricci e civette.",
  },
  {
    id: 2,
    created_at: "2026-12-02T08:00:00Z",
    titolo_progetto: "Macchia Mediterranea di Contrada Mancaversa",
    ruolo_adesione: "Proprietario terreno",
    comune: "Taviano (LE)",
    superficie_mq: 5000,
    stato_terreno: "Ex uliveto post-Xylella",
    specie_scelte: ["Carrubo", "Mirto", "Lentisco", "Roverella"],
    note_pubbliche:
      "Messa a dimora di specie autoctone resistenti alla siccità e monitoraggio annuale satellitare Copernicus NDVI.",
  },
  {
    id: 3,
    created_at: "2026-12-03T08:00:00Z",
    titolo_progetto: "Oasi della Fauna & Siepi Campestri Salentine",
    ruolo_adesione: "Associazione / Volontari",
    comune: "Matino — Taviano (LE)",
    superficie_mq: 2200,
    stato_terreno: "Campo abbandonato con muretti a secco",
    specie_scelte: [
      "Leccio",
      "Carrubo",
      "Rosmarino & Timo",
      "Mandorlo selvatico",
    ],
    note_pubbliche:
      "Recupero di muretti a secco e siepi nettarifere per favorire il ritorno di upupe, ricci e impollinatori locali.",
  },
];

export async function GET() {
  const sb = getSupabaseAdmin();
  if (!sb) {
    return NextResponse.json({
      ok: true,
      fonte: "fallback",
      adesioni: BOSCHI_FALLBACK,
    });
  }

  try {
    // Non seleziona mai email_contatto per tutela privacy
    const { data, error } = await sb
      .from("campagna_boschi")
      .select(
        "id,created_at,titolo_progetto,ruolo_adesione,comune,superficie_mq,stato_terreno,specie_scelte,note_pubbliche"
      )
      .eq("pubblicato", true)
      .order("id", { ascending: false })
      .limit(40);

    if (error || !data || data.length === 0) {
      return NextResponse.json({
        ok: true,
        fonte: "fallback",
        adesioni: BOSCHI_FALLBACK,
      });
    }

    return NextResponse.json({
      ok: true,
      fonte: "supabase",
      adesioni: data,
    });
  } catch {
    return NextResponse.json({
      ok: true,
      fonte: "fallback",
      adesioni: BOSCHI_FALLBACK,
    });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const titolo = String(body.titolo_progetto || "").trim().slice(0, 120);
    const ruolo = String(body.ruolo_adesione || "Proprietario terreno")
      .trim()
      .slice(0, 80);
    const comune = String(body.comune || "Taviano (LE)").trim().slice(0, 80);
    const superficie = Math.round(Number(body.superficie_mq || 0));
    const statoTerreno = String(
      body.stato_terreno || "Terreno incolto / post-Xylella"
    )
      .trim()
      .slice(0, 100);
    const email = String(body.email_contatto || "").trim().toLowerCase().slice(0, 120);
    const notePubbliche = String(body.note_pubbliche || "").trim().slice(0, 600);
    const specieRaw = Array.isArray(body.specie_scelte)
      ? body.specie_scelte
      : [];
    const specie = specieRaw
      .map((s: unknown) => String(s).trim().slice(0, 50))
      .filter((s: string) => s.length > 0)
      .slice(0, 8);

    if (titolo.length < 3) {
      return NextResponse.json(
        { error: "Inserisci un nome per il bosco o il progetto (almeno 3 caratteri)." },
        { status: 400 }
      );
    }
    if (!Number.isFinite(superficie) || superficie < 50 || superficie > 5000000) {
      return NextResponse.json(
        { error: "Inserisci una superficie stimata valida (tra 50 e 5.000.000 m²)." },
        { status: 400 }
      );
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Inserisci un'email valida (resterà privata, solo per il coordinamento)." },
        { status: 400 }
      );
    }

    const sb = getSupabaseAdmin();
    if (!sb) {
      return NextResponse.json(
        {
          ok: true,
          adesione: {
            id: Date.now(),
            created_at: new Date().toISOString(),
            titolo_progetto: titolo,
            ruolo_adesione: ruolo,
            comune,
            superficie_mq: superficie,
            stato_terreno: statoTerreno,
            specie_scelte: specie.length > 0 ? specie : ["Leccio", "Carrubo"],
            note_pubbliche: notePubbliche,
          },
          message:
            "Adesione registrata in anteprima locale! Su Supabase verrà aggiunta alla mappa dei nuovi boschi del Salento.",
        },
        { status: 201 }
      );
    }

    const { data, error } = await sb
      .from("campagna_boschi")
      .insert({
        titolo_progetto: titolo,
        ruolo_adesione: ruolo,
        comune,
        superficie_mq: superficie,
        stato_terreno: statoTerreno,
        specie_scelte: specie.length > 0 ? specie : ["Leccio", "Carrubo"],
        note_pubbliche: notePubbliche,
        email_contatto: email,
        pubblicato: true,
      })
      .select(
        "id,created_at,titolo_progetto,ruolo_adesione,comune,superficie_mq,stato_terreno,specie_scelte,note_pubbliche"
      )
      .single();

    if (error) {
      return NextResponse.json(
        {
          error:
            "Tabella campagna_boschi non ancora creata: esegui supabase/010_campagna_boschi.sql in Supabase.",
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        adesione: data,
        message: `Grazie! "${titolo}" è entrato ufficialmente nella campagna «Trasforma il tuo Campo in un Bosco»!`,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Errore tecnico nel salvataggio dell'adesione." },
      { status: 500 }
    );
  }
}
