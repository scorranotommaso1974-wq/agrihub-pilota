"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import {
  Sparkles,
  Volume2,
  VolumeX,
  Trophy,
  Plus,
  RotateCcw,
  Download,
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Compass,
  Gamepad2,
  Wrench,
  Trash2,
  Upload,
  Send,
  Copy,
  ExternalLink,
  Globe2,
  RefreshCw,
} from "lucide-react";

type Mode = "esplora" | "gioca" | "crea" | "galleria";
export type SolarLangId = "it-IT" | "en-GB" | "es-ES";

export interface CultivarPlanet {
  id: string;
  name: string;
  subtitle: string;
  emoji: string;
  color: string;
  glow: string;
  orbitRadius: number;
  speedSec: number;
  size: number;
  season: string;
  zone: string;
  recipe: string;
  sense: string;
  description: string;
  curiosity: string;
  image?: string;
  quizQuestion: string;
  quizOptions: string[];
  quizCorrect: number;
  custom?: boolean;
}

interface GallerySolarItem {
  id: number;
  created_at: string;
  codice_breve: string;
  titolo: string;
  team: string;
  classe_corso: string;
  lingua: string;
  piattaforma: string;
  num_tappe: number;
}

interface SolarReceipt {
  codice_breve: string;
  titolo: string;
  team: string;
  classe_corso: string;
  shareUrl: string;
  qrDataUrl: string;
}

interface Props {
  initialPlanets?: CultivarPlanet[];
  initialTeam?: string;
  initialCorso?: string;
  initialLang?: SolarLangId;
  publishedCode?: string;
}

const TTS_ENDPOINT = "https://contascuola-app.vercel.app/api/tts";
const STORAGE_KEY = "agrihub_sistema_solare_cultivar_v2";

const CORSO_PRESETS = [
  "Corso AgriHub",
  "Erasmus+ KA122 VET",
  "3ª Turismo",
  "4ª AFM",
];

const DEFAULT_PLANETS: CultivarPlanet[] = [
  {
    id: "cellina",
    name: "Cellina di Nardò",
    subtitle: "Pianeta dell'Oro Verde",
    emoji: "🫒",
    color: "#3f6212",
    glow: "#a3e635",
    orbitRadius: 96,
    speedSec: 18,
    size: 40,
    season: "Autunno (Ott–Dic)",
    zone: "Basso Salento & Nardò",
    recipe: "Frisella integrale con Olio EVO & Pomodorini",
    sense: "Olfatto & Gusto (note di mandorla e frutti di bosco)",
    description:
      "Cultivar autoctona salentina plurisecolare dai tronchi monumentali. Produce un olio extravergine ricco di polifenoli dal profilo fruttato intenso.",
    curiosity:
      "Alcuni esemplari nel Salento superano i 500 anni di età e sono tutelati come alberi monumentali.",
    image: "/images/salento-uliveto.jpg",
    quizQuestion:
      "Quale cultivar storica di olivo salentino regala un olio EVO con note di mandorla e frutti di bosco?",
    quizOptions: [
      "Cellina di Nardò",
      "Grano Senatore Cappelli",
      "Carota di Sant'Ippazio",
      "Fico Dottato",
    ],
    quizCorrect: 0,
  },
  {
    id: "cappelli",
    name: "Grano Senatore Cappelli",
    subtitle: "Pianeta delle Spighe Antiche",
    emoji: "🌾",
    color: "#b45309",
    glow: "#fde047",
    orbitRadius: 138,
    speedSec: 24,
    size: 42,
    season: "Estate (Giu–Lug)",
    zone: "Entroterra Salentino",
    recipe: "Ciceri e Tria · Sagne 'ncannulate fatte a mano",
    sense: "Tatto & Vista (spighe dorate alte fino a 1,80 m)",
    description:
      "Grano duro antico selezionato nel 1915 dal genetista Nazareno Strampelli: ricco di profumi, altamente digeribile e coltivabile senza diserbanti.",
    curiosity:
      "Grazie alla sua altezza naturale soffoca spontaneamente le erbe infestanti.",
    quizQuestion:
      "Quale caratteristica rende unico il Grano Duro Senatore Cappelli nella filiera sostenibile?",
    quizOptions: [
      "Cresce solo in serra riscaldata",
      "Ha spighe altissime che riducono il bisogno di diserbanti",
      "Si raccoglie nel mese di gennaio",
      "È un legume tipico delle coste",
    ],
    quizCorrect: 1,
  },
  {
    id: "carota",
    name: "Carota di Sant'Ippazio",
    subtitle: "Pianeta Viola-Giallo PAT",
    emoji: "🥕",
    color: "#7e22ce",
    glow: "#e879f9",
    orbitRadius: 180,
    speedSec: 30,
    size: 38,
    season: "Inverno – Primavera (Dic–Mar)",
    zone: "Tiggiano & Capo di Leuca",
    recipe: "Insalata croccante Km 0 & Vellutata agli agrumi",
    sense: "Vista & Gusto (buccia viola, cuore giallo-arancio)",
    description:
      "Varietà storica conosciuta in dialetto come 'Pestanaca': ricca di antociani antiossidanti, coltivata da generazioni nei terreni di Tiggiano.",
    curiosity:
      "È riconosciuta Prodotto Agroalimentare Tradizionale (PAT) e Presidio Slow Food.",
    quizQuestion:
      "Come viene chiamata tradizionalmente nel Basso Salento la Carota viola-gialla di Sant'Ippazio?",
    quizOptions: ["Tria", "Pestanaca", "Mugnulo", "Fiaschetto"],
    quizCorrect: 1,
  },
  {
    id: "patata",
    name: "Patata Sieglinde DOP",
    subtitle: "Pianeta della Terra Rossa",
    emoji: "🥔",
    color: "#9a3412",
    glow: "#fdba74",
    orbitRadius: 222,
    speedSec: 36,
    size: 40,
    season: "Primavera (Mar–Giu)",
    zone: "Galatina, Taviano & Costa Ionica",
    recipe: "Pitta di Patate alla salentina",
    sense: "Tatto & Gusto (polpa gialla compatta e dolce)",
    description:
      "Patata novella precocissima coltivata nelle terre rosse ferrose tra Taviano e Galatina: buccia sottile, polpa soda e gusto delicato.",
    curiosity:
      "Il Mercato Ortofrutticolo di Taviano è uno dei poli storici della sua valorizzazione.",
    quizQuestion:
      "In quale piatto tipico salentino la Patata Sieglinde DOP della terra rossa è protagonista assoluta?",
    quizOptions: [
      "Pitta di Patate",
      "Ciceri e Tria",
      "Fave e Cicorie",
      "Mostaccioli",
    ],
    quizCorrect: 0,
  },
  {
    id: "negroamaro",
    name: "Negroamaro",
    subtitle: "Pianeta dei Vigneti al Sole",
    emoji: "🍇",
    color: "#6b1538",
    glow: "#fb7185",
    orbitRadius: 264,
    speedSec: 42,
    size: 42,
    season: "Fine Estate (Set)",
    zone: "Tutta la Penisola Salentina",
    recipe: "Vino rosso & rosato · Vincotto della tradizione",
    sense: "Olfatto & Gusto (profumi di macchia mediterranea)",
    description:
      "Vitigno autoctono allevato tradizionalmente ad alberello pugliese, resistente alla siccità estiva e simbolo della cultura enogastronomica salentina.",
    curiosity:
      "Il nome richiama l'unione di 'niger' (latino) e 'mavros' (greco): doppiamente nero!",
    quizQuestion:
      "Quale forma di allevamento tradizionale permette ai vigneti di Negroamaro di resistere al sole e al vento salentino?",
    quizOptions: [
      "Alberello pugliese",
      "Serra idroponica",
      "Pergola alpina",
      "Coltivazione in vasca",
    ],
    quizCorrect: 0,
  },
  {
    id: "fiaschetto",
    name: "Pomodoro Fiaschetto",
    subtitle: "Pianeta del Sole d'Estate",
    emoji: "🍅",
    color: "#dc2626",
    glow: "#fca5a5",
    orbitRadius: 304,
    speedSec: 48,
    size: 36,
    season: "Estate (Giu–Ago)",
    zone: "Salento & Alto Salento",
    recipe: "Salsa fresca per Orecchiette · Conserve estive Km 0",
    sense: "Gusto & Olfatto (dolcezza intensa con nota sapida)",
    description:
      "Piccolo pomodoro dalla forma allungata a fiaschetto, storicamente coltivato in aridocoltura sfruttando le riserve d'acqua naturali del suolo.",
    curiosity:
      "Un tempo si intrecciava in 'piennoli' o 'ramasole' appesi nelle masserie per conservarlo tutto l'inverno.",
    quizQuestion:
      "Perché il Pomodoro Fiaschetto era così prezioso nelle antiche masserie salentine?",
    quizOptions: [
      "Perché richiede molta neve invernale",
      "Perché cresce con poca acqua ed è perfetto per conserve e passate",
      "Perché si usa solo come fiore ornamentale",
      "Perché matura solo in dicembre",
    ],
    quizCorrect: 1,
  },
  {
    id: "mugnulo",
    name: "Cavolo Mugnulo & Fico",
    subtitle: "Pianeta delle Tradizioni Contadine",
    emoji: "🥦",
    color: "#0f766e",
    glow: "#5eead4",
    orbitRadius: 344,
    speedSec: 55,
    size: 38,
    season: "Autunno – Inverno",
    zone: "Orti di Taviano & Salento",
    recipe: "Orecchiette con i Mugnuli · Fichi secchi con mandorle",
    sense: "Gusto & Udito (raccolta lenta negli orti contadini)",
    description:
      "Il Mugnulo è un antico cavolo broccolo salentino dal sapore dolce e tenero; insieme al Fico Dottato rappresenta la biodiversità degli orti familiari.",
    curiosity:
      "Produce ricacci continui per mesi, garantendo verdure fresche a Km 0 per tutto l'inverno.",
    quizQuestion: "Cos'è il 'Mugnulo' nella tradizione orticola del Salento?",
    quizOptions: [
      "Un antico cavolo broccolo salentino dal gusto dolce",
      "Un tipo di pietra leccese",
      "Una varietà di agrume",
      "Un attrezzo per la vendemmia",
    ],
    quizCorrect: 0,
  },
];

