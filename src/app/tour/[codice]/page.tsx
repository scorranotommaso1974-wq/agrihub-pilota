import type { Metadata } from "next";
import Link from "next/link";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import {
  TourViewerClient,
  type PublishedTourRecord,
} from "@/components/tour/TourViewerClient";

export const dynamic = "force-dynamic";

async function loadTour(codice: string): Promise<PublishedTourRecord | null> {
  const sb = getSupabaseAdmin();
  if (!sb) return null;
  const { data } = await sb
    .from("tour_virtuali")
    .select("*")
    .eq("codice_breve", codice)
    .eq("pubblicato", true)
    .maybeSingle();
  return (data as PublishedTourRecord | null) ?? null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ codice: string }>;
}): Promise<Metadata> {
  const { codice } = await params;
  const tour = await loadTour(codice);
  if (!tour) {
    return { title: "Tour non trovato · Agri-Hub Salento" };
  }
  return {
    title: `${tour.titolo} · Tour Virtuale Agri-Hub`,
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
          Tour #{codice} non trovato
        </h1>
        <p className="mt-2 text-sm text-[#4a5951]">
          Il tour potrebbe essere stato rimosso oppure il codice non è corretto.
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

  return <TourViewerClient tour={tour} />;
}
