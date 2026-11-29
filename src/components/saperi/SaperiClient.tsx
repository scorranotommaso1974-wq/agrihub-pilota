"use client";

import { useMemo, useRef, useState } from "react";
import {
  BookOpen,
  Mic,
  MicOff,
  Sparkles,
  Send,
  Calendar,
  MapPin,
  Search,
  Loader2,
  CloudSun,
  Quote,
  ExternalLink,
  CheckCircle2,
} from "lucide-react";
import type { MeteoResponse, SapereSalentino } from "@/types/agrihub";

interface SaperiClientProps {
  connected: boolean;
  saperi: SapereSalentino[];
  meteo: MeteoResponse | null;
}

const COLTURE_OPTIONS = [
  "Floricoltura (Garofani)",
  "Ortofrutta in Terra Rossa",
  "Ulivo",
  "Fico d'India",
  "Vite",
  "Gestione Suolo & Acqua",
  "Altro / Misto",
];

const TEMI_OPTIONS = [
  "Potatura & Innesti",
  "Irrigazione & Siccità",
  "Clima & Venti (Scirocco/Tramontana)",
  "Difesa Naturale",
  "Serre & Floricoltura",
  "Raccolta & Conservazione",
];

const STAGIONI = ["Tutte", "Primavera", "Estate", "Autunno", "Inverno", "Tutto l'anno"];

