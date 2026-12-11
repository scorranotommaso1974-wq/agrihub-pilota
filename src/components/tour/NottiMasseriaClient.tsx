"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import {
  ArrowLeft,
  BatteryCharging,
  Camera,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Flashlight,
  Gamepad2,
  Globe2,
  Lock,
  Plus,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldAlert,
  Sparkles,
  Trash2,
  Trophy,
  Unlock,
  Upload,
  Volume2,
  VolumeX,
  Wrench,
  XCircle,
} from "lucide-react";

type Mode = "gioca" | "archivio" | "crea" | "galleria";
type GameStatus = "idle" | "playing" | "won" | "lost";

export interface MasseriaGuardian {
  id: string;
  name: string;
  role: string;
  emoji: string;
  accent: string;
  cultivar: string;
  recipe: string;
  homeCam: number; // 0..5
  preferredDoor: "left" | "right";
  description: string;
  image?: string;
  quizQuestion: string;
  quizOptions: string[];
  quizCorrect: number;
  custom?: boolean;
}

interface NightReceipt {
  codice_breve: string;
  titolo: string;
  team: string;
  classe_corso: string;
  shareUrl: string;
  qrDataUrl: string;
}

interface GalleryNightItem {
  id: number;
  created_at: string;
  codice_breve: string;
  titolo: string;
  team: string;
  classe_corso: string;
  piattaforma: string;
  num_tappe: number;
}

interface Props {
  initialGuardians?: MasseriaGuardian[];
  initialTeam?: string;
  initialCorso?: string;
  publishedCode?: string;
}

const STORAGE_KEY = "agrihub_notti_masseria_v1";

const CAMERAS = [
  { id: 0, code: "CAM 01", name: "Uliveto Secolare", img: "/images/salento-uliveto.jpg", x: 18, y: 22 },
  { id: 1, code: "CAM 02", name: "Campi & Serre Taviano", img: "/images/salento-hero.jpg", x: 52, y: 18 },
  { id: 2, code: "CAM 03", name: "Cantina Negroamaro", img: "https://upload.wikimedia.org/wikipedia/commons/thumb/7/75/Vigneto_in_via_Campi.jpg/1280px-Vigneto_in_via_Campi.jpg", x: 82, y: 28 },
  { id: 3, code: "CAM 04", name: "Orto delle Carote PAT", img: "https://upload.wikimedia.org/wikipedia/commons/thumb/3/3c/Vegetable_garden_1.JPG/1280px-Vegetable_garden_1.JPG", x: 20, y: 60 },
  { id: 4, code: "CAM 05", name: "Cucina Ciceri e Tria", img: "https://upload.wikimedia.org/wikipedia/commons/thumb/5/52/Ciceri_e_Tria_2.JPG/1280px-Ciceri_e_Tria_2.JPG", x: 52, y: 56 },
  { id: 5, code: "CAM 06", name: "Corte & Muretti UNESCO", img: "https://upload.wikimedia.org/wikipedia/commons/thumb/d/de/Masseria_Cippano.jpg/1280px-Masseria_Cippano.jpg", x: 80, y: 64 },
];

const DEFAULT_GUARDIANS: MasseriaGuardian[] = [
  {
    id: "gufo_ulivo",
    name: "Gufo Ulivo-Bot",
    role: "Custode Notturno dell'Oro Verde",
    emoji: "🦉",
    accent: "#84cc16",
    cultivar: "Olivo Cellina di Nardò & Ogliarola",
    recipe: "Frisella integrale con Olio EVO salentino",
    homeCam: 0,
    preferredDoor: "left",
    description:
      "Sorvola silenzioso gli ulivi monumentali di notte e controlla che nessuno sprechi l'olio extravergine nuovo. Avanza dal corridoio sinistro!",
    quizQuestion:
      "Quale cultivar autoctona di olivo salentino è celebre per i suoi tronchi secolari e l'olio fruttato?",
    quizOptions: [
      "Cellina di Nardò",
      "Carota di Sant'Ippazio",
      "Patata Sieglinde",
    ],
    quizCorrect: 0,
  },
  {
    id: "volpe_spiga",
    name: "Volpe Spiga-Bot",
    role: "Custode dei Grani Antichi",
    emoji: "🦊",
    accent: "#f59e0b",
    cultivar: "Grano Duro Senatore Cappelli",
    recipe: "Ciceri e Tria croccanti a Km 0",
    homeCam: 4,
    preferredDoor: "right",
    description:
      "Veloce e curiosa, passa dalla Cucina alle Serre per proteggere le spighe alte di Senatore Cappelli. Si affaccia spesso dalla porta destra!",
    quizQuestion:
      "Quale piatto simbolo della tradizione contadina salentina unisce pasta bollita, pasta fritta e ceci?",
    quizOptions: ["Pitta di Patate", "Ciceri e Tria", "Fave e Cicorie"],
    quizCorrect: 1,
  },
  {
    id: "tasso_botti",
    name: "Tasso Botti-Bot",
    role: "Custode della Cantina & Vigneti",
    emoji: "🦡",
    accent: "#e11d48",
    cultivar: "Negroamaro & Primitivo del Salento",
    recipe: "Mosto cotto & Vincotto della tradizione",
    homeCam: 2,
    preferredDoor: "right",
    description:
      "Controlla la temperatura della cantina e i filari ad alberello pugliese. Quando ha poca batteria si dirige verso l'ufficio dalla destra!",
    quizQuestion:
      "Come vengono allevati tradizionalmente i vigneti storici di Negroamaro per resistere al caldo salentino?",
    quizOptions: [
      "Ad alberello pugliese",
      "In vasche galleggianti",
      "In serre glaciali",
    ],
    quizCorrect: 0,
  },
  {
    id: "gallo_orto",
    name: "Gallo Mugnulo-Bot",
    role: "Custode dell'Orto & Muretti UNESCO",
    emoji: "🐓",
    accent: "#06b6d4",
    cultivar: "Carota di Sant'Ippazio & Cavolo Mugnulo",
    recipe: "Orecchiette con i Mugnuli · Insalata PAT",
    homeCam: 3,
    preferredDoor: "left",
    description:
      "Si sveglia molto prima dell'alba tra l'orto delle carote viola-gialle e i muretti a secco. Adora fare domande a sorpresa alla porta sinistra!",
    quizQuestion:
      "Quale ortaggio salentino ha la buccia viola e il cuore giallo-arancio ed è presidio PAT di Tiggiano?",
    quizOptions: [
      "Pomodoro Fiaschetto",
      "Carota di Sant'Ippazio (Pestanaca)",
      "Grano Senatore Cappelli",
    ],
    quizCorrect: 1,
  },
];

const GUARDIAN_EMOJIS = ["🦉", "🦊", "🦡", "🐓", "🐺", "🦔", "🐢", "🐝", "🦇", "🦅", "🤖", "🐗"];
const CORSO_PRESETS = ["Corso AgriHub", "Erasmus+ KA122 VET", "3ª Turismo", "4ª AFM"];

// Web Audio retro CRT sound effects (100% synthesized, zero copyrighted audio!)
function playRetroTone(
  freq: number,
  durationMs: number,
  type: OscillatorType = "square",
  gainLevel = 0.05
) {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(gainLevel, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.0001,
      ctx.currentTime + durationMs / 1000
    );
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + durationMs / 1000);
    setTimeout(() => {
      void ctx.close();
    }, durationMs + 100);
  } catch {
    // ignore if audio blocked
  }
}

