import { getSupabaseAdmin } from "@/lib/supabase/admin";

export interface ProdottoVetrinaAzienda {
  nome: string;
  prezzo: string;
  nota?: string;
}

export interface AziendaConnessa {
  id: number;
  created_at: string;
  slug: string;
  nome: string;
  categoria: string;
  slogan: string;
  descrizione: string;
  comune: string;
  colore_brand: string;
  url_webapp: string;
  url_ar_3d: string;
  cultivar_chiave: string[];
  prodotti_vetrina: ProdottoVetrinaAzienda[];
  tipo_progetto: string;
  attiva: boolean;
}

export const AZIENDE_HUB_FALLBACK: AziendaConnessa[] = [
  {
    id: 1,
    created_at: "2026-12-01T08:00:00Z",
    slug: "azienda-agricola-salentina",
    nome: "Azienda Agricola Salentina",
    categoria: "Azienda Agricola",
    slogan: "Cultivar storiche PAT e DOP direttamente dai campi del Basso Salento",
    descrizione:
      "Coltivazione a chilometro zero di varietà identitarie salentine con conferimento digitale al Mercato Ortofrutticolo di Taviano e tracciabilità completa.",
    comune: "Taviano (LE)",
    colore_brand: "#1b4332",
    url_webapp: "",
    url_ar_3d: "",
    cultivar_chiave: [
      "Carota di Sant'Ippazio (PAT)",
      "Patata Sieglinde DOP",
      "Cavolo Mugnulo (PAT)",
    ],
    prodotti_vetrina: [
      {
        nome: "Cassetta 10 Kg Carota di Sant'Ippazio",
        prezzo: "18,00 €",
        nota: "IVA 4% · Raccolta mattutina",
      },
      {
        nome: "Sacco 15 Kg Patata Sieglinde DOP",
        prezzo: "21,00 €",
        nota: "IVA 4% · Terra rossa",
      },
      {
        nome: "Cassetta 8 Kg Cavolo Mugnulo",
        prezzo: "14,50 €",
        nota: "IVA 4% · Tradizione Salento",
      },
    ],
    tipo_progetto: "Impresa Formativa IFS · Pilota",
    attiva: true,
  },
  {
    id: 2,
    created_at: "2026-12-01T08:05:00Z",
    slug: "masseria-didattica-salento",
    nome: "Masseria Didattica & Heritage Box",
    categoria: "Masseria & Agriturismo",
    slogan: "Esperienze rurali, confetture artigianali e degustazioni delle radici",
    descrizione:
      "Trasformazione artigianale delle cultivar storiche salentine, laboratori didattici di raccolta in campo e Salento Heritage Box per famiglie e scuole.",
    comune: "Taviano — Mancaversa (LE)",
    colore_brand: "#9a5b25",
    url_webapp: "",
    url_ar_3d: "",
    cultivar_chiave: [
      "Carota di Sant'Ippazio (PAT)",
      "Cipolla Rossa di Acquaviva",
      "Pomodoro Scattone (PAT)",
    ],
    prodotti_vetrina: [
      {
        nome: "Confettura Carota di Sant'Ippazio 250g",
        prezzo: "5,50 €",
        nota: "Artigianale Km0",
      },
      {
        nome: "Salento Heritage Box (5 Cultivar)",
        prezzo: "32,00 €",
        nota: "Con ricettario storico",
      },
      {
        nome: "Laboratorio Raccolta & Degustazione",
        prezzo: "15,00 €",
        nota: "Percorso rurale guidato",
      },
    ],
    tipo_progetto: "Impresa Formativa IFS · Pilota",
    attiva: true,
  },
  {
    id: 3,
    created_at: "2026-12-01T08:10:00Z",
    slug: "pizzeria-freddy-salento",
    nome: "Pizzeria Freddy · 100% Cultivar Salentina",
    categoria: "Ristorazione Filiera Corta",
    slogan: "Pizze gourmet e focacce con materie prime dal Mercato di Taviano",
    descrizione:
      "Ristorazione a filiera corta che integra negli impasti e nei condimenti almeno 3 ingredienti certificati provenienti dalle aziende agricole della rete Agri-Hub.",
    comune: "Taviano (LE)",
    colore_brand: "#9b2c2c",
    url_webapp: "",
    url_ar_3d: "",
    cultivar_chiave: [
      "Cavolo Mugnulo (PAT)",
      "Patata Sieglinde DOP",
      "Pomodoro Scattone (PAT)",
    ],
    prodotti_vetrina: [
      {
        nome: "Pizza Freddy Salento (Cavolo Mugnulo)",
        prezzo: "9,50 €",
        nota: "Bollino Cultivar Salentina",
      },
      {
        nome: "Focaccia Patata Sieglinde & Rosmarino",
        prezzo: "7,50 €",
        nota: "Fornitura diretta Km0",
      },
      {
        nome: "Salsa Pomodoro Scattone B2B (3 Kg)",
        prezzo: "12,00 €",
        nota: "Trasformazione artigianale",
      },
    ],
    tipo_progetto: "Impresa Formativa IFS · Pilota",
    attiva: true,
  },
];

