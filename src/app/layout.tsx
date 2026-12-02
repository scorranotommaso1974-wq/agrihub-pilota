import type { Metadata } from "next";
import { Fraunces, Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { AssistenteGuida } from "@/components/AssistenteGuida";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Agri-Hub Taviano — Nucleo Pilota Filiera Agricola Salentina",
    template: "%s | Agri-Hub Taviano",
  },
  description:
    "Piattaforma digitale pilota per i mercati all'ingrosso ortofrutticolo e floricolo di Taviano: osservatorio prezzi, tracciabilità QR, satelliti Copernicus NDVI, meteo agronomico e gestione operatori.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="it"
      className={`${fraunces.variable} ${jakarta.variable} ${jetbrains.variable}`}
    >
      <body className="flex min-h-screen flex-col antialiased">
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
        <AssistenteGuida />
      </body>
    </html>
  );
}
