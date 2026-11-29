"use client";

import { useMemo, useState } from "react";
import {
  Tractor,
  Calendar,
  ShieldAlert,
  Calculator,
  CheckCircle2,
  Plus,
  MapPin,
  Loader2,
} from "lucide-react";

export interface MezzoAgricolo {
  id: number;
  nome: string;
  categoria: string;
  descrizione: string;
  tariffa_giorno: number;
  tariffa_con_operatore?: number | null;
  costo_acquisto_stimato: number;
  richiede_patentino: boolean;
  proprietario: string;
  localita: string;
  disponibile: boolean;
}

interface MezziClientProps {
  connected: boolean;
  mezzi: MezzoAgricolo[];
  defaultDate: string;
  dateOccupate: Array<{
    attrezzatura: string;
    data_prenotazione: string;
    stato: string;
  }>;
}

export function MezziClient({
  connected,
  mezzi,
  defaultDate,
  dateOccupate,
}: MezziClientProps) {
  const [tab, setTab] = useState<"catalogo" | "calcolatore" | "proponi">("catalogo");
  const [categoria, setCategoria] = useState("TUTTE");
  const [selectedMezzo, setSelectedMezzo] = useState<MezzoAgricolo | null>(
    mezzi[0] ?? null
  );

  // Form prenotazione
  const [booking, setBooking] = useState({
    data_prenotazione: defaultDate,
    utente: "",
    email_utente: "",
    con_operatore: false,
  });
  const [bookingBusy, setBookingBusy] = useState(false);
  const [bookingMsg, setBookingMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Calcolatore Acquisto vs Sharing
  const [calcMezzoId, setCalcMezzoId] = useState<number>(mezzi[0]?.id ?? 0);
  const [giorniAnno, setGiorniAnno] = useState<number>(15);

  // Form proponi mezzo
  const [proposta, setProposta] = useState({
    nome: "",
    categoria: "Lavorazione Suolo",
    tariffa_giorno: "",
    proprietario: "",
    localita: "Taviano (LE)",
    descrizione: "",
    richiede_patentino: true,
  });
  const [propostaBusy, setPropostaBusy] = useState(false);
  const [propostaMsg, setPropostaMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const categorie = useMemo(() => {
    const s = new Set<string>();
    mezzi.forEach((m) => s.add(m.categoria));
    return ["TUTTE", ...Array.from(s).sort()];
  }, [mezzi]);

  const filteredMezzi = useMemo(() => {
    if (categoria === "TUTTE") return mezzi;
    return mezzi.filter((m) => m.categoria === categoria);
  }, [mezzi, categoria]);

  const calcMezzo = useMemo(
    () => mezzi.find((m) => m.id === calcMezzoId) ?? mezzi[0],
    [mezzi, calcMezzoId]
  );

  const calcStats = useMemo(() => {
    const costoAcquisto = Number(calcMezzo?.costo_acquisto_stimato || 30000);
    const tariffa = Number(calcMezzo?.tariffa_giorno || 80);
    // Ammortamento annuo su 10 anni + manutenzione/assicurazione annua stimata (~5% del valore)
    const costoAnnuoProprieta = Math.round(costoAcquisto / 10 + costoAcquisto * 0.05);
    const costoAnnuoSharing = Math.round(tariffa * giorniAnno);
    const risparmio = Math.max(0, costoAnnuoProprieta - costoAnnuoSharing);
    const risparmioPerc =
      costoAnnuoProprieta > 0 ? Math.round((risparmio / costoAnnuoProprieta) * 100) : 0;
    return { costoAcquisto, costoAnnuoProprieta, costoAnnuoSharing, risparmio, risparmioPerc };
  }, [calcMezzo, giorniAnno]);

  async function submitBooking(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedMezzo) return;
    setBookingBusy(true);
    setBookingMsg(null);
    try {
      const res = await fetch("/api/mezzi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attrezzatura: selectedMezzo.nome,
          ...booking,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBookingMsg({ ok: false, text: data.error || "Errore prenotazione." });
      } else {
        setBookingMsg({ ok: true, text: data.message });
        setBooking({ ...booking, utente: "", email_utente: "" });
      }
    } finally {
      setBookingBusy(false);
    }
  }

  async function submitProposta(e: React.FormEvent) {
    e.preventDefault();
    setPropostaBusy(true);
    setPropostaMsg(null);
    try {
      const res = await fetch("/api/mezzi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "proponi_mezzo", ...proposta }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPropostaMsg({ ok: false, text: data.error || "Errore invio proposta." });
      } else {
        setPropostaMsg({ ok: true, text: data.message });
        setProposta({
          nome: "",
          categoria: "Lavorazione Suolo",
          tariffa_giorno: "",
          proprietario: "",
          localita: "Taviano (LE)",
          descrizione: "",
          richiede_patentino: true,
        });
      }
    } finally {
      setPropostaBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
      <div className="border-b border-[#e3ddd0] pb-8">
        <p className="text-xs font-bold tracking-[0.18em] text-[#1b4332] uppercase">
          Agri-Sharing · Meccanizzazione Sostenibile per Micro-Aziende
        </p>
        <h1 className="font-editorial mt-2 text-3xl font-semibold text-[#1a241f] sm:text-4xl">
          Parco Macchine &amp; Noleggio Condiviso
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#4a5951]">
          Permette ai piccoli produttori agricoli del Salento di accedere a trattori,
          agevolatori per la raccolta e trinciasarmenti senza immobilizzare decine di
          migliaia di euro, condividendo costi fissi e mezzi sottoutilizzati sul territorio.
        </p>
      </div>

      {!connected && (
        <div className="mt-6 rounded-xl border border-[#d8b49e] bg-[#f8ebe5] p-4 text-sm text-[#7c371d]">
          Esegui lo script <code>supabase/004_mezzi_condivisi.sql</code> su Supabase SQL
          Editor per popolare la tabella <code>mezzi_agricoli</code>.
        </div>
      )}

      {/* Tabs */}
      <div className="mt-7 flex flex-wrap gap-2 border-b border-[#e3ddd0] pb-4">
        <button
          type="button"
          onClick={() => setTab("catalogo")}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold ${
            tab === "catalogo"
              ? "bg-[#1b4332] text-white"
              : "border border-[#e3ddd0] bg-white text-[#4a5951] hover:bg-[#f2ede2]"
          }`}
        >
          <Tractor className="h-4 w-4" />
          Parco Mezzi &amp; Prenotazione ({mezzi.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("calcolatore")}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold ${
            tab === "calcolatore"
              ? "bg-[#1b4332] text-white"
              : "border border-[#e3ddd0] bg-white text-[#4a5951] hover:bg-[#f2ede2]"
          }`}
        >
          <Calculator className="h-4 w-4" />
          Calcolatore Acquisto vs Sharing
        </button>
        <button
          type="button"
          onClick={() => setTab("proponi")}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold ${
            tab === "proponi"
              ? "bg-[#b85d3b] text-white"
              : "border border-[#e3ddd0] bg-white text-[#4a5951] hover:bg-[#f2ede2]"
          }`}
        >
          <Plus className="h-4 w-4" />
          Condividi un tuo Mezzo
        </button>
      </div>

      {/* TAB 1: CATALOGO & PRENOTAZIONE */}
      {tab === "catalogo" && (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <div className="flex flex-wrap gap-2">
              {categorie.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCategoria(c)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    categoria === c
                      ? "bg-[#1b4332] text-white"
                      : "border border-[#e3ddd0] bg-white text-[#4a5951] hover:bg-[#f2ede2]"
                  }`}
                >
                  {c === "TUTTE" ? "Tutti i mezzi" : c}
                </button>
              ))}
            </div>

            {filteredMezzi.length === 0 ? (
              <p className="rounded-2xl border border-[#e3ddd0] bg-white p-8 text-center text-sm text-[#6f7d75]">
                Nessun mezzo disponibile in questa categoria.
              </p>
            ) : (
              <div className="space-y-3.5">
                {filteredMezzi.map((m) => {
                  const isSel = selectedMezzo?.id === m.id;
                  return (
                    <div
                      key={m.id}
                      onClick={() => setSelectedMezzo(m)}
                      className={`cursor-pointer rounded-2xl border p-5 transition-all ${
                        isSel
                          ? "border-[#1b4332] bg-[#e6f0ea]/60 ring-1 ring-[#1b4332]"
                          : "border-[#e3ddd0] bg-white hover:border-[#1b4332]/40"
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <span className="text-[11px] font-bold text-[#1b4332] uppercase">
                            {m.categoria}
                          </span>
                          <h3 className="font-editorial mt-0.5 text-lg font-semibold text-[#1a241f]">
                            {m.nome}
                          </h3>
                        </div>
                        <div className="text-right">
                          <p className="font-code text-lg font-bold text-[#1b4332]">
                            € {Number(m.tariffa_giorno).toFixed(0)}/gg
                          </p>
                          {m.tariffa_con_operatore && (
                            <p className="font-code text-[11px] text-[#6f7d75]">
                              o € {Number(m.tariffa_con_operatore).toFixed(0)}/gg con operatore
                            </p>
                          )}
                        </div>
                      </div>

                      <p className="mt-2 text-xs leading-relaxed text-[#4a5951]">
                        {m.descrizione}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] text-[#6f7d75]">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-[#1b4332]" />
                          {m.localita}
                        </span>
                        {m.richiede_patentino && (
                          <span className="inline-flex items-center gap-1 rounded bg-[#fdf4e3] px-2 py-0.5 font-semibold text-[#9a6700]">
                            <ShieldAlert className="h-3 w-3" />
                            Patentino obbligatorio (o con operatore)
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Form Prenotazione */}
          <div className="lg:col-span-5">
            <form
              onSubmit={submitBooking}
              className="sticky top-24 rounded-2xl border border-[#e3ddd0] bg-white p-6"
            >
              <p className="text-xs font-bold tracking-widest text-[#b85d3b] uppercase">
                Prenotazione Giornata
              </p>
              <h2 className="font-editorial mt-1 text-xl font-semibold text-[#1a241f]">
                {selectedMezzo ? selectedMezzo.nome : "Seleziona un mezzo"}
              </h2>

              <div className="mt-4 space-y-3">
                <div>
                  <label className="text-xs font-semibold text-[#4a5951]">
                    Data richiesta *
                  </label>
                  <div className="relative mt-1">
                    <Calendar className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6f7d75]" />
                    <input
                      required
                      type="date"
                      min={new Date().toISOString().slice(0, 10)}
                      value={booking.data_prenotazione}
                      onChange={(e) =>
                        setBooking({ ...booking, data_prenotazione: e.target.value })
                      }
                      className="w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] py-2.5 pr-3 pl-9 text-sm"
                    />
                  </div>
                </div>

                <input
                  required
                  value={booking.utente}
                  onChange={(e) => setBooking({ ...booking, utente: e.target.value })}
                  placeholder="Nome azienda o agricoltore *"
                  className="w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3.5 py-2.5 text-sm"
                />
                <input
                  required
                  type="email"
                  value={booking.email_utente}
                  onChange={(e) =>
                    setBooking({ ...booking, email_utente: e.target.value })
                  }
                  placeholder="Email per conferma *"
                  className="w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3.5 py-2.5 text-sm"
                />

                {selectedMezzo?.tariffa_con_operatore && (
                  <label className="flex items-start gap-2.5 rounded-lg border border-[#e3ddd0] bg-[#faf8f4] p-3 text-xs text-[#4a5951]">
                    <input
                      type="checkbox"
                      checked={booking.con_operatore}
                      onChange={(e) =>
                        setBooking({ ...booking, con_operatore: e.target.checked })
                      }
                      className="mt-0.5 accent-[#1b4332]"
                    />
                    <span>
                      <strong>Richiedi con operatore abilitato</strong> (€{" "}
                      {Number(selectedMezzo.tariffa_con_operatore).toFixed(0)}/gg) — utile se
                      non possiedi il patentino trattore (Accordo Stato-Regioni 2012).
                    </span>
                  </label>
                )}

                {bookingMsg && (
                  <div
                    className={`flex items-start gap-2 rounded-lg p-3 text-xs font-medium ${
                      bookingMsg.ok
                        ? "bg-[#e6f0ea] text-[#1b4332]"
                        : "bg-[#f8ebe5] text-[#9a4626]"
                    }`}
                  >
                    {bookingMsg.ok && <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />}
                    <span>{bookingMsg.text}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={bookingBusy || !selectedMezzo}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#1b4332] py-3 text-sm font-semibold text-white hover:bg-[#2d6a4f] disabled:opacity-50"
                >
                  {bookingBusy && <Loader2 className="h-4 w-4 animate-spin" />}
                  {bookingBusy ? "Verifica disponibilità…" : "Invia Richiesta Prenotazione"}
                </button>
              </div>

              {dateOccupate.length > 0 && (
                <div className="mt-5 border-t border-[#eee8dc] pt-4">
                  <p className="text-[11px] font-bold text-[#6f7d75] uppercase">
                    Prossime date già prenotate
                  </p>
                  <ul className="mt-2 space-y-1 text-xs text-[#4a5951]">
                    {dateOccupate.slice(0, 5).map((d, i) => (
                      <li key={i} className="flex justify-between">
                        <span className="truncate pr-2">{d.attrezzatura}</span>
                        <span className="font-code shrink-0 text-[#6f7d75]">
                          {d.data_prenotazione}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </form>
          </div>
        </div>
      )}

      {/* TAB 2: CALCOLATORE ACQUISTO VS SHARING */}
      {tab === "calcolatore" && (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="rounded-2xl border border-[#e3ddd0] bg-white p-6 lg:col-span-6">
            <h2 className="font-editorial text-xl font-semibold text-[#1a241f]">
              Simula il risparmio per una micro-azienda agricola
            </h2>
            <p className="mt-1 text-xs text-[#4a5951]">
              Confronta il costo annuo reale di acquisto (ammortamento 10 anni +
              assicurazione/manutenzione 5%) con il noleggio condiviso sul territorio.
            </p>

            <div className="mt-5 space-y-4">
              <div>
                <label className="text-xs font-semibold text-[#4a5951]">
                  Seleziona macchina agricola
                </label>
                <select
                  value={calcMezzo?.id ?? 0}
                  onChange={(e) => setCalcMezzoId(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2.5 text-sm"
                >
                  {mezzi.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.nome} (€ {Number(m.tariffa_giorno).toFixed(0)}/gg)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold text-[#4a5951]">
                  <span>Giorni di utilizzo effettivo all&apos;anno</span>
                  <span className="font-code text-[#1b4332]">{giorniAnno} giorni/anno</span>
                </div>
                <input
                  type="range"
                  min={3}
                  max={60}
                  value={giorniAnno}
                  onChange={(e) => setGiorniAnno(Number(e.target.value))}
                  className="mt-2 w-full accent-[#1b4332]"
                />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#1b4332]/30 bg-[#e6f0ea] p-6 lg:col-span-6">
            <p className="text-xs font-bold tracking-widest text-[#1b4332] uppercase">
              Risultato Simulazione Annua
            </p>
            <div className="mt-4 grid grid-cols-2 gap-4">
              <div className="rounded-xl bg-white p-4">
                <p className="text-xs text-[#6f7d75]">Costo annuo proprietà</p>
                <p className="font-code mt-1 text-2xl font-bold text-[#9a4626]">
                  € {calcStats.costoAnnuoProprieta.toLocaleString("it-IT")}
                </p>
                <p className="mt-1 text-[11px] text-[#6f7d75]">
                  su acquisto € {calcStats.costoAcquisto.toLocaleString("it-IT")}
                </p>
              </div>
              <div className="rounded-xl bg-white p-4">
                <p className="text-xs text-[#6f7d75]">Costo con Agri-Sharing</p>
                <p className="font-code mt-1 text-2xl font-bold text-[#1b4332]">
                  € {calcStats.costoAnnuoSharing.toLocaleString("it-IT")}
                </p>
                <p className="mt-1 text-[11px] text-[#6f7d75]">
                  per {giorniAnno} giornate operative
                </p>
              </div>
            </div>

            <div className="mt-5 rounded-xl bg-[#1b4332] p-5 text-white">
              <p className="text-xs uppercase opacity-80">Risparmio stimato all&apos;anno</p>
              <p className="font-code mt-1 text-3xl font-bold">
                € {calcStats.risparmio.toLocaleString("it-IT")}{" "}
                <span className="text-base font-normal opacity-85">
                  (-{calcStats.risparmioPerc}%)
                </span>
              </p>
              <p className="mt-2 text-xs leading-relaxed opacity-90">
                Zero immobilizzazione di capitale e accesso a macchine moderne e a basse
                emissioni, ideale per aziende sotto i 5 ettari del Basso Salento.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: CONDIVIDI UN TUO MEZZO */}
      {tab === "proponi" && (
        <div className="mt-8 max-w-xl">
          <form
            onSubmit={submitProposta}
            className="rounded-2xl border border-[#e3ddd0] bg-white p-6"
          >
            <h2 className="font-editorial text-xl font-semibold text-[#1a241f]">
              Metti in rete un mezzo aziendale nei periodi di fermo
            </h2>
            <p className="mt-1 text-xs text-[#4a5951]">
              Hai un trattore, una trincia o una piattaforma ferma per mesi? Condividila con
              altri produttori locali per ammortizzarne i costi fissi.
            </p>
            <div className="mt-5 space-y-3">
              <input
                required
                value={proposta.nome}
                onChange={(e) => setProposta({ ...proposta, nome: e.target.value })}
                placeholder="Modello / Tipo di mezzo *"
                className="w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3.5 py-2.5 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={proposta.categoria}
                  onChange={(e) => setProposta({ ...proposta, categoria: e.target.value })}
                  className="rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2.5 text-sm"
                >
                  <option>Lavorazione Suolo</option>
                  <option>Raccolta</option>
                  <option>Post-Xylella &amp; Potature</option>
                  <option>Difesa Sostenibile</option>
                  <option>Trasporto Mercati</option>
                </select>
                <input
                  required
                  type="number"
                  min={10}
                  value={proposta.tariffa_giorno}
                  onChange={(e) =>
                    setProposta({ ...proposta, tariffa_giorno: e.target.value })
                  }
                  placeholder="Tariffa €/giorno *"
                  className="rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  value={proposta.proprietario}
                  onChange={(e) =>
                    setProposta({ ...proposta, proprietario: e.target.value })
                  }
                  placeholder="Azienda proprietaria *"
                  className="rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3.5 py-2.5 text-sm"
                />
                <input
                  value={proposta.localita}
                  onChange={(e) => setProposta({ ...proposta, localita: e.target.value })}
                  placeholder="Comune / Zona"
                  className="rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3.5 py-2.5 text-sm"
                />
              </div>
              <textarea
                rows={3}
                value={proposta.descrizione}
                onChange={(e) =>
                  setProposta({ ...proposta, descrizione: e.target.value })
                }
                placeholder="Caratteristiche tecniche, potenza, disponibilità stagionale…"
                className="w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3.5 py-2.5 text-sm"
              />

              {propostaMsg && (
                <div
                  className={`rounded-lg p-3 text-xs font-medium ${
                    propostaMsg.ok
                      ? "bg-[#e6f0ea] text-[#1b4332]"
                      : "bg-[#f8ebe5] text-[#9a4626]"
                  }`}
                >
                  {propostaMsg.text}
                </div>
              )}

              <button
                type="submit"
                disabled={propostaBusy}
                className="w-full rounded-lg bg-[#b85d3b] py-3 text-sm font-semibold text-white hover:bg-[#9a4626] disabled:opacity-50"
              >
                {propostaBusy ? "Invio…" : "Proponi Mezzo nella Rete"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