const DOMANDE_RAPIDE = [
  "Come gestire lo scirocco e l'umidità nelle serre di garofani a Taviano?",
  "Come lavorare la terra rossa per trattenere l'acqua d'estate?",
  "Quando e come fare la scozzolatura del fico d'India?",
  "Qual è l'orario migliore per irrigare gli ortaggi vicino al mare?",
];

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function SaperiClient({ connected, saperi, meteo }: SaperiClientProps) {
  const [tab, setTab] = useState<"tutor" | "archivio" | "tramanda">("tutor");

  // Stato Tutor AI
  const [domanda, setDomanda] = useState("");
  const [colturaTutor, setColturaTutor] = useState("TUTTE");
  const [tutorLoading, setTutorLoading] = useState(false);
  const [tutorError, setTutorError] = useState<string | null>(null);
  const [tutorResult, setTutorResult] = useState<{
    risposta: string;
    fontiLocali: Array<{ id: number; titolo: string; coltura: string; testimone: string }>;
  } | null>(null);

  // Stato Archivio & Filtri
  const [query, setQuery] = useState("");
  const [stagioneFilter, setStagioneFilter] = useState("Tutte");
  const [colturaFilter, setColturaFilter] = useState("TUTTE");

  // Stato Tramanda un Sapere + Dettatura Vocale
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const [aiStructuring, setAiStructuring] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formMsg, setFormMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [form, setForm] = useState({
    titolo: "",
    coltura: "Floricoltura (Garofani)",
    tema: "Potatura & Innesti",
    stagione: "Primavera",
    mesi: "",
    testimone: "",
    localita: "Taviano (LE)",
    racconto_originale: "",
    tecnica_sintesi: "",
    nota_agronomica: "",
    media_url: "",
  });

  const filteredSaperi = useMemo(() => {
    const q = query.trim().toLowerCase();
    return saperi.filter((s) => {
      if (stagioneFilter !== "Tutte" && s.stagione !== stagioneFilter) return false;
      if (colturaFilter !== "TUTTE" && s.coltura !== colturaFilter) return false;
      if (
        q &&
        !s.titolo.toLowerCase().includes(q) &&
        !s.racconto_originale.toLowerCase().includes(q) &&
        !s.testimone.toLowerCase().includes(q) &&
        !s.tema.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [saperi, query, stagioneFilter, colturaFilter]);

  async function askTutor(customQuestion?: string) {
    const q = (customQuestion ?? domanda).trim();
    if (!q) return;
    if (customQuestion) setDomanda(customQuestion);
    setTutorLoading(true);
    setTutorError(null);
    try {
      const res = await fetch("/api/saperi/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ domanda: q, coltura: colturaTutor }),
      });
      const data = await res.json();
      if (!res.ok) {
        setTutorError(data.error || "Errore del Tutor Agronomico.");
      } else {
        setTutorResult({
          risposta: data.risposta,
          fontiLocali: data.fontiLocali || [],
        });
      }
    } catch {
      setTutorError("Errore di rete durante la consultazione del Tutor.");
    } finally {
      setTutorLoading(false);
    }
  }

  function toggleVoiceDictation() {
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;

    if (!SpeechRec) {
      setFormMsg({
        ok: false,
        text: "La dettatura vocale è supportata su Chrome, Edge e Safari recenti. Puoi comunque scrivere il racconto manualmente.",
      });
      return;
    }

    const rec = new SpeechRec();
    rec.lang = "it-IT";
    rec.continuous = true;
    rec.interimResults = false;
    rec.onresult = (ev) => {
      const chunks: string[] = [];
      for (let i = 0; i < ev.results.length; i++) {
        const t = ev.results[i]?.[0]?.transcript;
        if (t) chunks.push(t.trim());
      }
      if (chunks.length > 0) {
        const lastChunk = chunks[chunks.length - 1];
        setForm((prev) => ({
          ...prev,
          racconto_originale: prev.racconto_originale
            ? `${prev.racconto_originale} ${lastChunk}`
            : lastChunk,
        }));
      }
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);

    recognitionRef.current = rec;
    setFormMsg(null);
    setListening(true);
    rec.start();
  }

  async function structureWithAi() {
    setAiStructuring(true);
    setFormMsg(null);
    try {
      const res = await fetch("/api/saperi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "struttura_ai",
          racconto: form.racconto_originale,
          coltura: form.coltura,
          tema: form.tema,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormMsg({ ok: false, text: data.error || "Strutturazione AI non disponibile." });
      } else if (data.ai) {
        setForm((prev) => ({
          ...prev,
          titolo: prev.titolo || data.ai.titolo_suggerito || "",
          tecnica_sintesi: data.ai.tecnica_sintesi || prev.tecnica_sintesi,
          nota_agronomica: data.ai.nota_agronomica || prev.nota_agronomica,
        }));
        setFormMsg({
          ok: true,
          text: "Scheda strutturata con l'AI! Controlla i testi e clicca Salva nell'Archivio.",
        });
      }
    } finally {
      setAiStructuring(false);
    }
  }

  async function submitSapere(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFormMsg(null);
    try {
      const res = await fetch("/api/saperi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormMsg({ ok: false, text: data.error || "Errore durante il salvataggio." });
      } else {
        setFormMsg({ ok: true, text: data.message });
        setForm({
          titolo: "",
          coltura: "Floricoltura (Garofani)",
          tema: "Potatura & Innesti",
          stagione: "Primavera",
          mesi: "",
          testimone: "",
          localita: "Taviano (LE)",
          racconto_originale: "",
          tecnica_sintesi: "",
          nota_agronomica: "",
          media_url: "",
        });
      }
    } finally {
      setSaving(false);
    }
  }

  const oggiMeteo = meteo?.giorni?.[0];

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
      {/* Header */}
      <div className="border-b border-[#e3ddd0] pb-8">
        <p className="text-xs font-bold tracking-[0.18em] text-[#b85d3b] uppercase">
          Passaggio Generazionale · Banca della Memoria Agricola Salentina
        </p>
        <h1 className="font-editorial mt-2 text-3xl font-semibold text-[#1a241f] sm:text-4xl">
          Saperi Agricoli &amp; Tutor Agronomico del Salento
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#4a5951]">
          Un archivio vivo per raccogliere a voce e preservare le conoscenze pratiche dei
          produttori anziani di Taviano e del Basso Salento, mettendole al servizio delle
          nuove generazioni tramite un Tutor AI ancorato alle testimonianze reali e al meteo
          locale.
        </p>
      </div>

      {!connected && (
        <div className="mt-6 rounded-xl border border-[#d8b49e] bg-[#f8ebe5] p-4 text-sm text-[#7c371d]">
          Esegui lo script <code>supabase/002_saperi_salentini.sql</code> su Supabase SQL
          Editor per inizializzare la tabella <code>saperi_salentini</code>.
        </div>
      )}

      {/* Tabs */}
      <div className="mt-7 flex flex-wrap gap-2 border-b border-[#e3ddd0] pb-4">
        <button
          type="button"
          onClick={() => setTab("tutor")}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
            tab === "tutor"
              ? "bg-[#1b4332] text-white"
              : "border border-[#e3ddd0] bg-white text-[#4a5951] hover:bg-[#f2ede2]"
          }`}
        >
          <Sparkles className="h-4 w-4" />
          Tutor Agronomico AI
        </button>
        <button
          type="button"
          onClick={() => setTab("archivio")}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
            tab === "archivio"
              ? "bg-[#1b4332] text-white"
              : "border border-[#e3ddd0] bg-white text-[#4a5951] hover:bg-[#f2ede2]"
          }`}
        >
          <BookOpen className="h-4 w-4" />
          Archivio Memoria ({saperi.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("tramanda")}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
            tab === "tramanda"
              ? "bg-[#b85d3b] text-white"
              : "border border-[#e3ddd0] bg-white text-[#4a5951] hover:bg-[#f2ede2]"
          }`}
        >
          <Mic className="h-4 w-4" />
          Tramanda un Sapere (Voce / Testo)
        </button>
      </div>

      {/* TAB 1: TUTOR AGRONOMICO AI */}
      {tab === "tutor" && (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <div className="rounded-2xl border border-[#e3ddd0] bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-editorial text-xl font-semibold text-[#1a241f]">
                  Chiedi al Tutor Agronomico di Taviano
                </h2>
                {oggiMeteo && (
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-[#e6f0ea] px-2.5 py-1 text-[11px] font-semibold text-[#1b4332]">
                    <CloudSun className="h-3.5 w-3.5" />
                    Meteo live: {oggiMeteo.tmin}°/{oggiMeteo.tmax}°C · vento{" "}
                    {oggiMeteo.vento_max_ms} m/s
                  </span>
                )}
              </div>

              <p className="mt-1.5 text-xs text-[#4a5951]">
                Il Tutor consulta prima le <strong>{saperi.length} testimonianze</strong>{" "}
                salvate nell&apos;archivio locale e le previsioni meteo di Taviano, poi
                risponde integrando tradizione salentina e agronomia moderna.
              </p>

              <div className="mt-4">
                <label className="text-[11px] font-semibold text-[#6f7d75] uppercase">
                  Coltura di riferimento (opzionale)
                </label>
                <select
                  value={colturaTutor}
                  onChange={(e) => setColturaTutor(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2 text-sm text-[#1a241f]"
                >
                  <option value="TUTTE">Tutte le colture del Basso Salento</option>
                  {COLTURE_OPTIONS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mt-3">
                <textarea
                  rows={3}
                  value={domanda}
                  onChange={(e) => setDomanda(e.target.value)}
                  placeholder="Es. Come proteggere i garofani in serra dallo scirocco? Oppure: quando potare il fico d'India su terra rossa?"
                  className="w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] p-3.5 text-sm text-[#1a241f] outline-none focus:border-[#1b4332]"
                />
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {DOMANDE_RAPIDE.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => askTutor(q)}
                    className="rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-1.5 text-left text-[11px] font-medium text-[#4a5951] hover:border-[#1b4332] hover:text-[#1b4332]"
                  >
                    {q}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => askTutor()}
                disabled={tutorLoading || domanda.trim().length < 5}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#1b4332] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#2d6a4f] disabled:opacity-50"
              >
                {tutorLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Consultazione archivio e meteo in corso…
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    Consulta il Tutor Agronomico
                  </>
                )}
              </button>

              {tutorError && (
                <div className="mt-4 rounded-lg bg-[#f8ebe5] p-3 text-xs text-[#9a4626]">
                  {tutorError}
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="min-h-[360px] rounded-2xl border border-[#e3ddd0] bg-white p-6">
              {tutorResult ? (
                <div>
                  <p className="text-[11px] font-bold tracking-widest text-[#1b4332] uppercase">
                    Risposta del Tutor Agronomico
                  </p>
                  <div className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[#1a241f]">
                    {tutorResult.risposta}
                  </div>

                  {tutorResult.fontiLocali.length > 0 && (
                    <div className="mt-5 border-t border-[#eee8dc] pt-4">
                      <p className="text-[11px] font-bold tracking-wider text-[#6f7d75] uppercase">
                        Fonti locali consultate dall&apos;Archivio
                      </p>
                      <ul className="mt-2 space-y-1.5">
                        {tutorResult.fontiLocali.map((f) => (
                          <li
                            key={f.id}
                            className="rounded-lg bg-[#faf8f4] px-3 py-2 text-xs text-[#4a5951]"
                          >
                            <strong className="text-[#1a241f]">{f.titolo}</strong>
                            <span className="block text-[11px] text-[#6f7d75]">
                              {f.coltura} · {f.testimone}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex h-full min-h-[300px] flex-col items-center justify-center text-center">
                  <Quote className="h-9 w-9 text-[#c8bfb0]" />
                  <p className="font-editorial mt-3 text-lg font-semibold text-[#1a241f]">
                    Tradizione salentina + Agronomia moderna
                  </p>
                  <p className="mt-2 max-w-xs text-xs leading-relaxed text-[#6f7d75]">
                    Fai una domanda oppure clicca uno degli spunti rapidi per vedere come il
                    Tutor unisce le testimonianze degli agricoltori di Taviano ai dati meteo
                    reali.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ARCHIVIO MEMORIA & CALENDARIO STAGIONALE */}
      {tab === "archivio" && (
        <div className="mt-8">
          <div className="flex flex-col gap-3 rounded-xl border border-[#e3ddd0] bg-white p-4 md:flex-row md:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6f7d75]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cerca tecnica, coltura, parola dialettale o testimone…"
                className="w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] py-2 pr-3 pl-10 text-sm outline-none focus:border-[#1b4332]"
              />
            </div>

            <select
              value={colturaFilter}
              onChange={(e) => setColturaFilter(e.target.value)}
              className="rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2 text-sm"
            >
              <option value="TUTTE">Tutte le colture</option>
              {COLTURE_OPTIONS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <div className="flex flex-wrap gap-1.5">
              {STAGIONI.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStagioneFilter(s)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                    stagioneFilter === s
                      ? "bg-[#1b4332] text-white"
                      : "border border-[#e3ddd0] bg-white text-[#4a5951] hover:bg-[#f2ede2]"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {filteredSaperi.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-[#e3ddd0] bg-white p-10 text-center text-sm text-[#6f7d75]">
              Nessuna scheda trovata con questi filtri.
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
              {filteredSaperi.map((s) => (
                <article
                  key={s.id}
                  className="flex flex-col justify-between rounded-2xl border border-[#e3ddd0] bg-white p-6"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="rounded bg-[#e6f0ea] px-2.5 py-0.5 font-semibold text-[#1b4332]">
                        {s.coltura}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#6f7d75]">
                        <Calendar className="h-3.5 w-3.5" />
                        {s.stagione}
                        {s.mesi && s.mesi.length > 0 ? ` (${s.mesi.join(", ")})` : ""}
                      </span>
                    </div>

                    <h3 className="font-editorial mt-3 text-xl font-semibold text-[#1a241f]">
                      {s.titolo}
                    </h3>

                    <blockquote className="mt-3 border-l-2 border-[#b85d3b] pl-3.5 text-sm leading-relaxed text-[#38463e] italic">
                      &ldquo;{s.racconto_originale}&rdquo;
                    </blockquote>

                    {s.tecnica_sintesi && (
                      <div className="mt-4 rounded-xl bg-[#faf8f4] p-3.5 text-xs leading-relaxed text-[#1a241f]">
                        <span className="font-bold text-[#1b4332] uppercase">
                          Pratica operativa:{" "}
                        </span>
                        {s.tecnica_sintesi}
                      </div>
                    )}

                    {s.nota_agronomica && (
                      <p className="mt-2.5 text-xs leading-relaxed text-[#4a5951]">
                        <strong className="text-[#1a241f]">Raccordo moderno:</strong>{" "}
                        {s.nota_agronomica}
                      </p>
                    )}
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#eee8dc] pt-3.5 text-xs text-[#6f7d75]">
                    <span className="inline-flex items-center gap-1 font-medium text-[#4a5951]">
                      <MapPin className="h-3.5 w-3.5 text-[#1b4332]" />
                      {s.testimone} · {s.localita}
                    </span>
                    {s.media_url && (
                      <a
                        href={s.media_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[#1b4332] hover:underline"
                      >
                        Audio/Video <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: TRAMANDA UN SAPERE (DETTATURA VOCALE + STRUTTURAZIONE AI) */}
      {tab === "tramanda" && (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <form
              onSubmit={submitSapere}
              className="rounded-2xl border border-[#e3ddd0] bg-white p-6 sm:p-8"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold tracking-widest text-[#b85d3b] uppercase">
                    Intervista in campo · Zero barriere digitali
                  </p>
                  <h2 className="font-editorial mt-1 text-2xl font-semibold text-[#1a241f]">
                    Raccogli e tramanda una conoscenza agricola
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={toggleVoiceDictation}
                  className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold transition-colors ${
                    listening
                      ? "bg-[#b85d3b] text-white"
                      : "border border-[#1b4332] bg-[#e6f0ea] text-[#1b4332] hover:bg-[#1b4332] hover:text-white"
                  }`}
                >
                  {listening ? (
                    <>
                      <MicOff className="h-4 w-4" /> Ferma dettatura
                    </>
                  ) : (
                    <>
                      <Mic className="h-4 w-4" /> Detta a voce (Italiano)
                    </>
                  )}
                </button>
              </div>

              <div className="mt-6 space-y-4">
                <div>
                  <label className="text-xs font-semibold text-[#4a5951]">
                    Racconto / Testimonianza diretta dell&apos;agricoltore *
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={form.racconto_originale}
                    onChange={(e) =>
                      setForm({ ...form, racconto_originale: e.target.value })
                    }
                    placeholder="Premi 'Detta a voce' mentre parli con l'agricoltore oppure trascrivi qui il consiglio pratico tramandato..."
                    className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] p-3.5 text-sm outline-none focus:border-[#1b4332]"
                  />
                  <div className="mt-2 flex justify-end">
                    <button
                      type="button"
                      onClick={structureWithAi}
                      disabled={aiStructuring || form.racconto_originale.trim().length < 20}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-1.5 text-xs font-semibold text-[#1b4332] hover:bg-[#e6f0ea] disabled:opacity-40"
                    >
                      {aiStructuring ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="h-3.5 w-3.5" />
                      )}
                      Aiutami a strutturare titolo e sintesi con AI
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-semibold text-[#4a5951]">Titolo scheda *</label>
                    <input
                      required
                      value={form.titolo}
                      onChange={(e) => setForm({ ...form, titolo: e.target.value })}
                      placeholder="Es. Innesto a spacco sull'ulivo in primavera"
                      className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#4a5951]">
                      Nome Testimone / Azienda *
                    </label>
                    <input
                      required
                      value={form.testimone}
                      onChange={(e) => setForm({ ...form, testimone: e.target.value })}
                      placeholder="Es. Sig. Antonio — 50 anni di esperienza"
                      className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <select
                    value={form.coltura}
                    onChange={(e) => setForm({ ...form, coltura: e.target.value })}
                    className="rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2.5 text-sm"
                  >
                    {COLTURE_OPTIONS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <select
                    value={form.tema}
                    onChange={(e) => setForm({ ...form, tema: e.target.value })}
                    className="rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2.5 text-sm"
                  >
                    {TEMI_OPTIONS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                  <select
                    value={form.stagione}
                    onChange={(e) => setForm({ ...form, stagione: e.target.value })}
                    className="rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2.5 text-sm"
                  >
                    {STAGIONI.filter((s) => s !== "Tutte").map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    value={form.mesi}
                    onChange={(e) => setForm({ ...form, mesi: e.target.value })}
                    placeholder="Mesi consigliati (es. Aprile, Maggio)"
                    className="rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3.5 py-2.5 text-sm"
                  />
                  <input
                    value={form.localita}
                    onChange={(e) => setForm({ ...form, localita: e.target.value })}
                    placeholder="Località (es. Taviano, Racale, Melissano)"
                    className="rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3.5 py-2.5 text-sm"
                  />
                </div>

                <textarea
                  rows={2}
                  value={form.tecnica_sintesi}
                  onChange={(e) => setForm({ ...form, tecnica_sintesi: e.target.value })}
                  placeholder="Sintesi operativa per giovani agricoltori (compilabile anche automaticamente con AI)"
                  className="w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3.5 py-2.5 text-sm"
                />

                <input
                  type="url"
                  value={form.media_url}
                  onChange={(e) => setForm({ ...form, media_url: e.target.value })}
                  placeholder="Link opzionale a video/audio intervista (YouTube, Google Drive…)"
                  className="w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3.5 py-2.5 text-sm"
                />

                {formMsg && (
                  <div
                    className={`flex items-start gap-2 rounded-lg p-3 text-xs font-medium ${
                      formMsg.ok ? "bg-[#e6f0ea] text-[#1b4332]" : "bg-[#f8ebe5] text-[#9a4626]"
                    }`}
                  >
                    {formMsg.ok && <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />}
                    <span>{formMsg.text}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full rounded-lg bg-[#1b4332] py-3 text-sm font-semibold text-white hover:bg-[#2d6a4f] disabled:opacity-50"
                >
                  {saving ? "Salvataggio in corso…" : "Invia Testimonianza all'Archivio"}
                </button>
              </div>
            </form>
          </div>

          <div className="lg:col-span-4">
            <div className="rounded-2xl border border-[#e3ddd0] bg-[#f2ede2] p-6">
              <h3 className="font-editorial text-lg font-semibold text-[#1a241f]">
                Come funziona il passaggio generazionale
              </h3>
              <ol className="mt-4 space-y-3 text-xs leading-relaxed text-[#4a5951]">
                <li>
                  <strong className="text-[#1a241f]">1. Raccolta in campo:</strong> uno
                  studente, un figlio o un operatore intervista l&apos;agricoltore anziano con
                  il microfono dello smartphone.
                </li>
                <li>
                  <strong className="text-[#1a241f]">2. Strutturazione guidata:</strong>{" "}
                  l&apos;AI aiuta a ordinare il racconto in una scheda chiara preservando il
                  valore della voce originale.
                </li>
                <li>
                  <strong className="text-[#1a241f]">3. Verifica e memoria viva:</strong> una
                  volta approvata su Supabase (<code>pubblicato = true</code>), la scheda
                  entra nell&apos;archivio e istruisce automaticamente il Tutor Agronomico!
                </li>
              </ol>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
