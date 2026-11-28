import type { MeteoGiorno, MeteoResponse } from "@/types/agrihub";

const TAVIANO_LAT = 40.0333;
const TAVIANO_LNG = 18.0667;

const WEATHER_DESC: Record<number, string> = {
  0: "Sereno",
  1: "Prevalentemente sereno",
  2: "Parzialmente nuvoloso",
  3: "Nuvoloso",
  45: "Nebbia",
  48: "Nebbia con brina",
  51: "Pioggerella lieve",
  53: "Pioggerella moderata",
  55: "Pioggerella intensa",
  61: "Pioggia debole",
  63: "Pioggia moderata",
  65: "Pioggia intensa",
  71: "Neve lieve",
  80: "Rovesci lievi",
  81: "Rovesci moderati",
  82: "Rovesci intensi",
  95: "Temporale",
  96: "Temporale con grandine",
  99: "Temporale forte con grandine",
};

export async function fetchMeteoTaviano(): Promise<MeteoResponse | null> {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${TAVIANO_LAT}&longitude=${TAVIANO_LNG}` +
    `&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,windspeed_10m_max,relative_humidity_2m_max,weathercode,uv_index_max` +
    `&forecast_days=3&timezone=Europe%2FRome&windspeed_unit=ms`;

  try {
    const res = await fetch(url, { next: { revalidate: 1800 } });
    if (!res.ok) return null;
    const data = await res.json();
    const d = data.daily;
    if (!d || !Array.isArray(d.time)) return null;

    const giorni: MeteoGiorno[] = d.time.slice(0, 3).map((date: string, i: number) => ({
      data: date,
      tmax: Number(d.temperature_2m_max?.[i] ?? 0),
      tmin: Number(d.temperature_2m_min?.[i] ?? 0),
      pioggia_mm: Number(d.precipitation_sum?.[i] ?? 0),
      vento_max_ms: Number(d.windspeed_10m_max?.[i] ?? 0),
      umidita_max: Number(d.relative_humidity_2m_max?.[i] ?? 0),
      uv_index: Number(d.uv_index_max?.[i] ?? 0),
      descrizione: WEATHER_DESC[Number(d.weathercode?.[i])] || "Variabile",
      rischio_gelo: Number(d.temperature_2m_min?.[i] ?? 10) <= 2,
      rischio_vento: Number(d.windspeed_10m_max?.[i] ?? 0) >= 5,
      rischio_pioggia: Number(d.precipitation_sum?.[i] ?? 0) >= 10,
      rischio_caldo: Number(d.temperature_2m_max?.[i] ?? 20) >= 35,
    }));

    return {
      localita: "Taviano (LE) — Basso Salento",
      aggiornato: new Date().toISOString(),
      giorni,
    };
  } catch {
    return null;
  }
}
