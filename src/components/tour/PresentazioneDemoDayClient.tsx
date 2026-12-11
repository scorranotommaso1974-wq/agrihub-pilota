"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  QrCode,
  RefreshCw,
  Volume2,
  VolumeX,
  ExternalLink,
  LayoutGrid,
  Sparkles,
  Gamepad2,
  CheckCircle2,
  XCircle,
  Trophy,
  RotateCcw,
  X,
  MapPin,
} from "lucide-react";
import type { CultivarPlanet } from "@/components/tour/SistemaSolareCultivarClient";

interface Hotspot {
  id: string;
  x: number;
  y: number;
  icon: string;
  title: string;
  text: string;
  fact?: string;
}

interface TourScene {
  id: string;
  theme: "cultivar" | "sensoriale" | "ricette" | "tradizioni";
  title: string;
  place?: string;
  story: string;
  image: string;
  hotspots: Hotspot[];
}

export interface ShowcaseItem {
  id: number;
  created_at: string;
  codice_breve: string;
  titolo: string;
  slogan: string;
  team: string;
  classe_corso: string;
  territorio: string;
  piattaforma: string;
  lingua: string;
  cover_image: string;
  num_tappe: number;
  tour_json: {
    kind?: string;
    scenes?: TourScene[];
    planets?: CultivarPlanet[];
    guardians?: Array<{
      id: string;
      name: string;
      role: string;
      emoji: string;
      cultivar: string;
      recipe: string;
      description: string;
      image?: string;
      custom?: boolean;
    }>;
  };
}

const TTS_ENDPOINT = "https://contascuola-app.vercel.app/api/tts";

const THEME_LABELS: Record<string, { icon: string; label: string }> = {
  cultivar: { icon: "🌿", label: "Cultivar Storiche" },
  sensoriale: { icon: "👃", label: "Percorso Sensoriale" },
  ricette: { icon: "🍝", label: "Ricetta Tipica Km 0" },
  tradizioni: { icon: "🏛️", label: "Tradizioni Contadine" },
};

const LANG_FLAGS: Record<string, string> = {
  "it-IT": "🇮🇹 IT",
  "en-GB": "🇬🇧 EN",
  "es-ES": "🇪🇸 ES",
};

function isSolarItem(item: ShowcaseItem): boolean {
  return (
    item.piattaforma === "sistema-solare" ||
    item.tour_json?.kind === "sistema-solare"
  );
}

function isNightItem(item: ShowcaseItem): boolean {
  return (
    item.piattaforma === "notti-masseria" ||
    item.tour_json?.kind === "notti-masseria"
  );
}

