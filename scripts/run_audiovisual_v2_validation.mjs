#!/usr/bin/env node
/**
 * Fase 10 — Validación Real de Audiovisual Experience 2.0 + 3 de los 10 Estilos Nuevos ($0).
 * Produce 3 MP4 reales (1080x1920, 30 fps, H.264/AAC) compartiendo AudioMemory + StoryMemory:
 *   1. av2-doc-ciencia-sonido      (Documental científico · blueprint · es-ES-AlvaroNeural · ciencia)
 *   2. av2-misterio-estacion-eco   (Terror/misterio · ink-silhouette · es-MX-DaliaNeural · terror)
 *   3. av2-aventura-ciudad-cristal (Aventura · low-poly-90s · es-CO-GonzaloNeural · aventura)
 *
 * Genera:
 *   - public/proyectos/<slug>/final.mp4 + audio_mix.mp3 + audio_report.json + audio_timeline.json
 *   - public/proyectos/audiovisual_v2_comparison.json
 *   - public/proyectos/audiovisual_v2_3videos_comparison.png (3x4 grid para inspección visual)
 */

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { AudioMemory, computeProjectAudioDiversity } from "../src/lib/audiovisual/audioMemory.mjs";
import { buildAudioTimeline } from "../src/lib/audiovisual/audioStorytelling.mjs";
import { planEnding } from "../src/lib/audiovisual/endingDirector.mjs";
import { planOpening } from "../src/lib/audiovisual/openingDirector.mjs";
import { planVoicePerformance } from "../src/lib/audiovisual/voiceDirector.mjs";
import { loadStoryMemory, saveStoryMemory } from "../src/lib/creative/storyMemory.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, "..");
const PROJECTS_ROOT = path.join(PROJECT_ROOT, "public", "proyectos");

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

