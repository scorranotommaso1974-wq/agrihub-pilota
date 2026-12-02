import { getSupabaseAdmin } from "@/lib/supabase/admin";

export interface CanvasFields {
  partner_chiave: string;
  attivita_chiave: string;
  risorse_chiave: string;
  proposta_valore: string;
  relazioni_clienti: string;
  canali: string;
  segmenti_clienti: string;
  struttura_costi: string;
  flussi_ricavi: string;
}

export interface BusinessModelCanvasRecord extends CanvasFields {
  id: number;
  updated_at: string;
  azienda_slug: string;
  azienda_nome: string;
  ultima_analisi_ai: string;
}

export const CANVAS_FALLBACK: BusinessModelCanvasRecord[] = [
  {
    id: 1,
    updated_at: "2026-12-02T08:00:00Z",
    azienda_slug: "azienda-agricola-salentina",
    azienda_nome: "Azienda Agricola Salentina",
    partner_chiave:
      "Mercato Ortofrutticolo di Taviano, Comune di Taviano, agricoltori custodi del Basso Salento, trasportatori refrigerati locali, ITE De Viti De Marco.",
    attivita_chiave:
      "Coltivazione sostenibile di cultivar PAT/DOP in terra rossa, raccolta mattutina, confezionamento con lotto QR tracciabile e conferimento B2B.",
    risorse_chiave:
      "Terreni fertili a Taviano, semi custodi (Carota di Sant'Ippazio, Patata Sieglinde DOP, Cavolo Mugnulo), serre, mezzi condivisi Agri-Sharing e piattaforma Agri-Hub.",
    proposta_valore:
      "Ortaggi freschi a Km0 certificati e 100% tracciabili con QR Code: qualità superiore, storia del produttore e fornitura puntuale per mercati, ristoranti e famiglie.",
    relazioni_clienti:
      "Rapporto diretto in campo e al mercato, schede tracciabilità QR trasparenti, abbonamento settimanale cassette stagionali e sportello B2B dedicato.",
    canali:
      "Portale Agri-Hub (/aziende e /mercato), vendita diretta in azienda, Mercato all'ingrosso di Taviano, gruppi d'acquisto e ristorazione locale.",
    segmenti_clienti:
      "Grossisti del Mercato di Taviano, ristoranti e pizzerie a filiera corta, masserie didattiche, famiglie salentine e turisti enogastronomici.",
    struttura_costi:
      "Sementi e piantine locali, irrigazione ed energia, manutenzione serre e mezzi condivisi, imballaggi ecologici, logistica e commissioni di mercato.",
    flussi_ricavi:
      "Vendita ortaggi freschi B2B/B2C (IVA 4%), cassette degustazione stagionali, conferimento a trasformatori locali e giornate di raccolta in campo.",
    ultima_analisi_ai: "",
  },
  {
    id: 2,
    updated_at: "2026-12-02T08:05:00Z",
    azienda_slug: "masseria-didattica-salento",
    azienda_nome: "Masseria Didattica & Heritage Box",
    partner_chiave:
      "Aziende agricole fornitrici di Taviano, scuole e istituti agrari, guide turistiche del Salento, laboratori artigianali certificati, rete Agri-Hub Esperienze.",
    attivita_chiave:
      "Trasformazione artigianale di confetture e conserve Km0, progettazione delle Salento Heritage Box, organizzazione laboratori didattici e degustazioni.",
    risorse_chiave:
      "Masseria storica tra Taviano e Mancaversa, laboratorio trasformazione, ricettario delle radici salentine, competenze didattiche e vetrina digitale Agri-Hub.",
    proposta_valore:
      "Esperienze rurali autentiche e Salento Heritage Box con 5 cultivar storiche, QR narrativo e laboratori pratici per scuole, famiglie e viaggiatori.",
    relazioni_clienti:
      "Accoglienza personalizzata in masseria, co-creazione di percorsi con le scuole, diario delle opinioni dei visitatori e community custodi dei semi.",
    canali:
      "Agri-Hub Esperienze, Hub Aziende (/aziende/masseria-didattica-salento), social media e locandine con QR Code, convenzioni con B&B e agenzie turismo lento.",
    segmenti_clienti:
      "Turisti italiani e stranieri (maggio–ottobre), scuole e gite didattiche, famiglie, negozi tipici e regali aziendali sostenibili.",
    struttura_costi:
      "Materie prime agricole locali, vasetti ed etichette QR, certificazioni HACCP, gestione laboratori didattici, comunicazione e packaging ecologico.",
    flussi_ricavi:
      "Vendita confetture e Salento Heritage Box (IVA 10%), biglietti laboratori didattici e degustazioni, merchandising e pacchetti scuole/turismo (IVA 22%).",
    ultima_analisi_ai: "",
  },
  {
    id: 3,
    updated_at: "2026-12-02T08:10:00Z",
    azienda_slug: "pizzeria-freddy-salento",
    azienda_nome: "Pizzeria Freddy · 100% Cultivar Salentina",
    partner_chiave:
      "Azienda Agricola Salentina, produttori del Mercato di Taviano, molini di grani antichi pugliesi, caseifici artigianali locali, rete Agri-Hub.",
    attivita_chiave:
      "Lievitazione naturale degli impasti, selezione settimanale B2B di ortaggi di stagione dal Mercato di Taviano, storytelling del menu con QR di filiera.",
    risorse_chiave:
      "Forno artigianale, ricette gourmet territoriali, Bollino Digitale 100% Cultivar Salentina, Web App ordini e vetrina collegata su Agri-Hub.",
    proposta_valore:
      "Pizze gourmet e focacce salentine con almeno 3 ingredienti certificati dal Mercato di Taviano: gusto autentico, filiera trasparente e origine verificabile dal tavolo.",
    relazioni_clienti:
      "Menu interattivo con storia dei produttori, programma fedeltà clienti locali, serate degustazione con gli agricoltori e recensioni trasparenti.",
    canali:
      "Locale a Taviano, pagina dedicata su Agri-Hub (/aziende/pizzeria-freddy-salento), prenotazione digitale, asporto sostenibile e QR sui tavoli.",
    segmenti_clienti:
      "Famiglie e giovani del Basso Salento, turisti estivi alla ricerca di cucina tipica autentica, comitive e appassionati di pizza gourmet Km0.",
    struttura_costi:
      "Forniture settimanali B2B dal mercato (farine, ortaggi PAT/DOP, latticini), energia forni, personale di sala e cucina, affitto locale e marketing.",
    flussi_ricavi:
      "Servizio pizzeria al tavolo e asporto (IVA 10%), serate degustazione filiera corta, vendita focacce e box degustazione salentine.",
    ultima_analisi_ai: "",
  },
];

