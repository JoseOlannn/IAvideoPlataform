#!/usr/bin/env node
/**
 * Runner de fábrica en 1 solo comando (Modo Eco: ahorra turnos y ~75-80% tokens).
 *
 * Uso:
 *   node scripts/produce_video.mjs --slug <slug> [--sync-cloud] [--crf 24] [--skip-render]
 *
 * Ejecuta en cadena:
 * 1. generar_voz.py (edge-tts + directivas sin leer marcas)
 * 2. compile_storyboard.mjs (si existe storyboard.compact.json)
 * 3. validate_scenes.mjs --strict-rhythm
 * 4. audio_engine.py (música por mood + 12 SFX + ducking + loudnorm)
 * 5. _project.json + _render_props.json (audio_mix.mp3) + publishing_package.json
 * 6. Sync texto/escenas a Supabase (db_helper.mjs)
 * 7. Remotion render final.mp4 + thumbnail.png (si no --skip-render)
 * 8. qc_video.py (ffprobe + contact_sheet.png)
 * 9. sync_media.mjs (opcional con --sync-cloud -> visible en Vercel!)
 */

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildPublishingPackage } from "../src/lib/pipeline/core.mjs";
import { buildProjectAssetManifest } from "../src/lib/assets/registry.mjs";
import { buildCreativeBrief } from "../src/lib/creative/brief.mjs";
import { analyzeProjectRetention } from "../src/lib/retention/analyzer.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, "..");
const PROJECTS_ROOT = path.join(PROJECT_ROOT, "public", "proyectos");

const FORMAT_COMP = {
  "9:16": "MainVideo",
  "16:9": "MainVideoLandscape",
  "1:1": "MainVideoSquare",
};

function parseFlags(argv) {
  const flags = {};
  for (let i = 0; i < argv.length; i += 1) {
    const tok = argv[i];
    if (!tok.startsWith("--")) continue;
    const key = tok.slice(2);
    const next = argv[i + 1];
    if (next === undefined || next.startsWith("--")) {
      flags[key] = true;
    } else {
      flags[key] = next;
      i += 1;
    }
  }
  return flags;
}

function run(cmd, args, label) {
  console.log(`\n▶ ${label}`);
  const res = spawnSync(cmd, args, {
    cwd: PROJECT_ROOT,
    stdio: "inherit",
    shell: process.platform === "win32" && cmd === "npx",
  });
  if (res.status !== 0) {
    throw new Error(`Etapa '${label}' falló (exit ${res.status}).`);
  }
}

