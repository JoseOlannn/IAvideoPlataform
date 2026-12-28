#!/usr/bin/env node
/**
 * Hito 5 — Validador real de reconstrucción visual y narrativa v6.
 * Genera y renderiza 3 videos reales ($0.00, 1080x1920 @ 30fps):
 *   A. val-v6-egipto-piramides          (Histórico: Antiguo Egipto, 4 personajes + multitud)
 *   B. val-v6-suspenso-reloj-medianoche (Suspenso Noir: 3 personajes + lluvia + puerta + cómic)
 *   C. val-v6-educativo-palanca-arquimedes (Educativo: 3 personajes + palanca 3D + prop_focus)
 *
 * Uso: node scripts/run_reconstruction_validation.mjs [--only <slug>] [--skip-render]
 */

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { validateSceneContract } from "../src/lib/director/sceneContract.mjs";
import { buildCastBible } from "../src/lib/director/visualSceneDirector.mjs";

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
    const nxt = argv[i + 1];
    if (nxt === undefined || nxt.startsWith("--")) f[k] = true;
    else {
      f[k] = nxt;
      i += 1;
    }
  }
  return f;
}

function getMember(bible, id) {
  const m = bible.members.find((x) => x.id === id) || bible.members[0];
  return { ...m };
}

function buildVideosSpec() {
  const egyptCast = buildCastBible("historia", "Gran Pirámide de Guiza");
  const hemiunu = getMember(egyptCast, "hemiunu");
  const nefer = getMember(egyptCast, "nefer");
  const merit = getMember(egyptCast, "merit");
  const khepri = getMember(egyptCast, "khepri");

  const noirCast = buildCastBible("misterio", "La puerta del reloj 3:07 A.M.");
  const clara = getMember(noirCast, "clara");
  const tomas = getMember(noirCast, "tomas");
  const sombra = getMember(noirCast, "sombra");

  const eduCast = buildCastBible("educacion", "Cómo una palanca levanta un edificio");
  const sofia = getMember(eduCast, "sofia");
  const mateo = getMember(eduCast, "mateo");
  const arquimedes = getMember(eduCast, "arquimedes");

  return [
    {
      slug: "val-v6-egipto-piramides",
      config: {
        title: "Cómo 20,000 obreros levantaron la Gran Pirámide",
        topic: "Construcción de la Gran Pirámide de Guiza con obreros, canteros, arquitectos y rampas",
        format: "short",
        aspectRatio: "9:16",
        genre: "historia",
        musicMood: "historia",
        ambientBed: "ciudad",
        visualStyle: "storytime-cartoon",
        subtitleStyle: "clean_storytelling",
        voiceId: "es-ES-AlvaroNeural",
        voiceRate: "+6%",
        maxBudgetUsd: 0,
        thumbnailSeekSec: 1.5,
        tags: ["egipto", "piramides", "historia", "ingenieria", "shorts"],
      },
      script:
        "[MUSICA: historia] [AMBIENTE: ciudad] [EMOCION: autoridad] [SFX: resonant_swell] Veinte mil obreros levantaron más de dos millones de bloques de piedra en Guiza. [PAUSA: 260ms] [EMOCION: entusiasmo] En la cantera, los canteros golpeaban caliza con cinceles de cobre y mazos de madera. [PAUSA: 240ms] [SFX: wind_gust] Otros equipos arrastraban bloques de dos toneladas por rampas húmedas con cuerdas. [PAUSA: 260ms] [EMOCION: curiosidad] El arquitecto real Hemiunu coordinaba cada nivel junto a la escriba Merit. [PAUSA: 280ms] Todo seguía un plan preciso: turnos, raciones y medidas exactas. [PAUSA: 240ms] [EMOCION: sorpresa] [SFX: crystal_ping] Sin grúas modernas ni acero, lograron alinear la base con el norte verdadero. [PAUSA: 280ms] La Gran Pirámide se convirtió en la obra más alta durante casi cuatro mil años. [PAUSA: 260ms] [EMOCION: curiosidad] ¿Qué parte de la construcción te sorprende más?",
      scenes: [
        {
          background_id: "stage3d_egypt_pyramid_site",
          shot_type: "establishing",
          camera_motion: "dolly_in",
          lighting: "golden_hour",
          render_mode: "historical_3d",
          banner_text: "20,000 OBREROS · GUIZA",
          banner_style: "ribbon_yellow",
          narrative_goal: "Mostrar la escala monumental de la obra con multitud 3D y rampa.",
          narration_excerpt: "Veinte mil obreros levantaron más de dos millones de bloques de piedra en Guiza.",
          visual_description: "Plano general alto de la pirámide escalonada con rampa, bloque subiendo y obreros.",
          characters_json: [
            { ...khepri, x: 32, y: 0, z_depth: 0.4, scale: 0.9, facing_deg: 62, pose: "idle", expression: "angry", action_name: "haul_rope", speaking: true },
            { ...nefer, x: 66, y: 0, z_depth: -0.1, scale: 0.9, facing_deg: 58, pose: "idle", expression: "tired", action_name: "haul_rope", speaking: false },
          ],
          scene_actions: [
            { actorId: "khepri", action: "haul_rope" },
            { actorId: "nefer", action: "haul_rope" },
          ],
          interactive_props_3d: [{ id: "block-1", type: "stone_block", x: 1.4, z: -0.3, scale: 0.9, animate: "slide_x" }],
        },
        {
          background_id: "stage3d_egypt_quarry_workshop",
          shot_type: "medium",
          camera_motion: "tracking",
          lighting: "warm",
          render_mode: "historical_3d",
          banner_text: "TALLADO EN CANTERA",
          banner_style: "ribbon_orange",
          narrative_goal: "Mostrar a un cantero tallando un bloque con cincel y mazo.",
          narration_excerpt: "En la cantera, los canteros golpeaban caliza con cinceles de cobre y mazos de madera.",
          visual_description: "Nefer golpea cincel contra bloque sobre trineo en cantera iluminada.",
          characters_json: [
            { ...nefer, x: 38, y: 0, z_depth: 0.1, scale: 0.98, facing_deg: -40, pose: "idle", expression: "angry", action_name: "build_chisel", speaking: true },
          ],
          scene_actions: [{ actorId: "nefer", action: "build_chisel" }],
          interactive_props_3d: [],
        },
        {
          background_id: "stage3d_egypt_quarry_workshop",
          shot_type: "low_angle",
          camera_motion: "tilt_up",
          lighting: "golden_hour",
          render_mode: "historical_3d",
          banner_text: "BLOQUES DE 2.5 TONELADAS",
          banner_style: "ribbon_red",
          narrative_goal: "Dramatizar el esfuerzo físico de levantar piedra pesada.",
          narration_excerpt: "Otros equipos arrastraban bloques de dos toneladas por rampas húmedas con cuerdas.",
          visual_description: "Contrapicado heroico con Khepri levantando y moviendo un bloque con ambos brazos.",
          characters_json: [
            { ...khepri, x: 52, y: 0, z_depth: 0.25, scale: 0.98, facing_deg: 28, pose: "idle", expression: "scared", action_name: "lift_heavy", speaking: true },
          ],
          scene_actions: [{ actorId: "khepri", action: "lift_heavy" }],
          interactive_props_3d: [],
        },
        {
          background_id: "stage3d_egypt_pyramid_site",
          shot_type: "high_angle",
          camera_motion: "pan_right",
          lighting: "golden_hour",
          render_mode: "historical_3d",
          banner_text: "TRINEOS Y RAMPAS",
          banner_style: "ribbon_blue",
          narrative_goal: "Enseñar la rampa con bloque subiendo y obreros coordinados.",
          narration_excerpt: "Arrastraban bloques por rampas húmedas con cuerdas.",
          visual_description: "Picado mostrando a Khepri caminando y Merit anotando en papiro.",
          characters_json: [
            { ...khepri, x: 30, y: 0, z_depth: 0.3, scale: 0.92, facing_deg: 65, pose: "idle", expression: "proud", action_name: "walk", speaking: false },
            { ...merit, x: 68, y: 0, z_depth: 0.1, scale: 0.92, facing_deg: -58, pose: "idle", expression: "thinking", action_name: "point_explain", speaking: true },
          ],
          scene_actions: [
            { actorId: "khepri", action: "walk" },
            { actorId: "merit", action: "point_explain" },
          ],
          interactive_props_3d: [],
        },
        {
          background_id: "stage3d_egypt_palace_hall",
          shot_type: "over_the_shoulder",
          camera_motion: "pan_left",
          lighting: "warm_torch",
          render_mode: "historical_3d",
          banner_text: "HEMIUNU Y MERIT",
          banner_style: "ribbon_yellow",
          narrative_goal: "Mostrar conversación entre el arquitecto mayor y la escriba.",
          narration_excerpt: "El arquitecto real Hemiunu coordinaba cada nivel junto a la escriba Merit.",
          visual_description: "Plano sobre el hombro en sala hipóstila iluminada por braseros.",
          characters_json: [
            { ...hemiunu, x: 33, y: 0, z_depth: 0.2, scale: 0.98, facing_deg: 68, pose: "idle", expression: "proud", action_name: "converse", speaking: true },
            { ...merit, x: 67, y: 0, z_depth: -0.2, scale: 0.96, facing_deg: -68, pose: "idle", expression: "happy", action_name: "converse", speaking: false },
          ],
          scene_actions: [
            { actorId: "hemiunu", action: "converse" },
            { actorId: "merit", action: "converse" },
          ],
          interactive_props_3d: [],
        },
        {
          background_id: "stage3d_egypt_palace_hall",
          shot_type: "prop_focus",
          camera_motion: "orbit_drift",
          lighting: "warm_torch",
          render_mode: "historical_3d",
          banner_text: "PLAN Y PRECISIÓN",
          banner_style: "ribbon_blue",
          narrative_goal: "Enfocar la maqueta dorada de la pirámide sin personajes tapando.",
          narration_excerpt: "Todo seguía un plan preciso: turnos, raciones y medidas exactas.",
          visual_description: "Órbita 3D sobre la maqueta piramidal dorada iluminada por fuego.",
          characters_json: [],
          scene_actions: [],
          interactive_props_3d: [],
        },
        {
          background_id: "stage3d_egypt_quarry_workshop",
          shot_type: "closeup",
          camera_motion: "dolly_in",
          lighting: "warm",
          render_mode: "historical_3d",
          banner_text: "ALINEADA AL NORTE",
          banner_style: "ribbon_yellow",
          narrative_goal: "Reacción cercana de la escriba mostrando planos.",
          narration_excerpt: "Sin grúas modernas ni acero, lograron alinear la base con el norte verdadero.",
          visual_description: "Primer plano de Merit expresando asombro con su papiro.",
          characters_json: [
            { ...merit, x: 46, y: 0, z_depth: 0.25, scale: 1.0, facing_deg: -24, pose: "idle", expression: "shocked", action_name: "point_explain", speaking: true },
          ],
          scene_actions: [{ actorId: "merit", action: "point_explain" }],
          interactive_props_3d: [],
        },
        {
          background_id: "stage3d_egypt_village",
          shot_type: "wide",
          camera_motion: "dolly_out",
          lighting: "golden_hour",
          render_mode: "historical_3d",
          banner_text: "4,000 AÑOS EN PIE",
          banner_style: "ribbon_orange",
          narrative_goal: "Mostrar vida cotidiana alrededor de la ciudad obrera.",
          narration_excerpt: "La Gran Pirámide se convirtió en la obra más alta durante casi cuatro mil años.",
          visual_description: "Plano general del poblado egipcio con Hemiunu y Nefer conversando.",
          characters_json: [
            { ...hemiunu, x: 34, y: 0, z_depth: 0.1, scale: 0.94, facing_deg: 50, pose: "idle", expression: "proud", action_name: "point_explain", speaking: true },
            { ...nefer, x: 66, y: 0, z_depth: -0.1, scale: 0.95, facing_deg: -50, pose: "idle", expression: "happy", action_name: "walk", speaking: false },
          ],
          scene_actions: [
            { actorId: "hemiunu", action: "point_explain" },
            { actorId: "nefer", action: "walk" },
          ],
          interactive_props_3d: [],
        },
        {
          background_id: "stage3d_egypt_pyramid_site",
          shot_type: "low_angle",
          camera_motion: "orbit_drift",
          lighting: "golden_hour",
          render_mode: "historical_3d",
          banner_text: "¿QUÉ TE SORPRENDE MÁS?",
          banner_style: "ribbon_yellow",
          narrative_goal: "Cierre monumental con elenco unido mirando hacia la pirámide.",
          narration_excerpt: "¿Qué parte de la construcción te sorprende más?",
          visual_description: "Contrapicado final con Merit y Khepri frente a la obra en construcción.",
          characters_json: [
            { ...merit, x: 35, y: 0, z_depth: 0.35, scale: 0.95, facing_deg: 32, pose: "idle", expression: "happy", action_name: "converse", speaking: true },
            { ...khepri, x: 65, y: 0, z_depth: 0.25, scale: 0.95, facing_deg: -32, pose: "idle", expression: "proud", action_name: "point_explain", speaking: false },
          ],
          scene_actions: [
            { actorId: "merit", action: "converse" },
            { actorId: "khepri", action: "point_explain" },
          ],
          interactive_props_3d: [],
        },
      ],
    },
    {
      slug: "val-v6-suspenso-reloj-medianoche",
      config: {
        title: "La puerta del reloj que se abrió a las 3:07 A. M.",
        topic: "Misterio noir en un archivo de relojería con detective, relojero mayor y figura sombría",
        format: "short",
        aspectRatio: "9:16",
        genre: "misterio",
        musicMood: "misterio",
        ambientBed: "estacion_abandonada",
        visualStyle: "2.5d-animation",
        subtitleStyle: "clean_storytelling",
        voiceId: "es-MX-DaliaNeural",
        voiceRate: "+4%",
        maxBudgetUsd: 0,
        thumbnailSeekSec: 2.0,
        tags: ["misterio", "suspenso", "noir", "historia", "shorts"],
      },
      script:
        "[MUSICA: misterio] [AMBIENTE: estacion_abandonada] [EMOCION: suspenso] [SFX: clock_tick] A las tres y siete de la madrugada, la puerta del viejo reloj se abrió sola. [PAUSA: 300ms] La detective Clara entró al callejón bajo la lluvia con su linterna encendida. [PAUSA: 260ms] [SFX: door] Dentro del archivo, los engranajes de latón giraban aunque nadie tenía la llave. [PAUSA: 280ms] El relojero Tomás le mostró el tablero lleno de hilos rojos y una sola fecha. [PAUSA: 280ms] [EMOCION: sorpresa] [SFX: thunder] De pronto, una silueta oscura cruzó el corredor y apagó la luz roja. [PAUSA: 300ms] Clara corrió tras ella, pero solo encontró una llave dorada todavía tibia. [PAUSA: 280ms] [EMOCION: curiosidad] ¿Quién crees que abrió esa puerta desde adentro?",
      scenes: [
        {
          background_id: "stage3d_noir_rainy_alley",
          shot_type: "establishing",
          camera_motion: "dolly_in",
          lighting: "noir_rim",
          render_mode: "noir_cinematic",
          banner_text: "3:07 A. M. · CALLEJÓN",
          banner_style: "ribbon_red",
          comic_panel: { layout: "single_splash", caption_box: "EXPEDIENTE 07", onomatopoeia: "¡CLAC!" },
          narrative_goal: "Abrir la intriga en callejón lluvioso con puerta abriéndose.",
          narration_excerpt: "A las tres y siete de la madrugada, la puerta del viejo reloj se abrió sola.",
          visual_description: "Plano general oscuro bajo lluvia 3D con Clara acercándose a la puerta metálica.",
          characters_json: [
            { ...clara, x: 46, y: 0, z_depth: 0.4, scale: 0.94, facing_deg: 24, pose: "idle", expression: "scared", action_name: "inspect_flashlight", speaking: true },
          ],
          scene_actions: [{ actorId: "clara", action: "inspect_flashlight" }],
          interactive_props_3d: [],
        },
        {
          background_id: "stage3d_noir_rainy_alley",
          shot_type: "low_angle",
          camera_motion: "tracking",
          lighting: "noir_rim",
          render_mode: "noir_cinematic",
          banner_text: "LA LLUVIA NO CESA",
          banner_style: "ribbon_blue",
          narrative_goal: "Mostrar a la detective avanzando y abriendo la puerta.",
          narration_excerpt: "La detective Clara entró al callejón bajo la lluvia con su linterna encendida.",
          visual_description: "Contrapicado de Clara abriendo la hoja metálica hacia la luz cálida.",
          characters_json: [
            { ...clara, x: 38, y: 0, move_to_x: 52, z_depth: 0.25, scale: 0.98, facing_deg: 145, pose: "idle", expression: "thinking", action_name: "open_door", speaking: true },
          ],
          scene_actions: [{ actorId: "clara", action: "open_door" }],
          interactive_props_3d: [],
        },
        {
          background_id: "stage3d_noir_archive_room",
          shot_type: "prop_focus",
          camera_motion: "orbit_drift",
          lighting: "dramatic",
          render_mode: "noir_cinematic",
          banner_text: "ENGRANAJES ACTIVOS",
          banner_style: "ribbon_orange",
          narrative_goal: "Mostrar los engranajes girando sin intervención humana.",
          narration_excerpt: "Dentro del archivo, los engranajes de latón giraban aunque nadie tenía la llave.",
          visual_description: "Enfoque de objeto 3D sobre engranajes de latón y tablero de evidencias.",
          characters_json: [],
          scene_actions: [],
          interactive_props_3d: [{ id: "gear-hero", type: "gear_cluster", x: 0, z: -0.6, scale: 1.35, animate: "spin" }],
        },
        {
          background_id: "stage3d_noir_archive_room",
          shot_type: "over_the_shoulder",
          camera_motion: "pan_right",
          lighting: "dramatic",
          render_mode: "noir_cinematic",
          banner_text: "LAS PISTAS DE TOMÁS",
          banner_style: "ribbon_yellow",
          narrative_goal: "Interacción entre detective y relojero mayor.",
          narration_excerpt: "El relojero Tomás le mostró el tablero lleno de hilos rojos y una sola fecha.",
          visual_description: "Clara y Tomás frente a frente bajo lámpara oscilante.",
          characters_json: [
            { ...tomas, x: 33, y: 0, z_depth: 0.1, scale: 0.95, facing_deg: 62, pose: "idle", expression: "thinking", action_name: "point_explain", speaking: true },
            { ...clara, x: 67, y: 0, z_depth: -0.15, scale: 0.95, facing_deg: -62, pose: "idle", expression: "thinking", action_name: "converse", speaking: false },
          ],
          scene_actions: [
            { actorId: "tomas", action: "point_explain" },
            { actorId: "clara", action: "converse" },
          ],
          interactive_props_3d: [],
        },
        {
          background_id: "stage3d_noir_corridor",
          shot_type: "wide",
          camera_motion: "shake_suave",
          lighting: "cold",
          render_mode: "comic_illustrated",
          banner_text: "¡UNA SOMBRA!",
          banner_style: "ribbon_red",
          comic_panel: { layout: "split_diagonal", caption_box: "AL FINAL DEL PASILLO", onomatopoeia: "¡ZAS!" },
          narrative_goal: "Revelar la figura sombría cruzando el corredor.",
          narration_excerpt: "De pronto, una silueta oscura cruzó el corredor y apagó la luz roja.",
          visual_description: "Plano general del corredor con arcos y la sombra huyendo.",
          characters_json: [
            { ...sombra, x: 68, y: 0, move_to_x: 34, z_depth: -0.8, scale: 0.95, facing_deg: -75, pose: "idle", expression: "neutral", action_name: "run", speaking: false },
          ],
          scene_actions: [{ actorId: "sombra", action: "run" }],
          interactive_props_3d: [],
        },
        {
          background_id: "stage3d_noir_corridor",
          shot_type: "closeup",
          camera_motion: "dolly_in",
          lighting: "noir_rim",
          render_mode: "noir_cinematic",
          banner_text: "PERSECUCIÓN",
          banner_style: "ribbon_red",
          narrative_goal: "Reacción tensa de Clara antes de correr.",
          narration_excerpt: "Clara corrió tras ella, pero solo encontró una llave dorada todavía tibia.",
          visual_description: "Primer plano de Clara iluminando el pasillo oscuro.",
          characters_json: [
            { ...clara, x: 48, y: 0, z_depth: 0.25, scale: 1.0, facing_deg: -25, pose: "idle", expression: "shocked", action_name: "run", speaking: true },
          ],
          scene_actions: [{ actorId: "clara", action: "run" }],
          interactive_props_3d: [],
        },
        {
          background_id: "stage3d_hospital_night",
          shot_type: "high_angle",
          camera_motion: "pan_left",
          lighting: "cold",
          render_mode: "noir_cinematic",
          banner_text: "LA LLAVE TIBIA",
          banner_style: "ribbon_yellow",
          narrative_goal: "Cierre en exterior nocturno con Tomás y Clara.",
          narration_excerpt: "Solo encontró una llave dorada todavía tibia.",
          visual_description: "Picado exterior nocturno con ambos personajes evaluando la pista.",
          characters_json: [
            { ...clara, x: 35, y: 0, z_depth: 0.2, scale: 0.92, facing_deg: 50, pose: "idle", expression: "thinking", action_name: "converse", speaking: true },
            { ...tomas, x: 65, y: 0, z_depth: 0.0, scale: 0.92, facing_deg: -55, pose: "idle", expression: "scared", action_name: "react_shock", speaking: false },
          ],
          scene_actions: [
            { actorId: "clara", action: "converse" },
            { actorId: "tomas", action: "react_shock" },
          ],
          interactive_props_3d: [],
        },
        {
          background_id: "stage3d_noir_archive_room",
          shot_type: "medium",
          camera_motion: "dolly_out",
          lighting: "dramatic",
          render_mode: "noir_cinematic",
          banner_text: "¿QUIÉN FUE?",
          banner_style: "ribbon_red",
          narrative_goal: "Pregunta abierta al espectador.",
          narration_excerpt: "¿Quién crees que abrió esa puerta desde adentro?",
          visual_description: "Plano medio final de Tomás frente a los engranajes y la sombra al fondo.",
          characters_json: [
            { ...tomas, x: 36, y: 0, z_depth: 0.2, scale: 0.94, facing_deg: 32, pose: "idle", expression: "scared", action_name: "point_explain", speaking: true },
            { ...sombra, x: 70, y: 0, z_depth: -1.4, scale: 0.85, facing_deg: -160, pose: "idle", expression: "neutral", action_name: "idle", speaking: false },
          ],
          scene_actions: [{ actorId: "tomas", action: "point_explain" }],
          interactive_props_3d: [],
        },
      ],
    },
    {
      slug: "val-v6-educativo-palanca-arquimedes",
      config: {
        title: "Cómo una sola palanca puede levantar un edificio",
        topic: "Principio físico de la palanca con ingeniera, estudiante y cameo de Arquímedes",
        format: "short",
        aspectRatio: "9:16",
        genre: "educacion",
        musicMood: "ciencia",
        ambientBed: "none",
        visualStyle: "motion-graphics",
        subtitleStyle: "clean_storytelling",
        voiceId: "es-MX-JorgeNeural",
        voiceRate: "+5%",
        maxBudgetUsd: 0,
        thumbnailSeekSec: 2.2,
        tags: ["fisica", "educacion", "palanca", "arquimedes", "ciencia"],
      },
      script:
        "[MUSICA: ciencia] [EMOCION: entusiasmo] [SFX: crystal_ping] Si alejas el punto de apoyo, una sola mano levanta un bloque gigante. [PAUSA: 240ms] La ingeniera Sofía le muestra a Mateo cómo funciona la ventaja mecánica. [PAUSA: 260ms] La regla es simple: fuerza por distancia se mantiene siempre igual. [PAUSA: 240ms] [EMOCION: autoridad] Hace más de dos mil años, Arquímedes lo resumió en una frase célebre. [PAUSA: 280ms] En un taller real, los engranajes y las poleas multiplican ese mismo truco. [PAUSA: 260ms] [EMOCION: sorpresa] Hasta en la antigua Guiza usaron palancas de madera para ajustar piedras pesadas. [PAUSA: 260ms] [EMOCION: curiosidad] ¿Qué máquina simple usas todos los días sin notarlo?",
      scenes: [
        {
          background_id: "stage3d_edu_physics_lab",
          shot_type: "establishing",
          camera_motion: "dolly_in",
          lighting: "studio_clean",
          render_mode: "3d_cartoon",
          banner_text: "VENTAJA MECÁNICA",
          banner_style: "ribbon_blue",
          narrative_goal: "Presentar el laboratorio de física con palanca animada.",
          narration_excerpt: "Si alejas el punto de apoyo, una sola mano levanta un bloque gigante.",
          visual_description: "Plano general del laboratorio luminoso con Sofía y Mateo junto a la palanca 3D.",
          characters_json: [
            { ...sofia, x: 34, y: 0, z_depth: 0.25, scale: 0.94, facing_deg: 55, pose: "idle", expression: "happy", action_name: "point_explain", speaking: true },
            { ...mateo, x: 66, y: 0, z_depth: 0.15, scale: 0.9, facing_deg: -58, pose: "idle", expression: "shocked", action_name: "react_shock", speaking: false },
          ],
          scene_actions: [
            { actorId: "sofia", action: "point_explain" },
            { actorId: "mateo", action: "react_shock" },
          ],
          interactive_props_3d: [],
        },
        {
          background_id: "stage3d_edu_hologram_stage",
          shot_type: "prop_focus",
          camera_motion: "orbit_drift",
          lighting: "cold",
          render_mode: "motion_graphics",
          banner_text: "F1 · d1 = F2 · d2",
          banner_style: "ribbon_yellow",
          narrative_goal: "Explicar visualmente la fórmula con palanca holográfica 3D sin personajes.",
          narration_excerpt: "La regla es simple: fuerza por distancia se mantiene siempre igual.",
          visual_description: "Enfoque de objeto 3D sobre la palanca luminosa con fulcro y vector de fuerza.",
          characters_json: [],
          scene_actions: [],
          interactive_props_3d: [],
        },
        {
          background_id: "stage3d_edu_workshop_studio",
          shot_type: "over_the_shoulder",
          camera_motion: "pan_right",
          lighting: "studio_clean",
          render_mode: "3d_cartoon",
          banner_text: "SOFÍA Y MATEO",
          banner_style: "ribbon_blue",
          narrative_goal: "Diálogo explicativo en el taller de prototipos.",
          narration_excerpt: "La ingeniera Sofía le muestra a Mateo cómo funciona la ventaja mecánica.",
          visual_description: "Sofía gesticula frente a Mateo con engranajes girando detrás.",
          characters_json: [
            { ...sofia, x: 35, y: 0, z_depth: 0.2, scale: 0.96, facing_deg: 64, pose: "idle", expression: "proud", action_name: "converse", speaking: true },
            { ...mateo, x: 67, y: 0, z_depth: -0.1, scale: 0.92, facing_deg: -64, pose: "idle", expression: "happy", action_name: "converse", speaking: false },
          ],
          scene_actions: [
            { actorId: "sofia", action: "converse" },
            { actorId: "mateo", action: "converse" },
          ],
          interactive_props_3d: [],
        },
        {
          background_id: "stage3d_edu_workshop_studio",
          shot_type: "low_angle",
          camera_motion: "tilt_up",
          lighting: "warm",
          render_mode: "historical_3d",
          banner_text: "ARQUÍMEDES · 250 A. C.",
          banner_style: "ribbon_orange",
          narrative_goal: "Cameo histórico del sabio Arquímedes.",
          narration_excerpt: "Hace más de dos mil años, Arquímedes lo resumió en una frase célebre.",
          visual_description: "Contrapicado de Arquímedes con barba y papiro explicando la palanca.",
          characters_json: [
            { ...arquimedes, x: 46, y: 0, z_depth: 0.25, scale: 0.98, facing_deg: 24, pose: "idle", expression: "proud", action_name: "point_explain", speaking: true },
          ],
          scene_actions: [{ actorId: "arquimedes", action: "point_explain" }],
          interactive_props_3d: [],
        },
        {
          background_id: "stage3d_lab_tech",
          shot_type: "prop_focus",
          camera_motion: "tracking",
          lighting: "cold",
          render_mode: "motion_graphics",
          banner_text: "ENGRANAJES Y POLEAS",
          banner_style: "ribbon_blue",
          narrative_goal: "Mostrar engranajes multiplicando torque en laboratorio tech.",
          narration_excerpt: "En un taller real, los engranajes y las poleas multiplican ese mismo truco.",
          visual_description: "Enfoque en núcleo de energía y engranajes animados.",
          characters_json: [],
          scene_actions: [],
          interactive_props_3d: [{ id: "gear-edu", type: "gear_cluster", x: 0, z: -0.4, scale: 1.25, animate: "spin" }],
        },
        {
          background_id: "stage3d_egypt_quarry_workshop",
          shot_type: "wide",
          camera_motion: "pan_left",
          lighting: "golden_hour",
          render_mode: "historical_3d",
          banner_text: "APLICACIÓN EN GUIZA",
          banner_style: "ribbon_yellow",
          narrative_goal: "Conectar la física con la historia real en cantera.",
          narration_excerpt: "Hasta en la antigua Guiza usaron palancas de madera para ajustar piedras pesadas.",
          visual_description: "Mateo levanta una carga simulada mientras Sofía señala la piedra.",
          characters_json: [
            { ...mateo, x: 34, y: 0, z_depth: 0.2, scale: 0.92, facing_deg: 55, pose: "idle", expression: "angry", action_name: "lift_heavy", speaking: false },
            { ...sofia, x: 66, y: 0, z_depth: 0.1, scale: 0.94, facing_deg: -50, pose: "idle", expression: "proud", action_name: "point_explain", speaking: true },
          ],
          scene_actions: [
            { actorId: "mateo", action: "lift_heavy" },
            { actorId: "sofia", action: "point_explain" },
          ],
          interactive_props_3d: [],
        },
        {
          background_id: "stage3d_edu_physics_lab",
          shot_type: "closeup",
          camera_motion: "dolly_in",
          lighting: "studio_clean",
          render_mode: "3d_cartoon",
          banner_text: "¿TÚ CUÁL USAS?",
          banner_style: "ribbon_yellow",
          narrative_goal: "Cierre cercano con pregunta al espectador.",
          narration_excerpt: "¿Qué máquina simple usas todos los días sin notarlo?",
          visual_description: "Primer plano de Sofía sonriendo y explicando en laboratorio.",
          characters_json: [
            { ...sofia, x: 48, y: 0, z_depth: 0.2, scale: 1.0, facing_deg: -24, pose: "idle", expression: "happy", action_name: "converse", speaking: true },
          ],
          scene_actions: [{ actorId: "sofia", action: "converse" }],
          interactive_props_3d: [],
        },
      ],
    },
  ];
}

