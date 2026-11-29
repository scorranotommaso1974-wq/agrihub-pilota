import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export interface OffertaLavoroPublic {
  id: number;
  created_at: string;
  azienda: string;
  localita: string;
  mansione: string;
  coltura: string;
  periodo: string;
  tipo_contratto: string;
  rete_qualita_inps: boolean;
  patentini_richiesti: string[];
  posti_disponibili: number;
  descrizione: string;
}

export interface DisponibilitaAnonima {
  id: number;
  comune_residenza: string;
  mansioni: string[];
  patentini_posseduti: string[];
  disponibile_dal: string | null;
  disponibile_formazione: boolean;
}

const OFFERTE_FALLBACK: OffertaLavoroPublic[] = [
  {
    id: 1,
    created_at: "2026-05-01T08:00:00Z",
    azienda: "Azienda Floricola Salento Verde (Pilota)",
    localita: "Taviano — Zona Serre",
    mansione: "Addetto Serra Floricola (Garofani & Recisi)",
    coltura: "Floricoltura in Serra",
    periodo: "Stagione Primaverile / Autunnale",
    tipo_contratto: "CCNL Operai Agricoli e Florovivaisti (Tempo Determinato)",
    rete_qualita_inps: true,
    patentini_richiesti: ["Sicurezza D.Lgs. 81/08", "Patentino Fitosanitario"],
    posti_disponibili: 2,
    descrizione:
      "Cura colturale in serra, irrigazione mirata e confezionamento fiori recisi per il Mercato Floricolo di Taviano. DPI forniti dall'azienda.",
  },
  {
    id: 2,
    created_at: "2026-05-02T08:00:00Z",
    azienda: "Cooperativa Ortofrutticola Basso Salento (Pilota)",
    localita: "Taviano — Mancaversa",
    mansione: "Operatore Trattore & Agevolatore Raccolta",
    coltura: "Orticole (Pomodori, Zucchine)",
    periodo: "Maggio — Settembre",
    tipo_contratto: "CCNL Operai Agricoli (Tempo Determinato)",
    rete_qualita_inps: true,
    patentini_richiesti: ["Sicurezza D.Lgs. 81/08", "Patentino Trattori Agricoli"],
    posti_disponibili: 1,
    descrizione:
      "Conduzione trattore compatto e agevolatore raccolta in campo aperto nel pieno rispetto delle pause termiche e delle norme antinfortunistiche.",
  },
  {
    id: 3,
    created_at: "2026-05-03T08:00:00Z",
    azienda: "Oliveto Custode Terra Rossa (Pilota)",
    localita: "Taviano — Racale",
    mansione: "Potatore & Operatore Trinciasarmenti",
    coltura: "Olivicoltura & Frutteto",
    periodo: "Gennaio — Aprile",
    tipo_contratto: "CCNL Operai Agricoli (Stagionale)",
    rete_qualita_inps: false,
    patentini_richiesti: [
      "Sicurezza D.Lgs. 81/08",
      "Patentino Trattori Agricoli",
      "Corso Potatura / Motosega",
    ],
    posti_disponibili: 2,
    descrizione:
      "Potatura di riforma su giovani impianti post-Xylella e cippatura residui in campo con attrezzature certificate.",
  },
  {
    id: 4,
    created_at: "2026-05-04T08:00:00Z",
    azienda: "Rete Aziende Orticole Mercato di Taviano (Pilota)",
    localita: "Taviano — Area Mercato Ortofrutticolo",
    mansione: "Operatore Raccolta & Logistica Cassette",
    coltura: "Ortofrutta di Stagione",
    periodo: "Tutto l'anno (picchi stagionali)",
    tipo_contratto: "CCNL Operai Agricoli e Florovivaisti",
    rete_qualita_inps: true,
    patentini_richiesti: ["Sicurezza D.Lgs. 81/08"],
    posti_disponibili: 3,
    descrizione:
      "Raccolta manuale con carrelli ergonomici, cernita qualitativa ed etichettatura lotti QR. Possibilità di formazione sicurezza iniziale prima dell'ingresso.",
  },
];

