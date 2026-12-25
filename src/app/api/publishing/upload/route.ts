import { requireOwnerApiSession } from "@/lib/auth/session";
import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { PROJECTS_PUBLIC_ROOT } from "@/lib/projects";
import {
  assertPublishingAuthorized,
  getAllPlatformsReadiness,
  uploadVideoToYouTube,
} from "@/lib/publishing/platforms";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const __auth = await requireOwnerApiSession();
  if (!__auth.ok) return __auth.response;
  try {
    const body = (await req.json()) as { publishingRecordId?: string };
    const recordId =
      typeof body.publishingRecordId === "string" ? body.publishingRecordId : "";

    if (!recordId) {
      return NextResponse.json(
        { error: "publishingRecordId es obligatorio." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseServerClient();
    const { data: record, error: recError } = await supabase
      .from("publishing_records")
      .select("*")
      .eq("id", recordId)
      .maybeSingle();

    if (recError) {
      return NextResponse.json({ error: recError.message }, { status: 500 });
    }
    if (!record) {
      return NextResponse.json(
        { error: "Registro de publicación no encontrado." },
        { status: 404 }
      );
    }

    // Guardia de autorización explícita
    try {
      assertPublishingAuthorized(record, { auto_publish_enabled: false });
    } catch (authError) {
      return NextResponse.json(
        {
          error: authError instanceof Error ? authError.message : "No autorizado.",
        },
        { status: 403 }
      );
    }

    const readiness = getAllPlatformsReadiness().find(
      (p) => p.platform === record.platform
    );
    if (!readiness || !readiness.configured) {
      return NextResponse.json(
        {
          error: `Publicación real no disponible: faltan credenciales OAuth oficiales para ${record.platform}.`,
          missingEnvVars: readiness?.missingEnvVars ?? [],
          developerPortalUrl: readiness?.developerPortalUrl ?? null,
        },
        { status: 412 }
      );
    }

    const { data: project } = await supabase
      .from("projects")
      .select("id, slug, video_path")
      .eq("id", record.project_id)
      .maybeSingle();

    if (!project?.slug) {
      return NextResponse.json(
        { error: "Proyecto asociado no encontrado." },
        { status: 404 }
      );
    }

    const videoFilePath = path.resolve(PROJECTS_PUBLIC_ROOT, project.slug, "final.mp4");
    if (!fs.existsSync(videoFilePath)) {
      return NextResponse.json(
        { error: `No existe ${project.slug}/final.mp4. Renderiza el video primero.` },
        { status: 400 }
      );
    }

    const { data: account } = await supabase
      .from("platform_accounts")
      .select("*")
      .eq("platform", record.platform)
      .eq("status", "connected")
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!account?.access_token_encrypted) {
      return NextResponse.json(
        {
          error: `Conecta primero una cuenta oficial de ${readiness.label} mediante OAuth.`,
        },
        { status: 412 }
      );
    }

    if (record.platform !== "youtube") {
      return NextResponse.json(
        {
          error: `La subida directa para ${readiness.label} requiere revisión de app aprobada en el portal oficial. Usa el paquete de publicación exportado mientras se aprueba.`,
        },
        { status: 501 }
      );
    }

    await supabase
      .from("publishing_records")
      .update({ status: "uploading", error_log: null })
      .eq("id", recordId);

    const uploaded = await uploadVideoToYouTube({
      accessToken: String(account.access_token_encrypted),
      videoFilePath,
      title: String(record.title),
      description: String(record.description ?? ""),
      tags: Array.isArray(record.hashtags) ? record.hashtags.map(String) : [],
      privacyStatus: "private",
    });

    const { data: updated } = await supabase
      .from("publishing_records")
      .update({
        status: "published",
        published_at: new Date().toISOString(),
        external_post_id: uploaded.externalPostId,
        external_url: uploaded.externalUrl,
      })
      .eq("id", recordId)
      .select("*")
      .single();

    return NextResponse.json({ record: updated });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error interno." },
      { status: 500 }
    );
  }
}
