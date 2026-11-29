import { getSupabaseAdmin } from "@/lib/supabase/admin";
import type {
  AnalisiNdvi,
  KpiHome,
  OperazioneDiario,
  ProdottoMercato,
  RiepilogoProdotto,
  SapereSalentino,
  ScartoAgricolo,
  TerrenoLibero,
  VenditaMensile,
} from "@/types/agrihub";

function toBool(v: unknown): boolean {
  return v === true || v === "true" || v === "SI" || v === 1;
}

function toNum(v: unknown, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function normalizeImageUrl(raw: unknown): string | null {
  if (!raw) return null;
  const s = String(raw).trim();
  if (!s) return null;
  // Converte eventuali vecchi link privati della dashboard Supabase in URL pubblico Storage
  const dashMatch = s.match(
    /supabase\.com\/dashboard\/project\/([a-z0-9]+)\/storage\/files\/buckets\/([^?]+)\?preview=(.+)$/i
  );
  if (dashMatch) {
    const [, ref, bucket, file] = dashMatch;
    return `https://${ref}.supabase.co/storage/v1/object/public/${bucket}/${file}`;
  }
  return s;
}

function normalizeProdotto(
  r: Record<string, unknown>,
  tipo: "ortofrutta" | "fiori"
): ProdottoMercato {
  const certs = r["certificazioni"];
  return {
    codice_articolo: toNum(
      r["Codice articolo"] ?? r["codice_articolo"] ?? r["codice"] ?? r["id"]
    ),
    nome_prodotto: String(
      r["Nome Prodotto"] ?? r["nome_prodotto"] ?? r["nome"] ?? "Prodotto Salentino"
    ),
    categoria: String(
      r["Categoria"] ??
        r["categoria"] ??
        (tipo === "fiori" ? "Floricoltura" : "Ortofrutta")
    ),
    prezzo: toNum(r["Prezzo al lotto"] ?? r["prezzo_al_lotto"] ?? r["prezzo"]),
    disponibilita: toNum(r["Disponibilità"] ?? r["disponibilita"] ?? r["stock"]),
    immagine: normalizeImageUrl(
      r["URL immagine"] ?? r["url_immagine"] ?? r["immagine"] ?? r["foto"] ?? r["img"]
    ),
    descrizione: (r["Descrizione"] ?? r["descrizione"] ?? null) as string | null,
    produttore: String(r["Produttore"] ?? r["produttore"] ?? "Produttore Taviano"),
    codice_produttore: r["Codice Produttore"] ? toNum(r["Codice Produttore"]) : null,
    biologico: toBool(r["Biologico"] ?? r["biologico"] ?? r["bio"]),
    nichel_free: toBool(r["nichel_free"] ?? r["nickel_free"] ?? r["Nichel Free"]),
    ph: r["pH"] !== undefined && r["pH"] !== null ? toNum(r["pH"]) : null,
    latitudine: r["Latitudine"] ? toNum(r["Latitudine"]) : null,
    longitudine: r["Longitudine"] ? toNum(r["Longitudine"]) : null,
    paese_origine: String(r["paese_origine"] ?? "Italia"),
    regione_origine: String(r["regione_origine"] ?? "Puglia — Salento"),
    numero_lotto: String(r["numero_lotto"] ?? ""),
    certificazioni: Array.isArray(certs) ? certs.map(String) : [],
    tipo_mercato: tipo,
  };
}

export async function getKpiHome(): Promise<{ kpi: KpiHome; connected: boolean }> {
  const sb = getSupabaseAdmin();
  if (!sb) {
    return {
      connected: false,
      kpi: {
        lottiAttivi: 0,
        prodottiStandard: 0,
        terreniDisponibili: 0,
        superficieTotaleHa: 0,
        analisiNdvi: 0,
        scartiSegnalati: 0,
        firmeDop: 0,
      },
    };
  }

  const [artRes, stdRes, terRes, ndviRes, scartiRes, dopRes] = await Promise.all([
    sb.from("Articoli").select('"Codice articolo"', { count: "exact", head: true }),
    sb.from("prodotti_standard").select("id", { count: "exact", head: true }),
    sb.from("terreni").select("superficie_mq").eq("disponibile", true),
    sb.from("analisi_ndvi").select("id", { count: "exact", head: true }),
    sb.from("logistica_scarti").select("id", { count: "exact", head: true }),
    sb.from("firme_petizioni").select("id", { count: "exact", head: true }),
  ]);

  const terreni = terRes.data ?? [];
  const superficieMq = terreni.reduce((acc, t) => acc + toNum(t.superficie_mq), 0);

  return {
    connected: true,
    kpi: {
      lottiAttivi: artRes.count ?? 0,
      prodottiStandard: stdRes.count ?? 0,
      terreniDisponibili: terreni.length,
      superficieTotaleHa: Number((superficieMq / 10000).toFixed(2)),
      analisiNdvi: ndviRes.count ?? 0,
      scartiSegnalati: scartiRes.count ?? 0,
      firmeDop: dopRes.count ?? 0,
    },
  };
}

export async function getMercatoData(): Promise<{
  connected: boolean;
  ortofrutta: ProdottoMercato[];
  fiori: ProdottoMercato[];
  riepilogo: RiepilogoProdotto[];
  venditeMensili: VenditaMensile[];
}> {
  const sb = getSupabaseAdmin();
  if (!sb) {
    return { connected: false, ortofrutta: [], fiori: [], riepilogo: [], venditeMensili: [] };
  }

  const [ortoRes, fioriRes, riepRes, mensRes] = await Promise.all([
    sb.from("vista_mercato_ortofrutta_v2").select("*").limit(120),
    sb.from("vista_fiori").select("*").limit(80),
    sb
      .from("v_riepilogo_prodotti")
      .select(
        "macrocategoria,emoji,categoria,codice,prodotto,um,presidio_slowfood,candidato_dop,n_lotti_attivi,n_produttori,disponibilita_totale,prezzo_medio,prezzo_min,prezzo_max,disponibilita_bio,disponibilita_nichelfree"
      )
      .order("disponibilita_totale", { ascending: false })
      .limit(100),
    sb
      .from("v_vendite_mensili")
      .select(
        "macrocategoria,categoria,prodotto_standard,anno,mese,periodo,n_ordini,quantita_totale,fatturato_totale,prezzo_medio"
      )
      .order("anno", { ascending: false })
      .order("mese", { ascending: false })
      .limit(120),
  ]);

  return {
    connected: true,
    ortofrutta: (ortoRes.data ?? []).map((r) =>
      normalizeProdotto(r as Record<string, unknown>, "ortofrutta")
    ),
    fiori: (fioriRes.data ?? []).map((r) =>
      normalizeProdotto(r as Record<string, unknown>, "fiori")
    ),
    riepilogo: (riepRes.data ?? []).map((r) => ({
      macrocategoria: String(r.macrocategoria ?? ""),
      emoji: r.emoji ? String(r.emoji) : undefined,
      categoria: String(r.categoria ?? ""),
      codice: String(r.codice ?? ""),
      prodotto: String(r.prodotto ?? ""),
      um: String(r.um ?? "Kg"),
      presidio_slowfood: toBool(r.presidio_slowfood),
      candidato_dop: toBool(r.candidato_dop),
      n_lotti_attivi: toNum(r.n_lotti_attivi),
      n_produttori: toNum(r.n_produttori),
      disponibilita_totale: toNum(r.disponibilita_totale),
      prezzo_medio: toNum(r.prezzo_medio),
      prezzo_min: toNum(r.prezzo_min),
      prezzo_max: toNum(r.prezzo_max),
      disponibilita_bio: toNum(r.disponibilita_bio),
      disponibilita_nichelfree: toNum(r.disponibilita_nichelfree),
    })),
    venditeMensili: (mensRes.data ?? []).map((r) => ({
      macrocategoria: String(r.macrocategoria ?? ""),
      categoria: String(r.categoria ?? ""),
      prodotto_standard: String(r.prodotto_standard ?? ""),
      periodo: String(r.periodo ?? `${r.anno}-${String(r.mese).padStart(2, "0")}`),
      anno: toNum(r.anno),
      mese: toNum(r.mese),
      n_ordini: toNum(r.n_ordini),
      quantita_totale: toNum(r.quantita_totale),
      fatturato_totale: toNum(r.fatturato_totale),
      prezzo_medio: toNum(r.prezzo_medio),
    })),
  };
}

export async function getRecentLotti(limit = 12): Promise<ProdottoMercato[]> {
  const sb = getSupabaseAdmin();
  if (!sb) return [];
  const { data } = await sb
    .from("Articoli")
    .select("*")
    .order("Codice articolo", { ascending: false })
    .limit(limit);
  return (data ?? []).map((r) =>
    normalizeProdotto(r as Record<string, unknown>, "ortofrutta")
  );
}

export async function getLottoDetail(codice: number): Promise<{
  lotto: ProdottoMercato | null;
  diario: OperazioneDiario[];
}> {
  const sb = getSupabaseAdmin();
  if (!sb || !Number.isFinite(codice)) {
    return { lotto: null, diario: [] };
  }

  const { data } = await sb
    .from("Articoli")
    .select("*")
    .eq("Codice articolo", codice)
    .limit(1);

  if (!data || data.length === 0) {
    return { lotto: null, diario: [] };
  }

  const lotto = normalizeProdotto(data[0] as Record<string, unknown>, "ortofrutta");

  // Recupera diario del lotto (o ultime operazioni del produttore se non legate al singolo lotto)
  let diarioRows: OperazioneDiario[] = [];
  const byLotto = await sb
    .from("diario_operazioni")
    .select("*")
    .eq("codice_lotto", codice)
    .order("data_operazione", { ascending: false })
    .limit(30);

  if (byLotto.data && byLotto.data.length > 0) {
    diarioRows = byLotto.data as OperazioneDiario[];
  } else if (lotto.codice_produttore) {
    const byProd = await sb
      .from("diario_operazioni")
      .select("*")
      .eq("codice_produttore", lotto.codice_produttore)
      .order("data_operazione", { ascending: false })
      .limit(15);
    diarioRows = (byProd.data ?? []) as OperazioneDiario[];
  }

  return { lotto, diario: diarioRows };
}

export async function getAmbienteData(): Promise<{
  connected: boolean;
  terreni: TerrenoLibero[];
  analisiNdvi: AnalisiNdvi[];
  scarti: ScartoAgricolo[];
  avvisiMeteo: Array<{
    data_avviso: string;
    livello_allerta: string;
    titolo: string;
    testo: string;
    produttore_nome?: string;
  }>;
}> {
  const sb = getSupabaseAdmin();
  if (!sb) {
    return {
      connected: false,
      terreni: [],
      analisiNdvi: [],
      scarti: [],
      avvisiMeteo: [],
    };
  }

  const [terRes, ndviRes, scartiRes, avvisiRes] = await Promise.all([
    sb
      .from("terreni")
      .select("id,proprietario,tipo,superficie_mq,indirizzo,descrizione,foto_url,lat,lng,disponibile,data_inserimento")
      .eq("disponibile", true)
      .order("data_inserimento", { ascending: false })
      .limit(60),
    sb
      .from("analisi_ndvi")
      .select("id,lat,lng,nome_area,data_analisi,ndvi_stimato,note")
      .order("data_analisi", { ascending: false })
      .limit(30),
    sb
      .from("logistica_scarti")
      .select("id,tipologia_scarto,volume_stimato,stato_ritiro,data_segnalazione")
      .order("data_segnalazione", { ascending: false })
      .limit(50),
    sb
      .from("avvisi_meteo")
      .select("data_avviso,livello_allerta,titolo,testo")
      .order("data_avviso", { ascending: false })
      .limit(6),
  ]);

  return {
    connected: true,
    terreni: (terRes.data ?? []) as TerrenoLibero[],
    analisiNdvi: (ndviRes.data ?? []) as AnalisiNdvi[],
    scarti: (scartiRes.data ?? []) as ScartoAgricolo[],
    avvisiMeteo: (avvisiRes.data ?? []) as Array<{
      data_avviso: string;
      livello_allerta: string;
      titolo: string;
      testo: string;
    }>,
  };
}

export async function getSaperiSalentini(): Promise<{
  connected: boolean;
  saperi: SapereSalentino[];
}> {
  const sb = getSupabaseAdmin();
  if (!sb) {
    return { connected: false, saperi: [] };
  }

  const { data, error } = await sb
    .from("saperi_salentini")
    .select("*")
    .eq("pubblicato", true)
    .order("created_at", { ascending: false })
    .limit(80);

  if (error) {
    return { connected: false, saperi: [] };
  }

  return {
    connected: true,
    saperi: (data ?? []) as SapereSalentino[],
  };
}
