#!/usr/bin/env node
/**
 * Orquestador reanudable de 12 etapas para la fábrica de videos (Costo $0).
 * Persiste checkpoints en public/proyectos/<slug>/pipeline_state.json
 * y los refleja en Supabase (pipeline_runs) cuando la migración 002 está aplicada.
 */

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  applyStageUpdate,
  buildPublishingPackage,
  buildSrtFromWords,
  createInitialPipelineState,
  getNextPendingStage,
  PIPELINE_STAGES,
} from "../src/lib/pipeline/core.mjs";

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

function getProjectDir(slug) {
  const dir = path.resolve(PROJECTS_ROOT, slug);
  if (!dir.startsWith(PROJECTS_ROOT + path.sep)) {
    throw new Error(`Slug inválido: ${slug}`);
  }
  return dir;
}

function statePath(slug) {
  return path.join(getProjectDir(slug), "pipeline_state.json");
}

function loadState(slug) {
  const p = statePath(slug);
  if (!fs.existsSync(p)) {
    throw new Error(`No existe pipeline_state.json para '${slug}'. Ejecuta 'init' primero.`);
  }
  return JSON.parse(fs.readFileSync(p, "utf8"));
}

function saveState(state) {
  const dir = getProjectDir(state.slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(statePath(state.slug), JSON.stringify(state, null, 2), "utf8");
}

function runSubprocess(cmd, args) {
  const res = spawnSync(cmd, args, {
    cwd: PROJECT_ROOT,
    shell: false,
    encoding: "utf8",
    windowsHide: true,
  });
  return res;
}

function runPackage(slug, state) {
  const dir = getProjectDir(slug);
  const tsPath = path.join(dir, "timestamps.json");
  const srtPath = path.join(dir, "subtitles.srt");
  const mp4Path = path.join(dir, "final.mp4");
  const thumbPath = path.join(dir, "thumbnail.png");
  const propsPath = path.join(dir, "_package_props.json");
  const metaPath = path.join(dir, "_project.json");
  const scenesPath = path.join(dir, "_scenes.json");
  const pkgPath = path.join(dir, "publishing_package.json");

  if (!fs.existsSync(srtPath) && fs.existsSync(tsPath)) {
    const ts = JSON.parse(fs.readFileSync(tsPath, "utf8"));
    fs.writeFileSync(srtPath, buildSrtFromWords(ts.words ?? []), "utf8");
  }

  // Generar thumbnail.png real con Remotion CLI still si hay escenas locales
  let generatedThumb = fs.existsSync(thumbPath) ? `/proyectos/${slug}/thumbnail.png` : null;
  if (!generatedThumb && fs.existsSync(scenesPath)) {
    const remotionCli = path.join(PROJECT_ROOT, "node_modules", "@remotion", "cli", "remotion-cli.js");
    const scenes = JSON.parse(fs.readFileSync(scenesPath, "utf8"));
    const captions = fs.existsSync(tsPath)
      ? JSON.parse(fs.readFileSync(tsPath, "utf8")).words ?? []
      : [];
    const durationMs = fs.existsSync(tsPath)
      ? Number(JSON.parse(fs.readFileSync(tsPath, "utf8")).durationMs) || 3000
      : 3000;
    fs.writeFileSync(
      propsPath,
      JSON.stringify({
        scenes,
        audioUrl: null,
        captions,
        durationInFrames: Math.max(30, Math.ceil((durationMs / 1000) * 30)),
        aspectRatio: state.aspectRatio,
      }),
      "utf8"
    );
    const compId = FORMAT_COMP[state.aspectRatio] ?? "MainVideo";
    const stillRes = runSubprocess(process.execPath, [
      remotionCli,
      "still",
      "src/remotion/index.ts",
      compId,
      thumbPath,
      "--frame=30",
      `--props=${propsPath}`,
    ]);
    try {
      fs.unlinkSync(propsPath);
    } catch {
      // cleanup best-effort
    }
    if (stillRes.status === 0 && fs.existsSync(thumbPath)) {
      generatedThumb = `/proyectos/${slug}/thumbnail.png`;
    }
  }

  let title = state.topic;
  let description = `Video narrativo sobre: ${state.topic}`;
  let hashtags = ["#IAvideo", "#DatosCuriosos", "#Ciencia"];
  if (fs.existsSync(metaPath)) {
    const proj = JSON.parse(fs.readFileSync(metaPath, "utf8"));
    title = proj.metadata_json?.social_title || proj.title || title;
    description = proj.metadata_json?.social_description || description;
    if (Array.isArray(proj.metadata_json?.hashtags) && proj.metadata_json.hashtags.length > 0) {
      hashtags = proj.metadata_json.hashtags;
    }
  }

  const pkg = buildPublishingPackage({
    slug,
    title,
    description,
    hashtags,
    aspectRatio: state.aspectRatio,
    videoPath: fs.existsSync(mp4Path) ? `/proyectos/${slug}/final.mp4` : `/proyectos/${slug}/final.mp4`,
    thumbnailPath: generatedThumb,
    subtitlesSrtPath: fs.existsSync(srtPath) ? `/proyectos/${slug}/subtitles.srt` : null,
  });
  fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2), "utf8");
  return pkg;
}

