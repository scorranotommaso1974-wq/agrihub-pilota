# Agri-Hub Taviano — Nucleo Pilota (Next.js + Supabase + Vercel)

Piattaforma web moderna e GDPR-ready per il pilota sui due mercati all'ingrosso di Taviano (Ortofrutticolo e Floricolo) e la filiera agricola del Basso Salento, collegata al database **Supabase** esistente.

## Moduli inclusi
- **`/`** — Home istituzionale con KPI live dal database Supabase.
- **`/mercato`** — Osservatorio statistico (`v_riepilogo_prodotti`, `v_vendite_mensili`, export CSV) + Vetrina Ortofrutta & Floricoltura Taviano.
- **`/tracciabilita` e `/lotto/[id]`** — Passaporto digitale del lotto con timeline **Diario di Campo** e **QR Code stampabile** per cassette.
- **`/ambiente`** — Mappa interattiva **Terra Libera** (anti-Xylella), analisi satellitare **Copernicus Sentinel-2 NDVI**, **Meteo Agronomico Open-Meteo** ed **Economia Circolare Scarti**.
- **`/login` e `/operatori`** — Area operatori protetta da **Supabase Auth** (niente password in chiaro) per gestione lotti, Diario di Campo e segnalazione scarti.

## Avvio rapido & Deploy gratuito su Vercel (5 minuti)

### 1. Migrazione SQL su Supabase (una tantum)
In **Supabase → SQL Editor**, esegui il file `supabase/001_nucleo_pilota_auth.sql`.
Non modifica né cancella nessuna tabella esistente (il vecchio prototipo Apps Script continua a funzionare in parallelo).

### 2. Sviluppo in locale
```bash
cp .env.example .env.local
# Compila le variabili dentro .env.local
npm install
npm run dev
```

### 3. Deploy gratuito su Vercel
1. Carica questa cartella su un repository **GitHub**.
2. Accedi a [vercel.com](https://vercel.com) → **Add New Project** → importa il repository.
3. In **Environment Variables** aggiungi le chiavi elencate in `.env.example`:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `SH_CLIENT_ID`
   - `SH_CLIENT_SECRET`
   - `NEXT_PUBLIC_SITE_URL` *(es. `https://agrihubtaviano.it` oppure il tuo dominio `.vercel.app`)*
   - `NEXT_PUBLIC_GAS_LAB_URL` *(opzionale: URL del Laboratorio Idee su Apps Script)*
4. Clicca **Deploy**! Quando vorrai collegare un dominio `.it` o un sottodominio del Comune (`agrihub.comune.taviano.le.it`), basterà aggiungerlo in **Vercel → Settings → Domains**.
