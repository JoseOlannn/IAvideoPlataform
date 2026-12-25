import { requireOwnerApiSession } from "@/lib/auth/session";
import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import type { CameraMotion } from "@/types/video";

const VALID_CAMERA_MOTIONS = new Set<CameraMotion>([
  "static",
  "zoom_in",
  "zoom_out",
  "pan_left",
  "pan_right",
]);

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string; sceneId: string }> }
) {
  const __auth = await requireOwnerApiSession();
  if (!__auth.ok) return __auth.response;
  try {
    const { id, sceneId } = await context.params;
    const body = (await req.json()) as Record<string, unknown>;
    const update: Record<string, unknown> = {};

    if (body.banner_text !== undefined) {
      update.banner_text =
        body.banner_text === null || body.banner_text === ""
          ? null
          : String(body.banner_text);
    }
    if (body.speech_bubble !== undefined) {
      update.speech_bubble =
        body.speech_bubble === null || body.speech_bubble === ""
          ? null
          : String(body.speech_bubble);
    }
    if (body.background_id !== undefined) {
      if (typeof body.background_id !== "string" || !body.background_id.trim()) {
        return NextResponse.json(
          { error: "background_id inválido." },
          { status: 400 }
        );
      }
      update.background_id = body.background_id.trim();
    }
    if (body.camera_motion !== undefined) {
      if (
        typeof body.camera_motion !== "string" ||
        !VALID_CAMERA_MOTIONS.has(body.camera_motion as CameraMotion)
      ) {
        return NextResponse.json(
          { error: "camera_motion inválido." },
          { status: 400 }
        );
      }
      update.camera_motion = body.camera_motion;
    }
    if (body.start_ms !== undefined) {
      const startMs = Number(body.start_ms);
      if (!Number.isFinite(startMs) || startMs < 0) {
        return NextResponse.json(
          { error: "start_ms debe ser un número >= 0." },
          { status: 400 }
        );
      }
      update.start_ms = Math.round(startMs);
    }
    if (body.end_ms !== undefined) {
      const endMs = Number(body.end_ms);
      if (!Number.isFinite(endMs) || endMs <= 0) {
        return NextResponse.json(
          { error: "end_ms debe ser un número > 0." },
          { status: 400 }
        );
      }
      update.end_ms = Math.round(endMs);
    }
    if (body.characters_json !== undefined) {
      if (!Array.isArray(body.characters_json)) {
        return NextResponse.json(
          { error: "characters_json debe ser un arreglo." },
          { status: 400 }
        );
      }
      update.characters_json = body.characters_json;
    }
    if (body.is_approved !== undefined) {
      update.is_approved = Boolean(body.is_approved);
    }

    if (Object.keys(update).length === 0) {
      return NextResponse.json(
        { error: "No se enviaron campos válidos para actualizar." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseServerClient();

    if (update.start_ms !== undefined || update.end_ms !== undefined) {
      const { data: current, error: currentError } = await supabase
        .from("scenes")
        .select("start_ms, end_ms")
        .eq("id", sceneId)
        .eq("project_id", id)
        .maybeSingle();

      if (currentError) {
        return NextResponse.json({ error: currentError.message }, { status: 500 });
      }
      if (!current) {
        return NextResponse.json(
          { error: "Escena no encontrada." },
          { status: 404 }
        );
      }

      const nextStart =
        update.start_ms !== undefined
          ? (update.start_ms as number)
          : current.start_ms;
      const nextEnd =
        update.end_ms !== undefined ? (update.end_ms as number) : current.end_ms;
      if (nextEnd <= nextStart) {
        return NextResponse.json(
          { error: "end_ms debe ser mayor que start_ms." },
          { status: 400 }
        );
      }
    }

    const { data, error } = await supabase
      .from("scenes")
      .update(update)
      .eq("id", sceneId)
      .eq("project_id", id)
      .select("*")
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    if (!data) {
      return NextResponse.json(
        { error: "Escena no encontrada." },
        { status: 404 }
      );
    }

    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error interno." },
      { status: 500 }
    );
  }
}
