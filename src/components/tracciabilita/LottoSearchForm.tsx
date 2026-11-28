"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";

export function LottoSearchForm() {
  const router = useRouter();
  const [code, setCode] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = code.replace(/[^0-9]/g, "");
    if (!cleaned) return;
    router.push(`/lotto/${cleaned}`);
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 flex max-w-lg gap-2">
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6f7d75]" />
        <input
          type="text"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Inserisci codice lotto numerico (es. 1001)…"
          className="w-full rounded-lg border border-[#d6cfc0] bg-white py-3 pr-3 pl-10 text-sm text-[#1a241f] outline-none focus:border-[#1b4332]"
        />
      </div>
      <button
        type="submit"
        className="rounded-lg bg-[#1b4332] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#2d6a4f]"
      >
        Verifica Lotto
      </button>
    </form>
  );
}
