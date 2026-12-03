"use client";

import { useState } from "react";
import type { MeteoResponse } from "@/types/agrihub";
import {
  COLTURE_BOLLETTINO,
  type ValutazioneAllerta,
} from "@/lib/bollettino-meteo";
import {
  AlertTriangle,
  CheckCircle2,
  Bell,
  Sparkles,
  Loader2,
  Mail,
  Sprout,
  Clock,
} from "lucide-react";

export interface BollettinoArchivioItem {
  id: number;
  created_at: string;
  data_bollettino: string;
  livello_allerta: string;
  titolo_allerta: string;
  colture_target: string;
  testo_ai: string;
  email_inviate: number;
}

export function BollettinoMeteoSection({
  meteo,
  initialAllerta,
  initialTesto,
  initialArchivio,
}: {
  meteo: MeteoResponse | null;
  initialAllerta: ValutazioneAllerta | null;
  initialTesto: string;
  initialArchivio: BollettinoArchivioItem[];
}) {
  const [colturaPreview, setColturaPreview] = useState<string>("Colture miste");
  const [testoPreview, setTestoPreview] = useState<string>(initialTesto);
  const [allerta, setAllerta] = useState<ValutazioneAllerta | null>(initialAllerta);
  const [loadingPreview, setLoadingPreview] = useState(false);

  // Stato iscrizione email giornaliera
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [coltureSub, setColtureSub] = useState<string>("Colture miste");
  const [soloAllerte, setSoloAllerte] = useState(false);
  const [subLoading, setSubLoading] = useState(false);
  const [subEsito, setSubEsito] = useState<{ ok: boolean; text: string } | null>(
    null
  );

  async function aggiornaBollettinoColtura(nuovaColtura: string) {
    setColturaPreview(nuovaColtura);
    setLoadingPreview(true);
    try {
      const res = await fetch("/api/meteo/bollettini", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ colture: nuovaColtura }),
      });
      const json = await res.json();
      if (res.ok && json.ok) {
        setTestoPreview(json.testo);
        setAllerta(json.allerta);
      }
    } catch {
      // mantiene il testo corrente
    } finally {
      setLoadingPreview(false);
    }
  }

  async function handleIscrizione(e: React.FormEvent) {
    e.preventDefault();
    setSubLoading(true);
    setSubEsito(null);
    try {
      const res = await fetch("/api/meteo/iscritti", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nome,
          email,
          colture: coltureSub,
          solo_allerte: soloAllerte,
        }),
      });
      const json = await res.json();
      if (res.ok && json.ok) {
        setSubEsito({ ok: true, text: json.message });
        setNome("");
        setEmail("");
      } else {
        setSubEsito({
          ok: false,
          text: json.error || "Controlla i dati inseriti e riprova.",
        });
      }
    } catch {
      setSubEsito({ ok: false, text: "Errore di connessione." });
    } finally {
      setSubLoading(false);
    }
  }

  const bannerColor =
    allerta?.livello === "allerta"
      ? "bg-[#b91c1c]"
      : allerta?.livello === "attenzione"
        ? "bg-[#d97706]"
        : "bg-[#2d6a4f]";

  return (
    <section
      id="bollettino-meteo-ai"
      className="mx-auto max-w-7xl px-5 pb-16 sm:px-8"
    >
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Colonna Sinistra: Bollettino Meteo-Agricolo AI del Giorno */}
        <div className="overflow-hidden rounded-3xl border border-[#e3ddd0] bg-white shadow-xs lg:col-span-7">
          <div className="bg-gradient-to-r from-[#163628] to-[#2d6a4f] px-6 py-5 text-white">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="inline-flex items-center gap-1.5 text-sm font-bold">
                  <Sprout className="h-4 w-4 text-[#a7f3d0]" />
                  <span>Agri-Hub Taviano</span>
                </p>
                <p className="text-xs text-white/80">
                  Bollettino Meteo-Agricolo AI · Taviano (LE)
                </p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold">
                <Sparkles className="h-3.5 w-3.5 text-[#e2b96f]" />
                Agente Automatico 07:00
              </span>
            </div>
          </div>

          {allerta && (
            <div
              className={`${bannerColor} flex items-center justify-center gap-2 px-5 py-2.5 text-center text-xs font-extrabold tracking-wider text-white uppercase`}
            >
              {allerta.haAllerta ? (
                <AlertTriangle className="h-4 w-4 shrink-0" />
              ) : (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              )}
              <span>{allerta.titolo}</span>
            </div>
          )}

          <div className="p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold tracking-wider text-[#6f7d75] uppercase">
                Personalizza il consiglio per la tua coltura:
              </p>
              {loadingPreview && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1b4332]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Analisi AI...
                </span>
              )}
            </div>

            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {COLTURE_BOLLETTINO.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => aggiornaBollettinoColtura(c)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    colturaPreview === c
                      ? "border-[#1b4332] bg-[#1b4332] text-white"
                      : "border-[#e3ddd0] bg-[#faf8f4] text-[#1a241f] hover:border-[#1b4332]"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>

            <div className="mt-5 rounded-2xl border border-[#e3ddd0] bg-[#faf8f4] p-5 text-sm leading-relaxed text-[#1a241f]">
              {testoPreview ||
                "Previsioni Open-Meteo non disponibili in questo momento."}
            </div>

            {meteo && meteo.giorni.length > 0 && (
              <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
                {meteo.giorni.map((g) => {
                  const kmh = Math.round(g.vento_max_ms * 3.6);
                  const isAlert =
                    g.rischio_gelo ||
                    g.rischio_vento ||
                    g.rischio_pioggia ||
                    g.rischio_caldo;
                  return (
                    <div
                      key={g.data}
                      className={`rounded-xl border p-3 text-center text-xs ${
                        isAlert
                          ? "border-[#fed7aa] bg-[#fff7ed]"
                          : "border-[#e3ddd0] bg-white"
                      }`}
                    >
                      <p className="font-bold text-[#4a5951]">{g.data}</p>
                      <p className="mt-0.5 text-[11px] text-[#6f7d75]">
                        {g.descrizione}
                      </p>
                      <p className="mt-1 font-mono text-sm font-bold text-[#1a241f]">
                        {g.tmin.toFixed(0)}° / {g.tmax.toFixed(0)}°C
                      </p>
                      <p className="mt-1 text-[11px] text-[#4a5951]">
                        Vento {kmh} km/h · Pioggia {g.pioggia_mm.toFixed(0)} mm
                      </p>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Storico bollettini automatici inviati */}
            {initialArchivio.length > 0 && (
              <div className="mt-6 border-t border-[#efeae0] pt-4">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-[#6f7d75] uppercase">
                  <Clock className="h-3.5 w-3.5" />
                  <span>Ultimi bollettini automatici archiviati</span>
                </p>
                <div className="mt-2.5 space-y-2">
                  {initialArchivio.slice(0, 4).map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#faf8f4] px-3.5 py-2 text-xs"
                    >
                      <span className="font-semibold text-[#1a241f]">
                        {item.data_bollettino} — {item.titolo_allerta}
                      </span>
                      <span className="text-[11px] text-[#6f7d75]">
                        {item.email_inviate} email inviate
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Colonna Destra: Iscrizione all'Agente Email Mattutino */}
        <aside className="rounded-3xl border border-[#d6e4dc] bg-white p-6 lg:col-span-5">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold tracking-widest text-[#1b4332] uppercase">
            <Bell className="h-4 w-4" />
            <span>Agente Automatico via Email</span>
          </div>
          <h2 className="font-editorial mt-2 text-2xl font-semibold text-[#1a241f]">
            Ricevi il Bollettino ogni mattina
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-[#4a5951]">
            Iscriviti gratis per ricevere alle <strong>07:00</strong> nella tua
            casella email il bollettino meteo-agricolo su misura per le tue
            colture a Taviano (con allerte vento, pioggia, gelo e caldo).
            Disiscrizione GDPR in 1 clic.
          </p>

          <form onSubmit={handleIscrizione} className="mt-5 space-y-3.5">
            <label className="block text-xs font-semibold text-[#1a241f]">
              Nome o Azienda Agricola *
              <input
                required
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Es. Tommaso / Az. Agricola Salento"
                className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2 text-sm"
              />
            </label>

            <label className="block text-xs font-semibold text-[#1a241f]">
              Indirizzo Email *
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="agricoltore@esempio.it"
                className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2 text-sm"
              />
            </label>

            <label className="block text-xs font-semibold text-[#1a241f]">
              Colture principali
              <select
                value={coltureSub}
                onChange={(e) => setColtureSub(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2 text-sm"
              >
                {COLTURE_BOLLETTINO.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex cursor-pointer items-start gap-2 rounded-xl border border-[#efeae0] bg-[#faf8f4] p-3 text-xs text-[#4a5951]">
              <input
                type="checkbox"
                checked={soloAllerte}
                onChange={(e) => setSoloAllerte(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-[#1b4332]"
              />
              <span>
                Inviami l&apos;email <strong>solo in caso di allerta</strong>{" "}
                (vento forte, pioggia intensa, gelo o caldo estremo).
              </span>
            </label>

            {subEsito && (
              <div
                role="status"
                className={`rounded-xl border p-3.5 text-xs font-medium ${
                  subEsito.ok
                    ? "border-[#1b4332] bg-[#eef6f1] text-[#1b4332]"
                    : "border-[#d8b49e] bg-[#f8ebe5] text-[#7c371d]"
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  {subEsito.ok && <CheckCircle2 className="h-4 w-4 shrink-0" />}
                  <span>{subEsito.text}</span>
                </span>
              </div>
            )}

            <button
              type="submit"
              disabled={subLoading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1b4332] px-5 py-3 text-xs font-semibold text-white hover:bg-[#2d6a4f] disabled:opacity-60"
            >
              {subLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Mail className="h-4 w-4" />
              )}
              <span>Attiva Bollettino Meteo Automatico</span>
            </button>
          </form>
        </aside>
      </div>
    </section>
  );
}
