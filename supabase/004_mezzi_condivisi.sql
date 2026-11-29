-- ================================================================
-- AGRI-HUB TAVIANO — Parco Macchine & Noleggio Condiviso (Agri-Sharing)
-- Compatibile con la tabella esistente public.prenotazioni.
-- Esegui una sola volta in Supabase > SQL Editor.
-- ================================================================

CREATE TABLE IF NOT EXISTS public.mezzi_agricoli (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  nome TEXT NOT NULL,
  categoria TEXT NOT NULL,
  descrizione TEXT NOT NULL DEFAULT '',
  tariffa_giorno NUMERIC(10,2) NOT NULL DEFAULT 0,
  tariffa_con_operatore NUMERIC(10,2) DEFAULT NULL,
  costo_acquisto_stimato NUMERIC(12,2) NOT NULL DEFAULT 25000,
  richiede_patentino BOOLEAN NOT NULL DEFAULT true,
  proprietario TEXT NOT NULL DEFAULT 'Parco Condiviso Agri-Hub Taviano',
  localita TEXT NOT NULL DEFAULT 'Taviano (LE)',
  disponibile BOOLEAN NOT NULL DEFAULT true
);

ALTER TABLE public.mezzi_agricoli ENABLE ROW LEVEL SECURITY;

-- Assicura esistenza e RLS anche sulla tabella prenotazioni esistente
CREATE TABLE IF NOT EXISTS public.prenotazioni (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  attrezzatura TEXT NOT NULL,
  data_prenotazione DATE NOT NULL,
  utente TEXT NOT NULL,
  email_utente TEXT NOT NULL,
  stato TEXT NOT NULL DEFAULT 'In attesa'
);

ALTER TABLE public.prenotazioni ENABLE ROW LEVEL SECURITY;

-- Inserisce 6 mezzi dimostrativi realistici per le micro-aziende del Basso Salento (solo se vuota)
INSERT INTO public.mezzi_agricoli (
  nome, categoria, descrizione, tariffa_giorno, tariffa_con_operatore,
  costo_acquisto_stimato, richiede_patentino, proprietario, localita, disponibile
)
SELECT * FROM (VALUES
  (
    'Trattore Compatto 50 CV (Serre e Frutteto)',
    'Lavorazione Suolo',
    'Ideale per piccoli appezzamenti, serre floricole di Taviano e filari stretti. Consumi ridotti e raggio di sterzata compatto.',
    85.00, 165.00, 34000.00, true, 'Parco Condiviso Pilota Taviano', 'Taviano — Zona Mercati', true
  ),
  (
    'Trinciasarmenti Pesante Post-Xylella',
    'Post-Xylella & Potature',
    'Triturazione in campo di rami e residui di potatura per trasformare lo scarto vegetale in pacciamatura organica senza bruciature.',
    65.00, 140.00, 9500.00, true, 'Parco Condiviso Pilota Taviano', 'Taviano — Racale', true
  ),
  (
    'Agevolatore Meccanico per Raccolta Ortaggi',
    'Raccolta',
    'Piattaforma trainata con nastro porta-cassette che riduce fatica fisica e tempi di raccolta del 35% su pomodori, zucchine e orticole.',
    70.00, 145.00, 18000.00, false, 'Parco Condiviso Pilota Taviano', 'Taviano (LE)', true
  ),
  (
    'Fresa / Motocoltivatore Professionale Terra Rossa',
    'Lavorazione Suolo',
    'Perfetto per sarchiature superficiali e preparazione letti di semina su terra rossa salentina e serre di garofani.',
    45.00, 110.00, 6200.00, false, 'Parco Condiviso Pilota Taviano', 'Taviano (LE)', true
  ),
  (
    'Atomizzatore Basso Volume Anti-Deriva',
    'Difesa Sostenibile',
    'Ugelli calibrati a bassa deriva per trattamenti biologici mirati nel rispetto delle norme Farm to Fork e risparmio d''acqua.',
    60.00, 135.00, 11500.00, true, 'Parco Condiviso Pilota Taviano', 'Taviano — Melissano', true
  ),
  (
    'Rimorchio Agricolo Omologato per Cassette Mercato',
    'Trasporto Mercati',
    'Trasporto sicuro delle cassette dal campo ai mercati all''ingrosso ortofrutticolo e floricolo di Taviano.',
    40.00, NULL, 7800.00, true, 'Parco Condiviso Pilota Taviano', 'Taviano — Mercato Ortofrutticolo', true
  )
) AS v(nome, categoria, descrizione, tariffa_giorno, tariffa_con_operatore, costo_acquisto_stimato, richiede_patentino, proprietario, localita, disponibile)
WHERE NOT EXISTS (SELECT 1 FROM public.mezzi_agricoli LIMIT 1);
