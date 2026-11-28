"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import {
  MapPin,
  Satellite,
  CloudSun,
  Recycle,
  Wind,
  Droplets,
  Thermometer,
  AlertTriangle,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import type {
  AnalisiNdvi,
  MeteoResponse,
  ScartoAgricolo,
  TerrenoLibero,
} from "@/types/agrihub";

const SalentoMap = dynamic(() => import("./SalentoMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[380px] w-full items-center justify-center rounded-2xl border border-[#e3ddd0] bg-[#f2ede2] text-sm text-[#6f7d75]">
      Caricamento mappa del Salento…
    </div>
  ),
});

interface AmbienteClientProps {
  connected: boolean;
  terreni: TerrenoLibero[];
  analisiNdvi: AnalisiNdvi[];
  scarti: ScartoAgricolo[];
  avvisiMeteo: Array<{
    data_avviso: string;
    livello_allerta: string;
    titolo: string;
    testo: string;
  }>;
  meteo: MeteoResponse | null;
}

const ZONE_PRESET = [
  { nome: "Taviano — Zona Mercati", lat: 40.0333, lng: 18.0667 },
  { nome: "Mancaversa — Fascia Costiera", lat: 39.9695, lng: 18.0155 },
  { nome: "Racale / Melissano — Uliveti", lat: 39.9668, lng: 18.0955 },
  { nome: "Casarano — Agro Salentino", lat: 40.0122, lng: 18.1636 },
];