export async function GET() {
  const sb = getSupabaseAdmin();
  if (!sb) {
    return NextResponse.json({
      ok: true,
      fonte: "fallback",
      offerte: OFFERTE_FALLBACK,
      disponibilita: [] as DisponibilitaAnonima[],
    });
  }

  try {
    const [offRes, dispRes] = await Promise.all([
      sb
        .from("offerte_lavoro_agricolo")
        .select(
          "id,created_at,azienda,localita,mansione,coltura,periodo,tipo_contratto,rete_qualita_inps,patentini_richiesti,posti_disponibili,descrizione"
        )
        .eq("attiva", true)
        .eq("verificata", true)
        .order("created_at", { ascending: false })
        .limit(50),
      sb
        .from("disponibilita_lavoratori")
        .select(
          "id,comune_residenza,mansioni,patentini_posseduti,disponibile_dal,disponibile_formazione"
        )
        .eq("stato", "attiva")
        .order("created_at", { ascending: false })
        .limit(50),
    ]);

    const offerte =
      !offRes.error && offRes.data && offRes.data.length > 0
        ? (offRes.data as OffertaLavoroPublic[])
        : OFFERTE_FALLBACK;

    const disponibilita =
      !dispRes.error && dispRes.data
        ? (dispRes.data as DisponibilitaAnonima[])
        : [];

    return NextResponse.json({
      ok: true,
      fonte: !offRes.error && offRes.data && offRes.data.length > 0 ? "supabase" : "fallback",
      offerte,
      disponibilita,
    });
  } catch {
    return NextResponse.json({
      ok: true,
      fonte: "fallback",
      offerte: OFFERTE_FALLBACK,
      disponibilita: [],
    });
  }
}