function escHtml(s: string): string {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function NottiMasseriaClient({
  initialGuardians,
  initialTeam,
  initialCorso,
  publishedCode,
}: Props = {}) {
  const isSharedView = Boolean(publishedCode);

  const [guardians, setGuardians] = useState<MasseriaGuardian[]>(
    initialGuardians && initialGuardians.length > 0
      ? initialGuardians
      : DEFAULT_GUARDIANS
  );
  const [hydrated, setHydrated] = useState(false);
  const [mode, setMode] = useState<Mode>("gioca");
  const [sfxOn, setSfxOn] = useState(true);

  // GAMEPLAY STATE (FNAF-inspired Security Office)
  const [status, setStatus] = useState<GameStatus>("idle");
  const [nightSeconds, setNightSeconds] = useState(0); // 0..90s = 12:00 AM -> 6:00 AM (15s per hour!)
  const [battery, setBattery] = useState(100);
  const [score, setScore] = useState(0);
  const [camOpen, setCamOpen] = useState(false);
  const [activeCam, setActiveCam] = useState(0);
  const [leftDoorClosed, setLeftDoorClosed] = useState(false);
  const [rightDoorClosed, setRightDoorClosed] = useState(false);
  const [leftLightOn, setLeftLightOn] = useState(false);
  const [rightLightOn, setRightLightOn] = useState(false);

  // Guardian locations: cam index 0..5, or -1 (at LEFT door), or -2 (at RIGHT door)
  const [positions, setPositions] = useState<Record<string, number>>({});
  const [doorChallenge, setDoorChallenge] = useState<MasseriaGuardian | null>(null);
  const [challengeFeedback, setChallengeFeedback] = useState<"ok" | "ko" | null>(null);
  const [caughtBy, setCaughtBy] = useState<MasseriaGuardian | null>(null);
  const [eventLog, setEventLog] = useState<string[]>([
    "📡 Sistema di sicurezza Masseria Agri-Hub pronto. Premi INIZIA NOTTE 1!",
  ]);

  // BUILDER STATE
  const [teamName, setTeamName] = useState(initialTeam || "Team Custodi Salento");
  const [corso, setCorso] = useState(initialCorso || "Corso AgriHub");
  const [newName, setNewName] = useState("");
  const [newRole, setNewRole] = useState("Custode Meccanico del Territorio");
  const [newEmoji, setNewEmoji] = useState("🤖");
  const [newCultivar, setNewCultivar] = useState("");
  const [newRecipe, setNewRecipe] = useState("");
  const [newDoor, setNewDoor] = useState<"left" | "right">("left");
  const [newHomeCam, setNewHomeCam] = useState(1);
  const [newDesc, setNewDesc] = useState("");
  const [newImage, setNewImage] = useState("");
  const [newQuizQ, setNewQuizQ] = useState("");
  const [newOpt0, setNewOpt0] = useState("");
  const [newOpt1, setNewOpt1] = useState("");
  const [newOpt2, setNewOpt2] = useState("");

  // SUPABASE DELIVERY & GALLERY
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<NightReceipt | null>(null);
  const [gallery, setGallery] = useState<GalleryNightItem[]>([]);
  const [galleryLoading, setGalleryLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3400);
  }, []);

  const beep = useCallback(
    (freq: number, ms: number, type: OscillatorType = "square", vol = 0.04) => {
      if (sfxOn) playRetroTone(freq, ms, type, vol);
    },
    [sfxOn]
  );

  const fetchNightGallery = useCallback(async () => {
    setGalleryLoading(true);
    try {
      const res = await fetch("/api/tour", { cache: "no-store" });
      const data = (await res.json()) as { tours?: GalleryNightItem[] };
      const all = Array.isArray(data.tours) ? data.tours : [];
      setGallery(all.filter((t) => t.piattaforma === "notti-masseria"));
    } catch {
      // ignore offline
    } finally {
      setGalleryLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isSharedView) {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as {
            guardians?: MasseriaGuardian[];
            teamName?: string;
            corso?: string;
          };
          if (parsed.guardians && parsed.guardians.length >= 2) {
            setGuardians(parsed.guardians);
          }
          if (parsed.teamName) setTeamName(parsed.teamName);
          if (parsed.corso) setCorso(parsed.corso);
        }
      } catch {
        // ignore
      }
    }
    setHydrated(true);
    void fetchNightGallery();
  }, [isSharedView, fetchNightGallery]);

  useEffect(() => {
    if (!hydrated || isSharedView) return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ guardians, teamName, corso })
      );
    } catch {
      // ignore
    }
  }, [guardians, teamName, corso, hydrated, isSharedView]);

  useEffect(() => {
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  function pushLog(line: string) {
    setEventLog((prev) => [line, ...prev].slice(0, 6));
  }

  function startNight() {
    const initPos: Record<string, number> = {};
    guardians.forEach((g) => {
      initPos[g.id] = g.homeCam;
    });
    setPositions(initPos);
    setNightSeconds(0);
    setBattery(100);
    setScore(0);
    setCamOpen(false);
    setActiveCam(0);
    setLeftDoorClosed(false);
    setRightDoorClosed(false);
    setLeftLightOn(false);
    setRightLightOn(false);
    setDoorChallenge(null);
    setChallengeFeedback(null);
    setCaughtBy(null);
    setStatus("playing");
    setEventLog([
      "🕛 12:00 AM · Turno iniziato! Controlla le 6 CAM, gestisci la Batteria Solare e rispondi ai quiz per respingere i Custodi!",
    ]);
    beep(440, 120, "triangle", 0.05);
  }

  // Night clock & Solar Battery drain loop (every 1s)
  useEffect(() => {
    if (status !== "playing" || doorChallenge) return;
    const timer = setInterval(() => {
      setNightSeconds((prev) => {
        const next = prev + 1;
        if (next >= 90) {
          setStatus("won");
          beep(523, 180, "triangle", 0.06);
          setTimeout(() => beep(659, 180, "triangle", 0.06), 190);
          setTimeout(() => beep(784, 320, "triangle", 0.07), 380);
          return 90;
        }
        return next;
      });

      // Solar Battery consumption based on active devices
      const drain =
        0.35 +
        (camOpen ? 0.45 : 0) +
        (leftDoorClosed ? 0.75 : 0) +
        (rightDoorClosed ? 0.75 : 0) +
        (leftLightOn ? 0.35 : 0) +
        (rightLightOn ? 0.35 : 0);

      setBattery((prev) => {
        const next = Math.max(0, +(prev - drain).toFixed(1));
        if (next <= 0) {
          setLeftDoorClosed(false);
          setRightDoorClosed(false);
          setCamOpen(false);
          setLeftLightOn(false);
          setRightLightOn(false);
          setCaughtBy(guardians[0] || DEFAULT_GUARDIANS[0]);
          setStatus("lost");
          beep(130, 420, "sawtooth", 0.06);
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [
    status,
    doorChallenge,
    camOpen,
    leftDoorClosed,
    rightDoorClosed,
    leftLightOn,
    rightLightOn,
    guardians,
    beep,
  ]);

  // Guardian movement AI tick (every 4.5s)
  const doorsRef = useRef({ left: false, right: false });
  useEffect(() => {
    doorsRef.current = { left: leftDoorClosed, right: rightDoorClosed };
  }, [leftDoorClosed, rightDoorClosed]);

  useEffect(() => {
    if (status !== "playing" || doorChallenge) return;
    const aiTick = setInterval(() => {
      setPositions((prev) => {
        const next = { ...prev };
        // Pick one random guardian to advance
        const g = guardians[Math.floor(Math.random() * guardians.length)];
        if (!g) return prev;
        const cur = prev[g.id] ?? g.homeCam;
        const targetDoorPos = g.preferredDoor === "left" ? -1 : -2;

        if (cur === targetDoorPos) {
          // Already at door! Check if door is closed
          const isProtected =
            cur === -1 ? doorsRef.current.left : doorsRef.current.right;
          if (isProtected) {
            // Blocked by door! Retreats back to homeCam
            next[g.id] = g.homeCam;
            pushLog(
              `🛡️ ${g.emoji} ${g.name} bloccato dalla porta! È tornato in ${CAMERAS[g.homeCam]?.code}.`
            );
            beep(320, 110, "triangle", 0.05);
          } else {
            // Sneaks into office -> cartoon snack-raid game over!
            setCaughtBy(g);
            setStatus("lost");
            beep(160, 360, "sawtooth", 0.06);
          }
          return next;
        }

        // Move closer or directly to door with 45% chance
        if (Math.random() < 0.45) {
          next[g.id] = targetDoorPos;
          pushLog(
            `⚠️ ALLERTA! ${g.emoji} ${g.name} è arrivato alla PORTA ${
              targetDoorPos === -1 ? "SINISTRA" : "DESTRA"
            }! Chiudi la porta o rispondi al Quiz!`
          );
          beep(220, 160, "square", 0.05);
        } else {
          const randCam = Math.floor(Math.random() * CAMERAS.length);
          next[g.id] = randCam;
          pushLog(`📹 Movimento rilevato su ${CAMERAS[randCam].code} (${CAMERAS[randCam].name}).`);
        }
        return next;
      });
    }, 4600);
    return () => clearInterval(aiTick);
  }, [status, doorChallenge, guardians, beep]);

  const leftDoorGuardian = useMemo(
    () => guardians.find((g) => positions[g.id] === -1) || null,
    [guardians, positions]
  );
  const rightDoorGuardian = useMemo(
    () => guardians.find((g) => positions[g.id] === -2) || null,
    [guardians, positions]
  );

  const hourNumber = Math.min(6, Math.floor(nightSeconds / 15));
  const clockLabel = hourNumber === 0 ? "12:00 AM" : `${hourNumber}:00 AM`;

  function openDoorQuiz(g: MasseriaGuardian) {
    setCamOpen(false);
    setDoorChallenge(g);
    setChallengeFeedback(null);
    beep(520, 90, "sine", 0.05);
  }

  function answerDoorQuiz(optIdx: number) {
    if (!doorChallenge || challengeFeedback) return;
    if (optIdx === doorChallenge.quizCorrect) {
      setChallengeFeedback("ok");
      beep(660, 140, "triangle", 0.06);
      setScore((s) => s + 100);
      setBattery((b) => Math.min(100, +(b + 14).toFixed(1)));
      setPositions((prev) => ({
        ...prev,
        [doorChallenge.id]: doorChallenge.homeCam,
      }));
      pushLog(
        `✅ Quiz superato! ${doorChallenge.emoji} ${doorChallenge.name} ricaricato (+14% Batteria Solare, +100 pt)!`
      );
      setTimeout(() => {
        setDoorChallenge(null);
        setChallengeFeedback(null);
      }, 1100);
    } else {
      setChallengeFeedback("ko");
      beep(170, 220, "sawtooth", 0.05);
      setBattery((b) => Math.max(5, +(b - 8).toFixed(1)));
      pushLog(
        `❌ Risposta errata (-8% batteria)! Chiudi subito la porta per proteggerti!`
      );
      setTimeout(() => {
        setDoorChallenge(null);
        setChallengeFeedback(null);
      }, 1200);
    }
  }

  // Upload photo for custom Guardian
  function handleGuardianPhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new window.Image();
      img.onload = () => {
        const maxW = 800;
        const scale = Math.min(1, maxW / img.width);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        setNewImage(canvas.toDataURL("image/jpeg", 0.78));
        notify("📸 Foto caricata per il Custode!");
      };
      if (typeof ev.target?.result === "string") img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }

  function addCustomGuardian(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim() || !newCultivar.trim()) {
      notify("⚠️ Inserisci almeno il nome del Custode e la Cultivar protetta!");
      return;
    }
    const g: MasseriaGuardian = {
      id: `cust_${Date.now().toString(36)}`,
      name: newName.trim(),
      role: newRole.trim() || "Custode Meccanico del Salento",
      emoji: newEmoji,
      accent: "#a855f7",
      cultivar: newCultivar.trim(),
      recipe: newRecipe.trim() || "Specialità Salentina Km 0",
      homeCam: newHomeCam,
      preferredDoor: newDoor,
      description:
        newDesc.trim() ||
        `Custode ideato dal gruppo ${teamName} per proteggere ${newCultivar.trim()} nella Masseria Agri-Hub!`,
      image: newImage || undefined,
      quizQuestion:
        newQuizQ.trim() ||
        `Quale cultivar del Salento viene protetta da ${newName.trim()}?`,
      quizOptions: [
        newOpt0.trim() || newCultivar.trim(),
        newOpt1.trim() || "Banane dell'Artico",
        newOpt2.trim() || "Riso della Luna",
      ],
      quizCorrect: 0,
      custom: true,
    };
    setGuardians((prev) => [...prev, g]);
    setNewName("");
    setNewCultivar("");
    setNewRecipe("");
    setNewDesc("");
    setNewImage("");
    setNewQuizQ("");
    setNewOpt0("");
    setNewOpt1("");
    setNewOpt2("");
    setMode("gioca");
    notify(`🤖 "${g.name}" aggiunto alla Masseria! Premi INIZIA NOTTE per incontrarlo!`);
  }

  // Publish to Supabase (#FN-XXXX)
  async function publishNightToSupabase() {
    if (!teamName.trim() || teamName.trim().length < 2) {
      notify("⚠️ Inserisci il nome del Team prima di consegnare.");
      setMode("crea");
      return;
    }
    setSubmitting(true);
    try {
      const customCount = guardians.filter((g) => g.custom).length;
      const titolo =
        customCount > 0
          ? `🔦 5 Notti in Masseria (+${customCount} Custodi) — ${teamName.trim()}`
          : `🔦 5 Notti in Masseria Salentina — ${teamName.trim()}`;

      const res = await fetch("/api/tour", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          titolo,
          slogan: `Sala controllo notturna con ${guardians.length} Custodi Meccanici delle Cultivar Salentine.`,
          team: teamName.trim(),
          classe_corso: corso || "Corso AgriHub",
          territorio: "Masseria Agri-Hub · Salento",
          piattaforma: "notti-masseria",
          lingua: "it-IT",
          guardians,
          tour_json: {
            kind: "notti-masseria",
            teamName: teamName.trim(),
            corso: corso || "Corso AgriHub",
            guardians,
          },
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        sharePath?: string;
        tour?: {
          codice_breve: string;
          titolo: string;
          team: string;
          classe_corso: string;
        };
      };
      if (!res.ok || !data.ok || !data.tour) {
        throw new Error(data.error || "Errore durante la consegna.");
      }
      const shareUrl = `${window.location.origin}${data.sharePath}`;
      const qrDataUrl = await QRCode.toDataURL(shareUrl, { width: 220, margin: 2 });
      setReceipt({
        codice_breve: data.tour.codice_breve,
        titolo: data.tour.titolo,
        team: data.tour.team,
        classe_corso: data.tour.classe_corso,
        shareUrl,
        qrDataUrl,
      });
      notify(`🚀 Gioco consegnato nella Galleria! Codice #${data.tour.codice_breve}`);
      void fetchNightGallery();
    } catch (err) {
      notify(`❌ ${err instanceof Error ? err.message : "Errore consegna"}`);
    } finally {
      setSubmitting(false);
    }
  }

  // Export standalone HTML copy
  function exportNightHTML() {
    const payload = JSON.stringify({ teamName, guardians }).replace(/</g, "\\u003c");
    const scOpen = "<sc" + "ript>";
    const scClose = "</sc" + "ript>";
    const html = `<!DOCTYPE html><html lang="it"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1.0"/>
<title>5 Notti in Masseria — ${escHtml(teamName)}</title>
<style>body{margin:0;background:#090b0a;color:#d9f99d;font-family:ui-monospace,monospace;padding:20px}.wrap{max-width:860px;margin:0 auto}.card{border:1px solid #365314;background:#111714;border-radius:14px;padding:16px;margin-bottom:14px}.btn{background:#d97706;color:#111;border:none;border-radius:8px;padding:9px 14px;font-weight:800;cursor:pointer;margin:4px}</style></head>
<body><div class="wrap"><h1>🔦 5 NOTTI IN MASSERIA · ${escHtml(teamName)}</h1><p>Archivio &amp; Quiz dei Custodi Meccanici delle Cultivar Salentine (Agri-Hub).</p><div id="out"></div></div>
${scOpen}
  const D=${payload}; let qi=0,sc=0;
  function render(){
    const el=document.getElementById('out');
    const list=D.guardians.map(g=>'<div class="card"><strong>'+g.emoji+' '+g.name+'</strong> ('+g.cultivar+')<br/><small>'+g.description+' · 🍝 '+g.recipe+'</small></div>').join('');
    const q=D.guardians[qi];
    const qBox=q?'<div class="card" style="border-color:#d97706"><h3>⚡ SFIDA CUSTODE '+(qi+1)+'/'+D.guardians.length+' (Punti: '+sc+')</h3><p>'+q.emoji+' '+q.quizQuestion+'</p>'+q.quizOptions.map((o,i)=>'<button class="btn" onclick="ans('+i+')">'+o+'</button>').join('')+'</div>':'<div class="card"><h2>🏆 6:00 AM · NOTTE SUPERATA! Punti: '+sc+'</h2><button class="btn" onclick="qi=0;sc=0;render()">🔄 Rigioca</button></div>';
    el.innerHTML=qBox+list;
  }
  function ans(i){if(i===D.guardians[qi].quizCorrect){sc+=100;alert('✅ ESATTO! +100 pt');}else{alert('❌ Riprova nella prossima notte!');} qi++; render();}
  render();
${scClose}</body></html>`;
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "5_notti_in_masseria_salento.html";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    notify("🔦 Copia offline scaricata (5_notti_in_masseria_salento.html)!");
  }

  const guardiansInActiveCam = useMemo(
    () => guardians.filter((g) => positions[g.id] === activeCam),
    [guardians, positions, activeCam]
  );

  return (
    <div className="min-h-screen bg-[#070a08] text-[#e5efe8]">
      <style>{`
        .crt-scanlines {
          background-image: repeating-linear-gradient(
            0deg,
            rgba(0, 0, 0, 0.22) 0px,
            rgba(0, 0, 0, 0.22) 1px,
            transparent 1px,
            transparent 3px
          );
        }
      `}</style>

      {/* HERO SALA CONTROLLO */}
      <section className="border-b border-emerald-500/25 bg-gradient-to-r from-[#070a08] via-[#111c16] to-[#26160c]">
        <div className="mx-auto max-w-7xl px-5 py-7 sm:px-8">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/tour-builder"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold hover:bg-white/20"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Tour Builder (Opz. A)
              </Link>
              <Link
                href="/sistema-solare"
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-400/10 px-3 py-1 text-xs font-semibold text-amber-200 hover:bg-amber-400/20"
              >
                🪐 Sistema Solare (Opz. B)
              </Link>
              {publishedCode && (
                <span className="font-code rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-300">
                  #{publishedCode} · {teamName}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSfxOn((v) => !v)}
                className="inline-flex items-center gap-1 rounded-lg border border-white/20 bg-black/40 px-2.5 py-1.5 text-xs font-semibold"
              >
                {sfxOn ? <Volume2 className="h-3.5 w-3.5 text-emerald-400" /> : <VolumeX className="h-3.5 w-3.5 text-red-400" />}
                SFX: {sfxOn ? "ON" : "OFF"}
              </button>
              {!isSharedView && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void publishNightToSupabase()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-60"
                >
                  <Send className="h-3.5 w-3.5" />
                  {submitting ? "Consegna..." : "🚀 Consegna Online"}
                </button>
              )}
              <button
                type="button"
                onClick={exportNightHTML}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-1.5 text-xs font-black text-[#111]"
              >
                <Download className="h-3.5 w-3.5" />
                Scarica (.html)
              </button>
            </div>
          </div>

          <p className="font-code text-xs font-bold tracking-[0.2em] text-emerald-400 uppercase">
            ● REC · Opzione C · Survival Didattico delle Cultivar Salentine
          </p>
          <h1 className="font-editorial mt-1 text-3xl font-semibold text-white sm:text-4xl">
            🔦 5 Notti in Masseria · Sala Controllo Agri-Hub
          </h1>
          <p className="mt-1.5 max-w-3xl text-sm text-[#b9cdc0]">
            Sorveglia le <strong>6 telecamere della Masseria</strong> dalle <strong>12:00 AM alle 6:00 AM</strong>!
            I <strong>Custodi Meccanici delle Cultivar Salentine</strong> si aggirano tra uliveto,
            cantina e cucina: gestisci la <strong>Batteria Solare</strong>, chiudi le porte o{" "}
            <strong>supera il loro Quiz Km 0</strong> per ricaricare energia — oppure inventa il tuo
            nuovo Custode Meccanico!
          </p>

          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setMode("gioca")}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold ${
                mode === "gioca"
                  ? "bg-emerald-500 text-[#070a08]"
                  : "border border-white/20 bg-white/10 text-white hover:bg-white/20"
              }`}
            >
              <Gamepad2 className="h-4 w-4" />
              1. Gioca la Notte (12 AM → 6 AM)
            </button>
            <button
              type="button"
              onClick={() => setMode("archivio")}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold ${
                mode === "archivio"
                  ? "bg-amber-400 text-[#111]"
                  : "border border-white/20 bg-white/10 text-white hover:bg-white/20"
              }`}
            >
              <Camera className="h-4 w-4" />
              2. Schede Custodi ({guardians.length})
            </button>
            {!isSharedView && (
              <>
                <button
                  type="button"
                  onClick={() => setMode("crea")}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold ${
                    mode === "crea"
                      ? "bg-[#b85d3b] text-white"
                      : "border border-white/20 bg-white/10 text-white hover:bg-white/20"
                  }`}
                >
                  <Wrench className="h-4 w-4" />
                  3. Crea il tuo Custode-Bot
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("galleria");
                    void fetchNightGallery();
                  }}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold ${
                    mode === "galleria"
                      ? "bg-sky-400 text-[#070a08]"
                      : "border border-white/20 bg-white/10 text-white hover:bg-white/20"
                  }`}
                >
                  <Globe2 className="h-4 w-4" />
                  4. Galleria Notti ({gallery.length})
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-7xl px-5 py-7 sm:px-8">
        {/* RICEVUTA CONSEGNA SUPABASE */}
        {receipt && (
          <div className="mb-6 flex flex-col items-center justify-between gap-5 rounded-3xl border-2 border-emerald-400/70 bg-emerald-950/75 p-5 shadow-xl sm:flex-row">
            <div className="flex-1">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400 px-3 py-0.5 text-xs font-black text-[#070a08]">
                ✅ Consegnato! Codice #{receipt.codice_breve}
              </span>
              <h2 className="font-editorial mt-2 text-xl font-semibold text-white">
                {receipt.titolo}
              </h2>
              <p className="text-xs text-emerald-200">
                {receipt.team} · {receipt.classe_corso} — pronto per giocare o proiettare al Demo Day!
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link
                  href={`/tour/${receipt.codice_breve}`}
                  target="_blank"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3.5 py-2 text-xs font-black text-[#111]"
                >
                  Apri Gioco Pubblicato
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(receipt.shareUrl);
                    notify("📋 Link copiato!");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copia Link
                </button>
              </div>
            </div>
            {receipt.qrDataUrl && (
              <div className="shrink-0 rounded-2xl bg-white p-2 text-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={receipt.qrDataUrl} alt="QR Code" className="h-28 w-28" />
                <span className="mt-1 block text-[10px] font-bold text-[#111]">
                  #{receipt.codice_breve}
                </span>
              </div>
            )}
          </div>
        )}

        {/* ================================================================ */}
        {/* MODE 1: SALA CONTROLLO NOTTURNA (GIOCO!)                         */}
        {/* ================================================================ */}
        {mode === "gioca" && (
          <div className="space-y-4">
            {/* HUD BAR: CLOCK + SOLAR BATTERY + SCORE */}
            <div className="grid grid-cols-2 gap-3 rounded-2xl border border-emerald-500/30 bg-[#0e1612] p-4 sm:grid-cols-4">
              <div>
                <div className="font-code text-[10px] text-emerald-400 uppercase">
                  Orologio Turno
                </div>
                <div className="font-code text-2xl font-black text-white">
                  {clockLabel}
                </div>
                <div className="text-[11px] text-white/60">Obiettivo: 6:00 AM</div>
              </div>
              <div>
                <div className="font-code flex items-center gap-1 text-[10px] text-amber-300 uppercase">
                  <BatteryCharging className="h-3.5 w-3.5" />
                  Batteria Solare
                </div>
                <div
                  className={`font-code text-2xl font-black ${
                    battery > 40
                      ? "text-emerald-400"
                      : battery > 20
                      ? "text-amber-400"
                      : "text-red-500"
                  }`}
                >
                  {Math.round(battery)}%
                </div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    style={{ width: `${battery}%` }}
                    className={`h-full transition-all ${
                      battery > 40
                        ? "bg-emerald-400"
                        : battery > 20
                        ? "bg-amber-400"
                        : "bg-red-500"
                    }`}
                  />
                </div>
              </div>
              <div>
                <div className="font-code text-[10px] text-sky-300 uppercase">
                  Punti Biodiversità
                </div>
                <div className="font-code text-2xl font-black text-sky-300">
                  {score}
                </div>
                <div className="text-[11px] text-white/60">Quiz superati</div>
              </div>
              <div className="flex items-center justify-end">
                <button
                  type="button"
                  onClick={startNight}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-xs font-black text-[#070a08] shadow-lg hover:bg-emerald-400"
                >
                  {status === "playing" ? (
                    <>
                      <RotateCcw className="h-4 w-4" />
                      Riavvia Notte
                    </>
                  ) : (
                    <>
                      <Gamepad2 className="h-4 w-4" />
                      INIZIA NOTTE 1
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* MAIN SECURITY MONITOR / OFFICE VIEW */}
            <div className="crt-scanlines relative overflow-hidden rounded-3xl border-2 border-emerald-500/35 bg-[#0a100d] shadow-2xl">
              {/* IDLE OVERLAY */}
              {status === "idle" && (
                <div className="flex min-h-[420px] flex-col items-center justify-center p-8 text-center">
                  <div className="text-5xl">🔦🦉🦊🦡🐓</div>
                  <h2 className="font-editorial mt-4 text-3xl font-semibold text-white">
                    Benvenuto nella Sala Controllo della Masseria!
                  </h2>
                  <p className="mt-2 max-w-xl text-sm text-[#b9cdc0]">
                    Resisti fino alle <strong>6:00 AM</strong> (90 secondi)! Usa il{" "}
                    <strong>Monitor CAM</strong> per tracciare i Custodi Meccanici. Quando un
                    Custode arriva alla <strong>Porta SX</strong> o <strong>Porta DX</strong>, puoi{" "}
                    <strong>chiudere la porta</strong> oppure{" "}
                    <strong>rispondere al Quiz Km 0</strong> per ricaricare +14% Batteria Solare!
                  </p>
                  <button
                    type="button"
                    onClick={startNight}
                    className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-emerald-500 px-8 py-4 text-base font-black text-[#070a08] shadow-xl hover:bg-emerald-400"
                  >
                    ▶️ INIZIA NOTTE 1 (12:00 AM)
                  </button>
                </div>
              )}

              {/* VICTORY OVERLAY */}
              {status === "won" && (
                <div className="flex min-h-[420px] flex-col items-center justify-center bg-gradient-to-b from-amber-950/50 to-[#0a100d] p-8 text-center">
                  <Trophy className="h-16 w-16 text-amber-400" />
                  <div className="font-code mt-3 text-4xl font-black text-amber-300">
                    ☀️ 6:00 AM · ALBA SUL SALENTO!
                  </div>
                  <h2 className="font-editorial mt-2 text-2xl font-semibold text-white">
                    Notte Superata! Badge: Guardiano della Masseria Agri-Hub
                  </h2>
                  <p className="mt-2 text-sm text-emerald-200">
                    Batteria residua: <strong>{Math.round(battery)}%</strong> · Punti Quiz:{" "}
                    <strong>{score}</strong>
                  </p>
                  <div className="mt-6 flex flex-wrap justify-center gap-3">
                    <button
                      type="button"
                      onClick={startNight}
                      className="rounded-xl bg-amber-400 px-6 py-3 text-xs font-black text-[#111]"
                    >
                      🔄 Gioca un&apos;altra Notte
                    </button>
                    {!isSharedView && (
                      <button
                        type="button"
                        onClick={() => setMode("crea")}
                        className="rounded-xl bg-emerald-600 px-6 py-3 text-xs font-bold text-white"
                      >
                        🤖 Crea un Nuovo Custode-Bot
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* PLAYFUL GAME-OVER OVERLAY (100% school-safe!) */}
              {status === "lost" && caughtBy && (
                <div className="flex min-h-[420px] flex-col items-center justify-center bg-gradient-to-b from-red-950/60 to-[#0a100d] p-8 text-center">
                  <div className="text-7xl">{caughtBy.emoji}</div>
                  <div className="font-code mt-3 rounded-full bg-red-600 px-4 py-1 text-xs font-black text-white uppercase">
                    🚨 Allarme Merenda Km 0!
                  </div>
                  <h2 className="font-editorial mt-3 text-2xl font-semibold text-white">
                    {battery <= 0
                      ? "Batteria Solare Esaurita!"
                      : `${caughtBy.name} è entrato in Sala Controllo!`}
                  </h2>
                  <p className="mt-2 max-w-md text-sm text-[#e5efe8]">
                    Ha preso le tue friselle all&apos;olio EVO! Suggerimento: tieni le porte chiuse
                    solo quando serve e usa i <strong>Quiz Km 0</strong> per ricaricare la batteria!
                  </p>
                  <button
                    type="button"
                    onClick={startNight}
                    className="mt-6 rounded-xl bg-emerald-500 px-6 py-3 text-sm font-black text-[#070a08]"
                  >
                    🔄 Riprova la Notte
                  </button>
                </div>
              )}

              {/* PLAYING VIEW: EITHER OFFICE OR CAMERA MONITOR */}
              {status === "playing" && (
                <div className="p-4 sm:p-6">
                  {!camOpen ? (
                    /* OFFICE VIEW: LEFT DOOR | CENTER DESK | RIGHT DOOR */
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
                      {/* LEFT CORRIDOR & DOOR */}
                      <div className="flex flex-col justify-between rounded-2xl border border-white/15 bg-[#0f1713] p-4 md:col-span-4">
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span className="font-code text-emerald-400">CORRIDOIO SX</span>
                          <span
                            className={`rounded px-2 py-0.5 text-[10px] ${
                              leftDoorClosed
                                ? "bg-emerald-600 text-white"
                                : "bg-white/10 text-white/70"
                            }`}
                          >
                            {leftDoorClosed ? "🔒 CHIUSA" : "🔓 APERTA"}
                          </span>
                        </div>

                        <div
                          className={`my-3 flex h-44 flex-col items-center justify-center rounded-xl border-2 text-center transition-all ${
                            leftDoorClosed
                              ? "border-emerald-500 bg-[repeating-linear-gradient(0deg,#1f2937,#1f2937_14px,#111827_14px,#111827_28px)]"
                              : leftLightOn && leftDoorGuardian
                              ? "border-amber-400 bg-amber-950/60"
                              : leftLightOn
                              ? "border-amber-300/40 bg-amber-950/20"
                              : "border-white/10 bg-black/80"
                          }`}
                        >
                          {leftDoorClosed ? (
                            <span className="font-code text-xs font-bold text-emerald-300">
                              PORTA BLINDATA ATTIVA
                            </span>
                          ) : leftLightOn ? (
                            leftDoorGuardian ? (
                              <div>
                                <div className="text-5xl">{leftDoorGuardian.emoji}</div>
                                <div className="mt-1 text-xs font-bold text-amber-300">
                                  {leftDoorGuardian.name} è qui!
                                </div>
                              </div>
                            ) : (
                              <span className="text-xs text-white/60">
                                🔦 Corridoio libero
                              </span>
                            )
                          ) : (
                            <span className="text-xs text-white/40">
                              {leftDoorGuardian
                                ? "👀 Si sente un rumore... accendi la luce!"
                                : "Buio nel corridoio"}
                            </span>
                          )}
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setLeftDoorClosed((v) => !v);
                              beep(190, 100, "square", 0.05);
                            }}
                            className={`inline-flex items-center justify-center gap-1 rounded-xl py-2.5 text-xs font-black ${
                              leftDoorClosed
                                ? "bg-emerald-500 text-[#070a08]"
                                : "bg-red-700 text-white hover:bg-red-600"
                            }`}
                          >
                            {leftDoorClosed ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
                            PORTA SX
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setLeftLightOn((v) => !v);
                              beep(580, 60, "sine", 0.03);
                            }}
                            className={`inline-flex items-center justify-center gap-1 rounded-xl py-2.5 text-xs font-black ${
                              leftLightOn
                                ? "bg-amber-400 text-[#111]"
                                : "border border-white/25 bg-white/10 text-white"
                            }`}
                          >
                            <Flashlight className="h-3.5 w-3.5" />
                            LUCE SX
                          </button>
                        </div>

                        {leftDoorGuardian && (
                          <button
                            type="button"
                            onClick={() => openDoorQuiz(leftDoorGuardian)}
                            className="mt-2 w-full rounded-xl bg-amber-400 py-2 text-xs font-black text-[#111] hover:bg-amber-300"
                          >
                            ⚡ Sfida Quiz {leftDoorGuardian.emoji} (+14% Batteria!)
                          </button>
                        )}
                      </div>

                      {/* CENTER DESK & LOG */}
                      <div className="flex flex-col justify-between rounded-2xl border border-emerald-500/25 bg-[#0b130f] p-4 md:col-span-4">
                        <div className="text-center">
                          <div className="font-code text-[11px] font-bold text-emerald-400 uppercase">
                            Ufficio Notturno · Masseria
                          </div>
                          <p className="mt-1 text-xs text-[#b9cdc0]">
                            Premi il pulsante qui sotto per aprire il{" "}
                            <strong>Monitor delle 6 Telecamere</strong> e controllare dove sono i
                            Custodi!
                          </p>
                        </div>

                        <div className="my-3 rounded-xl border border-white/10 bg-black/50 p-3">
                          <div className="font-code mb-1.5 text-[10px] text-amber-300 uppercase">
                            📡 Registro Sensori Live
                          </div>
                          <ul className="space-y-1 text-[11px] text-[#cfe0d5]">
                            {eventLog.map((line, i) => (
                              <li key={i} className={i === 0 ? "font-bold text-white" : "opacity-70"}>
                                {line}
                              </li>
                            ))}
                          </ul>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setCamOpen(true);
                            beep(420, 80, "sine", 0.04);
                          }}
                          className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-emerald-400 bg-emerald-950/80 py-3.5 text-sm font-black text-emerald-300 hover:bg-emerald-900"
                        >
                          <Camera className="h-5 w-5" />
                          📹 APRI MONITOR TELECAMERE
                        </button>
                      </div>

                      {/* RIGHT CORRIDOR & DOOR */}
                      <div className="flex flex-col justify-between rounded-2xl border border-white/15 bg-[#0f1713] p-4 md:col-span-4">
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span className="font-code text-emerald-400">CORRIDOIO DX</span>
                          <span
                            className={`rounded px-2 py-0.5 text-[10px] ${
                              rightDoorClosed
                                ? "bg-emerald-600 text-white"
                                : "bg-white/10 text-white/70"
                            }`}
                          >
                            {rightDoorClosed ? "🔒 CHIUSA" : "🔓 APERTA"}
                          </span>
                        </div>

                        <div
                          className={`my-3 flex h-44 flex-col items-center justify-center rounded-xl border-2 text-center transition-all ${
                            rightDoorClosed
                              ? "border-emerald-500 bg-[repeating-linear-gradient(0deg,#1f2937,#1f2937_14px,#111827_14px,#111827_28px)]"
                              : rightLightOn && rightDoorGuardian
                              ? "border-amber-400 bg-amber-950/60"
                              : rightLightOn
                              ? "border-amber-300/40 bg-amber-950/20"
                              : "border-white/10 bg-black/80"
                          }`}
                        >
                          {rightDoorClosed ? (
                            <span className="font-code text-xs font-bold text-emerald-300">
                              PORTA BLINDATA ATTIVA
                            </span>
                          ) : rightLightOn ? (
                            rightDoorGuardian ? (
                              <div>
                                <div className="text-5xl">{rightDoorGuardian.emoji}</div>
                                <div className="mt-1 text-xs font-bold text-amber-300">
                                  {rightDoorGuardian.name} è qui!
                                </div>
                              </div>
                            ) : (
                              <span className="text-xs text-white/60">
                                🔦 Corridoio libero
                              </span>
                            )
                          ) : (
                            <span className="text-xs text-white/40">
                              {rightDoorGuardian
                                ? "👀 Si sente un passo... accendi la luce!"
                                : "Buio nel corridoio"}
                            </span>
                          )}
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setRightDoorClosed((v) => !v);
                              beep(190, 100, "square", 0.05);
                            }}
                            className={`inline-flex items-center justify-center gap-1 rounded-xl py-2.5 text-xs font-black ${
                              rightDoorClosed
                                ? "bg-emerald-500 text-[#070a08]"
                                : "bg-red-700 text-white hover:bg-red-600"
                            }`}
                          >
                            {rightDoorClosed ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
                            PORTA DX
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setRightLightOn((v) => !v);
                              beep(580, 60, "sine", 0.03);
                            }}
                            className={`inline-flex items-center justify-center gap-1 rounded-xl py-2.5 text-xs font-black ${
                              rightLightOn
                                ? "bg-amber-400 text-[#111]"
                                : "border border-white/25 bg-white/10 text-white"
                            }`}
                          >
                            <Flashlight className="h-3.5 w-3.5" />
                            LUCE DX
                          </button>
                        </div>

                        {rightDoorGuardian && (
                          <button
                            type="button"
                            onClick={() => openDoorQuiz(rightDoorGuardian)}
                            className="mt-2 w-full rounded-xl bg-amber-400 py-2 text-xs font-black text-[#111] hover:bg-amber-300"
                          >
                            ⚡ Sfida Quiz {rightDoorGuardian.emoji} (+14% Batteria!)
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    /* CAMERA MONITOR VIEW (6 CAMS + MASSERIA RADAR MAP) */
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                      <div className="relative overflow-hidden rounded-2xl border-2 border-emerald-400/60 bg-black lg:col-span-8">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={CAMERAS[activeCam].img}
                          alt={CAMERAS[activeCam].name}
                          className="aspect-video w-full object-cover opacity-70 contrast-125 grayscale-[45%]"
                        />
                        <div className="pointer-events-none absolute inset-0 bg-emerald-950/35" />

                        <div className="font-code absolute top-3 left-3 flex items-center gap-2 rounded bg-black/75 px-2.5 py-1 text-xs font-bold text-emerald-300">
                          <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-red-500" />
                          {CAMERAS[activeCam].code} · {CAMERAS[activeCam].name}
                        </div>

                        {/* Guardians spotted in this camera */}
                        <div className="absolute inset-0 flex items-center justify-center gap-5">
                          {guardiansInActiveCam.length === 0 ? (
                            <span className="font-code rounded-full bg-black/65 px-4 py-1.5 text-xs text-emerald-300/80">
                              ✓ Zona tranquilla
                            </span>
                          ) : (
                            guardiansInActiveCam.map((g) => (
                              <div
                                key={g.id}
                                className="flex flex-col items-center rounded-2xl border-2 border-amber-400 bg-black/80 px-4 py-3 text-center shadow-2xl"
                              >
                                <span className="text-5xl">{g.emoji}</span>
                                <span className="font-code mt-1 text-xs font-bold text-amber-300">
                                  {g.name}
                                </span>
                                <span className="text-[10px] text-white/75">
                                  {g.cultivar}
                                </span>
                              </div>
                            ))
                          )}
                        </div>
                      </div>

                      <div className="flex flex-col justify-between rounded-2xl border border-emerald-500/30 bg-[#0d1611] p-4 lg:col-span-4">
                        <div>
                          <div className="font-code mb-2 text-xs font-bold text-emerald-400">
                            🗺️ PIANTINA TELECAMERE MASSERIA
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            {CAMERAS.map((c) => {
                              const hasGuard = guardians.some(
                                (g) => positions[g.id] === c.id
                              );
                              return (
                                <button
                                  key={c.id}
                                  type="button"
                                  onClick={() => {
                                    setActiveCam(c.id);
                                    beep(620, 50, "square", 0.03);
                                  }}
                                  className={`rounded-xl border px-2.5 py-2 text-left text-[11px] font-bold transition-all ${
                                    activeCam === c.id
                                      ? "border-emerald-300 bg-emerald-600 text-white"
                                      : hasGuard
                                      ? "border-amber-400/70 bg-amber-950/50 text-amber-200"
                                      : "border-white/15 bg-black/40 text-white/80 hover:bg-white/10"
                                  }`}
                                >
                                  <div className="font-code flex items-center justify-between">
                                    <span>{c.code}</span>
                                    {hasGuard && <span>⚠️</span>}
                                  </div>
                                  <div className="truncate text-[10px] font-normal opacity-90">
                                    {c.name}
                                  </div>
                                </button>
                              );
                            })}
                          </div>

                          {(leftDoorGuardian || rightDoorGuardian) && (
                            <div className="mt-3 flex items-center gap-2 rounded-xl border border-red-500/60 bg-red-950/70 p-2.5 text-xs font-bold text-red-200">
                              <ShieldAlert className="h-4 w-4 shrink-0" />
                              <span>
                                ALLERTA PORTA{" "}
                                {leftDoorGuardian ? "SINISTRA" : "DESTRA"}! Torna in Ufficio!
                              </span>
                            </div>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setCamOpen(false);
                            beep(360, 70, "sine", 0.04);
                          }}
                          className="mt-4 w-full rounded-xl bg-amber-400 py-3 text-xs font-black text-[#111] hover:bg-amber-300"
                        >
                          ⬇️ CHIUDI MONITOR (TORNA ALLE PORTE)
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* QUIZ CHALLENGE MODAL AT THE DOOR */}
              {doorChallenge && (
                <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/85 p-4 backdrop-blur-xs">
                  <div className="w-full max-w-lg rounded-3xl border-2 border-amber-400 bg-[#101c16] p-6 text-white shadow-2xl">
                    <div className="flex items-center gap-3">
                      <span className="text-5xl">{doorChallenge.emoji}</span>
                      <div>
                        <span className="font-code text-[11px] font-bold text-amber-300 uppercase">
                          ⚡ Sfida Energetica · {doorChallenge.cultivar}
                        </span>
                        <h3 className="font-editorial text-xl font-semibold">
                          {doorChallenge.name} ti mette alla prova!
                        </h3>
                      </div>
                    </div>
                    <p className="mt-4 text-sm font-semibold text-[#e5efe8]">
                      {doorChallenge.quizQuestion}
                    </p>
                    <div className="mt-4 space-y-2">
                      {doorChallenge.quizOptions.map((opt, oi) => (
                        <button
                          key={oi}
                          type="button"
                          onClick={() => answerDoorQuiz(oi)}
                          className="flex w-full items-center justify-between rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-left text-xs font-bold hover:border-amber-400 hover:bg-white/20"
                        >
                          <span>{opt}</span>
                          {challengeFeedback === "ok" &&
                            oi === doorChallenge.quizCorrect && (
                              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                            )}
                          {challengeFeedback === "ko" &&
                            oi !== doorChallenge.quizCorrect && (
                              <XCircle className="h-4 w-4 text-red-400" />
                            )}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* MODE 2: ARCHIVIO SCHEDE CUSTODI                                  */}
        {/* ================================================================ */}
        {mode === "archivio" && (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {guardians.map((g) => (
              <div
                key={g.id}
                className="flex flex-col justify-between rounded-2xl border border-emerald-500/25 bg-[#0e1612] p-5"
              >
                <div>
                  {g.image && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={g.image}
                      alt={g.name}
                      className="mb-3 h-40 w-full rounded-xl object-cover"
                    />
                  )}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/20 bg-black/50 text-3xl">
                        {g.emoji}
                      </span>
                      <div>
                        <h3 className="font-editorial text-lg font-semibold text-white">
                          {g.name}
                        </h3>
                        <p className="text-xs font-bold text-amber-300">{g.role}</p>
                      </div>
                    </div>
                    {g.custom && !isSharedView && (
                      <button
                        type="button"
                        onClick={() =>
                          setGuardians((prev) => prev.filter((x) => x.id !== g.id))
                        }
                        className="rounded-lg border border-red-500/40 bg-red-950/60 p-1.5 text-red-300"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-[#c6d8cd]">
                    {g.description}
                  </p>
                  <div className="mt-3 space-y-1 rounded-xl bg-black/35 p-3 text-xs">
                    <div>
                      <strong className="text-emerald-400">🌿 Cultivar:</strong>{" "}
                      {g.cultivar}
                    </div>
                    <div>
                      <strong className="text-emerald-400">🍝 Ricetta Km 0:</strong>{" "}
                      {g.recipe}
                    </div>
                    <div>
                      <strong className="text-emerald-400">📹 Telecamera Base:</strong>{" "}
                      {CAMERAS[g.homeCam]?.code} ({CAMERAS[g.homeCam]?.name}) · Porta{" "}
                      {g.preferredDoor === "left" ? "Sinistra" : "Destra"}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ================================================================ */}
        {/* MODE 3: BUILDER CUSTODE-BOT (OPZIONE C STUDENTI!)                */}
        {/* ================================================================ */}
        {mode === "crea" && !isSharedView && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <form
              onSubmit={addCustomGuardian}
              className="rounded-3xl border border-emerald-500/25 bg-[#0e1612] p-6 lg:col-span-8"
            >
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                <div>
                  <h2 className="font-editorial text-xl font-semibold text-white">
                    🤖 Crea il tuo Custode Meccanico del Salento
                  </h2>
                  <p className="text-xs text-[#b9cdc0]">
                    Inventa un nuovo personaggio originale per la Masseria, collegalo a una
                    cultivar salentina e aggiungilo subito alle telecamere!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm("Ripristinare i 4 Custodi originali?")) {
                      setGuardians(DEFAULT_GUARDIANS);
                      notify("🔄 Custodi originali ripristinati.");
                    }
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Ripristina 4 base
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-amber-300">
                    Team / Codice Studente (GDPR-safe)
                  </label>
                  <input
                    type="text"
                    value={teamName}
                    onChange={(e) => setTeamName(e.target.value)}
                    className="w-full rounded-xl border border-white/20 bg-black/40 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-amber-300">
                    Corso / Percorso
                  </label>
                  <select
                    value={corso}
                    onChange={(e) => setCorso(e.target.value)}
                    className="w-full rounded-xl border border-white/20 bg-black/40 px-3 py-2 text-sm text-white"
                  >
                    {CORSO_PRESETS.map((c) => (
                      <option key={c} value={c} className="text-black">
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-amber-300">
                    Nome del Custode-Bot *
                  </label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Es. Riccio Fico-Bot / Lupo Patata-Bot"
                    className="w-full rounded-xl border border-white/20 bg-black/40 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-amber-300">
                    Cultivar Salentina Protetta *
                  </label>
                  <input
                    type="text"
                    required
                    value={newCultivar}
                    onChange={(e) => setNewCultivar(e.target.value)}
                    placeholder="Es. Fico Dottato / Patata Sieglinde DOP"
                    className="w-full rounded-xl border border-white/20 bg-black/40 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-amber-300">
                    Ruolo / Soprannome
                  </label>
                  <input
                    type="text"
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value)}
                    className="w-full rounded-xl border border-white/20 bg-black/40 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-amber-300">
                    Ricetta Tipica Km 0
                  </label>
                  <input
                    type="text"
                    value={newRecipe}
                    onChange={(e) => setNewRecipe(e.target.value)}
                    placeholder="Es. Pitta di Patate / Fichi con mandorle"
                    className="w-full rounded-xl border border-white/20 bg-black/40 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-amber-300">
                    Telecamera Base
                  </label>
                  <select
                    value={newHomeCam}
                    onChange={(e) => setNewHomeCam(Number(e.target.value))}
                    className="w-full rounded-xl border border-white/20 bg-black/40 px-3 py-2 text-sm text-white"
                  >
                    {CAMERAS.map((c) => (
                      <option key={c.id} value={c.id} className="text-black">
                        {c.code} · {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-amber-300">
                    Corridoio Preferito
                  </label>
                  <select
                    value={newDoor}
                    onChange={(e) => setNewDoor(e.target.value as "left" | "right")}
                    className="w-full rounded-xl border border-white/20 bg-black/40 px-3 py-2 text-sm text-white"
                  >
                    <option value="left" className="text-black">
                      🚪 Porta Sinistra
                    </option>
                    <option value="right" className="text-black">
                      🚪 Porta Destra
                    </option>
                  </select>
                </div>
              </div>

              <div className="mt-3.5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-amber-300">
                    Maschera / Icona del Custode
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {GUARDIAN_EMOJIS.map((em) => (
                      <button
                        key={em}
                        type="button"
                        onClick={() => setNewEmoji(em)}
                        className={`flex h-9 w-9 items-center justify-center rounded-lg border text-lg ${
                          newEmoji === em
                            ? "border-emerald-400 bg-emerald-500/25"
                            : "border-white/15 bg-black/40"
                        }`}
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-amber-300">
                    📷 Foto della Cultivar / Disegno (opzionale)
                  </label>
                  <div className="flex items-center gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white">
                      <Upload className="h-3.5 w-3.5" />
                      Carica Foto
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleGuardianPhotoUpload}
                        className="hidden"
                      />
                    </label>
                    {newImage && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={newImage}
                        alt="Preview"
                        className="h-9 w-12 rounded-lg object-cover"
                      />
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-3.5">
                <label className="mb-1 block text-xs font-bold text-amber-300">
                  Storia &amp; Comportamento Notturno
                </label>
                <textarea
                  rows={2}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Descrivi come si muove nella Masseria e cosa protegge..."
                  className="w-full rounded-xl border border-white/20 bg-black/40 px-3 py-2 text-sm text-white"
                />
              </div>

              <div className="mt-4 rounded-2xl border border-emerald-500/25 bg-black/40 p-4">
                <p className="mb-2 text-xs font-bold text-emerald-400">
                  ⚡ Domanda Quiz alla Porta (per respingerlo e ricaricare Batteria!)
                </p>
                <input
                  type="text"
                  value={newQuizQ}
                  onChange={(e) => setNewQuizQ(e.target.value)}
                  placeholder="Es. Qual è la ricetta tipica di questa cultivar?"
                  className="mb-2 w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-xs text-white"
                />
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <input
                    type="text"
                    value={newOpt0}
                    onChange={(e) => setNewOpt0(e.target.value)}
                    placeholder="✅ Risposta ESATTA"
                    className="rounded-lg border border-emerald-500/50 bg-emerald-950/40 px-3 py-1.5 text-xs text-white"
                  />
                  <input
                    type="text"
                    value={newOpt1}
                    onChange={(e) => setNewOpt1(e.target.value)}
                    placeholder="❌ Distrattore 1"
                    className="rounded-lg border border-white/15 bg-black/40 px-3 py-1.5 text-xs text-white"
                  />
                  <input
                    type="text"
                    value={newOpt2}
                    onChange={(e) => setNewOpt2(e.target.value)}
                    placeholder="❌ Distrattore 2"
                    className="rounded-lg border border-white/15 bg-black/40 px-3 py-1.5 text-xs text-white"
                  />
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-2.5">
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-black text-[#111]"
                >
                  <Sparkles className="h-4 w-4" />
                  Aggiungi Custode alla Masseria!
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void publishNightToSupabase()}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white"
                >
                  <Send className="h-4 w-4" />
                  🚀 Consegna &amp; Pubblica Online
                </button>
              </div>
            </form>

            <aside className="rounded-3xl border border-emerald-500/30 bg-[#0d1913] p-6 lg:col-span-4">
              <h3 className="font-editorial text-lg font-semibold text-emerald-300">
                🔦 Come funziona l&apos;Opzione C
              </h3>
              <ol className="mt-3 list-decimal space-y-2.5 pl-4 text-xs leading-relaxed text-[#cfe0d5]">
                <li>
                  Gioca una notte in <strong>Sala Controllo</strong> per vedere come si muovono i 4
                  Custodi sulle 6 telecamere della Masseria.
                </li>
                <li>
                  Inventa il tuo <strong>Custode Meccanico originale</strong> collegato a una
                  cultivar o ricetta Km 0 del Salento!
                </li>
                <li>
                  Scrivi una <strong>domanda quiz</strong> che comparirà quando il tuo Custode
                  arriva alla porta.
                </li>
                <li>
                  Premi <strong>🚀 Consegna &amp; Pubblica Online</strong> per ottenere il{" "}
                  <strong>codice #FN-XXXX + QR Code</strong> e sfidare i compagni!
                </li>
              </ol>
            </aside>
          </div>
        )}

        {/* ================================================================ */}
        {/* MODE 4: GALLERIA NOTTI CONSEGNATE                                */}
        {/* ================================================================ */}
        {mode === "galleria" && !isSharedView && (
          <div className="rounded-3xl border border-emerald-500/25 bg-[#0e1612] p-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div>
                <h2 className="font-editorial text-2xl font-semibold text-white">
                  🌍 Galleria &ldquo;5 Notti in Masseria&rdquo; Consegnate ({gallery.length})
                </h2>
                <p className="text-xs text-[#b9cdc0]">
                  Gioca alle versioni create dai ragazzi e sfidali a resistere fino alle 6:00 AM!
                </p>
              </div>
              <div className="flex gap-2">
                <Link
                  href="/presentazione"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3.5 py-1.5 text-xs font-black text-[#111]"
                >
                  📽️ Demo Day
                </Link>
                <button
                  type="button"
                  onClick={() => void fetchNightGallery()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${galleryLoading ? "animate-spin" : ""}`} />
                  Aggiorna
                </button>
              </div>
            </div>

            {gallery.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/20 py-14 text-center text-xs text-[#b9cdc0]">
                Nessuna notte personalizzata consegnata ancora! Crea il tuo Custode-Bot e clicca{" "}
                <strong>🚀 Consegna Online</strong>.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {gallery.map((g) => (
                  <div
                    key={g.id}
                    className="flex flex-col justify-between rounded-2xl border border-emerald-500/25 bg-black/40 p-4"
                  >
                    <div>
                      <div className="flex justify-between text-[11px]">
                        <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 font-bold text-emerald-300">
                          {g.classe_corso}
                        </span>
                        <span className="font-code text-white/70">#{g.codice_breve}</span>
                      </div>
                      <h3 className="font-editorial mt-2 text-base font-semibold text-white">
                        {g.titolo}
                      </h3>
                      <p className="mt-1 text-xs text-amber-300">
                        👥 {g.team} · 🤖 {g.num_tappe} Custodi
                      </p>
                    </div>
                    <div className="mt-4 flex gap-2">
                      <Link
                        href={`/tour/${g.codice_breve}`}
                        target="_blank"
                        className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-emerald-500 px-3 py-2 text-xs font-black text-[#070a08]"
                      >
                        ▶️ Gioca la Notte
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                      <button
                        type="button"
                        onClick={async () => {
                          await navigator.clipboard.writeText(
                            `${window.location.origin}/tour/${g.codice_breve}`
                          );
                          notify(`📋 Link #${g.codice_breve} copiato!`);
                        }}
                        className="rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-xs text-white"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {toast && (
        <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full border border-emerald-400 bg-[#0e1913] px-5 py-2.5 text-xs font-bold text-white shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}
