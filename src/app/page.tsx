import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  BarChart3,
  QrCode,
  Satellite,
  ShieldCheck,
  Sprout,
  Recycle,
  MapPin,
} from "lucide-react";
import { getKpiHome } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { kpi, connected } = await getKpiHome();

  const modules = [
    {
      href: "/mercato",
      eyebrow: "Pilastro 01 · Mercati all'ingrosso",
      title: "Osservatorio Mercati & Vetrina Ortofrutta e Fiori",
      description:
        "Monitoraggio statistico di prezzi, volumi e disponibilità sui prodotti standardizzati di Taviano, con vetrina filtrabile per biologico e nichel-free.",
      icon: BarChart3,
      cta: "Esplora i mercati",
    },
    {
      href: "/tracciabilita",
      eyebrow: "Pilastro 02 · Dal campo alla cassetta",
      title: "Tracciabilità Lotti (QR) & Diario di Campo",
      description:
        "Ogni lotto dispone di un passaporto digitale con QR code stampabile, origine geografica, certificazioni e cronologia reale delle operazioni colturali.",
      icon: QrCode,
      cta: "Verifica un lotto",
    },
    {
      href: "/ambiente",
      eyebrow: "Pilastro 03 · Clima & Economia Circolare",
      title: "Terra Libera, Copernicus NDVI, Meteo & Scarti",
      description:
        "Mappa dei terreni recuperabili post-Xylella, indice vegetativo satellitare Sentinel-2 L2A, bollettino meteo agronomico e raccolta coordinata degli scarti.",
      icon: Satellite,
      cta: "Apri plancia ambientale",
    },
    {
      href: "/operatori",
      eyebrow: "Pilastro 04 · Governance & Sicurezza",
      title: "Area Operatori con Supabase Auth",
      description:
        "Accesso autenticato per produttori e operatori dei mercati: pubblicazione lotti, aggiornamento magazzino, diario di campo e segnalazione scarti.",
      icon: ShieldCheck,
      cta: "Accedi all'area operatori",
    },
  ];

  return (
    <div>
      {/* HERO EDITORIALE */}
      <section className="relative overflow-hidden border-b border-[#e3ddd0] bg-[#163628] text-[#faf8f4]">
        <div className="absolute inset-0">
          <Image
            src="/images/salento-hero.jpg"
            alt="Campagne agricole di Taviano nel Salento con muretti a secco, serre, fiori e ulivi"
            fill
            priority
            className="object-cover object-center opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#122b20]/95 via-[#163628]/82 to-[#163628]/55" />
        </div>

        <div className="relative mx-auto max-w-7xl px-5 py-20 sm:px-8 md:py-28">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold tracking-[0.2em] text-[#d5e6dc] uppercase">
              Comune di Taviano · Mercato Ortofrutticolo &amp; Floricolo · Basso Salento
            </p>
            <h1 className="font-editorial mt-4 text-4xl leading-[1.08] font-semibold tracking-tight text-white sm:text-5xl md:text-6xl">
              Infrastruttura digitale per il rilancio della filiera agricola salentina.
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-relaxed text-[#e6efe9] sm:text-lg">
              Il nucleo pilota di <strong>Agri-Hub Taviano</strong> unisce osservatorio
              statistico dei mercati, tracciabilità tramite QR code, monitoraggio satellitare
              Copernicus e recupero dei terreni agricoli in un&apos;unica piattaforma aperta e
              verificabile.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-3.5">
              <Link
                href="/mercato"
                className="inline-flex items-center gap-2 rounded-lg bg-[#faf8f4] px-6 py-3.5 text-sm font-semibold text-[#163628] transition-colors hover:bg-[#efe9dc]"
              >
                Compra, Vendi &amp; Scambia (Mercati)
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/aziende"
                className="inline-flex items-center gap-2 rounded-lg border border-white/35 bg-[#b85d3b] px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#9a4626]"
              >
                Hub Aziende &amp; Vetrine Km0
              </Link>
              <Link
                href="/pass"
                className="inline-flex items-center gap-2 rounded-lg border border-white/30 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-xs transition-colors hover:bg-white/20"
              >
                Pass Mercati Comunali
              </Link>
              <Link
                href="/tour-builder"
                className="inline-flex items-center gap-2 rounded-lg border border-amber-300/60 bg-amber-600/90 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-xs transition-colors hover:bg-amber-700"
              >
                🌿 Crea il tuo Tour VR Salento
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FOCUS PRINCIPALE: SCAMBIO & VENDITA MERCE A KM0 (feedback studenti) */}
      <section className="border-b border-[#e3ddd0] bg-white">
        <div className="mx-auto max-w-7xl px-5 py-7 sm:px-8">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div>
              <p className="text-[11px] font-bold tracking-widest text-[#b85d3b] uppercase">
                Obiettivo Principale · Scambio &amp; Compravendita Filiera Corta
              </p>
              <h2 className="font-editorial mt-1 text-xl font-semibold text-[#1a241f] sm:text-2xl">
                Trova prodotti freschi, prezzi di mercato e aziende di Taviano in 1 clic
              </h2>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Link
                href="/mercato"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1b4332] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#2d6a4f]"
              >
                <span>Listini Ortofrutta &amp; Fiori</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/aziende"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#1b4332] bg-[#eef6f1] px-4 py-2.5 text-xs font-semibold text-[#1b4332] hover:bg-[#e1efe6]"
              >
                <span>Contatta le Aziende Agricole</span>
              </Link>
              <Link
                href="/operatori"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#d9d1c2] bg-[#faf8f4] px-4 py-2.5 text-xs font-semibold text-[#1a241f] hover:bg-[#f2ede2]"
              >
                <span>Pubblica un Lotto (Produttori)</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* STRISCIA KPI LIVE DA SUPABASE */}
      <section className="border-b border-[#e3ddd0] bg-[#f2ede2]">
        <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
          {!connected && (
            <div className="mb-4 rounded-lg border border-[#d8b49e] bg-[#f8ebe5] px-4 py-2.5 text-xs font-medium text-[#7c371d]">
              Modalità anteprima locale: imposta le variabili Supabase in <code>.env.local</code> o su Vercel per visualizzare i contatori live dal tuo database.
            </div>
          )}
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-6">
            <div>
              <p className="font-code text-2xl font-bold text-[#1b4332] sm:text-3xl">
                {kpi.lottiAttivi}
              </p>
              <p className="mt-1 text-xs font-medium text-[#4a5951]">Lotti tracciati</p>
            </div>
            <div>
              <p className="font-code text-2xl font-bold text-[#1b4332] sm:text-3xl">
                {kpi.prodottiStandard}
              </p>
              <p className="mt-1 text-xs font-medium text-[#4a5951]">Prodotti in nomenclatura</p>
            </div>
            <div>
              <p className="font-code text-2xl font-bold text-[#1b4332] sm:text-3xl">
                {kpi.terreniDisponibili}
              </p>
              <p className="mt-1 text-xs font-medium text-[#4a5951]">Terreni Terra Libera</p>
            </div>
            <div>
              <p className="font-code text-2xl font-bold text-[#b85d3b] sm:text-3xl">
                {kpi.superficieTotaleHa} ha
              </p>
              <p className="mt-1 text-xs font-medium text-[#4a5951]">Superficie mappata</p>
            </div>
            <div>
              <p className="font-code text-2xl font-bold text-[#1b4332] sm:text-3xl">
                {kpi.analisiNdvi}
              </p>
              <p className="mt-1 text-xs font-medium text-[#4a5951]">Analisi NDVI Copernicus</p>
            </div>
            <div>
              <p className="font-code text-2xl font-bold text-[#1b4332] sm:text-3xl">
                {kpi.scartiSegnalati}
              </p>
              <p className="mt-1 text-xs font-medium text-[#4a5951]">Scarti circolari</p>
            </div>
          </div>
        </div>
      </section>

      {/* I 4 MODULI DEL NUCLEO PILOTA */}
      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 md:py-20">
        <div className="max-w-2xl">
          <p className="text-xs font-bold tracking-[0.18em] text-[#b85d3b] uppercase">
            Architettura del Pilota
          </p>
          <h2 className="font-editorial mt-2 text-3xl font-semibold tracking-tight text-[#1a241f] sm:text-4xl">
            Quattro moduli concreti, un unico database territoriale.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#4a5951] sm:text-base">
            Ogni componente è progettato per generare indicatori misurabili a supporto dei
            produttori locali, dei mercati all&apos;ingrosso e del tavolo istituzionale.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
          {modules.map((mod) => {
            const Icon = mod.icon;
            return (
              <Link
                key={mod.href}
                href={mod.href}
                className="group flex flex-col justify-between rounded-2xl border border-[#e3ddd0] bg-white p-7 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#1b4332]/40 hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold tracking-wider text-[#6f7d75] uppercase">
                      {mod.eyebrow}
                    </span>
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e6f0ea] text-[#1b4332]">
                      <Icon className="h-5 w-5" />
                    </span>
                  </div>
                  <h3 className="font-editorial mt-4 text-xl font-semibold text-[#1a241f] group-hover:text-[#1b4332]">
                    {mod.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#4a5951]">
                    {mod.description}
                  </p>
                </div>

                <div className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#1b4332]">
                  {mod.cta}
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            );
          })}
        </div>

        {/* BANNER PASSAGGIO GENERAZIONALE: SAPERI & TUTOR AGRONOMICO */}
        <div className="mt-8 flex flex-col justify-between gap-6 rounded-2xl border border-[#d8cbb6] bg-[#f2ede2] p-7 md:flex-row md:items-center md:p-9">
          <div className="max-w-2xl">
            <p className="text-xs font-bold tracking-[0.18em] text-[#b85d3b] uppercase">
              Passaggio Generazionale · Memoria Viva
            </p>
            <h3 className="font-editorial mt-2 text-2xl font-semibold text-[#1a241f]">
              Archivio dei Saperi Agricoli &amp; Tutor Agronomico del Salento
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#4a5951]">
              Raccogli a voce le conoscenze pratiche dei produttori anziani di Taviano e
              consulta il Tutor AI ancorato alle testimonianze reali del territorio e al
              meteo locale.
            </p>
          </div>
          <Link
            href="/saperi"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#b85d3b] px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#9a4626]"
          >
            Apri Saperi &amp; Tutor
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* BANNER VIRTUAL TOUR BUILDER DEL TERRITORIO */}
        <div className="mt-5 flex flex-col justify-between gap-6 rounded-2xl border border-[#b7d6c4] bg-[#e6f0ea] p-7 md:flex-row md:items-center md:p-9">
          <div className="max-w-2xl">
            <p className="text-xs font-bold tracking-[0.18em] text-[#1b4332] uppercase">
              Promozione Territoriale · Laboratorio Interattivo &amp; Video Regia
            </p>
            <h3 className="font-editorial mt-2 text-2xl font-semibold text-[#1a241f]">
              Virtual Tour Builder: Cultivar Storiche, Sensi, Ricette Km 0 &amp; Tradizioni
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#4a5951]">
              Crea passo passo il tuo tour virtuale caricando foto, posizionando hotspot parlanti
              con Voce AI, usando il Teleprompter per il video promozionale ed esportando il tour
              anche per Meta Quest VR.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2.5">
            <Link
              href="/tour-builder"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#1b4332] px-5 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#2d6a4f]"
            >
              Opzione A: Tour Builder
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/sistema-solare"
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#1b4332] bg-white px-4 py-3 text-sm font-semibold text-[#1b4332] transition-colors hover:bg-[#f2ede2]"
            >
              🪐 Opz. B: Sistema Solare
            </Link>
            <Link
              href="/notti-masseria"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0d1913] px-4 py-3 text-sm font-semibold text-emerald-300 transition-colors hover:bg-[#162920]"
            >
              🔦 Opz. C: 5 Notti in Masseria
            </Link>
          </div>
        </div>
      </section>

      {/* CONTESTO ISTITUZIONALE & PRIORITÀ EUROPEE */}
      <section className="border-t border-[#e3ddd0] bg-white">
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="text-xs font-bold tracking-[0.18em] text-[#1b4332] uppercase">
                Visione Territoriale
              </p>
              <h2 className="font-editorial mt-2 text-2xl font-semibold text-[#1a241f] sm:text-3xl">
                Dal distretto ortofrutticolo e floricolo di Taviano agli obiettivi europei.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#4a5951]">
                Il pilota collega dati di campo e flussi di mercato per offrire a Comune,
                Camera di Commercio di Lecce e interlocutori europei strumenti operativi
                immediatamente verificabili.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-3 lg:col-span-7">
              <div className="rounded-xl border border-[#e3ddd0] bg-[#faf8f4] p-5">
                <MapPin className="h-5 w-5 text-[#1b4332]" />
                <h3 className="mt-3 text-sm font-bold text-[#1a241f]">
                  Due Mercati Strategici
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#4a5951]">
                  Nomenclatura condivisa e dati aggregati per valorizzare ortofrutta e
                  floricoltura del Basso Salento.
                </p>
              </div>
              <div className="rounded-xl border border-[#e3ddd0] bg-[#faf8f4] p-5">
                <Sprout className="h-5 w-5 text-[#1b4332]" />
                <h3 className="mt-3 text-sm font-bold text-[#1a241f]">
                  Rigenerazione Post-Xylella
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#4a5951]">
                  Mappatura partecipata dei terreni incolti (Terra Libera) e monitoraggio
                  satellitare Sentinel-2 del vigore vegetativo.
                </p>
              </div>
              <div className="rounded-xl border border-[#e3ddd0] bg-[#faf8f4] p-5">
                <Recycle className="h-5 w-5 text-[#b85d3b]" />
                <h3 className="mt-3 text-sm font-bold text-[#1a241f]">
                  Economia Circolare
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#4a5951]">
                  Raccolta tracciata degli scarti vegetali di mercato e di campo in ottica
                  Farm to Fork e riduzione sprechi.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
