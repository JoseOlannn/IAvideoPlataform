import { requireOwnerApiSession } from "@/lib/auth/session";
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { getProjectBundle, PROJECTS_PUBLIC_ROOT } from "@/lib/projects";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { getFormatSpec } from "@/remotion/formats";
import type {
  AspectRatio,
  MainVideoProps,
  RenderJobRecord,
  SubtitleStyle,
} from "@/types/video";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function tailText(input: string, maxChars = 4000): string {
  return input.length > maxChars ? input.slice(-maxChars) : input;
}

export async function GET(req: Request) {
  const __auth = await requireOwnerApiSession();
  if (!__auth.ok) return __auth.response;
  try {
    const { searchParams } = new URL(req.url);
    const jobId = searchParams.get("jobId");
    const projectId = searchParams.get("projectId");

    if (!jobId && !projectId) {
      return NextResponse.json(
        { error: "Debes proporcionar jobId o projectId." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseServerClient();
    let job: RenderJobRecord | null = null;

    if (jobId) {
      const { data, error } = await supabase
        .from("render_jobs")
        .select("*")
        .eq("id", jobId)
        .maybeSingle();
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      job = (data as RenderJobRecord | null) ?? null;
    } else if (projectId) {
      const { data, error } = await supabase
        .from("render_jobs")
        .select("*")
        .eq("project_id", projectId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      job = (data as RenderJobRecord | null) ?? null;
    }

    if (!job) {
      return NextResponse.json(
        { error: "Trabajo de render no encontrado." },
        { status: 404 }
      );
    }

    const { data: project } = await supabase
      .from("projects")
      .select("status, video_path")
      .eq("id", job.project_id)
      .maybeSingle();

    return NextResponse.json({
      job,
      projectStatus: project?.status ?? null,
      videoPath: project?.video_path ?? null,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error interno." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const __auth = await requireOwnerApiSession();
  if (!__auth.ok) return __auth.response;
  try {
    const body = (await req.json()) as {
      projectId?: string;
      aspectRatio?: AspectRatio;
      subtitleStyle?: SubtitleStyle;
    };
    const projectId = typeof body.projectId === "string" ? body.projectId : "";

    if (!projectId) {
      return NextResponse.json(
        { error: "Debes proporcionar projectId." },
        { status: 400 }
      );
    }

    const bundle = await getProjectBundle(projectId);
    if (!bundle) {
      return NextResponse.json(
        { error: "Proyecto no encontrado." },
        { status: 404 }
      );
    }
    if (bundle.scenes.length === 0) {
      return NextResponse.json(
        { error: "El proyecto no tiene escenas para renderizar." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseServerClient();

    const { data: activeJob } = await supabase
      .from("render_jobs")
      .select("*")
      .eq("project_id", projectId)
      .in("status", ["queued", "rendering"])
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (activeJob) {
      return NextResponse.json(
        {
          error: "Ya hay un renderizado en curso para este proyecto.",
          job: activeJob,
        },
        { status: 409 }
      );
    }

    const projectDir = path.resolve(PROJECTS_PUBLIC_ROOT, bundle.project.slug);
    if (!projectDir.startsWith(PROJECTS_PUBLIC_ROOT + path.sep)) {
      return NextResponse.json(
        { error: "Ruta de proyecto inválida." },
        { status: 400 }
      );
    }
    fs.mkdirSync(projectDir, { recursive: true });

    const requestedRatio: AspectRatio =
      body.aspectRatio === "16:9" || body.aspectRatio === "1:1" || body.aspectRatio === "9:16"
        ? body.aspectRatio
        : bundle.project.aspect_ratio ||
          (bundle.project.metadata_json?.aspect_ratio as AspectRatio | undefined) ||
          "9:16";
    const formatSuffix =
      requestedRatio === "16:9"
        ? "_16x9"
        : requestedRatio === "1:1"
          ? "_1x1"
          : "";
    const outputFileName = `final${formatSuffix}.mp4`;
    const outputRelPath = `/proyectos/${bundle.project.slug}/${outputFileName}`;
    const outputFsPath = path.join(projectDir, outputFileName);
    const propsFsPath = path.join(projectDir, `_render_props${formatSuffix}.json`);
    const remotionCliPath = path.join(
      process.cwd(),
      "node_modules",
      "@remotion",
      "cli",
      "remotion-cli.js"
    );

    if (!fs.existsSync(remotionCliPath)) {
      return NextResponse.json(
        { error: "No se encontró el CLI local de Remotion." },
        { status: 500 }
      );
    }

    const { data: insertedJob, error: insertError } = await supabase
      .from("render_jobs")
      .insert({
        project_id: projectId,
        status: "queued",
        progress: 0,
        output_path: outputRelPath,
      })
      .select("*")
      .single();

    if (insertError || !insertedJob) {
      return NextResponse.json(
        { error: insertError?.message ?? "No se pudo crear el trabajo de render." },
        { status: 500 }
      );
    }

    const aspectRatio: AspectRatio = requestedRatio;
    const formatSpec = getFormatSpec(aspectRatio);
    const subtitleStyle: SubtitleStyle =
      body.subtitleStyle ||
      bundle.project.metadata_json?.subtitle_style ||
      "viral_yellow";
    const mixFsPath = path.join(projectDir, "audio_mix.mp3");
    const chosenAudioUrl = fs.existsSync(mixFsPath)
      ? `/proyectos/${bundle.project.slug}/audio_mix.mp3`
      : bundle.project.audio_path;

    const job = insertedJob as RenderJobRecord;
    const renderProps: MainVideoProps = {
      scenes: bundle.scenes,
      audioUrl: chosenAudioUrl,
      captions: bundle.captions,
      durationInFrames: bundle.durationInFrames,
      aspectRatio,
      subtitleStyle,
    };
    fs.writeFileSync(propsFsPath, JSON.stringify(renderProps), "utf8");

    const { data: renderingJob } = await supabase
      .from("render_jobs")
      .update({ status: "rendering", progress: 5 })
      .eq("id", job.id)
      .select("*")
      .single();

    const child = spawn(
      process.execPath,
      [
        remotionCliPath,
        "render",
        "src/remotion/index.ts",
        formatSpec.compositionId,
        outputFsPath,
        `--props=${propsFsPath}`,
        "--overwrite",
      ],
      {
        cwd: process.cwd(),
        shell: false,
        windowsHide: true,
      }
    );

    let logBuffer = "";
    let lastProgress = 5;
    let lastUpdateTs = Date.now();
    let finalized = false;

    const pushProgress = (nextProgress: number) => {
      const clamped = Math.max(lastProgress, Math.min(96, Math.round(nextProgress)));
      const now = Date.now();
      if (clamped === lastProgress) return;
      if (now - lastUpdateTs < 1500 && clamped - lastProgress < 5) return;

      lastProgress = clamped;
      lastUpdateTs = now;
      void supabase
        .from("render_jobs")
        .update({ progress: clamped })
        .eq("id", job.id);
    };

    const handleOutput = (chunk: Buffer) => {
      const text = chunk.toString("utf8");
      logBuffer = tailText(logBuffer + text);

      const renderedMatch = text.match(/Rendered\s+(\d+)\s*\/\s*(\d+)/i);
      if (renderedMatch) {
        const done = Number(renderedMatch[1]);
        const total = Math.max(1, Number(renderedMatch[2]));
        pushProgress(10 + (done / total) * 75);
        return;
      }

      if (/stitching|encoding/i.test(text)) {
        pushProgress(90);
      }
    };

    child.stdout?.on("data", handleOutput);
    child.stderr?.on("data", handleOutput);

    const finalize = async (code: number | null, errMessage?: string) => {
      if (finalized) return;
      finalized = true;

      try {
        if (fs.existsSync(propsFsPath)) {
          fs.unlinkSync(propsFsPath);
        }
      } catch {
        // Limpieza best-effort
      }

      if (code === 0 && fs.existsSync(outputFsPath)) {
        // Control de calidad obligatorio (ffprobe/ffmpeg) antes de marcar "renderizado"
        let qcStatus: "passed" | "failed" = "failed";
        let qcErrorDetail = "";
        try {
          const qcRes = spawnSync(
            "python",
            [
              "scripts/qc_video.py",
              "--slug",
              bundle.project.slug,
              "--aspect-ratio",
              aspectRatio,
              "--video-path",
              outputFsPath,
            ],
            { cwd: process.cwd(), shell: false, encoding: "utf8", windowsHide: true }
          );
          if (qcRes.status === 0) {
            qcStatus = "passed";
          } else {
            qcStatus = "failed";
            qcErrorDetail = tailText(
              qcRes.stdout?.trim() || qcRes.stderr?.trim() || "QC falló con ffprobe."
            );
          }
        } catch (err) {
          qcStatus = "failed";
          qcErrorDetail = err instanceof Error ? err.message : "Error ejecutando qc_video.py";
        }

        // Compuerta QC: si falla, NO pasa el proyecto a "renderizado"
        if (qcStatus !== "passed") {
          await supabase
            .from("render_jobs")
            .update({
              status: "failed",
              progress: 95,
              output_path: outputRelPath,
              error_log: `Control de calidad (QC) falló:\n${qcErrorDetail}`,
            })
            .eq("id", job.id);
          return;
        }

        // Generar miniatura thumbnail.png (best-effort)
        const thumbFsPath = path.join(projectDir, "thumbnail.png");
        try {
          const thumbPropsPath = path.join(projectDir, "_thumb_props.json");
          fs.writeFileSync(thumbPropsPath, JSON.stringify({ ...renderProps, audioUrl: null }), "utf8");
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
            { cwd: process.cwd(), shell: false, windowsHide: true }
          );
          if (fs.existsSync(thumbPropsPath)) fs.unlinkSync(thumbPropsPath);
        } catch {
          // best-effort
        }

        const nextMeta = {
          ...(bundle.project.metadata_json ?? {}),
          aspect_ratio: aspectRatio,
          qc_status: qcStatus,
        };

        await Promise.all([
          supabase
            .from("render_jobs")
            .update({
              status: "done",
              progress: 100,
              output_path: outputRelPath,
              error_log: null,
            })
            .eq("id", job.id),
          supabase
            .from("projects")
            .update({
              status: "renderizado",
              video_path: outputRelPath,
              metadata_json: nextMeta,
            })
            .eq("id", projectId),
        ]);
      } else {
        const errorLog = tailText(
          errMessage ?? (logBuffer.trim() || `Remotion salió con código ${code}.`)
        );
        await supabase
          .from("render_jobs")
          .update({
            status: "failed",
            error_log: errorLog,
          })
          .eq("id", job.id);
      }
    };

    child.on("error", (err) => {
      void finalize(1, err.message);
    });
    child.on("close", (code) => {
      void finalize(code);
    });

    return NextResponse.json(
      { job: (renderingJob as RenderJobRecord | null) ?? job },
      { status: 202 }
    );
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error interno." },
      { status: 500 }
    );
  }
}
