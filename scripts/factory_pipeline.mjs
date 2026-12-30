#!/usr/bin/env node
/**
 * Factory Pipeline Unificado — P0 (100% Local, Costo $0).
 * Consolida en un solo orquestador reanudable con checkpoints SHA-256:
 *   - brief (buildCreativeBrief)
 *   - creative_plan (OpeningDirector + VoiceDirector + EndingDirector + AudioMemory + StoryMemory)
 *   - voice (scripts/generar_voz.py)
 *   - storyboard (compile_storyboard.mjs + validate_scenes.mjs)
 *   - audio_timeline (buildAudioTimeline)
 *   - audio_mix (scripts/audio_engine.py --timeline-file)
 *   - render (Remotion CLI o render_long.mjs segmentado para >90s; soporta --gl)
 *   - thumbnail (FFmpeg frame real o Remotion still)
 *   - qc (scripts/qc_video.py + scripts/qc_animation.py -> qc_master_report.json)
 *   - package (publishing_package.json + production_costs.json + memoria creativa/sonora)
 *   - sync_cloud (opcional --sync-cloud vía scripts/sync_media.mjs)
 *
 * Uso:
 *   node scripts/factory_pipeline.mjs --slug <slug> [--resume-from <stage>] [--gl angle|swiftshader]
 *     [--force] [--skip-render] [--sync-cloud] [--simulate-fail <stage>] [--crf 24] [--concurrency 3]
 */

import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { AudioMemory, computeProjectAudioDiversity } from "../src/lib/audiovisual/audioMemory.mjs";
import { buildAudioTimeline } from "../src/lib/audiovisual/audioStorytelling.mjs";
import { buildCreativeBrief } from "../src/lib/creative/brief.mjs";
import { forgeCharacterBlueprints } from "../src/lib/character/characterForge.mjs";
import { applyUniversalCrowdScaleRule, solveScenePlacements } from "../src/lib/director/autoPlacementSolver.mjs";
import { loadStoryMemory, saveStoryMemory } from "../src/lib/creative/storyMemory.mjs";
import { directVideoProduction } from "../src/lib/director/creativeDirector.mjs";
import { generateScenesFromScriptAndTimestamps } from "../src/lib/director/visualSceneDirector.mjs";
import { buildPublishingPackage } from "../src/lib/pipeline/core.mjs";
import { optimizeRetentionPacing } from "../src/lib/retention/pacingEngine.mjs";
import { evaluateRetentionQc } from "../src/lib/retention/retentionQc.mjs";
import { analyzeScriptNarrative } from "../src/lib/retention/scriptAnalyzer.mjs";
import { buildStorytellingArc } from "../src/lib/retention/storytellingEngine.mjs";
import { writeOrRewriteViralShortScript } from "../src/lib/retention/viralScriptWriter.mjs";
import { architectAssetsForProject } from "../src/lib/assets/assetArchitect.mjs";
import {
  BANNED_PLACEHOLDER_BANNERS,
  generateSpanishNaturalHeadline,
} from "../src/lib/creative/creativeDirector7.mjs";
import {
  enrichScenesWithUniverse,
  runAutonomousVisualDirector,
} from "../src/lib/universe/autonomousVisualDirector.mjs";
import { evaluateUniverseQc } from "../src/lib/universe/universeQc.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, "..");
const PROJECTS_ROOT = path.join(PROJECT_ROOT, "public", "proyectos");

export const FACTORY_STAGES = [
  "brief",
  "creative_plan",
  "voice",
  "storyboard",
  "audio_timeline",
  "audio_mix",
  "render",
  "thumbnail",
  "qc",
  "package",
  "sync_cloud",
];

const FORMAT_COMP = {
  "9:16": "MainVideo",
  "16:9": "MainVideoLandscape",
  "1:1": "MainVideoSquare",
};

function parseFlags(argv) {
  /** @type {Record<string, any>} */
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

function sha256Text(text) {
  return crypto.createHash("sha256").update(text).digest("hex");
}

function readJsonIfExists(filePath, fallback = null) {
  if (!fs.existsSync(filePath)) return fallback;
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    return fallback;
  }
}

function findRemotionBinary(name) {
  const base = path.join(PROJECT_ROOT, "node_modules", "@remotion");
  if (fs.existsSync(base)) {
    for (const d of fs.readdirSync(base)) {
      if (!d.startsWith("compositor-")) continue;
      for (const candidate of [name, `${name}.exe`]) {
        const full = path.join(base, d, candidate);
        if (fs.existsSync(full)) return full;
      }
    }
  }
  return name;
}

function runSubprocess(cmd, args, label, { allowNonZero = false } = {}) {
  console.log(`\n▶ ${label}`);
  const res = spawnSync(cmd, args, {
    cwd: PROJECT_ROOT,
    stdio: "inherit",
    shell: process.platform === "win32" && cmd === "npx",
    windowsHide: true,
  });
  if (!allowNonZero && res.status !== 0) {
    throw new Error(`Etapa '${label}' falló (exit ${res.status}).`);
  }
  return res.status ?? 0;
}

function loadOrCreateState(dir, slug, inputHash) {
  const statePath = path.join(dir, "pipeline_state.json");
  const existing = readJsonIfExists(statePath);
  if (existing && existing.inputHash === inputHash && existing.stages) {
    return { state: existing, statePath };
  }
  /** @type {Record<string, any>} */
  const stages = {};
  for (const s of FACTORY_STAGES) {
    stages[s] = { status: "pending", attempts: 0, error: null, updatedAt: null, durationMs: 0 };
  }
  return {
    state: {
      version: "factory-p0-1.0",
      slug,
      inputHash,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      lastFailedStage: null,
      totalCostUsd: 0,
      stages,
    },
    statePath,
  };
}

