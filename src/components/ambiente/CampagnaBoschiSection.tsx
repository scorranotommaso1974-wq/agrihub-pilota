"use client";

import { useEffect, useState } from "react";
import type { AdesioneBoscoPubblica } from "@/app/api/boschi/route";
import {
  Trees,
  Bird,
  Sprout,
  MapPin,
  Send,
  Loader2,
  CheckCircle2,
  Satellite,
  ShieldCheck,
} from "lucide-react";

const SPECIE_AUTOCTONE = [
  "Leccio",
  "Quercia Vallonea",
  "Carrubo",
  "Roverella",
  "Corbezzolo",
  "Lentisco",
  "Mirto",
  "Mandorlo selvatico",
  "Rosmarino & Timo",
  "Prato Edibile Coltivato",
];

const RUOLI_ADESIONE = [
  "Proprietario terreno",
  "Scuola / Progetto FSE+ Cittadinanza Ambientale",
  "Associazione / Volontari",
  "Azienda agricola / Sponsor piantine",
  "Ente locale / Comune",
];

const FAUNA_BENEFICI = [
  {
    titolo: "Impollinatori & Farfalle",
    desc: "Siepi di lentisco, mirto, corbezzolo e prati edibili coltivati offrono nettare tutto l'anno ad api selvatiche e farfalle.",
  },
  {
    titolo: "Uccelli & Piccoli Mammiferi",
    desc: "Lecci, carrubi e muretti a secco ricreano rifugi sicuri per upupe, civette, ricci, lucertole e fauna autoctona.",
  },
  {
    titolo: "Microclima & Monitoraggio NDVI",
    desc: "Ogni nuovo bosco abbassa la temperatura del suolo post-Xylella, trattiene acqua e viene monitorato dallo spazio con Copernicus.",
  },
];