function main() {
  const flags = parseFlags(process.argv.slice(2));
  const slug = flags.slug;
  if (!slug || typeof slug !== "string") {
    console.error("Uso: node scripts/produce_video.mjs --slug <slug> [--sync-cloud] [--crf 24] [--skip-render]");
    process.exit(1);
  }

  const dir = path.resolve(PROJECTS_ROOT, slug);
  const scriptPath = path.join(dir, "script.txt");
  const compactPath = path.join(dir, "storyboard.compact.json");
  const scenesPath = path.join(dir, "scenes.json");
  const tsPath = path.join(dir, "timestamps.json");

  if (!fs.existsSync(scriptPath)) {
    throw new Error(`No existe ${scriptPath}`);
  }

  const compact = fs.existsSync(compactPath)
    ? JSON.parse(fs.readFileSync(compactPath, "utf8"))
    : {};
  const videoCfgPath = path.join(dir, "video_config.json");
  const videoConfig = fs.existsSync(videoCfgPath)
    ? JSON.parse(fs.readFileSync(videoCfgPath, "utf8"))
    : null;
  const aspectRatio = videoConfig?.aspectRatio || compact.aspect_ratio || "9:16";
  const format = videoConfig?.format || compact.format || "short";
  const profile =
    compact.profile ||
    (videoConfig?.contentType === "documentary" || videoConfig?.contentType === "documentary-long"
      ? "documentary"
      : videoConfig?.contentType === "story" || videoConfig?.contentType === "story-long" || videoConfig?.contentType === "mystery"
        ? "story"
        : flags.profile
          ? String(flags.profile)
          : format === "long"
            ? "story"
            : "short");
  const mood = videoConfig?.musicMood || compact.mood || "ciencia";
  const voiceId = videoConfig?.voiceId || compact.voice || "es-MX-JorgeNeural";
  const ambient = videoConfig?.ambientBed || compact.ambient || (flags.ambient ? String(flags.ambient) : "none");
  const timelinePath = path.join(dir, "audio_timeline.json");
  const subtitleStyle = videoConfig?.subtitleStyle || compact.subtitle_style || "viral_yellow";
  const visualStylePreset = videoConfig?.visualStyle || compact.visual_style_preset || undefined;
  const showPodcastVisualizer = Boolean(
    videoConfig?.showPodcastVisualizer || compact.content_type === "podcast"
  );
  const thumbnailFormat =
    videoConfig?.thumbnailFormat ||
    (aspectRatio === "16:9" ? "1280x720" : aspectRatio === "1:1" ? "1080x1080" : "1080x1920");
  const title = videoConfig?.title || compact.title || slug;
  const topic = videoConfig?.topic || compact.topic || title;
  const crf = Number(flags.crf || 24);
  const concurrency = Number(flags.concurrency || 4);
  const useSegmented = Boolean(flags.segmented);

  const startedAtMs = Date.now();
  const stageTimingsMs = {};
  const timedRun = (cmd, args, label) => {
    const t0 = Date.now();
    run(cmd, args, label);
    stageTimingsMs[label] = Date.now() - t0;
  };

  // 0. Creative Brief 4.0
  const briefPath = path.join(dir, "creative_brief.json");
  const scriptPreview = fs.readFileSync(scriptPath, "utf8");
  const creativeBrief = buildCreativeBrief({
    slug,
    title,
    topic,
    format,
    category: compact.category || "",
    scriptText: scriptPreview,
  });
  fs.writeFileSync(briefPath, JSON.stringify(creativeBrief, null, 2), "utf8");

  // 1. Voz + directivas (Voice Performance Director)
  const voiceArgs = ["scripts/generar_voz.py", "--slug", slug, "--text-file", scriptPath, "--voice", voiceId, "--rate=+6%"];
  if (flags["allow-multi-voice"] || videoConfig?.contentType === "podcast") {
    voiceArgs.push("--allow-multi-voice");
  }
  timedRun("python", voiceArgs, "1/8 Voz edge-tts + timestamps");

  // 2. Compilar storyboard compacto si existe
  if (fs.existsSync(compactPath)) {
    timedRun("node", ["scripts/compile_storyboard.mjs", "--slug", slug], "2/8 Compilar storyboard compacto");
  }

  // 3. Validación estricta pre-render adaptativa por perfil
  timedRun(
    "node",
    ["scripts/validate_scenes.mjs", "--slug", slug, "--strict-rhythm", "--profile", profile],
    `3/8 Gate pre-render (perfil ${profile})`
  );

  // 4. Audio profesional 2.0 (9 géneros evolutivos + 12 categorías SFX estéreo + QC real)
  const audioArgs = [
    "scripts/audio_engine.py",
    "--slug",
    slug,
    "--music-mood",
    mood,
    "--ambient",
    ambient,
    "--scenes-file",
    scenesPath,
  ];
  if (fs.existsSync(timelinePath)) {
    audioArgs.push("--timeline-file", timelinePath);
  }
  timedRun("python", audioArgs, "4/8 Audio profesional 2.0 (stems + ambiente + SFX estéreo + QC)");

  // 5. Generar _project.json, _render_props.json, asset_manifest.json y publishing_package.json
  const scriptText = fs.readFileSync(scriptPath, "utf8");
  const ts = JSON.parse(fs.readFileSync(tsPath, "utf8"));
  const scenes = JSON.parse(fs.readFileSync(scenesPath, "utf8"));
  const audioReportPath = path.join(dir, "audio_report.json");
  const audioReport = fs.existsSync(audioReportPath)
    ? JSON.parse(fs.readFileSync(audioReportPath, "utf8"))
    : null;
  const assetManifest = buildProjectAssetManifest({
    slug,
    scenes,
    audioReport,
    resolution: aspectRatio === "16:9" ? "1920x1080" : aspectRatio === "1:1" ? "1080x1080" : "1080x1920",
  });
  fs.writeFileSync(path.join(dir, "asset_manifest.json"), JSON.stringify(assetManifest, null, 2), "utf8");
  const durationInFrames = Math.max(90, Math.ceil((ts.durationMs / 1000) * 30));

  const projectPayload = {
    slug,
    title,
    topic,
    format,
    aspect_ratio: aspectRatio,
    status: "en_revision",
    script_text: scriptText,
    audio_path: `/proyectos/${slug}/audio.mp3`,
    captions_path: `/proyectos/${slug}/timestamps.json`,
    video_path: `/proyectos/${slug}/final.mp4`,
    metadata_json: {
      social_title: compact.social_title || title,
      social_description: compact.social_description || `${topic} #shorts #ciencia`,
      cover_text: compact.cover_text || "",
      subtitle_style: subtitleStyle,
      music_mood: mood,
      audio_mix_path: `/proyectos/${slug}/audio_mix.mp3`,
      duration_ms: ts.durationMs,
      engine_version: "4.0-studio",
      category: creativeBrief.category,
      creative_brief: creativeBrief,
      asset_manifest: assetManifest,
    },
  };
  fs.writeFileSync(path.join(dir, "_project.json"), JSON.stringify(projectPayload, null, 2), "utf8");

  const renderProps = {
    scenes,
    audioUrl: `/proyectos/${slug}/audio_mix.mp3`,
    captions: ts.words ?? [],
    durationInFrames,
    aspectRatio,
    subtitleStyle,
    ...(visualStylePreset ? { visualStylePreset } : {}),
    ...(showPodcastVisualizer ? { showPodcastVisualizer: true } : {}),
  };
  fs.writeFileSync(path.join(dir, "_render_props.json"), JSON.stringify(renderProps, null, 2), "utf8");

  const pkg = buildPublishingPackage({
    slug,
    title: compact.social_title || title,
    description: compact.social_description || `${topic} — video educativo original generado con IAvideoPlataform ($0 en APIs).`,
    hashtags: Array.isArray(compact.tags) ? compact.tags : ["ciencia", "curiosidades", "shorts"],
    aspectRatio,
    videoPath: `/proyectos/${slug}/final.mp4`,
    thumbnailPath: `/proyectos/${slug}/thumbnail.png`,
    subtitlesSrtPath: `/proyectos/${slug}/subtitles.srt`,
  });
  fs.writeFileSync(path.join(dir, "publishing_package.json"), JSON.stringify(pkg, null, 2), "utf8");

  // 6. Sync texto y escenas a Supabase
  run("node", ["scripts/db_helper.mjs", "upsert-project", "--file", path.join(dir, "_project.json")], "5/8 Supabase upsert-project");
  run("node", ["scripts/db_helper.mjs", "replace-scenes", "--slug", slug, "--file", scenesPath], "5/8 Supabase replace-scenes");

  if (!flags["skip-render"]) {
    const comp = FORMAT_COMP[aspectRatio] || "MainVideo";
    const mp4Path = path.join(dir, "final.mp4");
    const thumbPath = path.join(dir, "thumbnail.png");
    const propsFile = path.join(dir, "_render_props.json");

    // 7. Render final optimizado (segmentado automático con checkpoints si > 95 s o --segmented)
    if (useSegmented || ts.durationMs > 95_000) {
      run(
        "node",
        [
          "scripts/render_long.mjs",
          "--slug",
          slug,
          "--composition",
          comp,
          "--chunk-frames",
          String(flags["chunk-frames"] || 1800),
          "--concurrency",
          String(concurrency),
          "--crf",
          String(crf),
          ...(flags["keep-segments"] ? ["--keep-segments"] : []),
        ],
        "6/8 Render segmentado con checkpoints (final.mp4)"
      );
    } else {
      run(
        "npx",
        [
          "remotion",
          "render",
          "src/remotion/index.ts",
          comp,
          mp4Path,
          `--props=${propsFile}`,
          "--codec=h264",
          `--crf=${crf}`,
          "--pixel-format=yuv420p",
          `--concurrency=${concurrency}`,
        ],
        "6/8 Remotion render final.mp4"
      );
    }
    // 7b. Thumbnail Studio: 3 variantes distintas en PNG (fallback a still simple si falla)
    const thumbsJsonPath = path.join(dir, "thumbnails", "thumbnails.json");
    let thumbnailsState = null;
    try {
      timedRun(
        "node",
        [
          "scripts/generate_thumbnails.mjs",
          "--slug",
          slug,
          "--format",
          thumbnailFormat,
          "--category",
          String(creativeBrief.category || "science"),
        ],
        "6b/8 Thumbnail Studio (3 variantes)"
      );
      if (fs.existsSync(thumbsJsonPath)) {
        thumbnailsState = JSON.parse(fs.readFileSync(thumbsJsonPath, "utf8"));
      }
    } catch (thumbErr) {
      console.warn(`⚠️ Thumbnail Studio fallback: ${thumbErr instanceof Error ? thumbErr.message : String(thumbErr)}`);
      run(
        "npx",
        ["remotion", "still", "src/remotion/index.ts", comp, thumbPath, "--frame=45", `--props=${propsFile}`],
        "6/8 Remotion still fallback thumbnail.png"
      );
    }

    // 7c. Retention & Content Intelligence (estimación heurística pre-publicación)
    const retentionReport = analyzeProjectRetention({
      scenes,
      captions: ts.words ?? [],
      scriptText,
      audioReport,
      qcReport: { visual: { thumbnailExists: fs.existsSync(thumbPath) } },
      format: profile,
    });
    fs.writeFileSync(path.join(dir, "retention_report.json"), JSON.stringify(retentionReport, null, 2), "utf8");

    // 8. QC post-render (12 dimensiones + 7 ejes)
    timedRun(
      "python",
      ["scripts/qc_video.py", "--slug", slug, "--aspect-ratio", aspectRatio, "--profile", profile],
      `7/8 QC post-render 12D (${profile})`
    );

    const productionMetrics = {
      version: "4.0",
      totalPipelineMs: Date.now() - startedAtMs,
      stageTimingsMs,
      externalApiCostUsd: 0,
      tokensMeasured: null,
      tokensNote: "Antigravity gestiona tokens en sesión; sin APIs externas facturables.",
      assetsCount: Array.isArray(assetManifest?.assets) ? assetManifest.assets.length : 0,
      measuredAt: new Date().toISOString(),
    };
    fs.writeFileSync(path.join(dir, "production_metrics.json"), JSON.stringify(productionMetrics, null, 2), "utf8");

    // Persistir qc_status, qc_report_json, thumbnail_path, portadas, retención y métricas en Supabase
    const qcReportPath = path.join(dir, "qc_report.json");
    if (fs.existsSync(qcReportPath)) {
      const qcRep = JSON.parse(fs.readFileSync(qcReportPath, "utf8"));
      const postProjectPayload = {
        ...projectPayload,
        status: qcRep.passed && fs.existsSync(mp4Path) ? "renderizado" : projectPayload.status,
        thumbnail_path: fs.existsSync(thumbPath) ? `/proyectos/${slug}/thumbnail.png` : null,
        qc_status: qcRep.passed ? "passed" : "failed",
        qc_report_json: qcRep,
        publishing_package_json: pkg,
        metadata_json: {
          ...projectPayload.metadata_json,
          thumbnails: thumbnailsState,
          retention_report: retentionReport,
          production_metrics: productionMetrics,
        },
      };
      fs.writeFileSync(path.join(dir, "_project.json"), JSON.stringify(postProjectPayload, null, 2), "utf8");
      run("node", ["scripts/db_helper.mjs", "upsert-project", "--file", path.join(dir, "_project.json")], "7/8 Supabase persist QC 12D + portadas");
    }

    // 9. Subida opcional a Supabase Storage para ver/reproducir en Vercel
    if (flags["sync-cloud"]) {
      run("node", ["scripts/sync_media.mjs", "--slug", slug], "8/8 Sync Supabase Storage (Vercel)");
      run("node", ["scripts/db_helper.mjs", "update-status", "--slug", slug, "--status", "renderizado"], "8/8 Estado -> renderizado");
    }
  }

  console.log(`\n✅ Pipeline completado para '${slug}'.`);
}

try {
  main();
} catch (err) {
  console.error(`\n❌ ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
}
