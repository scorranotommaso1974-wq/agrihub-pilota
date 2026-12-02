"use client";

import Link from "next/link";
import { useState } from "react";
import type { AziendaConnessa } from "@/lib/aziende";
import {
  CANVAS_FALLBACK,
  type BusinessModelCanvasRecord,
  type CanvasFields,
} from "@/lib/canvas";
import {
  LayoutGrid,
  Save,
  Sparkles,
  Printer,
  CheckCircle2,
  Loader2,
  Handshake,
  Wrench,
  KeyRound,
  Gift,
  HeartHandshake,
  Truck,
  Users,
  Coins,
  TrendingUp,
  RotateCcw,
  Building2,
  ArrowRight,
} from "lucide-react";

const EMPTY_FIELDS: CanvasFields = {
  partner_chiave: "",
  attivita_chiave: "",
  risorse_chiave: "",
  proposta_valore: "",
  relazioni_clienti: "",
  canali: "",
  segmenti_clienti: "",
  struttura_costi: "",
  flussi_ricavi: "",
};

function sanitizeSlug(raw: string): string {
  return raw
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

function getFieldsForSlug(
  slug: string,
  list: BusinessModelCanvasRecord[]
): { fields: CanvasFields; analisi: string } {
  const found =
    list.find((c) => c.azienda_slug === slug) ||
    CANVAS_FALLBACK.find((c) => c.azienda_slug === slug);
  if (!found) {
    return { fields: { ...EMPTY_FIELDS }, analisi: "" };
  }
  return {
    fields: {
      partner_chiave: found.partner_chiave,
      attivita_chiave: found.attivita_chiave,
      risorse_chiave: found.risorse_chiave,
      proposta_valore: found.proposta_valore,
      relazioni_clienti: found.relazioni_clienti,
      canali: found.canali,
      segmenti_clienti: found.segmenti_clienti,
      struttura_costi: found.struttura_costi,
      flussi_ricavi: found.flussi_ricavi,
    },
    analisi: found.ultima_analisi_ai || "",
  };
}

export function BusinessModelCanvasClient({
  initialCanvases,
  aziende,
  initialSlug,
  fonte,
}: {
  initialCanvases: BusinessModelCanvasRecord[];
  aziende: AziendaConnessa[];
  initialSlug?: string;
  fonte: "supabase" | "fallback";
}) {
  const defaultSlug =
    initialSlug &&
    (aziende.some((a) => a.slug === initialSlug) ||
      initialCanvases.some((c) => c.azienda_slug === initialSlug))
      ? initialSlug
      : aziende[0]?.slug || initialCanvases[0]?.azienda_slug || "azienda-agricola-salentina";

  const defaultAzienda =
    aziende.find((a) => a.slug === defaultSlug) || null;
  const defaultSaved =
    initialCanvases.find((c) => c.azienda_slug === defaultSlug) || null;

  const initialData = getFieldsForSlug(defaultSlug, initialCanvases);

  const [canvases, setCanvases] =
    useState<BusinessModelCanvasRecord[]>(initialCanvases);
  const [selectedMode, setSelectedMode] = useState<string>(defaultSlug);
  const [aziendaNome, setAziendaNome] = useState<string>(
    defaultAzienda?.nome || defaultSaved?.azienda_nome || "Azienda Agricola Salentina"
  );
  const [fields, setFields] = useState<CanvasFields>(initialData.fields);
  const [analisiAi, setAnalisiAi] = useState<string>(initialData.analisi);
  const [motoreAi, setMotoreAi] = useState<string>("");

  const [saving, setSaving] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; text: string } | null>(
    null
  );

  const activeSlug =
    selectedMode === "__custom__" ? sanitizeSlug(aziendaNome) : selectedMode;

  const filledCount = Object.values(fields).filter(
    (v) => v.trim().length >= 3
  ).length;

  function handleSelectCompany(slugVal: string) {
    setSelectedMode(slugVal);
    setStatusMsg(null);
    if (slugVal === "__custom__") {
      setAziendaNome("");
      setFields({ ...EMPTY_FIELDS });
      setAnalisiAi("");
      return;
    }
    const az = aziende.find((a) => a.slug === slugVal);
    const saved = canvases.find((c) => c.azienda_slug === slugVal);
    setAziendaNome(az?.nome || saved?.azienda_nome || slugVal);
    const loaded = getFieldsForSlug(slugVal, canvases);
    setFields(loaded.fields);
    setAnalisiAi(loaded.analisi);
  }

  function updateField(key: keyof CanvasFields, val: string) {
    setFields((prev) => ({ ...prev, [key]: val }));
  }

  function loadPreset(presetSlug: string) {
    const preset = CANVAS_FALLBACK.find((c) => c.azienda_slug === presetSlug);
    if (!preset) return;
    setFields({
      partner_chiave: preset.partner_chiave,
      attivita_chiave: preset.attivita_chiave,
      risorse_chiave: preset.risorse_chiave,
      proposta_valore: preset.proposta_valore,
      relazioni_clienti: preset.relazioni_clienti,
      canali: preset.canali,
      segmenti_clienti: preset.segmenti_clienti,
      struttura_costi: preset.struttura_costi,
      flussi_ricavi: preset.flussi_ricavi,
    });
    setStatusMsg({
      ok: true,
      text: `Modello di esempio "${preset.azienda_nome}" caricato nei 9 blocchi: personalizzalo e salva!`,
    });
  }

  async function handleSave() {
    setSaving(true);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/canvas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          azienda_slug: activeSlug,
          azienda_nome: aziendaNome,
          ...fields,
        }),
      });
      const json = await res.json();
      if (res.ok && json.ok && json.canvas) {
        const saved = json.canvas as BusinessModelCanvasRecord;
        setCanvases((prev) => [
          saved,
          ...prev.filter((c) => c.azienda_slug !== saved.azienda_slug),
        ]);
        if (selectedMode === "__custom__") {
          setSelectedMode(saved.azienda_slug);
        }
        setStatusMsg({ ok: true, text: json.message });
      } else {
        setStatusMsg({
          ok: false,
          text: json.error || "Errore nel salvataggio del Canvas.",
        });
      }
    } catch {
      setStatusMsg({ ok: false, text: "Errore di connessione." });
    } finally {
      setSaving(false);
    }
  }

  async function handleAnalyze() {
    setAnalyzing(true);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/canvas/analizza", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          azienda_slug: activeSlug,
          azienda_nome: aziendaNome || "Impresa Agri-Hub",
          ...fields,
        }),
      });
      const json = await res.json();
      if (res.ok && json.ok && json.analisi) {
        setAnalisiAi(json.analisi);
        setMotoreAi(
          json.motore === "gemini"
            ? "Analisi generata con Gemini 2.5 Flash"
            : "Analisi generata dal Mentor Agri-Hub"
        );
      } else {
        setStatusMsg({
          ok: false,
          text: json.error || "Impossibile analizzare il Canvas in questo momento.",
        });
      }
    } catch {
      setStatusMsg({ ok: false, text: "Errore di connessione con il Mentor AI." });
    } finally {
      setAnalyzing(false);
    }
  }

  const aziendaCollegata = aziende.find((a) => a.slug === activeSlug);

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
      {/* Intestazione */}
      <header className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
        <div className="max-w-3xl">
          <p className="inline-flex items-center gap-1.5 text-xs font-bold tracking-widest text-[#1b4332] uppercase">
            <LayoutGrid className="h-4 w-4" />
            <span>Modulo richiesto dagli Studenti · Impresa Formativa &amp; Imprese Locali</span>
          </p>
          <h1 className="font-editorial mt-2 text-3xl font-semibold text-[#1a241f] sm:text-4xl">
            Business Model Canvas Interattivo + Mentor AI
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#4a5951] sm:text-base">
            Progetta su un unico foglio i <strong>9 blocchi strategici</strong>{" "}
            della tua azienda agricola, masseria o startup collegata ad
            Agri-Hub, salvali su Supabase, richiedi la revisione del{" "}
            <strong>Mentor AI</strong> e stampa la tavola pronta per bandi,
            banche o presentazioni.
          </p>
        </div>

        <div className="no-print flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-[#1b4332] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#2d6a4f] disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            <span>Salva Canvas ({filledCount}/9)</span>
          </button>

          <button
            type="button"
            onClick={handleAnalyze}
            disabled={analyzing}
            className="inline-flex items-center gap-2 rounded-xl bg-[#b85d3b] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#9a4626] disabled:opacity-60"
          >
            {analyzing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            <span>Analizza con Mentor AI</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-xl border border-[#d9d1c2] bg-white px-4 py-2.5 text-xs font-semibold text-[#1a241f] hover:bg-[#f2ede2]"
          >
            <Printer className="h-4 w-4" />
            <span>Stampa / PDF</span>
          </button>
        </div>
      </header>

      {/* Barra Selettore Azienda & Modelli di Esempio */}
      <section className="no-print mt-7 rounded-2xl border border-[#e3ddd0] bg-white p-5">
        <div className="grid gap-4 lg:grid-cols-12 lg:items-end">
          <label className="block text-xs font-semibold text-[#1a241f] lg:col-span-4">
            Seleziona impresa dall&apos;Hub Aziende
            <select
              value={selectedMode}
              onChange={(e) => handleSelectCompany(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2 text-sm"
            >
              {aziende.map((a) => (
                <option key={a.slug} value={a.slug}>
                  {a.nome} (/aziende/{a.slug})
                </option>
              ))}
              {canvases
                .filter((c) => !aziende.some((a) => a.slug === c.azienda_slug))
                .map((c) => (
                  <option key={c.azienda_slug} value={c.azienda_slug}>
                    {c.azienda_nome} (Canvas salvato)
                  </option>
                ))}
              <option value="__custom__">+ Nuova Impresa / Squadra personalizzata</option>
            </select>
          </label>

          <label className="block text-xs font-semibold text-[#1a241f] lg:col-span-4">
            Nome Impresa / Progetto sul Canvas
            <input
              value={aziendaNome}
              onChange={(e) => setAziendaNome(e.target.value)}
              placeholder="Es. Cooperativa Giovani Salento"
              className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2 text-sm"
            />
          </label>

          <div className="flex flex-wrap items-center gap-2 lg:col-span-4 lg:justify-end">
            <span className="text-[11px] font-bold text-[#6f7d75] uppercase">
              Modelli rapidi:
            </span>
            <button
              type="button"
              onClick={() => loadPreset("azienda-agricola-salentina")}
              className="rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-2.5 py-1.5 text-[11px] font-semibold text-[#1b4332] hover:bg-[#eef6f1]"
            >
              Agricola
            </button>
            <button
              type="button"
              onClick={() => loadPreset("masseria-didattica-salento")}
              className="rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-2.5 py-1.5 text-[11px] font-semibold text-[#9a5b25] hover:bg-[#fbf4eb]"
            >
              Masseria
            </button>
            <button
              type="button"
              onClick={() => loadPreset("pizzeria-freddy-salento")}
              className="rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-2.5 py-1.5 text-[11px] font-semibold text-[#9b2c2c] hover:bg-[#fdf1f1]"
            >
              Ristorazione
            </button>
            <button
              type="button"
              onClick={() => {
                setFields({ ...EMPTY_FIELDS });
                setAnalisiAi("");
              }}
              title="Svuota tutti i blocchi"
              className="inline-flex items-center gap-1 rounded-lg border border-[#e3ddd0] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#4a5951] hover:bg-[#f2ede2]"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Vuoto</span>
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#efeae0] pt-3 text-xs text-[#6f7d75]">
          <span>
            Stato archivio:{" "}
            <strong className="text-[#1a241f]">
              {fonte === "supabase"
                ? "Sincronizzato su Supabase"
                : "Modalità anteprima (esegui 008_business_model_canvas.sql per salvare su DB)"}
            </strong>
          </span>
          {aziendaCollegata && (
            <Link
              href={`/aziende/${aziendaCollegata.slug}`}
              className="inline-flex items-center gap-1 font-bold text-[#1b4332] hover:underline"
            >
              <Building2 className="h-3.5 w-3.5" />
              <span>Vai alla scheda azienda /aziende/{aziendaCollegata.slug}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>

        {statusMsg && (
          <div
            role="status"
            className={`mt-4 rounded-xl border p-3.5 text-xs font-medium ${
              statusMsg.ok
                ? "border-[#1b4332] bg-[#eef6f1] text-[#1b4332]"
                : "border-[#d8b49e] bg-[#f8ebe5] text-[#7c371d]"
            }`}
          >
            <span className="inline-flex items-center gap-2">
              {statusMsg.ok && <CheckCircle2 className="h-4 w-4 shrink-0" />}
              <span>{statusMsg.text}</span>
            </span>
          </div>
        )}
      </section>

      {/* Titolo visibile in stampa */}
      <div className="mt-6 flex items-baseline justify-between border-b border-[#e3ddd0] pb-2">
        <h2 className="font-editorial text-xl font-semibold text-[#1a241f]">
          Tavola Osterwalder — {aziendaNome || "Nuova Impresa Agri-Hub"}
        </h2>
        <span className="font-mono text-xs text-[#6f7d75]">
          Agri-Hub Taviano · {filledCount}/9 blocchi
        </span>
      </div>

      {/* GRIGLIA CLASSICA OSTERWALDER A 9 BLOCCHI */}
      <section className="mt-5 grid gap-3 lg:grid-cols-10">
        {/* Col 1: Partner Chiave (2 righe) */}
        <CanvasBlock
          className="lg:col-span-2 lg:row-span-2"
          icon={<Handshake className="h-4 w-4 text-[#1b4332]" />}
          numero="8"
          titolo="Partner Chiave"
          sottotitolo="Fornitori, Mercato di Taviano, scuole, trasportatori, Comune..."
          value={fields.partner_chiave}
          onChange={(v) => updateField("partner_chiave", v)}
          rows={11}
        />

        {/* Col 2 Riga 1: Attività Chiave */}
        <CanvasBlock
          className="lg:col-span-2"
          icon={<Wrench className="h-4 w-4 text-[#1b4332]" />}
          numero="7"
          titolo="Attività Chiave"
          sottotitolo="Coltivazione, trasformazione, tracciabilità QR, vendita B2B..."
          value={fields.attivita_chiave}
          onChange={(v) => updateField("attivita_chiave", v)}
          rows={5}
        />

        {/* Col 3: Proposta di Valore (2 righe, evidenziata!) */}
        <CanvasBlock
          className="border-[#1b4332] bg-[#eef6f1]/60 lg:col-span-2 lg:row-span-2"
          icon={<Gift className="h-4 w-4 text-[#b85d3b]" />}
          numero="2"
          titolo="Proposta di Valore"
          sottotitolo="Perché un cliente sceglie i tuoi prodotti Made in Salento?"
          value={fields.proposta_valore}
          onChange={(v) => updateField("proposta_valore", v)}
          rows={11}
          highlight
        />

        {/* Col 4 Riga 1: Relazioni Clienti */}
        <CanvasBlock
          className="lg:col-span-2"
          icon={<HeartHandshake className="h-4 w-4 text-[#1b4332]" />}
          numero="4"
          titolo="Relazioni Clienti"
          sottotitolo="Rapporto in campo, QR narrativo, abbonamenti, recensioni..."
          value={fields.relazioni_clienti}
          onChange={(v) => updateField("relazioni_clienti", v)}
          rows={5}
        />

        {/* Col 5: Segmenti Clienti (2 righe) */}
        <CanvasBlock
          className="lg:col-span-2 lg:row-span-2"
          icon={<Users className="h-4 w-4 text-[#1b4332]" />}
          numero="1"
          titolo="Segmenti di Clientela"
          sottotitolo="Grossisti, ristoranti, famiglie, scuole, turisti del Salento..."
          value={fields.segmenti_clienti}
          onChange={(v) => updateField("segmenti_clienti", v)}
          rows={11}
        />

        {/* Col 2 Riga 2: Risorse Chiave */}
        <CanvasBlock
          className="lg:col-span-2"
          icon={<KeyRound className="h-4 w-4 text-[#1b4332]" />}
          numero="6"
          titolo="Risorse Chiave"
          sottotitolo="Terreni, cultivar PAT/DOP, serre, mezzi Agri-Sharing, Web App..."
          value={fields.risorse_chiave}
          onChange={(v) => updateField("risorse_chiave", v)}
          rows={5}
        />

        {/* Col 4 Riga 2: Canali */}
        <CanvasBlock
          className="lg:col-span-2"
          icon={<Truck className="h-4 w-4 text-[#1b4332]" />}
          numero="3"
          titolo="Canali"
          sottotitolo="Agri-Hub (/aziende), Mercato Taviano, social, QR su locandine..."
          value={fields.canali}
          onChange={(v) => updateField("canali", v)}
          rows={5}
        />

        {/* Riga Inferiore: Costi (5 col) + Ricavi (5 col) */}
        <CanvasBlock
          className="lg:col-span-5"
          icon={<Coins className="h-4 w-4 text-[#9b2c2c]" />}
          numero="9"
          titolo="Struttura dei Costi"
          sottotitolo="Sementi, energia, serre, logistica, packaging, commissioni mercato..."
          value={fields.struttura_costi}
          onChange={(v) => updateField("struttura_costi", v)}
          rows={4}
        />

        <CanvasBlock
          className="lg:col-span-5"
          icon={<TrendingUp className="h-4 w-4 text-[#1b4332]" />}
          numero="5"
          titolo="Flussi di Ricavi"
          sottotitolo="Vendita ortaggi (IVA 4%), trasformati/ristorazione (IVA 10%), box/esperienze (IVA 22%)..."
          value={fields.flussi_ricavi}
          onChange={(v) => updateField("flussi_ricavi", v)}
          rows={4}
        />
      </section>

      {/* Risultato Analisi Mentor AI */}
      {analisiAi && (
        <section className="mt-8 rounded-3xl border-2 border-[#b85d3b]/40 bg-[#fdf8f5] p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 text-xs font-bold tracking-wider text-[#b85d3b] uppercase">
              <Sparkles className="h-4 w-4" />
              <span>Revisione Mentor AI · Agri-Hub Salento</span>
            </div>
            {motoreAi && (
              <span className="rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-[#4a5951]">
                {motoreAi}
              </span>
            )}
          </div>
          <div className="mt-4 space-y-2 whitespace-pre-line text-sm leading-relaxed text-[#1a241f]">
            {analisiAi}
          </div>
        </section>
      )}
    </div>
  );
}

function CanvasBlock({
  className = "",
  icon,
  numero,
  titolo,
  sottotitolo,
  value,
  onChange,
  rows,
  highlight = false,
}: {
  className?: string;
  icon: React.ReactNode;
  numero: string;
  titolo: string;
  sottotitolo: string;
  value: string;
  onChange: (val: string) => void;
  rows: number;
  highlight?: boolean;
}) {
  return (
    <div
      className={`flex flex-col rounded-2xl border border-[#e3ddd0] bg-white p-4 ${className}`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {icon}
          <h3 className="text-xs font-bold tracking-wide text-[#1a241f] uppercase">
            {titolo}
          </h3>
        </div>
        <span
          className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold ${
            highlight
              ? "bg-[#b85d3b] text-white"
              : "bg-[#f2ede2] text-[#4a5951]"
          }`}
        >
          {numero}
        </span>
      </div>
      <p className="mt-1 text-[11px] leading-snug text-[#6f7d75]">
        {sottotitolo}
      </p>
      <textarea
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Scrivi qui i punti chiave..."
        className="mt-2.5 w-full flex-1 resize-y rounded-xl border border-[#efeae0] bg-[#faf8f4] p-2.5 text-xs leading-relaxed text-[#1a241f] outline-none focus:border-[#1b4332] focus:bg-white"
      />
    </div>
  );
}
