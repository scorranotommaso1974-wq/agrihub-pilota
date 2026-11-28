import type { Metadata } from "next";
import { getMercatoData } from "@/lib/data";
import { MercatoClient } from "@/components/mercato/MercatoClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Osservatorio Mercati & Vetrina Ortofrutta e Fiori",
  description:
    "Osservatorio statistico prezzi e volumi sui prodotti standardizzati e vetrina dei lotti dei mercati ortofrutticolo e floricolo di Taviano.",
};

export default async function MercatoPage() {
  const data = await getMercatoData();
  return <MercatoClient {...data} />;
}
