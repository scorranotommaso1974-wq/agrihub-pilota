-- ================================================================
-- AGRI-HUB TAVIANO — Business Model Canvas Interattivo + Mentor AI (/canvas)
-- Importa nel portale ufficiale il modulo BMC sviluppato dagli studenti
-- nel laboratorio Google Apps Script, collegato a ciascuna azienda (/aziende/[slug]).
-- Esegui una sola volta in Supabase > SQL Editor.
-- ================================================================

CREATE TABLE IF NOT EXISTS public.business_model_canvas (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  azienda_slug TEXT UNIQUE NOT NULL,
  azienda_nome TEXT NOT NULL,
  partner_chiave TEXT NOT NULL DEFAULT '',
  attivita_chiave TEXT NOT NULL DEFAULT '',
  risorse_chiave TEXT NOT NULL DEFAULT '',
  proposta_valore TEXT NOT NULL DEFAULT '',
  relazioni_clienti TEXT NOT NULL DEFAULT '',
  canali TEXT NOT NULL DEFAULT '',
  segmenti_clienti TEXT NOT NULL DEFAULT '',
  struttura_costi TEXT NOT NULL DEFAULT '',
  flussi_ricavi TEXT NOT NULL DEFAULT '',
  ultima_analisi_ai TEXT NOT NULL DEFAULT ''
);

ALTER TABLE public.business_model_canvas ENABLE ROW LEVEL SECURITY;

-- Inserisce i 3 Canvas pilota allineati alle imprese del laboratorio IFS (solo se vuota)
INSERT INTO public.business_model_canvas (
  azienda_slug, azienda_nome,
  partner_chiave, attivita_chiave, risorse_chiave, proposta_valore,
  relazioni_clienti, canali, segmenti_clienti, struttura_costi, flussi_ricavi
)
SELECT * FROM (VALUES
  (
    'azienda-agricola-salentina',
    'Azienda Agricola Salentina',
    'Mercato Ortofrutticolo di Taviano, Comune di Taviano, agricoltori custodi del Basso Salento, trasportatori refrigerati locali, ITE De Viti De Marco.',
    'Coltivazione sostenibile di cultivar PAT/DOP in terra rossa, raccolta mattutina, confezionamento con lotto QR tracciabile e conferimento B2B.',
    'Terreni fertili a Taviano, semi custodi (Carota di Sant''Ippazio, Patata Sieglinde DOP, Cavolo Mugnulo), serre, mezzi condivisi Agri-Sharing e piattaforma Agri-Hub.',
    'Ortaggi freschi a Km0 certificati e 100% tracciabili con QR Code: qualità superiore, storia del produttore e fornitura puntuale per mercati, ristoranti e famiglie.',
    'Rapporto diretto in campo e al mercato, schede tracciabilità QR trasparenti, abbonamento settimanale cassette stagionali e sportello B2B dedicato.',
    'Portale Agri-Hub (/aziende e /mercato), vendita diretta in azienda, Mercato all''ingrosso di Taviano, gruppi d''acquisto e ristorazione locale.',
    'Grossisti del Mercato di Taviano, ristoranti e pizzerie a filiera corta, masserie didattiche, famiglie salentine e turisti enogastronomici.',
    'Sementi e piantine locali, irrigazione ed energia, manutenzione serre e mezzi condivisi, imballaggi ecologici, logistica e commissioni di mercato.',
    'Vendita ortaggi freschi B2B/B2C (IVA 4%), cassette degustazione stagionali, conferimento a trasformatori locali e giornate di raccolta in campo.'
  ),
  (
    'masseria-didattica-salento',
    'Masseria Didattica & Heritage Box',
    'Aziende agricole fornitrici di Taviano, scuole e istituti agrari, guide turistiche del Salento, laboratori artigianali certificati, rete Agri-Hub Esperienze.',
    'Trasformazione artigianale di confetture e conserve Km0, progettazione delle Salento Heritage Box, organizzazione laboratori didattici e degustazioni.',
    'Masseria storica tra Taviano e Mancaversa, laboratorio trasformazione, ricettario delle radici salentine, competenze didattiche e vetrina digitale Agri-Hub.',
    'Esperienze rurali autentiche e Salento Heritage Box con 5 cultivar storiche, QR narrativo e laboratori pratici per scuole, famiglie e viaggiatori.',
    'Accoglienza personalizzata in masseria, co-creazione di percorsi con le scuole, diario delle opinioni dei visitatori e community custodi dei semi.',
    'Agri-Hub Esperienze, Hub Aziende (/aziende/masseria-didattica-salento), social media e locandine con QR Code, convenzioni con B&B e agenzie turismo lento.',
    'Turisti italiani e stranieri (maggio–ottobre), scuole e gite didattiche, famiglie, negozi tipici e regali aziendali sostenibili.',
    'Materie prime agricole locali, vasetti ed etichette QR, certificazioni HACCP, gestione laboratori didattici, comunicazione e packaging ecologico.',
    'Vendita confetture e Salento Heritage Box (IVA 10%), biglietti laboratori didattici e degustazioni, merchandising e pacchetti scuole/turismo (IVA 22%).'
  ),
  (
    'pizzeria-freddy-salento',
    'Pizzeria Freddy · 100% Cultivar Salentina',
    'Azienda Agricola Salentina, produttori del Mercato di Taviano, molini di grani antichi pugliesi, caseifici artigianali locali, rete Agri-Hub.',
    'Lievitazione naturale degli impasti, selezione settimanale B2B di ortaggi di stagione dal Mercato di Taviano, storytelling del menu con QR di filiera.',
    'Forno artigianale, ricette gourmet territoriali, Bollino Digitale 100% Cultivar Salentina, Web App ordini e vetrina collegata su Agri-Hub.',
    'Pizze gourmet e focacce salentine con almeno 3 ingredienti certificati dal Mercato di Taviano: gusto autentico, filiera trasparente e origine verificabile dal tavolo.',
    'Menu interattivo con storia dei produttori, programma fedeltà clienti locali, serate degustazione con gli agricoltori e recensioni trasparenti.',
    'Locale a Taviano, pagina dedicata su Agri-Hub (/aziende/pizzeria-freddy-salento), prenotazione digitale, asporto sostenibile e QR sui tavoli.',
    'Famiglie e giovani del Basso Salento, turisti estivi alla ricerca di cucina tipica autentica, comitive e appassionati di pizza gourmet Km0.',
    'Forniture settimanali B2B dal mercato (farine, ortaggi PAT/DOP, latticini), energia forni, personale di sala e cucina, affitto locale e marketing.',
    'Servizio pizzeria al tavolo e asporto (IVA 10%), serate degustazione filiera corta, vendita focacce e box degustazione salentine.'
  )
) AS v(
  azienda_slug, azienda_nome,
  partner_chiave, attivita_chiave, risorse_chiave, proposta_valore,
  relazioni_clienti, canali, segmenti_clienti, struttura_costi, flussi_ricavi
)
WHERE NOT EXISTS (SELECT 1 FROM public.business_model_canvas LIMIT 1);
