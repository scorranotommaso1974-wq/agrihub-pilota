import { notFound } from "next/navigation";
import { fetchAziendaBySlug } from "@/lib/aziende";
import { AziendaDetailClient } from "@/components/aziende/AziendaDetailClient";

export const dynamic = "force-dynamic";

export default async function AziendaDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const azienda = await fetchAziendaBySlug(slug);

  if (!azienda) {
    notFound();
  }

  return <AziendaDetailClient azienda={azienda} />;
}
