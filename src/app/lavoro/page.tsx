import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { LavoroClient } from "@/components/lavoro/LavoroClient";
import type {
  DisponibilitaAnonima,
  OffertaLavoroPublic,
} from "@/app/api/lavoro/route";

export const dynamic = "force-dynamic";

const FALLBACK_OFFERTE: OffertaLavoroPublic[] = [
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

export default async function LavoroPage() {
  const sb = getSupabaseAdmin();
  let offerte: OffertaLavoroPublic[] = FALLBACK_OFFERTE;
  let disponibilita: DisponibilitaAnonima[] = [];
  let fonte = "fallback";

  if (sb) {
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

      if (!offRes.error && offRes.data && offRes.data.length > 0) {
        offerte = offRes.data as OffertaLavoroPublic[];
        fonte = "supabase";
      }
      if (!dispRes.error && dispRes.data) {
        disponibilita = dispRes.data as DisponibilitaAnonima[];
      }
    } catch {
      // Mantiene dati pilota fallback
    }
  }

  return (
    <LavoroClient
      initialOfferte={offerte}
      initialDisponibilita={disponibilita}
      fonte={fonte}
    />
  );
}
