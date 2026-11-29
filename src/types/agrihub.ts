export interface ProdottoMercato {
  codice_articolo: number;
  nome_prodotto: string;
  categoria: string;
  prezzo: number;
  disponibilita: number;
  immagine?: string | null;
  descrizione?: string | null;
  produttore: string;
  codice_produttore?: number | null;
  biologico: boolean;
  nichel_free: boolean;
  ph?: number | null;
  latitudine?: number | null;
  longitudine?: number | null;
  paese_origine?: string;
  regione_origine?: string;
  numero_lotto?: string;
  certificazioni?: string[];
  tipo_mercato: "ortofrutta" | "fiori";
}

export interface RiepilogoProdotto {
  macrocategoria: string;
  emoji?: string;
  categoria: string;
  codice: string;
  prodotto: string;
  um: string;
  presidio_slowfood: boolean;
  candidato_dop: boolean;
  n_lotti_attivi: number;
  n_produttori: number;
  disponibilita_totale: number;
  prezzo_medio: number;
  prezzo_min: number;
  prezzo_max: number;
  disponibilita_bio: number;
  disponibilita_nichelfree: number;
}

export interface VenditaMensile {
  macrocategoria: string;
  categoria: string;
  prodotto_standard: string;
  periodo: string;
  anno: number;
  mese: number;
  n_ordini: number;
  quantita_totale: number;
  fatturato_totale: number;
  prezzo_medio: number;
}

export interface OperazioneDiario {
  id?: number;
  codice_produttore: number;
  produttore: string;
  data_operazione: string;
  tipo_operazione: string;
  coltura?: string | null;
  appezzamento?: string | null;
  note?: string | null;
  quantita?: number | null;
  unita_misura?: string | null;
  prodotto_usato?: string | null;
  codice_lotto?: number | null;
  nome_lotto?: string | null;
}

export interface TerrenoLibero {
  id?: number;
  proprietario: string;
  tipo: string;
  superficie_mq: number;
  indirizzo: string;
  descrizione?: string | null;
  foto_url?: string | null;
  lat?: number | null;
  lng?: number | null;
  disponibile: boolean;
  data_inserimento?: string;
}

export interface AnalisiNdvi {
  id?: number;
  lat: string | number;
  lng: string | number;
  nome_area: string;
  data_analisi: string;
  ndvi_stimato?: number | null;
  note?: string | null;
}

export interface ScartoAgricolo {
  id?: number;
  produttore?: string;
  tipologia_scarto?: string;
  volume_stimato: string | number;
  stato_ritiro: string;
  data_segnalazione?: string;
  posizione_gps?: string;
}

export interface MeteoGiorno {
  data: string;
  tmax: number;
  tmin: number;
  pioggia_mm: number;
  vento_max_ms: number;
  umidita_max: number;
  uv_index: number;
  descrizione: string;
  rischio_gelo: boolean;
  rischio_vento: boolean;
  rischio_pioggia: boolean;
  rischio_caldo: boolean;
}

export interface MeteoResponse {
  localita: string;
  aggiornato: string;
  giorni: MeteoGiorno[];
}

export interface ProfiloOperatore {
  id: string;
  codice_produttore: number;
  nome_azienda: string;
  email: string;
  ruolo: "PRODUTTORE" | "OPERATORE_MERCATO" | "ADMIN";
  partita_iva: string;
  sede: string;
  verificato: boolean;
}

export interface KpiHome {
  lottiAttivi: number;
  prodottiStandard: number;
  terreniDisponibili: number;
  superficieTotaleHa: number;
  analisiNdvi: number;
  scartiSegnalati: number;
  firmeDop: number;
}

export interface SapereSalentino {
  id: number;
  created_at?: string;
  titolo: string;
  coltura: string;
  tema: string;
  stagione: string;
  mesi: string[];
  testimone: string;
  localita: string;
  racconto_originale: string;
  tecnica_sintesi: string;
  nota_agronomica: string;
  media_url?: string;
  pubblicato: boolean;
}

export interface PassTipologia {
  id: number;
  tipo: string;
  durata: string;
  durata_giorni: number;
  prezzo: number;
  descrizione?: string | null;
  attivo: boolean;
}

export interface PassOperatore {
  id: number;
  codice_qr: string;
  nome_operatore: string;
  email_operatore: string;
  tax_code?: string | null;
  telefono?: string | null;
  tipo: string;
  durata: string;
  durata_giorni: number;
  prezzo: number;
  data_emissione?: string;
  data_scadenza: string;
  stato: "IN_ATTESA" | "ATTIVO" | "SOSPESO" | "SCADUTO" | string;
  pagato: boolean;
  metodo_pagamento?: string | null;
}

export interface PassVerificaResult {
  valido: boolean;
  stato?: string;
  nome?: string;
  tipo?: string;
  durata?: string;
  scadenza?: string;
  codice_qr?: string;
  messaggio: string;
}
