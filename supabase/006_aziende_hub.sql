-- ================================================================
-- AGRI-HUB TAVIANO — Hub Imprese & Applicativi Connessi (/aziende/[slug])
-- Permette ad aziende locali e startup studentesche (IFS / GAS / Web App)
-- di agganciare la propria vetrina e il proprio applicativo ad Agri-Hub
-- con indirizzo dedicato /aziende/<slug> (pronto anche per sottodomini).
-- Esegui una sola volta in Supabase > SQL Editor.
-- ================================================================

CREATE TABLE IF NOT EXISTS public.aziende_connesse (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  slug TEXT UNIQUE NOT NULL,
  nome TEXT NOT NULL,
  categoria TEXT NOT NULL DEFAULT 'Azienda Agricola',
  slogan TEXT NOT NULL DEFAULT '',
  descrizione TEXT NOT NULL DEFAULT '',
  comune TEXT NOT NULL DEFAULT 'Taviano (LE)',
  colore_brand TEXT NOT NULL DEFAULT '#1b4332',
  url_webapp TEXT NOT NULL DEFAULT '',
  url_ar_3d TEXT NOT NULL DEFAULT '',
  cultivar_chiave TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  prodotti_vetrina JSONB NOT NULL DEFAULT '[]'::JSONB,
  tipo_progetto TEXT NOT NULL DEFAULT 'Impresa Formativa & Pilota',
  attiva BOOLEAN NOT NULL DEFAULT true
);

ALTER TABLE public.aziende_connesse ENABLE ROW LEVEL SECURITY;

-- Inserisce 3 imprese dimostrative allineate ai gruppi del laboratorio IFS (solo se vuota)
INSERT INTO public.aziende_connesse (
  slug, nome, categoria, slogan, descrizione, comune, colore_brand,
  cultivar_chiave, prodotti_vetrina, tipo_progetto, attiva
)
SELECT * FROM (VALUES
  (
    'azienda-agricola-salentina',
    'Azienda Agricola Salentina',
    'Azienda Agricola',
    'Cultivar storiche PAT e DOP direttamente dai campi del Basso Salento',
    'Coltivazione a chilometro zero di varietà identitarie salentine con conferimento digitale al Mercato Ortofrutticolo di Taviano e tracciabilità completa.',
    'Taviano (LE)',
    '#1b4332',
    ARRAY['Carota di Sant''Ippazio (PAT)', 'Patata Sieglinde DOP', 'Cavolo Mugnulo (PAT)'],
    '[{"nome":"Cassetta 10 Kg Carota di Sant''Ippazio","prezzo":"18,00 €","nota":"IVA 4% · Raccolta mattutina"},{"nome":"Sacco 15 Kg Patata Sieglinde DOP","prezzo":"21,00 €","nota":"IVA 4% · Terra rossa"},{"nome":"Cassetta 8 Kg Cavolo Mugnulo","prezzo":"14,50 €","nota":"IVA 4% · Tradizione Salento"}]'::jsonb,
    'Impresa Formativa IFS · Pilota',
    true
  ),
  (
    'masseria-didattica-salento',
    'Masseria Didattica & Heritage Box',
    'Masseria & Agriturismo',
    'Esperienze rurali, confetture artigianali e degustazioni delle radici',
    'Trasformazione artigianale delle cultivar storiche salentine, laboratori didattici di raccolta in campo e Salento Heritage Box per famiglie e scuole.',
    'Taviano — Mancaversa (LE)',
    '#9a5b25',
    ARRAY['Carota di Sant''Ippazio (PAT)', 'Cipolla Rossa di Acquaviva', 'Pomodoro Scattone (PAT)'],
    '[{"nome":"Confettura Carota di Sant''Ippazio 250g","prezzo":"5,50 €","nota":"Artigianale Km0"},{"nome":"Salento Heritage Box (5 Cultivar)","prezzo":"32,00 €","nota":"Con ricettario storico"},{"nome":"Laboratorio Raccolta & Degustazione","prezzo":"15,00 €","nota":"Percorso rurale guidato"}]'::jsonb,
    'Impresa Formativa IFS · Pilota',
    true
  ),
  (
    'pizzeria-freddy-salento',
    'Pizzeria Freddy · 100% Cultivar Salentina',
    'Ristorazione Filiera Corta',
    'Pizze gourmet e focacce con materie prime dal Mercato di Taviano',
    'Ristorazione a filiera corta che integra negli impasti e nei condimenti almeno 3 ingredienti certificati provenienti dalle aziende agricole della rete Agri-Hub.',
    'Taviano (LE)',
    '#9b2c2c',
    ARRAY['Cavolo Mugnulo (PAT)', 'Patata Sieglinde DOP', 'Pomodoro Scattone (PAT)'],
    '[{"nome":"Pizza Freddy Salento (Cavolo Mugnulo)","prezzo":"9,50 €","nota":"Bollino Cultivar Salentina"},{"nome":"Focaccia Patata Sieglinde & Rosmarino","prezzo":"7,50 €","nota":"Fornitura diretta Km0"},{"nome":"Salsa Pomodoro Scattone B2B (3 Kg)","prezzo":"12,00 €","nota":"Trasformazione artigianale"}]'::jsonb,
    'Impresa Formativa IFS · Pilota',
    true
  )
) AS v(slug, nome, categoria, slogan, descrizione, comune, colore_brand, cultivar_chiave, prodotti_vetrina, tipo_progetto, attiva)
WHERE NOT EXISTS (SELECT 1 FROM public.aziende_connesse LIMIT 1);
