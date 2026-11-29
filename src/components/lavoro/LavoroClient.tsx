"use client";

import { useState } from "react";
import type {
  DisponibilitaAnonima,
  OffertaLavoroPublic,
} from "@/app/api/lavoro/route";
import {
  ShieldCheck,
  Briefcase,
  Award,
  GraduationCap,
  CheckCircle2,
  AlertTriangle,
  MapPin,
  Calendar,
  Users,
  Send,
  Loader2,
  ExternalLink,
  HardHat,
  Building2,
} from "lucide-react";

const PATENTINI_STANDARD = [
  "Sicurezza D.Lgs. 81/08",
  "Patentino Trattori Agricoli",
  "Patentino Fitosanitario",
  "Corso Potatura / Motosega",
  "Primo Soccorso / Antincendio",
];

const MANSIONI_TAVIANO = [
  "Addetto Serra Floricola",
  "Operatore Trattore & Macchine",
  "Raccolta Orticole & Frutta",
  "Potatore Ulivo & Frutteto",
  "Logistica & Confezionamento Mercato",
  "Tecnico Agronomico / Irrigazione",
];

const CORSI_CERTIFICAZIONI = [
  {
    titolo: "Formazione Sicurezza Lavoratori Agricoli (D.Lgs. 81/08)",
    obbligo: "Obbligatoria per tutti prima dell'ingresso in campo",
    durata: "8–12 ore (Generale + Specifica rischio agricolo)",
    scopo:
      "Prevenzione infortuni, uso corretto dei DPI, lavoro sicuro in serra e gestione delle ondate di calore.",
  },
  {
    titolo: "Abilitazione Conduzione Trattori Agricoli e Forestali",
    obbligo: "Obbligatoria per guida trattori a ruote o cingoli",
    durata: "8 ore (teoria + pratica in campo) · Rinnovo ogni 5 anni",
    scopo:
      "Prevenzione del ribaltamento e manovre sicure su terreni in pendenza o tra filari stretti (Accordo Stato-Regioni).",
  },
  {
    titolo: "Patentino Fitosanitario (D.Lgs. 150/2012)",
    obbligo: "Obbligatorio per acquisto e impiego prodotti fitosanitari",
    durata: "20 ore + esame regionale · Validità 5 anni",
    scopo:
      "Difesa integrata, protezione della salute dell'operatore, rispetto dei tempi di carenza e tutela delle falde salentine.",
  },
  {
    titolo: "Potatura Sicura, Motosega & Lavori Post-Xylella",
    obbligo: "Fortemente consigliata / richiesta in olivicoltura",
    durata: "12–16 ore pratiche",
    scopo:
      "Uso sicuro di motoseghe, forbici pneumatiche ed elevatori con riduzione drastica degli infortuni da taglio.",
  },
];

const ENTI_TERRITORIO = [
  {
    nome: "ARPAL Puglia — Centri per l'Impiego (Casarano / Gallipoli)",
    ruolo: "Intermediazione pubblica gratuita & Programma GOL (corsi gratuiti)",
    url: "https://arpal.regione.puglia.it/",
  },
  {
    nome: "INPS — Rete del Lavoro Agricolo di Qualità",
    ruolo: "Albo nazionale delle imprese agricole in regola (L. 199/2016 anti-caporalato)",
    url: "https://www.inps.it/",
  },
  {
    nome: "EBAT Lecce — Ente Bilaterale Agricolo Territoriale",
    ruolo: "Sicurezza sul lavoro, sorveglianza sanitaria e formazione in provincia di Lecce",
    url: "https://www.ebatlecce.it/",
  },
  {
    nome: "For.Agri & ITS Agroalimentare Puglia",
    ruolo: "Formazione finanziata per lavoratori agricoli e tecnici specializzati",
    url: "https://www.foragri.com/",
  },
];

type TabLavoro = "offerte" | "passaporto" | "azienda" | "formazione";

