import { requireOwnerApiSession } from "@/lib/auth/session";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { buildPublishingPackage, buildSrtFromWords } from "@/lib/pipeline/core.mjs";
import { getProjectBundle, PROJECTS_PUBLIC_ROOT } from "@/lib/projects";
import { getFormatSpec } from "@/remotion/formats";
import type { AspectRatio } from "@/types/video";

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
      return NextResponse.json(
        { error: "Proyecto no encontrado." },
        { status: 404 }
      );
    }

    const { project, scenes, captions, durationInFrames } = bundle;
    const slug = project.slug;
    const projectDir = path.resolve(PROJECTS_PUBLIC_ROOT, slug);
    fs.mkdirSync(projectDir, { recursive: true });

    const aspectRatio: AspectRatio =
      project.aspect_ratio ||
      (project.metadata_json?.aspect_ratio as AspectRatio | undefined) ||
      "9:16";
    const formatSpec = getFormatSpec(aspectRatio);

    // Asegurar subtitles.srt
    const srtFsPath = path.join(projectDir, "subtitles.srt");
    if (!fs.existsSync(srtFsPath) && captions.length > 0) {
      fs.writeFileSync(srtFsPath, buildSrtFromWords(captions), "utf8");
    }

    // Generar thumbnail.png real con Remotion CLI still si falta y hay escenas
    const thumbFsPath = path.join(projectDir, "thumbnail.png");
    if (!fs.existsSync(thumbFsPath) && scenes.length > 0) {
      const remotionCliPath = path.join(
        process.cwd(),
        "node_modules",
        "@remotion",
        "cli",
        "remotion-cli.js"
      );
      const thumbPropsPath = path.join(projectDir, "_pkg_thumb_props.json");
      fs.writeFileSync(
        thumbPropsPath,
        JSON.stringify({
          scenes,
          audioUrl: null,
          captions,
          durationInFrames,
          aspectRatio,
        }),
        "utf8"
      );
      try {
        spawnSync(
          process.execPath,
          [
            remotionCliPath,
            "still",
            "src/remotion/index.ts",
            formatSpec.compositionId,
            thumbFsPath,
            "--frame=30",
            `--props=${thumbPropsPath}`,
          ],
          { cwd: process.cwd(), shell: false, windowsHide: true, timeout: 120_000 }
        );
      } finally {
        if (fs.existsSync(thumbPropsPath)) fs.unlinkSync(thumbPropsPath);
      }
    }

    const thumbnailPath = fs.existsSync(thumbFsPath)
      ? `/proyectos/${slug}/thumbnail.png`
      : null;
    const subtitlesSrtPath = fs.existsSync(srtFsPath)
      ? `/proyectos/${slug}/subtitles.srt`
      : null;
    const videoPath = project.video_path || `/proyectos/${slug}/final.mp4`;

    const publishingPackage = buildPublishingPackage({
      slug,
      title: project.metadata_json?.social_title || project.title,
      description:
        project.metadata_json?.social_description ||
        `Video narrativo sobre: ${project.topic}`,
      hashtags: Array.isArray(project.metadata_json?.hashtags)
        ? project.metadata_json.hashtags
        : ["#IAvideo", "#DatosCuriosos"],
      aspectRatio,
      videoPath,
      thumbnailPath,
      subtitlesSrtPath,
    });

    const pkgFsPath = path.join(projectDir, "publishing_package.json");
    fs.writeFileSync(pkgFsPath, JSON.stringify(publishingPackage, null, 2), "utf8");

    return NextResponse.json({
      publishingPackage,
      thumbnailPath,
      subtitlesSrtPath,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error interno." },
      { status: 500 }
    );
  }
}