function normalizeCanvas(row: Record<string, unknown>): BusinessModelCanvasRecord {
  return {
    id: Number(row.id || 0),
    updated_at: String(row.updated_at || new Date().toISOString()),
    azienda_slug: String(row.azienda_slug || ""),
    azienda_nome: String(row.azienda_nome || ""),
    partner_chiave: String(row.partner_chiave || ""),
    attivita_chiave: String(row.attivita_chiave || ""),
    risorse_chiave: String(row.risorse_chiave || ""),
    proposta_valore: String(row.proposta_valore || ""),
    relazioni_clienti: String(row.relazioni_clienti || ""),
    canali: String(row.canali || ""),
    segmenti_clienti: String(row.segmenti_clienti || ""),
    struttura_costi: String(row.struttura_costi || ""),
    flussi_ricavi: String(row.flussi_ricavi || ""),
    ultima_analisi_ai: String(row.ultima_analisi_ai || ""),
  };
}

export async function fetchCanvasList(): Promise<{
  canvases: BusinessModelCanvasRecord[];
  fonte: "supabase" | "fallback";
}> {
  const sb = getSupabaseAdmin();
  if (!sb) {
    return { canvases: CANVAS_FALLBACK, fonte: "fallback" };
  }

  try {
    const { data, error } = await sb
      .from("business_model_canvas")
      .select("*")
      .order("updated_at", { ascending: false })
      .limit(60);

    if (error || !data || data.length === 0) {
      return { canvases: CANVAS_FALLBACK, fonte: "fallback" };
    }

    return {
      canvases: data.map((r) => normalizeCanvas(r as Record<string, unknown>)),
      fonte: "supabase",
    };
  } catch {
    return { canvases: CANVAS_FALLBACK, fonte: "fallback" };
  }
}
