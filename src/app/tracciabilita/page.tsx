import type { Metadata } from "next";
import Link from "next/link";
import { QrCode, ArrowRight, ShieldCheck } from "lucide-react";
import { getRecentLotti } from "@/lib/data";
import { LottoSearchForm } from "@/components/tracciabilita/LottoSearchForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Tracciabilità Lotti & Diario di Campo",
  description:
    "Verifica il passaporto digitale dei lotti ortofrutticoli e floricoli di Taviano tramite codice o QR code.",
};

export default async function TracciabilitaPage() {
  const lotti = await getRecentLotti(12);

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
      <div className="rounded-2xl border border-[#e3ddd0] bg-[#f2ede2] p-8 md:p-10">
        <p className="text-xs font-bold tracking-[0.18em] text-[#1b4332] uppercase">
          Passaporto Digitale di Filiera
        </p>
        <h1 className="font-editorial mt-2 text-3xl font-semibold text-[#1a241f] sm:text-4xl">
          Tracciabilità Lotti &amp; Diario di Campo
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#4a5951]">
          Inserisci il codice numerico stampato sulla cassetta o seleziona un lotto attivo
          per consultare origine, certificazioni, operazioni agricole registrate dal
          produttore e generare l&apos;etichetta QR stampabile.
        </p>
        <LottoSearchForm />
      </div>

      <div className="mt-10">
        <div className="flex items-center justify-between">
          <h2 className="font-editorial text-2xl font-semibold text-[#1a241f]">
            Ultimi Lotti Tracciati
          </h2>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6f7d75]">
            <ShieldCheck className="h-4 w-4 text-[#1b4332]" />
            Dati live da Supabase
          </span>
        </div>

        {lotti.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-[#e3ddd0] bg-white p-10 text-center text-sm text-[#6f7d75]">
            Nessun lotto trovato. Aggiungi un lotto dall&apos;Area Operatori o collega
            Supabase.
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {lotti.map((l) => (
              <Link
                key={l.codice_articolo}
                href={`/lotto/${l.codice_articolo}`}
                className="group flex flex-col justify-between rounded-xl border border-[#e3ddd0] bg-white p-5 transition-all hover:border-[#1b4332]/50 hover:shadow-sm"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-code rounded bg-[#e6f0ea] px-2 py-0.5 text-xs font-semibold text-[#1b4332]">
                      LOTTO #{l.codice_articolo}
                    </span>
                    <QrCode className="h-4 w-4 text-[#6f7d75] group-hover:text-[#1b4332]" />
                  </div>
                  <h3 className="font-editorial mt-3 text-lg font-semibold text-[#1a241f]">
                    {l.nome_prodotto}
                  </h3>
                  <p className="mt-1 text-xs text-[#4a5951]">
                    {l.produttore} · {l.categoria}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#eee8dc] pt-3 text-xs font-semibold text-[#1b4332]">
                  <span>Apri Passaporto &amp; Diario</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