const SPECS = [
  {
    slug: "av2-doc-ciencia-sonido",
    title: "Cómo el sonido puede levitar objetos reales",
    topic: "Levitación acústica y ondas estacionarias explicadas como experimento",
    genre: "ciencia",
    visualStyle: "blueprint",
    subtitleStyle: "neon_cyan",
    ambientBed: "laboratorio",
    genderPreference: "male",
    preferredVoice: "es-ES-AlvaroNeural",
    preferredOpening: "visual_experiment",
    preferredEnding: "final_revelation",
    emotionArc: ["curiosidad", "autoridad", "sorpresa", "autoridad"],
    script: `[MUSICA: ciencia] [AMBIENTE: laboratorio] [EMOCION: autoridad] [SFX: lab_hum_pulse] Observa esta gota suspendida en el aire. No hay imanes ni cables invisibles. [PAUSA: 350ms] [EMOCION: curiosidad] [SFX: sonar_pulse] Lo que la sostiene es únicamente [ENFASIS: sonido puro] rebotando entre dos emisores. [PAUSA: 300ms] [EMOCION: autoridad] Cuando dos ondas idénticas chocan de frente, forman una onda estacionaria con puntos llamados nodos donde la presión se equilibra. [PAUSA: 320ms] [EMOCION: sorpresa] [SFX: crystal_ping] Si ajustas la frecuencia a [ENFASIS: cuarenta mil hercios], el ojo humano no ve nada y el oído no escucha nada, pero la materia flota. [PAUSA: 350ms] [EMOCION: autoridad] Hoy los laboratorios usan esta física para manipular gotas químicas sin tocarlas jamás.`,
    rawScenes: [
      { bg: "sim_tech_ai", banner: "LEVITACIÓN SIN IMANES", camera: "push_in_lento", shot: "detail", transition: "hard_cut", char: { id: "narrador", x: 30, y: 80, scale: 1.0, pose: "pointing", expression: "thinking", outfit: "doctor", accessory: "glasses", age_stage: "adulto" }, prop: { kind: "monitor_ecg", x: 68, y: 46, scale: 1.05 }, effect: "grid_pulse", asset: { kind: "wave_field", x: 64, y: 50, scale: 1.0, label: "40 kHz" } },
      { bg: "clinica_rural", banner: "ONDA ESTACIONARIA", camera: "zoom_in", shot: "medium_close", transition: "cross_dissolve", char: { id: "narrador", x: 70, y: 80, scale: 1.05, pose: "operating", expression: "curious", outfit: "doctor", accessory: "glasses", age_stage: "adulto" }, prop: { kind: "laptop", x: 32, y: 48, scale: 1.05 }, effect: "floating_particles", asset: { kind: "crystal_lattice", x: 35, y: 44, scale: 0.9 } },
      { bg: "sim_brain_neurons", banner: "DESCUBRE EL NODO", camera: "orbit_drift", shot: "close_up", transition: "cross_dissolve", char: { id: "narrador", x: 26, y: 82, scale: 1.15, pose: "hands_up", expression: "shocked", outfit: "doctor", accessory: "glasses", age_stage: "adulto" }, prop: { kind: "cerebro", x: 68, y: 44, scale: 1.0 }, effect: "bloom", asset: { kind: "sonar_ring", x: 62, y: 48, scale: 1.1, label: "NODO 0" } },
      { bg: "sim_tech_ai", banner: "40,000 HERCIOS", camera: "rack_focus", shot: "detail", transition: "slide_left", char: { id: "narrador", x: 72, y: 80, scale: 1.0, pose: "pointing", expression: "proud", outfit: "doctor", accessory: "glasses", age_stage: "adulto" }, prop: { kind: "reloj", x: 32, y: 46, scale: 1.05 }, effect: "grid_pulse", asset: { kind: "wave_field", x: 40, y: 46, scale: 1.1 } },
      { bg: "sim_solar_system", banner: "FÍSICA SIN CONTACTO", camera: "dolly_out", shot: "medium_close", transition: "cross_dissolve", char: { id: "narrador", x: 50, y: 80, scale: 1.1, pose: "idle", expression: "happy", outfit: "doctor", accessory: "glasses", age_stage: "adulto" }, prop: { kind: "tierra", x: 50, y: 40, scale: 1.1 }, effect: "floating_particles", asset: { kind: "sonar_ring", x: 50, y: 42, scale: 1.15 } },
    ],
  },
  {
    slug: "av2-misterio-estacion-eco",
    title: "La estación subterránea que repite voces del pasado",
    topic: "Un fenómeno acústico real convertido en relato de misterio subterráneo",
    genre: "terror",
    visualStyle: "ink-silhouette",
    subtitleStyle: "cinematic_glow",
    ambientBed: "estacion_abandonada",
    genderPreference: "female",
    preferredVoice: "es-MX-DaliaNeural",
    preferredOpening: "mystery_tease",
    preferredEnding: "cliffhanger_suspense",
    emotionArc: ["suspenso", "curiosidad", "suspenso", "sorpresa"],
    script: `[MUSICA: terror] [AMBIENTE: estacion_abandonada] [EMOCION: suspenso] [SFX: metal_creak] A las tres de la madrugada, [PAUSA: 450ms] nadie baja al andén cuatro. [PAUSA: 420ms] [SFX: distant_whisper] Los guardias juran que las paredes repiten pasos y murmullos horas después de cerrar la estación. [PAUSA: 400ms] [EMOCION: curiosidad] [SFX: tunnel_echo] Al principio pensaron en una falla eléctrica o una broma cruel. [PAUSA: 350ms] [EMOCION: suspenso] Pero cuando grabaron el túnel vacío, el audio reveló [ENFASIS: una conversación completa] ocurrida diez segundos antes. [PAUSA: 450ms] El aire frío y el concreto curvo atrapan el sonido como un fantasma de piedra. [PAUSA: 500ms] [EMOCION: suspenso] [SFX: sub_drop] Solo queda una duda: ¿quién pronunció mi nombre al final del túnel?`,
    rawScenes: [
      { bg: "calle_noche", banner: "3:00 A. M. · ANDÉN 4", camera: "dolly_out", shot: "close_up", transition: "hard_cut", char: { id: "exploradora", x: 32, y: 80, scale: 1.12, pose: "walking", expression: "scared", outfit: "street", accessory: "none", age_stage: "joven" }, prop: { kind: "reloj", x: 70, y: 38, scale: 1.0 }, effect: "atmospheric_fog", asset: { kind: "shadow_arch", x: 52, y: 50, scale: 1.1 } },
      { bg: "urgencias", banner: "MUROS QUE SUSURRAN", camera: "handheld", shot: "medium_close", transition: "cross_dissolve", char: { id: "exploradora", x: 68, y: 82, scale: 1.1, pose: "idle", expression: "tired", outfit: "street", accessory: "none", age_stage: "joven" }, prop: { kind: "puerta", x: 30, y: 52, scale: 1.1 }, effect: "atmospheric_fog", asset: { kind: "sound_echo", x: 34, y: 45, scale: 1.0 } },
      { bg: "calle_noche", banner: "DESCUBRE EL ECO", camera: "push_in_lento", shot: "detail", transition: "cross_dissolve", char: { id: "exploradora", x: 28, y: 82, scale: 1.18, pose: "pointing", expression: "shocked", outfit: "street", accessory: "none", age_stage: "joven" }, prop: { kind: "telefono", x: 68, y: 50, scale: 1.05 }, effect: "film_grain", asset: { kind: "sonar_ring", x: 66, y: 48, scale: 0.95, label: "-10 s" } },
      { bg: "urgencias", banner: "CONCRETO CURVO", camera: "orbit_drift", shot: "medium_close", transition: "hard_cut", char: { id: "exploradora", x: 54, y: 80, scale: 1.05, pose: "arms_crossed", expression: "thinking", outfit: "street", accessory: "none", age_stage: "joven" }, prop: { kind: "ventana", x: 32, y: 42, scale: 1.0 }, effect: "atmospheric_fog", asset: { kind: "shadow_arch", x: 50, y: 46, scale: 1.15 } },
      { bg: "calle_noche", banner: "¿QUIÉN HABLA?", camera: "zoom_in", shot: "close_up", transition: "flash_white", char: { id: "exploradora", x: 50, y: 84, scale: 1.25, pose: "hands_up", expression: "scared", outfit: "street", accessory: "none", age_stage: "joven" }, prop: { kind: "puerta", x: 50, y: 42, scale: 1.0 }, effect: "film_grain", asset: { kind: "sound_echo", x: 50, y: 44, scale: 1.2 } },
    ],
  },
  {
    slug: "av2-aventura-ciudad-cristal",
    title: "La expedición hacia la ciudad sumergida de cristal",
    topic: "Aventura cinematográfica en una cueva marina llena de cristales luminosos",
    genre: "aventura",
    visualStyle: "low-poly-90s",
    subtitleStyle: "kinetic",
    ambientBed: "cueva_cristal",
    genderPreference: "male",
    preferredVoice: "es-CO-GonzaloNeural",
    preferredOpening: "immediate_action",
    preferredEnding: "cinematic_conclusion",
    emotionArc: ["entusiasmo", "urgencia", "sorpresa", "tranquilidad"],
    script: `[MUSICA: aventura] [AMBIENTE: cueva_cristal] [EMOCION: entusiasmo] [SFX: jet_flyby] ¡Arrancamos el descenso directo al abismo azul! [PAUSA: 240ms] [EMOCION: urgencia] [SFX: water_splash] Las corrientes empujan nuestra cápsula entre columnas gigantes de roca sumergida. [PAUSA: 250ms] [EMOCION: sorpresa] [SFX: crystal_chime] De pronto, las luces del sonar atraviesan una grieta y descubren [ENFASIS: una ciudad entera de cristal] brillando bajo el océano. [PAUSA: 350ms] Cada torre natural creció durante miles de años con minerales disueltos en agua tibia. [PAUSA: 320ms] [EMOCION: tranquilidad] [SFX: horizon_chord] Apagamos los motores, dejamos que el silencio nos envuelva, y entendemos que el planeta aún guarda mundos sin mapear.`,
    rawScenes: [
      { bg: "oceano", banner: "DESCENSO AL ABISMO", camera: "whip_pan", shot: "tracking", transition: "slide_left", char: { id: "viajero", x: 26, y: 78, scale: 1.05, pose: "running", expression: "happy", outfit: "casual", accessory: "glasses", age_stage: "joven" }, prop: { kind: "olas", x: 56, y: 66, scale: 1.15 }, effect: "speed_lines", asset: { kind: "crystal_spire", x: 74, y: 48, scale: 1.0 } },
      { bg: "sim_ocean", banner: "CORRIENTES DEL ABISMO", camera: "handheld", shot: "medium_close", transition: "zoom_in", char: { id: "viajero", x: 72, y: 78, scale: 1.08, pose: "jumping", expression: "shocked", outfit: "casual", accessory: "glasses", age_stage: "joven" }, prop: { kind: "mapa", x: 32, y: 48, scale: 1.05 }, effect: "floating_particles", asset: { kind: "bubble_column", x: 36, y: 52, scale: 1.0 } },
      { bg: "oceano", banner: "DESCUBRE LA CIUDAD", camera: "rack_focus", shot: "detail", transition: "flash_white", char: { id: "viajero", x: 28, y: 80, scale: 1.14, pose: "hands_up", expression: "happy", outfit: "casual", accessory: "glasses", age_stage: "joven" }, prop: { kind: "olas", x: 52, y: 70, scale: 1.0 }, effect: "bloom", asset: { kind: "crystal_spire", x: 64, y: 44, scale: 1.25, label: "CRISTAL" } },
      { bg: "sim_ocean", banner: "MILES DE AÑOS", camera: "orbit_drift", shot: "medium_close", transition: "cross_dissolve", char: { id: "viajero", x: 66, y: 80, scale: 1.05, pose: "pointing", expression: "proud", outfit: "casual", accessory: "glasses", age_stage: "joven" }, prop: { kind: "reloj", x: 30, y: 46, scale: 1.0 }, effect: "floating_particles", asset: { kind: "crystal_spire", x: 32, y: 48, scale: 1.1 } },
      { bg: "oceano", banner: "MUNDOS SIN MAPEAR", camera: "dolly_out", shot: "medium_close", transition: "cross_dissolve", char: { id: "viajero", x: 50, y: 78, scale: 1.1, pose: "idle", expression: "happy", outfit: "casual", accessory: "glasses", age_stage: "joven" }, prop: { kind: "tierra", x: 50, y: 40, scale: 1.1 }, effect: "volumetric_rays", asset: { kind: "crystal_spire", x: 50, y: 50, scale: 1.15 } },
    ],
  },
];

