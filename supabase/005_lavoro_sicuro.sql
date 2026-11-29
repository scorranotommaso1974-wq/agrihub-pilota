-- ================================================================
-- AGRI-HUB TAVIANO — Modulo Lavoro Agricolo Sicuro, Patentini & Formazione
-- Matching trasparente anti-caporalato (L. 199/2016, D.Lgs. 81/08, CCNL Agricolo)
-- Esegui una sola volta in Supabase > SQL Editor.
-- ================================================================

CREATE TABLE IF NOT EXISTS public.offerte_lavoro_agricolo (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  azienda TEXT NOT NULL,
  localita TEXT NOT NULL DEFAULT 'Taviano (LE)',
  mansione TEXT NOT NULL,
  coltura TEXT NOT NULL DEFAULT 'Ortofrutta & Floricoltura',
  periodo TEXT NOT NULL,
  tipo_contratto TEXT NOT NULL DEFAULT 'CCNL Operai Agricoli e Florovivaisti',
  rete_qualita_inps BOOLEAN NOT NULL DEFAULT false,
  patentini_richiesti TEXT[] NOT NULL DEFAULT ARRAY['Sicurezza D.Lgs. 81/08'],
  posti_disponibili INT NOT NULL DEFAULT 1,
  descrizione TEXT NOT NULL DEFAULT '',
  contatto_email TEXT NOT NULL DEFAULT '',
  attiva BOOLEAN NOT NULL DEFAULT true,
  verificata BOOLEAN NOT NULL DEFAULT true
);

ALTER TABLE public.offerte_lavoro_agricolo ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.disponibilita_lavoratori (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  nome_referente TEXT NOT NULL,
  email_contatto TEXT NOT NULL,
  comune_residenza TEXT NOT NULL DEFAULT 'Taviano (LE)',
  mansioni TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  patentini_posseduti TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  scadenza_patentino DATE DEFAULT NULL,
  disponibile_dal DATE DEFAULT NULL,
  disponibile_formazione BOOLEAN NOT NULL DEFAULT true,
  note TEXT NOT NULL DEFAULT '',
  stato TEXT NOT NULL DEFAULT 'attiva'
);

ALTER TABLE public.disponibilita_lavoratori ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.candidature_lavoro (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  offerta_id BIGINT REFERENCES public.offerte_lavoro_agricolo(id) ON DELETE CASCADE,
  offerta_titolo TEXT NOT NULL DEFAULT '',
  nome_candidato TEXT NOT NULL,
  email_candidato TEXT NOT NULL,
  comune TEXT NOT NULL DEFAULT 'Taviano (LE)',
  patentini_dichiarati TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  match_percentuale INT NOT NULL DEFAULT 0,
  richiede_formazione BOOLEAN NOT NULL DEFAULT false,
  messaggio TEXT NOT NULL DEFAULT '',
  stato TEXT NOT NULL DEFAULT 'inviata'
);

ALTER TABLE public.candidature_lavoro ENABLE ROW LEVEL SECURITY;

-- Inserisce 4 fabbisogni dimostrativi realistici di Taviano (solo se tabella vuota)
INSERT INTO public.offerte_lavoro_agricolo (
  azienda, localita, mansione, coltura, periodo, tipo_contratto,
  rete_qualita_inps, patentini_richiesti, posti_disponibili, descrizione, attiva, verificata
)
SELECT * FROM (VALUES
  (
    'Azienda Floricola Salento Verde (Pilota)',
    'Taviano — Zona Serre',
    'Addetto Serra Floricola (Garofani & Recisi)',
    'Floricoltura in Serra',
    'Stagione Primaverile / Autunnale',
    'CCNL Operai Agricoli e Florovivaisti (Tempo Determinato)',
    true,
    ARRAY['Sicurezza D.Lgs. 81/08', 'Patentino Fitosanitario'],
    2,
    'Cura colturale in serra, irrigazione mirata e confezionamento fiori recisi per il Mercato Floricolo di Taviano. DPI forniti dall''azienda.',
    true, true
  ),
  (
    'Cooperativa Ortofrutticola Basso Salento (Pilota)',
    'Taviano — Mancaversa',
    'Operatore Trattore & Agevolatore Raccolta',
    'Orticole (Pomodori, Zucchine)',
    'Maggio — Settembre',
    'CCNL Operai Agricoli (Tempo Determinato)',
    true,
    ARRAY['Sicurezza D.Lgs. 81/08', 'Patentino Trattori Agricoli'],
    1,
    'Conduzione trattore compatto e agevolatore raccolta in campo aperto nel pieno rispetto delle pause termiche e delle norme antinfortunistiche.',
    true, true
  ),
  (
    'Oliveto Custode Terra Rossa (Pilota)',
    'Taviano — Racale',
    'Potatore & Operatore Trinciasarmenti',
    'Olivicoltura & Frutteto',
    'Gennaio — Aprile',
    'CCNL Operai Agricoli (Stagionale)',
    false,
    ARRAY['Sicurezza D.Lgs. 81/08', 'Patentino Trattori Agricoli', 'Corso Potatura / Motosega'],
    2,
    'Potatura di riforma su giovani impianti post-Xylella e cippatura residui in campo con attrezzature certificate.',
    true, true
  ),
  (
    'Rete Aziende Orticole Mercato di Taviano (Pilota)',
    'Taviano — Area Mercato Ortofrutticolo',
    'Operatore Raccolta & Logistica Cassette',
    'Ortofrutta di Stagione',
    'Tutto l''anno (picchi stagionali)',
    'CCNL Operai Agricoli e Florovivaisti',
    true,
    ARRAY['Sicurezza D.Lgs. 81/08'],
    3,
    'Raccolta manuale con carrelli ergonomici, cernita qualitativa ed etichettatura lotti QR. Possibilità di formazione sicurezza iniziale prima dell''ingresso.',
    true, true
  )
) AS v(azienda, localita, mansione, coltura, periodo, tipo_contratto, rete_qualita_inps, patentini_richiesti, posti_disponibili, descrizione, attiva, verificata)
WHERE NOT EXISTS (SELECT 1 FROM public.offerte_lavoro_agricolo LIMIT 1);
