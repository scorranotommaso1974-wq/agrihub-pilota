"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import {
  Volume2,
  VolumeX,
  Glasses,
  ChevronLeft,
  ChevronRight,
  MapPin,
  ExternalLink,
  Copy,
  Check,
  QrCode,
  X,
  ArrowLeft,
  Play,
  Square,
} from "lucide-react";

type PlatformId = "pilota" | "inclusione" | "esperienze";
type ThemeId = "cultivar" | "sensoriale" | "ricette" | "tradizioni";
type LangId = "it-IT" | "en-GB" | "es-ES";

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
  theme: ThemeId;
  title: string;
  place?: string;
  story: string;
  senses?: string[];
  tags?: string;
  image: string;
  hotspots: Hotspot[];
}

export interface PublishedTourRecord {
  codice_breve: string;
  created_at: string;
  titolo: string;
  slogan: string;
  team: string;
  classe_corso: string;
  territorio: string;
  piattaforma: string;
  lingua: string;
  num_tappe: number;
  tour_json: {
    scenes?: TourScene[];
  };
}

const TTS_ENDPOINT = "https://contascuola-app.vercel.app/api/tts";

const PLATFORMS: Record<
  PlatformId,
  { icon: string; name: string; url: string; tagline: string }
> = {
  pilota: {
    icon: "🌱",
    name: "Agri-Hub Pilota (Taviano)",
    url: "https://agrihub-pilota.vercel.app/",
    tagline:
      "Osservatorio mercati ortofrutta e fiori, tracciabilità QR e filiera corta salentina.",
  },
  inclusione: {
    icon: "🤝",
    name: "AgriHub Inclusione",
    url: "https://agrihub-inclusione.vercel.app/",
    tagline:
      "Agricoltura sociale, accessibilità universale e percorsi sensoriali inclusivi.",
  },
  esperienze: {
    icon: "🧭",
    name: "AgriHub Esperienze",
    url: "https://agrihub-esperienze.vercel.app/",
    tagline:
      "Turismo rurale esperienziale, laboratori del gusto Km 0, masserie e tradizioni.",
  },
};

const THEMES: Record<ThemeId, { icon: string; label: string; badgeClass: string }> = {
  cultivar: {
    icon: "🌿",
    label: "Cultivar Storiche Salentine",
    badgeClass: "bg-[#e6f0ea] text-[#1b4332] border-[#b7d6c4]",
  },
  sensoriale: {
    icon: "👃",
    label: "Percorsi Sensoriali",
    badgeClass: "bg-[#ede9fe] text-[#5b21b6] border-[#c4b5fd]",
  },
  ricette: {
    icon: "🍝",
    label: "Ricette Tipiche Km 0",
    badgeClass: "bg-[#f8ebe5] text-[#9a4626] border-[#e7bfb0]",
  },
  tradizioni: {
    icon: "🏛️",
    label: "Tradizioni Contadine",
    badgeClass: "bg-[#fef3c7] text-[#92400e] border-[#fcd34d]",
  },
};

const LANG_META: Record<LangId, { flag: string; label: string; style: string }> = {
  "it-IT": {
    flag: "🇮🇹",
    label: "Italiano",
    style: "Narratore caloroso e naturale che presenta un tour culturale nel Salento.",
  },
  "en-GB": {
    flag: "🇬🇧",
    label: "English",
    style: "Warm, engaging Mediterranean cultural guide presenting a Salento heritage virtual tour in natural British English.",
  },
  "es-ES": {
    flag: "🇪🇸",
    label: "Español",
    style: "Guía cultural cálido y natural presentando un recorrido por el patrimonio y sabores de Salento en español.",
  },
};