function cmdInit(flags) {
  if (!flags.slug || !flags.topic) {
    throw new Error("init requiere --slug y --topic.");
  }
  const state = createInitialPipelineState({
    slug: String(flags.slug),
    topic: String(flags.topic),
    format: flags.format === "long" ? "long" : "short",
    aspectRatio: ["9:16", "16:9", "1:1"].includes(flags["aspect-ratio"]) ? flags["aspect-ratio"] : "9:16",
    category: flags.category || "educational_storytelling",
  });
  saveState(state);
  console.log(JSON.stringify(state, null, 2));
}

function cmdStatus(flags) {
  if (!flags.slug) throw new Error("status requiere --slug.");
  const state = loadState(String(flags.slug));
  console.log(JSON.stringify({ nextStage: getNextPendingStage(state), state }, null, 2));
}

function cmdMark(flags) {
  if (!flags.slug || !flags.stage || !flags.status) {
    throw new Error("mark requiere --slug, --stage y --status.");
  }
  const state = loadState(String(flags.slug));
  const updated = applyStageUpdate(state, String(flags.stage), {
    status: String(flags.status),
    artifact: typeof flags.artifact === "string" ? flags.artifact : null,
    error: typeof flags.error === "string" ? flags.error : null,
  });
  saveState(updated);
  console.log(JSON.stringify(updated, null, 2));
}

function cmdPackage(flags) {
  if (!flags.slug) throw new Error("package requiere --slug.");
  const slug = String(flags.slug);
  const state = loadState(slug);
  const pkg = runPackage(slug, state);
  const updated = applyStageUpdate(state, "publishing_package", {
    status: "completed",
    artifact: `/proyectos/${slug}/publishing_package.json`,
  });
  saveState(updated);
  console.log(JSON.stringify({ package: pkg, state: updated }, null, 2));
}

