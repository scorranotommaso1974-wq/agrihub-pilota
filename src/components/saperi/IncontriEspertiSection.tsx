"use client";

import { useState } from "react";
import {
  Users,
  Calendar,
  Send,
  CheckCircle2,
  Loader2,
  GraduationCap,
} from "lucide-react";

const ESPERTI = [
  {
    area: "Agronomo & Gestione Suolo / Irrigazione",
    ruolo: "Consulenza agronomica, terra rossa, risparmio idrico e difesa sostenibile",
    badge: "Campo & Suolo",
  },
  {
    area: "Maestro Potatore & Ulivi / Frutteti",
    ruolo: "Potatura tradizionale, innesti, recupero post-Xylella e varietà storiche",
    badge: "Mestiere Antico",
  },
  {
    area: "Floricoltura & Serre (Garofani di Taviano)",
    ruolo: "Gestione serre, umidità, scirocco e filiera del fiore reciso",
    badge: "Città dei Fiori",
  },
  {
    area: "Trasformazione Artigianale & Filiera Corta",
    ruolo: "Confetture, etichettatura, tracciabilità QR e vendita B2B ai ristoranti",
    badge: "Filiera & Valore",
  },
  {
    area: "Tutor Digitale Agri-Hub & Mercati",
    ruolo: "Supporto pratico per attivare la vetrina su /aziende, Pass Mercati e lotti QR",
    badge: "Digitale",
  },
];

export function IncontriEspertiSection() {
  const [espertoArea, setEspertoArea] = useState(ESPERTI[0].area);
  const [nome, setNome] = useState("");
  const [azienda, setAzienda] = useState("");
  const [email, setEmail] = useState("");
  const [modalita, setModalita] = useState("In presenza a Taviano");
  const [dataPreferita, setDataPreferita] = useState("");
  const [argomento, setArgomento] = useState("");
  const [loading, setLoading] = useState(false);
  const [esito, setEsito] = useState<{ ok: boolean; text: string } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setEsito(null);
    try {
      const res = await fetch("/api/incontri", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          esperto_area: espertoArea,
          nome_richiedente: nome,
          azienda_o_scuola: azienda,
          email_contatto: email,
          modalita,
          data_preferita: dataPreferita,
          argomento,
        }),
      });
      const json = await res.json();
      if (res.ok && json.ok) {
        setEsito({ ok: true, text: json.message });
        setNome("");
        setAzienda("");
        setEmail("");
        setDataPreferita("");
        setArgomento("");
      } else {
        setEsito({
          ok: false,
          text: json.error || "Controlla i campi e riprova.",
        });
      }
    } catch {
      setEsito({ ok: false, text: "Errore di connessione." });
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      id="incontri-esperti"
      className="mx-auto max-w-7xl px-5 pb-16 sm:px-8"
    >
      <div className="rounded-3xl border border-[#d6e4dc] bg-white p-6 sm:p-8">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 text-xs font-bold tracking-widest text-[#1b4332] uppercase">
            <GraduationCap className="h-4 w-4" />
            <span>Sportello Passaggio Generazionale · Suggerito dagli Studenti</span>
          </div>
          <h2 className="font-editorial mt-2 text-2xl font-semibold text-[#1a241f] sm:text-3xl">
            Organizza un Incontro con un Esperto del Mestiere
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#4a5951]">
            Vuoi confrontarti dal vivo o online con un agronomo, un maestro
            potatore, un floricoltore o un tutor digitale di Taviano? Scegli
            l&apos;area di interesse e proponi un incontro per la tua azienda o
            classe.
          </p>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {ESPERTI.map((esp) => {
            const active = espertoArea === esp.area;
            return (
              <button
                key={esp.area}
                type="button"
                onClick={() => setEspertoArea(esp.area)}
                className={`rounded-2xl border p-4 text-left transition-colors ${
                  active
                    ? "border-[#1b4332] bg-[#eef6f1]"
                    : "border-[#e3ddd0] bg-[#faf8f4] hover:border-[#b7cbbd]"
                }`}
              >
                <span className="inline-block rounded-full bg-[#1b4332]/10 px-2.5 py-0.5 text-[10px] font-bold text-[#1b4332] uppercase">
                  {esp.badge}
                </span>
                <p className="mt-2 text-xs font-bold text-[#1a241f]">
                  {esp.area}
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-[#4a5951]">
                  {esp.ruolo}
                </p>
              </button>
            );
          })}
        </div>

        <form
          onSubmit={handleSubmit}
          className="mt-6 grid gap-4 rounded-2xl border border-[#e3ddd0] bg-[#faf8f4] p-5 md:grid-cols-2"
        >
          <label className="block text-xs font-semibold text-[#1a241f]">
            Nome referente o squadra *
            <input
              required
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Es. Squadra Masseria / Az. Agricola Rossi"
              className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-white px-3 py-2 text-sm"
            />
          </label>

          <label className="block text-xs font-semibold text-[#1a241f]">
            Azienda, Istituto o Ente (opzionale)
            <input
              value={azienda}
              onChange={(e) => setAzienda(e.target.value)}
              placeholder="Es. ITE De Viti De Marco / Mercato Taviano"
              className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-white px-3 py-2 text-sm"
            />
          </label>

          <label className="block text-xs font-semibold text-[#1a241f]">
            Email di contatto (solo per conferma) *
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="referente@esempio.it"
              className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-white px-3 py-2 text-sm"
            />
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-[#1a241f]">
              Modalità preferita
              <select
                value={modalita}
                onChange={(e) => setModalita(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-white px-3 py-2 text-sm"
              >
                <option value="In presenza a Taviano">In presenza a Taviano</option>
                <option value="In campo / Azienda">In campo / Azienda</option>
                <option value="Videocall online">Videocall online</option>
              </select>
            </label>

            <label className="block text-xs font-semibold text-[#1a241f]">
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-[#1b4332]" />
                Data indicativa
              </span>
              <input
                type="date"
                value={dataPreferita}
                onChange={(e) => setDataPreferita(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-white px-3 py-2 text-sm"
              />
            </label>
          </div>

          <label className="block text-xs font-semibold text-[#1a241f] md:col-span-2">
            Di cosa vorresti parlare con l&apos;esperto ({espertoArea})? *
            <textarea
              required
              rows={3}
              value={argomento}
              onChange={(e) => setArgomento(e.target.value)}
              placeholder="Es. Vorremmo organizzare una dimostrazione pratica sulla potatura dell'ulivo o sulla gestione delle serre..."
              className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-white px-3 py-2 text-sm"
            />
          </label>

          {esito && (
            <div
              role="status"
              className={`rounded-xl border p-3.5 text-xs font-medium md:col-span-2 ${
                esito.ok
                  ? "border-[#1b4332] bg-[#eef6f1] text-[#1b4332]"
                  : "border-[#d8b49e] bg-[#f8ebe5] text-[#7c371d]"
              }`}
            >
              <span className="inline-flex items-center gap-2">
                {esito.ok && <CheckCircle2 className="h-4 w-4 shrink-0" />}
                <span>{esito.text}</span>
              </span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 md:col-span-2">
            <p className="inline-flex items-center gap-1.5 text-[11px] text-[#6f7d75]">
              <Users className="h-3.5 w-3.5 text-[#1b4332]" />
              <span>Servizio gratuito promosso dalla rete Agri-Hub Taviano.</span>
            </p>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1b4332] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#2d6a4f] disabled:opacity-60"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              <span>Richiedi Incontro con l&apos;Esperto</span>
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