function saveState(state, statePath) {
  state.updatedAt = new Date().toISOString();
  fs.writeFileSync(statePath, JSON.stringify(state, null, 2), "utf8");
}

function appendCostEntry(costsPath, slug, stage, provider, units = 1, unitCostUsd = 0, cacheHit = false) {
  const ledger = readJsonIfExists(costsPath, { slug, currency: "USD", totalUsd: 0, entries: [] });
  const totalUsd = Number((units * unitCostUsd).toFixed(6));
  ledger.entries.push({
    stage,
    provider,
    units,
    unitCostUsd,
    totalUsd,
    cacheHit,
    at: new Date().toISOString(),
  });
  ledger.totalUsd = Number(ledger.entries.reduce((acc, e) => acc + Number(e.totalUsd || 0), 0).toFixed(6));
  fs.writeFileSync(costsPath, JSON.stringify(ledger, null, 2), "utf8");
}

export function runFactoryPipeline(flags) {
  const slug = typeof flags.slug === "string" ? flags.slug.trim() : "";
  if (!slug || !/^[a-z0-9][a-z0-9_-]*$/.test(slug)) {
    throw new Error("Uso: node scripts/factory_pipeline.mjs --slug <slug> [--resume-from <stage>] [--force] [--skip-render]");
  }

  const dir = path.resolve(PROJECTS_ROOT, slug);
  if (!dir.startsWith(PROJECTS_ROOT + path.sep) || !fs.existsSync(dir)) {
    throw new Error(`No existe la carpeta del proyecto: ${dir}`);
  }

  const scriptPath = path.join(dir, "script.txt");
  const viralScriptPath = path.join(dir, "script_viral.txt");
  const viralReportPath = path.join(dir, "viral_script_report.json");
  const scenesPath = path.join(dir, "scenes.json");
  const compactPath = path.join(dir, "storyboard.compact.json");
  const cfgPath = path.join(dir, "video_config.json");
  const tsPath = path.join(dir, "timestamps.json");
  const briefPath = path.join(dir, "creative_brief.json");
  const scriptAnalysisPath = path.join(dir, "script_analysis.json");
  const storytellingArcPath = path.join(dir, "storytelling_arc.json");
  const directedScriptPath = path.join(dir, "script_directed.txt");
  const pacingReportPath = path.join(dir, "retention_pacing_report.json");
  const retentionQcPath = path.join(dir, "retention_qc_report.json");
  const planPath = path.join(dir, "creative_plan.json");
  const directorPlanPath = path.join(dir, "director_plan.json");
  const biblePath = path.join(dir, "character_bible.json");
  const timelinePath = path.join(dir, "audio_timeline.json");
  const propsPath = path.join(dir, "_render_props.json");
  const mp4Path = path.join(dir, "final.mp4");
  const thumbPath = path.join(dir, "thumbnail.png");
  const costsPath = path.join(dir, "production_costs.json");

  if (!fs.existsSync(scriptPath)) {
    throw new Error(`Falta ${scriptPath}`);
  }

  const scriptText = fs.readFileSync(scriptPath, "utf8");
  const cfg = readJsonIfExists(cfgPath, {}) || {};
  const cleanMode = Boolean(flags.clean);
  if (cleanMode) {
    for (const stale of [
      scenesPath,
      tsPath,
      path.join(dir, "audio.mp3"),
      path.join(dir, "audio_mix.mp3"),
      directedScriptPath,
      viralScriptPath,
      path.join(dir, "asset_usage_report.json"),
      path.join(dir, "pipeline_state.json"),
    ]) {
      if (fs.existsSync(stale)) {
        fs.unlinkSync(stale);
      }
    }
    console.log(`🧹 --clean activo: caché obsoleta eliminada en ${slug}`);
  }
  const compact = readJsonIfExists(compactPath, {}) || {};
  const scenesInputRaw = fs.existsSync(scenesPath) ? fs.readFileSync(scenesPath, "utf8") : "";
  const scriptHash = sha256Text(scriptText);
  const inputHash = sha256Text(`${scriptText}|${JSON.stringify(cfg)}|${scenesInputRaw.slice(0, 2000)}`);

  const prevState = readJsonIfExists(path.join(dir, "pipeline_state.json"), null);
  if (!cleanMode && prevState && prevState.scriptHash && prevState.scriptHash !== scriptHash) {
    for (const stale of [tsPath, path.join(dir, "audio.mp3"), path.join(dir, "audio_mix.mp3"), directedScriptPath, viralScriptPath]) {
      if (fs.existsSync(stale)) fs.unlinkSync(stale);
    }
    console.log(`♻ script.txt cambió en ${slug}: audio y timestamps regenerándose desde cero.`);
  }

  const { state, statePath } = loadOrCreateState(dir, slug, inputHash);
  state.scriptHash = scriptHash;
  const force = Boolean(flags.force) || cleanMode;
  const skipRender = Boolean(flags["skip-render"]);
  const syncCloud = Boolean(flags["sync-cloud"]);
  const simulateFail = typeof flags["simulate-fail"] === "string" ? flags["simulate-fail"] : "";
  const resumeFrom = typeof flags["resume-from"] === "string" ? flags["resume-from"] : "";
  const glMode = typeof flags.gl === "string" ? flags.gl : "angle";
  const crf = Number(flags.crf || 24);
  const concurrency = Number(flags.concurrency || 2);
  const strictQc = Boolean(flags["strict-qc"]);
  const allow3dFallback = Boolean(flags["skip-validate"]);

  if (resumeFrom) {
    const startIdx = FACTORY_STAGES.indexOf(resumeFrom);
    if (startIdx < 0) {
      throw new Error(`Etapa inválida en --resume-from: ${resumeFrom}`);
    }
    for (let i = startIdx; i < FACTORY_STAGES.length; i += 1) {
      state.stages[FACTORY_STAGES[i]].status = "pending";
      state.stages[FACTORY_STAGES[i]].error = null;
    }
    saveState(state, statePath);
  }

  const title = cfg.title || compact.title || slug;
  const topic = cfg.topic || compact.topic || title;
  const format = cfg.format || compact.format || "short";
  const aspectRatio = cfg.aspectRatio || compact.aspect_ratio || "9:16";
  const genre = cfg.genre || cfg.musicMood || compact.mood || "ciencia";
  const visualStyle = cfg.visualStyle || compact.visual_style_preset || "2.5d-animation";
  const subtitleStyle = cfg.subtitleStyle || compact.subtitle_style || "clean_storytelling";
  const ambientBed = cfg.ambientBed || compact.ambient || "none";
  const audioMemoryPath = path.join(PROJECTS_ROOT, "_audio_memory.json");
  const storyMemoryPath = path.join(PROJECTS_ROOT, "_story_memory.json");

  const execStage = (stageName, fn) => {
    const st = state.stages[stageName] || { status: "pending", attempts: 0, error: null };
    state.stages[stageName] = st;
    if (!force && st.status === "done") {
      console.log(`⏭ [${stageName}] omitida (checkpoint done)`);
      return;
    }
    st.status = "running";
    st.attempts = Number(st.attempts || 0) + 1;
    st.error = null;
    const t0 = Date.now();
    saveState(state, statePath);

    try {
      if (simulateFail === stageName) {
        throw new Error(`Fallo simulado en etapa '${stageName}' para prueba de recuperación.`);
      }
      fn();
      st.status = "done";
      st.durationMs = Date.now() - t0;
      st.updatedAt = new Date().toISOString();
      if (state.lastFailedStage === stageName) state.lastFailedStage = null;
      saveState(state, statePath);
    } catch (err) {
      st.status = "failed";
      st.durationMs = Date.now() - t0;
      st.error = err instanceof Error ? err.message : String(err);
      st.updatedAt = new Date().toISOString();
      state.lastFailedStage = stageName;
      saveState(state, statePath);
      throw err;
    }
  };

  // 1. Brief
  execStage("brief", () => {
    const brief = buildCreativeBrief({
      slug,
      title,
      topic,
      format,
      category: cfg.category || compact.category || "",
      scriptText,
    });
    fs.writeFileSync(briefPath, JSON.stringify(brief, null, 2), "utf8");
    appendCostEntry(costsPath, slug, "brief", "local-heuristic", 1, 0, false);
  });

  // 2. Creative Plan (AI Script Analyzer 9.0 + Viral Script Writer 10.0 + Storytelling Arc + Director v6)
  execStage("creative_plan", () => {
    const rawWords = scriptText.trim().split(/\s+/).filter(Boolean).length;
    let workingScript = scriptText;
    if (cfg.autoWriteViralScript === true || rawWords < 25) {
      const viralRes = writeOrRewriteViralShortScript({
        topic: cfg.topic || title || scriptText.trim(),
        rawScript: rawWords >= 25 ? scriptText : "",
        genre: cfg.genre || cfg.musicMood || genre,
        hookType: cfg.hookStrategy || "auto",
      });
      workingScript = viralRes.script;
      fs.writeFileSync(viralScriptPath, workingScript, "utf8");
      fs.writeFileSync(viralReportPath, JSON.stringify(viralRes, null, 2), "utf8");
      console.log(`✍️ Viral Script Writer 10.0 (${viralRes.rewritten ? "reescrito" : "validado"}): "${viralRes.audit?.firstSentence || ""}"`);
    }

    const scriptAnalysis = analyzeScriptNarrative({
      scriptText: workingScript,
      topic,
      genre: cfg.genre || cfg.musicMood,
      audience: cfg.audience || "general-curious",
      preferredHookStrategy: cfg.preferredHookStrategy || cfg.hookStrategy,
      autoReconstructWeakOpening: !flags["keep-weak-opening"],
    });
    const storytellingArc = buildStorytellingArc({
      scriptAnalysis,
      genre: scriptAnalysis.genre,
      topic,
    });
    fs.writeFileSync(scriptAnalysisPath, JSON.stringify(scriptAnalysis, null, 2), "utf8");
    fs.writeFileSync(storytellingArcPath, JSON.stringify(storytellingArc, null, 2), "utf8");
    if (scriptAnalysis.directedScriptWithVoiceCues) {
      fs.writeFileSync(directedScriptPath, scriptAnalysis.directedScriptWithVoiceCues, "utf8");
    }

    if (cfg.universeMode === true) {
      const universeManifest = runAutonomousVisualDirector({
        slug,
        title,
        topic,
        scriptText,
        genre: cfg.genre || cfg.musicMood || scriptAnalysis.genre,
        artStyle: cfg.artStyle || cfg.visualStyle || "",
        scriptAnalysis,
        storytellingArc,
        projectDir: dir,
        reuseConfig: cfg.reuseConfig || null,
        persist: true,
      });
      console.log(
        `🌌 Creative Universe 10.0: ${universeManifest.characters.length} personaje(s), ` +
          `${universeManifest.worlds.length} mundo(s) (${universeManifest.worlds[0]?.archetype}), ` +
          `${universeManifest.objects.length} objeto(s), estilo='${universeManifest.artStyleDirection}'.`
      );
    }

    const audioMemory = new AudioMemory(audioMemoryPath);
    const directorPlan = directVideoProduction({
      slug,
      topic,
      genre: cfg.genre || cfg.musicMood,
      durationSec: Number(cfg.targetDurationSec || 45),
      targetPlatforms: cfg.targetPlatforms,
      maxBudgetUsd: Number(cfg.maxBudgetUsd ?? flags["max-budget-usd"] ?? 0),
      preferredStyle: visualStyle,
      preferredVoice: cfg.voiceId || compact.voice,
      genderPreference: cfg.genderPreference || "any",
      emotionArc: cfg.emotionArc,
      preferredOpening: cfg.preferredOpening,
      preferredEnding: cfg.preferredEnding,
      hookStrategy: scriptAnalysis.primaryHook?.strategyId,
      ambientBed,
      audioMemory,
    });
    fs.writeFileSync(directorPlanPath, JSON.stringify(directorPlan, null, 2), "utf8");
    fs.writeFileSync(biblePath, JSON.stringify(directorPlan.axes.characterBible, null, 2), "utf8");
    const blueprints = forgeCharacterBlueprints({
      slug,
      genre: directorPlan.axes.genre,
      topic,
      cast: directorPlan.axes.characterBible.cast || [],
    });
    fs.writeFileSync(path.join(dir, "character_blueprints.json"), JSON.stringify(blueprints, null, 2), "utf8");

    const openingPlan = directorPlan.axes.soundPlan.opening;
    const voicePlan = directorPlan.axes.voicePlan;
    const endingPlan = directorPlan.axes.soundPlan.ending;
    const plan = {
      version: "creative-plan-p2",
      slug,
      genre: directorPlan.axes.genre,
      visualStyle,
      subtitleStyle,
      ambientBed,
      maxBudgetUsd: directorPlan.budget.maxBudgetUsd,
      estimatedCostUsd: directorPlan.budget.totalEstimatedUsd,
      openingPlan,
      voicePlan,
      endingPlan,
      hookStrategy: scriptAnalysis.primaryHook?.strategyId,
      hookBanner: scriptAnalysis.primaryHook?.hookBanner,
      weakOpeningReconstructed: Boolean(scriptAnalysis.reconstructionMeta?.applied),
      diversityVsPrev: computeProjectAudioDiversity(
        {
          slug,
          genre: directorPlan.axes.genre,
          openingType: openingPlan.type,
          endingType: endingPlan.type,
          voiceId: voicePlan.voiceId,
          musicGenre: directorPlan.axes.genre,
          ambientBed,
          sfxIds: [],
        },
        audioMemory
      ),
    };
    fs.writeFileSync(planPath, JSON.stringify(plan, null, 2), "utf8");
    appendCostEntry(costsPath, slug, "creative_plan", "local-director-v6", 1, 0, false);
  });

  // 3. Voice (edge-tts local $0 — usa script_directed.txt si existe para entonación/pausas expresivas)
  execStage("voice", () => {
    const plan = readJsonIfExists(planPath, {});
    const voiceId = cfg.voiceId || plan?.voicePlan?.voiceId || "es-MX-JorgeNeural";
    const rate = cfg.voiceRate || (format === "short" ? "+12%" : "+3%");
    const voiceTextFile = fs.existsSync(directedScriptPath)
      ? directedScriptPath
      : fs.existsSync(viralScriptPath)
        ? viralScriptPath
        : scriptPath;
    const args = ["scripts/generar_voz.py", "--slug", slug, "--text-file", voiceTextFile, "--voice", voiceId, `--rate=${rate}`];
    if (format === "short") {
      args.push("--max-silence-ms", String(cfg.maxSilenceMs || 120));
    }
    if (cfg.allowMultiVoice || cfg.contentType === "podcast") {
      args.push("--allow-multi-voice");
    }
    runSubprocess("python", args, `Voz edge-tts (${voiceId}, ${rate})`);
    appendCostEntry(costsPath, slug, "voice", `edge-tts:${voiceId}`, 1, 0, false);
  });

  // 4. Storyboard compile, auto-generation (Story-to-Action 6.0), Auto-Placement Solver & validate
  execStage("storyboard", () => {
    if (fs.existsSync(compactPath)) {
      runSubprocess("node", ["scripts/compile_storyboard.mjs", "--slug", slug], "Compilar storyboard compacto");
    }
    const ts = readJsonIfExists(tsPath, { durationMs: 30000, words: [] });
    const scriptAnalysis = readJsonIfExists(scriptAnalysisPath, null);
    const storytellingArc = readJsonIfExists(storytellingArcPath, null);
    const effectiveScript =
      scriptAnalysis?.recommendedScriptForProduction ||
      (fs.existsSync(viralScriptPath) ? fs.readFileSync(viralScriptPath, "utf8") : scriptText);
    const editProfile = cfg.editProfile || (format === "long" ? "story" : "short");
    if (!fs.existsSync(scenesPath)) {
      console.log("✨ Generando escenas automáticamente con Viral Hook & Storytelling Engine 9.0...");
      const storyMem = loadStoryMemory(storyMemoryPath);
      const autoScenes = generateScenesFromScriptAndTimestamps({
        slug,
        topic,
        genre,
        scriptText: effectiveScript,
        words: ts.words || [],
        durationMs: Number(ts.durationMs || 30000),
        maxSceneMs: editProfile === "short" ? 3200 : 4800,
        storyMemory: storyMem,
        scriptAnalysis,
        storytellingArc,
        format: editProfile,
      });
      fs.writeFileSync(scenesPath, JSON.stringify(autoScenes, null, 2), "utf8");
    }

    // Estandarización universal: Retention Pacing + Auto-Placement Solver + Crowd Scale Rule
    const rawScenes = readJsonIfExists(scenesPath, []);
    const pacedAudit = optimizeRetentionPacing({
      scenes: rawScenes,
      words: ts.words || [],
      durationMs: Number(ts.durationMs || 30000),
      storytellingArc,
      scriptAnalysis,
      format: editProfile,
    });
    fs.writeFileSync(pacingReportPath, JSON.stringify(pacedAudit.report, null, 2), "utf8");
    const crowdScenes = applyUniversalCrowdScaleRule(pacedAudit.scenes);
    const universeManifestForScenes = readJsonIfExists(path.join(dir, "universe_manifest.json"), null);
    const withUniverse = universeManifestForScenes
      ? enrichScenesWithUniverse(crowdScenes, universeManifestForScenes)
      : crowdScenes;
    const { scenes: solvedScenes, totalAdjustments } = solveScenePlacements(withUniverse);
    if (totalAdjustments > 0) {
      console.log(`🛡 Auto-Placement Solver reubicó ${totalAdjustments} posición(es) de actor fuera de obstáculos.`);
    }

    // 10.0 — AI Reusable Asset Factory (Reuse-First → Variant → Forge-on-Miss)
    let finalScenes = solvedScenes;
    if (cfg.assetLibraryMode === true || (cfg.reuseAssets && typeof cfg.reuseAssets === "object")) {
      const assetReport = architectAssetsForProject({
        slug,
        topic: cfg.topic || title,
        scriptText: effectiveScript,
        genre,
        style: cfg.artStyle || visualStyle,
        reuseAssets: cfg.reuseAssets || {},
        projectDir: dir,
      });
      console.log(
        `🏭 Asset Factory 10.0: ${assetReport.reusedCount} reutilizado(s), ${assetReport.createdCount} creado(s) ` +
          `[${assetReport.assets.map((a) => `${a.role}:${a.assetId}(${a.action},u=${a.usageCount})`).join(", ")}]`
      );
      const isHumanWorld = assetReport.worldBlueprint && !assetReport.worldBlueprint.tags?.includes("avion");
      const charBp = assetReport.characterBlueprint;
      finalScenes = solvedScenes.map((sc, idx) => {
        const next = { ...sc };
        if (!next.visual_subject_spec && isHumanWorld) {
          next.universal_world_blueprint = assetReport.worldBlueprint;
          next.universal_prop_blueprints = assetReport.propBlueprint ? [assetReport.propBlueprint] : [];
          // Usar un personaje catalogado persistente en escenas de mundo real
          if (!Array.isArray(next.characters_json) || next.characters_json.length === 0) {
            next.characters_json = [
              {
                id: charBp.id,
                x: idx % 2 === 0 ? 44 : 56,
                y: 78,
                z_depth: 0.25,
                scale: 1.0,
                speaking: true,
                expression: idx === 0 ? "surprised" : idx % 3 === 0 ? "determined" : "focused",
                action_name: idx === 0 ? "point_explain" : idx % 2 === 0 ? "walk" : "discover_eureka",
                rig_type: "modular_forge_3d",
                hand_socket_offset: 0,
                held_prop: "none",
                character_blueprint: charBp,
              },
            ];
          } else {
            next.characters_json = next.characters_json.map((ch, cIdx) => ({
              ...ch,
              rig_type: "modular_forge_3d",
              hand_socket_offset: 0,
              ...(cIdx === 0 && charBp ? { id: charBp.id, character_blueprint: charBp } : {}),
            }));
          }
        }
        return next;
      });
    }

    // 10.0 — Deduplicar banners repetidos y prohibir placeholders ("DATO CLAVE", "INFO", "HECHO", etc.)
    const usedBanners = new Set();
    finalScenes = finalScenes.map((sc, idx) => {
      const next = { ...sc };
      const rawBanner = String(next.banner_text || "").trim();
      const normBanner = rawBanner.toUpperCase().replace(/[¿?¡!.,]/g, "").trim();
      const isBanned = !normBanner || BANNED_PLACEHOLDER_BANNERS?.has(normBanner);
      const isRepeated = usedBanners.has(normBanner) && !next.continue_from_prev;
      if (isBanned || isRepeated) {
        let candidate = generateSpanishNaturalHeadline(next.narration_excerpt || topic, {
          genre,
          sceneIndex: idx,
          usedHeadlines: usedBanners,
        });
        const candNorm = String(candidate || "").toUpperCase().replace(/[¿?¡!.,]/g, "").trim();
        if (usedBanners.has(candNorm) || BANNED_PLACEHOLDER_BANNERS?.has(candNorm)) {
          const fallbackPool = [
            "GIRO INESPERADO",
            "SECRETO OCULTO",
            "DETALLE CRUCIAL",
            "CAMBIO RADICAL",
            "VERDAD OCULTA",
            "INGENIO PURO",
            "FÍSICA EXACTA",
            "PRUEBA VISUAL",
            "MOMENTO DECISIVO",
            "DISEÑO GENIAL",
            "CLAVE HISTÓRICA",
            "SOLUCIÓN REAL",
          ];
          candidate = fallbackPool.find((b) => !usedBanners.has(b)) || `BLOQUE ${idx + 1}`;
        }
        next.banner_text = candidate;
      }
      if (next.banner_text) {
        usedBanners.add(String(next.banner_text).toUpperCase().replace(/[¿?¡!.,]/g, "").trim());
      }
      return next;
    });

    // 10.0 — Re-anclar `anchor_phrase` al primer término realmente hablado en `[start_ms, end_ms]`
    const tsWords = Array.isArray(ts.words) ? ts.words : [];
    if (tsWords.length > 0) {
      finalScenes = finalScenes.map((sc) => {
        const sMs = Number(sc.start_ms || 0);
        const startIdx = tsWords.findIndex((w) => Number(w.startMs || 0) >= sMs - 60);
        if (startIdx >= 0) {
          const near = tsWords.slice(startIdx, startIdx + 3).map((w) => w.word).join(" ");
          if (near) {
            return { ...sc, anchor_phrase: near };
          }
        }
        return sc;
      });
    }

    fs.writeFileSync(scenesPath, JSON.stringify(finalScenes, null, 2), "utf8");

    // Asegurar character_blueprints.json consistente (soporta modo subject_demo_3d / diagram_3d sin humanos)
    const bible = readJsonIfExists(biblePath, {});
    const isSubjectOnly =
      finalScenes.length > 0 &&
      finalScenes.every((s) => Boolean(s.visual_subject_spec) && (!Array.isArray(s.characters_json) || s.characters_json.length === 0));
    const blueprints = isSubjectOnly
      ? {
          version: "character-blueprints-9.0-subject-only",
          slug,
          genre,
          subjectOnlyMode: true,
          primarySubject: finalScenes[0]?.visual_subject_spec?.primarySubject || "subject_3d",
          characters: {},
        }
      : forgeCharacterBlueprints({
          slug,
          genre,
          topic,
          cast: bible.cast || [],
          scenes: finalScenes,
        });
    fs.writeFileSync(path.join(dir, "character_blueprints.json"), JSON.stringify(blueprints, null, 2), "utf8");

    const projCfgPath = path.join(dir, "project_config.json");
    if (!fs.existsSync(projCfgPath)) {
      fs.writeFileSync(projCfgPath, JSON.stringify({ slug, title, topic, genre, format, aspectRatio }, null, 2), "utf8");
    }

    if (!allow3dFallback) {
      const profile = cfg.editProfile || (format === "long" ? "story" : "short");
      const rc = runSubprocess(
        "node",
        ["scripts/validate_scenes.mjs", "--slug", slug, "--strict-rhythm", "--profile", profile],
        `Validar escenas (perfil ${profile})`,
        { allowNonZero: true }
      );
      if (rc !== 0) {
        console.log("⚠ Validación reportó observaciones; revisa validate_scenes.mjs si afecta el estilo 3D.");
      }
    }
    appendCostEntry(costsPath, slug, "storyboard", "local-story-to-action-6.0", 1, 0, false);
  });

  // 5. Audio Timeline (Audio Storytelling)
  execStage("audio_timeline", () => {
    const ts = readJsonIfExists(tsPath, { durationMs: 10000 });
    const scenes = readJsonIfExists(scenesPath, []);
    const plan = readJsonIfExists(planPath, {});
    const timeline = buildAudioTimeline({
      slug,
      scenes,
      openingPlan: plan?.openingPlan || null,
      endingPlan: plan?.endingPlan || null,
      voicePlan: plan?.voicePlan || null,
      genre,
      ambientBed,
      durationMs: ts.durationMs,
      storytellingArc: readJsonIfExists(storytellingArcPath, null),
      scriptAnalysis: readJsonIfExists(scriptAnalysisPath, null),
    });
    fs.writeFileSync(timelinePath, JSON.stringify(timeline, null, 2), "utf8");
    appendCostEntry(costsPath, slug, "audio_timeline", "local-storytelling", 1, 0, false);
  });

  // 6. Audio Mix (9 géneros + 12 categorías SFX estéreo + QC BS.1770)
  execStage("audio_mix", () => {
    runSubprocess(
      "python",
      [
        "scripts/audio_engine.py",
        "--slug",
        slug,
        "--music-mood",
        genre,
        "--ambient",
        ambientBed,
        "--timeline-file",
        timelinePath,
      ],
      `Mezcla Audio Engine 2.0 (${genre} + ${ambientBed})`
    );
    appendCostEntry(costsPath, slug, "audio_mix", "local-numpy-ffmpeg", 1, 0, false);
  });

  // 7. Render (Remotion directo o segmentado render_long.mjs para >90s)
  execStage("render", () => {
    const ts = readJsonIfExists(tsPath, { durationMs: 5000, words: [] });
    const scenes = readJsonIfExists(scenesPath, []);
    const durationInFrames = Math.max(90, Math.ceil((Number(ts.durationMs || 5000) / 1000) * 30));
    const renderProps = {
      scenes,
      audioUrl: fs.existsSync(path.join(dir, "audio_mix.mp3"))
        ? `/proyectos/${slug}/audio_mix.mp3`
        : `/proyectos/${slug}/audio.mp3`,
      captions: ts.words || [],
      durationInFrames,
      subtitleStyle,
      visualStylePreset: visualStyle,
      showPodcastVisualizer: Boolean(cfg.showPodcastVisualizer || cfg.contentType === "podcast"),
    };
    fs.writeFileSync(propsPath, JSON.stringify(renderProps, null, 2), "utf8");

    if (skipRender) {
      console.log("⏭ Render omitido por --skip-render (_render_props.json actualizado).");
      return;
    }

    const compId = FORMAT_COMP[aspectRatio] || "MainVideo";
    const isLong = durationInFrames > 2700; // > 90s
    if (isLong) {
      runSubprocess(
        "node",
        [
          "scripts/render_long.mjs",
          "--slug",
          slug,
          "--composition",
          compId,
          `--concurrency=${concurrency}`,
          `--crf=${crf}`,
        ],
        `Render segmentado (${compId}, ${durationInFrames} frames)`
      );
    } else {
      runSubprocess(
        "npx",
        [
          "remotion",
          "render",
          "src/remotion/index.ts",
          compId,
          mp4Path,
          `--props=${propsPath}`,
          "--codec=h264",
          `--crf=${crf}`,
          `--concurrency=${concurrency}`,
          `--gl=${glMode}`,
          "--log=error",
        ],
        `Render Remotion (${compId}, gl=${glMode}, ${durationInFrames} frames)`
      );
    }
    appendCostEntry(costsPath, slug, "render", `remotion-local-${glMode}`, durationInFrames, 0, false);
  });

  // 8. Thumbnail real
  execStage("thumbnail", () => {
    if (skipRender || !fs.existsSync(mp4Path)) {
      console.log("⏭ Thumbnail omitida (sin MP4 renderizado).");
      return;
    }
    const ffmpeg = findRemotionBinary("ffmpeg");
    const seek = typeof cfg.thumbnailSeekSec === "number" ? String(cfg.thumbnailSeekSec) : "1.2";
    runSubprocess(
      ffmpeg,
      ["-y", "-v", "error", "-ss", seek, "-i", mp4Path, "-frames:v", "1", thumbPath],
      `Miniatura real thumbnail.png (t=${seek}s)`
    );
    appendCostEntry(costsPath, slug, "thumbnail", "ffmpeg-local", 1, 0, false);
  });

  // 9. QC Master (video + pHash + zoom-only + audio + animación)
  execStage("qc", () => {
    if (skipRender || !fs.existsSync(mp4Path)) {
      console.log("⏭ QC omitido (sin MP4 renderizado).");
      return;
    }
    const qcRc = runSubprocess("python", ["scripts/qc_video.py", "--slug", slug], "QC video + pHash + anti-zoom", {
      allowNonZero: !strictQc,
    });
    runSubprocess("python", ["scripts/qc_animation.py", "--slug", slug], "QC animación por región", {
      allowNonZero: true,
    });
    const nvRc = runSubprocess(
      "python",
      ["scripts/qc_narrative_visual.py", "--slug", slug],
      "QC narrativo-visual anti-clon",
      { allowNonZero: true }
    );
    const retRc = runSubprocess(
      "node",
      ["scripts/qc_retention.mjs", "--slug", slug],
      "QC retención y viral hook 9.0",
      { allowNonZero: true }
    );

    const qcVideo = readJsonIfExists(path.join(dir, "qc_report.json"));
    const qcAnim = readJsonIfExists(path.join(dir, "animation_qc_report.json"));
    const qcNv = readJsonIfExists(path.join(dir, "narrative_visual_qc.json"));
    const audioReport = readJsonIfExists(path.join(dir, "audio_report.json"));
    const universeManifestCheck = readJsonIfExists(path.join(dir, "universe_manifest.json"), null);
    let universeQc = null;
    if (universeManifestCheck) {
      const srcSlug = universeManifestCheck.reuseSummary?.sourceProjectSlug || null;
      const srcManifest = srcSlug
        ? readJsonIfExists(path.join(PROJECTS_ROOT, srcSlug, "universe_manifest.json"), null)
        : null;
      universeQc = evaluateUniverseQc({ slug, projectDir: dir, sourceManifest: srcManifest });
      console.log(`🌌 Universe QC 10.0: ${universeQc.checksPassed} ${universeQc.passed ? "PASS" : "FAIL"}`);
    }
    const retentionReport =
      readJsonIfExists(retentionQcPath) ||
      evaluateRetentionQc({
        slug,
        format,
        scenes: readJsonIfExists(scenesPath, []),
        captions: readJsonIfExists(tsPath, { words: [] })?.words || [],
        scriptText,
        scriptAnalysis: readJsonIfExists(scriptAnalysisPath, null),
        storytellingArc: readJsonIfExists(storytellingArcPath, null),
        pacingReport: readJsonIfExists(pacingReportPath, null),
        audioTimeline: readJsonIfExists(timelinePath, null),
        audioReport,
      });
    const master = {
      version: "qc-master-v9",
      slug,
      checkedAt: new Date().toISOString(),
      videoScore: qcVideo?.overallScore ?? null,
      videoPassed: qcVideo?.passed ?? false,
      audioScore: audioReport?.overallAudioScore ?? null,
      audioPassed: audioReport?.passed ?? false,
      animationScore: qcAnim?.kinematicQc?.overallAnimationScore ?? qcAnim?.overallAnimationScore ?? null,
      narrativeVisualScore: qcNv?.score ?? null,
      narrativeVisualPassed: qcNv?.passed ?? false,
      retentionPassed: retentionReport?.passed ?? false,
      retentionEstimatedScore: retentionReport?.estimatedMetrics?.estimatedOverallRetentionScore ?? null,
      retentionMetricsIsEstimate: true,
      universePassed: universeQc ? universeQc.passed : null,
      universeChecksPassed: universeQc ? universeQc.checksPassed : null,
      realPlatformMetrics: retentionReport?.realPlatformMetrics ?? null,
      hookStrategy: retentionReport?.hookStrategy ?? null,
      zoomOnlySuspected: qcVideo?.visual?.zoomOnlySuspected ?? null,
      realAnimationScore: qcVideo?.visual?.realAnimationScore ?? null,
      pHashDuplicates: qcVideo?.visual?.pHashDuplicates ?? null,
      interVideoHashCollision: qcVideo?.visual?.interVideoHashCollision ?? null,
      defects: [
        ...(qcVideo?.defects || []),
        ...(audioReport?.defects || []),
        ...(qcNv?.blockingDefects || []),
        ...(retentionReport?.blockingDefects || []),
      ],
    };
    fs.writeFileSync(path.join(dir, "qc_master_report.json"), JSON.stringify(master, null, 2), "utf8");
    if (strictQc && (qcRc !== 0 || nvRc !== 0 || retRc !== 0)) {
      throw new Error("QC estricto falló.");
    }
    appendCostEntry(costsPath, slug, "qc", "local-ffprobe-pillow-numpy", 1, 0, false);
  });

  // 10. Package + Memory update
  execStage("package", () => {
    const plan = readJsonIfExists(planPath, {});
    const timeline = readJsonIfExists(timelinePath, {});
    const scenes = readJsonIfExists(scenesPath, []);
    const pkg = buildPublishingPackage({
      slug,
      title,
      description: `${topic} — video original generado localmente con IAvideoPlataform ($0 en APIs).`,
      hashtags: Array.isArray(cfg.tags) ? cfg.tags : [genre, "historia", "shorts"],
      aspectRatio,
      videoPath: fs.existsSync(mp4Path) ? `/proyectos/${slug}/final.mp4` : null,
      thumbnailPath: fs.existsSync(thumbPath) ? `/proyectos/${slug}/thumbnail.png` : null,
      subtitlesSrtPath: fs.existsSync(path.join(dir, "subtitles.srt")) ? `/proyectos/${slug}/subtitles.srt` : null,
    });
    fs.writeFileSync(path.join(dir, "publishing_package.json"), JSON.stringify(pkg, null, 2), "utf8");

    const audioMemory = new AudioMemory(audioMemoryPath);
    audioMemory.recordProject({
      slug,
      genre,
      openingType: plan?.openingPlan?.type || "",
      endingType: plan?.endingPlan?.type || "",
      voiceId: plan?.voicePlan?.voiceId || "",
      musicGenre: genre,
      ambientBed,
      sfxIds: Array.isArray(timeline?.sfxEvents) ? timeline.sfxEvents.map((e) => e.sfx) : [],
    });

    const storyMemory = loadStoryMemory(storyMemoryPath);
    for (const sc of scenes) {
      storyMemory.recordScene(sc);
    }
    if (!storyMemory.projectsRecorded.includes(slug)) {
      storyMemory.projectsRecorded.push(slug);
    }
    saveStoryMemory(storyMemoryPath, storyMemory);
    appendCostEntry(costsPath, slug, "package", "local-packager", 1, 0, false);
  });

  // 11. Sync Cloud (opcional)
  execStage("sync_cloud", () => {
    if (!syncCloud) {
      console.log("⏭ Sync nube omitida (modo 100% local).");
      return;
    }
    const plan = readJsonIfExists(planPath, {});
    const ts = readJsonIfExists(tsPath, {});
    const audioMixExists = fs.existsSync(path.join(dir, "audio_mix.mp3"));
    const dbFormat = format === "long" ? "long" : "short";
    const tmpUpsertPath = path.join(dir, "_upsert_project_tmp.json");
    const upsertPayload = {
      slug,
      title,
      topic,
      format: dbFormat,
      status: "en_revision",
      script_text: scriptText,
      audio_path: `/proyectos/${slug}/${audioMixExists ? "audio_mix.mp3" : "audio.mp3"}`,
      captions_path: `/proyectos/${slug}/timestamps.json`,
      video_path: `/proyectos/${slug}/final.mp4`,
      metadata_json: {
        aspect_ratio: aspectRatio,
        subtitle_style: subtitleStyle,
        music_mood: cfg.musicMood || genre,
        visual_style: visualStyle,
        voice_id: plan?.voicePlan?.voiceId || cfg.voiceId || "",
        engine_version: "storytelling-p1-p3",
        ...(ts?.durationMs ? { duration_ms: ts.durationMs } : {}),
      },
    };
    try {
      fs.writeFileSync(tmpUpsertPath, JSON.stringify(upsertPayload, null, 2), "utf8");
      runSubprocess(
        "node",
        ["scripts/db_helper.mjs", "upsert-project", "--file", tmpUpsertPath],
        "Registrar proyecto en Supabase"
      );
    } finally {
      if (fs.existsSync(tmpUpsertPath)) {
        fs.unlinkSync(tmpUpsertPath);
      }
    }
    if (fs.existsSync(scenesPath)) {
      runSubprocess(
        "node",
        ["scripts/db_helper.mjs", "replace-scenes", "--slug", slug, "--file", scenesPath],
        "Registrar escenas en Supabase"
      );
    }
    runSubprocess("node", ["scripts/sync_media.mjs", "--slug", slug], "Sync media a Supabase Storage");
    appendCostEntry(costsPath, slug, "sync_cloud", "supabase-free-storage", 1, 0, false);
  });

  const ledger = readJsonIfExists(costsPath, { totalUsd: 0 });
  state.totalCostUsd = Number(ledger?.totalUsd || 0);
  saveState(state, statePath);

  // 7.0 — Telemetría real de rendimiento por producción
  const perfMetrics = {
    version: "perf-metrics-7.0",
    slug,
    totalDurationMs: Object.values(state.stages).reduce((acc, s) => acc + Number(s.durationMs || 0), 0),
    renderDurationMs: Number(state.stages.render?.durationMs || 0),
    peakRssMb: Number((process.memoryUsage().rss / (1024 * 1024)).toFixed(1)),
    concurrency,
    glMode,
    crf,
    mp4Bytes: fs.existsSync(mp4Path) ? fs.statSync(mp4Path).size : 0,
    totalCostUsd: state.totalCostUsd,
    stageDurationsMs: Object.fromEntries(
      Object.entries(state.stages).map(([k, s]) => [k, Number(s.durationMs || 0)])
    ),
    recordedAt: new Date().toISOString(),
  };
  fs.writeFileSync(path.join(dir, "performance_metrics.json"), JSON.stringify(perfMetrics, null, 2), "utf8");

  console.log(`\n✅ Factory Pipeline completo para '${slug}' (costo total: $${state.totalCostUsd.toFixed(2)})`);
  return state;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
  try {
    runFactoryPipeline(parseFlags(process.argv.slice(2)));
  } catch (err) {
    console.error(`\n❌ ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  }
}
