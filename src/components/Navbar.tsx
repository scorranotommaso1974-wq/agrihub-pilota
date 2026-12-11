"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X, ExternalLink, Sprout, Lock } from "lucide-react";

const NAV_ITEMS = [
  { href: "/mercato", label: "Mercati" },
  { href: "/aziende", label: "Hub Aziende" },
  { href: "/canvas", label: "Canvas" },
  { href: "/pass", label: "Pass" },
  { href: "/mezzi", label: "Mezzi" },
  { href: "/lavoro", label: "Lavoro" },
  { href: "/tracciabilita", label: "Lotti QR" },
  { href: "/ambiente", label: "Ambiente" },
  { href: "/saperi", label: "Saperi" },
  { href: "/tour-builder", label: "Tour VR" },
];

export function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const gasLabUrl = process.env.NEXT_PUBLIC_GAS_LAB_URL;

  return (
    <header className="no-print sticky top-0 z-40 border-b border-[#e3ddd0] bg-[#faf8f4]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3.5 sm:px-8">
        <Link href="/" className="group flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1b4332] text-[#faf8f4] transition-transform duration-200 group-hover:scale-[1.03]">
            <Sprout className="h-5 w-5" />
          </span>
          <div className="leading-tight">
            <span className="font-editorial block text-lg font-semibold tracking-tight text-[#1a241f]">
              Agri-Hub Taviano
            </span>
            <span className="block text-[11px] font-medium tracking-wide text-[#6f7d75]">
              Filiera Agricola Salentina · Pilota
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav aria-label="Navigazione principale" className="hidden items-center gap-1 md:flex">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-[#e6f0ea] text-[#1b4332]"
                    : "text-[#4a5951] hover:bg-[#f2ede2] hover:text-[#1a241f]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}

          <div className="mx-2 h-5 w-px bg-[#e3ddd0]" />

          <Link
            href="/operatori"
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
              pathname.startsWith("/operatori") || pathname === "/login"
                ? "bg-[#163628] text-white"
                : "bg-[#1b4332] text-[#faf8f4] hover:bg-[#2d6a4f]"
            }`}
          >
            <Lock className="h-3.5 w-3.5" />
            Area Operatori
          </Link>
        </nav>

        {/* Mobile Toggle */}
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label="Apri menu"
          className="inline-flex items-center justify-center rounded-lg border border-[#e3ddd0] p-2 text-[#1a241f] md:hidden"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {open && (
        <div className="border-t border-[#e3ddd0] bg-[#faf8f4] px-5 py-4 md:hidden">
          <div className="flex flex-col gap-1.5">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#1a241f] hover:bg-[#f2ede2]"
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/operatori"
              onClick={() => setOpen(false)}
              className="mt-2 inline-flex items-center justify-center gap-2 rounded-lg bg-[#1b4332] px-4 py-2.5 text-sm font-semibold text-[#faf8f4]"
            >
              <Lock className="h-4 w-4" />
              Area Operatori
            </Link>
            {gasLabUrl && (
              <a
                href={gasLabUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#e3ddd0] px-3 py-2 text-xs font-medium text-[#6f7d75]"
              >
                Laboratorio Idee (Prototipo)
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
