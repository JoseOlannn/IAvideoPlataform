import { requireOwnerApiSession } from "@/lib/auth/session";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { interpretReviewNote } from "@/lib/notes/interpreter.mjs";
import { getProjectBundle, PROJECTS_PUBLIC_ROOT } from "@/lib/projects";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const __auth = await requireOwnerApiSession();
  if (!__auth.ok) return __auth.response;
  try {
    const { id } = await context.params;
    const bundle = await getProjectBundle(id);
    if (!bundle) {
      return NextResponse.json({ error: "Proyecto no encontrado." }, { status: 404 });
    }

    const pendingNotes = bundle.review_notes.filter((n) => !n.resolved);
    if (pendingNotes.length === 0) {
      return NextResponse.json({
        appliedCount: 0,
        applied: [],
        remainingForAgent: [],
        message: "No hay notas pendientes por aplicar.",
      });
    }

    const supabase = getSupabaseServerClient();
    const applied: { noteId: string; summary: string }[] = [];
    const remainingForAgent: { noteId: string; note: string; reason: string }[] = [];
    let musicMoodChanged: string | null = null;
    const metaPatchAll: Record<string, unknown> = {};

    for (const note of pendingNotes) {
      const targetScene =
        note.scene_order !== null
          ? bundle.scenes.find((s) => s.scene_order === note.scene_order) ?? null
          : bundle.scenes[0] ?? null;

      const parsed = interpretReviewNote(note, targetScene);
      if (!parsed.applied) {
        remainingForAgent.push({
          noteId: note.id,
          note: note.note,
          reason: parsed.summary,
        });
        continue;
      }

      if (parsed.scenePatch && targetScene?.id) {
        const { error: sErr } = await supabase
          .from("scenes")
          .update(parsed.scenePatch)
          .eq("id", targetScene.id)
          .eq("project_id", id);
        if (sErr) {
          remainingForAgent.push({
            noteId: note.id,
            note: note.note,
            reason: sErr.message,
          });
          continue;
        }
      }

      if (parsed.projectMetaPatch) {
        Object.assign(metaPatchAll, parsed.projectMetaPatch);
        if (typeof parsed.projectMetaPatch.music_mood === "string") {
          musicMoodChanged = parsed.projectMetaPatch.music_mood;
        }
      }

      await supabase
        .from("review_notes")
        .update({ resolved: true })
        .eq("id", note.id)
        .eq("project_id", id);

      applied.push({ noteId: note.id, summary: parsed.summary });
    }

    if (Object.keys(metaPatchAll).length > 0) {
      const nextMeta = {
        ...(bundle.project.metadata_json ?? {}),
        ...metaPatchAll,
      };
      await supabase
        .from("projects")
        .update({ metadata_json: nextMeta })
        .eq("id", id);
    }

    if (musicMoodChanged) {
      const projectDir = path.resolve(PROJECTS_PUBLIC_ROOT, bundle.project.slug);
      const scenesFile = path.join(projectDir, "_apply_scenes.json");
      fs.writeFileSync(scenesFile, JSON.stringify(bundle.scenes), "utf8");
      try {
        spawnSync(
          "python",
          [
            "scripts/audio_engine.py",
            "--slug",
            bundle.project.slug,
            "--music-mood",
            musicMoodChanged,
            "--scenes-file",
            scenesFile,
          ],
          { cwd: process.cwd(), shell: false, encoding: "utf8", windowsHide: true, timeout: 120_000 }
        );
      } finally {
        if (fs.existsSync(scenesFile)) fs.unlinkSync(scenesFile);
      }
    }

    let nextStatus = bundle.project.status;
    if (applied.length > 0 && remainingForAgent.length === 0) {
      nextStatus = "en_revision";
      await supabase
        .from("projects")
        .update({ status: "en_revision" })
        .eq("id", id);
    }

    const refreshed = await getProjectBundle(id);
    return NextResponse.json({
      appliedCount: applied.length,
      applied,
      remainingForAgent,
      status: nextStatus,
      bundle: refreshed,
      command:
        remainingForAgent.length > 0
          ? `/corregir-video ${bundle.project.slug}`
          : null,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error interno." },
      { status: 500 }
    );
  }
}
