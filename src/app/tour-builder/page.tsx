import type { Metadata } from "next";
import { TourBuilderClient } from "@/components/tour/TourBuilderClient";

export const metadata: Metadata = {
  title: "Virtual Tour Builder Salento · Cultivar, Sensi & Km 0",
  description:
    "Laboratorio interattivo per costruire passo passo un tour virtuale del Salento con foto, hotspot parlanti, Voce AI, Teleprompter Regia Video e modalità Meta Quest VR.",
};

export default function TourBuilderPage() {
  return <TourBuilderClient />;
}
