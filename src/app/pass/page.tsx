import type { Metadata } from "next";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getAuthenticatedOperator } from "@/app/api/operatori/profilo/route";
import { PassClient } from "@/components/pass/PassClient";
import type { PassOperatore, PassTipologia } from "@/types/agrihub";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Gestione Digitale Pass Operatori Mercati",
  description:
    "Richiesta pass QR, controllo varco e sportello comunale per gli operatori dei mercati ortofrutticolo e floricolo di Taviano.",
};

export default async function PassPage() {
  const sb = getSupabaseAdmin();
  if (!sb) {
    return (
      <PassClient
        connected={false}
        tipologie={[]}
        isAuthenticated={false}
        initialPassList={[]}
        initialAccessiOggi={0}
      />
    );
  }

  const [tipRes, auth] = await Promise.all([
    sb
      .from("pass_tipologie")
      .select("*")
      .eq("attivo", true)
      .order("tipo", { ascending: true })
      .order("durata_giorni", { ascending: true }),
    getAuthenticatedOperator(),
  ]);

  let passList: PassOperatore[] = [];
  let accessiOggi = 0;

  if (auth) {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const [pRes, aRes] = await Promise.all([
      sb
        .from("pass_operatori")
        .select("*")
        .order("id", { ascending: false })
        .limit(150),
      sb
        .from("log_accessi_mercato")
        .select("id", { count: "exact", head: true })
        .gte("timestamp_accesso", startOfDay.toISOString()),
    ]);
    passList = (pRes.data ?? []) as PassOperatore[];
    accessiOggi = aRes.count ?? 0;
  }

  return (
    <PassClient
      connected={true}
      tipologie={(tipRes.data ?? []) as PassTipologia[]}
      isAuthenticated={Boolean(auth)}
      initialPassList={passList}
      initialAccessiOggi={accessiOggi}
    />
  );
}
