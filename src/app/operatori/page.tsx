import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getAuthenticatedOperator } from "@/app/api/operatori/profilo/route";
import { DashboardOperatore } from "@/components/operatori/DashboardOperatore";
import type { OperazioneDiario } from "@/types/agrihub";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Area Operatori & Produttori",
  description:
    "Pannello autenticato per gestione lotti, etichette QR, diario di campo e segnalazione scarti agricoli.",
};

export default async function OperatoriPage() {
  const auth = await getAuthenticatedOperator();
  if (!auth) {
    redirect("/login");
  }

  const sb = getSupabaseAdmin();
  const [artRes, diarioRes] = sb
    ? await Promise.all([
        sb
          .from("Articoli")
          .select("*")
          .eq("Codice Produttore", auth.profilo.codice_produttore)
          .order("Codice articolo", { ascending: false }),
        sb
          .from("diario_operazioni")
          .select("*")
          .eq("codice_produttore", auth.profilo.codice_produttore)
          .order("data_operazione", { ascending: false })
          .limit(30),
      ])
    : [{ data: [] }, { data: [] }];

  return (
    <DashboardOperatore
      profilo={auth.profilo}
      initialArticoli={(artRes.data ?? []) as never[]}
      initialDiario={(diarioRes.data ?? []) as OperazioneDiario[]}
    />
  );
}
