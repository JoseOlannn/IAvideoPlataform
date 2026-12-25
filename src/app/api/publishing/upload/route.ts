import { NextResponse } from "next/server";
import { requireOwnerApiSession } from "@/lib/auth/session";
import {
  assertPublishingAuthorized,
  fetchTikTokPublishStatus,
  getAllPlatformsReadiness,
  getValidTikTokAccountToken,
  loadProjectVideoBuffer,
  uploadVideoToTikTok,
  uploadVideoToYouTube,
} from "@/lib/publishing/platforms";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

type UploadRequestBody = {
  publishingRecordId?: string;
  tiktokMode?: "inbox" | "direct";
  privacyLevel?: string;
  disableComment?: boolean;
  disableDuet?: boolean;
  disableStitch?: boolean;
  brandContentToggle?: boolean;
  brandOrganicToggle?: boolean;
};

export async function POST(req: Request) {
  const __auth = await requireOwnerApiSession();
  if (!__auth.ok) return __auth.response;

  let recordId = "";
  try {
    const body = (await req.json()) as UploadRequestBody;
    recordId =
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

    let loadedVideo: { buffer: Buffer; source: "local" | "cloud"; byteLength: number };
    try {
      loadedVideo = await loadProjectVideoBuffer({
        slug: String(project.slug),
        video_path: typeof project.video_path === "string" ? project.video_path : null,
      });
    } catch (videoErr) {
      return NextResponse.json(
        {
          error:
            videoErr instanceof Error
              ? videoErr.message
              : "No se pudo cargar el MP4 del proyecto.",
        },
        { status: 400 }
      );
    }

    if (record.platform === "tiktok") {
      const tiktokMode: "inbox" | "direct" =
        body.tiktokMode === "direct" ? "direct" : "inbox";
      const privacyLevel =
        typeof body.privacyLevel === "string" ? body.privacyLevel.trim() : "";

      if (tiktokMode === "direct" && !privacyLevel) {
        return NextResponse.json(
          {
            error:
              "Debes seleccionar un nivel de privacidad (privacyLevel) para publicación directa en TikTok.",
          },
          { status: 400 }
        );
      }

      const active = await getValidTikTokAccountToken(supabase);
      if (!active) {
        return NextResponse.json(
          {
            error: `Conecta primero una cuenta oficial de ${readiness.label} mediante OAuth.`,
          },
          { status: 412 }
        );
      }

      await supabase
        .from("publishing_records")
        .update({
          status: "uploading",
          platform_account_id: active.account.id,
          error_log: null,
        })
        .eq("id", recordId);

      const hashtags = Array.isArray(record.hashtags)
        ? record.hashtags.map(String).filter(Boolean)
        : [];
      const fullCaption = [String(record.title ?? "").trim(), hashtags.join(" ")]
        .filter(Boolean)
        .join(" ")
        .slice(0, 2200);

      try {
        const uploaded = await uploadVideoToTikTok({
          accessToken: active.accessToken,
          videoBuffer: loadedVideo.buffer,
          mode: tiktokMode,
          title: fullCaption,
          privacyLevel,
          disableComment: body.disableComment ?? true,
          disableDuet: body.disableDuet ?? true,
          disableStitch: body.disableStitch ?? true,
          brandContentToggle: Boolean(body.brandContentToggle),
          brandOrganicToggle: Boolean(body.brandOrganicToggle),
        });

        let tiktokStatus: {
          status: string;
          failReason: string | null;
          publiclyAvailablePostIds: string[];
          uploadedBytes: number | null;
        } | null = null;
        try {
          tiktokStatus = await fetchTikTokPublishStatus(
            active.accessToken,
            uploaded.publishId
          );
        } catch {
          tiktokStatus = null;
        }

        const finalStatus =
          tiktokStatus?.status === "PUBLISH_COMPLETE" ||
          tiktokStatus?.status === "SEND_TO_USER_INBOX"
            ? "published"
            : tiktokStatus?.status === "FAILED"
              ? "failed"
              : "uploading";

        const updateFields: Record<string, unknown> = {
          external_post_id: uploaded.publishId,
          status: finalStatus,
          error_log:
            finalStatus === "failed"
              ? tiktokStatus?.failReason ?? "Error reportado por TikTok"
              : null,
        };
        if (finalStatus === "published") {
          updateFields.published_at = new Date().toISOString();
        }
        if (tiktokStatus?.publiclyAvailablePostIds?.[0]) {
          updateFields.external_url = `https://www.tiktok.com/@/video/${tiktokStatus.publiclyAvailablePostIds[0]}`;
        }

        const { data: updated } = await supabase
          .from("publishing_records")
          .update(updateFields)
          .eq("id", recordId)
          .select("*")
          .single();

        return NextResponse.json({
          record: updated,
          publishId: uploaded.publishId,
          tiktokMode,
          tiktokStatus,
          videoSource: loadedVideo.source,
        });
      } catch (uploadErr) {
        const message =
          uploadErr instanceof Error ? uploadErr.message : "Error subiendo a TikTok.";
        await supabase
          .from("publishing_records")
          .update({ status: "failed", error_log: message })
          .eq("id", recordId);
        return NextResponse.json({ error: message }, { status: 502 });
      }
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
      .update({
        status: "uploading",
        platform_account_id: account.id,
        error_log: null,
      })
      .eq("id", recordId);

    const uploaded = await uploadVideoToYouTube({
      accessToken: String(account.access_token_encrypted),
      videoBuffer: loadedVideo.buffer,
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

    return NextResponse.json({ record: updated, videoSource: loadedVideo.source });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error interno." },
      { status: 500 }
    );
  }
}
