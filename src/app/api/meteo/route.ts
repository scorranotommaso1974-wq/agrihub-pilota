import { NextResponse } from "next/server";
import { fetchMeteoTaviano } from "@/lib/meteo";

export async function GET() {
  const meteo = await fetchMeteoTaviano();
  if (!meteo) {
    return NextResponse.json(
      { error: "Servizio Open-Meteo momentaneamente non raggiungibile." },
      { status: 502 }
    );
  }
  return NextResponse.json(meteo);
}
