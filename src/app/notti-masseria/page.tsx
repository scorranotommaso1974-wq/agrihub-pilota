import type { Metadata } from "next";
import { NottiMasseriaClient } from "@/components/tour/NottiMasseriaClient";

export const metadata: Metadata = {
  title: "5 Notti in Masseria · Sala Controllo Cultivar Salentine",
  description:
    "Gioco didattico originale stile sala telecamere ambientato in una Masseria del Salento: gestisci la batteria solare, scopri le cultivar storiche e crea il tuo Custode Meccanico.",
};

export default function NottiMasseriaPage() {
  return <NottiMasseriaClient />;
}
