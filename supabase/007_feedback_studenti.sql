-- ================================================================
-- AGRI-HUB TAVIANO — Miglioramenti dal Feedback Beta Tester Studenti
-- 1) Recapiti aziendali (indirizzo, telefono, email, orari) su aziende_connesse
-- 2) Pulizia testo Masseria Didattica & Heritage Box
-- 3) Nuova tabella incontri_esperti per prenotazione incontri in /saperi
-- Esegui una sola volta in Supabase > SQL Editor.
-- ================================================================

ALTER TABLE public.aziende_connesse
  ADD COLUMN IF NOT EXISTS indirizzo TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS telefono TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS email_aziendale TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS orari TEXT NOT NULL DEFAULT '';

-- Aggiorna i recapiti dimostrativi e la descrizione ufficiale delle 3 imprese pilota
UPDATE public.aziende_connesse
SET
  indirizzo = CASE WHEN indirizzo = '' THEN 'SP 55 Taviano – Gallipoli, Km 2 · 73057 Taviano (LE)' ELSE indirizzo END,
  telefono = CASE WHEN telefono = '' THEN '+39 0833 910101' ELSE telefono END,
  email_aziendale = CASE WHEN email_aziendale = '' THEN 'agricola.salentina@agrihub-demo.it' ELSE email_aziendale END,
  orari = CASE WHEN orari = '' THEN 'Lun–Sab 06:30–13:00' ELSE orari END
WHERE slug = 'azienda-agricola-salentina';

UPDATE public.aziende_connesse
SET
  descrizione = 'Trasformazione artigianale delle cultivar storiche salentine, laboratori didattici di raccolta in campo e Salento Heritage Box per famiglie e scuole.',
  indirizzo = CASE WHEN indirizzo = '' THEN 'Strada Vicinale Mancaversa · 73057 Taviano (LE)' ELSE indirizzo END,
  telefono = CASE WHEN telefono = '' THEN '+39 0833 910202' ELSE telefono END,
  email_aziendale = CASE WHEN email_aziendale = '' THEN 'masseria.didattica@agrihub-demo.it' ELSE email_aziendale END,
  orari = CASE WHEN orari = '' THEN 'Mar–Dom 09:00–18:00 (su prenotazione)' ELSE orari END
WHERE slug = 'masseria-didattica-salento';

UPDATE public.aziende_connesse
SET
  indirizzo = CASE WHEN indirizzo = '' THEN 'Piazza San Martino · 73057 Taviano (LE)' ELSE indirizzo END,
  telefono = CASE WHEN telefono = '' THEN '+39 0833 910303' ELSE telefono END,
  email_aziendale = CASE WHEN email_aziendale = '' THEN 'pizzeria.freddy@agrihub-demo.it' ELSE email_aziendale END,
  orari = CASE WHEN orari = '' THEN 'Mar–Dom 19:00–23:30' ELSE orari END
WHERE slug = 'pizzeria-freddy-salento';

-- Tabella per prenotazione incontri con esperti del mestiere (/saperi)
CREATE TABLE IF NOT EXISTS public.incontri_esperti (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  esperto_area TEXT NOT NULL,
  nome_richiedente TEXT NOT NULL,
  azienda_o_scuola TEXT NOT NULL DEFAULT '',
  email_contatto TEXT NOT NULL,
  modalita TEXT NOT NULL DEFAULT 'In presenza a Taviano',
  data_preferita TEXT NOT NULL DEFAULT '',
  argomento TEXT NOT NULL,
  stato TEXT NOT NULL DEFAULT 'In attesa'
);

ALTER TABLE public.incontri_esperti ENABLE ROW LEVEL SECURITY;
