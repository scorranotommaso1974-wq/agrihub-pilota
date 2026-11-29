import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getAuthenticatedOperator } from "@/app/api/operatori/profilo/route";

const ALLOWED_MIMES = new Set(["image/webp", "image/jpeg", "image/png"]);
const MAX_BYTES = 1_500_000; // 1.5 MB max dopo compressione client

export async function POST(req: NextRequest) {
  const auth = await getAuthenticatedOperator();
  const sb = getSupabaseAdmin();
  if (!auth || !sb) {
    return NextResponse.json({ error: "Non autenticato." }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Nessun file immagine ricevuto." }, { status: 400 });
    }

    if (!ALLOWED_MIMES.has(file.type)) {
      return NextResponse.json(
        { error: "Formato non supportato. Usa WebP, JPG o PNG." },
        { status: 400 }
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "Immagine troppo pesante (max 1.5 MB)." },
        { status: 400 }
      );
    }

    const ext = file.type === "image/webp" ? "webp" : file.type === "image/png" ? "png" : "jpg";
    const filePath = `lotti/prod_${auth.profilo.codice_produttore}_${Date.now()}.${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    const { error: uploadError } = await sb.storage
      .from("agri.assets")
      .upload(filePath, buffer, {
        contentType: file.type,
        cacheControl: "31536000",
        upsert: false,
      });

    if (uploadError) {
      return NextResponse.json(
        { error: `Errore caricamento Storage: ${uploadError.message}` },
        { status: 500 }
      );
    }

    const { data: pub } = sb.storage.from("agri.assets").getPublicUrl(filePath);

    return NextResponse.json({
      ok: true,
      url: pub.publicUrl,
      size: file.size,
      path: filePath,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Errore upload immagine" },
      { status: 500 }
    );
  }
}