export function LavoroClient({
  initialOfferte,
  initialDisponibilita,
  fonte,
}: {
  initialOfferte: OffertaLavoroPublic[];
  initialDisponibilita: DisponibilitaAnonima[];
  fonte: string;
}) {
  const [tab, setTab] = useState<TabLavoro>("offerte");
  const [offerte] = useState<OffertaLavoroPublic[]>(initialOfferte);
  const [disponibilita] = useState<DisponibilitaAnonima[]>(initialDisponibilita);
  const [filtroPatentino, setFiltroPatentino] = useState("TUTTI");

  // Modal / Panel Candidatura rapida con calcolo Match Patentini
  const [offertaSelezionata, setOffertaSelezionata] =
    useState<OffertaLavoroPublic | null>(null);
  const [candNome, setCandNome] = useState("");
  const [candEmail, setCandEmail] = useState("");
  const [candComune, setCandComune] = useState("Taviano (LE)");
  const [candPatentini, setCandPatentini] = useState<string[]>([
    "Sicurezza D.Lgs. 81/08",
  ]);
  const [candMsg, setCandMsg] = useState("");
  const [candLoading, setCandLoading] = useState(false);
  const [candEsito, setCandEsito] = useState<{ ok: boolean; testo: string } | null>(
    null
  );

  // Form Passaporto Competenze Lavoratore
  const [lavNome, setLavNome] = useState("");
  const [lavEmail, setLavEmail] = useState("");
  const [lavComune, setLavComune] = useState("Taviano (LE)");
  const [lavMansioni, setLavMansioni] = useState<string[]>([
    "Raccolta Orticole & Frutta",
  ]);
  const [lavPatentini, setLavPatentini] = useState<string[]>([]);
  const [lavScadenza, setLavScadenza] = useState("");
  const [lavDal, setLavDal] = useState("");
  const [lavFormazione, setLavFormazione] = useState(true);
  const [lavNote, setLavNote] = useState("");
  const [lavLoading, setLavLoading] = useState(false);
  const [lavEsito, setLavEsito] = useState<{ ok: boolean; testo: string } | null>(
    null
  );

  // Form Pubblica Fabbisogno Aziendale
  const [azNome, setAzNome] = useState("");
  const [azLocalita, setAzLocalita] = useState("Taviano (LE)");
  const [azMansione, setAzMansione] = useState("");
  const [azColtura, setAzColtura] = useState("Ortofrutta & Floricoltura");
  const [azPeriodo, setAzPeriodo] = useState("");
  const [azPosti, setAzPosti] = useState(1);
  const [azEmail, setAzEmail] = useState("");
  const [azPatentini, setAzPatentini] = useState<string[]>([
    "Sicurezza D.Lgs. 81/08",
  ]);
  const [azReteInps, setAzReteInps] = useState(false);
  const [azPattoEtico, setAzPattoEtico] = useState(false);
  const [azDesc, setAzDesc] = useState("");
  const [azLoading, setAzLoading] = useState(false);
  const [azEsito, setAzEsito] = useState<{ ok: boolean; testo: string } | null>(
    null
  );

  const toggleItem = (list: string[], item: string, setter: (v: string[]) => void) => {
    setter(list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
  };

  const offerteFiltrate =
    filtroPatentino === "TUTTI"
      ? offerte
      : offerte.filter((o) => o.patentini_richiesti.includes(filtroPatentino));

  async function handleCandidatura(e: React.FormEvent) {
    e.preventDefault();
    if (!offertaSelezionata) return;
    setCandLoading(true);
    setCandEsito(null);
    try {
      const res = await fetch("/api/lavoro", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "candidati",
          offerta_id: offertaSelezionata.id,
          offerta_titolo: `${offertaSelezionata.mansione} — ${offertaSelezionata.azienda}`,
          nome_candidato: candNome,
          email_candidato: candEmail,
          comune: candComune,
          patentini_dichiarati: candPatentini,
          patentini_richiesti: offertaSelezionata.patentini_richiesti,
          messaggio: candMsg,
        }),
      });
      const json = await res.json();
      if (res.ok && json.ok) {
        setCandEsito({ ok: true, testo: json.message });
        setCandNome("");
        setCandEmail("");
        setCandMsg("");
      } else {
        setCandEsito({ ok: false, testo: json.error || "Errore invio candidatura." });
      }
    } catch {
      setCandEsito({ ok: false, testo: "Errore di connessione." });
    } finally {
      setCandLoading(false);
    }
  }

  async function handleDisponibilita(e: React.FormEvent) {
    e.preventDefault();
    setLavLoading(true);
    setLavEsito(null);
    try {
      const res = await fetch("/api/lavoro", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "disponibilita",
          nome_referente: lavNome,
          email_contatto: lavEmail,
          comune_residenza: lavComune,
          mansioni: lavMansioni,
          patentini_posseduti: lavPatentini,
          scadenza_patentino: lavScadenza || null,
          disponibile_dal: lavDal || null,
          disponibile_formazione: lavFormazione,
          note: lavNote,
        }),
      });
      const json = await res.json();
      if (res.ok && json.ok) {
        setLavEsito({ ok: true, testo: json.message });
        setLavNome("");
        setLavEmail("");
        setLavNote("");
      } else {
        setLavEsito({ ok: false, testo: json.error || "Errore registrazione." });
      }
    } catch {
      setLavEsito({ ok: false, testo: "Errore di connessione." });
    } finally {
      setLavLoading(false);
    }
  }

  async function handlePubblicaOfferta(e: React.FormEvent) {
    e.preventDefault();
    setAzLoading(true);
    setAzEsito(null);
    try {
      const res = await fetch("/api/lavoro", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "pubblica_offerta",
          azienda: azNome,
          localita: azLocalita,
          mansione: azMansione,
          coltura: azColtura,
          periodo: azPeriodo,
          posti_disponibili: azPosti,
          contatto_email: azEmail,
          patentini_richiesti: azPatentini,
          rete_qualita_inps: azReteInps,
          patto_etico: azPattoEtico,
          descrizione: azDesc,
        }),
      });
      const json = await res.json();
      if (res.ok && json.ok) {
        setAzEsito({ ok: true, testo: json.message });
        setAzNome("");
        setAzMansione("");
        setAzPeriodo("");
        setAzDesc("");
        setAzPattoEtico(false);
      } else {
        setAzEsito({ ok: false, testo: json.error || "Errore invio fabbisogno." });
      }
    } catch {
      setAzEsito({ ok: false, testo: "Errore di connessione." });
    } finally {
      setAzLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
      {/* Intestazione */}
      <header className="max-w-3xl">
        <p className="text-xs font-bold tracking-widest text-[#1b4332] uppercase">
          Agri-Hub Taviano · Lavoro Etico, Sicurezza & Competenze
        </p>
        <h1 className="font-editorial mt-2 text-3xl font-semibold text-[#1a241f] sm:text-4xl">
          Lavoro Agricolo Sicuro, Patentini & Formazione
        </h1>
        <p className="mt-3 text-base leading-relaxed text-[#4a5951]">
          Bacheca trasparente di incontro tra aziende agricole del Basso Salento
          e lavoratori formati: contratti regolari <strong>CCNL Agricolo</strong>,
          verifica preventiva dei <strong>patentini antinfortunistici</strong> e
          accesso diretto ai corsi abilitanti sul territorio.
        </p>
      </header>

      {/* Banner Legalità Anti-Caporalato */}
      <section className="mt-6 rounded-2xl border border-[#b9d4c4] bg-[#eef6f1] p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
          <ShieldCheck className="mt-0.5 h-6 w-6 shrink-0 text-[#1b4332]" />
          <div className="text-sm leading-relaxed text-[#1a241f]">
            <strong>Impegno Legalità & Zero Caporalato (L. 199/2016 · D.Lgs. 81/08):</strong>{" "}
            Agri-Hub Taviano <strong>non fa intermediazione privata a pagamento</strong> e non trattiene
            alcuna commissione. Ogni fabbisogno pubblicato prevede assunzione regolare
            secondo il <strong>CCNL Operai Agricoli e Florovivaisti</strong> e si raccorda con i
            canali pubblici istituzionali (<strong>ARPAL Puglia / CPI</strong>,{" "}
            <strong>EBAT Lecce</strong> e <strong>Rete del Lavoro Agricolo di Qualità INPS</strong>).
          </div>
        </div>
      </section>

      {/* Tabs di Navigazione */}
      <div className="mt-8 flex flex-wrap gap-2" role="tablist">
        {[
          { id: "offerte" as TabLavoro, label: `Fabbisogni Aziendali (${offerte.length})`, icon: Briefcase },
          { id: "passaporto" as TabLavoro, label: "Passaporto Competenze (Lavoratori)", icon: HardHat },
          { id: "azienda" as TabLavoro, label: "Pubblica Fabbisogno (Aziende)", icon: Building2 },
          { id: "formazione" as TabLavoro, label: "Formati per Lavorare (Patentini)", icon: GraduationCap },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors ${
                tab === t.id
                  ? "border-[#1b4332] bg-[#1b4332] text-white"
                  : "border-[#e3ddd0] bg-white text-[#1a241f] hover:bg-[#f2ede2]"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: Offerte Aziendali Trasparenti */}
      {tab === "offerte" && (
        <div className="mt-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setFiltroPatentino("TUTTI")}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                  filtroPatentino === "TUTTI"
                    ? "border-[#1b4332] bg-[#e6f0ea] text-[#1b4332]"
                    : "border-[#e3ddd0] bg-white text-[#4a5951]"
                }`}
              >
                Tutti i profili ({offerte.length})
              </button>
              {PATENTINI_STANDARD.slice(0, 3).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setFiltroPatentino(p)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                    filtroPatentino === p
                      ? "border-[#1b4332] bg-[#e6f0ea] text-[#1b4332]"
                      : "border-[#e3ddd0] bg-white text-[#4a5951]"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
            <span className="text-xs text-[#6f7d75]">
              {fonte === "supabase"
                ? "Bacheca collegata a Supabase"
                : "Dati pilota dimostrativi (esegui 005_lavoro_sicuro.sql per attivare su DB)"}
            </span>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            {offerteFiltrate.map((o) => (
              <article
                key={o.id}
                className="flex flex-col justify-between rounded-2xl border border-[#e3ddd0] bg-white p-6"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-[#e6f0ea] px-2.5 py-1 text-xs font-bold text-[#1b4332]">
                      {o.coltura}
                    </span>
                    {o.rete_qualita_inps && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-[#f5ebd6] px-2.5 py-1 text-xs font-bold text-[#7a4f16]">
                        <Award className="h-3.5 w-3.5" />
                        Rete Lavoro Agricolo di Qualità
                      </span>
                    )}
                    <span className="rounded-md bg-[#f2ede2] px-2.5 py-1 text-xs font-semibold text-[#4a5951]">
                      {o.posti_disponibili}{" "}
                      {o.posti_disponibili === 1 ? "posto" : "posti"}
                    </span>
                  </div>

                  <h2 className="font-editorial mt-3 text-xl font-semibold text-[#1a241f]">
                    {o.mansione}
                  </h2>
                  <p className="mt-1 text-sm font-semibold text-[#1b4332]">
                    {o.azienda}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-4 text-xs text-[#4a5951]">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-[#1b4332]" />
                      {o.localita}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-[#1b4332]" />
                      {o.periodo}
                    </span>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-[#4a5951]">
                    {o.descrizione}
                  </p>

                  <div className="mt-4 rounded-xl bg-[#faf8f4] p-3.5">
                    <p className="text-[11px] font-bold tracking-wider text-[#6f7d75] uppercase">
                      Contratto & Sicurezza Obbligatoria
                    </p>
                    <p className="mt-1 text-xs font-semibold text-[#1a241f]">
                      {o.tipo_contratto}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {o.patentini_richiesti.map((pat) => (
                        <span
                          key={pat}
                          className="inline-flex items-center gap-1 rounded-md border border-[#cfe0d7] bg-white px-2 py-0.5 text-xs font-medium text-[#1b4332]"
                        >
                          <ShieldCheck className="h-3 w-3" />
                          {pat}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#efeae0] pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setOffertaSelezionata(o);
                      setCandEsito(null);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#1b4332] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#2d6a4f]"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Verifica Patentini & Candidati
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab("formazione")}
                    className="text-xs font-semibold text-[#4a5951] hover:text-[#1b4332] hover:underline"
                  >
                    Ti manca un patentino? Vedi i corsi →
                  </button>
                </div>
              </article>
            ))}
          </div>

          {/* Pannello Candidatura & Verifica Conformità Patentini */}
          {offertaSelezionata && (
            <section className="rounded-2xl border-2 border-[#1b4332] bg-white p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold tracking-wider text-[#1b4332] uppercase">
                    Candidatura Diretta Trasparente · Verifica Patentini
                  </p>
                  <h3 className="font-editorial mt-1 text-xl font-semibold text-[#1a241f]">
                    {offertaSelezionata.mansione} — {offertaSelezionata.azienda}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setOffertaSelezionata(null)}
                  className="rounded-lg border border-[#e3ddd0] px-3 py-1 text-xs font-semibold text-[#4a5951]"
                >
                  Chiudi
                </button>
              </div>

              <form onSubmit={handleCandidatura} className="mt-5 grid gap-4 md:grid-cols-3">
                <label className="block text-xs font-semibold text-[#1a241f]">
                  Nome e Cognome *
                  <input
                    required
                    value={candNome}
                    onChange={(e) => setCandNome(e.target.value)}
                    placeholder="Es. Marco Russo"
                    className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2 text-sm"
                  />
                </label>
                <label className="block text-xs font-semibold text-[#1a241f]">
                  Email di contatto *
                  <input
                    required
                    type="email"
                    value={candEmail}
                    onChange={(e) => setCandEmail(e.target.value)}
                    placeholder="nome@esempio.it"
                    className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2 text-sm"
                  />
                </label>
                <label className="block text-xs font-semibold text-[#1a241f]">
                  Comune di residenza
                  <input
                    value={candComune}
                    onChange={(e) => setCandComune(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2 text-sm"
                  />
                </label>

                <div className="md:col-span-3">
                  <p className="text-xs font-semibold text-[#1a241f]">
                    Spunta i patentini/corsi di sicurezza che possiedi già (verifica documentale in sede di assunzione):
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {PATENTINI_STANDARD.map((pat) => {
                      const checked = candPatentini.includes(pat);
                      const isRequired =
                        offertaSelezionata.patentini_richiesti.includes(pat);
                      return (
                        <button
                          key={pat}
                          type="button"
                          onClick={() =>
                            toggleItem(candPatentini, pat, setCandPatentini)
                          }
                          className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                            checked
                              ? "border-[#1b4332] bg-[#1b4332] text-white"
                              : isRequired
                                ? "border-[#c78f46] bg-[#fdf6ec] text-[#7a4f16]"
                                : "border-[#e3ddd0] bg-[#faf8f4] text-[#4a5951]"
                          }`}
                        >
                          {checked ? "✓ " : "+ "}
                          {pat}
                          {isRequired ? " (Richiesto)" : ""}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <label className="block text-xs font-semibold text-[#1a241f] md:col-span-3">
                  Esperienze agricole o note (opzionale)
                  <textarea
                    rows={2}
                    value={candMsg}
                    onChange={(e) => setCandMsg(e.target.value)}
                    placeholder="Es. 3 stagioni in serra floricola, disponibile subito dal mattino..."
                    className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2 text-sm"
                  />
                </label>

                {candEsito && (
                  <div
                    className={`rounded-xl border p-3.5 text-xs font-medium md:col-span-3 ${
                      candEsito.ok
                        ? "border-[#1b4332] bg-[#eef6f1] text-[#1b4332]"
                        : "border-[#d8b49e] bg-[#f8ebe5] text-[#7c371d]"
                    }`}
                  >
                    {candEsito.testo}
                  </div>
                )}

                <div className="md:col-span-3">
                  <button
                    type="submit"
                    disabled={candLoading}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#1b4332] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#2d6a4f] disabled:opacity-60"
                  >
                    {candLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                    Invia candidatura trasparente
                  </button>
                </div>
              </form>
            </section>
          )}
        </div>
      )}

      {/* TAB 2: Passaporto Competenze & Disponibilità Lavoratori */}
      {tab === "passaporto" && (
        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          <section className="rounded-2xl border border-[#e3ddd0] bg-white p-6 lg:col-span-7">
            <h2 className="font-editorial text-2xl font-semibold text-[#1a241f]">
              Registra il tuo Passaporto Competenze Agricole
            </h2>
            <p className="mt-1.5 text-sm text-[#4a5951]">
              Indica le tue mansioni, i patentini di sicurezza posseduti e se vuoi
              accedere ai corsi gratuiti del territorio. <strong>Non caricare</strong>{" "}
              documenti d&apos;identità né certificati medici: i contatti restano
              riservati.
            </p>

            <form onSubmit={handleDisponibilita} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-xs font-semibold text-[#1a241f]">
                  Nome e Cognome *
                  <input
                    required
                    value={lavNome}
                    onChange={(e) => setLavNome(e.target.value)}
                    placeholder="Es. Antonio Greco"
                    className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2 text-sm"
                  />
                </label>
                <label className="block text-xs font-semibold text-[#1a241f]">
                  Email di contatto *
                  <input
                    required
                    type="email"
                    value={lavEmail}
                    onChange={(e) => setLavEmail(e.target.value)}
                    placeholder="nome@esempio.it"
                    className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2 text-sm"
                  />
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <label className="block text-xs font-semibold text-[#1a241f]">
                  Comune
                  <input
                    value={lavComune}
                    onChange={(e) => setLavComune(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2 text-sm"
                  />
                </label>
                <label className="block text-xs font-semibold text-[#1a241f]">
                  Disponibile dal
                  <input
                    type="date"
                    value={lavDal}
                    onChange={(e) => setLavDal(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2 text-sm"
                  />
                </label>
                <label className="block text-xs font-semibold text-[#1a241f]">
                  Scadenza patentino (se posseduto)
                  <input
                    type="date"
                    value={lavScadenza}
                    onChange={(e) => setLavScadenza(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2 text-sm"
                  />
                </label>
              </div>

              <div>
                <p className="text-xs font-semibold text-[#1a241f]">
                  Mansioni agricole di interesse *
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {MANSIONI_TAVIANO.map((m) => {
                    const active = lavMansioni.includes(m);
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => toggleItem(lavMansioni, m, setLavMansioni)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                          active
                            ? "border-[#1b4332] bg-[#1b4332] text-white"
                            : "border-[#e3ddd0] bg-[#faf8f4] text-[#4a5951]"
                        }`}
                      >
                        {m}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-[#1a241f]">
                  Patentini & Corsi già conseguiti
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {PATENTINI_STANDARD.map((p) => {
                    const active = lavPatentini.includes(p);
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() =>
                          toggleItem(lavPatentini, p, setLavPatentini)
                        }
                        className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                          active
                            ? "border-[#1b4332] bg-[#e6f0ea] text-[#1b4332]"
                            : "border-[#e3ddd0] bg-[#faf8f4] text-[#4a5951]"
                        }`}
                      >
                        {active ? "✓ " : "+ "}
                        {p}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="flex items-start gap-2.5 rounded-xl bg-[#faf8f4] p-3 text-xs text-[#1a241f]">
                <input
                  type="checkbox"
                  checked={lavFormazione}
                  onChange={(e) => setLavFormazione(e.target.checked)}
                  className="mt-0.5 accent-[#1b4332]"
                />
                <span>
                  Sono disponibile a partecipare a <strong>corsi gratuiti o finanziati</strong>{" "}
                  (ARPAL Puglia / EBAT Lecce) per conseguire o rinnovare i patentini
                  di sicurezza richiesti dalle aziende.
                </span>
              </label>

              <label className="block text-xs font-semibold text-[#1a241f]">
                Note aggiuntive (opzionale)
                <textarea
                  rows={2}
                  value={lavNote}
                  onChange={(e) => setLavNote(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2 text-sm"
                />
              </label>

              {lavEsito && (
                <div
                  className={`rounded-xl border p-3.5 text-xs font-medium ${
                    lavEsito.ok
                      ? "border-[#1b4332] bg-[#eef6f1] text-[#1b4332]"
                      : "border-[#d8b49e] bg-[#f8ebe5] text-[#7c371d]"
                  }`}
                >
                  {lavEsito.testo}
                </div>
              )}

              <button
                type="submit"
                disabled={lavLoading}
                className="inline-flex items-center gap-2 rounded-xl bg-[#1b4332] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#2d6a4f] disabled:opacity-60"
              >
                {lavLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                Salva disponibilità nel registro
              </button>
            </form>
          </section>

          <aside className="rounded-2xl border border-[#e3ddd0] bg-[#faf8f4] p-6 lg:col-span-5">
            <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-[#1b4332] uppercase">
              <Users className="h-4 w-4" />
              <span>Profili Disponibili in Area (Forma Anonima)</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#4a5951]">
              Per tutela privacy, qui compaiono solo comune, mansioni e patentini
              (mai nome o email).
            </p>

            {disponibilita.length === 0 ? (
              <div className="mt-4 rounded-xl border border-[#e3ddd0] bg-white p-4 text-xs text-[#4a5951]">
                Nessun profilo ancora registrato sul database. Compila il modulo a
                sinistra per inserire il primo Passaporto Competenze del territorio!
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {disponibilita.map((d) => (
                  <div
                    key={d.id}
                    className="rounded-xl border border-[#e3ddd0] bg-white p-4 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <strong className="text-[#1a241f]">
                        Operatore · {d.comune_residenza}
                      </strong>
                      {d.disponibile_formazione && (
                        <span className="rounded bg-[#e6f0ea] px-2 py-0.5 text-[10px] font-bold text-[#1b4332]">
                          Aperto a formazione
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-[#4a5951]">
                      Mansioni: <strong>{d.mansioni.join(", ")}</strong>
                    </p>
                    <p className="mt-1 text-[#1b4332]">
                      Patentini:{" "}
                      {d.patentini_posseduti.length > 0
                        ? d.patentini_posseduti.join(" · ")
                        : "Da conseguire con sportello corsi"}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </aside>
        </div>
      )}

      {/* TAB 3: Pubblica Fabbisogno Aziendale */}
      {tab === "azienda" && (
        <section className="mt-8 max-w-3xl rounded-2xl border border-[#e3ddd0] bg-white p-6 sm:p-8">
          <h2 className="font-editorial text-2xl font-semibold text-[#1a241f]">
            Pubblica un Fabbisogno di Manodopera Sicura
          </h2>
          <p className="mt-1.5 text-sm text-[#4a5951]">
            Riservato alle aziende agricole regolari del territorio. Ogni annuncio
            è verificato prima della pubblicazione.
          </p>

          <form onSubmit={handlePubblicaOfferta} className="mt-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-xs font-semibold text-[#1a241f]">
                Nome Azienda Agricola *
                <input
                  required
                  value={azNome}
                  onChange={(e) => setAzNome(e.target.value)}
                  placeholder="Es. Azienda Agricola Terra del Sole"
                  className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2 text-sm"
                />
              </label>
              <label className="block text-xs font-semibold text-[#1a241f]">
                Email aziendale (non mostrata pubblicamente) *
                <input
                  required
                  type="email"
                  value={azEmail}
                  onChange={(e) => setAzEmail(e.target.value)}
                  placeholder="azienda@esempio.it"
                  className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2 text-sm"
                />
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <label className="block text-xs font-semibold text-[#1a241f]">
                Mansione richiesta *
                <input
                  required
                  value={azMansione}
                  onChange={(e) => setAzMansione(e.target.value)}
                  placeholder="Es. Operatore trattore / Potatore"
                  className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2 text-sm"
                />
              </label>
              <label className="block text-xs font-semibold text-[#1a241f]">
                Coltura
                <input
                  value={azColtura}
                  onChange={(e) => setAzColtura(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2 text-sm"
                />
              </label>
              <label className="block text-xs font-semibold text-[#1a241f]">
                Periodo stagionale *
                <input
                  required
                  value={azPeriodo}
                  onChange={(e) => setAzPeriodo(e.target.value)}
                  placeholder="Es. Giugno — Agosto"
                  className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2 text-sm"
                />
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-xs font-semibold text-[#1a241f]">
                Località
                <input
                  value={azLocalita}
                  onChange={(e) => setAzLocalita(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2 text-sm"
                />
              </label>
              <label className="block text-xs font-semibold text-[#1a241f]">
                Posti disponibili
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={azPosti}
                  onChange={(e) => setAzPosti(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2 text-sm"
                />
              </label>
            </div>

            <div>
              <p className="text-xs font-semibold text-[#1a241f]">
                Patentini e certificazioni richiesti per la mansione
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {PATENTINI_STANDARD.map((p) => {
                  const active = azPatentini.includes(p);
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => toggleItem(azPatentini, p, setAzPatentini)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                        active
                          ? "border-[#1b4332] bg-[#1b4332] text-white"
                          : "border-[#e3ddd0] bg-[#faf8f4] text-[#4a5951]"
                      }`}
                    >
                      {active ? "✓ " : "+ "}
                      {p}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="block text-xs font-semibold text-[#1a241f]">
              Descrizione attività, orari e DPI forniti
              <textarea
                rows={3}
                value={azDesc}
                onChange={(e) => setAzDesc(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2 text-sm"
              />
            </label>

            <label className="flex items-start gap-2.5 text-xs text-[#1a241f]">
              <input
                type="checkbox"
                checked={azReteInps}
                onChange={(e) => setAzReteInps(e.target.checked)}
                className="mt-0.5 accent-[#1b4332]"
              />
              <span>
                L&apos;azienda è iscritta (o in corso di iscrizione) alla{" "}
                <strong>Rete del Lavoro Agricolo di Qualità (INPS)</strong>.
              </span>
            </label>

            <label className="flex items-start gap-2.5 rounded-xl border border-[#b9d4c4] bg-[#eef6f1] p-3.5 text-xs text-[#1a241f]">
              <input
                type="checkbox"
                required
                checked={azPattoEtico}
                onChange={(e) => setAzPattoEtico(e.target.checked)}
                className="mt-0.5 accent-[#1b4332]"
              />
              <span>
                <strong>Patto Etico Obbligatorio *:</strong> dichiaro che
                l&apos;assunzione avverrà nel pieno rispetto del{" "}
                <strong>CCNL Operai Agricoli e Florovivaisti</strong>, delle norme
                antinfortunistiche <strong>D.Lgs. 81/08</strong> e della{" "}
                <strong>L. 199/2016</strong> contro il lavoro irregolare.
              </span>
            </label>

            {azEsito && (
              <div
                className={`rounded-xl border p-3.5 text-xs font-medium ${
                  azEsito.ok
                    ? "border-[#1b4332] bg-[#eef6f1] text-[#1b4332]"
                    : "border-[#d8b49e] bg-[#f8ebe5] text-[#7c371d]"
                }`}
              >
                {azEsito.testo}
              </div>
            )}

            <button
              type="submit"
              disabled={azLoading}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1b4332] px-6 py-3 text-sm font-semibold text-white hover:bg-[#2d6a4f] disabled:opacity-60"
            >
              {azLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              Invia fabbisogno per verifica
            </button>
          </form>
        </section>
      )}

      {/* TAB 4: Formati per Lavorare (Patentini & Enti Territoriali) */}
      {tab === "formazione" && (
        <div className="mt-8 space-y-8">
          <section>
            <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-[#1b4332] uppercase">
              <AlertTriangle className="h-4 w-4" />
              <span>Prevenzione Infortuni & Abilitazioni</span>
            </div>
            <h2 className="font-editorial mt-1 text-2xl font-semibold text-[#1a241f]">
              Quali Patentini Servono per Lavorare in Sicurezza
            </h2>

            <div className="mt-5 grid gap-4 md:grid-cols-2">
              {CORSI_CERTIFICAZIONI.map((c) => (
                <div
                  key={c.titolo}
                  className="rounded-2xl border border-[#e3ddd0] bg-white p-5"
                >
                  <h3 className="text-base font-bold text-[#1a241f]">{c.titolo}</h3>
                  <p className="mt-1 text-xs font-semibold text-[#1b4332]">
                    {c.obbligo}
                  </p>
                  <p className="mt-1 text-xs text-[#6f7d75]">{c.durata}</p>
                  <p className="mt-3 text-sm leading-relaxed text-[#4a5951]">
                    {c.scopo}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-[#e3ddd0] bg-[#faf8f4] p-6">
            <h2 className="font-editorial text-xl font-semibold text-[#1a241f]">
              Dove Conseguire i Patentini nel Salento (Canali Ufficiali & Gratuiti)
            </h2>
            <p className="mt-1 text-sm text-[#4a5951]">
              Rivolgiti esclusivamente a enti pubblici, bilaterali o accreditati
              dalla Regione Puglia: molti corsi sono gratuiti tramite Programma GOL
              o fondi interprofessionali.
            </p>

            <div className="mt-5 grid gap-4 md:grid-cols-2">
              {ENTI_TERRITORIO.map((e) => (
                <a
                  key={e.nome}
                  href={e.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-start justify-between gap-3 rounded-xl border border-[#e3ddd0] bg-white p-4 hover:border-[#1b4332]"
                >
                  <div>
                    <strong className="block text-sm text-[#1a241f]">
                      {e.nome}
                    </strong>
                    <span className="mt-1 block text-xs text-[#4a5951]">
                      {e.ruolo}
                    </span>
                  </div>
                  <ExternalLink className="mt-0.5 h-4 w-4 shrink-0 text-[#1b4332]" />
                </a>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