export function AmbienteClient({
  connected,
  terreni,
  analisiNdvi,
  scarti,
  avvisiMeteo,
  meteo,
}: AmbienteClientProps) {
  const [tab, setTab] = useState<"mappa" | "ndvi" | "meteo" | "scarti">("mappa");
  const [coords, setCoords] = useState({ lat: 40.0333, lng: 18.0667 });
  const [nomeArea, setNomeArea] = useState("Taviano — Zona Mercati");

  // Stato NDVI
  const [ndviLoading, setNdviLoading] = useState(false);
  const [ndviImage, setNdviImage] = useState<string | null>(null);
  const [ndviError, setNdviError] = useState<string | null>(null);

  // Stato Form Terra Libera
  const [terrenoForm, setTerrenoForm] = useState({
    proprietario: "",
    email_proprietario: "",
    tipo: "Uliveto colpito da Xylella",
    superficie_mq: "",
    indirizzo: "Taviano (LE)",
    descrizione: "",
  });
  const [terrenoMsg, setTerrenoMsg] = useState<{ ok: boolean; text: string } | null>(
    null
  );
  const [terrenoSaving, setTerrenoSaving] = useState(false);

  async function runNdvi() {
    setNdviLoading(true);
    setNdviError(null);
    try {
      const res = await fetch("/api/ndvi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lat: coords.lat,
          lng: coords.lng,
          nome_area: nomeArea,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNdviError(data.error || "Errore durante l'acquisizione satellitare.");
      } else {
        setNdviImage(data.image);
      }
    } catch {
      setNdviError("Errore di rete nella richiesta Copernicus.");
    } finally {
      setNdviLoading(false);
    }
  }

  async function submitTerreno(e: React.FormEvent) {
    e.preventDefault();
    setTerrenoSaving(true);
    setTerrenoMsg(null);
    try {
      const res = await fetch("/api/terreni", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "registra_terreno",
          ...terrenoForm,
          lat: coords.lat,
          lng: coords.lng,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setTerrenoMsg({ ok: false, text: data.error || "Errore salvataggio." });
      } else {
        setTerrenoMsg({ ok: true, text: data.message });
        setTerrenoForm({
          proprietario: "",
          email_proprietario: "",
          tipo: "Uliveto colpito da Xylella",
          superficie_mq: "",
          indirizzo: "Taviano (LE)",
          descrizione: "",
        });
      }
    } catch {
      setTerrenoMsg({ ok: false, text: "Errore di connessione." });
    } finally {
      setTerrenoSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
      <div className="border-b border-[#e3ddd0] pb-8">
        <p className="text-xs font-bold tracking-[0.18em] text-[#1b4332] uppercase">
          Plancia Ambientale · Farm to Fork &amp; Adattamento Climatico
        </p>
        <h1 className="font-editorial mt-2 text-3xl font-semibold text-[#1a241f] sm:text-4xl">
          Ambiente, Territorio &amp; Agricoltura di Precisione
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#4a5951]">
          Monitoraggio satellitare europeo Copernicus Sentinel-2, recupero terreni
          post-Xylella (Terra Libera), meteo agronomico Open-Meteo ed economia circolare
          degli scarti vegetali.
        </p>
      </div>

      {!connected && (
        <div className="mt-6 rounded-xl border border-[#d8b49e] bg-[#f8ebe5] p-4 text-sm text-[#7c371d]">
          Database Supabase non collegato: i dati di Open-Meteo funzionano comunque in
          tempo reale, mentre terreni, storico NDVI e scarti richiedono le chiavi Supabase.
        </div>
      )}

      {/* Tabs */}
      <div className="mt-7 flex flex-wrap gap-2 border-b border-[#e3ddd0] pb-4">
        {[
          { id: "mappa", label: `Mappa & Terra Libera (${terreni.length})`, icon: MapPin },
          { id: "ndvi", label: "Copernicus NDVI", icon: Satellite },
          { id: "meteo", label: "Meteo Agronomico", icon: CloudSun },
          { id: "scarti", label: `Economia Circolare (${scarti.length})`, icon: Recycle },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as typeof tab)}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
                active
                  ? "bg-[#1b4332] text-white"
                  : "border border-[#e3ddd0] bg-white text-[#4a5951] hover:bg-[#f2ede2]"
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: MAPPA & TERRA LIBERA */}
      {tab === "mappa" && (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <SalentoMap
              terreni={terreni}
              selectedCoords={coords}
              onSelectCoords={(lat, lng) => setCoords({ lat, lng })}
            />
            <p className="text-xs text-[#6f7d75]">
              Clicca un punto qualsiasi sulla mappa per selezionare le coordinate (
              <span className="font-code">
                {coords.lat}, {coords.lng}
              </span>
              ) da usare per la segnalazione di un terreno o per l&apos;analisi satellitare
              NDVI.
            </p>

            {/* Elenco Terreni Disponibili */}
            <div className="pt-2">
              <h2 className="font-editorial text-xl font-semibold text-[#1a241f]">
                Terreni Disponibili al Recupero (Terra Libera)
              </h2>
              {terreni.length === 0 ? (
                <p className="mt-3 rounded-xl border border-[#e3ddd0] bg-white p-6 text-sm text-[#6f7d75]">
                  Nessun terreno pubblico disponibile al momento.
                </p>
              ) : (
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {terreni.map((t, idx) => (
                    <div
                      key={t.id ?? idx}
                      className="rounded-xl border border-[#e3ddd0] bg-white p-4"
                    >
                      <div className="flex items-center justify-between text-xs text-[#6f7d75]">
                        <span>{t.tipo}</span>
                        <span className="font-code font-semibold text-[#1b4332]">
                          {(Number(t.superficie_mq || 0) / 10000).toFixed(2)} ha
                        </span>
                      </div>
                      <p className="mt-1 font-semibold text-[#1a241f]">{t.indirizzo}</p>
                      {t.descrizione && (
                        <p className="mt-1 line-clamp-2 text-xs text-[#4a5951]">
                          {t.descrizione}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Form Segnalazione Terreno */}
          <div className="lg:col-span-5">
            <form
              onSubmit={submitTerreno}
              className="rounded-2xl border border-[#e3ddd0] bg-white p-6"
            >
              <p className="text-xs font-bold tracking-widest text-[#b85d3b] uppercase">
                Terra Libera · Anti-Xylella
              </p>
              <h2 className="font-editorial mt-1 text-xl font-semibold text-[#1a241f]">
                Segnala un terreno da rigenerare
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[#4a5951]">
                Metti a disposizione un terreno incolto o colpito da Xylella per progetti di
                comodato agricolo verificati con il Comune di Taviano.
              </p>

              <div className="mt-5 space-y-3">
                <input
                  required
                  value={terrenoForm.proprietario}
                  onChange={(e) =>
                    setTerrenoForm({ ...terrenoForm, proprietario: e.target.value })
                  }
                  placeholder="Nome e cognome proprietario *"
                  className="w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3.5 py-2.5 text-sm outline-none focus:border-[#1b4332]"
                />
                <input
                  required
                  type="email"
                  value={terrenoForm.email_proprietario}
                  onChange={(e) =>
                    setTerrenoForm({ ...terrenoForm, email_proprietario: e.target.value })
                  }
                  placeholder="Email di contatto *"
                  className="w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3.5 py-2.5 text-sm outline-none focus:border-[#1b4332]"
                />
                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={terrenoForm.tipo}
                    onChange={(e) =>
                      setTerrenoForm({ ...terrenoForm, tipo: e.target.value })
                    }
                    className="rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2.5 text-sm outline-none focus:border-[#1b4332]"
                  >
                    <option>Uliveto colpito da Xylella</option>
                    <option>Seminativo incolto</option>
                    <option>Terreno orticolo</option>
                    <option>Serra / Floricolo</option>
                  </select>
                  <input
                    required
                    type="number"
                    min={100}
                    value={terrenoForm.superficie_mq}
                    onChange={(e) =>
                      setTerrenoForm({ ...terrenoForm, superficie_mq: e.target.value })
                    }
                    placeholder="Superficie (mq) *"
                    className="rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2.5 text-sm outline-none focus:border-[#1b4332]"
                  />
                </div>
                <input
                  value={terrenoForm.indirizzo}
                  onChange={(e) =>
                    setTerrenoForm({ ...terrenoForm, indirizzo: e.target.value })
                  }
                  placeholder="Località / Contrada"
                  className="w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3.5 py-2.5 text-sm outline-none focus:border-[#1b4332]"
                />
                <textarea
                  rows={3}
                  value={terrenoForm.descrizione}
                  onChange={(e) =>
                    setTerrenoForm({ ...terrenoForm, descrizione: e.target.value })
                  }
                  placeholder="Note su accesso, pozzo/irrigazione, stato attuale…"
                  className="w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3.5 py-2.5 text-sm outline-none focus:border-[#1b4332]"
                />
                <p className="font-code text-[11px] text-[#6f7d75]">
                  Coordinate selezionate dalla mappa: {coords.lat}, {coords.lng}
                </p>

                {terrenoMsg && (
                  <div
                    className={`rounded-lg p-3 text-xs font-medium ${
                      terrenoMsg.ok
                        ? "bg-[#e6f0ea] text-[#1b4332]"
                        : "bg-[#f8ebe5] text-[#9a4626]"
                    }`}
                  >
                    {terrenoMsg.text}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={terrenoSaving}
                  className="w-full rounded-lg bg-[#1b4332] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#2d6a4f] disabled:opacity-50"
                >
                  {terrenoSaving ? "Invio in corso…" : "Invia Segnalazione Terreno"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TAB 2: COPERNICUS NDVI */}
      {tab === "ndvi" && (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-6">
            <div className="rounded-2xl border border-[#e3ddd0] bg-white p-6">
              <h2 className="font-editorial text-xl font-semibold text-[#1a241f]">
                Analisi Satellitare Sentinel-2 L2A (NDVI)
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[#4a5951]">
                Calcola l&apos;indice di vigore vegetativo (<code>(B08 - B04) / (B08 + B04)</code>)
                tramite Copernicus Data Space sugli ultimi 45 giorni con copertura nuvolosa
                ridotta.
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                {ZONE_PRESET.map((z) => (
                  <button
                    key={z.nome}
                    type="button"
                    onClick={() => {
                      setCoords({ lat: z.lat, lng: z.lng });
                      setNomeArea(z.nome);
                    }}
                    className="rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-1.5 text-xs font-medium text-[#1a241f] hover:border-[#1b4332]"
                  >
                    {z.nome}
                  </button>
                ))}
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-[#6f7d75] uppercase">
                    Latitudine
                  </label>
                  <input
                    type="number"
                    step="0.0001"
                    value={coords.lat}
                    onChange={(e) =>
                      setCoords({ ...coords, lat: Number(e.target.value) })
                    }
                    className="font-code mt-1 w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-[#6f7d75] uppercase">
                    Longitudine
                  </label>
                  <input
                    type="number"
                    step="0.0001"
                    value={coords.lng}
                    onChange={(e) =>
                      setCoords({ ...coords, lng: Number(e.target.value) })
                    }
                    className="font-code mt-1 w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={runNdvi}
                disabled={ndviLoading}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#1b4332] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#2d6a4f] disabled:opacity-50"
              >
                {ndviLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Elaborazione Sentinel-2 in corso…
                  </>
                ) : (
                  <>
                    <Satellite className="h-4 w-4" />
                    Genera Mappa NDVI Live
                  </>
                )}
              </button>

              {ndviError && (
                <div className="mt-4 rounded-lg bg-[#f8ebe5] p-3 text-xs text-[#9a4626]">
                  {ndviError}
                </div>
              )}

              {/* Legenda NDVI */}
              <div className="mt-5 grid grid-cols-4 gap-2 text-center text-[11px]">
                <div className="rounded bg-[#d95938] py-1.5 font-semibold text-white">
                  &lt; 0.2 Stress
                </div>
                <div className="rounded bg-[#e6c22e] py-1.5 font-semibold text-[#1a241f]">
                  0.2–0.4 Basso
                </div>
                <div className="rounded bg-[#7abf47] py-1.5 font-semibold text-white">
                  0.4–0.6 Medio
                </div>
                <div className="rounded bg-[#1c7338] py-1.5 font-semibold text-white">
                  &gt; 0.6 Rigoglioso
                </div>
              </div>
            </div>

            {analisiNdvi.length > 0 && (
              <div className="rounded-2xl border border-[#e3ddd0] bg-white p-6">
                <h3 className="font-editorial text-lg font-semibold text-[#1a241f]">
                  Ultime Analisi Registrate ({analisiNdvi.length})
                </h3>
                <ul className="mt-3 divide-y divide-[#eee8dc] text-xs">
                  {analisiNdvi.slice(0, 6).map((a, idx) => (
                    <li key={a.id ?? idx} className="flex items-center justify-between py-2.5">
                      <div>
                        <p className="font-semibold text-[#1a241f]">{a.nome_area}</p>
                        <p className="font-code text-[#6f7d75]">
                          {a.lat}, {a.lng}
                        </p>
                      </div>
                      <span className="font-code text-[#4a5951]">
                        {String(a.data_analisi).slice(0, 10)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="lg:col-span-6">
            <div className="flex min-h-[420px] flex-col items-center justify-center rounded-2xl border border-[#e3ddd0] bg-white p-6 text-center">
              {ndviImage ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={ndviImage}
                    alt={`Mappa NDVI Copernicus ${nomeArea}`}
                    className="max-h-[400px] w-auto rounded-xl border border-[#e3ddd0]"
                  />
                  <p className="mt-3 text-xs font-medium text-[#4a5951]">
                    {nomeArea} · <span className="font-code">{coords.lat}, {coords.lng}</span>
                  </p>
                </>
              ) : (
                <div className="max-w-sm">
                  <Satellite className="mx-auto h-10 w-10 text-[#6f7d75]" />
                  <p className="font-editorial mt-3 text-lg font-semibold text-[#1a241f]">
                    Anteprima Satellitare Copernicus
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#6f7d75]">
                    Seleziona una zona del Salento e avvia l&apos;elaborazione per
                    visualizzare in tempo reale la mappa di salute vegetativa delle colture.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: METEO AGRONOMICO */}
      {tab === "meteo" && (
        <div className="mt-8 space-y-6">
          {meteo ? (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              {meteo.giorni.map((g) => {
                const hasAlert =
                  g.rischio_gelo || g.rischio_vento || g.rischio_pioggia || g.rischio_caldo;
                return (
                  <div
                    key={g.data}
                    className="rounded-2xl border border-[#e3ddd0] bg-white p-6"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-code text-xs font-bold text-[#1b4332]">
                        {g.data}
                      </span>
                      {hasAlert ? (
                        <span className="inline-flex items-center gap-1 rounded bg-[#f8ebe5] px-2 py-0.5 text-[11px] font-semibold text-[#9a4626]">
                          <AlertTriangle className="h-3 w-3" /> Attenzione
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded bg-[#e6f0ea] px-2 py-0.5 text-[11px] font-semibold text-[#1b4332]">
                          <CheckCircle2 className="h-3 w-3" /> Favorevole
                        </span>
                      )}
                    </div>

                    <p className="font-editorial mt-2 text-xl font-semibold text-[#1a241f]">
                      {g.descrizione}
                    </p>

                    <div className="mt-4 space-y-2 border-t border-[#eee8dc] pt-4 text-xs text-[#4a5951]">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5">
                          <Thermometer className="h-3.5 w-3.5 text-[#b85d3b]" /> Temp. min / max
                        </span>
                        <span className="font-code font-bold text-[#1a241f]">
                          {g.tmin}° / {g.tmax}°C
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5">
                          <Droplets className="h-3.5 w-3.5 text-[#2d6a4f]" /> Pioggia prevista
                        </span>
                        <span className="font-code font-semibold">{g.pioggia_mm} mm</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5">
                          <Wind className="h-3.5 w-3.5 text-[#4a5951]" /> Vento max (trattamenti)
                        </span>
                        <span
                          className={`font-code font-semibold ${
                            g.rischio_vento ? "text-[#b85d3b]" : "text-[#1b4332]"
                          }`}
                        >
                          {g.vento_max_ms} m/s
                        </span>
                      </div>
                    </div>

                    {g.rischio_vento && (
                      <p className="mt-3 rounded-lg bg-[#f8ebe5] p-2.5 text-[11px] font-medium text-[#9a4626]">
                        Vento ≥ 5 m/s: sconsigliati trattamenti fitosanitari per rischio deriva.
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-2xl border border-[#e3ddd0] bg-white p-8 text-center text-sm text-[#6f7d75]">
              Previsioni Open-Meteo non disponibili al momento.
            </div>
          )}

          {avvisiMeteo.length > 0 && (
            <div className="rounded-2xl border border-[#e3ddd0] bg-white p-6">
              <h2 className="font-editorial text-xl font-semibold text-[#1a241f]">
                Ultimi Bollettini Agronomici Generati
              </h2>
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                {avvisiMeteo.map((a, i) => (
                  <div
                    key={i}
                    className="rounded-xl border border-[#eee8dc] bg-[#faf8f4] p-4"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#1a241f]">{a.titolo}</span>
                      <span className="font-code text-[#6f7d75]">{a.data_avviso}</span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[#4a5951]">{a.testo}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: ECONOMIA CIRCOLARE SCARTI */}
      {tab === "scarti" && (
        <div className="mt-8 rounded-2xl border border-[#e3ddd0] bg-white p-6">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-editorial text-xl font-semibold text-[#1a241f]">
                Registro Economia Circolare — Scarti Agricoli e di Mercato
              </h2>
              <p className="mt-1 text-xs text-[#6f7d75]">
                Segnalazioni aggregate da <code>logistica_scarti</code> per recupero biomassa,
                compostaggio e valorizzazione sottoprodotti.
              </p>
            </div>
          </div>

          {scarti.length === 0 ? (
            <p className="mt-6 rounded-xl bg-[#faf8f4] p-6 text-center text-sm text-[#6f7d75]">
              Nessuna segnalazione di scarto ancora registrata.
            </p>
          ) : (
            <div className="mt-6 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#f2ede2] text-xs font-semibold text-[#4a5951] uppercase">
                  <tr>
                    <th className="px-4 py-3">Data</th>
                    <th className="px-4 py-3">Tipologia Scarto</th>
                    <th className="px-4 py-3">Volume Stimato</th>
                    <th className="px-4 py-3">Stato Ritiro</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eee8dc]">
                  {scarti.map((s, i) => (
                    <tr key={s.id ?? i}>
                      <td className="font-code px-4 py-3 text-xs text-[#6f7d75]">
                        {s.data_segnalazione ? String(s.data_segnalazione).slice(0, 10) : "—"}
                      </td>
                      <td className="px-4 py-3 font-medium text-[#1a241f]">
                        {s.tipologia_scarto || "Scarto vegetale"}
                      </td>
                      <td className="font-code px-4 py-3">{s.volume_stimato}</td>
                      <td className="px-4 py-3">
                        <span className="rounded bg-[#e6f0ea] px-2.5 py-0.5 text-xs font-semibold text-[#1b4332]">
                          {s.stato_ritiro || "in_attesa"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