function cmdResume(flags) {
  if (!flags.slug) throw new Error("resume requiere --slug.");
  const slug = String(flags.slug);
  let state = loadState(slug);
  const dir = getProjectDir(slug);
  const scriptPath = path.join(dir, "guion.txt");
  const tsPath = path.join(dir, "timestamps.json");
  const srtPath = path.join(dir, "subtitles.srt");
  const mp4Path = path.join(dir, "final.mp4");
  const scenesPath = path.join(dir, "_scenes.json");
  const remotionCli = path.join(PROJECT_ROOT, "node_modules", "@remotion", "cli", "remotion-cli.js");

  let next = getNextPendingStage(state);
  while (next) {
    if (
      next === "idea_intake" ||
      next === "research" ||
      next === "script_generation" ||
      next === "storyboard" ||
      next === "scene_breakdown" ||
      next === "visual_config"
    ) {
      console.log(
        JSON.stringify(
          {
            actionRequired: "agent_stage",
            stage: next,
            message: `La etapa creativa '${next}' requiere ejecución del agente antes de continuar.`,
            state,
          },
          null,
          2
        )
      );
      return;
    }

    if (next === "voice_narration") {
      if (!fs.existsSync(scriptPath)) {
        state = applyStageUpdate(state, next, { status: "failed", error: "Falta guion.txt" });
        saveState(state);
        throw new Error(`Falta ${scriptPath}`);
      }
      const res = runSubprocess("python", [
        "scripts/generar_voz.py",
        "--slug",
        slug,
        "--text-file",
        scriptPath,
      ]);
      if (res.status !== 0) {
        state = applyStageUpdate(state, next, { status: "failed", error: res.stderr.trim() });
        saveState(state);
        throw new Error(res.stderr.trim() || "generar_voz.py falló.");
      }
      state = applyStageUpdate(state, next, { status: "completed", artifact: `/proyectos/${slug}/audio.mp3` });
      saveState(state);
    } else if (next === "subtitle_sync") {
      if (!fs.existsSync(tsPath)) {
        state = applyStageUpdate(state, next, { status: "failed", error: "Falta timestamps.json" });
        saveState(state);
        throw new Error(`Falta ${tsPath}`);
      }
      if (!fs.existsSync(srtPath)) {
        const ts = JSON.parse(fs.readFileSync(tsPath, "utf8"));
        fs.writeFileSync(srtPath, buildSrtFromWords(ts.words ?? []), "utf8");
      }
      state = applyStageUpdate(state, next, { status: "completed", artifact: `/proyectos/${slug}/subtitles.srt` });
      saveState(state);
    } else if (next === "video_render") {
      if (!fs.existsSync(scenesPath)) {
        state = applyStageUpdate(state, next, { status: "failed", error: "Falta _scenes.json local para render CLI." });
        saveState(state);
        throw new Error(`Falta ${scenesPath} (o renderiza desde /proyecto/<id>).`);
      }
      const scenes = JSON.parse(fs.readFileSync(scenesPath, "utf8"));
      const ts = fs.existsSync(tsPath) ? JSON.parse(fs.readFileSync(tsPath, "utf8")) : { words: [], durationMs: 3000 };
      const mixPath = path.join(dir, "audio_mix.mp3");
      const metaFile = path.join(dir, "_project.json");
      let subtitleStyle = "viral_yellow";
      let musicMood = "science_doc";
      if (fs.existsSync(metaFile)) {
        const metaObj = JSON.parse(fs.readFileSync(metaFile, "utf8"));
        subtitleStyle = metaObj.metadata_json?.subtitle_style || subtitleStyle;
        musicMood = metaObj.metadata_json?.music_mood || musicMood;
      }
      // Mezclar música de fondo + SFX + ducking automáticamente si aún no existe audio_mix.mp3
      if (!fs.existsSync(mixPath) && fs.existsSync(path.join(dir, "audio.mp3"))) {
        runSubprocess("python", [
          "scripts/audio_engine.py",
          "--slug",
          slug,
          "--music-mood",
          musicMood,
          "--scenes-file",
          scenesPath,
        ]);
      }
      const chosenAudio = fs.existsSync(mixPath)
        ? `/proyectos/${slug}/audio_mix.mp3`
        : `/proyectos/${slug}/audio.mp3`;
      const propsPath = path.join(dir, "_render_props.json");
      fs.writeFileSync(
        propsPath,
        JSON.stringify({
          scenes,
          audioUrl: chosenAudio,
          captions: ts.words ?? [],
          durationInFrames: Math.max(30, Math.ceil(((Number(ts.durationMs) || 3000) / 1000) * 30)),
          aspectRatio: state.aspectRatio,
          subtitleStyle,
        }),
        "utf8"
      );
      const compId = FORMAT_COMP[state.aspectRatio] ?? "MainVideo";
      const res = runSubprocess(process.execPath, [
        remotionCli,
        "render",
        "src/remotion/index.ts",
        compId,
        mp4Path,
        `--props=${propsPath}`,
        "--overwrite",
      ]);
      try {
        fs.unlinkSync(propsPath);
      } catch {
        // cleanup
      }
      if (res.status !== 0) {
        state = applyStageUpdate(state, next, { status: "failed", error: res.stderr.slice(-2000) });
        saveState(state);
        throw new Error(res.stderr.slice(-1000) || "Remotion render falló.");
      }
      state = applyStageUpdate(state, next, { status: "completed", artifact: `/proyectos/${slug}/final.mp4` });
      saveState(state);
    } else if (next === "quality_control") {
      const res = runSubprocess("python", [
        "scripts/qc_video.py",
        "--slug",
        slug,
        "--aspect-ratio",
        state.aspectRatio,
      ]);
      if (res.status !== 0) {
        state = applyStageUpdate(state, next, { status: "failed", error: res.stdout.slice(-1500) || res.stderr.slice(-1500) });
        saveState(state);
        throw new Error("Control de calidad (QC) falló.");
      }
      state = applyStageUpdate(state, next, { status: "completed", artifact: `/proyectos/${slug}/qc_report.json` });
      saveState(state);
    } else if (next === "publishing_package") {
      runPackage(slug, state);
      state = applyStageUpdate(state, next, { status: "completed", artifact: `/proyectos/${slug}/publishing_package.json` });
      saveState(state);
    } else if (next === "ready_for_analytics") {
      state = applyStageUpdate(state, next, { status: "completed", artifact: `/proyectos/${slug}/final.mp4` });
      saveState(state);
    }

    next = getNextPendingStage(state);
  }

  console.log(JSON.stringify(state, null, 2));
}

function main() {
  const [, , command, ...rest] = process.argv;
  const flags = parseFlags(rest);
  switch (command) {
    case "init":
      cmdInit(flags);
      break;
    case "status":
      cmdStatus(flags);
      break;
    case "mark":
      cmdMark(flags);
      break;
    case "package":
      cmdPackage(flags);
      break;
    case "resume":
      cmdResume(flags);
      break;
    case "help":
    default:
      console.log(`Uso: node scripts/pipeline_runner.mjs <init|status|mark|package|resume> [opciones]
Etapas válidas: ${PIPELINE_STAGES.join(", ")}`);
  }
}

try {
  main();
} catch (error) {
  console.error(`Error: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}
