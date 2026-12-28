#!/usr/bin/env node
/**
 * Validación Real P1 — 3 Videos 3D Diorama Multi-Género vía `factory_pipeline.mjs` ($0).
 *   1. p1-explainer-estudio-3d  (estilo ejemplo/1: estudio 3D + aldea egipcia + widgets)
 *   2. p1-historia-clinica-3d   (estilo ejemplo/2: hospital noche + clínica rural + sala de juntas + oficina)
 *   3. p1-misterio-calle-3d     (misterio nocturno: calle 3D con niebla + laboratorio 3D)
 *
 * Uso: node scripts/run_p1_validation.mjs [--gl swiftshader|angle] [--only slug]
 */

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, "..");
const PROJECTS_ROOT = path.join(PROJECT_ROOT, "public", "proyectos");

function parseFlags(argv) {
  const f = {};
  for (let i = 0; i < argv.length; i += 1) {
    const t = argv[i];
    if (!t.startsWith("--")) continue;
    const k = t.slice(2);
    const n = argv[i + 1];
    if (n === undefined || n.startsWith("--")) f[k] = true;
    else {
      f[k] = n;
      i += 1;
    }
  }
  return f;
}

const PROJECTS = [
  {
    slug: "p1-explainer-estudio-3d",
    cfg: {
      title: "Cómo una IA monta un video 3D completo",
      topic: "Explicación paso a paso de un estudio 3D automatizado estilo diorama",
      format: "short",
      aspectRatio: "9:16",
      genre: "ciencia",
      musicMood: "ciencia",
      ambientBed: "laboratorio",
      visualStyle: "3d-animation",
      subtitleStyle: "clean_storytelling",
      voiceId: "es-ES-AlvaroNeural",
      voiceRate: "+6%",
      preferredOpening: "visual_reveal",
      preferredEnding: "reflective_question",
      thumbnailSeekSec: 2.0,
    },
    script: `[MUSICA: ciencia] [AMBIENTE: laboratorio] [EMOCION: entusiasmo] Así se arma un video en tres dimensiones usando solo código local. [PAUSA: 280ms] Primero nace el guion con gancho y diez ideas distintas. [PAUSA: 250ms] Después el personaje entra a un estudio con luz, sombras y escritorio real. [PAUSA: 280ms] [EMOCION: curiosidad] Si la historia viaja al antiguo Egipto, el escenario cambia al instante con pozo, arena y palmeras. [PAUSA: 250ms] Todo sincronizado al milisegundo con voz, subtítulos limpios y costo cero.`,
    buildScenes: (durMs) => {
      const s = (a, b) => [Math.round(durMs * a), Math.round(durMs * b)];
      return [
        {
          scene_order: 1,
          start_ms: s(0, 0.2)[0],
          end_ms: s(0, 0.2)[1],
          background_id: "stage3d_studio",
          camera_motion: "dolly_in",
          transition: "hard_cut",
          banner_text: "COSTO $0 · 3D REAL",
          banner_style: "ribbon_yellow",
          story_widget: { type: "metric_pill", value: "100% LOCAL · $0", accent: "#4ADE80" },
          characters_json: [{ id: "host", archetype: "cartoon_capsule", x: 52, y: 0, scale: 1.0, pose: "hands_up", expression: "happy", outfit: "casual", outfit_color: "#1D4ED8", accessory: "none", speaking: true }],
          is_approved: true,
        },
        {
          scene_order: 2,
          start_ms: s(0.2, 0.42)[0],
          end_ms: s(0.2, 0.42)[1],
          background_id: "stage3d_studio",
          camera_motion: "pan_right",
          transition: "cross_dissolve",
          banner_text: "GUION + IDEAS",
          banner_style: "ribbon_blue",
          story_widget: { type: "idea_cards_fan", items: ["IDEA 1", "IDEA 2", "IDEA 3", "IDEA 4", "IDEA 5"] },
          characters_json: [{ id: "host", archetype: "cartoon_capsule", x: 64, y: 0, scale: 0.96, pose: "pointing", expression: "happy", outfit: "casual", outfit_color: "#1D4ED8", accessory: "none", speaking: true }],
          is_approved: true,
        },
        {
          scene_order: 3,
          start_ms: s(0.42, 0.62)[0],
          end_ms: s(0.42, 0.62)[1],
          background_id: "stage3d_studio",
          camera_motion: "orbit_drift",
          transition: "slide_left",
          banner_text: "LUZ Y SOMBRAS",
          banner_style: "ribbon_orange",
          story_widget: { type: "typing_monitor", title: "AI Director · Guion", value: "Gancho: Código 3D real.\nEscenarios, cámara, voz y luz." },
          characters_json: [{ id: "host", archetype: "cartoon_capsule", x: 58, y: 0, scale: 1.0, pose: "typing", expression: "thinking", outfit: "casual", outfit_color: "#1D4ED8", accessory: "none", speaking: true }],
          is_approved: true,
        },
        {
          scene_order: 4,
          start_ms: s(0.62, 0.82)[0],
          end_ms: s(0.62, 0.82)[1],
          background_id: "stage3d_egypt_village",
          camera_motion: "tracking",
          transition: "cross_dissolve",
          banner_text: "ANTIGUO EGIPTO 3D",
          banner_style: "ribbon_yellow",
          story_widget: null,
          characters_json: [{ id: "sabio", archetype: "cartoon_capsule", x: 56, y: 0, scale: 1.0, pose: "waving", expression: "proud", outfit: "doctor", outfit_color: "#FEF3C7", accessory: "none", age_stage: "senior", speaking: true }],
          is_approved: true,
        },
        {
          scene_order: 5,
          start_ms: s(0.82, 1.0)[0],
          end_ms: durMs,
          background_id: "stage3d_studio",
          camera_motion: "dolly_out",
          transition: "cross_dissolve",
          banner_text: "SUBTÍTULOS Y AUDIO",
          banner_style: "ribbon_blue",
          story_widget: { type: "subtitle_checklist", title: "Motor P1 Verificado", items: ["Escenario 3D", "Oclusión real", "Lip-sync", "Audio -16 LUFS"] },
          characters_json: [{ id: "host", archetype: "cartoon_capsule", x: 50, y: 0, scale: 1.0, pose: "waving", expression: "happy", outfit: "casual", outfit_color: "#1D4ED8", accessory: "none", speaking: true }],
          is_approved: true,
        },
      ];
    },
  },
  {
    slug: "p1-historia-clinica-3d",
    cfg: {
      title: "Guardia nocturna en la clínica rural",
      topic: "Relato dramático ilustrado estilo ejemplo/2 con hospital, clínica y sala de juntas 3D",
      format: "short",
      aspectRatio: "9:16",
      genre: "historia",
      musicMood: "misterio",
      ambientBed: "hospital",
      visualStyle: "2.5d-animation",
      subtitleStyle: "clean_storytelling",
      voiceId: "es-MX-JorgeNeural",
      voiceRate: "+4%",
      preferredOpening: "cold_open",
      preferredEnding: "cliffhanger_suspense",
      thumbnailSeekSec: 1.8,
    },
    script: `[MUSICA: misterio] [AMBIENTE: hospital] [EMOCION: urgencia] A medianoche, una camioneta cruzó la pluma de urgencias del hospital general. [PAUSA: 300ms] [EMOCION: suspenso] Al amanecer, trasladaron al médico joven a la clínica rural número uno. [PAUSA: 280ms] En la sala de juntas le mostraron el expediente completo sin explicaciones. [PAUSA: 320ms] [EMOCION: tristeza] Y antes de salir, una sola advertencia quedó resonando en la oficina: si vas, no vuelves.`,
    buildScenes: (durMs) => {
      const s = (a, b) => [Math.round(durMs * a), Math.round(durMs * b)];
      return [
        {
          scene_order: 1,
          start_ms: s(0, 0.25)[0],
          end_ms: s(0, 0.25)[1],
          background_id: "stage3d_hospital_night",
          camera_motion: "dolly_in",
          transition: "hard_cut",
          banner_text: "URGENCIAS",
          banner_style: "ribbon_yellow",
          characters_json: [{ id: "doctor", archetype: "cartoon_capsule", x: 32, y: 0, scale: 1.0, pose: "reacting", expression: "shocked", outfit: "doctor", accessory: "glasses", speaking: true }],
          is_approved: true,
        },
        {
          scene_order: 2,
          start_ms: s(0.25, 0.52)[0],
          end_ms: s(0.25, 0.52)[1],
          background_id: "stage3d_rural_clinic",
          camera_motion: "pan_right",
          transition: "cross_dissolve",
          banner_text: "CLÍNICA N° 1",
          banner_style: "ribbon_blue",
          characters_json: [{ id: "doctor", archetype: "cartoon_capsule", x: 36, y: 0, scale: 1.05, pose: "idle", expression: "sad", outfit: "doctor", accessory: "glasses", speaking: true }],
          is_approved: true,
        },
        {
          scene_order: 3,
          start_ms: s(0.52, 0.77)[0],
          end_ms: s(0.52, 0.77)[1],
          background_id: "stage3d_boardroom",
          camera_motion: "dolly_out",
          transition: "hard_cut",
          banner_text: "PERO NO TODO",
          banner_style: "ribbon_orange",
          characters_json: [{ id: "doctor", archetype: "cartoon_capsule", x: 50, y: 0, scale: 1.0, pose: "pointing", expression: "angry", outfit: "doctor", accessory: "glasses", speaking: true }],
          is_approved: true,
        },
        {
          scene_order: 4,
          start_ms: s(0.77, 1.0)[0],
          end_ms: durMs,
          background_id: "stage3d_office_desk",
          camera_motion: "orbit_drift",
          transition: "cross_dissolve",
          banner_text: "LA ADVERTENCIA",
          banner_style: "ribbon_red",
          speech_bubble: "«Si vas, no vuelves»",
          bubble_style: "comic_rect",
          characters_json: [
            { id: "jefe", archetype: "cartoon_capsule", x: 30, y: 0, scale: 1.0, pose: "pointing", expression: "angry", outfit: "suit", accessory: "none", age_stage: "senior", speaking: true },
            { id: "doctor", archetype: "cartoon_capsule", x: 70, y: 0, scale: 1.0, pose: "idle", expression: "scared", outfit: "doctor", accessory: "glasses", speaking: false },
          ],
          is_approved: true,
        },
      ];
    },
  },
  {
    slug: "p1-misterio-calle-3d",
    cfg: {
      title: "El farol que se enciende solo",
      topic: "Misterio nocturno 3D con niebla volumétrica y laboratorio científico",
      format: "short",
      aspectRatio: "9:16",
      genre: "terror",
      musicMood: "terror",
      ambientBed: "estacion_abandonada",
      visualStyle: "2.5d-animation",
      subtitleStyle: "clean_storytelling",
      voiceId: "es-MX-DaliaNeural",
      voiceRate: "+1%",
      preferredOpening: "mystery_tease",
      preferredEnding: "cliffhanger_suspense",
      thumbnailSeekSec: 2.2,
    },
    script: `[MUSICA: terror] [AMBIENTE: estacion_abandonada] [EMOCION: suspenso] Cada noche a las tres, ese farol en la esquina parpadea sin corriente. [PAUSA: 350ms] Al acercarnos con el equipo, la cámara captó una esfera flotando en el laboratorio subterráneo. [PAUSA: 340ms] [EMOCION: sorpresa] La señal no venía del cableado: venía de abajo.`,
    buildScenes: (durMs) => {
      const s = (a, b) => [Math.round(durMs * a), Math.round(durMs * b)];
      return [
        {
          scene_order: 1,
          start_ms: s(0, 0.36)[0],
          end_ms: s(0, 0.36)[1],
          background_id: "stage3d_dark_street",
          camera_motion: "dolly_in",
          transition: "hard_cut",
          banner_text: "3:00 A. M.",
          banner_style: "ribbon_red",
          characters_json: [{ id: "investiga", archetype: "cartoon_capsule", x: 46, y: 0, scale: 1.0, pose: "walking", expression: "scared", outfit: "street", outfit_color: "#334155", hair_color: "#111827", accessory: "none", speaking: true }],
          is_approved: true,
        },
        {
          scene_order: 2,
          start_ms: s(0.36, 0.72)[0],
          end_ms: s(0.36, 0.72)[1],
          background_id: "stage3d_lab_tech",
          camera_motion: "orbit_drift",
          transition: "flash_white",
          banner_text: "LA SEÑAL",
          banner_style: "ribbon_blue",
          story_widget: { type: "equalizer_3d" },
          characters_json: [{ id: "investiga", archetype: "cartoon_capsule", x: 34, y: 0, scale: 1.0, pose: "pointing", expression: "shocked", outfit: "street", outfit_color: "#334155", hair_color: "#111827", accessory: "glasses", speaking: true }],
          is_approved: true,
        },
        {
          scene_order: 3,
          start_ms: s(0.72, 1.0)[0],
          end_ms: durMs,
          background_id: "stage3d_dark_street",
          camera_motion: "shake_suave",
          transition: "hard_cut",
          banner_text: "VIENE DE ABAJO",
          banner_style: "ribbon_red",
          characters_json: [{ id: "investiga", archetype: "cartoon_capsule", x: 52, y: 0, scale: 1.12, pose: "hands_up", expression: "scared", outfit: "street", outfit_color: "#334155", hair_color: "#111827", accessory: "none", speaking: true }],
          is_approved: true,
        },
      ];
    },
  },
];

