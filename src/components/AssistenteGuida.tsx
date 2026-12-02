"use client";

import Link from "next/link";
import { useState } from "react";
import {
  HelpCircle,
  X,
  ArrowRight,
  Sparkles,
  Send,
} from "lucide-react";

interface RispostaGuida {
  titolo: string;
  testo: string;
  href: string;
  cta: string;
  keywords: string[];
}

const GUIDE_RAPIDE: RispostaGuida[] = [
  {
    titolo: "Comprare, vendere o consultare i prezzi",
    testo:
      "Nell'Osservatorio Mercati vedi prezzi medi, disponibilità aggiornate di ortofrutta e fiori di Taviano e le aziende agricole del territorio.",
    href: "/mercato",
    cta: "Vai a Mercati & Scambio Km0",
    keywords: ["vendere", "comprare", "prezzi", "mercato", "merce", "scambio", "fiori", "ortaggi", "compr"],
  },
  {
    titolo: "Trovare o collegare la tua azienda / Web App",
    testo:
      "In Hub Aziende trovi i recapiti delle imprese locali (indirizzo, telefono, orari) e puoi collegare la tua Web App con un URL dedicato e QR Code.",
    href: "/aziende",
    cta: "Apri Hub Aziende Connesse",
    keywords: ["azienda", "aziende", "collegare", "web app", "sottodominio", "gas", "telefono", "indirizzo", "recapit"],
  },
  {
    titolo: "Compilare il Business Model Canvas con AI",
    testo:
      "Usa la tavola interattiva a 9 blocchi (Osterwalder) collegata alla tua azienda per progettare il modello di business e ricevere la revisione del Mentor AI.",
    href: "/canvas",
    cta: "Apri Business Model Canvas",
    keywords: ["canvas", "business", "modello", "bmc", "osterwalder", "ricavi", "costi", "proposta"],
  },
  {
    titolo: "Richiedere il Pass Mercati Comunali",
    testo:
      "Puoi richiedere il Pass digitale per accedere ai mercati di Taviano e verificare un pass già rilasciato tramite codice QR.",
    href: "/pass",
    cta: "Vai a Pass Mercati",
    keywords: ["pass", "ingresso", "comune", "tessera", "autorizzazione"],
  },
  {
    titolo: "Prenotare un trattore o mezzo condiviso",
    testo:
      "Con Agri-Sharing prenoti mezzi e attrezzature agricole condivise tra produttori locali, riducendo i costi di gestione.",
    href: "/mezzi",
    cta: "Apri Mezzi Condivisi",
    keywords: ["mezzi", "trattore", "attrezzature", "noleggio", "condivis", "sharing"],
  },
  {
    titolo: "Parlare con un esperto o usare il Tutor AI",
    testo:
      "Nella sezione Saperi puoi fare domande al Tutor Agronomico AI, leggere i consigli degli anziani e prenotare un incontro con un esperto del mestiere.",
    href: "/saperi#incontri-esperti",
    cta: "Vai a Saperi & Esperti",
    keywords: ["esperto", "esperti", "incontro", "agronomo", "potatura", "tutor", "saperi", "consiglio"],
  },
  {
    titolo: "Lavoro agricolo sicuro, patentini & corsi",
    testo:
      "Consulta i corsi per patentino fitosanitario, sicurezza in campo e sportello lavoro agricolo trasparente.",
    href: "/lavoro",
    cta: "Apri Lavoro Sicuro",
    keywords: ["lavoro", "sicurezza", "patentino", "corso", "formazione", "assumere"],
  },
  {
    titolo: "Verificare un Lotto QR o il Meteo / Satelliti",
    testo:
      "Puoi controllare la tracciabilità di un lotto con QR Code oppure guardare il meteo di Taviano e le mappe satellitari Copernicus NDVI.",
    href: "/tracciabilita",
    cta: "Vai a Tracciabilità Lotti",
    keywords: ["qr", "lotto", "tracciabil", "meteo", "satellite", "copernicus", "terreni", "ambiente"],
  },
];