function normalizeRow(row: Record<string, unknown>): AziendaConnessa {
  const rawProd = Array.isArray(row.prodotti_vetrina)
    ? row.prodotti_vetrina
    : [];
  const prodotti: ProdottoVetrinaAzienda[] = rawProd
    .filter((p): p is Record<string, unknown> => Boolean(p && typeof p === "object"))
    .map((p) => ({
      nome: String(p.nome ?? "").trim(),
      prezzo: String(p.prezzo ?? "").trim(),
      nota: p.nota ? String(p.nota).trim() : "",
    }))
    .filter((p) => p.nome.length > 0);

  return {
    id: Number(row.id ?? 0),
    created_at: String(row.created_at ?? ""),
    slug: String(row.slug ?? ""),
    nome: String(row.nome ?? ""),
    categoria: String(row.categoria ?? "Azienda Agricola"),
    slogan: String(row.slogan ?? ""),
    descrizione: String(row.descrizione ?? ""),
    comune: String(row.comune ?? "Taviano (LE)"),
    colore_brand: String(row.colore_brand ?? "#1b4332"),
    url_webapp: String(row.url_webapp ?? ""),
    url_ar_3d: String(row.url_ar_3d ?? ""),
    cultivar_chiave: Array.isArray(row.cultivar_chiave)
      ? row.cultivar_chiave.map((c) => String(c))
      : [],
    prodotti_vetrina: prodotti,
    tipo_progetto: String(row.tipo_progetto ?? "Impresa Connessa"),
    attiva: Boolean(row.attiva ?? true),
  };
}

export async function fetchAziendeConnesse(): Promise<{
  aziende: AziendaConnessa[];
  fonte: "supabase" | "fallback";
}> {
  const sb = getSupabaseAdmin();
  if (!sb) {
    return { aziende: AZIENDE_HUB_FALLBACK, fonte: "fallback" };
  }

  try {
    const { data, error } = await sb
      .from("aziende_connesse")
      .select("*")
      .eq("attiva", true)
      .order("created_at", { ascending: false })
      .limit(60);

    if (error || !data || data.length === 0) {
      return { aziende: AZIENDE_HUB_FALLBACK, fonte: "fallback" };
    }

    return {
      aziende: (data as Record<string, unknown>[]).map(normalizeRow),
      fonte: "supabase",
    };
  } catch {
    return { aziende: AZIENDE_HUB_FALLBACK, fonte: "fallback" };
  }
}

export async function fetchAziendaBySlug(
  slug: string
): Promise<AziendaConnessa | null> {
  const cleanSlug = slug.trim().toLowerCase();
  const sb = getSupabaseAdmin();

  if (sb) {
    try {
      const { data, error } = await sb
        .from("aziende_connesse")
        .select("*")
        .eq("slug", cleanSlug)
        .eq("attiva", true)
        .maybeSingle();

      if (!error && data) {
        return normalizeRow(data as Record<string, unknown>);
      }
    } catch {
      // Prova fallback locale sotto
    }
  }

  return AZIENDE_HUB_FALLBACK.find((a) => a.slug === cleanSlug) ?? null;
}