function runCmd(cmd, args, label) {
  console.log(`\n▶ ${label}`);
  const res = spawnSync(cmd, args, {
    cwd: PROJECT_ROOT,
    stdio: "inherit",
    shell: process.platform === "win32" && cmd === "npx",
  });
  if (res.status !== 0) {
    throw new Error(`Falló '${label}' (exit ${res.status})`);
  }
}

function mapAssetToProceduralKind(kind) {
  const allowed = {
    wave_field: "wave_ribbon",
    crystal_lattice: "crystal_cluster",
    sonar_ring: "energy_ring",
    shadow_arch: "stone_arch",
    sound_echo: "energy_ring",
    crystal_spire: "crystal_cluster",
    bubble_column: "energy_ring",
  };
  return allowed[kind] || "crystal_cluster";
}

function buildScenesWithTimestamps(rawScenes, durationMs) {
  // Divide cada beat en 2 sub-escenas (~3.0-3.9 s, 10 escenas totales) para ritmo short <= 4.2 s
  const altCameras = ["push_in_lento", "close_up", "zoom_in", "orbit_drift", "dolly_out"];
  const altShots = ["medium_close", "close_up", "detail"];
  const expanded = [];
  for (let i = 0; i < rawScenes.length; i += 1) {
    const rs = rawScenes[i];
    expanded.push(rs);
    expanded.push({
      ...rs,
      camera: altCameras[(i + 1) % altCameras.length],
      shot: rs.shot === "close_up" ? "detail" : altShots[(i + 1) % altShots.length],
      transition: "hard_cut",
      char: {
        ...rs.char,
        scale: Number(((rs.char.scale || 1.0) + 0.08).toFixed(2)),
        pose: rs.char.pose === "pointing" ? "hands_up" : rs.char.pose === "idle" ? "pointing" : rs.char.pose,
      },
    });
  }
  const count = expanded.length;
  const segMs = durationMs / count;
  return expanded.map((rs, idx) => {
    const startMs = Math.round(idx * segMs);
    const endMs = idx === count - 1 ? durationMs : Math.round((idx + 1) * segMs);
    return {
      scene_order: idx + 1,
      start_ms: startMs,
      end_ms: endMs,
      background_id: rs.bg,
      camera_motion: rs.camera,
      shot_type: rs.shot,
      transition: rs.transition,
      banner_text: rs.banner,
      banner_style: idx === 4 || idx === 5 ? "alert" : "info",
      effect_id: rs.effect,
      characters_json: [{ ...rs.char, speaking: true }],
      props_json: [rs.prop],
      procedural_assets_json: [
        {
          id: `asset-${idx + 1}`,
          kind: mapAssetToProceduralKind(rs.asset.kind),
          x: rs.asset.x,
          y: rs.asset.y,
          scale: rs.asset.scale,
          layer: "back",
        },
      ],
      is_approved: true,
    };
  });
}

