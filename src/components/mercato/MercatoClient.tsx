"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import {
  Download,
  Search,
  QrCode,
  Leaf,
  Sparkles,
  BarChart3,
  Store,
  Flower2,
} from "lucide-react";
import type {
  ProdottoMercato,
  RiepilogoProdotto,
  VenditaMensile,
} from "@/types/agrihub";

interface MercatoClientProps {
  connected: boolean;
  ortofrutta: ProdottoMercato[];
  fiori: ProdottoMercato[];
  riepilogo: RiepilogoProdotto[];
  venditeMensili: VenditaMensile[];
}

export function MercatoClient({
  connected,
  ortofrutta,
  fiori,
  riepilogo,
  venditeMensili,
}: MercatoClientProps) {
  const [tab, setTab] = useState<"osservatorio" | "ortofrutta" | "fiori">(
    "osservatorio"
  );
  const [query, setQuery] = useState("");
  const [onlyBio, setOnlyBio] = useState(false);
  const [onlyNichel, setOnlyNichel] = useState(false);
  const [categoria, setCategoria] = useState("TUTTE");

  const activeList = tab === "fiori" ? fiori : ortofrutta;

  const categories = useMemo(() => {
    const set = new Set<string>();
    activeList.forEach((p) => {
      if (p.categoria) set.add(p.categoria);
    });
    return ["TUTTE", ...Array.from(set).sort()];
  }, [activeList]);

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return activeList.filter((p) => {
      if (onlyBio && !p.biologico) return false;
      if (onlyNichel && !p.nichel_free) return false;
      if (categoria !== "TUTTE" && p.categoria !== categoria) return false;
      if (
        q &&
        !p.nome_prodotto.toLowerCase().includes(q) &&
        !p.produttore.toLowerCase().includes(q) &&
        !p.categoria.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [activeList, query, onlyBio, onlyNichel, categoria]);

  const chartData = useMemo(() => {
    return riepilogo.slice(0, 10).map((r) => ({
      nome: r.prodotto.length > 16 ? r.prodotto.slice(0, 15) + "…" : r.prodotto,
      prezzoMedio: Number(r.prezzo_medio.toFixed(2)),
      disponibilita: r.disponibilita_totale,
    }));
  }, [riepilogo]);

  const totLotti = ortofrutta.length + fiori.length;
  const totBio = [...ortofrutta, ...fiori].filter((p) => p.biologico).length;
  const totNichel = [...ortofrutta, ...fiori].filter((p) => p.nichel_free).length;
  const dopCandidates = riepilogo.filter((r) => r.candidato_dop).length;

  function exportCsv() {
    const headers = [
      "Codice",
      "Macrocategoria",
      "Categoria",
      "Prodotto",
      "UM",
      "Lotti Attivi",
      "Produttori",
      "Disponibilita Totale",
      "Prezzo Medio EUR",
      "Prezzo Min EUR",
      "Prezzo Max EUR",
      "Candidato DOP",
    ];
    const rows = riepilogo.map((r) => [
      r.codice,
      r.macrocategoria,
      r.categoria,
      r.prodotto,
      r.um,
      r.n_lotti_attivi,
      r.n_produttori,
      r.disponibilita_totale,
      r.prezzo_medio.toFixed(2),
      r.prezzo_min.toFixed(2),
      r.prezzo_max.toFixed(2),
      r.candidato_dop ? "SI" : "NO",
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(";"))
      .join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `osservatorio_mercati_taviano_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#e3ddd0] pb-8 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-bold tracking-[0.18em] text-[#1b4332] uppercase">
            Mercato Ortofrutticolo &amp; Floricolo · Taviano
          </p>
          <h1 className="font-editorial mt-2 text-3xl font-semibold text-[#1a241f] sm:text-4xl">
            Osservatorio Mercati &amp; Vetrina Lotti
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#4a5951]">
            Dati aggregati dalla nomenclatura standardizzata e catalogo lotti attivi con
            accesso diretto al passaporto di tracciabilità QR.
          </p>
        </div>

        <button
          type="button"
          onClick={exportCsv}
          disabled={riepilogo.length === 0}
          className="inline-flex items-center gap-2 self-start rounded-lg border border-[#1b4332] bg-white px-4 py-2.5 text-xs font-semibold text-[#1b4332] transition-colors hover:bg-[#e6f0ea] disabled:opacity-40 md:self-auto"
        >
          <Download className="h-4 w-4" />
          Esporta Osservatorio CSV
        </button>
      </div>

      {!connected && (
        <div className="mt-6 rounded-xl border border-[#d8b49e] bg-[#f8ebe5] p-4 text-sm text-[#7c371d]">
          Database Supabase non collegato in questo ambiente locale. Configura{" "}
          <code>.env.local</code> o le variabili su Vercel per leggere i dati reali dai mercati di
          Taviano.
        </div>
      )}

      {/* KPI Strip */}
      <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
        <div className="rounded-xl border border-[#e3ddd0] bg-white p-4">
          <p className="text-xs font-medium text-[#6f7d75]">Lotti in vetrina</p>
          <p className="font-code mt-1 text-2xl font-bold text-[#1a241f]">{totLotti}</p>
        </div>
        <div className="rounded-xl border border-[#e3ddd0] bg-white p-4">
          <p className="text-xs font-medium text-[#6f7d75]">Prodotti standardizzati</p>
          <p className="font-code mt-1 text-2xl font-bold text-[#1b4332]">
            {riepilogo.length}
          </p>
        </div>
        <div className="rounded-xl border border-[#e3ddd0] bg-white p-4">
          <p className="text-xs font-medium text-[#6f7d75]">Lotti Bio / Nichel-Free</p>
          <p className="font-code mt-1 text-2xl font-bold text-[#1b4332]">
            {totBio} / {totNichel}
          </p>
        </div>
        <div className="rounded-xl border border-[#e3ddd0] bg-white p-4">
          <p className="text-xs font-medium text-[#6f7d75]">Candidati DOP/IGP</p>
          <p className="font-code mt-1 text-2xl font-bold text-[#b85d3b]">
            {dopCandidates}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-8 flex flex-wrap gap-2 border-b border-[#e3ddd0] pb-4">
        <button
          type="button"
          onClick={() => setTab("osservatorio")}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
            tab === "osservatorio"
              ? "bg-[#1b4332] text-white"
              : "bg-white text-[#4a5951] border border-[#e3ddd0] hover:bg-[#f2ede2]"
          }`}
        >
          <BarChart3 className="h-4 w-4" />
          Osservatorio Statistico ({riepilogo.length})
        </button>
        <button
          type="button"
          onClick={() => {
            setTab("ortofrutta");
            setCategoria("TUTTE");
          }}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
            tab === "ortofrutta"
              ? "bg-[#1b4332] text-white"
              : "bg-white text-[#4a5951] border border-[#e3ddd0] hover:bg-[#f2ede2]"
          }`}
        >
          <Store className="h-4 w-4" />
          Vetrina Ortofrutta ({ortofrutta.length})
        </button>
        <button
          type="button"
          onClick={() => {
            setTab("fiori");
            setCategoria("TUTTE");
          }}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
            tab === "fiori"
              ? "bg-[#b85d3b] text-white"
              : "bg-white text-[#4a5951] border border-[#e3ddd0] hover:bg-[#f2ede2]"
          }`}
        >
          <Flower2 className="h-4 w-4" />
          Floricoltura Taviano ({fiori.length})
        </button>
      </div>

      {/* TAB OSSERVATORIO */}
      {tab === "osservatorio" && (
        <div className="mt-8 space-y-8">
          {chartData.length > 0 && (
            <div className="rounded-2xl border border-[#e3ddd0] bg-white p-6">
              <h2 className="font-editorial text-lg font-semibold text-[#1a241f]">
                Prezzo Medio per Prodotto Standardizzato (€)
              </h2>
              <p className="mt-1 text-xs text-[#6f7d75]">
                Rilevazione aggregata da <code>v_riepilogo_prodotti</code> sui primi 10
                prodotti per disponibilità.
              </p>
              <div className="mt-6 h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 8, right: 16, left: 0, bottom: 24 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#eee8dc" />
                    <XAxis
                      dataKey="nome"
                      tick={{ fontSize: 11, fill: "#4a5951" }}
                      angle={-15}
                      textAnchor="end"
                      height={54}
                    />
                    <YAxis tick={{ fontSize: 11, fill: "#4a5951" }} unit="€" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#faf8f4",
                        borderColor: "#e3ddd0",
                        borderRadius: "10px",
                        fontSize: "12px",
                      }}
                    />
                    <Bar dataKey="prezzoMedio" name="Prezzo medio (€)" fill="#1b4332" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Tabella Osservatorio */}
          <div className="overflow-hidden rounded-2xl border border-[#e3ddd0] bg-white">
            <div className="border-b border-[#e3ddd0] px-6 py-4">
              <h2 className="font-editorial text-lg font-semibold text-[#1a241f]">
                Listino Statistico Nomenclatura Taviano
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#f2ede2] text-xs font-semibold text-[#4a5951] uppercase">
                  <tr>
                    <th className="px-5 py-3">Prodotto</th>
                    <th className="px-5 py-3">Categoria</th>
                    <th className="px-5 py-3 text-right">Lotti</th>
                    <th className="px-5 py-3 text-right">Disp. Tot.</th>
                    <th className="px-5 py-3 text-right">Prezzo Medio</th>
                    <th className="px-5 py-3 text-right">Min / Max</th>
                    <th className="px-5 py-3">Qualifiche</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eee8dc]">
                  {riepilogo.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-5 py-10 text-center text-sm text-[#6f7d75]">
                        Nessun dato statistico disponibile al momento.
                      </td>
                    </tr>
                  ) : (
                    riepilogo.map((r) => (
                      <tr key={r.codice + r.prodotto} className="hover:bg-[#faf8f4]">
                        <td className="px-5 py-3.5 font-semibold text-[#1a241f]">
                          {r.prodotto}
                          <span className="font-code ml-2 text-[11px] font-normal text-[#6f7d75]">
                            {r.codice}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-[#4a5951]">{r.categoria}</td>
                        <td className="font-code px-5 py-3.5 text-right">{r.n_lotti_attivi}</td>
                        <td className="font-code px-5 py-3.5 text-right">
                          {r.disponibilita_totale} {r.um}
                        </td>
                        <td className="font-code px-5 py-3.5 text-right font-semibold text-[#1b4332]">
                          € {r.prezzo_medio.toFixed(2)}
                        </td>
                        <td className="font-code px-5 py-3.5 text-right text-xs text-[#6f7d75]">
                          € {r.prezzo_min.toFixed(2)} – € {r.prezzo_max.toFixed(2)}
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex flex-wrap gap-1.5">
                            {r.candidato_dop && (
                              <span className="rounded bg-[#f8ebe5] px-2 py-0.5 text-[11px] font-semibold text-[#9a4626]">
                                DOP/IGP
                              </span>
                            )}
                            {r.presidio_slowfood && (
                              <span className="rounded bg-[#e6f0ea] px-2 py-0.5 text-[11px] font-semibold text-[#1b4332]">
                                Slow Food
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {venditeMensili.length > 0 && (
            <div className="rounded-2xl border border-[#e3ddd0] bg-white p-6">
              <h2 className="font-editorial text-lg font-semibold text-[#1a241f]">
                Ultimi Flussi Mensili Registrati
              </h2>
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {venditeMensili.slice(0, 6).map((v, idx) => (
                  <div
                    key={`${v.periodo}-${v.prodotto_standard}-${idx}`}
                    className="rounded-xl border border-[#eee8dc] bg-[#faf8f4] p-4"
                  >
                    <div className="flex items-center justify-between text-xs text-[#6f7d75]">
                      <span className="font-code">{v.periodo}</span>
                      <span>{v.n_ordini} ordini</span>
                    </div>
                    <p className="mt-1 font-semibold text-[#1a241f]">{v.prodotto_standard}</p>
                    <p className="font-code mt-1 text-xs text-[#1b4332]">
                      Qty: {v.quantita_totale} · Media € {v.prezzo_medio.toFixed(2)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB VETRINA ORTOFRUTTA / FIORI */}
      {(tab === "ortofrutta" || tab === "fiori") && (
        <div className="mt-8">
          {/* Filtri */}
          <div className="flex flex-col gap-3 rounded-xl border border-[#e3ddd0] bg-white p-4 md:flex-row md:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6f7d75]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cerca prodotto, varietà o azienda produttrice…"
                className="w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] py-2 pr-3 pl-10 text-sm text-[#1a241f] outline-none focus:border-[#1b4332]"
              />
            </div>

            <select
              value={categoria}
              onChange={(e) => setCategoria(e.target.value)}
              aria-label="Filtra per categoria"
              className="rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2 text-sm text-[#1a241f] outline-none focus:border-[#1b4332]"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c === "TUTTE" ? "Tutte le categorie" : c}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setOnlyBio((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                onlyBio
                  ? "border-[#1b4332] bg-[#e6f0ea] text-[#1b4332]"
                  : "border-[#e3ddd0] bg-white text-[#4a5951]"
              }`}
            >
              <Leaf className="h-3.5 w-3.5" />
              Biologico
            </button>

            <button
              type="button"
              onClick={() => setOnlyNichel((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                onlyNichel
                  ? "border-[#b85d3b] bg-[#f8ebe5] text-[#9a4626]"
                  : "border-[#e3ddd0] bg-white text-[#4a5951]"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Nichel-Free
            </button>
          </div>

          {/* Griglia Lotti */}
          {filteredProducts.length === 0 ? (
            <div className="mt-8 rounded-2xl border border-[#e3ddd0] bg-white p-12 text-center text-sm text-[#6f7d75]">
              Nessun lotto corrisponde ai filtri selezionati.
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredProducts.map((p) => (
                <article
                  key={`${p.tipo_mercato}-${p.codice_articolo}`}
                  className="flex flex-col overflow-hidden rounded-2xl border border-[#e3ddd0] bg-white transition-shadow hover:shadow-md"
                >
                  <div className="relative h-48 w-full overflow-hidden bg-[#f2ede2]">
                    {p.immagine ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={p.immagine}
                        alt={p.nome_prodotto}
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                        }}
                        className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xs font-medium text-[#6f7d75]">
                        Lotto #{p.codice_articolo}
                      </div>
                    )}
                    <div className="absolute top-3 left-3 flex gap-1.5">
                      {p.biologico && (
                        <span className="rounded-md bg-[#1b4332] px-2 py-0.5 text-[11px] font-semibold text-white">
                          Bio
                        </span>
                      )}
                      {p.nichel_free && (
                        <span className="rounded-md bg-[#b85d3b] px-2 py-0.5 text-[11px] font-semibold text-white">
                          Nichel-Free
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <div className="flex items-center justify-between text-xs text-[#6f7d75]">
                        <span>{p.categoria}</span>
                        <span className="font-code">#{p.codice_articolo}</span>
                      </div>
                      <h3 className="font-editorial mt-1.5 text-lg font-semibold text-[#1a241f]">
                        {p.nome_prodotto}
                      </h3>
                      <p className="mt-1 text-xs font-medium text-[#4a5951]">
                        {p.produttore} · {p.regione_origine || "Salento"}
                      </p>
                      {p.descrizione && (
                        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#6f7d75]">
                          {p.descrizione}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-[#eee8dc] pt-4">
                      <div>
                        <p className="font-code text-lg font-bold text-[#1b4332]">
                          € {p.prezzo.toFixed(2)}
                        </p>
                        <p className="text-[11px] text-[#6f7d75]">
                          Disp: {p.disponibilita} unità
                        </p>
                      </div>
                      <Link
                        href={`/lotto/${p.codice_articolo}`}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#e6f0ea] px-3 py-2 text-xs font-semibold text-[#1b4332] transition-colors hover:bg-[#1b4332] hover:text-white"
                      >
                        <QrCode className="h-3.5 w-3.5" />
                        Scheda &amp; QR
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
