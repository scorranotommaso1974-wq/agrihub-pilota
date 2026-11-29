-- ================================================================
-- AGRI-HUB TAVIANO — Archivio Vivo dei Saperi Agricoli Salentini
-- Esegui una sola volta in Supabase > SQL Editor.
-- ================================================================

CREATE TABLE IF NOT EXISTS public.saperi_salentini (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  titolo TEXT NOT NULL,
  coltura TEXT NOT NULL,
  tema TEXT NOT NULL,
  stagione TEXT NOT NULL DEFAULT 'Tutto l''anno',
  mesi TEXT[] NOT NULL DEFAULT '{}',
  testimone TEXT NOT NULL,
  localita TEXT NOT NULL DEFAULT 'Taviano (LE)',
  racconto_originale TEXT NOT NULL,
  tecnica_sintesi TEXT NOT NULL DEFAULT '',
  nota_agronomica TEXT NOT NULL DEFAULT '',
  media_url TEXT NOT NULL DEFAULT '',
  pubblicato BOOLEAN NOT NULL DEFAULT false
);

ALTER TABLE public.saperi_salentini ENABLE ROW LEVEL SECURITY;

-- Inserisce 5 schede iniziali di patrimonio agricolo salentino (solo se la tabella è vuota)
INSERT INTO public.saperi_salentini (
  titolo, coltura, tema, stagione, mesi, testimone, localita,
  racconto_originale, tecnica_sintesi, nota_agronomica, pubblicato
)
SELECT * FROM (VALUES
  (
    'Gestione dello scirocco e dell''umidità nelle serre di garofani',
    'Floricoltura (Garofani)',
    'Clima & Venti (Scirocco/Tramontana)',
    'Primavera',
    ARRAY['Aprile', 'Maggio', 'Giugno'],
    'Patrimonio floricoltori di Taviano (scheda base da arricchire)',
    'Taviano (LE)',
    'Quando soffia lo scirocco caldo e umido dal mare, la serra non va mai chiusa del tutto durante le ore centrali: l''aria ferma favorisce le muffe sugli steli e macchia i petali. I vecchi floricoltori aprono i laterali sopravvento presto la mattina e bagnano solo al piede, mai sulle foglie, prima che salga il sole.',
    'Arieggiare precocemente i laterali nelle giornate di scirocco; irrigare solo a livello radicale nelle prime ore del mattino evitando bagnature fogliari.',
    'Coerente con la prevenzione integrata di Botrytis e ruggine del garofano: ridurre la condensa fogliare abbatte il fabbisogno di fungicidi.',
    true
  ),
  (
    'Lavorazione leggera della terra rossa contro la siccità estiva',
    'Gestione Suolo & Acqua',
    'Irrigazione & Siccità',
    'Estate',
    ARRAY['Maggio', 'Giugno', 'Luglio', 'Agosto'],
    'Tradizione agricola del Basso Salento (scheda base da arricchire)',
    'Taviano — Mancaversa (LE)',
    'La nostra terra rossa, se resta compatta dopo le piogge di primavera, si spacca al primo caldo e perde tutta l''acqua dal profondo per capillarità. Una zappatura superficiale ("rompere la crosta") vale quanto un''irrigazione: mantiene fresco lo strato sotto e protegge le radici.',
    'Eseguire sarchiature superficiali (5-8 cm) dopo le piogge primaverili per interrompere la risalita capillare dell''acqua senza rovesciare gli strati fertili.',
    'Tecnica allineata all''agricoltura conservativa mediterranea: riduce l''evaporazione diretta e può essere integrata con pacciamatura organica.',
    true
  ),
  (
    'Scozzolatura del fico d''India per ottenere frutti tardivi più pregiati',
    'Fico d''India',
    'Potatura & Innesti',
    'Primavera',
    ARRAY['Maggio', 'Giugno'],
    'Memoria contadina salentina (scheda base da arricchire)',
    'Basso Salento (LE)',
    'Tra fine maggio e inizio giugno si rimuovono i primi fiori e i nuovi germogli ("scozzolatura"): la pianta reagisce emettendo una seconda fioritura che matura in autunno, producendo frutti ("bastardoni") più grossi, dolci, con meno semi e vendibili a un prezzo molto migliore.',
    'Eliminare la prima fioritura tra fine maggio e inizio giugno per stimolare la rifioritura tardiva autunnale, più resistente e apprezzata dal mercato.',
    'Pratica agronomica classica del Sud Italia; un''irrigazione di soccorso dopo la scozzolatura migliora pezzatura e resa dei frutti autunnali.',
    true
  ),
  (
    'Irrigazione all''alba sugli ortaggi della fascia ionica',
    'Ortofrutta in Terra Rossa',
    'Irrigazione & Siccità',
    'Estate',
    ARRAY['Giugno', 'Luglio', 'Agosto', 'Settembre'],
    'Produttori orticoli di Taviano (scheda base da arricchire)',
    'Taviano (LE)',
    'D''estate sull''orto non si dà acqua né a mezzogiorno, perché evapora e stressa le piante, né tardi la sera, perché l''umidità notturna vicino al mare porta peronospora. L''ora migliore è appena prima dell''alba, con turni brevi e regolari a goccia.',
    'Concentrare i turni irrigui tra le 5:00 e le 7:30 con ala gocciolante, evitando ristagni serali nelle zone umide costiere.',
    'Ottimizza l''efficienza idrica (risparmio fino al 30%) e limita lo sviluppo di patogeni fungini favoriti dalla bagnatura notturna.',
    true
  ),
  (
    'Muretti a secco, potatura equilibrata e resilienza negli uliveti salentini',
    'Ulivo',
    'Potatura & Innesti',
    'Inverno',
    ARRAY['Gennaio', 'Febbraio', 'Marzo'],
    'Agricoltori e custodi del paesaggio salentino (scheda base da arricchire)',
    'Taviano — Racale (LE)',
    'I muretti a secco non sono solo confini: frenano il vento salmastro, raccolgono l''umidità della notte e proteggono il suolo dall''erosione delle piogge forti. Nella potatura dell''ulivo e delle nuove cultivar resistenti, la chioma deve restare ariosa al centro ("ci deve passare una rondine in volo").',
    'Mantenere l''integrità dei muretti a secco come infrastruttura microclimatica e potare aprendo il centro della chioma per favorire luce e ventilazione.',
    'I muretti a secco sono patrimonio UNESCO e infrastrutture verdi riconosciute nei bandi CSR/PAC; la chioma arieggiata riduce occhio di pavone e cocciniglia.',
    true
  )
) AS v(titolo, coltura, tema, stagione, mesi, testimone, localita, racconto_originale, tecnica_sintesi, nota_agronomica, pubblicato)
WHERE NOT EXISTS (SELECT 1 FROM public.saperi_salentini LIMIT 1);
