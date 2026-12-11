import type { Metadata } from "next";
import Link from "next/link";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import {
  TourViewerClient,
  type PublishedTourRecord,
} from "@/components/tour/TourViewerClient";
import {
  SistemaSolareCultivarClient,
  type CultivarPlanet,
  type SolarLangId,
} from "@/components/tour/SistemaSolareCultivarClient";
import {
  NottiMasseriaClient,
  type MasseriaGuardian,
} from "@/components/tour/NottiMasseriaClient";

export const dynamic = "force-dynamic";

interface ExtendedTourRecord extends PublishedTourRecord {
  tour_json: {
    kind?: string;
    scenes?: PublishedTourRecord["tour_json"]["scenes"];
    planets?: CultivarPlanet[];
    guardians?: MasseriaGuardian[];
    teamName?: string;
    lang?: SolarLangId;
  };
}

async function loadTour(codice: string): Promise<ExtendedTourRecord | null> {
  const sb = getSupabaseAdmin();
  if (!sb) return null;
  const { data } = await sb
    .from("tour_virtuali")
    .select("*")
    .eq("codice_breve", codice)
    .eq("pubblicato", true)
    .maybeSingle();
  return (data as ExtendedTourRecord | null) ?? null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ codice: string }>;
}): Promise<Metadata> {
  const { codice } = await params;
  const tour = await loadTour(codice);
  if (!tour) {
    return { title: "Contenuto non trovato · Agri-Hub Salento" };
  }
  return {
    title: `${tour.titolo} · Agri-Hub Salento`,
    description: `${tour.slogan} — Realizzato da ${tour.team} (${tour.classe_corso}).`,
  };
}

export default async function PublicTourPage({
  params,
}: {
  params: Promise<{ codice: string }>;
}) {
  const { codice } = await params;
  const tour = await loadTour(codice);

  if (!tour) {
    return (
      <div className="mx-auto max-w-xl px-5 py-20 text-center">
        <h1 className="font-editorial text-2xl font-semibold text-[#1a241f]">
          Progetto #{codice} non trovato
        </h1>
        <p className="mt-2 text-sm text-[#4a5951]">
          Il contenuto potrebbe essere stato rimosso oppure il codice non è corretto.
        </p>
        <Link
          href="/tour-builder"
          className="mt-6 inline-flex items-center rounded-xl bg-[#1b4332] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#2d6a4f]"
        >
          Torna alla Galleria &amp; Virtual Tour Builder
        </Link>
      </div>
    );
  }

  if (
    tour.piattaforma === "notti-masseria" ||
    tour.tour_json?.kind === "notti-masseria"
  ) {
    return (
      <NottiMasseriaClient
        initialGuardians={tour.tour_json?.guardians}
        initialTeam={tour.team}
        initialCorso={tour.classe_corso}
        publishedCode={tour.codice_breve}
      />
    );
  }

  if (
    tour.piattaforma === "sistema-solare" ||
    tour.tour_json?.kind === "sistema-solare"
  ) {
    const validLang: SolarLangId =
      tour.lingua === "en-GB" || tour.lingua === "es-ES" ? tour.lingua : "it-IT";
    return (
      <SistemaSolareCultivarClient
        initialPlanets={tour.tour_json?.planets}
        initialTeam={tour.team}
        initialCorso={tour.classe_corso}
        initialLang={validLang}
        publishedCode={tour.codice_breve}
      />
    );
  }

  return <TourViewerClient tour={tour} />;
}
