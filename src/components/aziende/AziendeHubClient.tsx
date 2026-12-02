"use client";

import Link from "next/link";
import { useState } from "react";
import {
  hasBollinoCultivarSalentina,
  type AziendaConnessa,
} from "@/lib/aziende";
import {
  Building2,
  Globe,
  ArrowRight,
  PlusCircle,
  CheckCircle2,
  Loader2,
  MapPin,
  Sparkles,
  ExternalLink,
  Phone,
  Mail,
  Clock,
  Award,
} from "lucide-react";

const CATEGORIE = [
  "Azienda Agricola",
  "Masseria & Agriturismo",
  "Ristorazione Filiera Corta",
  "Trasformazione Artigianale",
  "Startup & Servizi Agricoli",
];

const COLORI_PRESET = [
  { hex: "#1b4332", nome: "Verde Bosco" },
  { hex: "#9a5b25", nome: "Ocra Masseria" },
  { hex: "#9b2c2c", nome: "Rosso Salento" },
  { hex: "#2d5a47", nome: "Salvia" },
  { hex: "#2c4a6e", nome: "Blu Ionio" },
  { hex: "#6b3b5c", nome: "Negramaro" },
];

function previewSlug(raw: string): string {
  return raw
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

export function AziendeHubClient({
  initialAziende,
  fonte,
}: {
  initialAziende: AziendaConnessa[];
  fonte: "supabase" | "fallback";
}) {
  const [aziende, setAziende] = useState<AziendaConnessa[]>(initialAziende);
  const [showForm, setShowForm] = useState(false);

  const [nome, setNome] = useState("");
  const [slugCustom, setSlugCustom] = useState("");
  const [categoria, setCategoria] = useState(CATEGORIE[0]);
  const [comune, setComune] = useState("Taviano (LE)");
  const [indirizzo, setIndirizzo] = useState("");
  const [telefono, setTelefono] = useState("");
  const [emailAziendale, setEmailAziendale] = useState("");
  const [orari, setOrari] = useState("");
  const [colore, setColore] = useState("#1b4332");
  const [slogan, setSlogan] = useState("");
  const [descrizione, setDescrizione] = useState("");
  const [urlWebapp, setUrlWebapp] = useState("");
  const [urlAr, setUrlAr] = useState("");
  const [cultivarTesto, setCultivarTesto] = useState(
    "Patata Sieglinde DOP, Carota di Sant'Ippazio, Cavolo Mugnulo"
  );
  const [prod1Nome, setProd1Nome] = useState("");
  const [prod1Prezzo, setProd1Prezzo] = useState("");
  const [prod2Nome, setProd2Nome] = useState("");
  const [prod2Prezzo, setProd2Prezzo] = useState("");

  const [loading, setLoading] = useState(false);
  const [esito, setEsito] = useState<{
    ok: boolean;
    testo: string;
    path?: string;
  } | null>(null);

  const slugFinale = previewSlug(slugCustom || nome) || "nome-azienda";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setEsito(null);

    const prodotti = [
      { nome: prod1Nome.trim(), prezzo: prod1Prezzo.trim(), nota: "Filiera corta" },
      { nome: prod2Nome.trim(), prezzo: prod2Prezzo.trim(), nota: "Prodotto locale" },
    ].filter((p) => p.nome.length > 0);

    try {
      const res = await fetch("/api/aziende", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nome,
          slug: slugCustom || nome,
          categoria,
          comune,
          indirizzo,
          telefono,
          email_aziendale: emailAziendale,
          orari,
          colore_brand: colore,
          slogan,
          descrizione,
          url_webapp: urlWebapp,
          url_ar_3d: urlAr,
          cultivar_testo: cultivarTesto,
          prodotti_vetrina: prodotti,
        }),
      });
      const json = await res.json();
      if (res.ok && json.ok && json.azienda) {
        const nuova = json.azienda as AziendaConnessa;
        setAziende((prev) => [
          nuova,
          ...prev.filter((a) => a.slug !== nuova.slug),
        ]);
        setEsito({
          ok: true,
          testo: json.message,
          path: json.path,
        });
      } else {
        setEsito({
          ok: false,
          testo: json.error || "Errore nel collegamento dell'azienda.",
        });
      }
    } catch {
      setEsito({ ok: false, testo: "Errore di connessione." });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
      {/* Intestazione */}
      <header className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
        <div className="max-w-3xl">
          <p className="text-xs font-bold tracking-widest text-[#1b4332] uppercase">
            Rete Multi-Azienda · Prototipi Dinamici & Imprese Locali
          </p>
          <h1 className="font-editorial mt-2 text-3xl font-semibold text-[#1a241f] sm:text-4xl">
            Hub Aziende & Applicativi Connessi
          </h1>
          <p className="mt-3 text-base leading-relaxed text-[#4a5951]">
            Ogni impresa agricola, masseria o startup studentesca collegata ad
            Agri-Hub ottiene una <strong>vetrina web dinamica dedicata</strong> (
            <code>/aziende/nome-azienda</code>), il proprio{" "}
            <strong>QR Code</strong> e l&apos;aggancio diretto al proprio
            applicativo gestionale (Google Apps Script, sito web o stand 3D/AR).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/canvas"
            className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-[#1b4332] bg-[#eef6f1] px-4 py-3 text-sm font-semibold text-[#1b4332] hover:bg-[#e1efe6]"
          >
            <Sparkles className="h-4 w-4" />
            <span>Business Model Canvas AI</span>
          </Link>
          <button
            type="button"
            onClick={() => {
              setShowForm((v) => !v);
              setEsito(null);
            }}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#1b4332] px-5 py-3 text-sm font-semibold text-white hover:bg-[#2d6a4f]"
          >
            <PlusCircle className="h-4 w-4" />
            <span>
              {showForm ? "Chiudi modulo" : "Collega la tua Azienda / Web App"}
            </span>
          </button>
        </div>
      </header>

      {/* Nota tecnica sottodomini */}
      <section className="mt-6 rounded-2xl border border-[#d9d1c2] bg-[#f2ede2] p-4 text-xs leading-relaxed text-[#4a5951]">
        <strong className="text-[#1a241f]">
          Architettura pronta per i sottodomini:
        </strong>{" "}
        su Vercel gratuito ogni impresa è raggiungibile subito su{" "}
        <code>agrihub-pilota.vercel.app/aziende/&lt;slug&gt;</code>; collegando
        in futuro un dominio personalizzato (es. <code>agrihubtaviano.it</code>),
        le stesse pagine diventano automaticamente veri sottodomini (
        <code>pizzeria-freddy.agrihubtaviano.it</code>) senza riscrivere nulla.
      </section>

      {/* Form Collega / Aggiorna Azienda */}
      {showForm && (
        <section
          id="collega"
          className="mt-8 rounded-2xl border-2 border-[#1b4332] bg-white p-6 sm:p-8"
        >
          <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-[#1b4332] uppercase">
            <Sparkles className="h-4 w-4" />
            <span>Crea o aggiorna la tua pagina aziendale dinamica</span>
          </div>
          <h2 className="font-editorial mt-1 text-2xl font-semibold text-[#1a241f]">
            Collega la tua Web App (Google Apps Script o Sito) ad Agri-Hub
          </h2>
          <p className="mt-1 text-xs text-[#4a5951]">
            Usa lo stesso <strong>slug</strong> di un&apos;azienda esistente se
            vuoi aggiornarne i link e i prodotti. Non inserire dati personali
            sensibili.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 grid gap-4 md:grid-cols-2">
            <label className="block text-xs font-semibold text-[#1a241f]">
              Nome Azienda / Squadra *
              <input
                required
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Es. Pizzeria Freddy Salento"
                className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2 text-sm"
              />
            </label>

            <label className="block text-xs font-semibold text-[#1a241f]">
              Indirizzo dedicato (slug)
              <input
                value={slugCustom}
                onChange={(e) => setSlugCustom(e.target.value)}
                placeholder={slugFinale}
                className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2 font-mono text-sm"
              />
              <span className="mt-1 block text-[11px] font-normal text-[#1b4332]">
                URL: <code>/aziende/{slugFinale}</code>
              </span>
            </label>

            <label className="block text-xs font-semibold text-[#1a241f]">
              Categoria
              <select
                value={categoria}
                onChange={(e) => setCategoria(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2 text-sm"
              >
                {CATEGORIE.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-xs font-semibold text-[#1a241f]">
              Comune / Sede
              <input
                value={comune}
                onChange={(e) => setComune(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2 text-sm"
              />
            </label>

            <label className="block text-xs font-semibold text-[#1a241f]">
              Indirizzo sede aziendale (opzionale)
              <input
                value={indirizzo}
                onChange={(e) => setIndirizzo(e.target.value)}
                placeholder="Es. SP 55 Taviano – Gallipoli, Km 2"
                className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2 text-sm"
              />
            </label>

            <label className="block text-xs font-semibold text-[#1a241f]">
              Telefono / WhatsApp aziendale (opzionale)
              <input
                value={telefono}
                onChange={(e) => setTelefono(e.target.value)}
                placeholder="Es. +39 0833 910101 (solo recapito impresa)"
                className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2 text-sm"
              />
            </label>

            <label className="block text-xs font-semibold text-[#1a241f]">
              Email aziendale (opzionale)
              <input
                type="email"
                value={emailAziendale}
                onChange={(e) => setEmailAziendale(e.target.value)}
                placeholder="Es. info@miaazienda.it"
                className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2 text-sm"
              />
            </label>

            <label className="block text-xs font-semibold text-[#1a241f]">
              Orari di apertura / ritiro (opzionale)
              <input
                value={orari}
                onChange={(e) => setOrari(e.target.value)}
                placeholder="Es. Lun–Sab 07:00–13:00"
                className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2 text-sm"
              />
            </label>

            <label className="block text-xs font-semibold text-[#1a241f] md:col-span-2">
              Link Applicativo Web (Google Apps Script `/exec` o Sito Vercel — https://)
              <input
                type="url"
                value={urlWebapp}
                onChange={(e) => setUrlWebapp(e.target.value)}
                placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2 font-mono text-xs"
              />
              <span className="mt-1 block text-[11px] font-normal text-[#6f7d75]">
                Se incolli l&apos;URL della tua Web App Google Apps Script, verrà
                integrata direttamente dentro la tua pagina aziendale su Agri-Hub!
              </span>
            </label>

            <label className="block text-xs font-semibold text-[#1a241f]">
              Link Stand 3D / AR (opzionale — CoSpaces / ThingLink)
              <input
                type="url"
                value={urlAr}
                onChange={(e) => setUrlAr(e.target.value)}
                placeholder="https://..."
                className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2 text-xs"
              />
            </label>

            <div>
              <span className="block text-xs font-semibold text-[#1a241f]">
                Colore Identità Brand
              </span>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {COLORI_PRESET.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    onClick={() => setColore(c.hex)}
                    title={c.nome}
                    className={`h-8 w-8 rounded-full border-2 ${
                      colore === c.hex
                        ? "border-[#1a241f] scale-110"
                        : "border-white"
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
                <input
                  type="color"
                  value={colore}
                  onChange={(e) => setColore(e.target.value)}
                  aria-label="Scegli colore personalizzato"
                  className="h-8 w-10 cursor-pointer rounded border border-[#e3ddd0]"
                />
              </div>
            </div>

            <label className="block text-xs font-semibold text-[#1a241f] md:col-span-2">
              Slogan / Proposta di Valore
              <input
                value={slogan}
                onChange={(e) => setSlogan(e.target.value)}
                placeholder="Es. Ortaggi biologici e cultivar antiche dal campo al mercato"
                className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2 text-sm"
              />
            </label>

            <label className="block text-xs font-semibold text-[#1a241f] md:col-span-2">
              Descrizione dell&apos;impresa e dei servizi offerti
              <textarea
                rows={3}
                value={descrizione}
                onChange={(e) => setDescrizione(e.target.value)}
                placeholder="Racconta cosa produce la tua azienda e come usa il digitale..."
                className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2 text-sm"
              />
            </label>

            <label className="block text-xs font-semibold text-[#1a241f] md:col-span-2">
              Cultivar Made in Salento (separate da virgola)
              <input
                value={cultivarTesto}
                onChange={(e) => setCultivarTesto(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3 py-2 text-sm"
              />
            </label>

            {/* 2 Prodotti in vetrina rapidi */}
            <div className="grid gap-3 rounded-xl bg-[#faf8f4] p-4 md:col-span-2 sm:grid-cols-2">
              <div className="space-y-2">
                <p className="text-[11px] font-bold text-[#6f7d75] uppercase">
                  Prodotto in Vetrina 1 (opzionale)
                </p>
                <input
                  value={prod1Nome}
                  onChange={(e) => setProd1Nome(e.target.value)}
                  placeholder="Nome prodotto (es. Cassetta Carota Sant'Ippazio)"
                  className="w-full rounded-lg border border-[#e3ddd0] bg-white px-3 py-2 text-xs"
                />
                <input
                  value={prod1Prezzo}
                  onChange={(e) => setProd1Prezzo(e.target.value)}
                  placeholder="Prezzo (es. 18,00 €)"
                  className="w-full rounded-lg border border-[#e3ddd0] bg-white px-3 py-2 text-xs"
                />
              </div>
              <div className="space-y-2">
                <p className="text-[11px] font-bold text-[#6f7d75] uppercase">
                  Prodotto in Vetrina 2 (opzionale)
                </p>
                <input
                  value={prod2Nome}
                  onChange={(e) => setProd2Nome(e.target.value)}
                  placeholder="Nome prodotto (es. Heritage Box)"
                  className="w-full rounded-lg border border-[#e3ddd0] bg-white px-3 py-2 text-xs"
                />
                <input
                  value={prod2Prezzo}
                  onChange={(e) => setProd2Prezzo(e.target.value)}
                  placeholder="Prezzo (es. 25,00 €)"
                  className="w-full rounded-lg border border-[#e3ddd0] bg-white px-3 py-2 text-xs"
                />
              </div>
            </div>

            {esito && (
              <div
                role="status"
                className={`rounded-xl border p-4 text-xs font-medium md:col-span-2 ${
                  esito.ok
                    ? "border-[#1b4332] bg-[#eef6f1] text-[#1b4332]"
                    : "border-[#d8b49e] bg-[#f8ebe5] text-[#7c371d]"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2">
                    {esito.ok && <CheckCircle2 className="h-4 w-4" />}
                    <span>{esito.testo}</span>
                  </span>
                  {esito.path && (
                    <Link
                      href={esito.path}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#1b4332] px-3 py-1.5 text-xs font-bold text-white"
                    >
                      <span>Apri la tua pagina</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  )}
                </div>
              </div>
            )}

            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-xl bg-[#1b4332] px-6 py-3 text-sm font-semibold text-white hover:bg-[#2d6a4f] disabled:opacity-60"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Globe className="h-4 w-4" />
                )}
                <span>Collega ad Agri-Hub & Crea URL dedicato</span>
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Griglia Imprese Connesse */}
      <section className="mt-10">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-editorial text-2xl font-semibold text-[#1a241f]">
            Imprese & Vetrine Dinamiche Collegate ({aziende.length})
          </h2>
          <span className="text-xs text-[#6f7d75]">
            {fonte === "supabase"
              ? "Sincronizzato in tempo reale con Supabase"
              : "Imprese pilota (esegui 006_aziende_hub.sql per attivare il salvataggio)"}
          </span>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {aziende.map((az) => (
            <article
              key={az.slug}
              className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[#e3ddd0] bg-white"
            >
              <div>
                <div
                  className="p-5 text-white"
                  style={{ backgroundColor: az.colore_brand || "#1b4332" }}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-bold tracking-wider uppercase opacity-90">
                    <span>{az.categoria}</span>
                    {az.url_webapp ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5">
                        <ExternalLink className="h-3 w-3" />
                        Web App Live
                      </span>
                    ) : (
                      <span className="rounded-full bg-white/15 px-2.5 py-0.5">
                        Vetrina Pilota
                      </span>
                    )}
                  </div>
                  {hasBollinoCultivarSalentina(az) && (
                    <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-[#e2b96f] px-2.5 py-0.5 text-[10px] font-bold text-[#1a241f]">
                      <Award className="h-3 w-3" />
                      100% Cultivar Salentina
                    </span>
                  )}
                  <h3 className="font-editorial mt-2 text-xl font-semibold">
                    {az.nome}
                  </h3>
                  <p className="mt-1 inline-flex items-center gap-1 text-xs opacity-85">
                    <MapPin className="h-3.5 w-3.5" />
                    {az.comune}
                  </p>
                </div>

                <div className="p-5">
                  {az.slogan && (
                    <p className="text-sm font-semibold text-[#1a241f]">
                      {az.slogan}
                    </p>
                  )}
                  <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-[#4a5951]">
                    {az.descrizione}
                  </p>

                  {(az.indirizzo || az.telefono || az.email_aziendale || az.orari) && (
                    <div className="mt-3 space-y-1.5 rounded-xl border border-[#efeae0] bg-[#faf8f4] p-3 text-[11px] text-[#4a5951]">
                      {az.indirizzo && (
                        <p className="flex items-start gap-1.5">
                          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1b4332]" />
                          <span>{az.indirizzo}</span>
                        </p>
                      )}
                      {az.telefono && (
                        <p className="flex items-center gap-1.5">
                          <Phone className="h-3.5 w-3.5 shrink-0 text-[#1b4332]" />
                          <span className="font-mono">{az.telefono}</span>
                        </p>
                      )}
                      {az.email_aziendale && (
                        <p className="flex items-center gap-1.5">
                          <Mail className="h-3.5 w-3.5 shrink-0 text-[#1b4332]" />
                          <span className="truncate">{az.email_aziendale}</span>
                        </p>
                      )}
                      {az.orari && (
                        <p className="flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5 shrink-0 text-[#1b4332]" />
                          <span>{az.orari}</span>
                        </p>
                      )}
                    </div>
                  )}

                  {az.cultivar_chiave.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {az.cultivar_chiave.slice(0, 3).map((c) => (
                        <span
                          key={c}
                          className="rounded-md bg-[#f2ede2] px-2 py-0.5 text-[11px] font-semibold text-[#1b4332]"
                        >
                          {c}
                        </span>
                      ))}
                    </div>
                  )}

                  <p className="mt-4 rounded-lg bg-[#faf8f4] px-3 py-1.5 font-mono text-[11px] text-[#4a5951]">
                    /aziende/{az.slug}
                  </p>
                </div>
              </div>

              <div className="border-t border-[#efeae0] px-5 py-4">
                <Link
                  href={`/aziende/${az.slug}`}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1b4332] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#2d6a4f]"
                >
                  <Building2 className="h-4 w-4" />
                  <span>Apri Vetrina & Applicativo</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
