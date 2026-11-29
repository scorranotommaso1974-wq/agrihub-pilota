"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import {
  BadgeCheck,
  QrCode,
  ShieldAlert,
  ShieldCheck,
  Printer,
  Camera,
  CameraOff,
  Search,
  Download,
  Lock,
  CheckCircle2,
  XCircle,
  Clock,
  Loader2,
} from "lucide-react";
import type {
  PassOperatore,
  PassTipologia,
  PassVerificaResult,
} from "@/types/agrihub";

interface PassClientProps {
  connected: boolean;
  tipologie: PassTipologia[];
  isAuthenticated: boolean;
  initialPassList: PassOperatore[];
  initialAccessiOggi: number;
}

export function PassClient({
  connected,
  tipologie,
  isAuthenticated,
  initialPassList,
  initialAccessiOggi,
}: PassClientProps) {
  const [tab, setTab] = useState<"richiedi" | "varco" | "sportello">("richiedi");

  // Stato Richiesta Pass
  const [selectedTipId, setSelectedTipId] = useState<number>(tipologie[0]?.id ?? 0);
  const [form, setForm] = useState({
    nome: "",
    email: "",
    tax: "",
    telefono: "",
    metodo: "SPORTELLO_COMUNE",
  });
  const [issuing, setIssuing] = useState(false);
  const [issueError, setIssueError] = useState<string | null>(null);
  const [issuedPass, setIssuedPass] = useState<PassOperatore | null>(null);
  const [issuedQrImg, setIssuedQrImg] = useState<string>("");

  // Stato Controllo Varco
  const [scanCode, setScanCode] = useState("");
  const [varco, setVarco] = useState("Varco Mercato Ortofrutticolo");
  const [verifying, setVerifying] = useState(false);
  const [verificaRes, setVerificaRes] = useState<PassVerificaResult | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraMsg, setCameraMsg] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  // Stato Sportello Comune
  const [passList, setPassList] = useState<PassOperatore[]>(initialPassList);
  const [accessiOggi] = useState<number>(initialAccessiOggi);
  const [searchQ, setSearchQ] = useState("");
  const [statoFilter, setStatoFilter] = useState("TUTTI");
  const [updatingQr, setUpdatingQr] = useState<string | null>(null);

  useEffect(() => {
    if (!issuedPass?.codice_qr) return;
    let active = true;
    QRCode.toDataURL(issuedPass.codice_qr, {
      width: 240,
      margin: 1,
      color: { dark: "#163628", light: "#ffffff" },
    })
      .then((url) => {
        if (active) setIssuedQrImg(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [issuedPass]);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  function stopCamera() {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }

  async function startCamera() {
    setCameraMsg(null);
    const w = window as unknown as {
      BarcodeDetector?: new (opts: { formats: string[] }) => {
        detect: (src: HTMLVideoElement) => Promise<Array<{ rawValue: string }>>;
      };
    };

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraMsg("Fotocamera non supportata su questo browser. Usa la lettura manuale o uno scanner USB.");
      return;
    }

    if (!w.BarcodeDetector) {
      setCameraMsg(
        "Scansione QR nativa disponibile su Chrome/Edge Android. Su questo browser inserisci il codice AGH-... manualmente o con lettore USB."
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      setCameraActive(true);

      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 100);

      const detector = new w.BarcodeDetector({ formats: ["qr_code"] });
      const tick = async () => {
        if (!streamRef.current) return;
        if (videoRef.current && videoRef.current.readyState === 4) {
          try {
            const codes = await detector.detect(videoRef.current);
            if (codes.length > 0 && codes[0].rawValue) {
              const found = codes[0].rawValue;
              stopCamera();
              setScanCode(found);
              await verifyPassCode(found);
              return;
            }
          } catch {
            // frame skip
          }
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      setCameraMsg("Permesso fotocamera negato o fotocamera non disponibile.");
      stopCamera();
    }
  }

  async function handleIssuePass(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedTipId) {
      setIssueError("Seleziona una tipologia di pass.");
      return;
    }
    setIssuing(true);
    setIssueError(null);
    try {
      const res = await fetch("/api/pass", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          tipologia_id: selectedTipId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setIssueError(data.error || "Errore durante l'emissione del pass.");
      } else {
        setIssuedPass(data.pass);
        if (isAuthenticated) {
          setPassList((prev) => [data.pass, ...prev]);
        }
        setForm({
          nome: "",
          email: "",
          tax: "",
          telefono: "",
          metodo: "SPORTELLO_COMUNE",
        });
      }
    } catch {
      setIssueError("Errore di rete.");
    } finally {
      setIssuing(false);
    }
  }

  async function verifyPassCode(overrideCode?: string) {
    const code = (overrideCode ?? scanCode).trim();
    if (!code) return;
    setVerifying(true);
    setVerificaRes(null);
    try {
      const res = await fetch("/api/pass/verifica", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ codice_qr: code, varco }),
      });
      const data = (await res.json()) as PassVerificaResult;
      setVerificaRes(data);
    } catch {
      setVerificaRes({
        valido: false,
        messaggio: "Errore di connessione al registro comunale.",
      });
    } finally {
      setVerifying(false);
    }
  }

  async function updatePassStatus(codiceQr: string, action: "ATTIVA" | "SOSPENDI") {
    setUpdatingQr(codiceQr);
    try {
      const res = await fetch("/api/pass", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ codice_qr: codiceQr, action }),
      });
      if (res.ok) {
        const data = await res.json();
        setPassList((prev) =>
          prev.map((p) => (p.codice_qr === codiceQr ? data.pass : p))
        );
      }
    } finally {
      setUpdatingQr(null);
    }
  }

  const filteredPass = useMemo(() => {
    const q = searchQ.trim().toLowerCase();
    return passList.filter((p) => {
      if (statoFilter !== "TUTTI" && p.stato !== statoFilter) return false;
      if (
        q &&
        !p.nome_operatore.toLowerCase().includes(q) &&
        !p.codice_qr.toLowerCase().includes(q) &&
        !p.email_operatore.toLowerCase().includes(q) &&
        !(p.tax_code || "").toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [passList, searchQ, statoFilter]);

  const stats = useMemo(() => {
    const attivi = passList.filter((p) => p.stato === "ATTIVO").length;
    const attesa = passList.filter((p) => p.stato === "IN_ATTESA").length;
    const incasso = passList
      .filter((p) => p.pagato)
      .reduce((acc, p) => acc + Number(p.prezzo || 0), 0);
    return { attivi, attesa, incasso };
  }, [passList]);

  function exportPassCsv() {
    const headers = [
      "Codice QR",
      "Operatore / Azienda",
      "Email",
      "CF / P.IVA",
      "Mercato / Tipo",
      "Durata",
      "Tariffa EUR",
      "Stato",
      "Pagato",
      "Scadenza",
    ];
    const rows = filteredPass.map((p) => [
      p.codice_qr,
      p.nome_operatore,
      p.email_operatore,
      p.tax_code || "",
      p.tipo,
      p.durata,
      Number(p.prezzo || 0).toFixed(2),
      p.stato,
      p.pagato ? "SI" : "NO",
      p.data_scadenza ? new Date(p.data_scadenza).toLocaleDateString("it-IT") : "",
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(";"))
      .join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `registro_pass_mercati_taviano_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
      {/* Header */}
      <div className="no-print border-b border-[#e3ddd0] pb-8">
        <p className="text-xs font-bold tracking-[0.18em] text-[#1b4332] uppercase">
          Comune di Taviano · Mercato Ortofrutticolo &amp; Mercato Floricolo
        </p>
        <h1 className="font-editorial mt-2 text-3xl font-semibold text-[#1a241f] sm:text-4xl">
          Gestione Digitale Pass Operatori Mercati
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#4a5951]">
          Richiesta online del pass di ingresso con QR code univoco, controllo immediato al
          varco tramite smartphone o lettore e sportello comunale per attivazione,
          sospensione e rendicontazione degli accessi.
        </p>
      </div>

      {!connected && (
        <div className="mt-6 rounded-xl border border-[#d8b49e] bg-[#f8ebe5] p-4 text-sm text-[#7c371d]">
          Database Supabase non collegato in questo ambiente.
        </div>
      )}

      {/* Tabs */}
      <div className="no-print mt-7 flex flex-wrap gap-2 border-b border-[#e3ddd0] pb-4">
        <button
          type="button"
          onClick={() => {
            stopCamera();
            setTab("richiedi");
          }}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
            tab === "richiedi"
              ? "bg-[#1b4332] text-white"
              : "border border-[#e3ddd0] bg-white text-[#4a5951] hover:bg-[#f2ede2]"
          }`}
        >
          <BadgeCheck className="h-4 w-4" />
          Richiedi Pass Operatore
        </button>
        <button
          type="button"
          onClick={() => setTab("varco")}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
            tab === "varco"
              ? "bg-[#1b4332] text-white"
              : "border border-[#e3ddd0] bg-white text-[#4a5951] hover:bg-[#f2ede2]"
          }`}
        >
          <QrCode className="h-4 w-4" />
          Controllo Varco QR
        </button>
        <button
          type="button"
          onClick={() => {
            stopCamera();
            setTab("sportello");
          }}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
            tab === "sportello"
              ? "bg-[#1b4332] text-white"
              : "border border-[#e3ddd0] bg-white text-[#4a5951] hover:bg-[#f2ede2]"
          }`}
        >
          <ShieldCheck className="h-4 w-4" />
          Sportello Comune {isAuthenticated ? `(${passList.length})` : ""}
        </button>
      </div>

      {/* TAB 1: RICHIEDI PASS */}
      {tab === "richiedi" && (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="no-print space-y-6 lg:col-span-7">
            <div>
              <h2 className="font-editorial text-xl font-semibold text-[#1a241f]">
                1. Seleziona Tipologia e Durata Pass
              </h2>
              {tipologie.length === 0 ? (
                <p className="mt-3 rounded-xl border border-[#e3ddd0] bg-white p-5 text-sm text-[#6f7d75]">
                  Nessuna tariffa attiva trovata in <code>pass_tipologie</code>.
                </p>
              ) : (
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {tipologie.map((t) => {
                    const selected = selectedTipId === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setSelectedTipId(t.id)}
                        className={`rounded-xl border p-4 text-left transition-all ${
                          selected
                            ? "border-[#1b4332] bg-[#e6f0ea] ring-1 ring-[#1b4332]"
                            : "border-[#e3ddd0] bg-white hover:border-[#1b4332]/40"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-[#1b4332] uppercase">
                            {t.tipo}
                          </span>
                          <span className="font-code text-base font-bold text-[#1a241f]">
                            € {Number(t.prezzo || 0).toFixed(2)}
                          </span>
                        </div>
                        <p className="mt-1 text-sm font-semibold text-[#1a241f]">
                          {t.durata} ({t.durata_giorni} gg)
                        </p>
                        {t.descrizione && (
                          <p className="mt-1 text-xs text-[#4a5951]">{t.descrizione}</p>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <form
              onSubmit={handleIssuePass}
              className="rounded-2xl border border-[#e3ddd0] bg-white p-6"
            >
              <h2 className="font-editorial text-xl font-semibold text-[#1a241f]">
                2. Dati Operatore / Azienda
              </h2>
              <div className="mt-4 space-y-3">
                <input
                  required
                  value={form.nome}
                  onChange={(e) => setForm({ ...form, nome: e.target.value })}
                  placeholder="Ragione sociale o Nome e Cognome operatore *"
                  className="w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3.5 py-2.5 text-sm outline-none focus:border-[#1b4332]"
                />
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    required
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="Email operatore *"
                    className="rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3.5 py-2.5 text-sm outline-none focus:border-[#1b4332]"
                  />
                  <input
                    value={form.telefono}
                    onChange={(e) => setForm({ ...form, telefono: e.target.value })}
                    placeholder="Telefono / Cellulare"
                    className="rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3.5 py-2.5 text-sm outline-none focus:border-[#1b4332]"
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    value={form.tax}
                    onChange={(e) => setForm({ ...form, tax: e.target.value })}
                    placeholder="Partita IVA o Codice Fiscale"
                    className="font-code rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3.5 py-2.5 text-sm uppercase outline-none focus:border-[#1b4332]"
                  />
                  <select
                    value={form.metodo}
                    onChange={(e) => setForm({ ...form, metodo: e.target.value })}
                    className="rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2.5 text-sm"
                  >
                    <option value="SPORTELLO_COMUNE">Pagamento allo Sportello Comunale</option>
                    <option value="PAGOPA_PILOTA">PagoPA (integrazione pilota)</option>
                  </select>
                </div>

                {issueError && (
                  <div className="rounded-lg bg-[#f8ebe5] p-3 text-xs font-medium text-[#9a4626]">
                    {issueError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={issuing || tipologie.length === 0}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#1b4332] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#2d6a4f] disabled:opacity-50"
                >
                  {issuing && <Loader2 className="h-4 w-4 animate-spin" />}
                  {issuing ? "Generazione Pass…" : "Richiedi Pass & Genera Tesserino QR"}
                </button>
              </div>
            </form>
          </div>

          {/* Tesserino QR Emesso */}
          <div className="lg:col-span-5">
            {issuedPass ? (
              <div className="rounded-2xl border-2 border-[#1b4332] bg-white p-6 text-center shadow-sm">
                <p className="text-[11px] font-bold tracking-widest text-[#1b4332] uppercase">
                  Comune di Taviano · Tesserino Pass Mercato
                </p>
                <h3 className="font-editorial mt-2 text-2xl font-semibold text-[#1a241f]">
                  {issuedPass.nome_operatore}
                </h3>
                <p className="mt-1 text-xs font-medium text-[#4a5951]">
                  {issuedPass.tipo} · {issuedPass.durata} (€ {Number(issuedPass.prezzo).toFixed(2)})
                </p>

                <div className="mx-auto mt-5 flex h-56 w-56 items-center justify-center rounded-xl border border-[#e3ddd0] bg-white p-2">
                  {issuedQrImg ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={issuedQrImg}
                      alt={`QR Pass ${issuedPass.codice_qr}`}
                      className="h-52 w-52"
                    />
                  ) : (
                    <span className="text-xs text-[#6f7d75]">Generazione QR…</span>
                  )}
                </div>

                <p className="font-code mt-3 text-sm font-bold text-[#1a241f]">
                  {issuedPass.codice_qr}
                </p>
                <p className="mt-1 text-xs text-[#6f7d75]">
                  Scadenza prevista:{" "}
                  <strong>
                    {new Date(issuedPass.data_scadenza).toLocaleDateString("it-IT")}
                  </strong>
                </p>

                <div className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-[#f8ebe5] px-3 py-1.5 text-xs font-semibold text-[#9a4626]">
                  <Clock className="h-3.5 w-3.5" />
                  Stato: IN ATTESA di attivazione allo Sportello Comune
                </div>

                <div className="no-print mt-5 flex gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#1b4332] py-2.5 text-xs font-semibold text-white hover:bg-[#2d6a4f]"
                  >
                    <Printer className="h-3.5 w-3.5" /> Stampa Tesserino
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setScanCode(issuedPass.codice_qr);
                      setTab("varco");
                    }}
                    className="rounded-lg border border-[#e3ddd0] px-3 py-2.5 text-xs font-semibold text-[#4a5951] hover:bg-[#f2ede2]"
                  >
                    Testa al Varco
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex min-h-[340px] flex-col items-center justify-center rounded-2xl border border-[#e3ddd0] bg-[#f2ede2] p-8 text-center">
                <QrCode className="h-10 w-10 text-[#6f7d75]" />
                <p className="font-editorial mt-3 text-lg font-semibold text-[#1a241f]">
                  Tesserino Digitale QR
                </p>
                <p className="mt-2 max-w-xs text-xs leading-relaxed text-[#4a5951]">
                  Compila il modulo a sinistra per generare subito il codice univoco{" "}
                  <code className="font-code">AGH-YYYYMMDD-XXXXXX</code> pronto per la
                  stampa o la scansione al varco del mercato.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: CONTROLLO VARCO QR */}
      {tab === "varco" && (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-6">
            <div className="rounded-2xl border border-[#e3ddd0] bg-white p-6">
              <h2 className="font-editorial text-xl font-semibold text-[#1a241f]">
                Verifica Accesso Operatore al Varco
              </h2>
              <p className="mt-1 text-xs text-[#4a5951]">
                Scansiona il QR code con la fotocamera dello smartphone, usa un lettore
                barcode USB oppure digita il codice <code>AGH-…</code>.
              </p>

              <div className="mt-4 space-y-3">
                <div>
                  <label className="text-[11px] font-semibold text-[#6f7d75] uppercase">
                    Varco attivo
                  </label>
                  <select
                    value={varco}
                    onChange={(e) => setVarco(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2 text-sm"
                  >
                    <option>Varco Mercato Ortofrutticolo</option>
                    <option>Varco Mercato Floricolo</option>
                    <option>Sportello Direzione Mercati</option>
                  </select>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    verifyPassCode();
                  }}
                  className="flex gap-2"
                >
                  <input
                    value={scanCode}
                    onChange={(e) => setScanCode(e.target.value)}
                    placeholder="Es. AGH-20261128-A1B2C3"
                    className="font-code flex-1 rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3.5 py-2.5 text-sm uppercase outline-none focus:border-[#1b4332]"
                  />
                  <button
                    type="submit"
                    disabled={verifying || !scanCode.trim()}
                    className="rounded-lg bg-[#1b4332] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#2d6a4f] disabled:opacity-50"
                  >
                    {verifying ? "…" : "Verifica"}
                  </button>
                </form>

                <button
                  type="button"
                  onClick={cameraActive ? stopCamera : startCamera}
                  className={`inline-flex w-full items-center justify-center gap-2 rounded-lg border py-2.5 text-xs font-semibold transition-colors ${
                    cameraActive
                      ? "border-[#b85d3b] bg-[#f8ebe5] text-[#9a4626]"
                      : "border-[#1b4332] bg-[#e6f0ea] text-[#1b4332] hover:bg-[#1b4332] hover:text-white"
                  }`}
                >
                  {cameraActive ? (
                    <>
                      <CameraOff className="h-4 w-4" /> Chiudi Fotocamera
                    </>
                  ) : (
                    <>
                      <Camera className="h-4 w-4" /> Scansiona QR con Fotocamera
                    </>
                  )}
                </button>

                {cameraMsg && (
                  <p className="rounded-lg bg-[#f2ede2] p-3 text-xs text-[#4a5951]">
                    {cameraMsg}
                  </p>
                )}

                {cameraActive && (
                  <div className="overflow-hidden rounded-xl border border-[#1b4332] bg-black">
                    <video
                      ref={videoRef}
                      muted
                      playsInline
                      className="h-64 w-full object-cover"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Esito Semaforico */}
          <div className="lg:col-span-6">
            {verificaRes ? (
              <div
                className={`rounded-2xl border-2 p-8 text-center ${
                  verificaRes.valido
                    ? "border-[#1b4332] bg-[#e6f0ea]"
                    : verificaRes.stato === "IN_ATTESA"
                      ? "border-[#c77d24] bg-[#fdf4e3]"
                      : "border-[#b85d3b] bg-[#f8ebe5]"
                }`}
              >
                {verificaRes.valido ? (
                  <CheckCircle2 className="mx-auto h-14 w-14 text-[#1b4332]" />
                ) : verificaRes.stato === "IN_ATTESA" ? (
                  <ShieldAlert className="mx-auto h-14 w-14 text-[#b4690e]" />
                ) : (
                  <XCircle className="mx-auto h-14 w-14 text-[#9a4626]" />
                )}

                <h3 className="font-editorial mt-3 text-2xl font-bold text-[#1a241f]">
                  {verificaRes.valido ? "ACCESSO CONSENTITO" : "ACCESSO NON AUTORIZZATO"}
                </h3>
                <p className="mt-2 text-sm font-medium text-[#1a241f]">
                  {verificaRes.messaggio}
                </p>

                {verificaRes.nome && (
                  <div className="mt-5 rounded-xl bg-white/85 p-4 text-left text-xs text-[#4a5951]">
                    <p>
                      <strong>Operatore:</strong> {verificaRes.nome}
                    </p>
                    {verificaRes.tipo && (
                      <p className="mt-1">
                        <strong>Tipologia:</strong> {verificaRes.tipo} ({verificaRes.durata})
                      </p>
                    )}
                    {verificaRes.scadenza && (
                      <p className="mt-1">
                        <strong>Scadenza:</strong> {verificaRes.scadenza}
                      </p>
                    )}
                    {verificaRes.codice_qr && (
                      <p className="font-code mt-1">
                        <strong>Codice:</strong> {verificaRes.codice_qr}
                      </p>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="flex min-h-[280px] flex-col items-center justify-center rounded-2xl border border-[#e3ddd0] bg-white p-8 text-center">
                <ShieldCheck className="h-10 w-10 text-[#6f7d75]" />
                <p className="font-editorial mt-3 text-lg font-semibold text-[#1a241f]">
                  Pronto alla lettura al varco
                </p>
                <p className="mt-1.5 max-w-xs text-xs text-[#6f7d75]">
                  Ogni pass valido verificato registra automaticamente data, ora e varco di
                  ingresso nel log comunale <code>log_accessi_mercato</code>.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: SPORTELLO COMUNE (PROTETTO DA SUPABASE AUTH) */}
      {tab === "sportello" && (
        <div className="mt-8">
          {!isAuthenticated ? (
            <div className="mx-auto max-w-lg rounded-2xl border border-[#e3ddd0] bg-white p-8 text-center">
              <Lock className="mx-auto h-9 w-9 text-[#1b4332]" />
              <h2 className="font-editorial mt-3 text-2xl font-semibold text-[#1a241f]">
                Sportello Riservato agli Operatori Comunali
              </h2>
              <p className="mt-2 text-sm text-[#4a5951]">
                Per consultare l&apos;elenco completo dei pass, confermare i pagamenti allo
                sportello, sospendere tesserini ed esportare il registro CSV effettua
                l&apos;accesso con il tuo account autenticato.
              </p>
              <Link
                href="/login"
                className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#1b4332] px-6 py-3 text-sm font-semibold text-white hover:bg-[#2d6a4f]"
              >
                Accedi allo Sportello
              </Link>
            </div>
          ) : (
            <div className="space-y-6">
              {/* KPI Sportello */}
              <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                <div className="rounded-xl border border-[#e3ddd0] bg-white p-4">
                  <p className="text-xs text-[#6f7d75]">Pass Attivi</p>
                  <p className="font-code mt-1 text-2xl font-bold text-[#1b4332]">
                    {stats.attivi}
                  </p>
                </div>
                <div className="rounded-xl border border-[#e3ddd0] bg-white p-4">
                  <p className="text-xs text-[#6f7d75]">In attesa sportello</p>
                  <p className="font-code mt-1 text-2xl font-bold text-[#b85d3b]">
                    {stats.attesa}
                  </p>
                </div>
                <div className="rounded-xl border border-[#e3ddd0] bg-white p-4">
                  <p className="text-xs text-[#6f7d75]">Ingressi varco oggi</p>
                  <p className="font-code mt-1 text-2xl font-bold text-[#1a241f]">
                    {accessiOggi}
                  </p>
                </div>
                <div className="rounded-xl border border-[#e3ddd0] bg-white p-4">
                  <p className="text-xs text-[#6f7d75]">Totale incassato (pagati)</p>
                  <p className="font-code mt-1 text-2xl font-bold text-[#1b4332]">
                    € {stats.incasso.toFixed(2)}
                  </p>
                </div>
              </div>

              {/* Barra filtri + Export */}
              <div className="flex flex-col gap-3 rounded-xl border border-[#e3ddd0] bg-white p-4 md:flex-row md:items-center">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6f7d75]" />
                  <input
                    value={searchQ}
                    onChange={(e) => setSearchQ(e.target.value)}
                    placeholder="Cerca per azienda, codice AGH-..., email o P.IVA…"
                    className="w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] py-2 pr-3 pl-10 text-sm outline-none focus:border-[#1b4332]"
                  />
                </div>
                <select
                  value={statoFilter}
                  onChange={(e) => setStatoFilter(e.target.value)}
                  className="rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2 text-sm"
                >
                  <option value="TUTTI">Tutti gli stati</option>
                  <option value="IN_ATTESA">In Attesa</option>
                  <option value="ATTIVO">Attivi</option>
                  <option value="SOSPESO">Sospesi</option>
                  <option value="SCADUTO">Scaduti</option>
                </select>
                <button
                  type="button"
                  onClick={exportPassCsv}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#1b4332] px-4 py-2 text-xs font-semibold text-[#1b4332] hover:bg-[#e6f0ea]"
                >
                  <Download className="h-3.5 w-3.5" /> Esporta Registro CSV
                </button>
              </div>

              {/* Tabella Registro Pass */}
              <div className="overflow-hidden rounded-2xl border border-[#e3ddd0] bg-white">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#f2ede2] text-xs font-semibold text-[#4a5951] uppercase">
                      <tr>
                        <th className="px-4 py-3">Codice QR</th>
                        <th className="px-4 py-3">Operatore</th>
                        <th className="px-4 py-3">Pass / Tariffa</th>
                        <th className="px-4 py-3">Scadenza</th>
                        <th className="px-4 py-3">Stato</th>
                        <th className="px-4 py-3 text-right">Azioni Sportello</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#eee8dc]">
                      {filteredPass.length === 0 ? (
                        <tr>
                          <td
                            colSpan={6}
                            className="px-4 py-8 text-center text-sm text-[#6f7d75]"
                          >
                            Nessun pass trovato.
                          </td>
                        </tr>
                      ) : (
                        filteredPass.map((p) => (
                          <tr key={p.id} className="hover:bg-[#faf8f4]">
                            <td className="font-code px-4 py-3 text-xs font-semibold text-[#1a241f]">
                              {p.codice_qr}
                            </td>
                            <td className="px-4 py-3">
                              <p className="font-semibold text-[#1a241f]">{p.nome_operatore}</p>
                              <p className="text-xs text-[#6f7d75]">
                                {p.email_operatore}
                                {p.tax_code ? ` · ${p.tax_code}` : ""}
                              </p>
                            </td>
                            <td className="px-4 py-3 text-xs text-[#4a5951]">
                              <strong>{p.tipo}</strong> · {p.durata}
                              <span className="font-code block text-[#1b4332]">
                                € {Number(p.prezzo || 0).toFixed(2)}
                              </span>
                            </td>
                            <td className="font-code px-4 py-3 text-xs text-[#4a5951]">
                              {p.data_scadenza
                                ? new Date(p.data_scadenza).toLocaleDateString("it-IT")
                                : "N/D"}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                                  p.stato === "ATTIVO"
                                    ? "bg-[#e6f0ea] text-[#1b4332]"
                                    : p.stato === "IN_ATTESA"
                                      ? "bg-[#fdf4e3] text-[#9a6700]"
                                      : "bg-[#f8ebe5] text-[#9a4626]"
                                }`}
                              >
                                {p.stato}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="inline-flex gap-1.5">
                                {p.stato !== "ATTIVO" && (
                                  <button
                                    type="button"
                                    disabled={updatingQr === p.codice_qr}
                                    onClick={() => updatePassStatus(p.codice_qr, "ATTIVA")}
                                    className="rounded bg-[#1b4332] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#2d6a4f] disabled:opacity-40"
                                  >
                                    Attiva
                                  </button>
                                )}
                                {p.stato === "ATTIVO" && (
                                  <button
                                    type="button"
                                    disabled={updatingQr === p.codice_qr}
                                    onClick={() => updatePassStatus(p.codice_qr, "SOSPENDI")}
                                    className="rounded border border-[#b85d3b] px-2.5 py-1 text-xs font-semibold text-[#9a4626] hover:bg-[#f8ebe5] disabled:opacity-40"
                                  >
                                    Sospendi
                                  </button>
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
            </div>
          )}
        </div>
      )}
    </div>
  );
}
