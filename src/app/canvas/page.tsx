import type { Metadata } from "next";
import { fetchAziendeConnesse } from "@/lib/aziende";
import { fetchCanvasList } from "@/lib/canvas";
import { BusinessModelCanvasClient } from "@/components/canvas/BusinessModelCanvasClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Business Model Canvas Interattivo & Mentor AI",
  description:
    "Compila i 9 blocchi del Business Model Canvas della tua azienda agricola o startup salentina, salva su Supabase e ottieni l'analisi del Mentor AI.",
};

export default async function CanvasPage({
  searchParams,
}: {
  searchParams: Promise<{ azienda?: string }>;
}) {
  const [{ azienda }, { aziende }, { canvases, fonte }] = await Promise.all([
    searchParams,
    fetchAziendeConnesse(),
    fetchCanvasList(),
  ]);

  return (
    <BusinessModelCanvasClient
      initialCanvases={canvases}
      aziende={aziende}
      initialSlug={azienda}
      fonte={fonte}
    />
  );
}
