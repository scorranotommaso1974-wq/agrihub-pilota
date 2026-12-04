-- ================================================================
-- AGRI-HUB TAVIANO — Campagna «Trasforma il tuo Campo in un Bosco»
-- Progetto Cittadinanza Ambientale (FSE+) per rigenerazione boschiva
-- post-Xylella, macchia mediterranea e ritorno della fauna selvatica
-- nel Basso Salento.
-- Esegui una sola volta in Supabase > SQL Editor.
-- ================================================================

CREATE TABLE IF NOT EXISTS public.campagna_boschi (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  titolo_progetto TEXT NOT NULL,
  ruolo_adesione TEXT NOT NULL DEFAULT 'Proprietario terreno',
  comune TEXT NOT NULL DEFAULT 'Taviano (LE)',
  superficie_mq INTEGER NOT NULL DEFAULT 1000 CHECK (superficie_mq >= 50 AND superficie_mq <= 5000000),
  stato_terreno TEXT NOT NULL DEFAULT 'Terreno incolto / post-Xylella',
  specie_scelte TEXT[] NOT NULL DEFAULT ARRAY['Leccio', 'Carrubo', 'Lentisco'],
  note_pubbliche TEXT NOT NULL DEFAULT '',
  email_contatto TEXT NOT NULL,
  pubblicato BOOLEAN NOT NULL DEFAULT true
);

ALTER TABLE public.campagna_boschi ENABLE ROW LEVEL SECURITY;

-- 3 adesioni dimostrative iniziali (nessuna email personale esposta via API GET)
INSERT INTO public.campagna_boschi (
  titolo_progetto, ruolo_adesione, comune, superficie_mq,
  stato_terreno, specie_scelte, note_pubbliche, email_contatto, pubblicato
)
SELECT * FROM (VALUES
  (
    'Bosco Didattico FSE+ · Corridoio Impollinatori',
    'Scuola / Progetto FSE+ Cittadinanza Ambientale',
    'Taviano — Casarano (LE)',
    3500,
    'Terreno incolto / post-Xylella',
    ARRAY['Leccio', 'Quercia Vallonea', 'Corbezzolo', 'Prato Edibile Coltivato'],
    'Percorso scolastico di cittadinanza ambientale per ricreare ombra, microclima e rifugio per api, farfalle, ricci e civette.',
    'coordinamento@agrihub-demo.it',
    true
  ),
  (
    'Macchia Mediterranea di Contrada Mancaversa',
    'Proprietario terreno',
    'Taviano (LE)',
    5000,
    'Ex uliveto post-Xylella',
    ARRAY['Carrubo', 'Mirto', 'Lentisco', 'Roverella'],
    'Messa a dimora di specie autoctone resistenti alla siccità e monitoraggio annuale satellitare Copernicus NDVI.',
    'proprietario.pilota@agrihub-demo.it',
    true
  ),
  (
    'Oasi della Fauna & Siepi Campestri Salentine',
    'Associazione / Volontari',
    'Matino — Taviano (LE)',
    2200,
    'Campo abbandonato con muretti a secco',
    ARRAY['Leccio', 'Carrubo', 'Rosmarino & Timo', 'Mandorlo selvatico'],
    'Recupero di muretti a secco e siepi nettarifere per favorire il ritorno di upupe, ricci e impollinatori locali.',
    'volontari.pilota@agrihub-demo.it',
    true
  )
) AS v(
  titolo_progetto, ruolo_adesione, comune, superficie_mq,
  stato_terreno, specie_scelte, note_pubbliche, email_contatto, pubblicato
)
WHERE NOT EXISTS (SELECT 1 FROM public.campagna_boschi LIMIT 1);
