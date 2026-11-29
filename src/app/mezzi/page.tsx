import type { Metadata } from "next";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { MezziClient, type MezzoAgricolo } from "@/components/mezzi/MezziClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Parco Macchine & Noleggio Condiviso (Agri-Sharing)",
  description:
    "Condivisione e noleggio giornaliero di trattori, trinciasarmenti e agevolatori di raccolta per i piccoli agricoltori di Taviano e del Salento.",
};

function getDateRange() {
  const now = new Date();
  const oggi = now.toISOString().slice(0, 10);
  const tomorrow = new Date(now.getTime() + 86400000);
  const defaultDate = tomorrow.toISOString().slice(0, 10);
  return { oggi, defaultDate };
}

export default async function MezziPage() {
  const sb = getSupabaseAdmin();
  const { oggi, defaultDate } = getDateRange();
  if (!sb) {
    return (
      <MezziClient
        connected={false}
        mezzi={[]}
        dateOccupate={[]}
        defaultDate={defaultDate}
      />
    );
  }

  const [mezziRes, prenRes] = await Promise.all([
    sb
      .from("mezzi_agricoli")
      .select("*")
      .eq("disponibile", true)
      .order("categoria", { ascending: true })
      .order("tariffa_giorno", { ascending: true }),
    sb
      .from("prenotazioni")
      .select("attrezzatura,data_prenotazione,stato")
      .gte("data_prenotazione", oggi)
      .order("data_prenotazione", { ascending: true })
      .limit(100),
  ]);

  if (mezziRes.error) {
    return (
      <MezziClient
        connected={false}
        mezzi={[]}
        dateOccupate={[]}
        defaultDate={defaultDate}
      />
    );
  }

  return (
    <MezziClient
      connected={true}
      mezzi={(mezziRes.data ?? []) as MezzoAgricolo[]}
      defaultDate={defaultDate}
      dateOccupate={
        (prenRes.data ?? []) as Array<{
          attrezzatura: string;
          data_prenotazione: string;
          stato: string;
        }>
      }
    />
  );
}
