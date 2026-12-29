#!/usr/bin/env node
/**
 * Prueba dirigida de 8 segundos (cantera: tallar y arrastrar un bloque) en 1080×1920 @ 30 fps.
 * 100% local · Costo $0.00 · Cero APIs de pago · Cero commits/sync.
 *
 * Salida:
 *   public/proyectos/prueba-cantera-8s/final.mp4
 *   public/proyectos/prueba-cantera-8s/frames/frame_01.png .. frame_06.png
 *   public/proyectos/prueba-cantera-8s/narrative_visual_qc.json
 */

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const PROJECT_ROOT = process.cwd();
const SLUG = "prueba-cantera-8s";
const OUT_DIR = path.join(PROJECT_ROOT, "public", "proyectos", SLUG);
const FRAMES_DIR = path.join(OUT_DIR, "frames");

function run(cmd, args, label) {
  console.log(`\n▶ ${label}`);
  const res = spawnSync(cmd, args, {
    cwd: PROJECT_ROOT,
    stdio: "inherit",
    windowsHide: true,
  });
  if (res.status !== 0) {
    throw new Error(`${label} falló (exit ${res.status}).`);
  }
}

function findRemotionFfmpeg() {
  const remDir = path.join(PROJECT_ROOT, "node_modules", "@remotion");
  if (fs.existsSync(remDir)) {
    for (const d of fs.readdirSync(remDir)) {
      if (d.startsWith("compositor-")) {
        const cand = path.join(remDir, d, process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg");
        if (fs.existsSync(cand)) return cand;
      }
    }
  }
  return "ffmpeg";
}

function findRemotionFfprobe() {
  const remDir = path.join(PROJECT_ROOT, "node_modules", "@remotion");
  if (fs.existsSync(remDir)) {
    for (const d of fs.readdirSync(remDir)) {
      if (d.startsWith("compositor-")) {
        const cand = path.join(remDir, d, process.platform === "win32" ? "ffprobe.exe" : "ffprobe");
        if (fs.existsSync(cand)) return cand;
      }
    }
  }
  return "ffprobe";
}

async function main() {
  fs.mkdirSync(FRAMES_DIR, { recursive: true });

  // Guion factual breve (~8.0 s) — cifras verificadas (Smithsonian/PBS/Britannica): ~2.5 t promedio caliza, ~4,500 años
  // Sin personajes inventados ("Merit" eliminada).
  const scriptLines = [
    "[MUSICA: historia] [EMOCION: autoridad] [SFX: chisel_strike] Tallaban caliza con mazo y cincel.",
    "[PAUSA: 80ms] [SFX: rope_haul] Arrastraban bloques de dos toneladas y media.",
    "[PAUSA: 80ms] Gran Pirámide: cuatro mil quinientos años.",
  ];
  const scriptText = scriptLines.join(" ");
  const scriptPath = path.join(OUT_DIR, "script.txt");
  fs.writeFileSync(scriptPath, scriptText + "\n", "utf8");

  const config = {
    title: "Cantera de Guiza: tallado y arrastre (Prueba 8 s)",
    topic: "Prueba visual de 8 s con modelos glTF CC0, contacto real mano-objeto y cortes directos",
    format: "short",
    aspectRatio: "9:16",
    genre: "historia",
    musicMood: "historia",
    ambientBed: "none",
    visualStyle: "3d-animation",
    subtitleStyle: "clean_storytelling",
    voiceId: "es-MX-JorgeNeural",
    voiceRate: "+16%",
    maxSilenceMs: 110,
    maxBudgetUsd: 0,
    thumbnailSeekSec: 1.9,
  };
  fs.writeFileSync(path.join(OUT_DIR, "video_config.json"), JSON.stringify(config, null, 2), "utf8");

  // 1) Voz local real con edge-tts
  run(
    "python",
    [
      "scripts/generar_voz.py",
      "--slug",
      SLUG,
      "--text-file",
      scriptPath,
      "--voice",
      config.voiceId,
      "--rate",
      config.voiceRate,
      "--max-silence-ms",
      String(config.maxSilenceMs),
    ],
    "Generar voz edge-tts (~8 s)"
  );

  const tsData = JSON.parse(fs.readFileSync(path.join(OUT_DIR, "timestamps.json"), "utf8"));
  const words = tsData.words || [];
  const totalMs = Math.max(7000, Number(tsData.durationMs || 8000));
  console.log(`Audio durationMs=${totalMs} (${words.length} palabras)`);

  // Encontrar los dos cortes exactos por palabra clave
  const findMs = (needle, fallback) => {
    const clean = (s) =>
      String(s || "")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
    const hit = words.find((w) => clean(w.word).includes(clean(needle)));
    return hit ? Math.max(1200, Math.min(totalMs - 1400, Number(hit.startMs))) : fallback;
  };

  let cut1 = findMs("arrastraban", Math.round(totalMs * 0.34));
  let cut2 = findMs("piramide", Math.round(totalMs * 0.68));
  if (cut2 > cut1 + 200) {
    // Apuntar al inicio de "Gran" si existe justo antes de "Pirámide"
    const granHit = words.find((w) => String(w.word || "").toLowerCase().includes("gran"));
    if (granHit) cut2 = Number(granHit.startMs);
  }
  // Asegurar que cada corte quede entre 1.8 s y 3.45 s (<= 3.5 s obligatorio)
  cut1 = Math.max(1800, Math.min(3400, cut1));
  cut2 = Math.max(cut1 + 1800, Math.min(cut1 + 3400, cut2));
  if (totalMs - cut2 > 3450) {
    cut2 = Math.max(cut1 + 1800, totalMs - 3400);
  }

  const workerLead = {
    id: "cantero_1",
    x: 42,
    y: 0,
    z_depth: 0.25,
    scale: 1.0,
    pose: "building",
    expression: "neutral",
    outfit: "egyptian_worker",
    outfit_color: "#E8D7B0",
    skin_tone: "#A66A38",
    hair_color: "#1F1612",
    hair_style: "headband",
    accessory: "none",
    gender: "male",
    body_type: "muscular",
    rig_type: "gltf_cc0",
    gltf_model: "Barbarian",
    hand_contact_verified: true,
    speaking: true,
  };

  const workerMate = {
    id: "cantero_2",
    x: 68,
    y: 0,
    z_depth: -0.75,
    scale: 0.96,
    pose: "walking",
    expression: "neutral",
    outfit: "egyptian_worker",
    outfit_color: "#D9B98B",
    skin_tone: "#8D5524",
    hair_color: "#1F1612",
    hair_style: "short",
    accessory: "none",
    gender: "female",
    body_type: "slim",
    rig_type: "gltf_cc0",
    gltf_model: "Rogue",
    hand_contact_verified: true,
    speaking: false,
  };

  const scenes = [
    {
      scene_order: 1,
      start_ms: 0,
      end_ms: cut1,
      background_id: "stage3d_egypt_quarry_workshop",
      camera_motion: "dolly_in",
      shot_type: "medium",
      transition: "hard_cut",
      lighting: "golden_hour",
      render_mode: "historical_3d",
      banner_text: "TALLADO EN CANTERA",
      banner_style: "ribbon_yellow",
      sfx_cue: "chisel_strike",
      speech_bubble: null,
      narration_excerpt: "Tallaban caliza con mazo y cincel.",
      characters_json: [
        {
          ...workerLead,
          x: 42,
          z_depth: 0.2,
          scale: 0.96,
          facing_deg: 56,
          action_name: "build_chisel",
          held_prop: "mallet",
          action_phase: 0.0,
        },
      ],
      scene_actions: [{ actorId: "cantero_1", action: "build_chisel" }],
      interactive_props_3d: [],
      is_approved: true,
    },
    {
      scene_order: 2,
      start_ms: cut1,
      end_ms: cut2,
      background_id: "stage3d_egypt_quarry_workshop",
      camera_motion: "static",
      shot_type: "closeup",
      transition: "hard_cut",
      lighting: "golden_hour",
      render_mode: "historical_3d",
      banner_text: "BLOQUES DE 2.5 TONELADAS",
      banner_style: "ribbon_orange",
      sfx_cue: "rope_haul",
      speech_bubble: null,
      narration_excerpt: "Arrastraban bloques de dos toneladas y media.",
      characters_json: [
        {
          ...workerLead,
          x: 56,
          z_depth: 0.25,
          scale: 0.9,
          facing_deg: 86,
          action_name: "haul_rope",
          held_prop: "rope",
          action_phase: 0.0,
        },
      ],
      scene_actions: [{ actorId: "cantero_1", action: "haul_rope" }],
      interactive_props_3d: [],
      is_approved: true,
    },
    {
      scene_order: 3,
      start_ms: cut2,
      end_ms: totalMs,
      background_id: "stage3d_egypt_quarry_workshop",
      camera_motion: "orbit_drift",
      shot_type: "low_angle",
      transition: "hard_cut",
      lighting: "golden_hour",
      render_mode: "historical_3d",
      banner_text: "4,500 AÑOS EN PIE",
      banner_style: "ribbon_yellow",
      sfx_cue: "chisel_strike",
      speech_bubble: null,
      narration_excerpt: "Gran Pirámide: cuatro mil quinientos años.",
      characters_json: [
        {
          ...workerLead,
          x: 66,
          z_depth: 0.3,
          scale: 0.9,
          facing_deg: 72,
          action_name: "haul_rope",
          held_prop: "rope",
          action_phase: 0.35,
        },
        {
          ...workerMate,
          x: 24,
          z_depth: 0.95,
          scale: 0.88,
          facing_deg: 42,
          action_name: "walk",
          held_prop: "none",
          action_phase: 0.2,
        },
      ],
      scene_actions: [
        { actorId: "cantero_1", action: "haul_rope" },
        { actorId: "cantero_2", action: "walk" },
      ],
      interactive_props_3d: [],
      is_approved: true,
    },
  ];

  fs.writeFileSync(path.join(OUT_DIR, "scenes.json"), JSON.stringify(scenes, null, 2), "utf8");
  console.log(`Cortes exactos: [0..${cut1}] (${((cut1) / 1000).toFixed(2)}s), [${cut1}..${cut2}] (${((cut2 - cut1) / 1000).toFixed(2)}s), [${cut2}..${totalMs}] (${((totalMs - cut2) / 1000).toFixed(2)}s)`);

  // 2) Audio mix procedural historia + SFX diegéticos (sin APIs externas)
  const audioTimeline = {
    slug: SLUG,
    mood: "historia",
    durationMs: totalMs,
    sfxEvents: [
      { sfx: "chisel_strike", atMs: 550, volume: 0.65 },
      { sfx: "impact", atMs: 1650, volume: 0.55 },
      { sfx: "rope_haul", atMs: cut1 + 250, volume: 0.62 },
      { sfx: "compass_chime", atMs: cut2 + 450, volume: 0.45 },
    ],
  };
  const timelinePath = path.join(OUT_DIR, "audio_timeline.json");
  fs.writeFileSync(timelinePath, JSON.stringify(audioTimeline, null, 2), "utf8");

  run(
    "python",
    ["scripts/audio_engine.py", "--slug", SLUG, "--music-mood", "historia", "--scenes-file", path.join(OUT_DIR, "scenes.json")],
    "Mezclar audio historia + SFX diegéticos ($0)"
  );

  const mixedAudio = path.join(OUT_DIR, "audio_mix.mp3");
  const audioPath = fs.existsSync(mixedAudio)
    ? `/proyectos/${SLUG}/audio_mix.mp3`
    : `/proyectos/${SLUG}/audio.mp3`;

  const durationInFrames = Math.max(210, Math.ceil((totalMs / 1000) * 30));
  const props = {
    scenes,
    audioUrl: audioPath,
    captions: words,
    durationInFrames,
    subtitleStyle: "clean_storytelling",
  };
  const propsPath = path.join(OUT_DIR, "remotion_props.json");
  fs.writeFileSync(propsPath, JSON.stringify(props, null, 2), "utf8");

  // 3) Render MP4 1080×1920 @ 30 fps con Remotion SwiftShader
  const outMp4 = path.join(OUT_DIR, "final.mp4");
  const remotionCli = path.join(PROJECT_ROOT, "node_modules", "@remotion", "cli", "remotion-cli.js");
  run(
    process.execPath,
    [
      remotionCli,
      "render",
      "src/remotion/index.ts",
      "MainVideo",
      outMp4,
      `--props=${propsPath}`,
      "--gl=swiftshader",
      "--concurrency=2",
      "--timeout=120000",
    ],
    `Render Remotion ${SLUG} (1080x1920, ${durationInFrames} frames)`
  );

  // 4) Extraer 6 cuadros individuales exactos del MP4
  const ffprobe = findRemotionFfprobe();
  const ffmpeg = findRemotionFfmpeg();
  const durRes = spawnSync(
    ffprobe,
    ["-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", outMp4],
    { encoding: "utf8", windowsHide: true }
  );
  const actualDur = Math.max(6.0, parseFloat(durRes.stdout.trim()) || totalMs / 1000);
  const c1s = cut1 / 1000;
  const c2s = cut2 / 1000;

  const sampleTimes = [
    Math.min(c1s - 0.5, 0.45),                      // frame_01: preparación / alzar mazo (cyclePhase ~0.36)
    Math.max(0.9, Math.min(c1s - 0.2, 1.98)),       // frame_02: impacto mazo -> cincel -> fragmentos (cyclePhase ~0.70)
    Math.min(c2s - 0.8, c1s + 0.35),                // frame_03: inicio arrastre (bloque posición A)
    Math.max(c1s + 1.0, c2s - 0.35),                // frame_04: avance real (bloque posición B)
    Math.min(actualDur - 1.1, c2s + 0.55),          // frame_05: ángulo heroico equipo + pirámide
    Math.max(c2s + 0.9, actualDur - 0.45),          // frame_06: cierre limpio sin fantasma
  ];

  console.log(`\n▶ Extrayendo 6 cuadros de ${actualDur.toFixed(2)}s MP4:`);
  sampleTimes.forEach((sec, idx) => {
    const outPng = path.join(FRAMES_DIR, `frame_0${idx + 1}.png`);
    const r = spawnSync(
      ffmpeg,
      ["-y", "-v", "error", "-ss", sec.toFixed(3), "-i", outMp4, "-frames:v", "1", outPng],
      { stdio: "inherit", windowsHide: true }
    );
    if (r.status !== 0 || !fs.existsSync(outPng)) {
      throw new Error(`No se pudo extraer frame_0${idx + 1}.png en t=${sec.toFixed(2)}s`);
    }
    console.log(`  ✓ ${outPng} (t=${sec.toFixed(2)}s)`);
  });

  // Miniatura real (frame_02 muestra el golpe y fragmentos) + QC video para Supabase
  const thumbDst = path.join(OUT_DIR, "thumbnail.png");
  fs.copyFileSync(path.join(FRAMES_DIR, "frame_02.png"), thumbDst);

  // 5) Correr QC v3 bloqueante + QC video estándar (contact_sheet.png + qc_report.json)
  run(
    "python",
    ["scripts/qc_narrative_visual.py", "--slug", SLUG],
    "Ejecutar QC v3 bloqueante sobre prueba-cantera-8s"
  );
  run(
    "python",
    ["scripts/qc_video.py", "--slug", SLUG],
    "Ejecutar QC audiovisual estándar sobre prueba-cantera-8s"
  );
  console.log(`\n✅ Prueba 8 s completada en ${outMp4}`);
}

main().catch((err) => {
  console.error("❌ Error:", err);
  process.exit(1);
});