export function CampagnaBoschiSection() {
  const [adesioni, setAdesioni] = useState<AdesioneBoscoPubblica[]>([]);
  const [titolo, setTitolo] = useState("");
  const [ruolo, setRuolo] = useState(RUOLI_ADESIONE[0]);
  const [comune, setComune] = useState("Taviano (LE)");
  const [superficieMq, setSuperficieMq] = useState("2000");
  const [statoTerreno, setStatoTerreno] = useState(
    "Terreno incolto / post-Xylella"
  );
  const [specieScelte, setSpecieScelte] = useState<string[]>([
    "Leccio",
    "Carrubo",
    "Lentisco",
  ]);
  const [notePubbliche, setNotePubbliche] = useState("");
  const [emailContatto, setEmailContatto] = useState("");
  const [loading, setLoading] = useState(false);
  const [esito, setEsito] = useState<{ ok: boolean; text: string } | null>(
    null
  );

  useEffect(() => {
    let active = true;
    fetch("/api/boschi")
      .then((r) => r.json())
      .then((json) => {
        if (active && Array.isArray(json.adesioni)) {
          setAdesioni(json.adesioni as AdesioneBoscoPubblica[]);
        }
      })
      .catch(() => {
        // silenzioso
      });
    return () => {
      active = false;
    };
  }, []);

  function toggleSpecie(s: string) {
    setSpecieScelte((prev) =>
      prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setEsito(null);
    try {
      const res = await fetch("/api/boschi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          titolo_progetto: titolo,
          ruolo_adesione: ruolo,
          comune,
          superficie_mq: Number(superficieMq),
          stato_terreno: statoTerreno,
          specie_scelte: specieScelte,
          note_pubbliche: notePubbliche,
          email_contatto: emailContatto,
        }),
      });
      const json = await res.json();
      if (res.ok && json.ok && json.adesione) {
        setAdesioni((prev) => [json.adesione as AdesioneBoscoPubblica, ...prev]);
        setEsito({ ok: true, text: json.message });
        setTitolo("");
        setNotePubbliche("");
        setEmailContatto("");
      } else {
        setEsito({
          ok: false,
          text: json.error || "Controlla i campi e riprova.",
        });
      }
    } catch {
      setEsito({ ok: false, text: "Errore di connessione." });
    } finally {
      setLoading(false);
    }
  }

  const totaleMq = adesioni.reduce((sum, a) => sum + (a.superficie_mq || 0), 0);
  const totaleEttari = (totaleMq / 10000).toFixed(2);
  const stimaAlberi = Math.round(totaleMq / 16); // ~1 albero/arbusto ogni 16 m²

  return (
    <section
      id="campagna-boschi"
      className="mx-auto max-w-7xl px-5 pb-16 sm:px-8"
    >
      <div className="overflow-hidden rounded-3xl border border-[#cfe0d7] bg-white">
        {/* Banner Campagna FSE+ Cittadinanza Ambientale */}
        <div className="bg-gradient-to-r from-[#163628] via-[#1b4332] to-[#2d6a4f] p-7 text-white sm:p-9">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-3xl">
              <p className="inline-flex items-center gap-2 text-xs font-bold tracking-widest text-[#a7f3d0] uppercase">
                <Trees className="h-4 w-4" />
                <span>
                  Campagna FSE+ Cittadinanza Ambientale · Rigenerazione Post-Xylella
                </span>
              </p>
              <h2 className="font-editorial mt-2 text-2xl font-semibold sm:text-4xl">
                Trasforma il tuo Campo Abbandonato in un Bosco del Salento
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-white/90">
                Dopo anni di abbandono e Xylella, possiamo restituire al Basso
                Salento <strong>piccoli boschi mediterranei</strong> di lecci,
                querce vallonee, carrubi, mirto e lentisco — creando corridoi
                verdi per il <strong>ritorno della fauna selvatica</strong>,
                ombra naturale e prati edibili coltivati per gli impollinatori.
              </p>
            </div>

            <div className="grid shrink-0 grid-cols-3 gap-3 rounded-2xl bg-white/10 p-4 text-center backdrop-blur-xs">
              <div>
                <p className="font-mono text-xl font-bold text-[#e2b96f]">
                  {adesioni.length}
                </p>
                <p className="text-[10px] text-white/80">Terreni / Progetti</p>
              </div>
              <div>
                <p className="font-mono text-xl font-bold text-white">
                  {totaleEttari} ha
                </p>
                <p className="text-[10px] text-white/80">Superficie aderente</p>
              </div>
              <div>
                <p className="font-mono text-xl font-bold text-[#a7f3d0]">
                  ~{stimaAlberi}
                </p>
                <p className="text-[10px] text-white/80">Piante potenziali</p>
              </div>
            </div>
          </div>
        </div>

        <div className="p-6 sm:p-8">
          {/* 3 Benefici Ecologici */}
          <div className="grid gap-4 md:grid-cols-3">
            {FAUNA_BENEFICI.map((b, idx) => (
              <div
                key={b.titolo}
                className="rounded-2xl border border-[#e3ddd0] bg-[#faf8f4] p-4"
              >
                <div className="flex items-center gap-2 text-xs font-bold text-[#1b4332]">
                  {idx === 0 ? (
                    <Sprout className="h-4 w-4 text-[#b85d3b]" />
                  ) : idx === 1 ? (
                    <Bird className="h-4 w-4 text-[#1b4332]" />
                  ) : (
                    <Satellite className="h-4 w-4 text-[#1b4332]" />
                  )}
                  <span>{b.titolo}</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#4a5951]">
                  {b.desc}
                </p>
              </div>
            ))}
          </div>

          {/* Griglia: Form Adesione + Mappa Progetti Aderenti */}
          <div className="mt-8 grid gap-8 lg:grid-cols-12">
            {/* Modulo Candidatura Terreno / Adesione FSE+ */}
            <form
              onSubmit={handleSubmit}
              className="space-y-4 rounded-2xl border border-[#e3ddd0] bg-[#faf8f4] p-5 lg:col-span-6"
            >
              <div>
                <h3 className="font-editorial text-xl font-semibold text-[#1a241f]">
                  Candida un Campo o Aderisci alla Campagna
                </h3>
                <p className="mt-1 text-xs text-[#4a5951]">
                  Hai un terreno incolto o vuoi partecipare con la tua scuola /
                  associazione? Segnala la tua disponibilità (nessuna email o
                  dato personale viene pubblicato).
                </p>
              </div>

              <label className="block text-xs font-semibold text-[#1a241f]">
                Nome del futuro bosco / progetto *
                <input
                  required
                  value={titolo}
                  onChange={(e) => setTitolo(e.target.value)}
                  placeholder="Es. Bosco delle Querce di Contrada..."
                  className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-white px-3 py-2 text-sm"
                />
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-xs font-semibold text-[#1a241f]">
                  Partecipo come
                  <select
                    value={ruolo}
                    onChange={(e) => setRuolo(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-white px-3 py-2 text-xs"
                  >
                    {RUOLI_ADESIONE.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block text-xs font-semibold text-[#1a241f]">
                  Comune / Area del Salento
                  <input
                    value={comune}
                    onChange={(e) => setComune(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-white px-3 py-2 text-xs"
                  />
                </label>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-xs font-semibold text-[#1a241f]">
                  Superficie stimata (m²) *
                  <input
                    required
                    type="number"
                    min={50}
                    max={5000000}
                    value={superficieMq}
                    onChange={(e) => setSuperficieMq(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-white px-3 py-2 text-xs"
                  />
                </label>

                <label className="block text-xs font-semibold text-[#1a241f]">
                  Stato attuale del terreno
                  <select
                    value={statoTerreno}
                    onChange={(e) => setStatoTerreno(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-white px-3 py-2 text-xs"
                  >
                    <option value="Terreno incolto / post-Xylella">
                      Terreno incolto / post-Xylella
                    </option>
                    <option value="Ex uliveto da rinaturalizzare">
                      Ex uliveto da rinaturalizzare
                    </option>
                    <option value="Campo abbandonato con muretti a secco">
                      Campo abbandonato con muretti a secco
                    </option>
                    <option value="Area scolastica / parco didattico">
                      Area scolastica / parco didattico
                    </option>
                  </select>
                </label>
              </div>

              <div>
                <span className="block text-xs font-semibold text-[#1a241f]">
                  Specie mediterranee autoctone da piantumare
                </span>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {SPECIE_AUTOCTONE.map((sp) => {
                    const active = specieScelte.includes(sp);
                    return (
                      <button
                        key={sp}
                        type="button"
                        onClick={() => toggleSpecie(sp)}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                          active
                            ? "border-[#1b4332] bg-[#1b4332] text-white"
                            : "border-[#e3ddd0] bg-white text-[#4a5951] hover:border-[#1b4332]"
                        }`}
                      >
                        {sp}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="block text-xs font-semibold text-[#1a241f]">
                Descrizione / Obiettivo ecologico (pubblico)
                <textarea
                  rows={2}
                  value={notePubbliche}
                  onChange={(e) => setNotePubbliche(e.target.value)}
                  placeholder="Es. Vorremmo piantare querce e siepi per le api e coinvolgere le scuole..."
                  className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-white px-3 py-2 text-xs"
                />
              </label>

              <label className="block text-xs font-semibold text-[#1a241f]">
                Email referente (PRIVATA — mai pubblicata online) *
                <input
                  required
                  type="email"
                  value={emailContatto}
                  onChange={(e) => setEmailContatto(e.target.value)}
                  placeholder="referente@esempio.it"
                  className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-white px-3 py-2 text-xs"
                />
              </label>

              {esito && (
                <div
                  role="status"
                  className={`rounded-xl border p-3 text-xs font-medium ${
                    esito.ok
                      ? "border-[#1b4332] bg-[#eef6f1] text-[#1b4332]"
                      : "border-[#d8b49e] bg-[#f8ebe5] text-[#7c371d]"
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    {esito.ok && <CheckCircle2 className="h-4 w-4 shrink-0" />}
                    <span>{esito.text}</span>
                  </span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1b4332] px-5 py-3 text-xs font-semibold text-white hover:bg-[#2d6a4f] disabled:opacity-60"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                <span>Aderisci alla Campagna Nuovi Boschi Salento</span>
              </button>
            </form>

            {/* Elenco Terreni & Progetti Aderenti */}
            <div className="space-y-4 lg:col-span-6">
              <div className="flex items-center justify-between">
                <h3 className="font-editorial text-xl font-semibold text-[#1a241f]">
                  Nuclei Boschivi &amp; Terreni Aderenti ({adesioni.length})
                </h3>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1b4332]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Solo dati ecologici pubblici
                </span>
              </div>

              <div className="space-y-3">
                {adesioni.map((a) => (
                  <article
                    key={a.id}
                    className="rounded-2xl border border-[#e3ddd0] bg-[#faf8f4] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-full bg-[#e6f0ea] px-2.5 py-0.5 text-[10px] font-bold text-[#1b4332]">
                        {a.ruolo_adesione}
                      </span>
                      <span className="font-mono text-xs font-bold text-[#b85d3b]">
                        {a.superficie_mq.toLocaleString("it-IT")} m²
                      </span>
                    </div>
                    <h4 className="font-editorial mt-2 text-base font-semibold text-[#1a241f]">
                      {a.titolo_progetto}
                    </h4>
                    <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-[#4a5951]">
                      <MapPin className="h-3 w-3 text-[#1b4332]" />
                      <span>
                        {a.comune} · {a.stato_terreno}
                      </span>
                    </p>
                    {a.note_pubbliche && (
                      <p className="mt-2 text-xs leading-relaxed text-[#4a5951]">
                        {a.note_pubbliche}
                      </p>
                    )}
                    {a.specie_scelte.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {a.specie_scelte.map((sp) => (
                          <span
                            key={sp}
                            className="rounded-md bg-white px-2 py-0.5 text-[10px] font-semibold text-[#1b4332]"
                          >
                            {sp}
                          </span>
                        ))}
                      </div>
                    )}
                  </article>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
