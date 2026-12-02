import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { fetchAziendeConnesse, type ProdottoVetrinaAzienda } from "@/lib/aziende";

function sanitizeSlug(raw: string): string {
  return raw
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

function sanitizeHttpsUrl(raw: unknown): string {
  const s = String(raw || "").trim();
  if (!s) return "";
  try {
    const u = new URL(s);
    if (u.protocol !== "https:") return "";
    return u.toString();
  } catch {
    return "";
  }
}

function sanitizeHexColor(raw: unknown): string {
  const s = String(raw || "").trim();
  return /^#[0-9a-fA-F]{6}$/.test(s) ? s : "#1b4332";
}

function sanitizeEmail(raw: unknown): string {
  const s = String(raw || "").trim().slice(0, 120);
  if (!s) return "";
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) ? s : "";
}

export async function GET() {
  const res = await fetchAziendeConnesse();
  return NextResponse.json({ ok: true, ...res });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const nome = String(body.nome || "").trim();
    const slugInput = String(body.slug || nome);
    const slug = sanitizeSlug(slugInput);

    if (nome.length < 2 || slug.length < 3) {
      return NextResponse.json(
        {
          error:
            "Inserisci un nome azienda valido (almeno 3 caratteri per generare l'indirizzo /aziende/nome-azienda).",
        },
        { status: 400 }
      );
    }

    const rawWebapp = String(body.url_webapp || "").trim();
    const urlWebapp = sanitizeHttpsUrl(rawWebapp);
    if (rawWebapp && !urlWebapp) {
      return NextResponse.json(
        {
          error:
            "L'URL dell'applicativo web deve iniziare con https:// (es. https://script.google.com/macros/s/.../exec o https://tuo-sito.vercel.app).",
        },
        { status: 400 }
      );
    }

    const rawAr = String(body.url_ar_3d || "").trim();
    const urlAr3d = sanitizeHttpsUrl(rawAr);
    if (rawAr && !urlAr3d) {
      return NextResponse.json(
        { error: "L'URL 3D/AR deve iniziare con https://." },
        { status: 400 }
      );
    }

    const rawEmail = String(body.email_aziendale || "").trim();
    const emailAziendale = sanitizeEmail(rawEmail);
    if (rawEmail && !emailAziendale) {
      return NextResponse.json(
        { error: "Inserisci un indirizzo email aziendale valido (oppure lascialo vuoto)." },
        { status: 400 }
      );
    }

    const cultivar = String(body.cultivar_testo || "")
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s.length > 0)
      .slice(0, 8);

    const prodottiRaw = Array.isArray(body.prodotti_vetrina)
      ? body.prodotti_vetrina
      : [];
    const prodotti: ProdottoVetrinaAzienda[] = prodottiRaw
      .filter((p: unknown): p is Record<string, unknown> => Boolean(p && typeof p === "object"))
      .map((p: Record<string, unknown>) => ({
        nome: String(p.nome || "").trim().slice(0, 120),
        prezzo: String(p.prezzo || "").trim().slice(0, 30),
        nota: String(p.nota || "").trim().slice(0, 80),
      }))
      .filter((p: ProdottoVetrinaAzienda) => p.nome.length > 0)
      .slice(0, 6);

    const baseRecord = {
      slug,
      nome: nome.slice(0, 120),
      categoria: String(body.categoria || "Azienda Agricola").trim().slice(0, 60),
      slogan: String(body.slogan || "").trim().slice(0, 180),
      descrizione: String(body.descrizione || "").trim().slice(0, 1000),
      comune: String(body.comune || "Taviano (LE)").trim().slice(0, 80),
      colore_brand: sanitizeHexColor(body.colore_brand),
      url_webapp: urlWebapp,
      url_ar_3d: urlAr3d,
      cultivar_chiave: cultivar,
      prodotti_vetrina: prodotti,
      tipo_progetto: String(body.tipo_progetto || "Impresa Connessa · Laboratorio").trim().slice(0, 80),
      attiva: true,
    };

    const fullRecord = {
      ...baseRecord,
      indirizzo: String(body.indirizzo || "").trim().slice(0, 160),
      telefono: String(body.telefono || "").trim().slice(0, 40),
      email_aziendale: emailAziendale,
      orari: String(body.orari || "").trim().slice(0, 100),
    };

    const sb = getSupabaseAdmin();
    if (!sb) {
      return NextResponse.json(
        { error: "Database Supabase non configurato in questo ambiente locale." },
        { status: 503 }
      );
    }

    // Prova con i nuovi campi recapiti; se lo script 007 non è ancora stato eseguito, salva comunque i campi base
    let { data, error } = await sb
      .from("aziende_connesse")
      .upsert(fullRecord, { onConflict: "slug" })
      .select("*")
      .single();

    if (error && /column .* does not exist/i.test(error.message || "")) {
      const retry = await sb
        .from("aziende_connesse")
        .upsert(baseRecord, { onConflict: "slug" })
        .select("*")
        .single();
      data = retry.data;
      error = retry.error;
    }

    if (error) {
      return NextResponse.json(
        {
          error:
            "Tabella aziende_connesse non ancora creata: esegui supabase/006_aziende_hub.sql e 007_feedback_studenti.sql in Supabase.",
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        azienda: data,
        path: `/aziende/${slug}`,
        message: `Azienda collegata con successo! Il tuo indirizzo dedicato è /aziende/${slug}`,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Errore tecnico nel collegamento dell'azienda." },
      { status: 500 }
    );
  }
}
