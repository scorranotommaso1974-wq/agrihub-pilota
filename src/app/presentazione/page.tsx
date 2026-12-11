import type { Metadata } from "next";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import {
  PresentazioneDemoDayClient,
  type ShowcaseItem,
} from "@/components/tour/PresentazioneDemoDayClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Presentazione Demo Day · Tour Virtuali & Sistemi Solari Agri-Hub",
  description:
    "Modalità presentazione evento a schermo intero collegata in tempo reale a Supabase per mostrare i Tour Virtuali e i Sistemi Solari creati dagli studenti.",
};

export default async function PresentazionePage() {
  const sb = getSupabaseAdmin();
  if (!sb) {
    return <PresentazioneDemoDayClient initialItems={[]} connected={false} />;
  }

  const { data } = await sb
    .from("tour_virtuali")
    .select("*")
    .eq("pubblicato", true)
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <PresentazioneDemoDayClient
      initialItems={(data as ShowcaseItem[] | null) ?? []}
      connected={true}
    />
  );
}
