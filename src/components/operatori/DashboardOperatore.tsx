"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  LogOut,
  Plus,
  QrCode,
  Package,
  Sprout,
  Recycle,
  RefreshCw,
  Camera,
  Loader2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { OperazioneDiario, ProfiloOperatore } from "@/types/agrihub";

interface ArticoloRow {
  "Codice articolo": number;
  "Nome Prodotto": string;
  Categoria: string;
  "Prezzo al lotto": number;
  "Disponibilità": number;
  "URL immagine"?: string;
  Biologico?: boolean;
  nichel_free?: boolean;
  numero_lotto?: string;
}

interface DashboardOperatoreProps {
  profilo: ProfiloOperatore;
  initialArticoli: ArticoloRow[];
  initialDiario: OperazioneDiario[];
}

async function compressImageInBrowser(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const maxWidth = 800;
  const scale = bitmap.width > maxWidth ? maxWidth / bitmap.width : 1;
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas non supportato dal browser.");
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          canvas.toBlob(
            (jpg) => (jpg ? resolve(jpg) : reject(new Error("Compressione immagine fallita."))),
            "image/jpeg",
            0.82
          );
        }
      },
      "image/webp",
      0.8
    );
  });
}

export function DashboardOperatore({
  profilo,
  initialArticoli,
  initialDiario,
}: DashboardOperatoreProps) {
  const router = useRouter();
  const [tab, setTab] = useState<"lotti" | "diario" | "scarti">("lotti");
  const [articoli, setArticoli] = useState<ArticoloRow[]>(initialArticoli);
  const [diario, setDiario] = useState<OperazioneDiario[]>(initialDiario);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoInfo, setPhotoInfo] = useState<string | null>(null);

  // Nuovo Lotto
  const [lottoForm, setLottoForm] = useState({
    nome: "",
    cat: "Ortofrutta",
    prezzo: "",
    dispo: "10",
    img: "",
    desc: "",
    bio: false,
    nichelFree: false,
    certificazioni: "",
  });
  const [savingLotto, setSavingLotto] = useState(false);

  // Nuova Operazione Diario
  const [diarioForm, setDiarioForm] = useState({
    data_operazione: new Date().toISOString().slice(0, 10),
    tipo_operazione: "Irrigazione",
    coltura: "",
    appezzamento: "",
    quantita: "",
    unita_misura: "L",
    prodotto_usato: "",
    codice_lotto: "",
    note: "",
  });
  const [savingDiario, setSavingDiario] = useState(false);

  // Segnalazione Scarto
  const [scartoForm, setScartoForm] = useState({
    tipologia_scarto: "Residui orticoli / potature",
    volume_stimato: "",
    posizione_gps: "Taviano (LE)",
  });
  const [savingScarto, setSavingScarto] = useState(false);

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  async function refreshArticoli() {
    const res = await fetch("/api/operatori/articoli");
    if (res.ok) {
      const data = await res.json();
      setArticoli(data.articoli || []);
    }
  }

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    setPhotoInfo(null);
    setFeedback(null);
    try {
      const originalKb = Math.round(file.size / 1024);
      const compressed = await compressImageInBrowser(file);
      const compressedKb = Math.round(compressed.size / 1024);
      const ext = compressed.type === "image/webp" ? "webp" : "jpg";

      const fd = new FormData();
      fd.append("file", new File([compressed], `lotto.${ext}`, { type: compressed.type }));

      const res = await fetch("/api/operatori/upload", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ ok: false, text: data.error || "Errore upload foto." });
      } else {
        setLottoForm((prev) => ({ ...prev, img: data.url }));
        setPhotoInfo(`Foto ottimizzata: ${originalKb} KB → ${compressedKb} KB (${ext.toUpperCase()})`);
      }
    } catch (err) {
      setFeedback({
        ok: false,
        text: err instanceof Error ? err.message : "Impossibile elaborare la foto.",
      });
    } finally {
      setUploadingPhoto(false);
      e.target.value = "";
    }
  }

  async function createLotto(e: React.FormEvent) {
    e.preventDefault();
    setSavingLotto(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/operatori/articoli", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(lottoForm),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ ok: false, text: data.error || "Errore salvataggio lotto." });
      } else {
        setFeedback({
          ok: true,
          text: `Lotto #${data.articolo["Codice articolo"]} pubblicato e subito tracciabile con QR.`,
        });
        setLottoForm({
          nome: "",
          cat: "Ortofrutta",
          prezzo: "",
          dispo: "10",
          img: "",
          desc: "",
          bio: false,
          nichelFree: false,
          certificazioni: "",
        });
        setPhotoInfo(null);
        await refreshArticoli();
      }
    } finally {
      setSavingLotto(false);
    }
  }

  async function updateStock(codice: number, newStock: number) {
    const res = await fetch("/api/operatori/articoli", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ codice_articolo: codice, disponibilita: newStock }),
    });
    if (res.ok) {
      setArticoli((prev) =>
        prev.map((a) =>
          a["Codice articolo"] === codice ? { ...a, Disponibilità: Math.max(0, newStock) } : a
        )
      );
    }
  }

  async function toggleNichel(codice: number, current: boolean) {
    const res = await fetch("/api/operatori/articoli", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ codice_articolo: codice, nichel_free: !current }),
    });
    if (res.ok) {
      setArticoli((prev) =>
        prev.map((a) =>
          a["Codice articolo"] === codice ? { ...a, nichel_free: !current } : a
        )
      );
    }
  }

  async function createDiario(e: React.FormEvent) {
    e.preventDefault();
    setSavingDiario(true);
    setFeedback(null);
    try {
      const selectedLot = articoli.find(
        (a) => String(a["Codice articolo"]) === diarioForm.codice_lotto
      );
      const res = await fetch("/api/operatori/diario", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...diarioForm,
          nome_lotto: selectedLot ? selectedLot["Nome Prodotto"] : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ ok: false, text: data.error || "Errore salvataggio operazione." });
      } else {
        setFeedback({ ok: true, text: "Operazione registrata nel Diario di Campo." });
        setDiario((prev) => [data.operazione, ...prev]);
        setDiarioForm({
          ...diarioForm,
          coltura: "",
          appezzamento: "",
          quantita: "",
          prodotto_usato: "",
          note: "",
        });
      }
    } finally {
      setSavingDiario(false);
    }
  }

  async function createScarto(e: React.FormEvent) {
    e.preventDefault();
    setSavingScarto(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/operatori/scarti", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(scartoForm),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ ok: false, text: data.error || "Errore invio segnalazione." });
      } else {
        setFeedback({
          ok: true,
          text: "Segnalazione di scarto registrata nel registro economia circolare.",
        });
        setScartoForm({
          tipologia_scarto: "Residui orticoli / potature",
          volume_stimato: "",
          posizione_gps: "Taviano (LE)",
        });
      }
    } finally {
      setSavingScarto(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
      {/* Header Operatore */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#e3ddd0] pb-6 md:flex-row md:items-center">
        <div>
          <p className="font-code text-xs font-semibold text-[#1b4332]">
            CODICE OPERATORE #{profilo.codice_produttore} · {profilo.ruolo}
          </p>
          <h1 className="font-editorial mt-1 text-3xl font-semibold text-[#1a241f]">
            {profilo.nome_azienda}
          </h1>
          <p className="mt-1 text-xs text-[#6f7d75]">
            {profilo.email} {profilo.partita_iva ? `· P.IVA ${profilo.partita_iva}` : ""} ·{" "}
            {profilo.sede}
          </p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-2 self-start rounded-lg border border-[#e3ddd0] bg-white px-4 py-2 text-xs font-semibold text-[#4a5951] hover:bg-[#f2ede2] md:self-auto"
        >
          <LogOut className="h-3.5 w-3.5" />
          Esci
        </button>
      </div>

      {feedback && (
        <div
          className={`mt-6 rounded-xl p-4 text-sm font-medium ${
            feedback.ok ? "bg-[#e6f0ea] text-[#1b4332]" : "bg-[#f8ebe5] text-[#9a4626]"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-2 border-b border-[#e3ddd0] pb-4">
        {[
          { id: "lotti", label: `I miei Lotti (${articoli.length})`, icon: Package },
          { id: "diario", label: `Diario di Campo (${diario.length})`, icon: Sprout },
          { id: "scarti", label: "Segnala Scarto", icon: Recycle },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
                tab === t.id
                  ? "bg-[#1b4332] text-white"
                  : "border border-[#e3ddd0] bg-white text-[#4a5951] hover:bg-[#f2ede2]"
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: LOTTI */}
      {tab === "lotti" && (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-xl font-semibold text-[#1a241f]">
                Inventario Lotti Pubblicati
              </h2>
              <button
                type="button"
                onClick={refreshArticoli}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1b4332] hover:underline"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Aggiorna
              </button>
            </div>

            {articoli.length === 0 ? (
              <p className="mt-4 rounded-2xl border border-[#e3ddd0] bg-white p-8 text-center text-sm text-[#6f7d75]">
                Non hai ancora lotti associati al codice #{profilo.codice_produttore}. Crea
                il tuo primo lotto dal modulo a fianco.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {articoli.map((a) => (
                  <div
                    key={a["Codice articolo"]}
                    className="flex flex-col justify-between gap-4 rounded-xl border border-[#e3ddd0] bg-white p-4 sm:flex-row sm:items-center"
                  >
                    <div className="flex items-center gap-3.5">
                      {a["URL immagine"] ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={a["URL immagine"]}
                          alt={a["Nome Prodotto"]}
                          onError={(e) => {
                            e.currentTarget.style.display = "none";
                          }}
                          className="h-14 w-14 shrink-0 rounded-lg border border-[#e3ddd0] object-cover"
                        />
                      ) : (
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border border-[#e3ddd0] bg-[#f2ede2] text-[10px] font-semibold text-[#6f7d75]">
                          #{a["Codice articolo"]}
                        </div>
                      )}
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-code text-xs font-bold text-[#1b4332]">
                            #{a["Codice articolo"]}
                          </span>
                          <span className="text-xs text-[#6f7d75]">{a.Categoria}</span>
                        </div>
                        <p className="mt-1 font-semibold text-[#1a241f]">
                          {a["Nome Prodotto"]}
                        </p>
                        <p className="font-code mt-0.5 text-xs text-[#4a5951]">
                          € {Number(a["Prezzo al lotto"] || 0).toFixed(2)} · Disp:{" "}
                          <strong>{a["Disponibilità"]}</strong>
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          updateStock(a["Codice articolo"], Number(a["Disponibilità"]) - 1)
                        }
                        className="rounded border border-[#e3ddd0] px-2.5 py-1 text-xs font-bold hover:bg-[#f2ede2]"
                      >
                        -1
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateStock(a["Codice articolo"], Number(a["Disponibilità"]) + 5)
                        }
                        className="rounded border border-[#e3ddd0] px-2.5 py-1 text-xs font-bold hover:bg-[#f2ede2]"
                      >
                        +5
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          toggleNichel(a["Codice articolo"], Boolean(a.nichel_free))
                        }
                        className={`rounded px-2.5 py-1 text-xs font-semibold ${
                          a.nichel_free
                            ? "bg-[#b85d3b] text-white"
                            : "border border-[#e3ddd0] text-[#4a5951]"
                        }`}
                      >
                        Nichel-Free
                      </button>
                      <Link
                        href={`/lotto/${a["Codice articolo"]}`}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#e6f0ea] px-3 py-1.5 text-xs font-semibold text-[#1b4332] hover:bg-[#1b4332] hover:text-white"
                      >
                        <QrCode className="h-3.5 w-3.5" /> QR
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Form Nuovo Lotto */}
          <div className="lg:col-span-5">
            <form
              onSubmit={createLotto}
              className="rounded-2xl border border-[#e3ddd0] bg-white p-6"
            >
              <div className="flex items-center gap-2 text-xs font-bold text-[#1b4332] uppercase">
                <Plus className="h-4 w-4" /> Nuovo Lotto Tracciabile
              </div>
              <div className="mt-4 space-y-3">
                <input
                  required
                  value={lottoForm.nome}
                  onChange={(e) => setLottoForm({ ...lottoForm, nome: e.target.value })}
                  placeholder="Nome prodotto (es. Pomodoro Datterino Taviano) *"
                  className="w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3.5 py-2.5 text-sm outline-none focus:border-[#1b4332]"
                />
                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={lottoForm.cat}
                    onChange={(e) => setLottoForm({ ...lottoForm, cat: e.target.value })}
                    className="rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2.5 text-sm"
                  >
                    <option>Ortofrutta</option>
                    <option>Floricoltura</option>
                    <option>Fiori</option>
                    <option>Olio EVO</option>
                    <option>Fico d&apos;India</option>
                  </select>
                  <input
                    required
                    type="number"
                    step="0.01"
                    min="0.1"
                    value={lottoForm.prezzo}
                    onChange={(e) => setLottoForm({ ...lottoForm, prezzo: e.target.value })}
                    placeholder="Prezzo € *"
                    className="rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    required
                    type="number"
                    min="1"
                    value={lottoForm.dispo}
                    onChange={(e) => setLottoForm({ ...lottoForm, dispo: e.target.value })}
                    placeholder="Disponibilità (unità)"
                    className="rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3.5 py-2.5 text-sm"
                  />
                  <input
                    value={lottoForm.certificazioni}
                    onChange={(e) =>
                      setLottoForm({ ...lottoForm, certificazioni: e.target.value })
                    }
                    placeholder="Certificazioni (es. BIO, GlobalGAP)"
                    className="rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div className="rounded-xl border border-dashed border-[#c7beae] bg-[#faf8f4] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#e6f0ea] px-3 py-2 text-xs font-semibold text-[#1b4332] hover:bg-[#1b4332] hover:text-white">
                      {uploadingPhoto ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Camera className="h-3.5 w-3.5" />
                      )}
                      {uploadingPhoto
                        ? "Compressione & Upload…"
                        : "Scatta / Carica Foto (auto-WebP)"}
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        disabled={uploadingPhoto}
                        onChange={handlePhotoUpload}
                        className="hidden"
                      />
                    </label>
                    {lottoForm.img && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={lottoForm.img}
                        alt="Anteprima foto lotto"
                        className="h-11 w-11 rounded-lg border border-[#e3ddd0] object-cover"
                      />
                    )}
                  </div>
                  {photoInfo && (
                    <p className="font-code mt-2 text-[11px] font-semibold text-[#1b4332]">
                      ✓ {photoInfo}
                    </p>
                  )}
                  <input
                    type="url"
                    value={lottoForm.img}
                    onChange={(e) => setLottoForm({ ...lottoForm, img: e.target.value })}
                    placeholder="...oppure incolla un URL immagine"
                    className="mt-2 w-full rounded-lg border border-[#e3ddd0] bg-white px-3 py-1.5 text-xs outline-none focus:border-[#1b4332]"
                  />
                </div>
                <textarea
                  rows={2}
                  value={lottoForm.desc}
                  onChange={(e) => setLottoForm({ ...lottoForm, desc: e.target.value })}
                  placeholder="Descrizione varietale / note di raccolta"
                  className="w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3.5 py-2.5 text-sm"
                />
                <div className="flex gap-5 pt-1 text-xs font-semibold text-[#4a5951]">
                  <label className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={lottoForm.bio}
                      onChange={(e) => setLottoForm({ ...lottoForm, bio: e.target.checked })}
                      className="accent-[#1b4332]"
                    />
                    Biologico
                  </label>
                  <label className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={lottoForm.nichelFree}
                      onChange={(e) =>
                        setLottoForm({ ...lottoForm, nichelFree: e.target.checked })
                      }
                      className="accent-[#b85d3b]"
                    />
                    Nichel-Free
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={savingLotto}
                  className="w-full rounded-lg bg-[#1b4332] py-3 text-sm font-semibold text-white hover:bg-[#2d6a4f] disabled:opacity-50"
                >
                  {savingLotto ? "Salvataggio…" : "Pubblica Lotto & Genera QR"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TAB 2: DIARIO DI CAMPO */}
      {tab === "diario" && (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <form
              onSubmit={createDiario}
              className="rounded-2xl border border-[#e3ddd0] bg-white p-6"
            >
              <h2 className="font-editorial text-xl font-semibold text-[#1a241f]">
                Registra Operazione Colturale
              </h2>
              <div className="mt-4 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <input
                    required
                    type="date"
                    value={diarioForm.data_operazione}
                    onChange={(e) =>
                      setDiarioForm({ ...diarioForm, data_operazione: e.target.value })
                    }
                    className="rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2 text-sm"
                  />
                  <select
                    value={diarioForm.tipo_operazione}
                    onChange={(e) =>
                      setDiarioForm({ ...diarioForm, tipo_operazione: e.target.value })
                    }
                    className="rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2 text-sm"
                  >
                    <option>Semina / Trapianto</option>
                    <option>Irrigazione</option>
                    <option>Concimazione</option>
                    <option>Trattamento biologico</option>
                    <option>Potatura</option>
                    <option>Raccolta</option>
                  </select>
                </div>
                <select
                  value={diarioForm.codice_lotto}
                  onChange={(e) =>
                    setDiarioForm({ ...diarioForm, codice_lotto: e.target.value })
                  }
                  className="w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2.5 text-sm"
                >
                  <option value="">Collega a un lotto (opzionale)</option>
                  {articoli.map((a) => (
                    <option key={a["Codice articolo"]} value={a["Codice articolo"]}>
                      #{a["Codice articolo"]} — {a["Nome Prodotto"]}
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    value={diarioForm.coltura}
                    onChange={(e) =>
                      setDiarioForm({ ...diarioForm, coltura: e.target.value })
                    }
                    placeholder="Coltura"
                    className="rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2 text-sm"
                  />
                  <input
                    value={diarioForm.appezzamento}
                    onChange={(e) =>
                      setDiarioForm({ ...diarioForm, appezzamento: e.target.value })
                    }
                    placeholder="Appezzamento / Serra"
                    className="rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2 text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="number"
                    step="0.1"
                    value={diarioForm.quantita}
                    onChange={(e) =>
                      setDiarioForm({ ...diarioForm, quantita: e.target.value })
                    }
                    placeholder="Quantità"
                    className="rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2 text-sm"
                  />
                  <input
                    value={diarioForm.prodotto_usato}
                    onChange={(e) =>
                      setDiarioForm({ ...diarioForm, prodotto_usato: e.target.value })
                    }
                    placeholder="Prodotto / Input usato"
                    className="rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2 text-sm"
                  />
                </div>
                <textarea
                  rows={2}
                  value={diarioForm.note}
                  onChange={(e) => setDiarioForm({ ...diarioForm, note: e.target.value })}
                  placeholder="Note agronomiche"
                  className="w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  disabled={savingDiario}
                  className="w-full rounded-lg bg-[#1b4332] py-3 text-sm font-semibold text-white hover:bg-[#2d6a4f] disabled:opacity-50"
                >
                  {savingDiario ? "Salvataggio…" : "Salva nel Diario di Campo"}
                </button>
              </div>
            </form>
          </div>

          <div className="lg:col-span-7">
            <h2 className="font-editorial text-xl font-semibold text-[#1a241f]">
              Ultime Operazioni Registrate
            </h2>
            {diario.length === 0 ? (
              <p className="mt-4 rounded-2xl border border-[#e3ddd0] bg-white p-8 text-center text-sm text-[#6f7d75]">
                Nessuna operazione ancora registrata nel tuo diario.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {diario.map((op, i) => (
                  <div
                    key={op.id ?? i}
                    className="rounded-xl border border-[#e3ddd0] bg-white p-4"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#1b4332]">{op.tipo_operazione}</span>
                      <span className="font-code text-[#6f7d75]">{op.data_operazione}</span>
                    </div>
                    <p className="mt-1 text-xs text-[#4a5951]">
                      {[op.coltura, op.appezzamento, op.nome_lotto ? `Lotto: ${op.nome_lotto}` : null]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    {op.note && <p className="mt-1.5 text-xs text-[#6f7d75]">{op.note}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: SCARTI */}
      {tab === "scarti" && (
        <div className="mt-8 max-w-xl">
          <form
            onSubmit={createScarto}
            className="rounded-2xl border border-[#e3ddd0] bg-white p-6"
          >
            <h2 className="font-editorial text-xl font-semibold text-[#1a241f]">
              Segnala Scarto Agricolo per Recupero Circolare
            </h2>
            <p className="mt-1 text-xs text-[#4a5951]">
              Inserisci il volume stimato di sottoprodotti vegetali o invenduto di mercato
              per coordinare il ritiro e il riutilizzo.
            </p>
            <div className="mt-5 space-y-3">
              <select
                value={scartoForm.tipologia_scarto}
                onChange={(e) =>
                  setScartoForm({ ...scartoForm, tipologia_scarto: e.target.value })
                }
                className="w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3.5 py-2.5 text-sm"
              >
                <option>Residui orticoli / potature</option>
                <option>Scarti floricoli (steli / foglie)</option>
                <option>Sovrapproduzione ortofrutta</option>
                <option>Biomassa ulivo / Xylella</option>
              </select>
              <input
                required
                value={scartoForm.volume_stimato}
                onChange={(e) =>
                  setScartoForm({ ...scartoForm, volume_stimato: e.target.value })
                }
                placeholder="Volume stimato (es. 150 kg oppure 2 cassoni) *"
                className="w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3.5 py-2.5 text-sm"
              />
              <input
                value={scartoForm.posizione_gps}
                onChange={(e) =>
                  setScartoForm({ ...scartoForm, posizione_gps: e.target.value })
                }
                placeholder="Località / Punto ritiro"
                className="w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3.5 py-2.5 text-sm"
              />
              <button
                type="submit"
                disabled={savingScarto}
                className="w-full rounded-lg bg-[#b85d3b] py-3 text-sm font-semibold text-white hover:bg-[#9a4626] disabled:opacity-50"
              >
                {savingScarto ? "Invio…" : "Invia Segnalazione Scarto"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
