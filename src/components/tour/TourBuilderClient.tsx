"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import {
  Sparkles,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Upload,
  Volume2,
  VolumeX,
  Film,
  Glasses,
  Download,
  Save,
  FolderOpen,
  RotateCcw,
  Copy,
  Check,
  MapPin,
  ShieldCheck,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  X,
  Crosshair,
  Hand,
  FilePlus2,
  Send,
  Globe2,
  Lock,
  RefreshCw,
} from "lucide-react";

type PlatformId = "pilota" | "inclusione" | "esperienze";
type ThemeId = "cultivar" | "sensoriale" | "ricette" | "tradizioni";
type VoiceId = "Aoede" | "Orus" | "Leda";
type LangId = "it-IT" | "en-GB" | "es-ES";
type StepId = 1 | 2 | 3 | 4 | 5;

interface Hotspot {
  id: string;
  x: number;
  y: number;
  icon: string;
  title: string;
  text: string;
  fact: string;
}

interface TourScene {
  id: string;
  theme: ThemeId;
  title: string;
  place: string;
  story: string;
  senses: string[];
  tags: string;
  image: string;
  hotspots: Hotspot[];
}

interface TourState {
  platform: PlatformId;
  lang: LangId;
  corso: string;
  title: string;
  slogan: string;
  team: string;
  place: string;
  scenes: TourScene[];
}

interface GalleryTourItem {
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
}

interface DeliveryReceipt {
  codice_breve: string;
  titolo: string;
  team: string;
  classe_corso: string;
  shareUrl: string;
  qrDataUrl: string;
  created_at: string;
}

const TTS_ENDPOINT = "https://contascuola-app.vercel.app/api/tts";
const STORAGE_KEY = "agrihub_pilota_tour_builder_v2";

const CORSO_PRESETS = [
  "Corso AgriHub",
  "Erasmus+ KA122 VET",
  "3ª Turismo",
  "4ª AFM",
];

const LANG_OPTIONS: Record<
  LangId,
  { id: LangId; flag: string; label: string; style: string }
> = {
  "it-IT": {
    id: "it-IT",
    flag: "🇮🇹",
    label: "Italiano",
    style:
      "Narratore caloroso, appassionato e naturale che presenta un tour culturale e gastronomico nel Salento.",
  },
  "en-GB": {
    id: "en-GB",
    flag: "🇬🇧",
    label: "English (Erasmus+)",
    style:
      "Warm, enthusiastic Mediterranean heritage guide presenting a Salento cultural and agri-food virtual tour in natural British English.",
  },
  "es-ES": {
    id: "es-ES",
    flag: "🇪🇸",
    label: "Español (Erasmus+)",
    style:
      "Guía cultural cálido y natural presentando un recorrido virtual por los sabores, cultivos y tradiciones de Salento en español.",
  },
};

const PLATFORMS: Record<
  PlatformId,
  { id: PlatformId; icon: string; name: string; url: string; tagline: string }
> = {
  pilota: {
    id: "pilota",
    icon: "🌱",
    name: "Agri-Hub Pilota (Taviano)",
    url: "https://agrihub-pilota.vercel.app/",
    tagline:
      "Osservatorio mercati ortofrutta e fiori, tracciabilità QR, cultivar storiche e filiera corta salentina.",
  },
  inclusione: {
    id: "inclusione",
    icon: "🤝",
    name: "AgriHub Inclusione",
    url: "https://agrihub-inclusione.vercel.app/",
    tagline:
      "Agricoltura sociale, accessibilità universale e percorsi sensoriali inclusivi nella natura.",
  },
  esperienze: {
    id: "esperienze",
    icon: "🧭",
    name: "AgriHub Esperienze",
    url: "https://agrihub-esperienze.vercel.app/",
    tagline:
      "Turismo rurale esperienziale, laboratori del gusto Km 0, masserie e tradizioni contadine.",
  },
};

const THEMES: Record<
  ThemeId,
  { id: ThemeId; icon: string; label: string; badgeClass: string }
> = {
  cultivar: {
    id: "cultivar",
    icon: "🌿",
    label: "Cultivar Storiche Salentine",
    badgeClass: "bg-[#e6f0ea] text-[#1b4332] border-[#b7d6c4]",
  },
  sensoriale: {
    id: "sensoriale",
    icon: "👃",
    label: "Percorsi Sensoriali",
    badgeClass: "bg-[#ede9fe] text-[#5b21b6] border-[#c4b5fd]",
  },
  ricette: {
    id: "ricette",
    icon: "🍝",
    label: "Ricette Tipiche Km 0",
    badgeClass: "bg-[#f8ebe5] text-[#9a4626] border-[#e7bfb0]",
  },
  tradizioni: {
    id: "tradizioni",
    icon: "🏛️",
    label: "Tradizioni Contadine",
    badgeClass: "bg-[#fef3c7] text-[#92400e] border-[#fcd34d]",
  },
};

const ALL_SENSES = [
  { id: "Vista", icon: "👁️" },
  { id: "Olfatto", icon: "👃" },
  { id: "Gusto", icon: "👅" },
  { id: "Tatto", icon: "✋" },
  { id: "Udito", icon: "👂" },
];

const HOTSPOT_ICONS = [
  "🫒",
  "🌾",
  "🍷",
  "🍅",
  "👃",
  "🍝",
  "🏛️",
  "♻️",
  "🤝",
  "🎵",
  "🐝",
  "☀️",
];

const THEME_PROMPTS: Record<ThemeId, string> = {
  cultivar:
    "Qui custodiamo la biodiversità agricola del Basso Salento: varietà storiche resistenti alla siccità come il grano duro Senatore Cappelli, gli ulivi secolari Cellina di Nardò e Ogliarola e il pomodoro fiaschetto, simboli di un territorio vivo e sostenibile.",
  sensoriale:
    "Chiudi gli occhi e lasciati guidare dai sensi: il profumo resinoso del rosmarino e del timo selvatico, il fruscio del vento tra le fronde, il calore della pietra leccese sotto le dita e i sapori intensi dell'olio extravergine appena franto.",
  ricette:
    "Dalla terra alla tavola a chilometro zero: piatti poveri ma ricchissimi di cultura come Ciceri e Tria, Fave e Cicorie selvatiche e Sagne 'ncannulate, preparati con legumi locali, farine macinate a pietra e ortaggi raccolti all'alba.",
  tradizioni:
    "I muretti a secco patrimonio UNESCO, le masserie storiche e i riti stagionali della mietitura, della vendemmia e della raccolta delle olive raccontano la sapienza contadina che oggi rivive grazie al digitale di Agri-Hub.",
};

function makeSvgBackdrop(
  title: string,
  c1: string,
  c2: string,
  c3: string,
  emoji: string
): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${c1}"/>
        <stop offset="55%" stop-color="${c2}"/>
        <stop offset="100%" stop-color="${c3}"/>
      </linearGradient>
    </defs>
    <rect width="1280" height="720" fill="url(#g)"/>
    <circle cx="1040" cy="140" r="85" fill="#fde68a" opacity="0.5"/>
    <path d="M0 470 Q 320 380 640 445 T 1280 420 L 1280 720 L 0 720 Z" fill="rgba(22,54,40,0.34)"/>
    <path d="M0 540 Q 410 470 860 530 T 1280 500 L 1280 720 L 0 720 Z" fill="rgba(20,14,10,0.48)"/>
    <text x="640" y="330" text-anchor="middle" font-size="112">${emoji}</text>
    <text x="640" y="420" text-anchor="middle" fill="#faf8f4" font-family="Georgia,serif" font-size="40" font-weight="bold">${title}</text>
  </svg>`;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}

const SALENTO_GALLERY = [
  {
    id: "taviano",
    label: "Campagne di Taviano",
    url: "/images/salento-hero.jpg",
    fallback: makeSvgBackdrop(
      "Campagne del Basso Salento",
      "#1b4332",
      "#2d6a4f",
      "#b85d3b",
      "🌿"
    ),
  },
  {
    id: "uliveto",
    label: "Uliveto Secolare",
    url: "/images/salento-uliveto.jpg",
    fallback: makeSvgBackdrop(
      "Uliveto Secolare Salentino",
      "#365314",
      "#4d7c0f",
      "#78350f",
      "🫒"
    ),
  },
  {
    id: "grano",
    label: "Grano Antico",
    url: "https://upload.wikimedia.org/wikipedia/commons/thumb/7/7e/Campi_coltivati_a_frumento_a_Fombio.JPG/1280px-Campi_coltivati_a_frumento_a_Fombio.JPG",
    fallback: makeSvgBackdrop(
      "Grano Senatore Cappelli",
      "#b45309",
      "#d97706",
      "#1b4332",
      "🌾"
    ),
  },
  {
    id: "vigneto",
    label: "Vigneto Salentino",
    url: "https://upload.wikimedia.org/wikipedia/commons/thumb/7/75/Vigneto_in_via_Campi.jpg/1280px-Vigneto_in_via_Campi.jpg",
    fallback: makeSvgBackdrop(
      "Vigneto & Percorso Sensoriale",
      "#581c87",
      "#9a3412",
      "#1b4332",
      "🍇"
    ),
  },
  {
    id: "orto",
    label: "Orto & Erbe",
    url: "https://upload.wikimedia.org/wikipedia/commons/thumb/3/3c/Vegetable_garden_1.JPG/1280px-Vegetable_garden_1.JPG",
    fallback: makeSvgBackdrop(
      "Orto Mediterraneo Km 0",
      "#166534",
      "#2d6a4f",
      "#9a3412",
      "🌱"
    ),
  },
  {
    id: "ciceri",
    label: "Ciceri e Tria Km 0",
    url: "https://upload.wikimedia.org/wikipedia/commons/thumb/5/52/Ciceri_e_Tria_2.JPG/1280px-Ciceri_e_Tria_2.JPG",
    fallback: makeSvgBackdrop(
      "Ciceri e Tria · Ricetta Km 0",
      "#9a3412",
      "#b85d3b",
      "#78350f",
      "🍝"
    ),
  },
  {
    id: "pasta",
    label: "Pasta Salentina",
    url: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Orecchiette_pugliesi.JPG/1280px-Orecchiette_pugliesi.JPG",
    fallback: makeSvgBackdrop(
      "Pasta Fatta a Mano Km 0",
      "#b45309",
      "#9a3412",
      "#451a03",
      "🥟"
    ),
  },
  {
    id: "masseria",
    label: "Masseria & Pietra",
    url: "https://upload.wikimedia.org/wikipedia/commons/thumb/d/de/Masseria_Cippano.jpg/1280px-Masseria_Cippano.jpg",
    fallback: makeSvgBackdrop(
      "Masseria & Muretti a Secco",
      "#78350f",
      "#b45309",
      "#1b4332",
      "🏛️"
    ),
  },
];

function getFallbackForUrl(url: string): string {
  const found = SALENTO_GALLERY.find((g) => g.url === url);
  return found ? found.fallback : SALENTO_GALLERY[0].fallback;
}

function uid(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}`;
}