const PLANET_COLORS = [
  { label: "Verde Ulivo", color: "#3f6212", glow: "#a3e635" },
  { label: "Oro Grano", color: "#b45309", glow: "#fde047" },
  { label: "Viola Carota", color: "#7e22ce", glow: "#e879f9" },
  { label: "Terracotta", color: "#9a3412", glow: "#fdba74" },
  { label: "Rosso Vino", color: "#881337", glow: "#fb7185" },
  { label: "Blu Mare", color: "#0f766e", glow: "#5eead4" },
];

const PLANET_EMOJIS = [
  "🫒",
  "🌾",
  "🥕",
  "🥔",
  "🍇",
  "🍅",
  "🥦",
  "🍋",
  "🌻",
  "🫑",
  "🧄",
  "🍯",
];

function escHtml(s: string): string {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function SistemaSolareCultivarClient({
  initialPlanets,
  initialTeam,
  initialCorso,
  initialLang,
  publishedCode,
}: Props = {}) {
  const isSharedView = Boolean(publishedCode);

  const [planets, setPlanets] = useState<CultivarPlanet[]>(
    initialPlanets && initialPlanets.length > 0 ? initialPlanets : DEFAULT_PLANETS
  );
  const [hydrated, setHydrated] = useState(false);
  const [mode, setMode] = useState<Mode>("esplora");
  const [selectedId, setSelectedId] = useState<string>(
    (initialPlanets && initialPlanets[0]?.id) || DEFAULT_PLANETS[0].id
  );
  const [paused, setPaused] = useState(false);
  const [lang, setLang] = useState<SolarLangId>(initialLang || "it-IT");
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Quiz state
  const [quizIdx, setQuizIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [answered, setAnswered] = useState<number | null>(null);
  const [quizDone, setQuizDone] = useState(false);

  // Custom planet builder state (Opzione B!)
  const [teamName, setTeamName] = useState(
    initialTeam || "Team Cultivar Salento"
  );
  const [corso, setCorso] = useState(initialCorso || "Corso AgriHub");
  const [newName, setNewName] = useState("");
  const [newSub, setNewSub] = useState("Pianeta della Biodiversità");
  const [newEmoji, setNewEmoji] = useState("🌻");
  const [newColorIdx, setNewColorIdx] = useState(1);
  const [newSeason, setNewSeason] = useState("Primavera – Estate");
  const [newZone, setNewZone] = useState("Taviano & Basso Salento");
  const [newRecipe, setNewRecipe] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newImage, setNewImage] = useState<string>("");
  const [newQuizQ, setNewQuizQ] = useState("");
  const [newOpt0, setNewOpt0] = useState("");
  const [newOpt1, setNewOpt1] = useState("");
  const [newOpt2, setNewOpt2] = useState("");

  // Supabase upload & gallery state
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<SolarReceipt | null>(null);
  const [gallery, setGallery] = useState<GallerySolarItem[]>([]);
  const [galleryLoading, setGalleryLoading] = useState(false);

  const [toast, setToast] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3500);
  }, []);

  const fetchSolarGallery = useCallback(async () => {
    setGalleryLoading(true);
    try {
      const res = await fetch("/api/tour", { cache: "no-store" });
      const data = (await res.json()) as { tours?: GallerySolarItem[] };
      const all = Array.isArray(data.tours) ? data.tours : [];
      setGallery(all.filter((t) => t.piattaforma === "sistema-solare"));
    } catch {
      // ignore offline
    } finally {
      setGalleryLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isSharedView) {
      try {
        const raw =
          window.localStorage.getItem(STORAGE_KEY) ||
          window.localStorage.getItem("agrihub_sistema_solare_cultivar_v1");
        if (raw) {
          const parsed = JSON.parse(raw) as {
            planets?: CultivarPlanet[];
            teamName?: string;
            corso?: string;
          };
          if (parsed.planets && parsed.planets.length >= 4) {
            setPlanets(parsed.planets);
          }
          if (parsed.teamName) setTeamName(parsed.teamName);
          if (parsed.corso) setCorso(parsed.corso);
        }
      } catch {
        // keep defaults
      }
    }
    setHydrated(true);
    void fetchSolarGallery();
  }, [isSharedView, fetchSolarGallery]);

  useEffect(() => {
    if (!hydrated || isSharedView) return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ planets, teamName, corso })
      );
    } catch {
      // ignore
    }
  }, [planets, teamName, corso, hydrated, isSharedView]);

  useEffect(() => {
    return () => {
      stopVoice();
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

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

  async function speak(text: string) {
    stopVoice();
    if (!text.trim()) return;
    setIsSpeaking(true);
    try {
      const res = await fetch(TTS_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: text.slice(0, 600),
          voice: "Aoede",
          lang,
          style:
            "Divulgatore scientifico e gastronomico entusiasta che racconta le cultivar salentine agli studenti.",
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
  }

  const selectedPlanet = useMemo(
    () => planets.find((p) => p.id === selectedId) || planets[0],
    [planets, selectedId]
  );

  // Upload photo for custom planet (Canvas resize)
  function handlePlanetPhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new window.Image();
      img.onload = () => {
        const maxW = 900;
        const scale = Math.min(1, maxW / img.width);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        setNewImage(canvas.toDataURL("image/jpeg", 0.78));
        notify("📸 Foto della cultivar caricata e ottimizzata!");
      };
      if (typeof ev.target?.result === "string") {
        img.src = ev.target.result;
      }
    };
    reader.readAsDataURL(file);
  }

  // Upload / Deliver entire Solar System game directly to Supabase!
  async function publishSolarToSupabase() {
    if (!teamName.trim() || teamName.trim().length < 2) {
      notify("⚠️ Inserisci il nome del Team / Codice Studente prima di consegnare.");
      setMode("crea");
      return;
    }
    setSubmitting(true);
    try {
      const customCount = planets.filter((p) => p.custom).length;
      const title =
        customCount > 0
          ? `🪐 Sistema Solare Cultivar (+${customCount} nuove) — ${teamName.trim()}`
          : `🪐 Sistema Solare delle Cultivar Salentine — ${teamName.trim()}`;

      const res = await fetch("/api/tour", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          titolo: title,
          slogan: `Gioco interattivo con ${planets.length} pianeti-cultivar salentine e quiz biodiversità.`,
          team: teamName.trim(),
          classe_corso: corso || "Corso AgriHub",
          territorio: "Taviano & Salento (LE)",
          piattaforma: "sistema-solare",
          lingua: lang,
          planets,
          tour_json: {
            kind: "sistema-solare",
            teamName: teamName.trim(),
            corso: corso || "Corso AgriHub",
            lang,
            planets,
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
      notify(`🚀 Sistema Solare consegnato! Codice #${data.tour.codice_breve}`);
      void fetchSolarGallery();
    } catch (err) {
      notify(
        `❌ ${err instanceof Error ? err.message : "Errore consegna su Supabase"}`
      );
    } finally {
      setSubmitting(false);
    }
  }

  // Quiz handlers
  const currentQ = planets[quizIdx];

  function startQuiz() {
    setQuizIdx(0);
    setScore(0);
    setAnswered(null);
    setQuizDone(false);
    setMode("gioca");
  }

  function chooseAnswer(optIdx: number) {
    if (answered !== null || !currentQ) return;
    setAnswered(optIdx);
    if (optIdx === currentQ.quizCorrect) {
      setScore((s) => s + 1);
    }
  }

  function nextQuestion() {
    if (quizIdx + 1 >= planets.length) {
      setQuizDone(true);
    } else {
      setQuizIdx((i) => i + 1);
      setAnswered(null);
    }
  }

  function addCustomPlanet(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim() || !newDesc.trim()) {
      notify("⚠️ Inserisci almeno il nome della cultivar e una breve descrizione!");
      return;
    }
    const palette = PLANET_COLORS[newColorIdx] || PLANET_COLORS[0];
    const nextOrbit = 96 + (planets.length % 8) * 38;
    const item: CultivarPlanet = {
      id: `custom_${Date.now().toString(36)}`,
      name: newName.trim(),
      subtitle: newSub.trim() || "Pianeta del Territorio",
      emoji: newEmoji,
      color: palette.color,
      glow: palette.glow,
      orbitRadius: Math.min(370, nextOrbit),
      speedSec: 20 + planets.length * 5,
      size: 40,
      season: newSeason.trim() || "Stagionale",
      zone: newZone.trim() || "Salento (LE)",
      recipe: newRecipe.trim() || "Ricetta tradizionale Km 0",
      sense: "Vista, Olfatto & Gusto",
      description: newDesc.trim(),
      curiosity: `Cultivar aggiunta dal gruppo ${teamName} nel laboratorio Agri-Hub!`,
      image: newImage || undefined,
      quizQuestion:
        newQuizQ.trim() ||
        `Quale territorio valorizza la cultivar storica "${newName.trim()}"?`,
      quizOptions: [
        newOpt0.trim() || newZone.trim() || "Basso Salento (Agri-Hub)",
        newOpt1.trim() || "Alpi Svizzere",
        newOpt2.trim() || "Deserto del Sahara",
      ],
      quizCorrect: 0,
      custom: true,
    };
    setPlanets((prev) => [...prev, item]);
    setSelectedId(item.id);
    setNewName("");
    setNewRecipe("");
    setNewDesc("");
    setNewImage("");
    setNewQuizQ("");
    setNewOpt0("");
    setNewOpt1("");
    setNewOpt2("");
    setMode("esplora");
    notify(`🪐 Nuovo pianeta "${item.name}" messo in orbita e aggiunto al Quiz!`);
  }

  function removeCustomPlanet(id: string) {
    setPlanets((prev) => prev.filter((p) => p.id !== id));
    setSelectedId(DEFAULT_PLANETS[0].id);
    notify("🗑️ Pianeta personalizzato rimosso.");
  }

  function exportGameHTML() {
    const dataStr = JSON.stringify({ teamName, planets }).replace(/</g, "\\u003c");
    const scOpen = "<sc" + "ript>";
    const scClose = "</sc" + "ript>";
    const html = `<!DOCTYPE html>
<html lang="it"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1.0"/>
<title>Sistema Solare delle Cultivar Salentine — ${escHtml(teamName)}</title>
<style>
  *{box-sizing:border-box}body{margin:0;font-family:system-ui,sans-serif;background:radial-gradient(circle at top,#132a1e,#09140e 70%);color:#faf8f4;min-height:100vh}
  .wrap{max-width:1080px;margin:0 auto;padding:20px}
  h1{font-family:Georgia,serif;margin:6px 0;font-size:clamp(1.5rem,3vw,2.2rem)}
  .grid{display:grid;grid-template-columns:1.25fr 1fr;gap:20px;align-items:start}
  @media(max-width:860px){.grid{grid-template-columns:1fr}}
  .solar{position:relative;width:100%;aspect-ratio:1/1;max-width:560px;margin:0 auto;border-radius:50%;background:radial-gradient(circle,rgba(253,224,71,.16),transparent 65%)}
  .sun{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:86px;height:86px;border-radius:50%;background:radial-gradient(circle,#fef08a,#d97706);display:flex;flex-direction:column;align-items:center;justify-content:center;color:#231811;font-weight:800;font-size:.7rem;box-shadow:0 0 40px rgba(253,224,71,.6)}
  .orb{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);border-radius:50%;border:1px dashed rgba(255,255,255,.18);pointer-events:none}
  .pl{position:absolute;transform:translate(-50%,-50%);width:44px;height:44px;border-radius:50%;border:2px solid #fff;display:flex;align-items:center;justify-content:center;font-size:1.25rem;cursor:pointer;box-shadow:0 0 18px rgba(255,255,255,.35);transition:transform .15s}
  .pl:hover{transform:translate(-50%,-50%) scale(1.2)}
  .card{background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.18);border-radius:16px;padding:18px;backdrop-filter:blur(8px)}
  .btn{padding:9px 14px;border-radius:10px;border:none;font-weight:700;cursor:pointer;background:#d97706;color:#fff;margin-right:6px;margin-top:8px}
  .opt{display:block;width:100%;text-align:left;padding:10px 12px;margin:6px 0;border-radius:10px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.06);color:#fff;cursor:pointer;font-weight:600}
  .opt.ok{background:#15803d;border-color:#86efac}.opt.ko{background:#b91c1c;border-color:#fca5a5}
</style></head><body>
<div class="wrap">
  <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px;">
    <div><span style="font-size:.76rem;color:#fde68a;font-weight:800;letter-spacing:.12em;text-transform:uppercase;">🌿 Agri-Hub Salento · Gioco Didattico</span>
    <h1>🪐 Il Sistema Solare delle Cultivar Salentine</h1>
    <div style="font-size:.84rem;opacity:.85;">Creato da <strong>${escHtml(teamName)}</strong></div></div>
    <div><button class="btn" onclick="setMode('explore')">🔭 Esplora</button><button class="btn" style="background:#15803d" onclick="setMode('quiz')">🎮 Quiz Sfida</button></div>
  </div>
  <div id="app"></div>
</div>
${scOpen}
  const DATA = ${dataStr};
  let mode='explore', sel=0, qIdx=0, score=0, ans=null;
  function esc(s){return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
  function setMode(m){mode=m; if(m==='quiz'){qIdx=0;score=0;ans=null;} render();}
  function render(){
    const app=document.getElementById('app');
    if(mode==='explore'){
      const p=DATA.planets[sel];
      const maxR=DATA.planets.length;
      const items=DATA.planets.map((pl,i)=>{
        const rPct=20 + (i*(28/Math.max(1,maxR-1)));
        const ang=(i/maxR)*Math.PI*2 - Math.PI/2;
        const x=50+Math.cos(ang)*rPct, y=50+Math.sin(ang)*rPct;
        return '<div class="orb" style="width:'+(rPct*2)+'%;height:'+(rPct*2)+'%"></div>'+
          '<button class="pl" title="'+esc(pl.name)+'" style="left:'+x+'%;top:'+y+'%;background:'+pl.color+'" onclick="sel='+i+';render()">'+pl.emoji+'</button>';
      }).join('');
      const imgHtml = p.image ? '<img src="'+p.image+'" style="width:100%;max-height:190px;object-fit:cover;border-radius:12px;margin-bottom:10px;"/>' : '';
      app.innerHTML='<div class="grid"><div class="solar"><div class="sun">☀️<span>SALENTO</span></div>'+items+'</div>'+
        '<div class="card">'+imgHtml+'<div style="font-size:2rem">'+p.emoji+'</div><h2 style="font-family:Georgia,serif;margin:4px 0">'+esc(p.name)+'</h2>'+
        '<div style="color:#fde68a;font-size:.84rem;font-weight:700">'+esc(p.subtitle)+' · '+esc(p.season)+'</div>'+
        '<p style="line-height:1.55;font-size:.92rem">'+esc(p.description)+'</p>'+
        '<p style="font-size:.84rem"><strong>🍝 Ricetta Km 0:</strong> '+esc(p.recipe)+'<br/><strong>📍 Zona:</strong> '+esc(p.zone)+'<br/><strong>✨ Curiosità:</strong> '+esc(p.curiosity)+'</p></div></div>';
    } else {
      if(qIdx>=DATA.planets.length){
        app.innerHTML='<div class="card" style="text-align:center;max-width:560px;margin:20px auto;"><h2>🏆 Sfida Completata!</h2><p style="font-size:1.2rem">Punteggio: <strong>'+score+' / '+DATA.planets.length+'</strong></p><button class="btn" onclick="setMode(\\'quiz\\')">🔄 Rigioca</button></div>';
        return;
      }
      const q=DATA.planets[qIdx];
      app.innerHTML='<div class="card" style="max-width:640px;margin:0 auto;"><div style="font-size:.8rem;color:#fde68a;">Domanda '+(qIdx+1)+' / '+DATA.planets.length+' · Punti: '+score+'</div><h3>'+q.emoji+' '+esc(q.quizQuestion)+'</h3>'+
        q.quizOptions.map((o,oi)=>{
          const cls = ans===null?'':(oi===q.quizCorrect?'ok':(oi===ans?'ko':''));
          return '<button class="opt '+cls+'" onclick="pick('+oi+')">'+esc(o)+'</button>';
        }).join('')+
        (ans!==null?'<button class="btn" onclick="qIdx++;ans=null;render()">Avanti →</button>':'')+'</div>';
    }
  }
  function pick(oi){if(ans!==null)return; ans=oi; if(oi===DATA.planets[qIdx].quizCorrect) score++; render();}
  render();
${scClose}</body></html>`;
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "sistema_solare_cultivar_salentine.html";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    notify("🪐 Gioco autonomo scaricato (sistema_solare_cultivar_salentine.html)!");
  }

  return (
    <div className="min-h-screen bg-[#0c1a13] text-[#faf8f4]">
      <style>{`
        @keyframes solarSpin {
          from { transform: translate(-50%, -50%) rotate(0deg); }
          to { transform: translate(-50%, -50%) rotate(360deg); }
        }
        @keyframes solarCounterSpin {
          from { transform: translate(-50%, -50%) rotate(360deg); }
          to { transform: translate(-50%, -50%) rotate(0deg); }
        }
      `}</style>

      {/* HERO COSMICO-MEDITERRANEO */}
      <section className="border-b border-white/15 bg-gradient-to-r from-[#0c1a13] via-[#163628] to-[#3f2414]">
        <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/tour-builder"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-semibold hover:bg-white/20"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Tour Builder (Opzione A)
              </Link>
              {publishedCode && (
                <span className="font-code rounded-full bg-amber-400/20 px-3 py-1 text-xs font-bold text-amber-200">
                  #{publishedCode} · {teamName} ({corso})
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value as SolarLangId)}
                className="rounded-lg border border-white/25 bg-black/30 px-2.5 py-1.5 text-xs font-semibold text-white"
              >
                <option value="it-IT" className="text-black">
                  🇮🇹 Italiano
                </option>
                <option value="en-GB" className="text-black">
                  🇬🇧 English (Erasmus+)
                </option>
                <option value="es-ES" className="text-black">
                  🇪🇸 Español
                </option>
              </select>

              {isSpeaking && (
                <button
                  type="button"
                  onClick={stopVoice}
                  className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold"
                >
                  <VolumeX className="h-3.5 w-3.5" />
                  Stop
                </button>
              )}

              {!isSharedView && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void publishSolarToSupabase()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-60"
                >
                  <Send className="h-3.5 w-3.5" />
                  {submitting ? "Consegna..." : "🚀 Consegna Online"}
                </button>
              )}

              <button
                type="button"
                onClick={exportGameHTML}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#b85d3b] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#9a4626]"
              >
                <Download className="h-3.5 w-3.5" />
                Scarica (.html)
              </button>
            </div>
          </div>

          <p className="text-xs font-bold tracking-[0.18em] text-amber-300 uppercase">
            Opzione B · Gamification Territoriale Agri-Hub &amp; Erasmus+ KA122 VET
          </p>
          <h1 className="font-editorial mt-1 text-3xl font-semibold sm:text-4xl">
            🪐 Il Sistema Solare delle Cultivar Storiche Salentine
          </h1>
          <p className="mt-2 max-w-3xl text-sm text-[#dce9e0]">
            Al centro splende il <strong>Sole del Salento &amp; Agri-Hub</strong>; attorno orbitano
            le cultivar storiche, ciascuna con stagione, sensi, foto e ricetta Km 0. Esplora, gioca
            al Quiz, <strong>crea il tuo pianeta-cultivar con foto</strong> e{" "}
            <strong>consegnalo in 1 clic nella Galleria Online</strong>!
          </p>

          {/* MODE TABS */}
          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setMode("esplora")}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-all ${
                mode === "esplora"
                  ? "bg-amber-500 text-[#1a140c]"
                  : "border border-white/25 bg-white/10 text-white hover:bg-white/20"
              }`}
            >
              <Compass className="h-4 w-4" />
              1. Esplora ({planets.length} Pianeti)
            </button>
            <button
              type="button"
              onClick={startQuiz}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-all ${
                mode === "gioca"
                  ? "bg-emerald-500 text-[#0c1a13]"
                  : "border border-white/25 bg-white/10 text-white hover:bg-white/20"
              }`}
            >
              <Gamepad2 className="h-4 w-4" />
              2. Gioca al Quiz ({planets.length} Domande)
            </button>
            {!isSharedView && (
              <>
                <button
                  type="button"
                  onClick={() => setMode("crea")}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-all ${
                    mode === "crea"
                      ? "bg-[#b85d3b] text-white"
                      : "border border-white/25 bg-white/10 text-white hover:bg-white/20"
                  }`}
                >
                  <Wrench className="h-4 w-4" />
                  3. Crea Pianeta &amp; Carica Foto
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("galleria");
                    void fetchSolarGallery();
                  }}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-all ${
                    mode === "galleria"
                      ? "bg-sky-500 text-[#0c1a13]"
                      : "border border-white/25 bg-white/10 text-white hover:bg-white/20"
                  }`}
                >
                  <Globe2 className="h-4 w-4" />
                  4. Galleria Consegnati ({gallery.length})
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
        {/* RICEVUTA DI CONSEGNA SUPABASE (SE APPENA CONSEGNATO) */}
        {receipt && (
          <div className="mb-6 flex flex-col items-center justify-between gap-5 rounded-3xl border-2 border-emerald-400/70 bg-emerald-950/75 p-5 shadow-xl sm:flex-row">
            <div className="flex-1">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400 px-3 py-0.5 text-xs font-black text-[#0c1a13]">
                ✅ Consegnato nella Galleria Online! Codice #{receipt.codice_breve}
              </span>
              <h2 className="font-editorial mt-2 text-xl font-semibold text-white">
                {receipt.titolo}
              </h2>
              <p className="text-xs text-emerald-200">
                {receipt.team} · {receipt.classe_corso} — link pubblico giocabile subito!
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link
                  href={`/tour/${receipt.codice_breve}`}
                  target="_blank"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3.5 py-2 text-xs font-black text-[#1a140c]"
                >
                  Apri Gioco Pubblicato
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(receipt.shareUrl);
                    notify("📋 Link pubblico copiato!");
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
                <img
                  src={receipt.qrDataUrl}
                  alt="QR Code Sistema Solare"
                  className="h-28 w-28"
                />
                <span className="mt-1 block text-[10px] font-bold text-[#1a241f]">
                  QR Code #{receipt.codice_breve}
                </span>
              </div>
            )}
          </div>
        )}

        {/* ============================================================== */}
        {/* MODE 1: ESPLORA IL SISTEMA SOLARE                              */}
        {/* ============================================================== */}
        {mode === "esplora" && selectedPlanet && (
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="relative mx-auto aspect-square w-full max-w-[660px] overflow-hidden rounded-3xl border border-white/15 bg-[radial-gradient(circle_at_center,rgba(253,224,71,0.14)_0%,rgba(22,54,40,0.5)_40%,rgba(9,20,14,0.95)_78%)] shadow-2xl">
                <div className="absolute top-3 left-3 z-20 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setPaused((p) => !p)}
                    className="rounded-full border border-white/25 bg-black/50 px-3 py-1 text-[11px] font-bold text-white hover:bg-black/75"
                  >
                    {paused ? "▶️ Riprendi Orbite" : "⏸️ Ferma Orbite"}
                  </button>
                  <span className="rounded-full bg-black/45 px-3 py-1 text-[11px] text-amber-200">
                    👆 Clicca un pianeta per esplorarlo
                  </span>
                </div>

                <div className="absolute top-1/2 left-1/2 z-10 flex h-24 w-24 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full bg-[radial-gradient(circle,#fef08a_0%,#f59e0b_65%,#b45309_100%)] text-center text-[#231811] shadow-[0_0_55px_rgba(253,224,71,0.65)]">
                  <span className="text-2xl leading-none">☀️</span>
                  <span className="mt-0.5 text-[10px] font-black tracking-wider uppercase">
                    Salento
                  </span>
                  <span className="text-[9px] font-bold opacity-80">Agri-Hub</span>
                </div>

                {planets.map((p, idx) => {
                  const pctRadius = 15 + (idx * 31) / Math.max(1, planets.length - 1);
                  const diameterPct = pctRadius * 2;
                  const isSel = p.id === selectedPlanet.id;
                  const delaySec = -(idx * 4.7);
                  return (
                    <div
                      key={p.id}
                      style={{
                        width: `${diameterPct}%`,
                        height: `${diameterPct}%`,
                        animation: `solarSpin ${p.speedSec}s linear infinite`,
                        animationDelay: `${delaySec}s`,
                        animationPlayState: paused ? "paused" : "running",
                      }}
                      className="pointer-events-none absolute top-1/2 left-1/2 rounded-full border border-dashed border-white/15"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedId(p.id);
                          stopVoice();
                        }}
                        title={p.name}
                        style={{
                          top: "0%",
                          left: "50%",
                          backgroundColor: p.color,
                          boxShadow: isSel
                            ? `0 0 28px ${p.glow}, 0 0 0 4px rgba(255,255,255,0.85)`
                            : `0 0 16px ${p.glow}80`,
                          animation: `solarCounterSpin ${p.speedSec}s linear infinite`,
                          animationDelay: `${delaySec}s`,
                          animationPlayState: paused ? "paused" : "running",
                        }}
                        className="pointer-events-auto absolute flex h-11 w-11 items-center justify-center rounded-full border-2 border-white/90 text-xl transition-transform hover:scale-120"
                      >
                        <span>{p.emoji}</span>
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {planets.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedId(p.id)}
                    className={`rounded-full border px-3 py-1 text-xs font-bold transition-all ${
                      p.id === selectedPlanet.id
                        ? "border-amber-300 bg-amber-400 text-[#1a140c]"
                        : "border-white/20 bg-white/10 text-white hover:bg-white/20"
                    }`}
                  >
                    {p.emoji} {p.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-3xl border border-white/15 bg-white/8 p-6 backdrop-blur-md lg:col-span-5">
              {selectedPlanet.image && (
                <div className="mb-4 overflow-hidden rounded-2xl border border-white/15">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={selectedPlanet.image}
                    alt={selectedPlanet.name}
                    className="h-44 w-full object-cover"
                  />
                </div>
              )}

              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    style={{
                      backgroundColor: selectedPlanet.color,
                      boxShadow: `0 0 24px ${selectedPlanet.glow}88`,
                    }}
                    className="flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-white/80 text-3xl"
                  >
                    {selectedPlanet.emoji}
                  </div>
                  <div>
                    <span className="text-[11px] font-bold tracking-wider text-amber-300 uppercase">
                      {selectedPlanet.subtitle}
                    </span>
                    <h2 className="font-editorial text-2xl font-semibold text-white">
                      {selectedPlanet.name}
                    </h2>
                  </div>
                </div>
                {selectedPlanet.custom && !isSharedView && (
                  <button
                    type="button"
                    onClick={() => removeCustomPlanet(selectedPlanet.id)}
                    className="rounded-lg border border-red-400/40 bg-red-950/60 p-2 text-red-200 hover:bg-red-900"
                    title="Rimuovi pianeta personalizzato"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>

              <p className="mt-4 text-sm leading-relaxed text-[#e6efe9]">
                {selectedPlanet.description}
              </p>

              <div className="mt-4 space-y-2.5 rounded-2xl border border-white/10 bg-black/25 p-4 text-xs">
                <div>
                  <span className="font-bold text-amber-300">📅 Stagione:</span>{" "}
                  {selectedPlanet.season}
                </div>
                <div>
                  <span className="font-bold text-amber-300">📍 Zona Tipica:</span>{" "}
                  {selectedPlanet.zone}
                </div>
                <div>
                  <span className="font-bold text-amber-300">🍝 Ricetta Km 0:</span>{" "}
                  {selectedPlanet.recipe}
                </div>
                <div>
                  <span className="font-bold text-amber-300">👃 Senso Chiave:</span>{" "}
                  {selectedPlanet.sense}
                </div>
                <div className="border-t border-white/10 pt-2 text-[#c8e0d2]">
                  ✨ <strong>Lo sapevi?</strong> {selectedPlanet.curiosity}
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    void speak(
                      `${selectedPlanet.name}. ${selectedPlanet.subtitle}. ${selectedPlanet.description} Ricetta tipica a chilometro zero: ${selectedPlanet.recipe}. ${selectedPlanet.curiosity}`
                    )
                  }
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-500"
                >
                  <Volume2 className="h-4 w-4" />
                  Ascolta Racconto Voce AI
                </button>
                <button
                  type="button"
                  onClick={startQuiz}
                  className="inline-flex items-center gap-2 rounded-xl border border-amber-300/60 bg-amber-500/20 px-4 py-2.5 text-xs font-bold text-amber-200 hover:bg-amber-500/30"
                >
                  <Gamepad2 className="h-4 w-4" />
                  Gioca al Quiz →
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* MODE 2: SFIDA QUIZ DIDATTICO                                   */}
        {/* ============================================================== */}
        {mode === "gioca" && (
          <div className="mx-auto max-w-2xl rounded-3xl border border-white/15 bg-white/8 p-7 backdrop-blur-md">
            {quizDone ? (
              <div className="py-6 text-center">
                <Trophy className="mx-auto h-14 w-14 text-amber-400" />
                <h2 className="font-editorial mt-3 text-3xl font-semibold">
                  Sfida Completata!
                </h2>
                <p className="mt-2 text-lg text-amber-200">
                  Punteggio:{" "}
                  <strong>
                    {score} / {planets.length}
                  </strong>
                </p>
                <div className="mx-auto mt-4 max-w-md rounded-2xl border border-emerald-400/40 bg-emerald-950/60 p-4 text-xs leading-relaxed text-emerald-100">
                  {score >= Math.ceil(planets.length * 0.75)
                    ? "🏅 Badge sbloccato: CUSTODE DELLA BIODIVERSITÀ SALENTINA! Conosci benissimo le cultivar storiche e le ricette Km 0 del territorio."
                    : "🌱 Ottimo inizio! Esplora ancora qualche pianeta del Sistema Solare e riprova per conquistare il badge massimo!"}
                </div>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={startQuiz}
                    className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 text-xs font-bold text-[#1a140c]"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Rigioca la Sfida
                  </button>
                  {!isSharedView && (
                    <button
                      type="button"
                      onClick={() => setMode("crea")}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#b85d3b] px-5 py-2.5 text-xs font-bold text-white"
                    >
                      <Plus className="h-4 w-4" />
                      Crea la tua Domanda-Pianeta
                    </button>
                  )}
                </div>
              </div>
            ) : (
              currentQ && (
                <div>
                  <div className="mb-4 flex items-center justify-between text-xs text-amber-200">
                    <span>
                      Missione {quizIdx + 1} di {planets.length}
                    </span>
                    <span className="rounded-full bg-white/10 px-3 py-1 font-bold">
                      ⭐ Punti: {score}
                    </span>
                  </div>

                  <div className="mb-4 flex items-center gap-3">
                    <span className="text-4xl">{currentQ.emoji}</span>
                    <h2 className="font-editorial text-xl font-semibold text-white">
                      {currentQ.quizQuestion}
                    </h2>
                  </div>

                  <div className="space-y-2.5">
                    {currentQ.quizOptions.map((opt, oi) => {
                      const isPicked = answered === oi;
                      const isRight = oi === currentQ.quizCorrect;
                      let cls =
                        "border-white/20 bg-white/8 text-white hover:bg-white/15";
                      if (answered !== null) {
                        if (isRight) {
                          cls = "border-emerald-400 bg-emerald-700/80 text-white";
                        } else if (isPicked) {
                          cls = "border-red-400 bg-red-800/80 text-white";
                        } else {
                          cls = "border-white/10 bg-white/5 text-white/50";
                        }
                      }
                      return (
                        <button
                          key={oi}
                          type="button"
                          onClick={() => chooseAnswer(oi)}
                          className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-sm font-semibold transition-all ${cls}`}
                        >
                          <span>{opt}</span>
                          {answered !== null && isRight && (
                            <CheckCircle2 className="h-5 w-5 text-emerald-200" />
                          )}
                          {answered !== null && isPicked && !isRight && (
                            <XCircle className="h-5 w-5 text-red-200" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {answered !== null && (
                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/15 bg-black/35 p-4">
                      <p className="flex-1 text-xs leading-relaxed text-[#dce9e0]">
                        <strong>{currentQ.name}:</strong> {currentQ.curiosity} (🍝{" "}
                        {currentQ.recipe})
                      </p>
                      <button
                        type="button"
                        onClick={nextQuestion}
                        className="rounded-xl bg-amber-500 px-5 py-2 text-xs font-bold text-[#1a140c]"
                      >
                        {quizIdx + 1 >= planets.length
                          ? "Vedi Risultato 🏆"
                          : "Prossima Domanda →"}
                      </button>
                    </div>
                  )}
                </div>
              )
            )}
          </div>
        )}

        {/* ============================================================== */}
        {/* MODE 3: BUILDER PIANETA-CULTIVAR + UPLOAD FOTO & CONSEGNA      */}
        {/* ============================================================== */}
        {mode === "crea" && !isSharedView && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <form
              onSubmit={addCustomPlanet}
              className="rounded-3xl border border-white/15 bg-white/8 p-6 backdrop-blur-md lg:col-span-8"
            >
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                <div>
                  <h2 className="font-editorial text-xl font-semibold text-white">
                    🛠️ Aggiungi un Pianeta-Cultivar al Sistema Solare
                  </h2>
                  <p className="text-xs text-[#c8e0d2]">
                    Puoi caricare una foto della cultivar, metterla in orbita e consegnare il gioco
                    online in 1 clic!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm("Ripristinare solo i 7 pianeti originali?")) {
                      setPlanets(DEFAULT_PLANETS);
                      setSelectedId(DEFAULT_PLANETS[0].id);
                      notify("🔄 Sistema Solare ripristinato.");
                    }
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-semibold"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Ripristina 7 base
                </button>
              </div>

              <div className="mb-3.5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-amber-200">
                    Nome Team / Codice Studente (GDPR-safe)
                  </label>
                  <input
                    type="text"
                    value={teamName}
                    onChange={(e) => setTeamName(e.target.value)}
                    className="w-full rounded-xl border border-white/20 bg-black/30 px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-amber-200">
                    Corso / Percorso (per la Galleria Consegne)
                  </label>
                  <select
                    value={corso}
                    onChange={(e) => setCorso(e.target.value)}
                    className="w-full rounded-xl border border-white/20 bg-black/30 px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                  >
                    {CORSO_PRESETS.map((c) => (
                      <option key={c} value={c} className="text-black">
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-amber-200">
                    Nome della Cultivar / Prodotto Km 0 *
                  </label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Es. Cipolla Rossa / Zafferano del Salento"
                    className="w-full rounded-xl border border-white/20 bg-black/30 px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-amber-200">
                    Soprannome del Pianeta
                  </label>
                  <input
                    type="text"
                    value={newSub}
                    onChange={(e) => setNewSub(e.target.value)}
                    className="w-full rounded-xl border border-white/20 bg-black/30 px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-amber-200">
                    Ricetta Tipica Km 0 abbinata
                  </label>
                  <input
                    type="text"
                    value={newRecipe}
                    onChange={(e) => setNewRecipe(e.target.value)}
                    placeholder="Es. Calzone di cipolla / Risotto allo zafferano"
                    className="w-full rounded-xl border border-white/20 bg-black/30 px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-amber-200">
                    Comune / Zona del Salento
                  </label>
                  <input
                    type="text"
                    value={newZone}
                    onChange={(e) => setNewZone(e.target.value)}
                    className="w-full rounded-xl border border-white/20 bg-black/30 px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
              </div>

              <div className="mt-3.5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-amber-200">
                    Stagione
                  </label>
                  <input
                    type="text"
                    value={newSeason}
                    onChange={(e) => setNewSeason(e.target.value)}
                    className="w-full rounded-xl border border-white/20 bg-black/30 px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-amber-200">
                    📷 Foto della Cultivar (facoltativa)
                  </label>
                  <div className="flex items-center gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-500">
                      <Upload className="h-3.5 w-3.5" />
                      Carica Foto
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handlePlanetPhotoUpload}
                        className="hidden"
                      />
                    </label>
                    {newImage && (
                      <div className="flex items-center gap-2">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={newImage}
                          alt="Anteprima"
                          className="h-9 w-12 rounded-lg border border-white/30 object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => setNewImage("")}
                          className="text-xs text-red-300 underline"
                        >
                          Rimuovi
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-3.5">
                <label className="mb-1 block text-xs font-bold text-amber-200">
                  Descrizione &amp; Storia della Cultivar *
                </label>
                <textarea
                  rows={2}
                  required
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Racconta perché questa cultivar è importante per il territorio salentino..."
                  className="w-full rounded-xl border border-white/20 bg-black/30 px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div className="mt-3.5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-amber-200">
                    Icona del Pianeta
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {PLANET_EMOJIS.map((em) => (
                      <button
                        key={em}
                        type="button"
                        onClick={() => setNewEmoji(em)}
                        className={`flex h-9 w-9 items-center justify-center rounded-lg border text-lg ${
                          newEmoji === em
                            ? "border-amber-400 bg-amber-400/25"
                            : "border-white/15 bg-black/25"
                        }`}
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-amber-200">
                    Colore del Pianeta
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {PLANET_COLORS.map((c, idx) => (
                      <button
                        key={c.label}
                        type="button"
                        onClick={() => setNewColorIdx(idx)}
                        style={{ backgroundColor: c.color }}
                        className={`h-8 w-8 rounded-full border-2 ${
                          newColorIdx === idx
                            ? "scale-115 border-white ring-2 ring-amber-300"
                            : "border-white/40"
                        }`}
                        title={c.label}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-4 rounded-2xl border border-white/15 bg-black/25 p-4">
                <p className="mb-2 text-xs font-bold text-emerald-300">
                  🎮 Domanda Quiz per sfidare i compagni (opzionale)
                </p>
                <input
                  type="text"
                  value={newQuizQ}
                  onChange={(e) => setNewQuizQ(e.target.value)}
                  placeholder="Es. In quale stagione si raccoglie questa cultivar?"
                  className="mb-2 w-full rounded-lg border border-white/15 bg-black/30 px-3 py-2 text-xs text-white"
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
                    className="rounded-lg border border-white/15 bg-black/30 px-3 py-1.5 text-xs text-white"
                  />
                  <input
                    type="text"
                    value={newOpt2}
                    onChange={(e) => setNewOpt2(e.target.value)}
                    placeholder="❌ Distrattore 2"
                    className="rounded-lg border border-white/15 bg-black/30 px-3 py-1.5 text-xs text-white"
                  />
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-2.5">
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 text-xs font-black text-[#1a140c] hover:bg-amber-400"
                >
                  <Sparkles className="h-4 w-4" />
                  Metti in Orbita il Pianeta!
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void publishSolarToSupabase()}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-60"
                >
                  <Send className="h-4 w-4" />
                  {submitting
                    ? "Consegna in corso..."
                    : "🚀 Consegna & Pubblica Online"}
                </button>
                <button
                  type="button"
                  onClick={exportGameHTML}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/20"
                >
                  <Download className="h-4 w-4" />
                  Scarica Offline (.html)
                </button>
              </div>
            </form>

            <aside className="rounded-3xl border border-amber-400/30 bg-amber-950/30 p-6 lg:col-span-4">
              <h3 className="font-editorial text-lg font-semibold text-amber-200">
                📋 Istruzioni Opzione B (5 Passi)
              </h3>
              <ol className="mt-3 list-decimal space-y-2.5 pl-4 text-xs leading-relaxed text-[#e6efe9]">
                <li>
                  <strong>Esplora</strong> i 7 pianeti-cultivar già presenti nel Sistema Solare del
                  Salento.
                </li>
                <li>
                  <strong>Scegli 1 o 2 nuove cultivar</strong> o prodotti Km 0 del tuo comune (es.{" "}
                  <em>Fico Dottato, Zafferano, Miele, Cipolla, Legumi antichi</em>).
                </li>
                <li>
                  <strong>Crea il Pianeta</strong> qui a sinistra (puoi anche{" "}
                  <strong>caricare una foto</strong> della cultivar!) e aggiungi una domanda quiz.
                </li>
                <li>
                  <strong>Testa il Quiz</strong> nella scheda <em>2. Gioca al Quiz</em> per
                  verificare che tutto funzioni!
                </li>
                <li>
                  Clicca <strong>🚀 Consegna &amp; Pubblica Online</strong> per ottenere il{" "}
                  <strong>link giocabile + QR Code</strong> nella Galleria del docente!
                </li>
              </ol>
            </aside>
          </div>
        )}

        {/* ============================================================== */}
        {/* MODE 4: GALLERIA GIOCHI SISTEMA SOLARE CONSEGNATI              */}
        {/* ============================================================== */}
        {mode === "galleria" && !isSharedView && (
          <div className="rounded-3xl border border-white/15 bg-white/8 p-6 backdrop-blur-md">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div>
                <h2 className="font-editorial text-2xl font-semibold text-white">
                  🌍 Galleria Sistemi Solari Consegnati ({gallery.length})
                </h2>
                <p className="text-xs text-[#c8e0d2]">
                  Tutti i giochi creati dagli studenti con l&apos;Opzione B, subito giocabili
                  online (e visibili anche nella Galleria generale di /tour-builder!).
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  href="/presentazione"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3.5 py-1.5 text-xs font-black text-[#1a140c] hover:bg-amber-300"
                >
                  📽️ Modalità Presentazione
                </Link>
                <button
                  type="button"
                  onClick={() => void fetchSolarGallery()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${galleryLoading ? "animate-spin" : ""}`}
                  />
                  Aggiorna
                </button>
              </div>
            </div>

            {gallery.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/20 py-14 text-center">
                <p className="text-sm font-semibold text-amber-200">
                  Nessun Sistema Solare consegnato ancora!
                </p>
                <p className="mt-1 text-xs text-[#c8e0d2]">
                  Aggiungi un pianeta-cultivar e clicca{" "}
                  <strong>🚀 Consegna Online</strong> per pubblicarlo qui.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {gallery.map((g) => (
                  <div
                    key={g.id}
                    className="flex flex-col justify-between rounded-2xl border border-white/15 bg-black/30 p-4"
                  >
                    <div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="rounded-full bg-amber-400/20 px-2.5 py-0.5 font-bold text-amber-200">
                          {g.classe_corso}
                        </span>
                        <span className="font-code text-white/75">
                          #{g.codice_breve}
                        </span>
                      </div>
                      <h3 className="font-editorial mt-2 text-base font-semibold text-white">
                        {g.titolo}
                      </h3>
                      <p className="mt-1 text-xs text-emerald-300">
                        👥 {g.team} · 🪐 {g.num_tappe} pianeti
                      </p>
                    </div>
                    <div className="mt-4 flex gap-2">
                      <Link
                        href={`/tour/${g.codice_breve}`}
                        target="_blank"
                        className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-amber-500 px-3 py-2 text-xs font-black text-[#1a140c]"
                      >
                        ▶️ Gioca Online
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
                        className="rounded-lg border border-white/25 bg-white/10 px-3 py-2 text-xs text-white"
                        title="Copia link"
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
        <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full border border-amber-400 bg-[#122b20] px-5 py-2.5 text-xs font-bold text-white shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}
