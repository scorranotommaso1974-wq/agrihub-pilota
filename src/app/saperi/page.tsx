import type { Metadata } from "next";
import { getSaperiSalentini } from "@/lib/data";
import { fetchMeteoTaviano } from "@/lib/meteo";
import { SaperiClient } from "@/components/saperi/SaperiClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Saperi Agricoli & Tutor Agronomico del Salento",
  description:
    "Archivio vivo della memoria agricola di Taviano e Tutor Agronomico AI per il passaggio generazionale nella filiera salentina.",
};

export default async function SaperiPage() {
  const [{ saperi, connected }, meteo] = await Promise.all([
    getSaperiSalentini(),
    fetchMeteoTaviano(),
  ]);

  return <SaperiClient connected={connected} saperi={saperi} meteo={meteo} />;
}