export function TourViewerClient({ tour }: { tour: PublishedTourRecord }) {
  const scenes = tour.tour_json?.scenes ?? [];
  const [idx, setIdx] = useState(0);
  const [openHs, setOpenHs] = useState<Hotspot | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isAuto, setIsAuto] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [copied, setCopied] = useState(false);
  const [vrOpen, setVrOpen] = useState(false);
  const [vrReady, setVrReady] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const autoRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const vrMountRef = useRef<HTMLDivElement | null>(null);

  const langKey = (
    tour.lingua in LANG_META ? tour.lingua : "it-IT"
  ) as LangId;
  const langInfo = LANG_META[langKey];
  const platformKey = (
    tour.piattaforma in PLATFORMS ? tour.piattaforma : "pilota"
  ) as PlatformId;
  const platform = PLATFORMS[platformKey];
  const sc = scenes[idx];

  useEffect(() => {
    return () => {
      stopVoice();
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!qrOpen || typeof window === "undefined") return;
    const shareUrl = `${window.location.origin}/tour/${tour.codice_breve}`;
    void QRCode.toDataURL(shareUrl, { width: 260, margin: 2 }).then(setQrDataUrl);
  }, [qrOpen, tour.codice_breve]);

  useEffect(() => {
    if (!vrOpen) return;
    const w = window as unknown as { AFRAME?: unknown };
    if (w.AFRAME) {
      setVrReady(true);
      return;
    }
    const existing = document.querySelector('script[data-aframe="1"]');
    if (existing) {
      existing.addEventListener("load", () => setVrReady(true));
      return;
    }
    const s = document.createElement("script");
    s.src = "https://aframe.io/releases/1.6.0/aframe.min.js";
    s.dataset.aframe = "1";
    s.onload = () => setVrReady(true);
    document.head.appendChild(s);
  }, [vrOpen]);

  useEffect(() => {
    if (!vrOpen || !vrReady || !vrMountRef.current || !sc) return;
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const resolvedImg = sc.image.startsWith("/") ? origin + sc.image : sc.image;
    const cards = (sc.hotspots || [])
      .slice(0, 4)
      .map((h, i) => {
        const angle = (-45 + i * 30) * (Math.PI / 180);
        const r = 4.2;
        const x = (Math.sin(angle) * r).toFixed(2);
        const z = (-Math.cos(angle) * r).toFixed(2);
        const rotY = 45 - i * 30;
        const safeT = (h.title || "").replace(/"/g, "'");
        const safeB = (h.text || "").slice(0, 120).replace(/"/g, "'");
        return `
          <a-entity position="${x} 1.65 ${z}" rotation="0 ${rotY} 0">
            <a-plane width="2.1" height="1.05" color="#163628" opacity="0.9" material="shader:flat"></a-plane>
            <a-text value="${safeT}\n\n${safeB}" align="center" width="1.95" color="#faf8f4" position="0 0 0.02"></a-text>
          </a-entity>
        `;
      })
      .join("");
    const safeTitle = (sc.title || "").replace(/"/g, "'");
    vrMountRef.current.innerHTML = `
      <a-scene embedded vr-mode-ui="enabled: true" style="width:100%;height:100%;">
        <a-sky src="${resolvedImg}" rotation="0 -90 0"></a-sky>
        <a-entity position="0 3.1 -4.4">
          <a-plane width="4.5" height="0.72" color="#1b4332" opacity="0.92"></a-plane>
          <a-text value="${safeTitle}" align="center" width="4.2" color="#faf8f4" position="0 0 0.02"></a-text>
        </a-entity>
        ${cards}
        <a-entity camera look-controls wasd-controls position="0 1.6 0">
          <a-cursor color="#fde047"></a-cursor>
        </a-entity>
      </a-scene>
    `;
  }, [vrOpen, vrReady, sc]);

  function stopVoice() {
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
  }

  function fallbackSpeech(text: string, onEnd?: () => void) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setIsSpeaking(false);
      onEnd?.();
      return;
    }
    const u = new SpeechSynthesisUtterance(text);
    u.lang = langKey;
    u.onend = () => {
      setIsSpeaking(false);
      onEnd?.();
    };
    u.onerror = () => {
      setIsSpeaking(false);
      onEnd?.();
    };
    setIsSpeaking(true);
    window.speechSynthesis.speak(u);
  }

  async function speak(text: string, onEnd?: () => void) {
    stopVoice();
    if (!text.trim()) {
      onEnd?.();
      return;
    }
    setIsSpeaking(true);
    try {
      const res = await fetch(TTS_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: text.slice(0, 650),
          voice: "Aoede",
          lang: langKey,
          style: langInfo.style,
        }),
      });
      if (!res.ok) throw new Error("TTS failed");
      const url = URL.createObjectURL(await res.blob());
      const a = new Audio(url);
      audioRef.current = a;
      a.onended = () => {
        URL.revokeObjectURL(url);
        if (audioRef.current === a) audioRef.current = null;
        setIsSpeaking(false);
        onEnd?.();
      };
      a.onerror = () => {
        URL.revokeObjectURL(url);
        fallbackSpeech(text, onEnd);
      };
      await a.play();
    } catch {
      fallbackSpeech(text, onEnd);
    }
  }

  function speakCurrent(onEnd?: () => void) {
    if (!sc) return;
    const hsText = (sc.hotspots || []).map((h) => `${h.title}: ${h.text}`).join(" ");
    void speak(`${sc.title}. ${sc.story} ${hsText}`, onEnd);
  }

  function toggleAuto() {
    if (isAuto) {
      autoRef.current = false;
      setIsAuto(false);
      if (timerRef.current) clearTimeout(timerRef.current);
      stopVoice();
      return;
    }
    autoRef.current = true;
    setIsAuto(true);
    const playAt = (i: number) => {
      if (!autoRef.current) return;
      setIdx(i);
      setOpenHs(null);
      const item = scenes[i];
      if (!item) return;
      const hsText = (item.hotspots || []).map((h) => `${h.title}: ${h.text}`).join(" ");
      void speak(`${item.title}. ${item.story} ${hsText}`, () => {
        if (!autoRef.current) return;
        if (i < scenes.length - 1) {
          timerRef.current = setTimeout(() => playAt(i + 1), 1200);
        } else {
          autoRef.current = false;
          setIsAuto(false);
        }
      });
    };
    playAt(idx);
  }

  async function copyLink() {
    if (typeof window === "undefined") return;
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (!sc) {
    return (
      <div className="mx-auto max-w-4xl px-5 py-16 text-center">
        <p className="text-sm text-[#4a5951]">Questo tour non contiene tappe.</p>
        <Link href="/tour-builder" className="mt-4 inline-block text-sm font-bold text-[#1b4332] underline">
          Torna al Virtual Tour Builder
        </Link>
      </div>
    );
  }

  const th = THEMES[sc.theme] || THEMES.cultivar;

  return (
    <div className="min-h-screen bg-[#faf8f4]">
      <section className="border-b border-[#e3ddd0] bg-gradient-to-r from-[#122b20] via-[#1b4332] to-[#7c371d] text-[#faf8f4]">
        <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Link
                href="/tour-builder"
                className="inline-flex items-center gap-1 rounded-full border border-white/25 bg-white/10 px-3 py-1 font-semibold hover:bg-white/20"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Galleria &amp; Builder
              </Link>
              <span className="rounded-full bg-amber-500/25 px-3 py-1 font-bold text-amber-200">
                {tour.classe_corso}
              </span>
              <span className="rounded-full bg-white/15 px-2.5 py-1 font-semibold">
                {langInfo.flag} {langInfo.label}
              </span>
              <span className="font-code rounded-full bg-black/30 px-2.5 py-1 text-white/85">
                #{tour.codice_breve}
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={toggleAuto}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#b85d3b] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#9a4626]"
              >
                {isAuto ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {isAuto ? "Ferma Auto-Tour" : "Auto-Tour AI"}
              </button>
              <button
                type="button"
                onClick={() => (isSpeaking ? stopVoice() : speakCurrent())}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/30 bg-white/10 px-3 py-1.5 text-xs font-semibold hover:bg-white/20"
              >
                {isSpeaking ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                {isSpeaking ? "Stop" : "Voce AI"}
              </button>
              <button
                type="button"
                onClick={() => setVrOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/30 bg-white/10 px-3 py-1.5 text-xs font-semibold hover:bg-white/20"
              >
                <Glasses className="h-3.5 w-3.5" />
                VR 360°
              </button>
              <button
                type="button"
                onClick={() => setQrOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/30 bg-white/10 px-3 py-1.5 text-xs font-semibold hover:bg-white/20"
              >
                <QrCode className="h-3.5 w-3.5" />
                QR
              </button>
              <button
                type="button"
                onClick={() => void copyLink()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/30 bg-white/10 px-3 py-1.5 text-xs font-semibold hover:bg-white/20"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? "Link Copiato" : "Condividi"}
              </button>
            </div>
          </div>

          <h1 className="font-editorial text-2xl font-semibold sm:text-4xl">
            {tour.titolo}
          </h1>
          <p className="mt-1.5 text-sm text-[#e6efe9]">
            {tour.slogan} — <span className="font-semibold text-amber-200">{tour.team}</span> ·{" "}
            {tour.territorio}
          </p>
        </div>
      </section>

      <main className="mx-auto max-w-7xl px-5 py-7 sm:px-8">
        {/* MENU TAPPE */}
        <div className="mb-4 flex flex-wrap gap-2">
          {scenes.map((item, i) => {
            const itemTh = THEMES[item.theme] || THEMES.cultivar;
            return (
              <button
                key={item.id || i}
                type="button"
                onClick={() => {
                  setIdx(i);
                  setOpenHs(null);
                  stopVoice();
                }}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all ${
                  i === idx
                    ? "border-[#1b4332] bg-[#1b4332] text-white"
                    : "border-[#e3ddd0] bg-white text-[#1a241f] hover:border-[#1b4332]"
                }`}
              >
                {itemTh.icon} {i + 1}. {item.title}
              </button>
            );
          })}
        </div>

        {/* STAGE INTERATTIVO */}
        <div className="relative aspect-video w-full overflow-hidden rounded-2xl border-2 border-[#e3ddd0] bg-[#122b20] shadow-xl">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={sc.image}
            alt={sc.title}
            className="h-full w-full object-cover"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/82" />

          {(sc.hotspots || []).map((h) => (
            <button
              key={h.id}
              type="button"
              onClick={() => setOpenHs(h)}
              style={{ left: `${h.x}%`, top: `${h.y}%` }}
              className="absolute z-10 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-[#b85d3b] bg-[#faf8f4] text-lg shadow-xl transition-transform hover:scale-115"
            >
              <span>{h.icon}</span>
              <span className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 rounded-full bg-[#122b20]/90 px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap text-white">
                {h.title}
              </span>
            </button>
          ))}

          {openHs && (
            <div className="absolute top-4 right-4 z-20 w-[min(360px,calc(100%-2rem))] rounded-2xl border-2 border-[#b85d3b] bg-[#faf8f4]/98 p-4 text-[#1a241f] shadow-2xl">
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
                <div className="mt-2 rounded-lg border-l-3 border-[#1b4332] bg-[#e6f0ea] px-2.5 py-1.5 text-[11px] font-medium text-[#1b4332]">
                  🌿 {openHs.fact}
                </div>
              )}
              <button
                type="button"
                onClick={() =>
                  void speak(`${openHs.title}. ${openHs.text} ${openHs.fact || ""}`)
                }
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#1b4332] px-3 py-1.5 text-xs font-semibold text-white"
              >
                <Volume2 className="h-3.5 w-3.5" />
                Ascolta
              </button>
            </div>
          )}

          <div className="absolute inset-x-4 bottom-4 flex flex-wrap items-end justify-between gap-3 text-white">
            <div className="max-w-2xl">
              <div className="mb-1.5 flex flex-wrap gap-1.5">
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${th.badgeClass}`}
                >
                  {th.icon} {th.label}
                </span>
                {sc.place && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-0.5 text-[11px] font-semibold">
                    <MapPin className="h-3 w-3" />
                    {sc.place}
                  </span>
                )}
              </div>
              <h2 className="font-editorial text-xl font-semibold sm:text-2xl">
                {sc.title}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#e6efe9] sm:text-sm">
                {sc.story}
              </p>
            </div>

            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setIdx((idx - 1 + scenes.length) % scenes.length);
                  setOpenHs(null);
                  stopVoice();
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-white/30 bg-black/55 px-3 py-1.5 text-xs font-semibold hover:bg-black/75"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prec
              </button>
              <button
                type="button"
                onClick={() => {
                  setIdx((idx + 1) % scenes.length);
                  setOpenHs(null);
                  stopVoice();
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-white/30 bg-black/55 px-3 py-1.5 text-xs font-semibold hover:bg-black/75"
              >
                Succ
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* CTA PIATTAFORMA PROMOSSA */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#b7d6c4] bg-white p-5 shadow-xs">
          <div>
            <p className="text-xs font-bold tracking-wider text-[#1b4332] uppercase">
              Piattaforma Territoriale Promossa
            </p>
            <h3 className="font-editorial mt-0.5 text-lg font-semibold text-[#1a241f]">
              {platform.icon} {platform.name}
            </h3>
            <p className="text-xs text-[#4a5951]">{platform.tagline}</p>
          </div>
          <a
            href={platform.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl bg-[#1b4332] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#2d6a4f]"
          >
            Esplora {platform.name}
            <ExternalLink className="h-4 w-4" />
          </a>
        </div>
      </main>

      {/* MODAL QR CODE */}
      {qrOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setQrOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-[#e3ddd0] bg-white p-6 text-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-editorial text-lg font-semibold text-[#1a241f]">
              QR Code del Tour #{tour.codice_breve}
            </h3>
            <p className="mt-1 text-xs text-[#6f7d75]">
              Inquadra con smartphone o visore Meta Quest per aprire subito il tour!
            </p>
            {qrDataUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qrDataUrl}
                alt="QR Code Tour"
                className="mx-auto my-4 h-56 w-56 rounded-xl border border-[#e3ddd0] p-2"
              />
            )}
            <p className="text-xs font-bold text-[#1b4332]">{tour.titolo}</p>
            <p className="text-[11px] text-[#6f7d75]">{tour.team} · {tour.classe_corso}</p>
            <button
              type="button"
              onClick={() => setQrOpen(false)}
              className="mt-4 w-full rounded-xl bg-[#1b4332] py-2 text-xs font-semibold text-white"
            >
              Chiudi
            </button>
          </div>
        </div>
      )}

      {/* VR 360 MODAL */}
      {vrOpen && (
        <div className="fixed inset-0 z-50 flex flex-col bg-black text-white">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#b85d3b] bg-[#122b20] px-4 py-2.5">
            <span className="text-sm font-bold">🥽 VR 360° · {sc.title}</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setIdx((idx - 1 + scenes.length) % scenes.length)}
                className="rounded-lg border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-semibold"
              >
                ← Prec
              </button>
              <button
                type="button"
                onClick={() => setIdx((idx + 1) % scenes.length)}
                className="rounded-lg border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-semibold"
              >
                Succ →
              </button>
              <button
                type="button"
                onClick={() => {
                  stopVoice();
                  setVrOpen(false);
                }}
                className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold"
              >
                ✕ Esci VR
              </button>
            </div>
          </div>
          <div ref={vrMountRef} className="relative flex-1">
            {!vrReady && (
              <div className="flex h-full items-center justify-center text-sm text-amber-200">
                🥽 Caricamento ambiente WebXR 360°...
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
