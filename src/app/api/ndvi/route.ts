import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

const SH_TOKEN_URL =
  "https://identity.dataspace.copernicus.eu/auth/realms/CDSE/protocol/openid-connect/token";
const SH_PROCESS_URL = "https://sh.dataspace.copernicus.eu/api/v1/process";

let cachedToken: { value: string; expiresAt: number } | null = null;

async function getSentinelToken(): Promise<string | null> {
  const now = Date.now();
  if (cachedToken && cachedToken.expiresAt > now) {
    return cachedToken.value;
  }

  const clientId = process.env.SH_CLIENT_ID;
  const clientSecret = process.env.SH_CLIENT_SECRET;
  if (!clientId || !clientSecret) return null;

  const body = new URLSearchParams({
    grant_type: "client_credentials",
    client_id: clientId,
    client_secret: clientSecret,
  });

  const res = await fetch(SH_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });

  if (!res.ok) return null;
  const data = await res.json();
  if (!data.access_token) return null;

  cachedToken = {
    value: data.access_token,
    expiresAt: now + 50 * 60 * 1000, // 50 minuti
  };
  return cachedToken.value;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const lat = Number(body.lat);
    const lng = Number(body.lng);
    const zoom = Math.min(Math.max(Number(body.zoom) || 0.006, 0.002), 0.03);
    const nomeArea = String(body.nome_area || "Area Taviano").slice(0, 120);

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return NextResponse.json({ error: "Coordinate non valide." }, { status: 400 });
    }

    const token = await getSentinelToken();
    if (!token) {
      return NextResponse.json(
        {
          error:
            "Credenziali Copernicus Sentinel Hub (SH_CLIENT_ID / SH_CLIENT_SECRET) non configurate sul server.",
        },
        { status: 503 }
      );
    }

    const bbox = [lng - zoom, lat - zoom, lng + zoom, lat + zoom];
    const evalscript = `//VERSION=3
function setup() {
  return { input: ["B04", "B08", "dataMask"], output: { bands: 4 } };
}
function evaluatePixel(sample) {
  var ndvi = (sample.B08 - sample.B04) / (sample.B08 + sample.B04 + 0.0001);
  var r, g, b;
  if (ndvi < 0) { r = 0.55; g = 0.55; b = 0.55; }
  else if (ndvi < 0.2) { r = 0.85; g = 0.35; b = 0.22; }
  else if (ndvi < 0.4) { r = 0.90; g = 0.76; b = 0.18; }
  else if (ndvi < 0.6) { r = 0.48; g = 0.75; b = 0.28; }
  else { r = 0.11; g = 0.45; b = 0.22; }
  return [r, g, b, sample.dataMask];
}`;

    const payload = {
      input: {
        bounds: {
          bbox,
          properties: { crs: "http://www.opengis.net/def/crs/OGC/1.3/CRS84" },
        },
        data: [
          {
            type: "sentinel-2-l2a",
            dataFilter: {
              timeRange: {
                from: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000).toISOString(),
                to: new Date().toISOString(),
              },
              maxCloudCoverage: 35,
            },
          },
        ],
      },
      output: {
        width: 512,
        height: 512,
        responses: [{ identifier: "default", format: { type: "image/png" } }],
      },
      evalscript,
    };

    const res = await fetch(SH_PROCESS_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const errText = await res.text();
      return NextResponse.json(
        { error: `Copernicus error ${res.status}: ${errText.slice(0, 200)}` },
        { status: 502 }
      );
    }

    const buffer = Buffer.from(await res.arrayBuffer());
    const imageDataUrl = `data:image/png;base64,${buffer.toString("base64")}`;

    // Registra lo storico dell'analisi in Supabase (non bloccante)
    const sb = getSupabaseAdmin();
    if (sb && body.salva !== false) {
      await sb.from("analisi_ndvi").insert({
        lat: String(lat.toFixed(5)),
        lng: String(lng.toFixed(5)),
        nome_area: nomeArea,
        data_analisi: new Date().toISOString(),
        note: "Analisi Sentinel-2 L2A da Nucleo Pilota",
      });
    }

    return NextResponse.json({
      image: imageDataUrl,
      bbox,
      lat,
      lng,
      nome_area: nomeArea,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Errore analisi NDVI" },
      { status: 500 }
    );
  }
}