export function PresentazioneDemoDayClient({
  initialItems,
  connected,
}: {
  initialItems: ShowcaseItem[];
  connected: boolean;
}) {
  const [items, setItems] = useState<ShowcaseItem[]>(initialItems);
  const [refreshing, setRefreshing] = useState(false);
  const [corsoFilter, setCorsoFilter] = useState<string>("TUTTI");
  const [typeFilter, setTypeFilter] = useState<"TUTTI" | "TOUR" | "SOLAR">("TUTTI");

  // slideIndex: -1 = Cover / Overview Slide, 0..N-1 = individual student projects
  const [slideIdx, setSlideIdx] = useState<number>(-1);
  const [showQrPanel, setShowQrPanel] = useState(true);
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Interactive Tour state within current slide
  const [sceneIdx, setSceneIdx] = useState(0);
  const [openHs, setOpenHs] = useState<Hotspot | null>(null);

  // Interactive Solar System state within current slide
  const [planetIdx, setPlanetIdx] = useState(0);
  const [solarQuizMode, setSolarQuizMode] = useState(false);
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [quizPicked, setQuizPicked] = useState<number | null>(null);
  const [quizDone, setQuizDone] = useState(false);

  // Voice AI
  const [isSpeaking, setIsSpeaking] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);

  const corsiDisponibili = useMemo(() => {
    const set = new Set<string>();
    items.forEach((it) => {
      if (it.classe_corso) set.add(it.classe_corso);
    });
    return ["TUTTI", ...Array.from(set)];
  }, [items]);

  const filtered = useMemo(() => {
    return items.filter((it) => {
      if (corsoFilter !== "TUTTI" && it.classe_corso !== corsoFilter) return false;
      if (typeFilter === "TOUR" && isSolarItem(it)) return false;
      if (typeFilter === "SOLAR" && !isSolarItem(it)) return false;
      return true;
    });
  }, [items, corsoFilter, typeFilter]);

  const currentItem =
    slideIdx >= 0 && slideIdx < filtered.length ? filtered[slideIdx] : null;

  const stopVoice = useCallback(() => {
    if (audioRef.current) {
      try {
        audioRef.current.pause();
      } catch {
        // ignore
      }
      audioRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    setIsSpeaking(false);
  }, []);

  const speak = useCallback(
    async (text: string, lang = "it-IT") => {
      stopVoice();
      if (!text.trim()) return;
      setIsSpeaking(true);
      try {
        const res = await fetch(TTS_ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: text.slice(0, 620),
            voice: "Aoede",
            lang,
            style:
              "Presentatore caldo e coinvolgente in un evento scolastico di valorizzazione del Salento.",
          }),
        });
        if (!res.ok) throw new Error("TTS failed");
        const url = URL.createObjectURL(await res.blob());
        const audio = new Audio(url);
        audioRef.current = audio;
        audio.onended = () => {
          URL.revokeObjectURL(url);
          setIsSpeaking(false);
        };
        audio.onerror = () => {
          URL.revokeObjectURL(url);
          setIsSpeaking(false);
        };
        await audio.play();
      } catch {
        if (typeof window !== "undefined" && "speechSynthesis" in window) {
          const u = new SpeechSynthesisUtterance(text);
          u.lang = lang;
          u.onend = () => setIsSpeaking(false);
          u.onerror = () => setIsSpeaking(false);
          window.speechSynthesis.speak(u);
        } else {
          setIsSpeaking(false);
        }
      }
    },
    [stopVoice]
  );

  // Reset inner slide states on project switch
  useEffect(() => {
    stopVoice();
    setSceneIdx(0);
    setOpenHs(null);
    setPlanetIdx(0);
    setSolarQuizMode(false);
    setQuizIdx(0);
    setQuizScore(0);
    setQuizPicked(null);
    setQuizDone(false);
  }, [slideIdx, corsoFilter, typeFilter, stopVoice]);

  // Generate QR Code for current project
  useEffect(() => {
    if (!currentItem || typeof window === "undefined") {
      setQrDataUrl("");
      return;
    }
    const url = `${window.location.origin}/tour/${currentItem.codice_breve}`;
    void QRCode.toDataURL(url, { width: 260, margin: 2 }).then(setQrDataUrl);
  }, [currentItem]);

  // Keyboard / projector remote navigation (ArrowLeft / ArrowRight)
  const goPrev = useCallback(() => {
    setSlideIdx((prev) => {
      if (filtered.length === 0) return -1;
      if (prev <= -1) return filtered.length - 1;
      return prev - 1;
    });
  }, [filtered.length]);

  const goNext = useCallback(() => {
    setSlideIdx((prev) => {
      if (filtered.length === 0) return -1;
      if (prev >= filtered.length - 1) return -1;
      return prev + 1;
    });
  }, [filtered.length]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) {
        return;
      }
      if (e.key === "ArrowRight" || e.key === "PageDown") {
        e.preventDefault();
        goNext();
      } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
        e.preventDefault();
        goPrev();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goNext, goPrev]);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => {
      document.removeEventListener("fullscreenchange", onFs);
      stopVoice();
    };
  }, [stopVoice]);

  async function toggleFullscreen() {
    if (!document.fullscreenElement) {
      await rootRef.current?.requestFullscreen?.();
    } else {
      await document.exitFullscreen?.();
    }
  }

  async function refreshLive() {
    setRefreshing(true);
    try {
      const res = await fetch("/api/tour?full=1", { cache: "no-store" });
      const data = (await res.json()) as { tours?: ShowcaseItem[] };
      if (Array.isArray(data.tours)) {
        setItems(data.tours);
      }
    } finally {
      setRefreshing(false);
    }
  }

  const tourCount = filtered.filter((i) => !isSolarItem(i)).length;
  const solarCount = filtered.filter((i) => isSolarItem(i)).length;
  const uniqueTeams = new Set(filtered.map((i) => i.team.toLowerCase())).size;

  const scenes = currentItem?.tour_json?.scenes ?? [];
  const activeScene = scenes[sceneIdx];
  const planets = currentItem?.tour_json?.planets ?? [];
  const activePlanet = planets[planetIdx];

  return (
    <div
      ref={rootRef}
      className="flex min-h-screen flex-col bg-[#0c1a13] text-[#faf8f4]"
    >
      {/* TOP STAGE CONTROLLER BAR */}
      <header className="sticky top-0 z-30 border-b border-white/15 bg-[#122b20]/95 px-4 py-2.5 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSlideIdx(-1)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${
                slideIdx === -1
                  ? "bg-amber-400 text-[#1a140c]"
                  : "border border-white/20 bg-white/10 text-white hover:bg-white/20"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Copertina ({filtered.length})
            </button>

            <select
              value={corsoFilter}
              onChange={(e) => {
                setCorsoFilter(e.target.value);
                setSlideIdx(-1);
              }}
              aria-label="Filtra per corso"
              className="rounded-lg border border-white/20 bg-black/35 px-2.5 py-1.5 text-xs font-semibold text-white"
            >
              {corsiDisponibili.map((c) => (
                <option key={c} value={c} className="text-black">
                  {c === "TUTTI" ? "📚 Tutti i corsi" : c}
                </option>
              ))}
            </select>

            <div className="flex overflow-hidden rounded-lg border border-white/20 text-[11px] font-bold">
              {(
                [
                  { id: "TUTTI", label: "Tutti" },
                  { id: "TOUR", label: "🌿 Tour" },
                  { id: "SOLAR", label: "🪐 Solari" },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setTypeFilter(t.id);
                    setSlideIdx(-1);
                  }}
                  className={`px-2.5 py-1.5 ${
                    typeFilter === t.id
                      ? "bg-emerald-600 text-white"
                      : "bg-black/25 text-white/75 hover:bg-white/10"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* CENTER ARROWS */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={goPrev}
              disabled={filtered.length === 0}
              className="inline-flex items-center gap-1 rounded-lg border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-bold hover:bg-white/20 disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
              Prec
            </button>
            <span className="font-code min-w-[92px] text-center text-xs font-bold text-amber-200">
              {slideIdx === -1
                ? "COPERTINA"
                : `${slideIdx + 1} / ${filtered.length}`}
            </span>
            <button
              type="button"
              onClick={goNext}
              disabled={filtered.length === 0}
              className="inline-flex items-center gap-1 rounded-lg bg-[#b85d3b] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#9a4626] disabled:opacity-40"
            >
              Succ
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* RIGHT EVENT TOOLS */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void refreshLive()}
              className="inline-flex items-center gap-1 rounded-lg border border-white/20 bg-white/10 px-2.5 py-1.5 text-xs font-semibold hover:bg-white/20"
              title="Ricarica le consegne live da Supabase"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
              />
              Live
            </button>

            {currentItem && (
              <button
                type="button"
                onClick={() => setShowQrPanel((v) => !v)}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                  showQrPanel
                    ? "bg-amber-400 text-[#1a140c]"
                    : "border border-white/20 bg-white/10 text-white"
                }`}
              >
                <QrCode className="h-3.5 w-3.5" />
                QR Sala
              </button>
            )}

            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              className="inline-flex items-center gap-1 rounded-lg border border-white/20 bg-white/10 px-2.5 py-1.5 text-xs font-semibold hover:bg-white/20"
              title="Schermo intero (LIM / Proiettore)"
            >
              {isFullscreen ? (
                <Minimize2 className="h-3.5 w-3.5" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" />
              )}
              {isFullscreen ? "Esci" : "Schermo Intero"}
            </button>

            <Link
              href="/tour-builder"
              className="rounded-lg border border-white/20 bg-black/30 px-2.5 py-1.5 text-xs font-semibold text-white/85 hover:bg-white/15"
            >
              Builder
            </Link>
          </div>
        </div>
      </header>

      {/* ==================================================================== */}
      {/* SLIDE -1: COPERTINA EVENTO / DEMO DAY OVERVIEW                       */}
      {/* ==================================================================== */}
      {slideIdx === -1 && (
        <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-5 py-10 sm:px-8">
          <div className="rounded-3xl border border-white/15 bg-gradient-to-br from-[#163628] via-[#122b20] to-[#3f2414] p-8 shadow-2xl sm:p-10">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 px-3.5 py-1 text-xs font-bold tracking-wider text-amber-300 uppercase">
                  <Sparkles className="h-3.5 w-3.5" />
                  Demo Day · Showcase Live da Supabase
                </span>
                <h1 className="font-editorial mt-3 text-3xl font-semibold text-white sm:text-5xl">
                  Le Idee dei Ragazzi per il Salento
                </h1>
                <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-[#dce9e0] sm:text-base">
                  Presentazione interattiva dei <strong>Tour Virtuali del Territorio</strong> e dei{" "}
                  <strong>Sistemi Solari delle Cultivar Salentine</strong> realizzati dagli studenti
                  nell&apos;ambito di <strong>Agri-Hub Taviano</strong> ed{" "}
                  <strong>Erasmus+ KA122 VET</strong>.
                </p>
              </div>

              {filtered.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSlideIdx(0)}
                  className="inline-flex items-center gap-2 rounded-2xl bg-amber-400 px-7 py-4 text-base font-black text-[#1a140c] shadow-lg transition-transform hover:scale-105"
                >
                  ▶️ Avvia Presentazione
                  <ChevronRight className="h-5 w-5" />
                </button>
              )}
            </div>

            {/* LIVE COUNTERS */}
            <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="rounded-2xl border border-white/15 bg-black/25 p-4">
                <div className="font-code text-3xl font-black text-amber-300">
                  {filtered.length}
                </div>
                <div className="mt-1 text-xs text-[#c8e0d2]">Progetti consegnati</div>
              </div>
              <div className="rounded-2xl border border-white/15 bg-black/25 p-4">
                <div className="font-code text-3xl font-black text-emerald-300">
                  {tourCount}
                </div>
                <div className="mt-1 text-xs text-[#c8e0d2]">🌿 Tour Virtuali VR</div>
              </div>
              <div className="rounded-2xl border border-white/15 bg-black/25 p-4">
                <div className="font-code text-3xl font-black text-sky-300">
                  {solarCount}
                </div>
                <div className="mt-1 text-xs text-[#c8e0d2]">🪐 Sistemi Solari</div>
              </div>
              <div className="rounded-2xl border border-white/15 bg-black/25 p-4">
                <div className="font-code text-3xl font-black text-white">
                  {uniqueTeams}
                </div>
                <div className="mt-1 text-xs text-[#c8e0d2]">👥 Team partecipanti</div>
              </div>
            </div>

            {!connected && (
              <div className="mt-6 rounded-xl border border-amber-400/50 bg-amber-950/60 p-4 text-xs text-amber-200">
                Supabase non connesso in anteprima locale: su Vercel i progetti consegnati appaiono
                automaticamente in tempo reale.
              </div>
            )}

            {/* QUICK JUMP GRID */}
            {filtered.length === 0 ? (
              <div className="mt-8 rounded-2xl border border-dashed border-white/20 bg-black/20 py-12 text-center">
                <p className="text-base font-semibold text-amber-200">
                  In attesa delle prime consegne dei ragazzi!
                </p>
                <p className="mt-1 text-xs text-[#c8e0d2]">
                  Appena un gruppo clicca <strong>🚀 Consegna &amp; Pubblica Online</strong>, premi{" "}
                  <strong>🔄 Live</strong> in alto per farlo apparire subito qui.
                </p>
              </div>
            ) : (
              <div className="mt-8">
                <p className="mb-3 text-xs font-bold tracking-wider text-amber-200 uppercase">
                  Clicca su un progetto per aprirlo subito (oppure usa le frecce ← → della tastiera):
                </p>
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                  {filtered.map((it, i) => {
                    const solar = isSolarItem(it);
                    return (
                      <button
                        key={it.id}
                        type="button"
                        onClick={() => setSlideIdx(i)}
                        className="group flex items-center gap-3 rounded-2xl border border-white/15 bg-black/30 p-3 text-left transition-all hover:border-amber-400 hover:bg-black/45"
                      >
                        <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-xl bg-[#163628]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={it.cover_image || "/images/salento-uliveto.jpg"}
                            alt=""
                            className="h-full w-full object-cover transition-transform group-hover:scale-105"
                          />
                          <span className="absolute top-1 left-1 rounded bg-black/75 px-1.5 py-0.5 text-[10px] font-bold">
                            {solar ? "🪐" : "🌿"}
                          </span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-bold text-white">
                            {i + 1}. {it.titolo}
                          </div>
                          <div className="mt-0.5 truncate text-xs text-emerald-300">
                            👥 {it.team}
                          </div>
                          <div className="mt-1 flex items-center gap-2 text-[10px] text-white/70">
                            <span>{it.classe_corso}</span>
                            <span>·</span>
                            <span>{LANG_FLAGS[it.lingua] || "🇮🇹 IT"}</span>
                            <span>·</span>
                            <span className="font-code">#{it.codice_breve}</span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </main>
      )}

      {/* ==================================================================== */}
      {/* SLIDE 0..N-1: PRESENTAZIONE INTERATTIVA DEL SINGOLO PROGETTO         */}
      {/* ==================================================================== */}
      {currentItem && (
        <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 py-5 sm:px-8">
          {/* PROJECT STAGE HEADER */}
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full bg-amber-400 px-3 py-0.5 font-black text-[#1a140c]">
                  {isNightItem(currentItem)
                    ? "🔦 Opzione C · 5 Notti in Masseria"
                    : isSolarItem(currentItem)
                    ? "🪐 Opzione B · Sistema Solare"
                    : "🌿 Opzione A · Tour Virtuale"}
                </span>
                <span className="rounded-full bg-white/15 px-2.5 py-0.5 font-bold text-white">
                  {currentItem.classe_corso}
                </span>
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-semibold">
                  {LANG_FLAGS[currentItem.lingua] || "🇮🇹 IT"}
                </span>
                <span className="font-code text-white/70">
                  #{currentItem.codice_breve}
                </span>
              </div>
              <h1 className="font-editorial mt-1.5 text-2xl font-semibold text-white sm:text-3xl">
                {currentItem.titolo}
              </h1>
              <p className="text-xs text-emerald-200 sm:text-sm">
                👥 <strong>{currentItem.team}</strong> · 📍 {currentItem.territorio}
                {currentItem.slogan ? ` — "${currentItem.slogan}"` : ""}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isSpeaking ? (
                <button
                  type="button"
                  onClick={stopVoice}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white"
                >
                  <VolumeX className="h-4 w-4" />
                  Stop Voce AI
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    if (isSolarItem(currentItem) && activePlanet) {
                      void speak(
                        `${activePlanet.name}. ${activePlanet.description} Ricetta: ${activePlanet.recipe}`,
                        currentItem.lingua
                      );
                    } else if (activeScene) {
                      void speak(
                        `${activeScene.title}. ${activeScene.story}`,
                        currentItem.lingua
                      );
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500"
                >
                  <Volume2 className="h-4 w-4" />
                  Voce AI
                </button>
              )}

              <Link
                href={`/tour/${currentItem.codice_breve}`}
                target="_blank"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20"
              >
                Apri Scheda Completa
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* STAGE + OPTIONAL QR AUDIENCE SIDEBAR */}
          <div
            className={`grid flex-1 grid-cols-1 items-start gap-5 ${
              showQrPanel ? "lg:grid-cols-12" : ""
            }`}
          >
            <div className={showQrPanel ? "lg:col-span-9" : ""}>
              {/* ===== VIEW A: TOUR VIRTUALE INTERATTIVO ===== */}
              {!isSolarItem(currentItem) && activeScene && (
                <div>
                  <div className="mb-3 flex flex-wrap gap-2">
                    {scenes.map((sc, i) => {
                      const th = THEME_LABELS[sc.theme] || { icon: "📍", label: "" };
                      return (
                        <button
                          key={sc.id || i}
                          type="button"
                          onClick={() => {
                            setSceneIdx(i);
                            setOpenHs(null);
                            stopVoice();
                          }}
                          className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all ${
                            i === sceneIdx
                              ? "border-amber-300 bg-amber-400 text-[#1a140c]"
                              : "border-white/20 bg-white/10 text-white hover:bg-white/20"
                          }`}
                        >
                          {th.icon} {i + 1}. {sc.title}
                        </button>
                      );
                    })}
                  </div>

                  <div className="relative aspect-video w-full overflow-hidden rounded-3xl border-2 border-white/20 bg-black shadow-2xl">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={activeScene.image}
                      alt={activeScene.title}
                      className="h-full w-full object-cover"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/82" />

                    {(activeScene.hotspots || []).map((h) => (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => setOpenHs(h)}
                        style={{ left: `${h.x}%`, top: `${h.y}%` }}
                        className="absolute z-10 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-amber-400 bg-[#faf8f4] text-xl shadow-xl transition-transform hover:scale-115"
                      >
                        <span>{h.icon}</span>
                        <span className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 rounded-full bg-black/85 px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap text-white">
                          {h.title}
                        </span>
                      </button>
                    ))}

                    {openHs && (
                      <div className="absolute top-4 right-4 z-20 w-[min(360px,calc(100%-2rem))] rounded-2xl border-2 border-amber-400 bg-[#faf8f4]/98 p-4 text-[#1a241f] shadow-2xl">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="font-editorial text-base font-bold">
                            {openHs.icon} {openHs.title}
                          </h4>
                          <button
                            type="button"
                            onClick={() => setOpenHs(null)}
                            className="rounded p-1 text-[#6f7d75]"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                        <p className="mt-2 text-xs leading-relaxed text-[#4a5951]">
                          {openHs.text}
                        </p>
                        {openHs.fact && (
                          <div className="mt-2 rounded-lg bg-[#e6f0ea] px-2.5 py-1.5 text-[11px] font-medium text-[#1b4332]">
                            🌿 {openHs.fact}
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            void speak(
                              `${openHs.title}. ${openHs.text}`,
                              currentItem.lingua
                            )
                          }
                          className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#1b4332] px-3 py-1.5 text-xs font-semibold text-white"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                          Ascolta
                        </button>
                      </div>
                    )}

                    <div className="pointer-events-none absolute inset-x-5 bottom-4">
                      <div className="mb-1 flex flex-wrap gap-2 text-xs font-bold text-amber-300">
                        <span>
                          {THEME_LABELS[activeScene.theme]?.icon}{" "}
                          {THEME_LABELS[activeScene.theme]?.label}
                        </span>
                        {activeScene.place && (
                          <span className="inline-flex items-center gap-1 text-white/90">
                            <MapPin className="h-3.5 w-3.5" />
                            {activeScene.place}
                          </span>
                        )}
                      </div>
                      <h2 className="font-editorial text-2xl font-semibold text-white drop-shadow">
                        {activeScene.title}
                      </h2>
                      <p className="mt-1 max-w-3xl text-sm text-[#e6efe9] drop-shadow">
                        {activeScene.story}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* ===== VIEW B: SISTEMA SOLARE DELLE CULTIVAR LIVE ===== */}
              {isSolarItem(currentItem) && activePlanet && (
                <div className="rounded-3xl border border-white/15 bg-white/6 p-5 backdrop-blur-md">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      {planets.map((p, i) => (
                        <button
                          key={p.id || i}
                          type="button"
                          onClick={() => {
                            setSolarQuizMode(false);
                            setPlanetIdx(i);
                            stopVoice();
                          }}
                          className={`rounded-full border px-3 py-1 text-xs font-bold ${
                            !solarQuizMode && i === planetIdx
                              ? "border-amber-300 bg-amber-400 text-[#1a140c]"
                              : "border-white/20 bg-white/10 text-white hover:bg-white/20"
                          }`}
                        >
                          {p.emoji} {p.name}
                          {p.custom ? " ✨" : ""}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setSolarQuizMode((v) => !v);
                        setQuizIdx(0);
                        setQuizScore(0);
                        setQuizPicked(null);
                        setQuizDone(false);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
                    >
                      <Gamepad2 className="h-4 w-4" />
                      {solarQuizMode
                        ? "Torna ai Pianeti"
                        : "Quiz in Diretta con la Sala!"}
                    </button>
                  </div>

                  {!solarQuizMode ? (
                    <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-12">
                      {/* Static crisp orbital map for presentation clarity */}
                      <div className="md:col-span-6">
                        <div className="relative mx-auto aspect-square w-full max-w-[420px] rounded-full border border-white/15 bg-[radial-gradient(circle,rgba(253,224,71,0.16),rgba(12,26,19,0.95)_70%)]">
                          <div className="absolute top-1/2 left-1/2 flex h-20 w-20 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full bg-[radial-gradient(circle,#fef08a,#d97706)] text-[#231811] shadow-[0_0_40px_rgba(253,224,71,0.55)]">
                            <span className="text-xl">☀️</span>
                            <span className="text-[9px] font-black uppercase">
                              Salento
                            </span>
                          </div>
                          {planets.map((p, i) => {
                            const rPct =
                              20 + (i * 25) / Math.max(1, planets.length - 1);
                            const ang =
                              (i / Math.max(1, planets.length)) * Math.PI * 2 -
                              Math.PI / 2;
                            const x = 50 + Math.cos(ang) * rPct;
                            const y = 50 + Math.sin(ang) * rPct;
                            const isSel = i === planetIdx;
                            return (
                              <React.Fragment key={p.id || i}>
                                <div
                                  style={{
                                    width: `${rPct * 2}%`,
                                    height: `${rPct * 2}%`,
                                  }}
                                  className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-white/15"
                                />
                                <button
                                  type="button"
                                  onClick={() => setPlanetIdx(i)}
                                  style={{
                                    left: `${x}%`,
                                    top: `${y}%`,
                                    backgroundColor: p.color,
                                  }}
                                  className={`absolute flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white text-xl shadow-lg transition-transform ${
                                    isSel
                                      ? "z-10 scale-125 ring-4 ring-amber-300"
                                      : "hover:scale-110"
                                  }`}
                                  title={p.name}
                                >
                                  {p.emoji}
                                </button>
                              </React.Fragment>
                            );
                          })}
                        </div>
                      </div>

                      {/* Selected planet card */}
                      <div className="rounded-2xl border border-white/15 bg-black/30 p-5 md:col-span-6">
                        {activePlanet.image && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={activePlanet.image}
                            alt={activePlanet.name}
                            className="mb-3 h-40 w-full rounded-xl object-cover"
                          />
                        )}
                        <div className="text-xs font-bold text-amber-300 uppercase">
                          {activePlanet.subtitle} · {activePlanet.season}
                        </div>
                        <h2 className="font-editorial mt-1 text-2xl font-semibold text-white">
                          {activePlanet.emoji} {activePlanet.name}
                        </h2>
                        <p className="mt-2 text-sm leading-relaxed text-[#e6efe9]">
                          {activePlanet.description}
                        </p>
                        <div className="mt-3 space-y-1 text-xs text-[#c8e0d2]">
                          <div>
                            <strong className="text-amber-200">🍝 Ricetta Km 0:</strong>{" "}
                            {activePlanet.recipe}
                          </div>
                          <div>
                            <strong className="text-amber-200">📍 Zona:</strong>{" "}
                            {activePlanet.zone}
                          </div>
                          <div>
                            <strong className="text-amber-200">✨ Curiosità:</strong>{" "}
                            {activePlanet.curiosity}
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* LIVE AUDIENCE QUIZ */
                    <div className="mx-auto max-w-2xl py-4">
                      {quizDone ? (
                        <div className="text-center">
                          <Trophy className="mx-auto h-12 w-12 text-amber-400" />
                          <h3 className="font-editorial mt-2 text-2xl font-semibold">
                            Quiz Platea Completato! {quizScore} / {planets.length}
                          </h3>
                          <button
                            type="button"
                            onClick={() => {
                              setQuizIdx(0);
                              setQuizScore(0);
                              setQuizPicked(null);
                              setQuizDone(false);
                            }}
                            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-black text-[#1a140c]"
                          >
                            <RotateCcw className="h-4 w-4" />
                            Rigioca
                          </button>
                        </div>
                      ) : (
                        planets[quizIdx] && (
                          <div>
                            <div className="mb-2 flex justify-between text-xs text-amber-200">
                              <span>
                                Domanda {quizIdx + 1} / {planets.length}
                              </span>
                              <span>⭐ Punti Sala: {quizScore}</span>
                            </div>
                            <h3 className="font-editorial mb-4 text-xl font-semibold text-white">
                              {planets[quizIdx].emoji} {planets[quizIdx].quizQuestion}
                            </h3>
                            <div className="space-y-2">
                              {planets[quizIdx].quizOptions.map((opt, oi) => {
                                const isRight = oi === planets[quizIdx].quizCorrect;
                                const cls =
                                  quizPicked === null
                                    ? "border-white/20 bg-white/10 hover:bg-white/20"
                                    : isRight
                                    ? "border-emerald-400 bg-emerald-700"
                                    : oi === quizPicked
                                    ? "border-red-400 bg-red-800"
                                    : "border-white/10 bg-white/5 opacity-50";
                                return (
                                  <button
                                    key={oi}
                                    type="button"
                                    onClick={() => {
                                      if (quizPicked !== null) return;
                                      setQuizPicked(oi);
                                      if (isRight) setQuizScore((s) => s + 1);
                                    }}
                                    className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-sm font-semibold ${cls}`}
                                  >
                                    <span>{opt}</span>
                                    {quizPicked !== null && isRight && (
                                      <CheckCircle2 className="h-5 w-5" />
                                    )}
                                    {quizPicked !== null &&
                                      oi === quizPicked &&
                                      !isRight && <XCircle className="h-5 w-5" />}
                                  </button>
                                );
                              })}
                            </div>
                            {quizPicked !== null && (
                              <div className="mt-4 text-right">
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (quizIdx + 1 >= planets.length) {
                                      setQuizDone(true);
                                    } else {
                                      setQuizIdx((i) => i + 1);
                                      setQuizPicked(null);
                                    }
                                  }}
                                  className="rounded-xl bg-amber-400 px-5 py-2 text-xs font-black text-[#1a140c]"
                                >
                                  Prossima →
                                </button>
                              </div>
                            )}
                          </div>
                        )
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* ===== VIEW C: 5 NOTTI IN MASSERIA (CUSTODI-BOT) ===== */}
              {isNightItem(currentItem) && (
                <div className="rounded-3xl border border-emerald-500/35 bg-[#0a120e] p-6">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <span className="font-code text-xs font-bold text-emerald-400 uppercase">
                        ● REC · Sala Controllo Masseria ({(currentItem.tour_json?.guardians || []).length} Custodi-Bot)
                      </span>
                      <h2 className="font-editorial mt-1 text-2xl font-semibold text-white">
                        I Custodi Meccanici delle Cultivar Salentine
                      </h2>
                    </div>
                    <Link
                      href={`/tour/${currentItem.codice_breve}`}
                      target="_blank"
                      className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-xs font-black text-[#070a08] hover:bg-emerald-400"
                    >
                      🔦 Avvia la Notte in Diretta (12 AM → 6 AM) ↗
                    </Link>
                  </div>
                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    {(currentItem.tour_json?.guardians || []).map((g) => (
                      <div
                        key={g.id}
                        className="rounded-2xl border border-white/15 bg-black/40 p-4"
                      >
                        <div className="flex items-center gap-3">
                          <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/20 bg-[#122b20] text-3xl">
                            {g.emoji}
                          </span>
                          <div>
                            <h3 className="font-editorial text-base font-semibold text-white">
                              {g.name} {g.custom ? "✨" : ""}
                            </h3>
                            <p className="text-xs font-bold text-amber-300">
                              🌿 {g.cultivar}
                            </p>
                          </div>
                        </div>
                        <p className="mt-2 text-xs leading-relaxed text-[#c8ddd0]">
                          {g.description}
                        </p>
                        <p className="mt-1.5 text-[11px] text-emerald-300">
                          🍝 {g.recipe}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* RIGHT AUDIENCE QR PANEL */}
            {showQrPanel && (
              <aside className="rounded-3xl border border-amber-400/40 bg-white p-5 text-center text-[#1a241f] shadow-2xl lg:col-span-3">
                <span className="inline-block rounded-full bg-[#e6f0ea] px-3 py-0.5 text-[10px] font-extrabold text-[#1b4332] uppercase">
                  📱 Prova dal tuo telefono
                </span>
                <h3 className="font-editorial mt-2 text-lg font-semibold">
                  Inquadra il QR Code
                </h3>
                <p className="mt-1 text-xs text-[#4a5951]">
                  Esplora questo progetto sul tuo smartphone o sul visore Meta Quest in diretta!
                </p>
                {qrDataUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={qrDataUrl}
                    alt="QR Code progetto"
                    className="mx-auto my-3 h-52 w-52 rounded-2xl border border-[#e3ddd0] p-2"
                  />
                )}
                <div className="font-code text-xs font-bold text-[#1b4332]">
                  #{currentItem.codice_breve}
                </div>
                <div className="mt-1 text-xs font-semibold text-[#4a5951]">
                  {currentItem.team}
                </div>
                <div className="mt-1 text-[11px] text-[#6f7d75]">
                  {currentItem.classe_corso}
                </div>
              </aside>
            )}
          </div>
        </main>
      )}
    </div>
  );
}