function generateThumbnailFromMp4(mp4Path, thumbPath) {
  const ffmpeg = findRemotionBinary("ffmpeg");
  runCmd(
    ffmpeg,
    ["-y", "-v", "error", "-ss", "0.5", "-i", mp4Path, "-frames:v", "1", thumbPath],
    `Miniatura thumbnail.png (${path.basename(path.dirname(mp4Path))})`
  );
}

function main() {
  const audioMemory = new AudioMemory(path.join(PROJECTS_ROOT, "_audio_memory.json"));
  const storyMemPath = path.join(PROJECTS_ROOT, "_story_memory.json");
  const storyMemory = loadStoryMemory(storyMemPath);
  const summaries = [];

  for (const spec of SPECS) {
    console.log(`\n==============================`);
    console.log(`🎬 PRODUCIENDO: ${spec.slug} (${spec.genre} · ${spec.visualStyle})`);
    console.log(`==============================`);
    const dir = path.join(PROJECTS_ROOT, spec.slug);
    fs.mkdirSync(dir, { recursive: true });

    const openingPlan = planOpening({
      genre: spec.genre,
      topic: spec.topic,
      preferredOpening: spec.preferredOpening,
      memory: audioMemory,
    });
    const voicePlan = planVoicePerformance({
      genre: spec.genre,
      genderPreference: spec.genderPreference,
      preferredVoice: spec.preferredVoice,
      emotionArc: spec.emotionArc,
      memory: audioMemory,
    });
    const endingPlan = planEnding({
      genre: spec.genre,
      topic: spec.topic,
      openingType: openingPlan.type,
      preferredEnding: spec.preferredEnding,
      memory: audioMemory,
    });

    const scriptPath = path.join(dir, "script.txt");
    fs.writeFileSync(scriptPath, spec.script, "utf8");

    // 4. Reutilizar audio.mp3 + audio_mix.mp3 ya generados en av2-doc-ciencia-sonido si existen
    const existingAudio = path.join(dir, "audio.mp3");
    if (!fs.existsSync(existingAudio) || spec.slug !== "av2-doc-ciencia-sonido") {
      runCmd(
        "python",
        [
          "scripts/generar_voz.py",
          "--slug",
          spec.slug,
          "--text-file",
          scriptPath,
          "--voice",
          voicePlan.voiceId,
          "--rate=+2%",
        ],
        `1/5 Voz edge-tts (${voicePlan.voiceId})`
      );
    } else {
      console.log(`\n▶ 1/5 Voz edge-tts reutilizada (${voicePlan.voiceId})`);
    }

    const ts = JSON.parse(fs.readFileSync(path.join(dir, "timestamps.json"), "utf8"));
    const scenes = buildScenesWithTimestamps(spec.rawScenes, ts.durationMs);
    fs.writeFileSync(path.join(dir, "scenes.json"), JSON.stringify(scenes, null, 2), "utf8");

    // 2. Audio Storytelling Timeline (sin whoosh/banner spam)
    const timeline = buildAudioTimeline({
      slug: spec.slug,
      scenes,
      openingPlan,
      endingPlan,
      voicePlan,
      genre: spec.genre,
      ambientBed: spec.ambientBed,
      durationMs: ts.durationMs,
    });
    const timelinePath = path.join(dir, "audio_timeline.json");
    fs.writeFileSync(timelinePath, JSON.stringify(timeline, null, 2), "utf8");

    // 3. Audio Engine 2.0 (9 géneros evolutivos + 12 categorías SFX estéreo + Audio QC real)
    runCmd(
      "python",
      [
        "scripts/audio_engine.py",
        "--slug",
        spec.slug,
        "--music-mood",
        spec.genre,
        "--ambient",
        spec.ambientBed,
        "--timeline-file",
        timelinePath,
      ],
      `2/5 Audio Engine 2.0 (${spec.genre} + ${spec.ambientBed})`
    );

    const audioReport = JSON.parse(fs.readFileSync(path.join(dir, "audio_report.json"), "utf8"));

    // Calcular diversidad sonora antes de registrar
    const entryPlan = {
      slug: spec.slug,
      genre: spec.genre,
      openingType: openingPlan.type,
      endingType: endingPlan.type,
      voiceId: voicePlan.voiceId,
      musicGenre: spec.genre,
      ambientBed: spec.ambientBed,
      sfxIds: timeline.sfxEvents.map((e) => e.sfx),
    };
    const diversityVsPrev = computeProjectAudioDiversity(entryPlan, audioMemory);
    audioMemory.recordProject(entryPlan);
    for (const sc of scenes) {
      storyMemory.recordScene(sc);
    }
    if (!storyMemory.projectsRecorded.includes(spec.slug)) {
      storyMemory.projectsRecorded.push(spec.slug);
    }
    saveStoryMemory(storyMemPath, storyMemory);

    // 4. Render real MP4 con Remotion + estilo visual de la captura
    const durationInFrames = Math.max(90, Math.ceil((ts.durationMs / 1000) * 30));
    const renderProps = {
      scenes,
      audioUrl: `/proyectos/${spec.slug}/audio_mix.mp3`,
      captions: ts.words || [],
      durationInFrames,
      subtitleStyle: spec.subtitleStyle,
      visualStylePreset: spec.visualStyle,
      showPodcastVisualizer: false,
    };
    const propsPath = path.join(dir, "_render_props.json");
    fs.writeFileSync(propsPath, JSON.stringify(renderProps, null, 2), "utf8");

    const mp4Path = path.join(dir, "final.mp4");
    runCmd(
      "npx",
      [
        "remotion",
        "render",
        "src/remotion/index.ts",
        "MainVideo",
        mp4Path,
        `--props=${propsPath}`,
        "--codec=h264",
        "--crf=25",
        "--concurrency=4",
        "--log=error",
      ],
      `3/5 Render Remotion (${spec.visualStyle})`
    );

    // 5. Miniatura + QC de video real (ffprobe)
    const thumbPath = path.join(dir, "thumbnail.png");
    generateThumbnailFromMp4(mp4Path, thumbPath);
    console.log(`\n▶ 4/5 QC video (${spec.slug})`);
    spawnSync("python", ["scripts/qc_video.py", "--slug", spec.slug], {
      cwd: PROJECT_ROOT,
      stdio: "inherit",
    });
    const qcReportPath = path.join(dir, "qc_report.json");
    const qcReport = fs.existsSync(qcReportPath)
      ? JSON.parse(fs.readFileSync(qcReportPath, "utf8"))
      : null;

    summaries.push({
      slug: spec.slug,
      title: spec.title,
      genre: spec.genre,
      visualStyle: spec.visualStyle,
      durationSec: Number((ts.durationMs / 1000).toFixed(2)),
      wordCount: ts.wordCount,
      opening: { type: openingPlan.type, label: openingPlan.label },
      voice: { id: voicePlan.voiceId, gender: voicePlan.gender, locale: voicePlan.locale, emotionsApplied: ts.voicePerformance?.emotionsApplied || [], emphasisCount: ts.voicePerformance?.emphasisCount || 0 },
      music: { genre: spec.genre, resolution: endingPlan.musicResolution, evolutionDeltaDb: audioReport.musicEvolutionDeltaDb },
      ambient: spec.ambientBed,
      sfx: { total: audioReport.sfxCount, unique: audioReport.sfxUniqueCount, categories: audioReport.sfxCategoriesUsed, consecutiveRepeats: audioReport.consecutiveSfxRepeats },
      ending: { type: endingPlan.type, label: endingPlan.label },
      audioQc: {
        score: audioReport.overallAudioScore,
        passed: audioReport.passed,
        integratedLufs: audioReport.integratedLufs,
        truePeakDbtp: audioReport.truePeakDbtp,
        loudnessMethod: audioReport.loudnessMethod,
        voiceToMusicSnrDb: audioReport.voiceToMusicSnrDb,
        duckingDepthDb: audioReport.duckingDepthDb,
        narrationClarityRatio: audioReport.narrationClarityRatio,
        clippingDetected: audioReport.clippingDetected,
        defects: audioReport.defects,
      },
      videoQc: qcReport ? { passed: qcReport.passed, width: qcReport.width, height: qcReport.height, fps: qcReport.fps, sizeMb: Number((fs.statSync(mp4Path).size / (1024 * 1024)).toFixed(2)) } : null,
      diversityVsPrev,
      mp4Path: `public/proyectos/${spec.slug}/final.mp4`,
    });
  }

  // Genera comparativa 3x4 PNG y audiovisual_v2_comparison.json con Pillow (sin depender de ffmpeg xstack)
  runCmd("python", ["scripts/build_audiovisual_v2_grid.py"], "Comparativa visual 3x4 PNG (Pillow)");
  const compPath = path.join(PROJECTS_ROOT, "audiovisual_v2_comparison.json");
  console.log("\n✅ COMPARATIVA GENERADA:", compPath);
  if (fs.existsSync(compPath)) {
    console.log(fs.readFileSync(compPath, "utf8"));
  }
}

main();
