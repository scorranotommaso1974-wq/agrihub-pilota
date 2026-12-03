-- ================================================================
-- AGRI-HUB TAVIANO — Agente Bollettino Meteo-Agricolo Automatico
-- 1) iscritti_bollettino_meteo: agricoltori iscritti con scelta colture & disiscrizione GDPR
-- 2) bollettini_meteo: archivio storico dei bollettini generati ogni mattina in /ambiente
-- Esegui una sola volta in Supabase > SQL Editor.
-- ================================================================

CREATE TABLE IF NOT EXISTS public.iscritti_bollettino_meteo (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  nome TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  colture TEXT NOT NULL DEFAULT 'Colture miste',
  solo_allerte BOOLEAN NOT NULL DEFAULT false,
  attivo BOOLEAN NOT NULL DEFAULT true,
  unsubscribe_token UUID NOT NULL DEFAULT gen_random_uuid()
);

CREATE TABLE IF NOT EXISTS public.bollettini_meteo (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  data_bollettino DATE NOT NULL DEFAULT CURRENT_DATE,
  livello_allerta TEXT NOT NULL DEFAULT 'regolare',
  titolo_allerta TEXT NOT NULL,
  colture_target TEXT NOT NULL DEFAULT 'Colture miste',
  testo_ai TEXT NOT NULL,
  dati_meteo JSONB NOT NULL DEFAULT '[]'::JSONB,
  email_inviate INTEGER NOT NULL DEFAULT 0
);

ALTER TABLE public.iscritti_bollettino_meteo ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bollettini_meteo ENABLE ROW LEVEL SECURITY;
