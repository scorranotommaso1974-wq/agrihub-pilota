-- ================================================================
-- AGRI-HUB TAVIANO — Virtual Tour Builder & Galleria Consegne
-- Supporta le consegne dirette degli studenti (Corso AgriHub,
-- preparazione Erasmus+ KA122 VET Salento, 3ª Turismo, ecc.)
-- senza bisogno di account Google né file allegati via Drive.
-- Esegui una sola volta in Supabase > SQL Editor.
-- ================================================================

CREATE TABLE IF NOT EXISTS public.tour_virtuali (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  codice_breve TEXT UNIQUE NOT NULL,
  titolo TEXT NOT NULL,
  slogan TEXT NOT NULL DEFAULT '',
  team TEXT NOT NULL,
  classe_corso TEXT NOT NULL DEFAULT 'AgriHub',
  territorio TEXT NOT NULL DEFAULT 'Salento (LE)',
  piattaforma TEXT NOT NULL DEFAULT 'pilota',
  lingua TEXT NOT NULL DEFAULT 'it-IT',
  cover_image TEXT NOT NULL DEFAULT '/images/salento-uliveto.jpg',
  num_tappe INTEGER NOT NULL DEFAULT 1,
  tour_json JSONB NOT NULL,
  pubblicato BOOLEAN NOT NULL DEFAULT true
);

CREATE INDEX IF NOT EXISTS idx_tour_virtuali_created
  ON public.tour_virtuali (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_tour_virtuali_corso
  ON public.tour_virtuali (classe_corso);

ALTER TABLE public.tour_virtuali ENABLE ROW LEVEL SECURITY;

-- Lettura pubblica consentita solo per i tour pubblicati;
-- inserimento e moderazione passano esclusivamente dal backend (/api/tour)
-- con chiave service_role (nessuno studente può cancellare i lavori altrui).
DROP POLICY IF EXISTS "Tour virtuali pubblici in lettura" ON public.tour_virtuali;
CREATE POLICY "Tour virtuali pubblici in lettura"
  ON public.tour_virtuali
  FOR SELECT
  USING (pubblicato = true);
