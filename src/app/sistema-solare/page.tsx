import type { Metadata } from "next";
import { SistemaSolareCultivarClient } from "@/components/tour/SistemaSolareCultivarClient";

export const metadata: Metadata = {
  title: "Sistema Solare delle Cultivar Salentine · Gioco Didattico Agri-Hub",
  description:
    "Esplora le cultivar storiche del Salento come un sistema solare interattivo, gioca al quiz sulla biodiversità e crea il tuo pianeta-cultivar personalizzato.",
};

export default function SistemaSolarePage() {
  return <SistemaSolareCultivarClient />;
}