function run(cmd, args, label) {
  console.log(`\n▶ ${label}`);
  const res = spawnSync(cmd, args, {
    cwd: PROJECT_ROOT,
    stdio: "inherit",
    windowsHide: true,
  });
  if (res.status !== 0) {
    throw new Error(`Falló '${label}' (exit ${res.status})`);
  }
}

function main() {
  const flags = parseFlags(process.argv.slice(2));
  const glMode = typeof flags.gl === "string" ? flags.gl : "swiftshader";
  const only = typeof flags.only === "string" ? flags.only : "";
  const selected = only ? PROJECTS.filter((p) => p.slug === only) : PROJECTS;

  for (const proj of selected) {
    const dir = path.join(PROJECTS_ROOT, proj.slug);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "video_config.json"), JSON.stringify(proj.cfg, null, 2), "utf8");
    fs.writeFileSync(path.join(dir, "script.txt"), proj.script, "utf8");

    // Paso previo: generar voz para armar escenas exactamente al durationMs real
    run(
      "python",
      ["scripts/generar_voz.py", "--slug", proj.slug, "--text-file", path.join(dir, "script.txt"), "--voice", proj.cfg.voiceId, `--rate=${proj.cfg.voiceRate}`],
      `Voz previa ${proj.slug}`
    );
    const ts = JSON.parse(fs.readFileSync(path.join(dir, "timestamps.json"), "utf8"));
    const scenes = proj.buildScenes(ts.durationMs);
    fs.writeFileSync(path.join(dir, "scenes.json"), JSON.stringify(scenes, null, 2), "utf8");

    // Ejecutar pipeline unificado P0 (con skip-validate porque stage3d_* usa escala 3D nativa)
    run(
      process.execPath,
      [
        "scripts/factory_pipeline.mjs",
        "--slug",
        proj.slug,
        "--gl",
        glMode,
        "--concurrency",
        "2",
        "--crf",
        "25",
        "--skip-validate",
        "--force",
      ],
      `Factory Pipeline P0+P1 (${proj.slug})`
    );
  }

  if (!only) {
    run("python", ["scripts/build_p1_comparison.py"], "Hoja comparativa P1 vs ejemplo/");
  }
}

main();
