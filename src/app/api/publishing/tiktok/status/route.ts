import { NextResponse } from "next/server";
import { requireOwnerApiSession } from "@/lib/auth/session";
import {
  fetchTikTokPublishStatus,
  getValidTikTokAccountToken,
} from "@/lib/publishing/platforms";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function mapTikTokStatusToRecordStatus(
  tiktokStatus: string
): "published" | "failed" | "uploading" {
  if (tiktokStatus === "PUBLISH_COMPLETE" || tiktokStatus === "SEND_TO_USER_INBOX") {
    return "published";
  }
  if (tiktokStatus === "FAILED") {
    return "failed";
  }
  return "uploading";
}

export async function POST(req: Request) {
  const auth = await requireOwnerApiSession();
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json().catch(() => ({}))) as {
      publishId?: string;
      publishingRecordId?: string;
    };

    const supabase = getSupabaseServerClient();
    let publishId = typeof body.publishId === "string" ? body.publishId.trim() : "";
    const publishingRecordId =
      typeof body.publishingRecordId === "string" ? body.publishingRecordId.trim() : "";

    let existingRecord: Record<string, unknown> | null = null;
    if (publishingRecordId) {
      const { data: rec } = await supabase
        .from("publishing_records")
        .select("*")
        .eq("id", publishingRecordId)
        .maybeSingle();
      existingRecord = rec;
      if (!publishId && typeof rec?.external_post_id === "string") {
        publishId = rec.external_post_id.trim();
      }
    }

    if (!publishId) {
      return NextResponse.json(
        { error: "Falta publishId para consultar el estado en TikTok." },
        { status: 400 }
      );
    }

    const active = await getValidTikTokAccountToken(supabase);
    if (!active) {
      return NextResponse.json(
        { error: "Conecta primero tu cuenta de TikTok mediante OAuth." },
        { status: 412 }
      );
    }

    const tiktokStatus = await fetchTikTokPublishStatus(active.accessToken, publishId);
    const mappedStatus = mapTikTokStatusToRecordStatus(tiktokStatus.status);

    let updatedRecord = existingRecord;
    if (publishingRecordId && existingRecord) {
      const updatePayload: Record<string, unknown> = {
        status: mappedStatus,
        error_log: mappedStatus === "failed" ? tiktokStatus.failReason ?? "Error reportado por TikTok" : null,
      };
      if (mappedStatus === "published" && !existingRecord.published_at) {
        updatePayload.published_at = new Date().toISOString();
      }
      if (tiktokStatus.publiclyAvailablePostIds.length > 0 && !existingRecord.external_url) {
        updatePayload.external_url = `https://www.tiktok.com/@/video/${tiktokStatus.publiclyAvailablePostIds[0]}`;
      }
      const { data: updated } = await supabase
        .from("publishing_records")
        .update(updatePayload)
        .eq("id", publishingRecordId)
        .select("*")
        .single();
      if (updated) {
        updatedRecord = updated;
      }
    }

    return NextResponse.json({
      publishId,
      tiktokStatus,
      record: updatedRecord,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Error consultando estado de publicación en TikTok.",
      },
      { status: 502 }
    );
  }
}
