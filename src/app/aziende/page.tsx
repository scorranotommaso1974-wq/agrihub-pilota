import { fetchAziendeConnesse } from "@/lib/aziende";
import { AziendeHubClient } from "@/components/aziende/AziendeHubClient";

export const dynamic = "force-dynamic";

export default async function AziendePage() {
  const { aziende, fonte } = await fetchAziendeConnesse();
  return <AziendeHubClient initialAziende={aziende} fonte={fonte} />;
}
