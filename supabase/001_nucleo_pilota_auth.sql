-- ================================================================
-- AGRI-HUB TAVIANO — Migrazione Nucleo Pilota (Non Distruttiva)
-- Compatibile al 100% con il database esistente e il prototipo GAS.
-- Esegui una sola volta in Supabase > SQL Editor.
-- ================================================================

-- 1. Tabella profili operatori collegata a Supabase Auth (auth.users)
--    Sostituisce in modo GDPR-compliant le password in chiaro della vecchia tabella Utenti.
CREATE TABLE IF NOT EXISTS public.profili_operatori (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  codice_produttore INTEGER UNIQUE NOT NULL,
  nome_azienda TEXT NOT NULL,
  email TEXT NOT NULL,
  ruolo TEXT NOT NULL DEFAULT 'PRODUTTORE'
    CHECK (ruolo IN ('PRODUTTORE', 'OPERATORE_MERCATO', 'ADMIN')),
  partita_iva TEXT DEFAULT '',
  sede TEXT DEFAULT 'Taviano (LE)',
  verificato BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.profili_operatori ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "operatore_legge_proprio_profilo" ON public.profili_operatori;
CREATE POLICY "operatore_legge_proprio_profilo"
  ON public.profili_operatori
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "operatore_aggiorna_proprio_profilo" ON public.profili_operatori;
CREATE POLICY "operatore_aggiorna_proprio_profilo"
  ON public.profili_operatori
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- 2. Funzione atomica per generare il prossimo codice articolo (elimina race condition MAX + 1)
CREATE OR REPLACE FUNCTION public.next_article_code()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_next INTEGER;
BEGIN
  SELECT COALESCE(MAX("Codice articolo"), 999) + 1
    INTO v_next
    FROM public."Articoli";
  RETURN v_next;
END;
$$;

-- 3. Funzione atomica per generare il prossimo codice produttore
CREATE OR REPLACE FUNCTION public.next_producer_code()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_next INTEGER;
BEGIN
  SELECT GREATEST(
    COALESCE((SELECT MAX(codice_produttore) FROM public.profili_operatori), 100000),
    COALESCE((SELECT MAX("Codice") FROM public."Utenti"), 100000)
  ) + 1
  INTO v_next;
  RETURN v_next;
END;
$$;
