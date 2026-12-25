import { requireOwnerApiSession } from "@/lib/auth/session";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { getProjectBundle, PROJECTS_PUBLIC_ROOT } from "@/lib/projects";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import type { MusicMood } from "@/types/video";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const VALID_MOODS = new Set<MusicMood>([
  "none",
  "cinematic",
  "suspense",
  "science_doc",
  "emotional",
  "energetic",
  "ambient",
]);

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const __auth = await requireOwnerApiSession();
  if (!__auth.ok) return __auth.response;
  try {
    const { id } = await context.params;
    const body = (await req.json().catch(() => ({}))) as {
      musicMood?: MusicMood;
    };
    const musicMood: MusicMood =
      body.musicMood && VALID_MOODS.has(body.musicMood)
        ? body.musicMood
        : "science_doc";

    const bundle = await getProjectBundle(id);
    if (!bundle) {
      return NextResponse.json(
        { error: "Proyecto no encontrado." },
        { status: 404 }
      );
    }

    const slug = bundle.project.slug;
    const projectDir = path.resolve(PROJECTS_PUBLIC_ROOT, slug);
    fs.mkdirSync(projectDir, { recursive: true });
    const scenesFile = path.join(projectDir, "_mix_scenes.json");
    fs.writeFileSync(scenesFile, JSON.stringify(bundle.scenes), "utf8");

    try {
      const res = spawnSync(
        "python",
        [
          "scripts/audio_engine.py",
          "--slug",
          slug,
          "--music-mood",
          musicMood,
          "--scenes-file",
          scenesFile,
        ],
        {
          cwd: process.cwd(),
          shell: false,
          encoding: "utf8",
          windowsHide: true,
          timeout: 180_000,
        }
      );

      if (res.status !== 0 && res.status !== 2) {
        return NextResponse.json(
          { error: res.stderr || res.stdout || "audio_engine.py falló." },
          { status: 500 }
        );
      }

      const audioReportPath = path.join(projectDir, "audio_report.json");
      const audioReport = fs.existsSync(audioReportPath)
        ? JSON.parse(fs.readFileSync(audioReportPath, "utf8"))
        : null;
      const audioMixPath = `/proyectos/${slug}/audio_mix.mp3`;

      const supabase = getSupabaseServerClient();
      const nextMeta = {
        ...(bundle.project.metadata_json ?? {}),
        music_mood: musicMood,
        audio_mix_path: audioMixPath,
      };
      await supabase
        .from("projects")
        .update({ metadata_json: nextMeta })
        .eq("id", id);

      return NextResponse.json({ audioMixPath, audioReport });
    } finally {
      if (fs.existsSync(scenesFile)) fs.unlinkSync(scenesFile);
    }
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error interno." },
      { status: 500 }
    );
  }
}
