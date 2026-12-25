import { requireOwnerApiSession } from "@/lib/auth/session";
import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { getProjectBundle, PROJECTS_PUBLIC_ROOT } from "@/lib/projects";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { deleteProjectStorageFiles } from "@/lib/supabase/storage";
import type { ProjectStatus } from "@/types/video";

const VALID_STATUSES = new Set<ProjectStatus>([
  "borrador",
  "en_revision",
  "correccion",
  "aprobado",
  "renderizado",
]);

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const __auth = await requireOwnerApiSession();
  if (!__auth.ok) return __auth.response;
  try {
    const { id } = await context.params;
    const bundle = await getProjectBundle(id);
    if (!bundle) {
      return NextResponse.json(
        { error: "Proyecto no encontrado." },
        { status: 404 }
      );
    }
    return NextResponse.json(bundle);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error interno." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const __auth = await requireOwnerApiSession();
  if (!__auth.ok) return __auth.response;
  try {
    const { id } = await context.params;
    const body = (await req.json()) as Record<string, unknown>;
    const update: Record<string, unknown> = {};

    if (body.status !== undefined) {
      if (
        typeof body.status !== "string" ||
        !VALID_STATUSES.has(body.status as ProjectStatus)
      ) {
        return NextResponse.json(
          { error: "Estado inválido." },
          { status: 400 }
        );
      }
      update.status = body.status;
    }

    if (body.script_text !== undefined) {
      if (typeof body.script_text !== "string") {
        return NextResponse.json(
          { error: "script_text debe ser texto." },
          { status: 400 }
        );
      }
      update.script_text = body.script_text;
    }

    if (body.title !== undefined) {
      if (typeof body.title !== "string" || !body.title.trim()) {
        return NextResponse.json(
          { error: "title no puede estar vacío." },
          { status: 400 }
        );
      }
      update.title = body.title.trim();
    }

    if (body.metadata_json !== undefined) {
      if (
        typeof body.metadata_json !== "object" ||
        body.metadata_json === null ||
        Array.isArray(body.metadata_json)
      ) {
        return NextResponse.json(
          { error: "metadata_json debe ser un objeto JSON." },
          { status: 400 }
        );
      }
      update.metadata_json = body.metadata_json;
    }

    if (Object.keys(update).length === 0) {
      return NextResponse.json(
        { error: "No se enviaron campos válidos para actualizar." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase
      .from("projects")
      .update(update)
      .eq("id", id)
      .select("*")
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    if (!data) {
      return NextResponse.json(
        { error: "Proyecto no encontrado." },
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

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const __auth = await requireOwnerApiSession();
  if (!__auth.ok) return __auth.response;
  try {
    const { id } = await context.params;
    const mode =
      new URL(req.url).searchParams.get("mode") === "storage"
        ? "storage"
        : "all";

    const supabase = getSupabaseServerClient();
    const { data: project, error: fetchErr } = await supabase
      .from("projects")
      .select("id, slug, metadata_json")
      .eq("id", id)
      .maybeSingle();

    if (fetchErr) {
      return NextResponse.json({ error: fetchErr.message }, { status: 500 });
    }
    if (!project) {
      return NextResponse.json(
        { error: "Proyecto no encontrado." },
        { status: 404 }
      );
    }

    const meta =
      project.metadata_json && typeof project.metadata_json === "object"
        ? (project.metadata_json as Record<string, unknown>)
        : {};
    const bucketFromMeta =
      typeof meta.storage_bucket === "string" ? meta.storage_bucket : undefined;

    const cleanup = await deleteProjectStorageFiles(
      String(project.slug),
      bucketFromMeta
    );
    let removedStorageFiles = cleanup.removedCount;
    if (bucketFromMeta && bucketFromMeta !== "iavideo-media") {
      const extra = await deleteProjectStorageFiles(
        String(project.slug),
        "iavideo-media"
      );
      removedStorageFiles += extra.removedCount;
    }

    if (mode === "storage") {
      const nextMeta: Record<string, unknown> = { ...meta };
      delete nextMeta.audio_mix_path;
      delete nextMeta.thumbnail_url;
      delete nextMeta.contact_sheet_url;
      delete nextMeta.web_size_bytes;
      delete nextMeta.storage_bucket;

      const { data: updated, error: updErr } = await supabase
        .from("projects")
        .update({
          video_path: null,
          audio_path: null,
          captions_path: null,
          thumbnail_path: null,
          subtitles_srt_path: null,
          metadata_json: nextMeta,
        })
        .eq("id", id)
        .select("*")
        .maybeSingle();

      if (updErr) {
        return NextResponse.json({ error: updErr.message }, { status: 500 });
      }
      return NextResponse.json({
        ok: true,
        mode: "storage",
        id,
        slug: project.slug,
        removedStorageFiles,
        project: updated,
      });
    }

    let removedLocalDir = false;
    try {
      const localDir = path.resolve(PROJECTS_PUBLIC_ROOT, String(project.slug));
      if (
        localDir.startsWith(PROJECTS_PUBLIC_ROOT + path.sep) &&
        fs.existsSync(localDir)
      ) {
        fs.rmSync(localDir, { recursive: true, force: true });
        removedLocalDir = true;
      }
    } catch {
      // En Vercel el filesystem es de solo lectura; ignorar de forma segura.
    }

    const { error: delErr } = await supabase
      .from("projects")
      .delete()
      .eq("id", id);

    if (delErr) {
      return NextResponse.json({ error: delErr.message }, { status: 500 });
    }

    return NextResponse.json({
      ok: true,
      mode: "all",
      id,
      slug: project.slug,
      removedStorageFiles,
      removedLocalDir,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error interno." },
      { status: 500 }
    );
  }
}
