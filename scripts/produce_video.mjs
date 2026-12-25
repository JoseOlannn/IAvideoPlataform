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
  const aspectRatio = compact.aspect_ratio || "9:16";
  const format = compact.format || "short";
  const profile = compact.profile || (flags.profile ? String(flags.profile) : (format === "long" ? "story" : "short"));
  const mood = compact.mood || "tension";
  const ambient = compact.ambient || (flags.ambient ? String(flags.ambient) : "none");
  const subtitleStyle = compact.subtitle_style || "viral_yellow";
  const title = compact.title || slug;
  const topic = compact.topic || title;
  const crf = Number(flags.crf || 24);
  const concurrency = Number(flags.concurrency || 4);
  const useSegmented = Boolean(flags.segmented);

  // 1. Voz + directivas
  run(
    "python",
    ["scripts/generar_voz.py", "--slug", slug, "--text-file", scriptPath, "--rate=+6%"],
    "1/8 Voz edge-tts + timestamps"
  );

  // 2. Compilar storyboard compacto si existe
  if (fs.existsSync(compactPath)) {
    run("node", ["scripts/compile_storyboard.mjs", "--slug", slug], "2/8 Compilar storyboard compacto");
  }

  // 3. Validación estricta pre-render adaptativa por perfil
  run(
    "node",
    ["scripts/validate_scenes.mjs", "--slug", slug, "--strict-rhythm", "--profile", profile],
    `3/8 Gate pre-render (perfil ${profile})`
  );

  // 4. Audio profesional multicapa (música + ambiente + foley/SFX + ducking)
  run(
    "python",
    [
      "scripts/audio_engine.py",
      "--slug",
      slug,
      "--music-mood",
      mood,
      "--ambient",
      ambient,
      "--scenes-file",
      scenesPath,
    ],
    "4/8 Audio profesional (música + ambiente + SFX + ducking)"
  );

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
      engine_version: "3.0-eco",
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
    run(
      "npx",
      [
        "remotion",
        "still",
        "src/remotion/index.ts",
        comp,
        thumbPath,
        "--frame=45",
        `--props=${propsFile}`,
      ],
      "6/8 Remotion still thumbnail.png"
    );

    // 8. QC post-render (7 ejes adaptativo por perfil)
    run(
      "python",
      ["scripts/qc_video.py", "--slug", slug, "--aspect-ratio", aspectRatio, "--profile", profile],
      `7/8 QC post-render 7 ejes (${profile})`
    );

    // Persistir qc_status, qc_report_json, thumbnail_path y publishing_package_json en Supabase
    const qcReportPath = path.join(dir, "qc_report.json");
    if (fs.existsSync(qcReportPath)) {
      const qcRep = JSON.parse(fs.readFileSync(qcReportPath, "utf8"));
      const postProjectPayload = {
        ...projectPayload,
        thumbnail_path: fs.existsSync(thumbPath) ? `/proyectos/${slug}/thumbnail.png` : null,
        qc_status: qcRep.passed ? "passed" : "failed",
        qc_report_json: qcRep,
        publishing_package_json: pkg,
      };
      fs.writeFileSync(path.join(dir, "_project.json"), JSON.stringify(postProjectPayload, null, 2), "utf8");
      run("node", ["scripts/db_helper.mjs", "upsert-project", "--file", path.join(dir, "_project.json")], "7/8 Supabase persist QC 7 ejes");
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