function escHtml(s: string): string {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function createDemoState(): TourState {
  return {
    platform: "pilota",
    lang: "it-IT",
    corso: "Corso AgriHub",
    title: "Salento Autentico — Viaggio tra Cultivar, Sensi e Tradizioni",
    slogan:
      "Vivi il territorio con tutti i sensi: scopri le radici agricole del Basso Salento su Agri-Hub!",
    team: "Team Agri-Hub · ITE De Viti De Marco",
    place: "Taviano & Agro Salentino (LE)",
    scenes: [
      {
        id: "sc_1",
        theme: "cultivar",
        title: "Uliveto Secolare: Cellina di Nardò & Ogliarola",
        place: "Campagne del Basso Salento",
        story:
          "Il nostro viaggio parte dalle cultivar storiche che disegnano il paesaggio salentino: gli ulivi monumentali Cellina di Nardò e Ogliarola Salentina, custodi di biodiversità, resilienza climatica e olio extravergine d'eccellenza.",
        senses: ["Vista", "Tatto", "Olfatto", "Gusto"],
        tags: "Cellina di Nardò, Ogliarola Salentina, Olio EVO Km 0",
        image: "/images/salento-uliveto.jpg",
        hotspots: [
          {
            id: "hs_1a",
            x: 24,
            y: 44,
            icon: "🫒",
            title: "Olivo Cellina di Nardò",
            text: "Cultivar autoctona plurisecolare dai tronchi scultorei: regala un olio extravergine fruttato con note di mandorla e frutti di bosco.",
            fact: "Patrimonio botanico e paesaggistico della penisola salentina.",
          },
          {
            id: "hs_1b",
            x: 50,
            y: 69,
            icon: "☀️",
            title: "Olio Extravergine & Raccolta",
            text: "Le olive raccolte a mano vengono molite a freddo entro poche ore per preservare polifenoli, profumo erbaceo e freschezza.",
            fact: "Filiera cortissima: dall'albero al frantoio locale in giornata.",
          },
          {
            id: "hs_1c",
            x: 78,
            y: 46,
            icon: "🌿",
            title: "Ogliarola Salentina",
            text: "Varietà storica dal sapore armonico e dolce-piccante, protagonista della dieta mediterranea e della cucina contadina locale.",
            fact: "Cultivar simbolo della rigenerazione agricola del Basso Salento.",
          },
        ],
      },
      {
        id: "sc_2",
        theme: "sensoriale",
        title: "Percorso Sensoriale tra Vigna e Macchia",
        place: "Sentiero dei Profumi Mediterranei",
        story:
          "Un itinerario inclusivo accessibile a tutti, dove il territorio si esplora attraverso i profumi del timo, del rosmarino e del mosto di Negroamaro, toccando la pietra viva e ascoltando i suoni della campagna.",
        senses: ["Olfatto", "Udito", "Tatto", "Gusto"],
        tags: "Negroamaro, Primitivo, Timo, Rosmarino, Fico Dottato",
        image: SALENTO_GALLERY[3].url,
        hotspots: [
          {
            id: "hs_2a",
            x: 42,
            y: 52,
            icon: "👃",
            title: "Stazione Olfattiva: Erbe & Vigna",
            text: "Strofinando tra le dita una foglia di salvia o timo selvatico si sprigionano oli essenziali che raccontano il sole e il vento di scirocco.",
            fact: "Percorso progettato anche per visitatori non vedenti o ipovedenti.",
          },
          {
            id: "hs_2b",
            x: 74,
            y: 42,
            icon: "🍷",
            title: "Vigneto Storico di Negroamaro",
            text: "I filari allevati ad alberello pugliese resistono al caldo estivo e danno vita a degustazioni guidate che uniscono storia e territorio.",
            fact: "Vitigno simbolo del Salento da oltre duemila anni.",
          },
        ],
      },
      {
        id: "sc_3",
        theme: "ricette",
        title: "Cucina Km 0: Ciceri e Tria",
        place: "Laboratorio del Gusto Contadino",
        story:
          "Dalla farina di grano antico Senatore Cappelli e dai ceci dell'entroterra nasce il piatto simbolo della festa contadina: pasta fresca bollita unita a una parte fritta croccante in olio EVO, senza sprechi e con ingredienti a metro zero.",
        senses: ["Gusto", "Olfatto", "Vista"],
        tags: "Semola Senatore Cappelli, Ceci locali, Olio EVO, Alloro",
        image: SALENTO_GALLERY[5].url,
        hotspots: [
          {
            id: "hs_3a",
            x: 50,
            y: 48,
            icon: "🍝",
            title: "Il Segreto della Tria Fritta",
            text: "Un terzo delle tagliatelle di sola acqua e semola di grano Senatore Cappelli viene fritto nell'olio extravergine salentino: dona croccantezza e profumo inconfondibile.",
            fact: "Piatto vegetale completo: unisce grano antico e proteine dei legumi.",
          },
          {
            id: "hs_3b",
            x: 24,
            y: 65,
            icon: "♻️",
            title: "Filiera Corta & Zero Sprechi",
            text: "Tutti gli ingredienti percorrono meno di 10 km dal campo alla tavola, sostenendo le piccole aziende agricole locali.",
            fact: "100% ingredienti salentini tracciati anche via QR su Agri-Hub.",
          },
        ],
      },
      {
        id: "sc_4",
        theme: "tradizioni",
        title: "La Masseria, i Muretti a Secco & Taviano",
        place: "Campagne di Taviano (Basso Salento)",
        story:
          "Le masserie fortificate, i muretti a secco costruiti senza malta e le coltivazioni ortofloricole custodiscono la memoria collettiva del lavoro rurale: oggi rivivono con la tracciabilità e il futuro sostenibile di Agri-Hub.",
        senses: ["Vista", "Tatto", "Udito"],
        tags: "Muretti a Secco UNESCO, Masseria, Floricoltura & Ortofrutta Taviano",
        image: "/images/salento-hero.jpg",
        hotspots: [
          {
            id: "hs_4a",
            x: 65,
            y: 40,
            icon: "🏛️",
            title: "Masseria Storica in Pietra",
            text: "La pietra locale isola naturalmente dal caldo estivo e racconta secoli di maestria artigiana, ospitalità e vita comunitaria.",
            fact: "Cuore della didattica rurale e dell'accoglienza nel Salento.",
          },
          {
            id: "hs_4b",
            x: 42,
            y: 74,
            icon: "🤝",
            title: "Muretti a Secco UNESCO",
            text: "Costruiti incastrando a mano pietre calcaree senza malta: proteggono il suolo dall'erosione e creano microhabitat naturali.",
            fact: "Patrimonio Culturale Immateriale UNESCO dal 2018.",
          },
          {
            id: "hs_4c",
            x: 24,
            y: 58,
            icon: "🌾",
            title: "Fiori, Ortofrutta & Agri-Hub",
            text: "Le serre e i campi di Taviano uniscono tradizione contadina e innovazione digitale: tracciabilità QR, mercati locali e turismo lento.",
            fact: "Progetto realizzato nel percorso Agri-Hub / Erasmus+ KA122 VET.",
          },
        ],
      },
    ],
  };
}

export function TourBuilderClient() {
  const [state, setState] = useState<TourState>(() => createDemoState());
  const [hydrated, setHydrated] = useState(false);
  const [step, setStep] = useState<StepId>(1);
  const [activeSceneIdx, setActiveSceneIdx] = useState(0);
  const [selectedHsId, setSelectedHsId] = useState<string | null>(null);
  const [placeMode, setPlaceMode] = useState(true);
  const [previewIdx, setPreviewIdx] = useState(0);
  const [openPopupHs, setOpenPopupHs] = useState<Hotspot | null>(null);

  const [voice, setVoice] = useState<VoiceId>("Aoede");
  const [isSpeaking, setIsSpeaking] = useState(false);

  const [cinemaOpen, setCinemaOpen] = useState(false);
  const [showPrompter, setShowPrompter] = useState(true);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);

  const [vrOpen, setVrOpen] = useState(false);
  const [vrReady, setVrReady] = useState(false);
  const vrMountRef = useRef<HTMLDivElement | null>(null);

  // Supabase delivery & gallery state
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<DeliveryReceipt | null>(null);
  const [gallery, setGallery] = useState<GalleryTourItem[]>([]);
  const [galleryLoading, setGalleryLoading] = useState(false);
  const [galleryNeedsMigration, setGalleryNeedsMigration] = useState(false);
  const [galleryFilter, setGalleryFilter] = useState<string>("TUTTI");
  const [docenteMode, setDocenteMode] = useState(false);
  const [docentePin, setDocentePin] = useState("");

  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const autoPlayRef = useRef(false);
  const autoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3500);
  }, []);

  const fetchGallery = useCallback(async () => {
    setGalleryLoading(true);
    try {
      const res = await fetch("/api/tour", { cache: "no-store" });
      const data = (await res.json()) as {
        tours?: GalleryTourItem[];
        needsMigration?: boolean;
      };
      setGallery(Array.isArray(data.tours) ? data.tours : []);
      setGalleryNeedsMigration(Boolean(data.needsMigration));
    } catch {
      // ignore offline
    } finally {
      setGalleryLoading(false);
    }
  }, []);

  // Load saved state & gallery on client mount
  useEffect(() => {
    try {
      const raw =
        window.localStorage.getItem(STORAGE_KEY) ||
        window.localStorage.getItem("agrihub_pilota_tour_builder_v1");
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<TourState>;
        if (parsed && Array.isArray(parsed.scenes) && parsed.scenes.length > 0) {
          setState({
            ...createDemoState(),
            ...parsed,
            lang: (parsed.lang && parsed.lang in LANG_OPTIONS
              ? parsed.lang
              : "it-IT") as LangId,
            corso: parsed.corso || "Corso AgriHub",
            scenes: parsed.scenes,
          });
        }
      }
    } catch {
      // fallback to demo state
    }
    setHydrated(true);
    void fetchGallery();
  }, [fetchGallery]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      notify(
        "⚠️ Spazio locale quasi pieno: consegna il tour nella Galleria o esporta (.json)."
      );
    }
  }, [state, hydrated, notify]);

  useEffect(() => {
    return () => {
      stopVoice();
      if (autoTimerRef.current) clearTimeout(autoTimerRef.current);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  function stopVoice() {
    if (audioRef.current) {
      try {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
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

  const activeLang = LANG_OPTIONS[state.lang] || LANG_OPTIONS["it-IT"];

  function fallbackWebSpeech(text: string, onEnd?: () => void) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setIsSpeaking(false);
      onEnd?.();
      return;
    }
    try {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = activeLang.id;
      u.rate = 0.98;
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
    } catch {
      setIsSpeaking(false);
      onEnd?.();
    }
  }

  async function speakText(text: string, onEnd?: () => void) {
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
          voice,
          lang: activeLang.id,
          style: activeLang.style,
        }),
      });
      if (!res.ok) throw new Error("TTS error");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onended = () => {
        URL.revokeObjectURL(url);
        if (audioRef.current === audio) audioRef.current = null;
        setIsSpeaking(false);
        onEnd?.();
      };
      audio.onerror = () => {
        URL.revokeObjectURL(url);
        fallbackWebSpeech(text, onEnd);
      };
      await audio.play();
    } catch {
      fallbackWebSpeech(text, onEnd);
    }
  }

  function speakScene(scene: TourScene | undefined, onEnd?: () => void) {
    if (!scene) {
      onEnd?.();
      return;
    }
    const th = THEMES[scene.theme] || THEMES.cultivar;
    const hsSummary = scene.hotspots
      .map((h) => `${h.title}: ${h.text}`)
      .join(" ");
    const full = `${scene.title}. ${th.label}. ${scene.story} ${hsSummary}`;
    void speakText(full, onEnd);
  }

  const safeActiveIdx = Math.min(activeSceneIdx, Math.max(0, state.scenes.length - 1));
  const activeScene = state.scenes[safeActiveIdx];
  const safePreviewIdx = Math.min(previewIdx, Math.max(0, state.scenes.length - 1));
  const previewScene = state.scenes[safePreviewIdx];
  const selectedHs =
    activeScene?.hotspots.find((h) => h.id === selectedHsId) || null;
  const activePlatform = PLATFORMS[state.platform] || PLATFORMS.pilota;

  const videoScript = useMemo(() => {
    const p = PLATFORMS[state.platform] || PLATFORMS.pilota;
    const lines: string[] = [];
    lines.push(
      `🎬 [0:00 - 0:12 · APERTURA · ${state.corso} · ${activeLang.flag}]`
    );
    lines.push(`"${state.slogan || "Scopri il Salento autentico!"}"`);
    lines.push(`(Inquadra "${state.title}" · ${state.place} · ${state.team})`);
    lines.push("");
    state.scenes.forEach((sc, i) => {
      const th = THEMES[sc.theme] || THEMES.cultivar;
      const start = 12 + i * 16;
      const end = start + 16;
      lines.push(
        `📍 [0:${String(start).padStart(2, "0")} - 0:${String(end).padStart(
          2,
          "0"
        )} · TAPPA ${i + 1}: ${sc.title.toUpperCase()}] (${th.icon} ${th.label})`
      );
      lines.push(`Voce: "${sc.story}"`);
      if (sc.hotspots.length > 0) {
        lines.push(
          `Azione sullo schermo: clicca su ${sc.hotspots
            .map((h) => `${h.icon} ${h.title}`)
            .join(" e ")}.`
        );
      }
      lines.push("");
    });
    lines.push("🚀 [FINALE · CALL TO ACTION]");
    lines.push(
      `"Questo è il territorio che raccontiamo: visita ${p.name} (${p.url}) e vivi l'esperienza autentica del Salento!"`
    );
    return lines.join("\n");
  }, [state, activeLang.flag]);

  // Publish directly to Supabase Gallery
  async function publishToSupabase() {
    if (!state.title.trim() || state.title.trim().length < 3) {
      notify("⚠️ Inserisci un titolo nel Passo 1 prima di consegnare.");
      setStep(1);
      return;
    }
    if (!state.team.trim() || state.team.trim().length < 2) {
      notify("⚠️ Inserisci il nome del Team / Codice Studente nel Passo 1.");
      setStep(1);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/tour", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          titolo: state.title,
          slogan: state.slogan,
          team: state.team,
          classe_corso: state.corso || "Corso AgriHub",
          territorio: state.place,
          piattaforma: state.platform,
          lingua: state.lang,
          scenes: state.scenes,
          tour_json: state,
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
          created_at: string;
        };
      };
      if (!res.ok || !data.ok || !data.tour) {
        throw new Error(data.error || "Errore nella consegna.");
      }

      const shareUrl = `${window.location.origin}${data.sharePath}`;
      const qrDataUrl = await QRCode.toDataURL(shareUrl, { width: 220, margin: 2 });
      setReceipt({
        codice_breve: data.tour.codice_breve,
        titolo: data.tour.titolo,
        team: data.tour.team,
        classe_corso: data.tour.classe_corso,
        created_at: data.tour.created_at,
        shareUrl,
        qrDataUrl,
      });
      notify(`🚀 Tour consegnato e pubblicato! Codice #${data.tour.codice_breve}`);
      void fetchGallery();
    } catch (err) {
      notify(
        `❌ ${err instanceof Error ? err.message : "Errore consegna su Supabase"}`
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function loadTourFromGallery(codice: string) {
    try {
      const res = await fetch(`/api/tour?codice=${encodeURIComponent(codice)}`);
      const data = (await res.json()) as {
        tour?: { tour_json?: TourState; titolo?: string };
        error?: string;
      };
      if (!res.ok || !data.tour?.tour_json) {
        throw new Error(data.error || "Tour non disponibile");
      }
      setState({
        ...createDemoState(),
        ...data.tour.tour_json,
      });
      setActiveSceneIdx(0);
      setPreviewIdx(0);
      setSelectedHsId(null);
      setStep(4);
      notify(`📥 Tour "${data.tour.titolo}" caricato nel Builder!`);
    } catch (err) {
      notify(`❌ ${err instanceof Error ? err.message : "Errore caricamento"}`);
    }
  }

  async function deleteTourFromGallery(codice: string) {
    if (!window.confirm(`Rimuovere definitivamente il tour #${codice} dalla galleria?`)) {
      return;
    }
    try {
      const res = await fetch(`/api/tour?codice=${encodeURIComponent(codice)}`, {
        method: "DELETE",
        headers: docentePin ? { "x-docente-pin": docentePin } : {},
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Non autorizzato");
      }
      notify(`🗑️ Tour #${codice} rimosso dalla galleria.`);
      void fetchGallery();
    } catch (err) {
      notify(`❌ ${err instanceof Error ? err.message : "Errore eliminazione"}`);
    }
  }

  // Scene mutations
  function updateActiveScene(patch: Partial<TourScene>) {
    setState((prev) => ({
      ...prev,
      scenes: prev.scenes.map((sc, idx) =>
        idx === safeActiveIdx ? { ...sc, ...patch } : sc
      ),
    }));
  }

  function addScene() {
    const themeOrder: ThemeId[] = [
      "cultivar",
      "sensoriale",
      "ricette",
      "tradizioni",
    ];
    const nextTheme = themeOrder[state.scenes.length % themeOrder.length];
    const defaultImg =
      nextTheme === "ricette"
        ? SALENTO_GALLERY[5].url
        : nextTheme === "sensoriale"
        ? SALENTO_GALLERY[3].url
        : nextTheme === "tradizioni"
        ? SALENTO_GALLERY[7].url
        : SALENTO_GALLERY[2].url;
    const newScene: TourScene = {
      id: uid("sc"),
      theme: nextTheme,
      title: `Tappa ${state.scenes.length + 1} · ${THEMES[nextTheme].label}`,
      place: state.place || "Agro Salentino",
      story: THEME_PROMPTS[nextTheme],
      senses: ["Vista", "Olfatto"],
      tags: "",
      image: defaultImg,
      hotspots: [],
    };
    setState((prev) => ({ ...prev, scenes: [...prev.scenes, newScene] }));
    setActiveSceneIdx(state.scenes.length);
    setSelectedHsId(null);
    notify("➕ Nuova tappa aggiunta!");
  }

  function moveScene(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= state.scenes.length) return;
    setState((prev) => {
      const next = [...prev.scenes];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return { ...prev, scenes: next };
    });
    setActiveSceneIdx(target);
  }

  function deleteScene(idx: number) {
    if (state.scenes.length <= 1) {
      notify("⚠️ Il tour deve avere almeno 1 tappa.");
      return;
    }
    if (!window.confirm("Eliminare questa tappa e i suoi hotspot?")) return;
    setState((prev) => ({
      ...prev,
      scenes: prev.scenes.filter((_, i) => i !== idx),
    }));
    setActiveSceneIdx(Math.max(0, idx - 1));
    setSelectedHsId(null);
  }

  function toggleSense(sense: string) {
    if (!activeScene) return;
    const exists = activeScene.senses.includes(sense);
    const nextSenses = exists
      ? activeScene.senses.filter((s) => s !== sense)
      : [...activeScene.senses, sense];
    updateActiveScene({ senses: nextSenses });
  }

  function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new window.Image();
      img.onload = () => {
        const maxW = 1080;
        const scale = Math.min(1, maxW / img.width);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.78);
        updateActiveScene({ image: dataUrl });
        notify("📸 Foto caricata e ottimizzata!");
      };
      if (typeof ev.target?.result === "string") {
        img.src = ev.target.result;
      }
    };
    reader.readAsDataURL(file);
  }

  function addHotspotAt(xPct: number, yPct: number) {
    if (!activeScene) return;
    const defaultIcon =
      activeScene.theme === "ricette"
        ? "🍝"
        : activeScene.theme === "sensoriale"
        ? "👃"
        : activeScene.theme === "tradizioni"
        ? "🏛️"
        : "🫒";
    const newHs: Hotspot = {
      id: uid("hs"),
      x: Math.max(6, Math.min(94, Math.round(xPct))),
      y: Math.max(12, Math.min(84, Math.round(yPct))),
      icon: defaultIcon,
      title: `Punto ${activeScene.hotspots.length + 1}`,
      text: "Inserisci qui il racconto, il profumo o la curiosità territoriale...",
      fact: "",
    };
    updateActiveScene({ hotspots: [...activeScene.hotspots, newHs] });
    setSelectedHsId(newHs.id);
    notify("📌 Hotspot posizionato! Personalizza titolo e testo a destra.");
  }

  function handleStageClick(e: React.MouseEvent<HTMLDivElement>) {
    if (!placeMode) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    const yPct = ((e.clientY - rect.top) / rect.height) * 100;
    addHotspotAt(xPct, yPct);
  }

  function updateSelectedHs(patch: Partial<Hotspot>) {
    if (!activeScene || !selectedHsId) return;
    updateActiveScene({
      hotspots: activeScene.hotspots.map((h) =>
        h.id === selectedHsId ? { ...h, ...patch } : h
      ),
    });
  }

  function deleteSelectedHs() {
    if (!activeScene || !selectedHsId) return;
    updateActiveScene({
      hotspots: activeScene.hotspots.filter((h) => h.id !== selectedHsId),
    });
    setSelectedHsId(null);
    notify("🗑️ Hotspot rimosso.");
  }

  // Cinema & Auto-Tour
  function stopAutoPlay() {
    autoPlayRef.current = false;
    setIsAutoPlaying(false);
    if (autoTimerRef.current) clearTimeout(autoTimerRef.current);
  }

  function runAutoPlayStep(idx: number) {
    if (!autoPlayRef.current) return;
    setPreviewIdx(idx);
    setOpenPopupHs(null);
    const sc = state.scenes[idx];
    speakScene(sc, () => {
      if (!autoPlayRef.current) return;
      if (idx < state.scenes.length - 1) {
        autoTimerRef.current = setTimeout(() => {
          runAutoPlayStep(idx + 1);
        }, 1400);
      } else {
        stopAutoPlay();
        notify("🎬 Auto-Tour completato!");
      }
    });
  }

  function toggleAutoPlay() {
    if (isAutoPlaying) {
      stopAutoPlay();
      stopVoice();
    } else {
      autoPlayRef.current = true;
      setIsAutoPlaying(true);
      runAutoPlayStep(safePreviewIdx);
    }
  }

  function openCinema() {
    setPreviewIdx(0);
    setOpenPopupHs(null);
    stopAutoPlay();
    setCinemaOpen(true);
  }

  function closeCinema() {
    stopAutoPlay();
    stopVoice();
    setCinemaOpen(false);
  }

  // Meta Quest WebXR 360 (lazy A-Frame)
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
    s.onerror = () =>
      notify("⚠️ Impossibile caricare A-Frame VR (verifica la connessione).");
    document.head.appendChild(s);
  }, [vrOpen, notify]);

  useEffect(() => {
    if (!vrOpen || !vrReady || !vrMountRef.current || !previewScene) return;
    const sc = previewScene;
    const origin =
      typeof window !== "undefined" ? window.location.origin : "";
    const resolvedImg = sc.image.startsWith("/") ? origin + sc.image : sc.image;
    const cards = sc.hotspots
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
  }, [vrOpen, vrReady, previewScene]);

  // Export standalone HTML tour (offline backup)
  function exportStandaloneHTML() {
    const p = activePlatform;
    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : "https://agrihub-pilota.vercel.app";
    const resolvedScenes = state.scenes.map((sc) => ({
      ...sc,
      image: sc.image.startsWith("/") ? origin + sc.image : sc.image,
    }));
    const tourData = JSON.stringify({
      ...state,
      scenes: resolvedScenes,
      platformInfo: p,
      themes: THEMES,
    }).replace(/</g, "\\u003c");

    const scOpen = "<sc" + "ript>";
    const scClose = "</sc" + "ript>";

    const html = `<!DOCTYPE html>
<html lang="${state.lang.slice(0, 2)}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escHtml(state.title)} — Tour Virtuale Agri-Hub</title>
  <style>
    :root{--bg:#faf8f4;--ink:#1a241f;--olive:#1b4332;--terra:#b85d3b;--border:#e3ddd0;}
    *{box-sizing:border-box}body{margin:0;font-family:system-ui,-apple-system,sans-serif;background:var(--bg);color:var(--ink)}
    .hero{background:linear-gradient(135deg,#122b20,#1b4332 58%,#7c371d);color:#faf8f4;padding:20px;border-bottom:4px solid #b85d3b}
    .in{max-width:1120px;margin:0 auto}
    h1{margin:8px 0 4px;font-family:Georgia,serif;font-size:clamp(1.4rem,3vw,2.1rem)}
    .pill{display:inline-flex;align-items:center;gap:6px;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.3);border-radius:999px;padding:4px 12px;font-size:.8rem;font-weight:700;color:#faf8f4}
    .wrap{max-width:1120px;margin:0 auto;padding:18px}
    .menu{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px}
    .mbtn{padding:8px 14px;border-radius:999px;border:1.5px solid var(--border);background:#fff;font-weight:700;font-size:.84rem;cursor:pointer}
    .mbtn.active{background:var(--olive);color:#fff;border-color:var(--olive)}
    .stage{position:relative;width:100%;aspect-ratio:16/9;border-radius:16px;overflow:hidden;background:#122b20;box-shadow:0 14px 34px rgba(0,0,0,.18)}
    .stage img{width:100%;height:100%;object-fit:cover;display:block}
    .grad{position:absolute;inset:0;pointer-events:none;background:linear-gradient(180deg,rgba(18,43,32,.35),transparent 30%,transparent 58%,rgba(18,43,32,.86))}
    .cap{position:absolute;left:18px;right:18px;bottom:16px;color:#faf8f4}
    .cap h2{margin:4px 0;font-family:Georgia,serif}
    .cap p{margin:0;font-size:.9rem;color:#e6efe9;max-width:760px}
    .pin{position:absolute;transform:translate(-50%,-50%);width:42px;height:42px;border-radius:50%;background:#faf8f4;border:3px solid #b85d3b;font-size:1.2rem;cursor:pointer;display:flex;align-items:center;justify-content:center;box-shadow:0 6px 18px rgba(0,0,0,.4)}
    .pin:hover{transform:translate(-50%,-50%) scale(1.15);border-color:var(--olive)}
    .tag{position:absolute;top:-28px;left:50%;transform:translateX(-50%);background:rgba(18,43,32,.92);color:#faf8f4;padding:2px 8px;border-radius:999px;font-size:.72rem;font-weight:700;white-space:nowrap}
    .pop{position:absolute;right:16px;top:16px;width:min(350px,calc(100% - 32px));background:rgba(250,248,244,.98);border:2px solid #b85d3b;border-radius:14px;padding:14px;box-shadow:0 14px 36px rgba(0,0,0,.35);z-index:10}
    .pop.hidden{display:none}
    .btn{padding:8px 14px;border-radius:10px;border:none;font-weight:700;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;gap:6px;font-size:.84rem}
    .btn-olive{background:var(--olive);color:#fff}.btn-terra{background:var(--terra);color:#fff}
    .cta{margin-top:18px;background:#fff;border:1px solid var(--border);border-radius:16px;padding:16px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px}
  </style>
</head>
<body>
  <header class="hero"><div class="in">
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
      <span class="pill">🌿 ${escHtml(state.corso)} · ${escHtml(state.place)}</span>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button class="btn btn-terra" onclick="speakCur()">🔊 Voce AI Tappa</button>
        <a class="btn btn-olive" href="${p.url}" target="_blank" rel="noopener">${p.icon} ${escHtml(p.name)} ↗</a>
      </div>
    </div>
    <h1>${escHtml(state.title)}</h1>
    <p style="margin:0;color:#e6efe9;">${escHtml(state.slogan)} — <em>${escHtml(state.team)}</em></p>
  </div></header>
  <main class="wrap">
    <div id="menu" class="menu"></div>
    <div class="stage">
      <img id="s-img" alt="" />
      <div class="grad"></div>
      <div id="pins"></div>
      <div id="pop" class="pop hidden"></div>
      <div class="cap">
        <div id="s-meta" style="font-size:.8rem;color:#fde68a;font-weight:700;"></div>
        <h2 id="s-title"></h2>
        <p id="s-story"></p>
      </div>
    </div>
    <div class="cta">
      <div>
        <strong>${p.icon} ${escHtml(p.name)}</strong><br/>
        <span style="font-size:.84rem;color:#4a5951;">${escHtml(p.tagline)}</span>
      </div>
      <a class="btn btn-olive" href="${p.url}" target="_blank" rel="noopener">Esplora ↗</a>
    </div>
  </main>
  ${scOpen}
    const TOUR = ${tourData};
    let idx = 0, aud = null;
    function esc(s){return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
    function stopV(){if(aud){try{aud.pause();}catch(e){}aud=null;}if('speechSynthesis'in window)try{speechSynthesis.cancel();}catch(e){}}
    async function speak(txt){
      stopV();
      try{
        const r = await fetch('${TTS_ENDPOINT}',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:txt.slice(0,650),voice:'${voice}',lang:'${activeLang.id}',style:'${activeLang.style.replace(/'/g, "\\'")}'})});
        if(!r.ok) throw 0;
        const u = URL.createObjectURL(await r.blob()); aud = new Audio(u); aud.play();
      }catch(e){ if('speechSynthesis'in window){const u=new SpeechSynthesisUtterance(txt);u.lang='${activeLang.id}';speechSynthesis.speak(u);} }
    }
    function speakCur(){const sc=TOUR.scenes[idx]; speak(sc.title+'. '+sc.story);}
    function render(){
      const sc = TOUR.scenes[idx];
      const th = TOUR.themes[sc.theme] || {icon:'🌿',label:'Salento'};
      document.getElementById('menu').innerHTML = TOUR.scenes.map((s,i)=>'<button class="mbtn '+(i===idx?'active':'')+'" onclick="idx='+i+';stopV();render()">'+(TOUR.themes[s.theme]?.icon||'📍')+' '+(i+1)+'. '+esc(s.title)+'</button>').join('');
      document.getElementById('s-img').src = sc.image;
      document.getElementById('s-meta').textContent = th.icon+' '+th.label + (sc.place?' · 📍 '+sc.place:'') + (sc.tags?' · 🌾 '+sc.tags:'');
      document.getElementById('s-title').textContent = sc.title;
      document.getElementById('s-story').textContent = sc.story;
      document.getElementById('pop').classList.add('hidden');
      document.getElementById('pins').innerHTML = (sc.hotspots||[]).map((h,hi)=>'<button class="pin" style="left:'+h.x+'%;top:'+h.y+'%" onclick="openHs('+hi+')">'+(h.icon||'📍')+'<span class="tag">'+esc(h.title)+'</span></button>').join('');
    }
    function openHs(hi){
      const h = (TOUR.scenes[idx].hotspots||[])[hi]; if(!h) return;
      const p = document.getElementById('pop');
      p.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:start;"><strong>'+(h.icon||'📍')+' '+esc(h.title)+'</strong><button onclick="document.getElementById(\\'pop\\').classList.add(\\'hidden\\')" style="border:none;background:none;cursor:pointer;font-size:1rem;">✕</button></div><p style="font-size:.86rem;margin:8px 0;">'+esc(h.text)+'</p>'+(h.fact?'<div style="background:#e6f0ea;padding:6px 9px;border-radius:6px;font-size:.78rem;margin-bottom:8px;">🌿 '+esc(h.fact)+'</div>':'')+'<button class="btn btn-olive" onclick="speak(TOUR.scenes[idx].hotspots['+hi+'].title+\\'. \\'+TOUR.scenes[idx].hotspots['+hi+'].text)">🔊 Ascolta</button>';
      p.classList.remove('hidden');
    }
    render();
  ${scClose}
</body>
</html>`;

    const slug =
      (state.title || "tour_agrihub")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_|_$/g, "")
        .slice(0, 40) || "tour_agrihub";
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${slug}.html`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    notify(`🌐 Tour autonomo "${slug}.html" scaricato!`);
  }

  function exportJSON() {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: "application/json;charset=utf-8",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "progetto_tour_agrihub.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    notify("💾 Progetto salvato (.json)!");
  }

  function importJSON(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(String(ev.target?.result || "")) as TourState;
        if (!parsed || !Array.isArray(parsed.scenes) || !parsed.scenes.length) {
          throw new Error("invalid");
        }
        setState({ ...createDemoState(), ...parsed });
        setActiveSceneIdx(0);
        setPreviewIdx(0);
        setSelectedHsId(null);
        notify("📂 Progetto caricato con successo!");
      } catch {
        notify("❌ File JSON non valido.");
      }
    };
    reader.readAsText(file);
  }

  async function copyScript() {
    try {
      await navigator.clipboard.writeText(videoScript);
      setCopied(true);
      notify("📋 Script Regia Video copiato negli appunti!");
      setTimeout(() => setCopied(false), 2200);
    } catch {
      notify("Seleziona e copia il testo dal riquadro scuro.");
    }
  }

  const prompterText = useMemo(() => {
    if (!previewScene) return "";
    if (safePreviewIdx === 0) {
      return `[APERTURA] "${state.slogan}" — ${previewScene.story}`;
    }
    if (safePreviewIdx === state.scenes.length - 1) {
      return `${previewScene.story} — [FINALE] "Scopri il nostro territorio su ${activePlatform.name}!"`;
    }
    return previewScene.story;
  }, [previewScene, safePreviewIdx, state.scenes.length, state.slogan, activePlatform.name]);

  const filteredGallery = useMemo(() => {
    if (galleryFilter === "TUTTI") return gallery;
    return gallery.filter((g) => g.classe_corso === galleryFilter);
  }, [gallery, galleryFilter]);

  return (
    <div className="min-h-screen bg-[#faf8f4]">
      {/* HERO EDITORIALE */}
      <section className="relative overflow-hidden border-b border-[#e3ddd0] bg-[#163628] text-[#faf8f4]">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-25"
          style={{ backgroundImage: "url('/images/salento-uliveto.jpg')" }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#122b20]/95 via-[#163628]/85 to-[#7c371d]/75" />

        <div className="relative mx-auto max-w-7xl px-5 py-10 sm:px-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-3xl">
              <p className="text-xs font-bold tracking-[0.2em] text-[#d5e6dc] uppercase">
                Agri-Hub &amp; Erasmus+ KA122 VET Salento · Promozione Territoriale
              </p>
              <h1 className="font-editorial mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                Virtual Tour Builder &amp; Galleria Consegne
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-[#e6efe9] sm:text-base">
                Crea il tuo tour virtuale su <strong>cultivar storiche</strong>,{" "}
                <strong>percorsi sensoriali</strong>, <strong>ricette Km 0</strong> e{" "}
                <strong>tradizioni contadine</strong> (IT/EN/ES) e{" "}
                <strong>consegnalo in 1 clic nella Galleria online</strong> con QR Code!
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={state.lang}
                onChange={(e) =>
                  setState((prev) => ({ ...prev, lang: e.target.value as LangId }))
                }
                aria-label="Lingua Tour e Voce AI"
                className="rounded-lg border border-white/25 bg-black/30 px-2.5 py-2 text-xs font-semibold text-white"
              >
                {Object.values(LANG_OPTIONS).map((l) => (
                  <option key={l.id} value={l.id} className="text-[#1a241f]">
                    {l.flag} {l.label}
                  </option>
                ))}
              </select>

              <select
                value={voice}
                onChange={(e) => setVoice(e.target.value as VoiceId)}
                aria-label="Timbro Voce AI"
                className="rounded-lg border border-white/25 bg-black/30 px-2.5 py-2 text-xs font-semibold text-white"
              >
                <option value="Aoede" className="text-[#1a241f]">
                  🎙️ Aoede (calda)
                </option>
                <option value="Orus" className="text-[#1a241f]">
                  🎙️ Orus (narratore)
                </option>
                <option value="Leda" className="text-[#1a241f]">
                  🎙️ Leda (giovane)
                </option>
              </select>

              {isSpeaking && (
                <button
                  type="button"
                  onClick={stopVoice}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700"
                >
                  <VolumeX className="h-3.5 w-3.5" />
                  Stop
                </button>
              )}

              <button
                type="button"
                onClick={openCinema}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#b85d3b] px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#9a4626]"
              >
                <Film className="h-3.5 w-3.5" />
                Regia Video
              </button>

              <button
                type="button"
                onClick={() => {
                  setStep(5);
                  void fetchGallery();
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300/60 bg-amber-600/85 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-700"
              >
                <Globe2 className="h-3.5 w-3.5" />
                Galleria ({gallery.length})
              </button>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            {Object.values(PLATFORMS).map((p) => (
              <a
                key={p.id}
                href={p.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/25 px-3 py-1 text-xs font-semibold text-[#faf8f4] hover:bg-[#b85d3b]"
              >
                <span>{p.icon}</span>
                <span>{p.name}</span>
                <ExternalLink className="h-3 w-3 opacity-80" />
              </a>
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-5 py-7 sm:px-8">
        {/* SELETTORE OPZIONE A / B / C */}
        <div className="mb-5 grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="flex items-center justify-between gap-3 rounded-2xl border-2 border-[#1b4332] bg-[#e6f0ea] px-4 py-3.5">
            <div>
              <span className="inline-block rounded-full bg-[#1b4332] px-2.5 py-0.5 text-[10px] font-bold text-white uppercase">
                Opzione A · Attiva qui
              </span>
              <h2 className="font-editorial mt-1 text-base font-semibold text-[#1a241f]">
                🌿 Tour Virtuale + Video
              </h2>
              <p className="text-xs text-[#4a5951]">
                4 tappe con foto, hotspot parlanti, Guida Video e consegna in Galleria con QR.
              </p>
            </div>
          </div>

          <Link
            href="/sistema-solare"
            className="group flex items-center justify-between gap-3 rounded-2xl border-2 border-[#d8cbb6] bg-gradient-to-r from-[#132a1e] to-[#2d4a39] px-4 py-3.5 text-[#faf8f4] transition-all hover:border-amber-400 hover:shadow-md"
          >
            <div>
              <span className="inline-block rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-black text-[#1a140c] uppercase">
                Opzione B · Giochino
              </span>
              <h2 className="font-editorial mt-1 text-base font-semibold text-white">
                🪐 Sistema Solare Cultivar
              </h2>
              <p className="text-xs text-[#dce9e0]">
                7 pianeti-cultivar, Quiz biodiversità e builder per creare nuovi pianeti!
              </p>
            </div>
            <ChevronRight className="h-5 w-5 shrink-0 text-amber-300 transition-transform group-hover:translate-x-1" />
          </Link>

          <Link
            href="/notti-masseria"
            className="group flex items-center justify-between gap-3 rounded-2xl border-2 border-emerald-500/40 bg-gradient-to-r from-[#090d0b] to-[#1a261f] px-4 py-3.5 text-[#faf8f4] transition-all hover:border-emerald-400 hover:shadow-md"
          >
            <div>
              <span className="inline-block rounded-full bg-emerald-400 px-2.5 py-0.5 text-[10px] font-black text-[#070a08] uppercase">
                Opzione C · Sala CAM
              </span>
              <h2 className="font-editorial mt-1 text-base font-semibold text-white">
                🔦 5 Notti in Masseria
              </h2>
              <p className="text-xs text-[#b9cdc0]">
                6 telecamere, Batteria Solare e Custodi Meccanici delle Cultivar Salentine!
              </p>
            </div>
            <ChevronRight className="h-5 w-5 shrink-0 text-emerald-400 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>

        {/* PRIVACY-BY-DESIGN BANNER */}
        <div className="mb-5 flex items-start gap-3 rounded-xl border border-[#b7d6c4] bg-[#e6f0ea] px-4 py-3 text-xs text-[#1b4332]">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            <strong>Consegna Zero-Account &amp; Privacy-by-Design:</strong> nessun login Google
            richiesto! Usa nomi di squadra o codici pseudonimizzati (es. <em>Team Ulivo 3A</em> o{" "}
            <em>KA122-Gruppo2</em>) ed evita volti riconoscibili di minori. Nessuno studente può
            cancellare i lavori consegnati dagli altri.
          </p>
        </div>

        {/* STEPPER 4 PASSI + GALLERIA CONSEGNE */}
        <nav
          aria-label="Fasi costruzione tour"
          className="mb-6 grid grid-cols-2 gap-2.5 lg:grid-cols-5"
        >
          {[
            { n: 1 as const, t: "Progetto & Corso", s: "AgriHub / Erasmus+" },
            { n: 2 as const, t: "Tappe & Foto", s: "4 Tematiche Salento" },
            { n: 3 as const, t: "Hotspot Foto", s: "Clicca & Racconta" },
            { n: 4 as const, t: "Anteprima & Consegna", s: "Pubblica, VR, HTML" },
            { n: 5 as const, t: `Galleria (${gallery.length})`, s: "Tour Consegnati" },
          ].map((item) => {
            const active = step === item.n;
            const isGal = item.n === 5;
            return (
              <button
                key={item.n}
                type="button"
                onClick={() => {
                  setStep(item.n);
                  setOpenPopupHs(null);
                  if (item.n === 5) void fetchGallery();
                }}
                className={`flex items-center gap-2.5 rounded-2xl border-2 px-3.5 py-3 text-left transition-all ${
                  active
                    ? isGal
                      ? "border-[#b85d3b] bg-[#f8ebe5] shadow-sm"
                      : "border-[#1b4332] bg-[#e6f0ea] shadow-sm"
                    : "border-[#e3ddd0] bg-white hover:border-[#c9bfae]"
                }`}
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    active
                      ? isGal
                        ? "bg-[#b85d3b] text-white"
                        : "bg-[#1b4332] text-white"
                      : "border border-[#e3ddd0] bg-[#faf8f4] text-[#6f7d75]"
                  }`}
                >
                  {isGal ? "🌍" : item.n}
                </span>
                <div className="min-w-0">
                  <div className="truncate text-xs font-bold text-[#1a241f] sm:text-sm">
                    {item.t}
                  </div>
                  <div className="truncate text-[11px] text-[#6f7d75]">{item.s}</div>
                </div>
              </button>
            );
          })}
        </nav>

        {/* ================================================================ */}
        {/* STEP 1: PROGETTO, CORSO & PIATTAFORMA                            */}
        {/* ================================================================ */}
        {step === 1 && (
          <div className="rounded-2xl border border-[#e3ddd0] bg-white p-6 shadow-xs">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#f2ede2] pb-4">
              <h2 className="font-editorial text-xl font-semibold text-[#1a241f]">
                1. Imposta il Progetto, il Corso e la Piattaforma Agri-Hub
              </h2>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (
                      window.confirm(
                        "Ripristinare il template demo completo del Salento (4 tappe)?"
                      )
                    ) {
                      setState(createDemoState());
                      setActiveSceneIdx(0);
                      setPreviewIdx(0);
                      setSelectedHsId(null);
                      notify("🔄 Template Demo Salento ripristinato!");
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-1.5 text-xs font-semibold text-[#1a241f] hover:bg-[#f2ede2]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Demo Salento (4 tappe)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!window.confirm("Creare un nuovo tour vuoto da zero?")) return;
                    setState({
                      platform: state.platform,
                      lang: state.lang,
                      corso: state.corso,
                      title: "Il Nostro Tour Agri-Hub",
                      slogan:
                        "Scopri i sapori, i profumi e le tradizioni del Salento!",
                      team: "Team Studenti Agri-Hub",
                      place: "Taviano & Salento",
                      scenes: [
                        {
                          id: uid("sc"),
                          theme: "cultivar",
                          title: "Tappa 1 · Le Nostre Cultivar Storiche",
                          place: "Campagne Salentine",
                          story:
                            "Descrivi qui il punto di partenza del tuo percorso nel territorio...",
                          senses: ["Vista", "Olfatto"],
                          tags: "Grano Senatore Cappelli, Olio EVO",
                          image: "/images/salento-hero.jpg",
                          hotspots: [],
                        },
                      ],
                    });
                    setActiveSceneIdx(0);
                    setPreviewIdx(0);
                    setSelectedHsId(null);
                    setStep(2);
                    notify("✨ Nuovo tour vuoto pronto!");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-1.5 text-xs font-semibold text-[#1a241f] hover:bg-[#f2ede2]"
                >
                  <FilePlus2 className="h-3.5 w-3.5" />
                  Nuovo Tour Vuoto
                </button>
              </div>
            </div>

            {/* PLATFORM CARDS */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {Object.values(PLATFORMS).map((p) => {
                const selected = state.platform === p.id;
                return (
                  <div
                    key={p.id}
                    onClick={() => {
                      setState((prev) => ({ ...prev, platform: p.id }));
                      notify(`✅ Piattaforma selezionata: ${p.name}`);
                    }}
                    className={`flex cursor-pointer flex-col justify-between rounded-xl border-2 p-4 transition-all ${
                      selected
                        ? "border-[#1b4332] bg-[#e6f0ea] shadow-xs"
                        : "border-[#e3ddd0] bg-[#faf8f4] hover:border-[#1b4332]/50"
                    }`}
                  >
                    <div>
                      <h3 className="text-base font-bold text-[#1a241f]">
                        {p.icon} {p.name}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#4a5951]">
                        {p.tagline}
                      </p>
                    </div>
                    <a
                      href={p.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#1b4332] hover:underline"
                    >
                      Apri piattaforma live
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                );
              })}
            </div>

            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="space-y-3.5">
                {/* CORSO / PERCORSO PRESETS */}
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#1a241f]">
                    Percorso / Corso (usato per raggruppare le consegne in Galleria)
                  </label>
                  <div className="mb-2 flex flex-wrap gap-1.5">
                    {CORSO_PRESETS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setState((prev) => ({ ...prev, corso: c }))}
                        className={`rounded-full border px-3 py-1 text-xs font-bold transition-all ${
                          state.corso === c
                            ? "border-[#1b4332] bg-[#1b4332] text-white"
                            : "border-[#e3ddd0] bg-[#faf8f4] text-[#4a5951] hover:border-[#1b4332]"
                        }`}
                      >
                        {c === "Erasmus+ KA122 VET" ? "🇪🇺 " : "🌱 "}
                        {c}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    value={state.corso}
                    onChange={(e) =>
                      setState((prev) => ({ ...prev, corso: e.target.value }))
                    }
                    placeholder="Es. Corso AgriHub oppure Erasmus+ KA122 VET"
                    className="w-full rounded-xl border border-[#d8d0c0] bg-[#faf8f4] px-3.5 py-2 text-sm text-[#1a241f] focus:border-[#1b4332] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-[#1a241f]">
                    Titolo del Tour Virtuale
                  </label>
                  <input
                    type="text"
                    value={state.title}
                    onChange={(e) =>
                      setState((prev) => ({ ...prev, title: e.target.value }))
                    }
                    className="w-full rounded-xl border border-[#d8d0c0] bg-[#faf8f4] px-3.5 py-2.5 text-sm text-[#1a241f] focus:border-[#1b4332] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-[#1a241f]">
                    Slogan / Apertura del Video Promozionale
                  </label>
                  <input
                    type="text"
                    value={state.slogan}
                    onChange={(e) =>
                      setState((prev) => ({ ...prev, slogan: e.target.value }))
                    }
                    className="w-full rounded-xl border border-[#d8d0c0] bg-[#faf8f4] px-3.5 py-2.5 text-sm text-[#1a241f] focus:border-[#1b4332] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#1a241f]">
                      Team / Codice Studente (GDPR-safe)
                    </label>
                    <input
                      type="text"
                      value={state.team}
                      onChange={(e) =>
                        setState((prev) => ({ ...prev, team: e.target.value }))
                      }
                      className="w-full rounded-xl border border-[#d8d0c0] bg-[#faf8f4] px-3.5 py-2.5 text-sm text-[#1a241f] focus:border-[#1b4332] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#1a241f]">
                      Territorio / Comune
                    </label>
                    <input
                      type="text"
                      value={state.place}
                      onChange={(e) =>
                        setState((prev) => ({ ...prev, place: e.target.value }))
                      }
                      className="w-full rounded-xl border border-[#d8d0c0] bg-[#faf8f4] px-3.5 py-2.5 text-sm text-[#1a241f] focus:border-[#1b4332] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#1b4332] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#2d6a4f]"
                  >
                    Avanti: Tappe &amp; Foto
                    <ChevronRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void speakText(
                        `${state.title}. ${state.slogan} ${state.team} — ${activePlatform.name}.`
                      )
                    }
                    className="inline-flex items-center gap-2 rounded-xl border border-[#d8d0c0] bg-white px-4 py-2.5 text-sm font-semibold text-[#1a241f] hover:bg-[#f2ede2]"
                  >
                    <Volume2 className="h-4 w-4 text-[#1b4332]" />
                    Ascolta Intro ({activeLang.flag})
                  </button>
                </div>
              </div>

              {/* AUTO-GENERATED VIDEO SCRIPT */}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-xs font-bold text-[#1a241f]">
                    🎬 Traccia Regia Video Promozionale (60–90 sec)
                  </span>
                  <button
                    type="button"
                    onClick={() => void copyScript()}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-2.5 py-1 text-xs font-semibold text-[#1a241f] hover:bg-[#f2ede2]"
                  >
                    {copied ? (
                      <Check className="h-3.5 w-3.5 text-[#1b4332]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copied ? "Copiato!" : "Copia Script"}
                  </button>
                </div>
                <pre className="max-h-80 overflow-y-auto rounded-xl border border-[#32423a] bg-[#16231d] p-4 font-sans text-xs leading-relaxed whitespace-pre-wrap text-[#f5efe4]">
                  {videoScript}
                </pre>
                <div className="mt-2.5 rounded-xl border border-[#d8cbb6] bg-[#faf8f4] p-3 text-xs text-[#4a5951]">
                  <strong className="text-[#1b4332]">
                    🎬 Come trasformare questo script in Video (in 4 passi):
                  </strong>
                  <ol className="mt-1 list-decimal space-y-1 pl-4 text-[11px] leading-relaxed">
                    <li>
                      Completa le 4 tappe e clicca <strong>🎬 Regia Video</strong> in alto.
                    </li>
                    <li>
                      Registra lo schermo con <strong>Windows (Win+Alt+R)</strong>,{" "}
                      <strong>Clipchamp</strong> o <strong>Canva → Presenta e registra</strong>{" "}
                      mentre la Voce AI legge lo script (o leggi dal Teleprompter).
                    </li>
                    <li>
                      Rifinisci gratis su{" "}
                      <a
                        href="https://www.canva.com/it_it/creare/video/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-bold text-[#1b4332] underline"
                      >
                        Canva Video
                      </a>
                      ,{" "}
                      <a
                        href="https://clipchamp.com/it/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-bold text-[#1b4332] underline"
                      >
                        Microsoft Clipchamp
                      </a>{" "}
                      o{" "}
                      <a
                        href="https://www.capcut.com/it-it/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-bold text-[#1b4332] underline"
                      >
                        CapCut
                      </a>{" "}
                      aggiungendo musica e il <strong>QR Code del Tour</strong> alla fine!
                    </li>
                    <li>
                      Per l&apos;<strong>Erasmus+ KA122 VET</strong>, seleziona{" "}
                      <strong>🇬🇧 English</strong> o <strong>🇪🇸 Español</strong> in alto!
                    </li>
                  </ol>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* STEP 2: TAPPE & FOTO DEL TERRITORIO                              */}
        {/* ================================================================ */}
        {step === 2 && activeScene && (
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            <div className="rounded-2xl border border-[#e3ddd0] bg-white p-5 shadow-xs lg:col-span-4">
              <div className="mb-4 flex items-center justify-between border-b border-[#f2ede2] pb-3">
                <h2 className="font-editorial text-lg font-semibold text-[#1a241f]">
                  📍 Le Tue Tappe ({state.scenes.length})
                </h2>
                <button
                  type="button"
                  onClick={addScene}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#1b4332] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2d6a4f]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Aggiungi
                </button>
              </div>

              <div className="space-y-2.5">
                {state.scenes.map((sc, idx) => {
                  const th = THEMES[sc.theme] || THEMES.cultivar;
                  const active = idx === safeActiveIdx;
                  return (
                    <div
                      key={sc.id}
                      onClick={() => {
                        setActiveSceneIdx(idx);
                        setSelectedHsId(null);
                      }}
                      className={`flex cursor-pointer items-center gap-2.5 rounded-xl border p-2.5 transition-all ${
                        active
                          ? "border-[#1b4332] bg-[#e6f0ea]/70 shadow-xs"
                          : "border-[#e3ddd0] bg-[#faf8f4] hover:border-[#c8beae]"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={sc.image}
                        alt=""
                        onError={(e) => {
                          const img = e.currentTarget;
                          img.onerror = null;
                          img.src = getFallbackForUrl(sc.image);
                        }}
                        className="h-12 w-16 shrink-0 rounded-lg border border-[#e3ddd0] object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-bold text-[#1a241f]">
                          {idx + 1}. {sc.title || "Nuova Tappa"}
                        </div>
                        <span
                          className={`mt-1 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${th.badgeClass}`}
                        >
                          {th.icon} {th.label.split(" ")[0]} · {sc.hotspots.length} pin
                        </span>
                      </div>
                      <div className="flex flex-col gap-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            moveScene(idx, -1);
                          }}
                          title="Sposta su"
                          className="rounded border border-[#e3ddd0] bg-white p-1 text-[#4a5951] hover:bg-[#f2ede2]"
                        >
                          <ArrowUp className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            moveScene(idx, 1);
                          }}
                          title="Sposta giù"
                          className="rounded border border-[#e3ddd0] bg-white p-1 text-[#4a5951] hover:bg-[#f2ede2]"
                        >
                          <ArrowDown className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteScene(idx);
                          }}
                          title="Elimina tappa"
                          className="rounded border border-red-200 bg-red-50 p-1 text-red-700 hover:bg-red-100"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-[#e3ddd0] bg-white p-6 shadow-xs lg:col-span-8">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-[#f2ede2] pb-3.5">
                <h2 className="font-editorial text-xl font-semibold text-[#1a241f]">
                  ✏️ Modifica Tappa {safeActiveIdx + 1}
                </h2>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      updateActiveScene({
                        story:
                          THEME_PROMPTS[activeScene.theme] || THEME_PROMPTS.cultivar,
                      });
                      notify("✨ Testo guida inserito: personalizzalo con le tue parole!");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-1.5 text-xs font-semibold text-[#1a241f] hover:bg-[#f2ede2]"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#b85d3b]" />
                    Suggerisci testo guida
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#b85d3b] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#9a4626]"
                  >
                    Posiziona Hotspot sulla Foto
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="mb-4">
                <label className="mb-1.5 block text-xs font-bold text-[#1a241f]">
                  Tematica del Territorio
                </label>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {Object.values(THEMES).map((th) => {
                    const active = activeScene.theme === th.id;
                    return (
                      <button
                        key={th.id}
                        type="button"
                        onClick={() => updateActiveScene({ theme: th.id })}
                        className={`flex items-center gap-2 rounded-xl border-2 px-3.5 py-2.5 text-left text-xs font-bold transition-all ${
                          active
                            ? "border-[#1b4332] bg-[#e6f0ea] text-[#1b4332]"
                            : "border-[#e3ddd0] bg-[#faf8f4] text-[#4a5951] hover:border-[#c8beae]"
                        }`}
                      >
                        <span className="text-base">{th.icon}</span>
                        <span>{th.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#1a241f]">
                    Titolo della Tappa
                  </label>
                  <input
                    type="text"
                    value={activeScene.title}
                    onChange={(e) => updateActiveScene({ title: e.target.value })}
                    className="w-full rounded-xl border border-[#d8d0c0] bg-[#faf8f4] px-3 py-2 text-sm focus:border-[#1b4332] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#1a241f]">
                    Luogo / Ambientazione
                  </label>
                  <input
                    type="text"
                    value={activeScene.place}
                    onChange={(e) => updateActiveScene({ place: e.target.value })}
                    className="w-full rounded-xl border border-[#d8d0c0] bg-[#faf8f4] px-3 py-2 text-sm focus:border-[#1b4332] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="mt-3.5">
                <label className="mb-1 block text-xs font-bold text-[#1a241f]">
                  Racconto Narrativo (letto anche dalla Voce AI in {activeLang.flag}{" "}
                  {activeLang.label})
                </label>
                <textarea
                  rows={3}
                  value={activeScene.story}
                  onChange={(e) => updateActiveScene({ story: e.target.value })}
                  className="w-full rounded-xl border border-[#d8d0c0] bg-[#faf8f4] px-3 py-2 text-sm focus:border-[#1b4332] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="mt-3.5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#1a241f]">
                    Percorso Sensoriale Attivato
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {ALL_SENSES.map((s) => {
                      const active = activeScene.senses.includes(s.id);
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => toggleSense(s.id)}
                          className={`rounded-full border px-2.5 py-1 text-xs font-semibold transition-all ${
                            active
                              ? "border-[#6d28d9] bg-[#ede9fe] text-[#5b21b6]"
                              : "border-[#e3ddd0] bg-white text-[#4a5951] hover:bg-[#faf8f4]"
                          }`}
                        >
                          {s.icon} {s.id}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#1a241f]">
                    Cultivar / Ingredienti Km 0
                  </label>
                  <input
                    type="text"
                    value={activeScene.tags}
                    onChange={(e) => updateActiveScene({ tags: e.target.value })}
                    placeholder="Es. Grano Senatore Cappelli, Olio EVO, Ceci"
                    className="w-full rounded-xl border border-[#d8d0c0] bg-[#faf8f4] px-3 py-2 text-sm focus:border-[#1b4332] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="mt-5 border-t border-[#f2ede2] pt-4">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-bold text-[#1a241f]">
                    📷 Fotografia della Tappa (Galleria Salento o tua Foto)
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#1b4332] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2d6a4f]">
                    <Upload className="h-3.5 w-3.5" />
                    Carica la tua foto
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {SALENTO_GALLERY.map((g) => {
                    const selected = activeScene.image === g.url;
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => {
                          updateActiveScene({ image: g.url });
                          notify(`🖼️ Foto "${g.label}" selezionata!`);
                        }}
                        className={`group relative aspect-video overflow-hidden rounded-xl border-2 text-left transition-all ${
                          selected
                            ? "border-[#b85d3b] ring-2 ring-[#b85d3b]/40"
                            : "border-[#e3ddd0] hover:border-[#1b4332]"
                        }`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={g.url}
                          alt={g.label}
                          onError={(e) => {
                            const img = e.currentTarget;
                            img.onerror = null;
                            img.src = g.fallback;
                          }}
                          className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                        />
                        <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-2 py-1.5 text-[11px] font-semibold text-white">
                          {g.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* STEP 3: EDITOR HOTSPOT INTERATTIVI                               */}
        {/* ================================================================ */}
        {step === 3 && activeScene && (
          <div className="rounded-2xl border border-[#e3ddd0] bg-white p-6 shadow-xs">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#f2ede2] pb-4">
              <div>
                <h2 className="font-editorial text-xl font-semibold text-[#1a241f]">
                  3. Posiziona gli Hotspot Interattivi sulla Foto
                </h2>
                <p className="text-xs text-[#6f7d75]">
                  Scegli la tappa e <strong>clicca in qualsiasi punto della fotografia</strong> per
                  posizionare un punto di interesse parlante!
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={safeActiveIdx}
                  onChange={(e) => {
                    setActiveSceneIdx(Number(e.target.value));
                    setSelectedHsId(null);
                  }}
                  className="rounded-lg border border-[#d8d0c0] bg-[#faf8f4] px-3 py-1.5 text-xs font-bold text-[#1a241f]"
                >
                  {state.scenes.map((sc, i) => (
                    <option key={sc.id} value={i}>
                      Tappa {i + 1}: {sc.title}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => setPlaceMode((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    placeMode
                      ? "bg-[#1b4332] text-white"
                      : "border border-[#d8d0c0] bg-[#faf8f4] text-[#1a241f]"
                  }`}
                >
                  {placeMode ? (
                    <Crosshair className="h-3.5 w-3.5" />
                  ) : (
                    <Hand className="h-3.5 w-3.5" />
                  )}
                  {placeMode ? "Clicca per aggiungere: ATTIVO" : "Solo selezione"}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setPreviewIdx(safeActiveIdx);
                    setStep(4);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#b85d3b] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#9a4626]"
                >
                  Anteprima &amp; Consegna
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
              <div className="lg:col-span-8">
                <div
                  onClick={handleStageClick}
                  className={`relative aspect-video w-full overflow-hidden rounded-2xl border-2 border-[#e3ddd0] bg-[#16231d] shadow-md select-none ${
                    placeMode ? "cursor-crosshair" : "cursor-default"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={activeScene.image}
                    alt={activeScene.title}
                    onError={(e) => {
                      const img = e.currentTarget;
                      img.onerror = null;
                      img.src = getFallbackForUrl(activeScene.image);
                    }}
                    className="h-full w-full object-cover"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-black/75" />

                  {activeScene.hotspots.map((h) => {
                    const isSel = h.id === selectedHsId;
                    return (
                      <button
                        key={h.id}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedHsId(h.id);
                        }}
                        style={{ left: `${h.x}%`, top: `${h.y}%` }}
                        className={`absolute z-10 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 text-lg shadow-lg transition-transform ${
                          isSel
                            ? "scale-120 border-[#1b4332] bg-[#e6f0ea] ring-4 ring-amber-300/60"
                            : "border-[#b85d3b] bg-[#faf8f4] hover:scale-110"
                        }`}
                      >
                        <span>{h.icon}</span>
                        <span className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 rounded-full border border-amber-300/40 bg-[#122b20]/90 px-2 py-0.5 text-[11px] font-bold whitespace-nowrap text-white">
                          {h.title || "Hotspot"}
                        </span>
                      </button>
                    );
                  })}

                  <div className="pointer-events-none absolute inset-x-4 bottom-3.5 flex items-end justify-between gap-2 text-white">
                    <div>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                          THEMES[activeScene.theme].badgeClass
                        }`}
                      >
                        {THEMES[activeScene.theme].icon} {THEMES[activeScene.theme].label}
                      </span>
                      <h3 className="font-editorial mt-1 text-lg font-semibold drop-shadow">
                        {activeScene.title}
                      </h3>
                    </div>
                    <span className="rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-semibold">
                      🎯 Clicca sulla foto per inserire un pin
                    </span>
                  </div>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-[#6f7d75]">
                    {activeScene.hotspots.length} hotspot inseriti in questa tappa.
                  </span>
                  <button
                    type="button"
                    onClick={() => addHotspotAt(50, 50)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-1.5 text-xs font-semibold text-[#1a241f] hover:bg-[#f2ede2]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Aggiungi Hotspot al centro
                  </button>
                </div>
              </div>

              <div className="rounded-2xl border border-[#e3ddd0] bg-[#faf8f4] p-4 lg:col-span-4">
                <div className="mb-3 flex items-center justify-between">
                  <strong className="text-sm text-[#1a241f]">📌 Dettaglio Hotspot</strong>
                  {selectedHs && (
                    <button
                      type="button"
                      onClick={deleteSelectedHs}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100"
                    >
                      <Trash2 className="h-3 w-3" />
                      Elimina
                    </button>
                  )}
                </div>

                {!selectedHs ? (
                  <p className="py-10 text-center text-xs leading-relaxed text-[#6f7d75]">
                    👆 Clicca su un punto della fotografia per creare un nuovo hotspot, oppure
                    seleziona un pin già presente per modificarlo.
                  </p>
                ) : (
                  <div className="space-y-3">
                    <div>
                      <label className="mb-1 block text-xs font-bold text-[#1a241f]">
                        Icona del Pin
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {HOTSPOT_ICONS.map((ic) => (
                          <button
                            key={ic}
                            type="button"
                            onClick={() => updateSelectedHs({ icon: ic })}
                            className={`flex h-9 w-9 items-center justify-center rounded-lg border text-lg ${
                              selectedHs.icon === ic
                                ? "border-[#1b4332] bg-[#e6f0ea]"
                                : "border-[#e3ddd0] bg-white hover:bg-[#f2ede2]"
                            }`}
                          >
                            {ic}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-bold text-[#1a241f]">
                        Titolo dell&apos;Hotspot
                      </label>
                      <input
                        type="text"
                        value={selectedHs.title}
                        onChange={(e) => updateSelectedHs({ title: e.target.value })}
                        className="w-full rounded-xl border border-[#d8d0c0] bg-white px-3 py-2 text-sm focus:border-[#1b4332] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-bold text-[#1a241f]">
                        Racconto / Storytelling
                      </label>
                      <textarea
                        rows={3}
                        value={selectedHs.text}
                        onChange={(e) => updateSelectedHs({ text: e.target.value })}
                        className="w-full rounded-xl border border-[#d8d0c0] bg-white px-3 py-2 text-sm focus:border-[#1b4332] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-bold text-[#1a241f]">
                        Curiosità Km 0 / Valore Territoriale
                      </label>
                      <input
                        type="text"
                        value={selectedHs.fact}
                        onChange={(e) => updateSelectedHs({ fact: e.target.value })}
                        placeholder="Es. Cultivar autoctona ricca di polifenoli"
                        className="w-full rounded-xl border border-[#d8d0c0] bg-white px-3 py-2 text-sm focus:border-[#1b4332] focus:outline-none"
                      />
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          void speakText(
                            `${selectedHs.title}. ${selectedHs.text} ${selectedHs.fact || ""}`
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#1b4332] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2d6a4f]"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        Prova Voce AI
                      </button>
                      <span className="text-[11px] text-[#6f7d75]">
                        Pos: {selectedHs.x}% · {selectedHs.y}%
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* STEP 4: ANTEPRIMA, CONSEGNA SUPABASE, REGIA VIDEO & EXPORT       */}
        {/* ================================================================ */}
        {step === 4 && previewScene && (
          <div className="space-y-6">
            {/* CONSEGNA DIRETTA SUPABASE + RECEIPT CARD */}
            <div className="rounded-2xl border-2 border-[#1b4332] bg-gradient-to-r from-[#e6f0ea] via-[#f5f9f6] to-[#faf8f4] p-6 shadow-sm">
              <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                <div className="max-w-2xl">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1b4332] px-3 py-0.5 text-[11px] font-bold text-white">
                    🚀 Consegna Diretta al Docente · Zero Drive &amp; Zero Account Google
                  </span>
                  <h2 className="font-editorial mt-2 text-2xl font-semibold text-[#1a241f]">
                    Consegna &amp; Pubblica il tuo Tour nella Galleria Online
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#4a5951]">
                    Con 1 clic il tuo tour (<strong>{state.team}</strong> ·{" "}
                    <strong>{state.corso}</strong> · {activeLang.flag}) viene consegnato al docente,
                    pubblicato nella <strong>Galleria Agri-Hub</strong> e riceve subito un{" "}
                    <strong>link condivisibile + QR Code</strong> navigabile anche dai partner
                    europei Erasmus+ e dai visori Meta Quest!
                  </p>
                </div>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void publishToSupabase()}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#1b4332] px-6 py-3.5 text-sm font-bold text-white shadow-md transition-all hover:bg-[#2d6a4f] disabled:opacity-60"
                >
                  <Send className="h-4 w-4" />
                  {submitting ? "Pubblicazione in corso..." : "Consegna & Pubblica Online"}
                </button>
              </div>

              {receipt && (
                <div className="mt-5 flex flex-col items-center justify-between gap-5 rounded-2xl border border-[#b7d6c4] bg-white p-5 sm:flex-row">
                  <div className="flex-1">
                    <div className="inline-flex items-center gap-2 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-900">
                      ✅ Consegna registrata! Codice: #{receipt.codice_breve}
                    </div>
                    <h3 className="font-editorial mt-2 text-lg font-semibold text-[#1a241f]">
                      {receipt.titolo}
                    </h3>
                    <p className="text-xs text-[#4a5951]">
                      {receipt.team} · {receipt.classe_corso}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Link
                        href={`/tour/${receipt.codice_breve}`}
                        target="_blank"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#1b4332] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#2d6a4f]"
                      >
                        Apri Tour Pubblicato
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                      <button
                        type="button"
                        onClick={async () => {
                          await navigator.clipboard.writeText(receipt.shareUrl);
                          notify("📋 Link pubblico copiato!");
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#d8d0c0] bg-[#faf8f4] px-3.5 py-2 text-xs font-semibold text-[#1a241f] hover:bg-[#f2ede2]"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        Copia Link Condivisibile
                      </button>
                      <button
                        type="button"
                        onClick={() => setStep(5)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#b85d3b] bg-[#f8ebe5] px-3.5 py-2 text-xs font-semibold text-[#9a4626]"
                      >
                        <Globe2 className="h-3.5 w-3.5" />
                        Vedi in Galleria
                      </button>
                    </div>
                  </div>
                  {receipt.qrDataUrl && (
                    <div className="shrink-0 text-center">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={receipt.qrDataUrl}
                        alt="QR Code consegna"
                        className="h-32 w-32 rounded-xl border border-[#e3ddd0] p-1.5"
                      />
                      <span className="mt-1 block text-[10px] font-bold text-[#6f7d75]">
                        QR Code del Tour
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* INTERACTIVE PREVIEW */}
            <div className="rounded-2xl border border-[#e3ddd0] bg-white p-6 shadow-xs">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#f2ede2] pb-4">
                <div>
                  <h2 className="font-editorial text-xl font-semibold text-[#1a241f]">
                    {state.title}
                  </h2>
                  <p className="text-xs text-[#6f7d75]">
                    {state.team} · {state.corso} · {activeLang.flag} · {activePlatform.name}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={openCinema}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#b85d3b] px-4 py-2 text-xs font-semibold text-white hover:bg-[#9a4626]"
                  >
                    <Film className="h-4 w-4" />
                    Regia Video + Teleprompter
                  </button>
                  <button
                    type="button"
                    onClick={() => setVrOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#163628] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2d6a4f]"
                  >
                    <Glasses className="h-4 w-4" />
                    VR 360° (Meta Quest)
                  </button>
                  <button
                    type="button"
                    onClick={() => speakScene(previewScene)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#1b4332] bg-[#e6f0ea] px-4 py-2 text-xs font-semibold text-[#1b4332] hover:bg-[#d5e8dc]"
                  >
                    <Volume2 className="h-4 w-4" />
                    Voce AI ({activeLang.flag})
                  </button>
                </div>
              </div>

              <div className="mb-4 flex flex-wrap gap-2">
                {state.scenes.map((sc, i) => {
                  const th = THEMES[sc.theme] || THEMES.cultivar;
                  const active = i === safePreviewIdx;
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => {
                        setPreviewIdx(i);
                        setOpenPopupHs(null);
                        stopVoice();
                      }}
                      className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all ${
                        active
                          ? "border-[#1b4332] bg-[#1b4332] text-white"
                          : "border-[#e3ddd0] bg-[#faf8f4] text-[#1a241f] hover:border-[#1b4332]/50"
                      }`}
                    >
                      {th.icon} {i + 1}. {sc.title}
                    </button>
                  );
                })}
              </div>

              <div className="relative aspect-video w-full overflow-hidden rounded-2xl border-2 border-[#e3ddd0] bg-[#122b20] shadow-lg">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewScene.image}
                  alt={previewScene.title}
                  onError={(e) => {
                    const img = e.currentTarget;
                    img.onerror = null;
                    img.src = getFallbackForUrl(previewScene.image);
                  }}
                  className="h-full w-full object-cover"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-black/80" />

                {previewScene.hotspots.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => setOpenPopupHs(h)}
                    style={{ left: `${h.x}%`, top: `${h.y}%` }}
                    className="absolute z-10 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-[#b85d3b] bg-[#faf8f4] text-lg shadow-lg transition-transform hover:scale-115 hover:border-[#1b4332]"
                  >
                    <span>{h.icon}</span>
                    <span className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 rounded-full border border-amber-300/40 bg-[#122b20]/90 px-2 py-0.5 text-[11px] font-bold whitespace-nowrap text-white">
                      {h.title}
                    </span>
                  </button>
                ))}

                {openPopupHs && (
                  <div className="absolute top-4 right-4 z-20 w-[min(350px,calc(100%-2rem))] rounded-2xl border-2 border-[#b85d3b] bg-[#faf8f4]/98 p-4 text-[#1a241f] shadow-2xl">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-editorial text-base font-bold">
                        {openPopupHs.icon} {openPopupHs.title}
                      </h4>
                      <button
                        type="button"
                        onClick={() => setOpenPopupHs(null)}
                        className="rounded p-1 text-[#6f7d75] hover:bg-[#e3ddd0]/50"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[#4a5951]">
                      {openPopupHs.text}
                    </p>
                    {openPopupHs.fact && (
                      <div className="mt-2.5 rounded-lg border-l-3 border-[#1b4332] bg-[#e6f0ea] px-2.5 py-1.5 text-[11px] font-medium text-[#1b4332]">
                        🌿 {openPopupHs.fact}
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        void speakText(
                          `${openPopupHs.title}. ${openPopupHs.text} ${openPopupHs.fact || ""}`
                        )
                      }
                      className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#1b4332] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2d6a4f]"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      Ascolta con Voce AI
                    </button>
                  </div>
                )}

                <div className="absolute inset-x-4 bottom-4 flex flex-wrap items-end justify-between gap-3 text-white">
                  <div className="max-w-2xl">
                    <div className="mb-1.5 flex flex-wrap gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                          THEMES[previewScene.theme].badgeClass
                        }`}
                      >
                        {THEMES[previewScene.theme].icon}{" "}
                        {THEMES[previewScene.theme].label}
                      </span>
                      {previewScene.place && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-0.5 text-[11px] font-semibold text-[#faf8f4]">
                          <MapPin className="h-3 w-3" />
                          {previewScene.place}
                        </span>
                      )}
                    </div>
                    <h3 className="font-editorial text-xl font-semibold drop-shadow sm:text-2xl">
                      {previewScene.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#e6efe9] drop-shadow sm:text-sm">
                      {previewScene.story}
                    </p>
                  </div>

                  <div className="flex shrink-0 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewIdx(
                          (safePreviewIdx - 1 + state.scenes.length) %
                            state.scenes.length
                        );
                        setOpenPopupHs(null);
                        stopVoice();
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/30 bg-black/50 px-3 py-1.5 text-xs font-semibold text-white hover:bg-black/75"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      Prec
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewIdx((safePreviewIdx + 1) % state.scenes.length);
                        setOpenPopupHs(null);
                        stopVoice();
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/30 bg-black/50 px-3 py-1.5 text-xs font-semibold text-white hover:bg-black/75"
                    >
                      Succ
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* BACKUP OFFLINE EXPORTS */}
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="rounded-2xl border border-[#e3ddd0] bg-white p-6">
                <h3 className="font-editorial text-lg font-semibold text-[#1a241f]">
                  💾 Copia Offline &amp; Riuso Progetto
                </h3>
                <p className="mt-1 text-xs text-[#4a5951]">
                  Oltre alla consegna online su Supabase, puoi scaricare una copia offline HTML o
                  salvare la bozza JSON per riprenderla domani.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={exportStandaloneHTML}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#1b4332] bg-[#e6f0ea] px-4 py-2 text-xs font-semibold text-[#1b4332] hover:bg-[#d5e8dc]"
                  >
                    <Download className="h-4 w-4" />
                    Scarica Offline (.html)
                  </button>
                  <button
                    type="button"
                    onClick={exportJSON}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#d8d0c0] bg-[#faf8f4] px-3.5 py-2 text-xs font-semibold text-[#1a241f]"
                  >
                    <Save className="h-4 w-4" />
                    Salva (.json)
                  </button>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#d8d0c0] bg-[#faf8f4] px-3.5 py-2 text-xs font-semibold text-[#1a241f]">
                    <FolderOpen className="h-4 w-4" />
                    Carica (.json)
                    <input
                      type="file"
                      accept="application/json,.json"
                      onChange={importJSON}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div className="rounded-2xl border border-[#e3ddd0] bg-white p-6">
                <h3 className="font-editorial text-lg font-semibold text-[#1a241f]">
                  🎬 Guida Passo-Passo: Come Creare il Video Promozionale (60–90 sec)
                </h3>
                <ol className="mt-2.5 list-decimal space-y-2 pl-5 text-xs leading-relaxed text-[#4a5951]">
                  <li>
                    <strong>Prepara il Tour &amp; lo Script:</strong> completa le 4 tappe e copia lo{" "}
                    <em>Script Regia Video</em> dallo Step 1 (puoi leggerlo tu oppure far parlare la
                    Voce AI!).
                  </li>
                  <li>
                    <strong>Apri la Regia Pulita:</strong> clicca{" "}
                    <strong>🎬 Regia Video + Teleprompter</strong> qui sopra per mettere il tour a
                    tutto schermo.
                  </li>
                  <li>
                    <strong>Registra lo schermo mentre esplori le tappe:</strong> su Windows premi{" "}
                    <kbd className="rounded border border-[#d8d0c0] bg-[#faf8f4] px-1.5 py-0.5 font-mono text-[10px]">
                      Win + Alt + R
                    </kbd>{" "}
                    (oppure usa <strong>Clipchamp → Registra schermo</strong> /{" "}
                    <strong>Canva → Presenta e registra</strong>) mentre premi{" "}
                    <strong>▶️ Auto-Tour + Voce AI</strong> o clicchi gli hotspot.
                  </li>
                  <li>
                    <strong>Monta e rifinisci (gratis e senza filigrana):</strong> carica la
                    registrazione su una delle piattaforme consigliate qui sotto, aggiungi un titolo
                    iniziale, una musica leggera e nell&apos;ultimo fotogramma inserisci il{" "}
                    <strong>QR Code del tuo Tour</strong>!
                  </li>
                  <li>
                    <strong>Consegna:</strong> premi <strong>🚀 Consegna &amp; Pubblica Online</strong>{" "}
                    qui sopra per pubblicare il tour nella Galleria Agri-Hub e mostra il video al
                    docente!
                  </li>
                </ol>

                <div className="mt-4 border-t border-[#f2ede2] pt-3.5">
                  <p className="mb-2 text-[11px] font-bold tracking-wider text-[#1b4332] uppercase">
                    🧰 Piattaforme gratuite consigliate per creare il video:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <a
                      href="https://www.canva.com/it_it/creare/video/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-[#b7d6c4] bg-[#e6f0ea] px-3 py-1.5 text-xs font-bold text-[#1b4332] hover:bg-[#d5e8dc]"
                    >
                      🎨 Canva Video (Consigliato scuola) ↗
                    </a>
                    <a
                      href="https://clipchamp.com/it/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-[#d8d0c0] bg-[#faf8f4] px-3 py-1.5 text-xs font-bold text-[#1a241f] hover:bg-[#f2ede2]"
                    >
                      💻 Microsoft Clipchamp (Già su Windows 11) ↗
                    </a>
                    <a
                      href="https://www.capcut.com/it-it/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-[#d8d0c0] bg-[#faf8f4] px-3 py-1.5 text-xs font-bold text-[#1a241f] hover:bg-[#f2ede2]"
                    >
                      📱 CapCut (Ideale da smartphone) ↗
                    </a>
                    <a
                      href="https://obsproject.com/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-[#d8d0c0] bg-[#faf8f4] px-3 py-1.5 text-xs font-bold text-[#1a241f] hover:bg-[#f2ede2]"
                    >
                      🎥 OBS Studio (Registrazione PC) ↗
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* STEP 5: GALLERIA CONSEGNE PUBBLICA & MODERAZIONE DOCENTE         */}
        {/* ================================================================ */}
        {step === 5 && (
          <div className="rounded-2xl border border-[#e3ddd0] bg-white p-6 shadow-xs">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#f2ede2] pb-4">
              <div>
                <h2 className="font-editorial text-2xl font-semibold text-[#1a241f]">
                  🌍 Galleria dei Tour Consegnati (Agri-Hub &amp; Erasmus+ KA122 VET)
                </h2>
                <p className="text-xs text-[#6f7d75]">
                  Tutti i lavori consegnati dagli studenti sono subito navigabili online, con QR
                  Code, Voce AI e Meta Quest VR.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href="/presentazione"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1b4332] px-3.5 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-[#2d6a4f]"
                >
                  📽️ Modalità Presentazione (Demo Day)
                </Link>
                <button
                  type="button"
                  onClick={() => void fetchGallery()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-1.5 text-xs font-semibold text-[#1a241f] hover:bg-[#f2ede2]"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${galleryLoading ? "animate-spin" : ""}`} />
                  Aggiorna
                </button>
                <button
                  type="button"
                  onClick={() => setDocenteMode((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    docenteMode
                      ? "bg-[#b85d3b] text-white"
                      : "border border-[#e3ddd0] bg-[#faf8f4] text-[#4a5951]"
                  }`}
                >
                  <Lock className="h-3.5 w-3.5" />
                  {docenteMode ? "Moderazione Docente: ATTIVA" : "Moderazione Docente"}
                </button>
              </div>
            </div>

            {docenteMode && (
              <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-[#e7bfb0] bg-[#f8ebe5] px-4 py-3 text-xs text-[#7c371d]">
                <strong>🎓 Area Moderazione Docente:</strong>
                <span>
                  Se non sei già loggato in Area Operatori, inserisci il codice moderazione per
                  poter eliminare prove/duplicati:
                </span>
                <input
                  type="password"
                  value={docentePin}
                  onChange={(e) => setDocentePin(e.target.value)}
                  placeholder="Codice docente (default: DEVITI-DOCENTE)"
                  className="rounded-lg border border-[#d8b49e] bg-white px-3 py-1 text-xs text-[#1a241f]"
                />
              </div>
            )}

            {galleryNeedsMigration && (
              <div className="mb-5 rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950">
                <strong>⚙️ Prima attivazione Supabase richiesta (30 secondi):</strong> esegui una
                sola volta lo script <code>supabase/011_tour_virtuali.sql</code> nel{" "}
                <strong>SQL Editor di Supabase</strong> per attivare la consegna diretta e la
                Galleria Pubblica!
              </div>
            )}

            {/* FILTER PILLS */}
            <div className="mb-5 flex flex-wrap gap-2">
              {["TUTTI", ...CORSO_PRESETS].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setGalleryFilter(c)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all ${
                    galleryFilter === c
                      ? "border-[#1b4332] bg-[#1b4332] text-white"
                      : "border-[#e3ddd0] bg-[#faf8f4] text-[#4a5951] hover:border-[#1b4332]"
                  }`}
                >
                  {c === "TUTTI" ? `Tutti (${gallery.length})` : c}
                </button>
              ))}
            </div>

            {filteredGallery.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#d8d0c0] bg-[#faf8f4] py-14 text-center">
                <p className="text-sm font-semibold text-[#4a5951]">
                  Nessun tour consegnato in questa categoria ancora.
                </p>
                <p className="mt-1 text-xs text-[#6f7d75]">
                  Completa il tuo tour e clicca <strong>Consegna &amp; Pubblica Online</strong>{" "}
                  allo Step 4!
                </p>
                <button
                  type="button"
                  onClick={() => setStep(4)}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#1b4332] px-4 py-2 text-xs font-semibold text-white"
                >
                  Vai alla Consegna →
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                {filteredGallery.map((item) => {
                  const lFlag =
                    LANG_OPTIONS[(item.lingua as LangId) || "it-IT"]?.flag || "🇮🇹";
                  const dateLabel = new Date(item.created_at).toLocaleString("it-IT", {
                    day: "2-digit",
                    month: "2-digit",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  });
                  return (
                    <article
                      key={item.id}
                      className="flex flex-col overflow-hidden rounded-2xl border border-[#e3ddd0] bg-[#faf8f4] shadow-xs transition-all hover:border-[#1b4332]/50 hover:shadow-md"
                    >
                      <div className="relative aspect-video w-full bg-[#122b20]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.cover_image || "/images/salento-uliveto.jpg"}
                          alt={item.titolo}
                          onError={(e) => {
                            const img = e.currentTarget;
                            img.onerror = null;
                            img.src = "/images/salento-uliveto.jpg";
                          }}
                          className="h-full w-full object-cover"
                        />
                        <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
                          <span className="rounded-full bg-[#122b20]/85 px-2.5 py-0.5 text-[10px] font-bold text-amber-200">
                            {item.classe_corso}
                          </span>
                          <span className="rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-bold text-[#1a241f]">
                            {lFlag} · {item.num_tappe} tappe
                          </span>
                        </div>
                        <span className="font-code absolute right-2.5 bottom-2 rounded bg-black/70 px-2 py-0.5 text-[10px] font-bold text-white">
                          #{item.codice_breve}
                        </span>
                      </div>

                      <div className="flex flex-1 flex-col p-4">
                        <h3 className="font-editorial text-base font-semibold text-[#1a241f]">
                          {item.titolo}
                        </h3>
                        <p className="mt-1 text-xs font-semibold text-[#1b4332]">
                          👥 {item.team}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#6f7d75]">
                          📍 {item.territorio} · 🕒 {dateLabel}
                        </p>

                        <div className="mt-4 flex flex-wrap gap-1.5 pt-2">
                          <Link
                            href={`/tour/${item.codice_breve}`}
                            target="_blank"
                            className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#1b4332] px-3 py-2 text-xs font-semibold text-white hover:bg-[#2d6a4f]"
                          >
                            Apri Tour
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Link>
                          <button
                            type="button"
                            onClick={async () => {
                              const url = `${window.location.origin}/tour/${item.codice_breve}`;
                              await navigator.clipboard.writeText(url);
                              notify(`📋 Link #${item.codice_breve} copiato!`);
                            }}
                            title="Copia link condivisibile"
                            className="rounded-lg border border-[#d8d0c0] bg-white px-2.5 py-2 text-xs font-semibold text-[#1a241f] hover:bg-[#f2ede2]"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void loadTourFromGallery(item.codice_breve)}
                            title="Carica nel Builder per modifica/remix"
                            className="rounded-lg border border-[#d8d0c0] bg-white px-2.5 py-2 text-xs font-semibold text-[#1a241f] hover:bg-[#f2ede2]"
                          >
                            📥
                          </button>
                          {docenteMode && (
                            <button
                              type="button"
                              onClick={() => void deleteTourFromGallery(item.codice_breve)}
                              title="Elimina consegna (solo docente)"
                              className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ================================================================ */}
      {/* FULLSCREEN CINEMA / REGIA VIDEO MODAL                            */}
      {/* ================================================================ */}
      {cinemaOpen && previewScene && (
        <div className="fixed inset-0 z-50 flex flex-col bg-[#0e1914] text-[#faf8f4]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 bg-[#122b20] px-4 py-2.5">
            <div className="flex items-center gap-3">
              <strong className="font-editorial text-sm text-amber-200">
                🎬 {state.title}
              </strong>
              <span className="text-xs text-white/75">
                Tappa {safePreviewIdx + 1} / {state.scenes.length}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  stopAutoPlay();
                  stopVoice();
                  setPreviewIdx(
                    (safePreviewIdx - 1 + state.scenes.length) %
                      state.scenes.length
                  );
                  setOpenPopupHs(null);
                }}
                className="rounded-lg border border-white/25 bg-white/10 px-2.5 py-1.5 text-xs font-semibold hover:bg-white/20"
              >
                ← Prec
              </button>
              <button
                type="button"
                onClick={toggleAutoPlay}
                className="rounded-lg bg-[#b85d3b] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#9a4626]"
              >
                {isAutoPlaying ? "⏹️ Ferma Auto-Tour" : "▶️ Auto-Tour + Voce AI"}
              </button>
              <button
                type="button"
                onClick={() => {
                  stopAutoPlay();
                  stopVoice();
                  setPreviewIdx((safePreviewIdx + 1) % state.scenes.length);
                  setOpenPopupHs(null);
                }}
                className="rounded-lg border border-white/25 bg-white/10 px-2.5 py-1.5 text-xs font-semibold hover:bg-white/20"
              >
                Succ →
              </button>
              <button
                type="button"
                onClick={() => setShowPrompter((v) => !v)}
                className="rounded-lg border border-white/25 bg-white/10 px-2.5 py-1.5 text-xs font-semibold hover:bg-white/20"
              >
                📺 Teleprompter: {showPrompter ? "ON" : "OFF"}
              </button>
              <a
                href={activePlatform.url}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg bg-[#1b4332] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2d6a4f]"
              >
                {activePlatform.icon} {activePlatform.name} ↗
              </a>
              <button
                type="button"
                onClick={closeCinema}
                className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
              >
                ✕ Chiudi
              </button>
            </div>
          </div>

          <div className="flex flex-1 items-center justify-center overflow-hidden p-4">
            <div className="relative aspect-video max-h-[calc(100vh-190px)] w-full max-w-6xl overflow-hidden rounded-2xl border border-white/20 bg-black shadow-2xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewScene.image}
                alt={previewScene.title}
                onError={(e) => {
                  const img = e.currentTarget;
                  img.onerror = null;
                  img.src = getFallbackForUrl(previewScene.image);
                }}
                className="h-full w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/80" />

              {previewScene.hotspots.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => setOpenPopupHs(h)}
                  style={{ left: `${h.x}%`, top: `${h.y}%` }}
                  className="absolute z-10 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-amber-400 bg-[#faf8f4] text-lg shadow-xl transition-transform hover:scale-115"
                >
                  <span>{h.icon}</span>
                  <span className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 rounded-full bg-black/85 px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap text-white">
                    {h.title}
                  </span>
                </button>
              ))}

              {openPopupHs && (
                <div className="absolute top-4 right-4 z-20 w-[min(360px,calc(100%-2rem))] rounded-2xl border-2 border-[#b85d3b] bg-[#faf8f4]/98 p-4 text-[#1a241f] shadow-2xl">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-editorial text-base font-bold">
                      {openPopupHs.icon} {openPopupHs.title}
                    </h4>
                    <button
                      type="button"
                      onClick={() => setOpenPopupHs(null)}
                      className="rounded p-1 text-[#6f7d75]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#4a5951]">
                    {openPopupHs.text}
                  </p>
                  {openPopupHs.fact && (
                    <div className="mt-2 rounded-lg bg-[#e6f0ea] px-2.5 py-1.5 text-[11px] text-[#1b4332]">
                      🌿 {openPopupHs.fact}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      void speakText(`${openPopupHs.title}. ${openPopupHs.text}`)
                    }
                    className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#1b4332] px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    Ascolta
                  </button>
                </div>
              )}

              <div className="pointer-events-none absolute inset-x-5 bottom-4">
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                    THEMES[previewScene.theme].badgeClass
                  }`}
                >
                  {THEMES[previewScene.theme].icon} {THEMES[previewScene.theme].label}
                </span>
                <h3 className="font-editorial mt-1.5 text-2xl font-semibold text-white drop-shadow">
                  {previewScene.title}
                </h3>
                <p className="mt-1 max-w-3xl text-sm text-[#e6efe9] drop-shadow">
                  {previewScene.story}
                </p>
              </div>
            </div>
          </div>

          {showPrompter && (
            <div className="border-t-2 border-[#b85d3b] bg-black/90 px-6 py-3 text-center">
              <div className="text-[10px] font-bold tracking-widest text-white/60 uppercase">
                📺 Teleprompter Regia Video
              </div>
              <p className="mx-auto mt-1 max-w-4xl text-sm font-medium text-amber-200 sm:text-base">
                {prompterText}
              </p>
            </div>
          )}
        </div>
      )}

      {/* ================================================================ */}
      {/* META QUEST WEBXR 360 MODAL                                       */}
      {/* ================================================================ */}
      {vrOpen && previewScene && (
        <div className="fixed inset-0 z-50 flex flex-col bg-black text-white">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#b85d3b] bg-[#122b20] px-4 py-2.5">
            <div className="flex items-center gap-2 text-sm font-bold">
              <span>🥽 VR 360° · Meta Quest / WebXR</span>
              <span className="text-xs font-normal text-amber-200">
                {THEMES[previewScene.theme].icon} {previewScene.title}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  setPreviewIdx(
                    (safePreviewIdx - 1 + state.scenes.length) %
                      state.scenes.length
                  )
                }
                className="rounded-lg border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-semibold"
              >
                ← Prec
              </button>
              <button
                type="button"
                onClick={() =>
                  setPreviewIdx((safePreviewIdx + 1) % state.scenes.length)
                }
                className="rounded-lg border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-semibold"
              >
                Succ →
              </button>
              <button
                type="button"
                onClick={() => speakScene(previewScene)}
                className="rounded-lg bg-[#1b4332] px-3 py-1.5 text-xs font-semibold"
              >
                🔊 Voce AI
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
                🥽 Caricamento ambiente WebXR 360° per Meta Quest...
              </div>
            )}
          </div>
        </div>
      )}

      {/* TOAST */}
      {toast && (
        <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full border border-[#b85d3b] bg-[#122b20] px-5 py-2.5 text-xs font-bold text-[#faf8f4] shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}
