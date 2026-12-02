import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Award, Building2, MapPin, Phone } from "lucide-react";
import { getMercatoData } from "@/lib/data";
import {
  fetchAziendeConnesse,
  hasBollinoCultivarSalentina,
} from "@/lib/aziende";
import { MercatoClient } from "@/components/mercato/MercatoClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Osservatorio Mercati & Vetrina Ortofrutta e Fiori",
  description:
    "Osservatorio statistico prezzi e volumi sui prodotti standardizzati, vetrina dei lotti e imprese agricole del territorio di Taviano.",
};

export default async function MercatoPage() {
  const [data, { aziende }] = await Promise.all([
    getMercatoData(),
    fetchAziendeConnesse(),
  ]);

  return (
    <>
      <MercatoClient {...data} />

      {/* Imprese Agricole & Conferitori del Territorio (richiesta studenti Beta Tester) */}
      <section className="mx-auto max-w-7xl px-5 pb-16 sm:px-8">
        <div className="rounded-3xl border border-[#e3ddd0] bg-white p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-1.5 text-xs font-bold tracking-widest text-[#1b4332] uppercase">
                <Building2 className="h-4 w-4" />
                <span>Filiera Locale · Produttori & Imprese di Taviano</span>
              </p>
              <h2 className="font-editorial mt-2 text-2xl font-semibold text-[#1a241f] sm:text-3xl">
                Imprese Agricole & Conferitori del Territorio
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#4a5951]">
                Conosci direttamente le aziende agricole, le masserie e le realtà
                a filiera corta che conferiscono al mercato di Taviano: consulta
                la descrizione, le cultivar storiche e i recapiti diretti.
              </p>
            </div>

            <Link
              href="/aziende"
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#1b4332] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#2d6a4f]"
            >
              <span>Vedi tutte le aziende ({aziende.length})</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {aziende.slice(0, 6).map((az) => (
              <article
                key={az.slug}
                className="flex flex-col justify-between rounded-2xl border border-[#efeae0] bg-[#faf8f4] p-5"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full bg-[#e6f0ea] px-2.5 py-0.5 text-[11px] font-bold text-[#1b4332]">
                      {az.categoria}
                    </span>
                    {hasBollinoCultivarSalentina(az) && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#fef7e6] px-2.5 py-0.5 text-[10px] font-bold text-[#8a5b14]">
                        <Award className="h-3 w-3" />
                        100% Cultivar Salentina
                      </span>
                    )}
                  </div>

                  <h3 className="font-editorial mt-3 text-lg font-semibold text-[#1a241f]">
                    {az.nome}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#4a5951]">
                    {az.descrizione}
                  </p>

                  <div className="mt-3 space-y-1 text-[11px] text-[#4a5951]">
                    <p className="flex items-start gap-1.5">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1b4332]" />
                      <span>{az.indirizzo || az.comune}</span>
                    </p>
                    {az.telefono && (
                      <p className="flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5 shrink-0 text-[#1b4332]" />
                        <span className="font-mono">{az.telefono}</span>
                      </p>
                    )}
                  </div>
                </div>

                <Link
                  href={`/aziende/${az.slug}`}
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#1b4332] hover:underline"
                >
                  <span>Apri scheda & catalogo impresa</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