export function AssistenteGuida() {
  const [open, setOpen] = useState(false);
  const [domanda, setDomanda] = useState("");
  const [rispostaAttiva, setRispostaAttiva] = useState<RispostaGuida | null>(null);

  function cercaRisposta(e: React.FormEvent) {
    e.preventDefault();
    const q = domanda.trim().toLowerCase();
    if (!q) return;

    const match =
      GUIDE_RAPIDE.find((g) => g.keywords.some((k) => q.includes(k))) || {
        titolo: "Ecco da dove ti conviene iniziare",
        testo:
          "Per orientarti subito su Agri-Hub Taviano puoi partire dai Mercati (per prodotti e prezzi) oppure dall'Hub Aziende (per trovare i contatti delle imprese locali).",
        href: "/mercato",
        cta: "Esplora Mercati & Imprese",
        keywords: [],
      };

    setRispostaAttiva(match);
  }

  return (
    <div className="no-print fixed right-4 bottom-4 z-50 sm:right-6 sm:bottom-6">
      {open && (
        <div
          role="dialog"
          aria-label="Assistente Guida Agri-Hub"
          className="mb-3 w-[340px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-[#1b4332]/25 bg-white shadow-2xl"
        >
          <div className="flex items-center justify-between bg-[#1b4332] px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#e2b96f]" />
              <div>
                <p className="text-xs font-bold">Assistente Guida Agri-Hub</p>
                <p className="text-[10px] text-white/80">
                  Ti accompagno passo-passo nel portale
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Chiudi assistente guida"
              className="rounded-lg p-1 text-white/80 hover:bg-white/15 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="max-h-[420px] space-y-3 overflow-y-auto p-4">
            <form onSubmit={cercaRisposta} className="flex gap-1.5">
              <input
                value={domanda}
                onChange={(e) => setDomanda(e.target.value)}
                placeholder="Scrivi cosa cerchi (es. prezzi, pass, aziende...)"
                className="flex-1 rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2 text-xs text-[#1a241f] outline-none focus:border-[#1b4332]"
              />
              <button
                type="submit"
                aria-label="Cerca aiuto"
                className="inline-flex items-center justify-center rounded-lg bg-[#1b4332] px-3 py-2 text-white hover:bg-[#2d6a4f]"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>

            {rispostaAttiva && (
              <div className="rounded-xl border border-[#cfe0d7] bg-[#eef6f1] p-3.5">
                <p className="text-xs font-bold text-[#1b4332]">
                  {rispostaAttiva.titolo}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#354c3f]">
                  {rispostaAttiva.testo}
                </p>
                <Link
                  href={rispostaAttiva.href}
                  onClick={() => setOpen(false)}
                  className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-[#1b4332] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2d6a4f]"
                >
                  <span>{rispostaAttiva.cta}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}

            <div>
              <p className="text-[11px] font-bold tracking-wider text-[#6f7d75] uppercase">
                Cosa vuoi fare oggi?
              </p>
              <div className="mt-2 space-y-1.5">
                {GUIDE_RAPIDE.map((g) => (
                  <button
                    key={g.href}
                    type="button"
                    onClick={() => setRispostaAttiva(g)}
                    className="flex w-full items-center justify-between rounded-xl border border-[#efeae0] bg-[#faf8f4] px-3 py-2 text-left text-xs font-medium text-[#1a241f] transition-colors hover:border-[#1b4332] hover:bg-[#eef6f1]"
                  >
                    <span>{g.titolo}</span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#1b4332]" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="inline-flex items-center gap-2 rounded-full bg-[#1b4332] px-4 py-3 text-xs font-bold text-white shadow-lg transition-transform hover:scale-105 hover:bg-[#2d6a4f]"
      >
        <HelpCircle className="h-4 w-4 text-[#e2b96f]" />
        <span>{open ? "Chiudi Guida" : "Serve aiuto?"}</span>
      </button>
    </div>
  );
}
