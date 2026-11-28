import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  Leaf,
  MapPin,
  ShieldCheck,
  Sparkles,
  Sprout,
} from "lucide-react";
import { getLottoDetail } from "@/lib/data";
import { QrPrintCard } from "@/components/lotto/QrPrintCard";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  return {
    title: `Passaporto Lotto #${id}`,
    description: `Tracciabilità digitale e diario di campo per il lotto agricolo #${id} su Agri-Hub Taviano.`,
  };
}

export default async function LottoDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const codice = parseInt(id, 10);
  if (!Number.isFinite(codice)) {
    notFound();
  }

  const { lotto, diario } = await getLottoDetail(codice);

  if (!lotto) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-16 text-center sm:px-8">
        <p className="font-code text-xs font-semibold text-[#b85d3b] uppercase">
          Lotto #{codice}
        </p>
        <h1 className="font-editorial mt-2 text-3xl font-semibold text-[#1a241f]">
          Lotto non trovato
        </h1>
        <p className="mt-3 text-sm text-[#4a5951]">
          Non risulta alcun lotto attivo con codice <strong>#{codice}</strong> nel database
          Agri-Hub Taviano.
        </p>
        <Link
          href="/tracciabilita"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#1b4332] px-5 py-2.5 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Torna alla ricerca lotti
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
      <Link
        href="/tracciabilita"
        className="no-print inline-flex items-center gap-1.5 text-xs font-semibold text-[#4a5951] hover:text-[#1b4332]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Tutti i lotti tracciati
      </Link>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Colonna Principale: Passaporto & Diario */}
        <div className="space-y-8 lg:col-span-8">
          <div className="overflow-hidden rounded-2xl border border-[#e3ddd0] bg-white">
            {lotto.immagine && (
              <div className="h-64 w-full bg-[#f2ede2]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={lotto.immagine}
                  alt={lotto.nome_prodotto}
                  className="h-full w-full object-cover"
                />
              </div>
            )}

            <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-code rounded bg-[#e6f0ea] px-2.5 py-1 text-xs font-semibold text-[#1b4332]">
                  LOTTO #{lotto.codice_articolo}
                </span>
                {lotto.numero_lotto && (
                  <span className="font-code rounded bg-[#f2ede2] px-2.5 py-1 text-xs font-medium text-[#4a5951]">
                    RIF. {lotto.numero_lotto}
                  </span>
                )}
                {lotto.biologico && (
                  <span className="inline-flex items-center gap-1 rounded bg-[#1b4332] px-2.5 py-1 text-xs font-semibold text-white">
                    <Leaf className="h-3 w-3" /> Biologico
                  </span>
                )}
                {lotto.nichel_free && (
                  <span className="inline-flex items-center gap-1 rounded bg-[#b85d3b] px-2.5 py-1 text-xs font-semibold text-white">
                    <Sparkles className="h-3 w-3" /> Nichel-Free
                  </span>
                )}
              </div>

              <h1 className="font-editorial mt-4 text-3xl font-semibold text-[#1a241f] sm:text-4xl">
                {lotto.nome_prodotto}
              </h1>
              <p className="mt-2 text-sm font-medium text-[#4a5951]">
                Azienda produttrice: <strong className="text-[#1a241f]">{lotto.produttore}</strong> ·{" "}
                {lotto.categoria}
              </p>

              {lotto.descrizione && (
                <p className="mt-4 text-sm leading-relaxed text-[#4a5951]">
                  {lotto.descrizione}
                </p>
              )}

              {/* Griglia Metadati Tecnici */}
              <div className="mt-6 grid grid-cols-2 gap-4 border-t border-[#eee8dc] pt-6 sm:grid-cols-4">
                <div>
                  <p className="text-[11px] font-semibold text-[#6f7d75] uppercase">Origine</p>
                  <p className="mt-1 flex items-center gap-1 text-sm font-semibold text-[#1a241f]">
                    <MapPin className="h-3.5 w-3.5 text-[#1b4332]" />
                    {lotto.regione_origine || lotto.paese_origine}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-[#6f7d75] uppercase">
                    Prezzo Rif.
                  </p>
                  <p className="font-code mt-1 text-sm font-bold text-[#1b4332]">
                    € {lotto.prezzo.toFixed(2)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-[#6f7d75] uppercase">
                    Disponibilità
                  </p>
                  <p className="font-code mt-1 text-sm font-semibold text-[#1a241f]">
                    {lotto.disponibilita} unità
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-[#6f7d75] uppercase">
                    pH Terreno
                  </p>
                  <p className="font-code mt-1 text-sm font-semibold text-[#1a241f]">
                    {lotto.ph !== null && lotto.ph !== undefined ? lotto.ph : "N/D"}
                  </p>
                </div>
              </div>

              {lotto.certificazioni && lotto.certificazioni.length > 0 && (
                <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[#eee8dc] pt-4">
                  <ShieldCheck className="h-4 w-4 text-[#1b4332]" />
                  <span className="text-xs font-semibold text-[#4a5951]">Certificazioni:</span>
                  {lotto.certificazioni.map((c) => (
                    <span
                      key={c}
                      className="rounded-md border border-[#d6cfc0] bg-[#faf8f4] px-2.5 py-0.5 text-xs font-medium text-[#1a241f]"
                    >
                      {c}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* TIMELINE DIARIO DI CAMPO */}
          <div className="rounded-2xl border border-[#e3ddd0] bg-white p-6 sm:p-8">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold tracking-widest text-[#1b4332] uppercase">
                  Registro Agronomico
                </p>
                <h2 className="font-editorial mt-1 text-2xl font-semibold text-[#1a241f]">
                  Diario di Campo Associato
                </h2>
              </div>
              <Sprout className="h-6 w-6 text-[#1b4332]" />
            </div>

            {diario.length === 0 ? (
              <p className="mt-5 rounded-xl border border-[#eee8dc] bg-[#faf8f4] p-5 text-sm text-[#6f7d75]">
                Nessuna operazione colturale ancora registrata per questo lotto. I produttori
                possono aggiornare il Diario di Campo in tempo reale dall&apos;Area Operatori.
              </p>
            ) : (
              <ol className="mt-6 space-y-4 border-l-2 border-[#d3e2d9] pl-5">
                {diario.map((op, idx) => (
                  <li key={op.id ?? idx} className="relative">
                    <span className="absolute -left-[27px] top-1.5 h-3 w-3 rounded-full border-2 border-white bg-[#1b4332]" />
                    <div className="rounded-xl border border-[#eee8dc] bg-[#faf8f4] p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-bold text-[#1a241f]">
                          {op.tipo_operazione}
                          {op.coltura ? ` · ${op.coltura}` : ""}
                        </span>
                        <span className="font-code inline-flex items-center gap-1 text-xs text-[#6f7d75]">
                          <Calendar className="h-3.5 w-3.5" />
                          {op.data_operazione}
                        </span>
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#4a5951]">
                        {op.appezzamento && <span>Appezzamento: {op.appezzamento}</span>}
                        {op.prodotto_usato && <span>Prodotto: {op.prodotto_usato}</span>}
                        {op.quantita !== null && op.quantita !== undefined && (
                          <span>
                            Quantità: {op.quantita} {op.unita_misura || ""}
                          </span>
                        )}
                      </div>
                      {op.note && (
                        <p className="mt-2 text-xs leading-relaxed text-[#6f7d75]">{op.note}</p>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>

        {/* Colonna Laterale: QR Code Stampabile */}
        <div className="lg:col-span-4">
          <div className="sticky top-24">
            <QrPrintCard
              codice={lotto.codice_articolo}
              nome={lotto.nome_prodotto}
              produttore={lotto.produttore}
              numeroLotto={lotto.numero_lotto}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