export async function POST(req: NextRequest) {
  try {
    const sb = getSupabaseAdmin();
    if (!sb) {
      return NextResponse.json(
        { error: "Database Supabase non configurato in questo ambiente locale." },
        { status: 503 }
      );
    }

    const body = await req.json();
    const action = String(body.action || "");

    // 1. Candidatura lavoratore verso un'offerta specifica
    if (action === "candidati") {
      const nome = String(body.nome_candidato || "").trim();
      const email = String(body.email_candidato || "").trim().toLowerCase();
      const comune = String(body.comune || "Taviano (LE)").trim();
      const offertaId = body.offerta_id ? Number(body.offerta_id) : null;
      const offertaTitolo = String(body.offerta_titolo || "").trim();
      const patentiniDichiarati = Array.isArray(body.patentini_dichiarati)
        ? body.patentini_dichiarati.map((p: unknown) => String(p))
        : [];
      const patentiniRichiesti = Array.isArray(body.patentini_richiesti)
        ? body.patentini_richiesti.map((p: unknown) => String(p))
        : [];
      const messaggio = String(body.messaggio || "").trim();

      if (nome.length < 2 || !email.includes("@")) {
        return NextResponse.json(
          { error: "Inserisci nome e un indirizzo email valido per essere ricontattato." },
          { status: 400 }
        );
      }

      const mancanti = patentiniRichiesti.filter(
        (reqPat: string) => !patentiniDichiarati.includes(reqPat)
      );
      const matchPct =
        patentiniRichiesti.length > 0
          ? Math.round(
              ((patentiniRichiesti.length - mancanti.length) /
                patentiniRichiesti.length) *
                100
            )
          : 100;

      const { error } = await sb.from("candidature_lavoro").insert({
        offerta_id: offertaId && Number.isFinite(offertaId) ? offertaId : null,
        offerta_titolo: offertaTitolo.slice(0, 160),
        nome_candidato: nome.slice(0, 120),
        email_candidato: email.slice(0, 160),
        comune: comune.slice(0, 80),
        patentini_dichiarati: patentiniDichiarati,
        match_percentuale: matchPct,
        richiede_formazione: mancanti.length > 0,
        messaggio: messaggio.slice(0, 1000),
        stato: "inviata",
      });

      if (error) {
        return NextResponse.json(
          {
            error:
              "Tabella candidature_lavoro non ancora attiva: esegui supabase/005_lavoro_sicuro.sql su Supabase.",
          },
          { status: 500 }
        );
      }

      return NextResponse.json(
        {
          ok: true,
          matchPct,
          mancanti,
          message:
            mancanti.length === 0
              ? `Candidatura inviata con 100% di conformità patentini! L'azienda e lo sportello territoriale ti ricontatteranno per il colloquio e la verifica documentale.`
              : `Candidatura registrata (${matchPct}% patentini). Ti consigliamo di attivare subito il percorso gratuito nella sezione "Formati per Lavorare" per: ${mancanti.join(", ")}.`,
        },
        { status: 201 }
      );
    }

    // 2. Registrazione Passaporto Competenze & Disponibilità Lavoratore
    if (action === "disponibilita") {
      const nome = String(body.nome_referente || "").trim();
      const email = String(body.email_contatto || "").trim().toLowerCase();
      const comune = String(body.comune_residenza || "Taviano (LE)").trim();
      const mansioni = Array.isArray(body.mansioni)
        ? body.mansioni.map((m: unknown) => String(m))
        : [];
      const patentini = Array.isArray(body.patentini_posseduti)
        ? body.patentini_posseduti.map((p: unknown) => String(p))
        : [];
      const scadenza = body.scadenza_patentino
        ? String(body.scadenza_patentino)
        : null;
      const disponibileDal = body.disponibile_dal
        ? String(body.disponibile_dal)
        : null;
      const disponibileFormazione = Boolean(body.disponibile_formazione);
      const note = String(body.note || "").trim();

      if (nome.length < 2 || !email.includes("@") || mansioni.length === 0) {
        return NextResponse.json(
          {
            error:
              "Inserisci nome, email valida e almeno una mansione agricola di interesse.",
          },
          { status: 400 }
        );
      }

      const { error } = await sb.from("disponibilita_lavoratori").insert({
        nome_referente: nome.slice(0, 120),
        email_contatto: email.slice(0, 160),
        comune_residenza: comune.slice(0, 80),
        mansioni,
        patentini_posseduti: patentini,
        scadenza_patentino: scadenza || null,
        disponibile_dal: disponibileDal || null,
        disponibile_formazione: disponibileFormazione,
        note: note.slice(0, 800),
        stato: "attiva",
      });

      if (error) {
        return NextResponse.json(
          {
            error:
              "Tabella disponibilita_lavoratori non ancora attiva: esegui supabase/005_lavoro_sicuro.sql su Supabase.",
          },
          { status: 500 }
        );
      }

      return NextResponse.json(
        {
          ok: true,
          message:
            "Profilo competenze registrato! I tuoi dati di contatto restano riservati e visibili solo in forma anonima nella bacheca pubblica; sarai ricontattato per offerte regolari CCNL o corsi patentini.",
        },
        { status: 201 }
      );
    }

    // 3. Pubblicazione Fabbisogno Aziendale (soggetto a Patto Etico CCNL + verifica)
    if (action === "pubblica_offerta") {
      const azienda = String(body.azienda || "").trim();
      const localita = String(body.localita || "Taviano (LE)").trim();
      const mansione = String(body.mansione || "").trim();
      const coltura = String(body.coltura || "Ortofrutta & Floricoltura").trim();
      const periodo = String(body.periodo || "").trim();
      const tipoContratto = String(
        body.tipo_contratto || "CCNL Operai Agricoli e Florovivaisti"
      ).trim();
      const contattoEmail = String(body.contatto_email || "").trim().toLowerCase();
      const descrizione = String(body.descrizione || "").trim();
      const posti = Math.max(1, Math.min(50, Number(body.posti_disponibili || 1)));
      const reteQualita = Boolean(body.rete_qualita_inps);
      const pattoEtico = Boolean(body.patto_etico);
      const patentiniRichiesti = Array.isArray(body.patentini_richiesti) && body.patentini_richiesti.length > 0
        ? body.patentini_richiesti.map((p: unknown) => String(p))
        : ["Sicurezza D.Lgs. 81/08"];

      if (!pattoEtico) {
        return NextResponse.json(
          {
            error:
              "Per pubblicare un fabbisogno è obbligatorio sottoscrivere l'impegno al CCNL Agricolo e alla sicurezza D.Lgs. 81/08.",
          },
          { status: 400 }
        );
      }

      if (!azienda || !mansione || !periodo || !contattoEmail.includes("@")) {
        return NextResponse.json(
          {
            error:
              "Compila azienda, mansione, periodo stagionale e un'email aziendale valida.",
          },
          { status: 400 }
        );
      }

      const { error } = await sb.from("offerte_lavoro_agricolo").insert({
        azienda: azienda.slice(0, 140),
        localita: localita.slice(0, 100),
        mansione: mansione.slice(0, 140),
        coltura: coltura.slice(0, 100),
        periodo: periodo.slice(0, 100),
        tipo_contratto: tipoContratto.slice(0, 140),
        rete_qualita_inps: reteQualita,
        patentini_richiesti: patentiniRichiesti,
        posti_disponibili: posti,
        descrizione: descrizione.slice(0, 1000),
        contatto_email: contattoEmail.slice(0, 160),
        attiva: true,
        verificata: false, // Verifica preliminare anti-abuso prima della pubblicazione pubblica
      });

      if (error) {
        return NextResponse.json(
          {
            error:
              "Tabella offerte_lavoro_agricolo non ancora attiva: esegui supabase/005_lavoro_sicuro.sql su Supabase.",
          },
          { status: 500 }
        );
      }

      return NextResponse.json(
        {
          ok: true,
          message:
            "Fabbisogno aziendale registrato! Sarà pubblicato nella bacheca trasparente dopo la verifica dei requisiti CCNL e sicurezza.",
        },
        { status: 201 }
      );
    }

    return NextResponse.json({ error: "Azione non riconosciuta." }, { status: 400 });
  } catch {
    return NextResponse.json(
      { error: "Errore tecnico nella gestione della richiesta." },
      { status: 500 }
    );
  }
}
