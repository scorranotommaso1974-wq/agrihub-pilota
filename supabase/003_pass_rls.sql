-- ================================================================
-- AGRI-HUB TAVIANO — Sicurezza RLS & Log Accessi Pass Mercati Comunali
-- Esegui una sola volta in Supabase > SQL Editor.
-- ================================================================

CREATE TABLE IF NOT EXISTS public.log_accessi_mercato (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  pass_id BIGINT REFERENCES public.pass_operatori(id) ON DELETE SET NULL,
  codice_qr TEXT NOT NULL,
  varco TEXT DEFAULT 'Varco Principale Taviano',
  timestamp_accesso TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE IF EXISTS public.pass_operatori ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.pass_tipologie ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.log_accessi_mercato ENABLE ROW LEVEL SECURITY;

-- Rimuove eventuali vecchie policy permissive anon/public sui pass operatori
DROP POLICY IF EXISTS "Enable read access for all users" ON public.pass_operatori;
DROP POLICY IF EXISTS "Allow anon inserts" ON public.pass_operatori;
DROP POLICY IF EXISTS "Public read pass" ON public.pass_operatori;
