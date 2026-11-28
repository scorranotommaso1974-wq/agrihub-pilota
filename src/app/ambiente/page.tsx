import type { Metadata } from "next";
import { getAmbienteData } from "@/lib/data";
import { fetchMeteoTaviano } from "@/lib/meteo";
import { AmbienteClient } from "@/components/ambiente/AmbienteClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Ambiente, Copernicus NDVI, Terra Libera & Meteo",
  description:
    "Mappa dei terreni recuperabili post-Xylella, indice vegetativo satellitare Copernicus Sentinel-2, meteo agronomico e registro economia circolare scarti.",
};

export default async function AmbientePage() {
  const [ambiente, meteo] = await Promise.all([
    getAmbienteData(),
    fetchMeteoTaviano(),
  ]);

  return <AmbienteClient {...ambiente} meteo={meteo} />;
}
