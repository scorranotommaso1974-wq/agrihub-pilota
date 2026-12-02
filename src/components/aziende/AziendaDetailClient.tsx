"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import {
  hasBollinoCultivarSalentina,
  type AziendaConnessa,
} from "@/lib/aziende";
import {
  ArrowLeft,
  ExternalLink,
  MapPin,
  QrCode,
  Printer,
  Sprout,
  Box,
  Layers,
  Globe,
  Phone,
  Mail,
  Clock,
  Award,
  Navigation,
} from "lucide-react";

export function AziendaDetailClient({
  azienda,
}: {
  azienda: AziendaConnessa;
}) {
  const [qrUrl, setQrUrl] = useState("");
  const [embedOpen, setEmbedOpen] = useState(true);
  const hasBollino = hasBollinoCultivarSalentina(azienda);
  const hasContatti = Boolean(
    azienda.indirizzo || azienda.telefono || azienda.email_aziendale || azienda.orari
  );

  useEffect(() => {
    let active = true;
    const fullUrl =
      typeof window !== "undefined"
        ? window.location.href
        : `https://agrihub-pilota.vercel.app/aziende/${azienda.slug}`;

    QRCode.toDataURL(fullUrl, {
      width: 220,
      margin: 2,
      color: { dark: "#1a241f", light: "#ffffff" },
    })
      .then((u) => {
        if (active) setQrUrl(u);
      })
      .catch(() => {
        if (active) setQrUrl("");
      });

    return () => {
      active = false;
    };
  }, [azienda.slug]);

  return (
    <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
      <div className="no-print mb-5">
        <Link
          href="/aziende"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4a5951] hover:text-[#1b4332]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Torna all&apos;Hub Aziende Connesse</span>
        </Link>
      </div>

      {/* Hero Brandizzata dell'Azienda */}
      <section
        className="rounded-3xl p-7 text-white sm:p-10"
        style={{ backgroundColor: azienda.colore_brand || "#1b4332" }}
      >
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold tracking-wider uppercase opacity-95">
              <span className="rounded-full bg-white/20 px-3 py-1">
                {azienda.categoria}
              </span>
              {hasBollino && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#e2b96f] px-3 py-1 text-[#1a241f]">
                  <Award className="h-3.5 w-3.5" />
                  100% Cultivar Salentina
                </span>
              )}
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" />
                {azienda.comune}
              </span>
            </div>
            <h1 className="font-editorial mt-3 text-3xl font-semibold sm:text-4xl">
              {azienda.nome}
            </h1>
            {azienda.slogan && (
              <p className="mt-2 text-base font-medium opacity-95">
                {azienda.slogan}
              </p>
            )}
            <p className="mt-3 text-sm leading-relaxed opacity-85">
              {azienda.descrizione}
            </p>
          </div>

          <div className="no-print flex flex-wrap gap-2.5">
            <Link
              href={`/canvas?azienda=${azienda.slug}`}
              className="inline-flex items-center gap-2 rounded-xl border border-white/40 bg-white/15 px-4 py-3 text-xs font-bold text-white hover:bg-white/25"
            >
              <Layers className="h-4 w-4" />
              <span>Business Model Canvas</span>
            </Link>
            {azienda.url_webapp && (
              <a
                href={azienda.url_webapp}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-xs font-bold text-[#1a241f] hover:bg-[#faf8f4]"
              >
                <Globe className="h-4 w-4" />
                <span>Apri Applicativo Web</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
            {azienda.url_ar_3d && (
              <a
                href={azienda.url_ar_3d}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-white/40 bg-white/10 px-4 py-3 text-xs font-bold text-white hover:bg-white/20"
              >
                <Box className="h-4 w-4" />
                <span>Stand 3D / AR</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </div>
      </section>

      {/* Corpo: Recapiti + Applicativo Integrato + Prodotti + QR Personale */}
      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        <div className="space-y-8 lg:col-span-8">
          {/* Scheda Sede, Recapiti Aziendali & Orari */}
          {hasContatti && (
            <section className="rounded-2xl border border-[#e3ddd0] bg-white p-6">
              <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-[#1b4332] uppercase">
                <MapPin className="h-4 w-4" />
                <span>Sede, Recapiti Aziendali & Orari</span>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {azienda.indirizzo && (
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                      `${azienda.indirizzo} ${azienda.comune}`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-start gap-2.5 rounded-xl border border-[#efeae0] bg-[#faf8f4] p-3.5 text-xs hover:border-[#1b4332]"
                  >
                    <Navigation className="mt-0.5 h-4 w-4 shrink-0 text-[#1b4332]" />
                    <div>
                      <p className="font-bold text-[#1a241f]">Indirizzo sede</p>
                      <p className="mt-0.5 text-[#4a5951]">{azienda.indirizzo}</p>
                    </div>
                  </a>
                )}
                {azienda.telefono && (
                  <a
                    href={`tel:${azienda.telefono.replace(/\s+/g, "")}`}
                    className="flex items-start gap-2.5 rounded-xl border border-[#efeae0] bg-[#faf8f4] p-3.5 text-xs hover:border-[#1b4332]"
                  >
                    <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#1b4332]" />
                    <div>
                      <p className="font-bold text-[#1a241f]">Telefono / Ordini</p>
                      <p className="mt-0.5 font-mono text-[#4a5951]">
                        {azienda.telefono}
                      </p>
                    </div>
                  </a>
                )}
                {azienda.email_aziendale && (
                  <a
                    href={`mailto:${azienda.email_aziendale}`}
                    className="flex items-start gap-2.5 rounded-xl border border-[#efeae0] bg-[#faf8f4] p-3.5 text-xs hover:border-[#1b4332]"
                  >
                    <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#1b4332]" />
                    <div>
                      <p className="font-bold text-[#1a241f]">Email aziendale</p>
                      <p className="mt-0.5 break-all text-[#4a5951]">
                        {azienda.email_aziendale}
                      </p>
                    </div>
                  </a>
                )}
                {azienda.orari && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-[#efeae0] bg-[#faf8f4] p-3.5 text-xs">
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#1b4332]" />
                    <div>
                      <p className="font-bold text-[#1a241f]">Orari di apertura</p>
                      <p className="mt-0.5 text-[#4a5951]">{azienda.orari}</p>
                    </div>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* Cultivar chiave */}
          {azienda.cultivar_chiave.length > 0 && (
            <section className="rounded-2xl border border-[#e3ddd0] bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-[#1b4332] uppercase">
                  <Sprout className="h-4 w-4" />
                  <span>Cultivar & Identità Made in Salento</span>
                </div>
                {hasBollino && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#fef7e6] px-2.5 py-1 text-[11px] font-bold text-[#8a5b14]">
                    <Award className="h-3.5 w-3.5" />
                    Bollino Digitale «100% Cultivar Salentina»
                  </span>
                )}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {azienda.cultivar_chiave.map((c) => (
                  <span
                    key={c}
                    className="rounded-lg border border-[#d6e4dc] bg-[#eef6f1] px-3 py-1.5 text-xs font-semibold text-[#1b4332]"
                  >
                    {c}
                  </span>
                ))}
              </div>
            </section>
          )}

          {/* Applicativo Web Integrato (Google Apps Script / Sito Esterno) */}
          <section className="no-print rounded-2xl border border-[#e3ddd0] bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-[#1b4332] uppercase">
                  <Layers className="h-4 w-4" />
                  <span>Applicativo Gestionale & Vetrina Dinamica</span>
                </div>
                <h2 className="font-editorial mt-1 text-xl font-semibold text-[#1a241f]">
                  Portale Operativo dell&apos;Impresa
                </h2>
              </div>

              {azienda.url_webapp && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEmbedOpen((v) => !v)}
                    className="rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-1.5 text-xs font-semibold text-[#1a241f]"
                  >
                    {embedOpen ? "Nascondi anteprima" : "Mostra integrato"}
                  </button>
                  <a
                    href={azienda.url_webapp}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg bg-[#1b4332] px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    <span>Schermo intero</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              )}
            </div>

            {azienda.url_webapp ? (
              embedOpen && (
                <div className="mt-4 overflow-hidden rounded-xl border border-[#e3ddd0] bg-[#faf8f4]">
                  <iframe
                    src={azienda.url_webapp}
                    title={`Applicativo Web di ${azienda.nome}`}
                    sandbox="allow-scripts allow-forms allow-same-origin allow-popups"
                    className="h-[620px] w-full border-0"
                    loading="lazy"
                  />
                </div>
              )
            ) : (
              <div className="mt-4 rounded-xl border border-dashed border-[#d8d0c0] bg-[#faf8f4] p-5 text-xs leading-relaxed text-[#4a5951]">
                Nessun applicativo Google Apps Script o sito esterno ancora
                collegato a <code>/aziende/{azienda.slug}</code>. Per agganciarlo,
                torna su{" "}
                <Link
                  href="/aziende"
                  className="font-bold text-[#1b4332] underline"
                >
                  Hub Aziende
                </Link>{" "}
                e aggiorna questo slug inserendo il tuo URL{" "}
                <code>https://script.google.com/macros/s/.../exec</code>.
              </div>
            )}
          </section>

          {/* Catalogo Prodotti in Vetrina */}
          {azienda.prodotti_vetrina.length > 0 && (
            <section className="rounded-2xl border border-[#e3ddd0] bg-white p-6">
              <h2 className="font-editorial text-xl font-semibold text-[#1a241f]">
                Prodotti & Servizi in Vetrina
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {azienda.prodotti_vetrina.map((p, i) => (
                  <div
                    key={`${p.nome}-${i}`}
                    className="rounded-xl border border-[#efeae0] bg-[#faf8f4] p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-bold text-[#1a241f]">
                        {p.nome}
                      </h3>
                      {p.prezzo && (
                        <span className="shrink-0 rounded-md bg-[#e6f0ea] px-2 py-0.5 text-xs font-bold text-[#1b4332]">
                          {p.prezzo}
                        </span>
                      )}
                    </div>
                    {p.nota && (
                      <p className="mt-1.5 text-xs text-[#6f7d75]">{p.nota}</p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Colonna Destra: QR Code Personale dell'Azienda */}
        <aside className="lg:col-span-4">
          <div className="rounded-2xl border border-[#e3ddd0] bg-white p-6 text-center">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-[#1b4332] uppercase">
              <QrCode className="h-4 w-4" />
              <span>QR Code Ufficiale Azienda</span>
            </div>
            <h3 className="font-editorial mt-2 text-lg font-semibold text-[#1a241f]">
              {azienda.nome}
            </h3>
            <p className="mt-1 text-xs text-[#6f7d75]">
              Pronto da stampare su locandine Canva/Pomelli, cassette e menu!
            </p>

            <div className="mt-5 inline-flex rounded-2xl border border-[#e3ddd0] bg-[#faf8f4] p-3">
              {qrUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={qrUrl}
                  alt={`QR Code ${azienda.nome}`}
                  className="h-44 w-44"
                />
              ) : (
                <div className="flex h-44 w-44 items-center justify-center text-xs text-[#6f7d75]">
                  Generazione QR...
                </div>
              )}
            </div>

            <p className="mt-3 rounded-lg bg-[#faf8f4] px-3 py-1.5 font-mono text-[11px] text-[#4a5951]">
              /aziende/{azienda.slug}
            </p>

            <button
              type="button"
              onClick={() => window.print()}
              className="no-print mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1b4332] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#2d6a4f]"
            >
              <Printer className="h-4 w-4" />
              <span>Stampa Scheda & QR Code</span>
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
