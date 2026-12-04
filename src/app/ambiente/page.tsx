import type { Metadata } from "next";
import { getAmbienteData } from "@/lib/data";
import { fetchMeteoTaviano } from "@/lib/meteo";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import {
  generaTestoBollettinoAI,
  valutaAllertaMeteo,
} from "@/lib/bollettino-meteo";
import { AmbienteClient } from "@/components/ambiente/AmbienteClient";
import {
  BollettinoMeteoSection,
  type BollettinoArchivioItem,
} from "@/components/ambiente/BollettinoMeteoSection";
import { CampagnaBoschiSection } from "@/components/ambiente/CampagnaBoschiSection";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Ambiente, Copernicus NDVI, Terra Libera & Meteo",
  description:
    "Mappa dei terreni recuperabili post-Xylella, indice vegetativo satellitare Copernicus Sentinel-2, bollettino meteo-agricolo AI, campagna nuovi boschi e scarti circolari.",
};

export default async function AmbientePage() {
  const [ambiente, meteo] = await Promise.all([
    getAmbienteData(),
    fetchMeteoTaviano(),
  ]);

  let archivio: BollettinoArchivioItem[] = [];
  const sb = getSupabaseAdmin();
  if (sb) {
    try {
      const { data } = await sb
        .from("bollettini_meteo")
        .select(
          "id,created_at,data_bollettino,livello_allerta,titolo_allerta,colture_target,testo_ai,email_inviate"
        )
        .order("id", { ascending: false })
        .limit(6);
      if (data) archivio = data as BollettinoArchivioItem[];
    } catch {
      // tabella opzionale finché 009_agente_meteo.sql non viene eseguito
    }
  }

  const allerta =
    meteo && meteo.giorni.length > 0 ? valutaAllertaMeteo(meteo.giorni) : null;
  let testoIniziale = archivio[0]?.testo_ai || "";
  if (!testoIniziale && meteo && allerta) {
    const gen = await generaTestoBollettinoAI(meteo, "Colture miste", allerta);
    testoIniziale = gen.testo;
  }

  return (
    <>
      <AmbienteClient {...ambiente} meteo={meteo} />
      <BollettinoMeteoSection
        meteo={meteo}
        initialAllerta={allerta}
        initialTesto={testoIniziale}
        initialArchivio={archivio}
      />
      <CampagnaBoschiSection />
    </>
  );
}