function assignTimings(rawScenes, totalMs) {
  const n = rawScenes.length;
  const dur = Math.max(3200 * n, Number(totalMs || 32000));
  const slice = Math.floor(dur / n);
  return rawScenes.map((sc, i) => ({
    ...sc,
    scene_order: i + 1,
    start_ms: i * slice,
    end_ms: i === n - 1 ? dur : (i + 1) * slice,
    is_approved: true,
    transition: i === 0 ? "hard_cut" : i % 3 === 0 ? "cross_dissolve" : i % 2 === 0 ? "flash_white" : "slide_left",
  }));
}

function runPipeline(slug, args) {
  const res = spawnSync("node", ["scripts/factory_pipeline.mjs", "--slug", slug, ...args], {
    cwd: PROJECT_ROOT,
    stdio: "inherit",
    windowsHide: true,
  });
  if (res.status !== 0) {
    throw new Error(`Pipeline falló para ${slug} (exit ${res.status}).`);
  }
}

function main() {
  const flags = parseFlags(process.argv.slice(2));
  const only = typeof flags.only === "string" ? flags.only : "";
  const skipRender = Boolean(flags["skip-render"]);
  const specs = buildVideosSpec().filter((s) => !only || s.slug === only);

  if (specs.length === 0) {
    throw new Error(`No coincide ningún video con --only ${only}`);
  }

  for (const spec of specs) {
    console.log(`\n========================================`);
    console.log(`🎬 Preparando ${spec.slug}`);
    console.log(`========================================`);
    const dir = path.join(PROJECTS_ROOT, spec.slug);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "video_config.json"), JSON.stringify(spec.config, null, 2), "utf8");
    fs.writeFileSync(path.join(dir, "script.txt"), spec.script + "\n", "utf8");

    // Pre-validación de contrato
    const timedInit = assignTimings(spec.scenes, spec.scenes.length * 3800);
    const check = validateSceneContract(timedInit);
    console.log(`Contract pre-check ${spec.slug}: valid=${check.valid} score=${check.score}`, check.metrics);
    if (!check.valid) {
      throw new Error(`Contrato inválido en ${spec.slug}: ${check.errors.join(" | ")}`);
    }
    fs.writeFileSync(path.join(dir, "scenes.json"), JSON.stringify(timedInit, null, 2), "utf8");

    // Fase 1: generar voz + timestamps reales (sin render aún)
    runPipeline(spec.slug, ["--skip-render", "--force"]);

    // Ajustar timings de escenas exactamente a la duración real de audio
    const ts = JSON.parse(fs.readFileSync(path.join(dir, "timestamps.json"), "utf8"));
    const timedExact = assignTimings(spec.scenes, Number(ts.durationMs || 32000));
    fs.writeFileSync(path.join(dir, "scenes.json"), JSON.stringify(timedExact, null, 2), "utf8");

    if (!skipRender) {
      // Fase 2: audio_timeline + mix + render 3D real + thumbnail + QC maestro + package
      runPipeline(spec.slug, ["--resume-from", "audio_timeline", "--gl", "swiftshader", "--concurrency", "2"]);
    }
  }
  console.log("\n✅ Validación de reconstrucción v6 finalizada.");
}

main();
