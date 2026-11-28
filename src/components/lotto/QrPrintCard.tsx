"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Printer, Copy, Check } from "lucide-react";

interface QrPrintCardProps {
  codice: number;
  nome: string;
  produttore: string;
  numeroLotto?: string;
}

export function QrPrintCard({
  codice,
  nome,
  produttore,
  numeroLotto,
}: QrPrintCardProps) {
  const [qrUrl, setQrUrl] = useState<string>("");
  const [lottoUrl, setLottoUrl] = useState<string>("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    const base =
      process.env.NEXT_PUBLIC_SITE_URL ||
      (typeof window !== "undefined" ? window.location.origin : "");
    const target = `${base.replace(/\/$/, "")}/lotto/${codice}`;
    QRCode.toDataURL(target, {
      width: 220,
      margin: 1,
      color: { dark: "#163628", light: "#ffffff" },
    })
      .then((dataUrl) => {
        if (!active) return;
        setLottoUrl(target);
        setQrUrl(dataUrl);
      })
      .catch(() => {
        if (!active) return;
        setLottoUrl(target);
        setQrUrl("");
      });
    return () => {
      active = false;
    };
  }, [codice]);

  async function copyLink() {
    if (!lottoUrl) return;
    await navigator.clipboard.writeText(lottoUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="rounded-2xl border border-[#e3ddd0] bg-white p-6 text-center">
      <p className="text-[11px] font-bold tracking-widest text-[#1b4332] uppercase">
        Etichetta QR Cassetta
      </p>
      <p className="font-editorial mt-1 text-lg font-semibold text-[#1a241f]">{nome}</p>
      <p className="text-xs text-[#4a5951]">{produttore}</p>

      <div className="mx-auto mt-4 flex h-52 w-52 items-center justify-center rounded-xl border border-[#eee8dc] bg-white p-2">
        {qrUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={qrUrl} alt={`QR Code Lotto ${codice}`} className="h-48 w-48" />
        ) : (
          <span className="text-xs text-[#6f7d75]">Generazione QR…</span>
        )}
      </div>

      <p className="font-code mt-3 text-xs font-semibold text-[#1a241f]">
        COD. {codice} {numeroLotto ? `· ${numeroLotto}` : ""}
      </p>
      <p className="mt-1 break-all text-[11px] text-[#6f7d75]">{lottoUrl}</p>

      <div className="no-print mt-5 flex gap-2">
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#1b4332] px-3 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#2d6a4f]"
        >
          <Printer className="h-3.5 w-3.5" />
          Stampa Etichetta
        </button>
        <button
          type="button"
          onClick={copyLink}
          className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#e3ddd0] px-3 py-2.5 text-xs font-semibold text-[#4a5951] hover:bg-[#f2ede2]"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-[#1b4332]" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? "Copiato" : "Link"}
        </button>
      </div>
    </div>
  );
}
