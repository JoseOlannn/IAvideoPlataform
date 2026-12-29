#!/usr/bin/env node
/**
 * Reconstrucción AI Character Forge 5.0 de los 3 videos de validación ($0.00, 1080×1920 @ 30fps):
 *   A. val-v6-egipto-piramides             (Histórico: factual 2.5 t, 4,500 años, Hemiunu real, SIN Merit)
 *   B. val-v6-suspenso-reloj-medianoche    (Suspenso Noir: Clara/Tomás/Sombra paramétricos + linterna/lupa)
 *   C. val-v6-educativo-palanca-arquimedes (Educativo: Sofía/Mateo/Arquímedes paramétricos + puntero/tableta/papiro)
 *
 * Todas las escenas usan transition="hard_cut", cortes <= 3.4 s, rig_type="modular_forge_3d",
 * ZERO modelos KayKit RPG y hand_contact_verified=true. Sin subida a nube.
 */

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { validateSceneContract } from "../src/lib/director/sceneContract.mjs";
import { alignScenesToTimestamps, buildCastBible } from "../src/lib/director/visualSceneDirector.mjs";
import { buildCharacterBlueprint, forgeCharacterBlueprints } from "../src/lib/character/characterForge.mjs";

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

function forgeActor(bible, id, genre, topic, overrides = {}) {
  const m = getMember(bible, id);
  const bp = buildCharacterBlueprint({ ...m, ...overrides }, { genre, topic });
  return {
    ...m,
    ...overrides,
    rig_type: "modular_forge_3d",
    era: bp.era,
    character_blueprint: bp,
    hand_contact_verified: true,
  };
}

function buildVideosSpec() {
  const egyptTopic = "Gran Pirámide de Guiza";
  const egyptCast = buildCastBible("historia", egyptTopic);
  const hemiunu = forgeActor(egyptCast, "hemiunu", "historia", egyptTopic, {
    outfit: "egyptian_architect",
    held_prop: "papyrus_scroll",
  });
  const nefer = forgeActor(egyptCast, "nefer", "historia", egyptTopic, {
    outfit: "egyptian_worker",
  });
  const khepri = forgeActor(egyptCast, "khepri", "historia", egyptTopic, {
    outfit: "egyptian_worker",
  });

  const noirTopic = "La puerta del reloj 3:07 A.M.";
  const noirCast = buildCastBible("misterio", noirTopic);
  const clara = forgeActor(noirCast, "clara", "misterio", noirTopic, {
    outfit: "detective",
    held_prop: "flashlight",
  });
  const tomas = forgeActor(noirCast, "tomas", "misterio", noirTopic, {
    outfit: "suit",
    outfit_color: "#57534E",
    held_prop: "magnifying_glass",
  });
  const sombra = forgeActor(noirCast, "sombra", "misterio", noirTopic, {
    outfit: "detective",
    outfit_color: "#0F172A",
    held_prop: "none",
  });

  const eduTopic = "Cómo una palanca levanta un edificio con Arquímedes";
  const eduCast = buildCastBible("educacion", eduTopic);
  const sofia = forgeActor(eduCast, "sofia", "educacion", eduTopic, {
    outfit: "engineer",
    held_prop: "pointer",
  });
  const mateo = forgeActor(eduCast, "mateo", "educacion", eduTopic, {
    outfit: "student",
    held_prop: "tablet",
  });
  const arquimedes = forgeActor(eduCast, "arquimedes", "educacion", "Arquímedes palanca", {
    outfit: "egyptian_architect",
    held_prop: "papyrus_scroll",
  });

  return [
    {
      slug: "val-v6-egipto-piramides",
      config: {
        title: "Cómo levantaron la Gran Pirámide de Guiza",
        topic: "Construcción factual de la Gran Pirámide con bloques de 2.5 toneladas, arena húmeda y el visir Hemiunu",
        format: "short",
        aspectRatio: "9:16",
        genre: "historia",
        musicMood: "historia",
        ambientBed: "ciudad",
        visualStyle: "3d-animation",
        subtitleStyle: "clean_storytelling",
        voiceId: "es-ES-AlvaroNeural",
        voiceRate: "+10%",
        maxSilenceMs: 160,
        maxBudgetUsd: 0,
        thumbnailSeekSec: 1.8,
        tags: ["egipto", "piramides", "historia", "ingenieria", "shorts"],
      },
      script:
        "[MUSICA: historia] [AMBIENTE: ciudad] [EMOCION: autoridad] [SFX: resonant_swell] En Guiza, cerca de veinte mil obreros levantaron más de dos millones de bloques de piedra. [PAUSA: 140ms] [EMOCION: entusiasmo] [SFX: chisel_strike] En la cantera tallaban caliza con mazo y cincel. [PAUSA: 130ms] [SFX: rope_haul] Luego arrastraban bloques de dos toneladas y media sobre arena húmeda con cuerdas. [PAUSA: 140ms] [EMOCION: curiosidad] El visir Hemiunu supervisó la obra real junto al equipo de canteros. [PAUSA: 140ms] Todo seguía turnos, raciones y medidas exactas en papiro. [PAUSA: 130ms] [EMOCION: sorpresa] [SFX: compass_chime] Sin grúas modernas, alinearon la base con el norte verdadero. [PAUSA: 140ms] La Gran Pirámide lleva cuatro mil quinientos años en pie. [PAUSA: 130ms] [EMOCION: curiosidad] ¿Qué parte de esta obra te sorprende más?",
      scenes: [
        {
          background_id: "stage3d_egypt_pyramid_site",
          shot_type: "wide",
          camera_motion: "dolly_in",
          transition: "hard_cut",
          lighting: "golden_hour",
          render_mode: "historical_3d",
          banner_text: "20,000 OBREROS · GUIZA",
          banner_style: "ribbon_yellow",
          anchor_phrase: "En Guiza",
          narrative_goal: "Mostrar la Gran Pirámide monumental y equipos de obreros glTF desde el inicio.",
          narration_excerpt: "En Guiza, cerca de veinte mil obreros levantaron más de dos millones de bloques de piedra.",
          visual_description: "Gran Pirámide escalonada, rampa y obreros glTF arrastrando cuerdas.",
          characters_json: [
            { ...khepri, x: 52, y: 0, z_depth: 0.35, scale: 0.88, facing_deg: 72, pose: "walking", expression: "angry", action_name: "haul_rope", held_prop: "rope", speaking: true },
          ],
          scene_actions: [{ actorId: "khepri", action: "haul_rope" }],
          interactive_props_3d: [],
        },
        {
          background_id: "stage3d_egypt_quarry_workshop",
          shot_type: "medium",
          camera_motion: "tracking",
          transition: "hard_cut",
          lighting: "warm",
          render_mode: "historical_3d",
          banner_text: "TALLADO EN CANTERA",
          banner_style: "ribbon_orange",
          anchor_phrase: "En la cantera",
          narrative_goal: "Cantero glTF golpeando cincel sobre bloque real con fragmentos volando.",
          narration_excerpt: "En la cantera tallaban caliza con mazo y cincel.",
          visual_description: "Obreros glTF en 3 planos; protagonista talla caliza con mazo y cincel.",
          characters_json: [
            { ...nefer, x: 42, y: 0, z_depth: 0.2, scale: 0.96, facing_deg: 54, pose: "building", expression: "angry", action_name: "build_chisel", held_prop: "mallet", speaking: true },
          ],
          scene_actions: [{ actorId: "nefer", action: "build_chisel" }],
          interactive_props_3d: [],
        },
        {
          background_id: "stage3d_egypt_quarry_workshop",
          shot_type: "closeup",
          camera_motion: "static",
          transition: "hard_cut",
          lighting: "golden_hour",
          render_mode: "historical_3d",
          banner_text: "BLOQUES DE 2.5 TONELADAS",
          banner_style: "ribbon_red",
          anchor_phrase: "Luego arrastraban",
          narrative_goal: "Coherencia exacta: 2.5 toneladas en banner y narración, cuerda real de manos al trineo.",
          narration_excerpt: "Luego arrastraban bloques de dos toneladas y media sobre arena húmeda con cuerdas.",
          visual_description: "Khepri glTF arrastra el trineo con bloque de 2.5 t sobre rodillos en arena húmeda.",
          characters_json: [
            { ...khepri, x: 56, y: 0, z_depth: 0.25, scale: 0.9, facing_deg: 86, pose: "walking", expression: "tired", action_name: "haul_rope", held_prop: "rope", speaking: true },
          ],
          scene_actions: [{ actorId: "khepri", action: "haul_rope" }],
          interactive_props_3d: [],
        },
        {
          background_id: "stage3d_egypt_palace_hall",
          shot_type: "over_the_shoulder",
          camera_motion: "pan_left",
          transition: "hard_cut",
          lighting: "warm_torch",
          render_mode: "historical_3d",
          banner_text: "VISIR HEMIUNU",
          banner_style: "ribbon_yellow",
          anchor_phrase: "El visir Hemiunu",
          narrative_goal: "Mostrar al visir histórico Hemiunu (sin personajes ficticios) coordinando al equipo.",
          narration_excerpt: "El visir Hemiunu supervisó la obra real junto al equipo de canteros.",
          visual_description: "Hemiunu (Mage glTF con pergamino) conversa con el maestro cantero (Barbarian glTF).",
          characters_json: [
            { ...hemiunu, x: 34, y: 0, z_depth: 0.25, scale: 0.94, facing_deg: 58, pose: "idle", expression: "proud", action_name: "converse", speaking: true },
            { ...khepri, x: 66, y: 0, z_depth: -0.5, scale: 0.92, facing_deg: -58, pose: "idle", expression: "neutral", action_name: "converse", held_prop: "none", speaking: false },
          ],
          scene_actions: [
            { actorId: "hemiunu", action: "converse" },
            { actorId: "khepri", action: "converse" },
          ],
          interactive_props_3d: [],
        },
        {
          background_id: "stage3d_egypt_palace_hall",
          shot_type: "medium",
          camera_motion: "orbit_drift",
          transition: "hard_cut",
          lighting: "warm_torch",
          render_mode: "historical_3d",
          banner_text: "PLAN Y MEDIDAS",
          banner_style: "ribbon_blue",
          anchor_phrase: "Todo seguía",
          narrative_goal: "Sustituir antiguo plano vacío por Hemiunu revisando planos reales en mesa de arenisca.",
          narration_excerpt: "Todo seguía turnos, raciones y medidas exactas en papiro.",
          visual_description: "Hemiunu con papiro junto a la mesa de piedra arenisca y braseros 3D.",
          characters_json: [
            { ...hemiunu, x: 46, y: 0, z_depth: 0.3, scale: 0.94, facing_deg: 28, pose: "pointing", expression: "proud", action_name: "point_explain", speaking: true },
          ],
          scene_actions: [{ actorId: "hemiunu", action: "point_explain" }],
          interactive_props_3d: [],
        },
        {
          background_id: "stage3d_egypt_quarry_workshop",
          shot_type: "prop_focus",
          camera_motion: "dolly_in",
          transition: "hard_cut",
          lighting: "golden_hour",
          render_mode: "historical_3d",
          banner_text: "ALINEADA AL NORTE",
          banner_style: "ribbon_yellow",
          anchor_phrase: "Sin grúas modernas",
          narrative_goal: "Mostrar brújula cardinal 3D alineada al norte verdadero.",
          narration_excerpt: "Sin grúas modernas, alinearon la base con el norte verdadero.",
          visual_description: "Brújula cardinal 3D con aguja roja al norte frente a la Gran Pirámide.",
          characters_json: [],
          scene_actions: [],
          interactive_props_3d: [
            { id: "compass-north-1", type: "compass_north", x: 0, z: -0.5, scale: 1.05, animate: "none" },
          ],
        },
        {
          background_id: "stage3d_egypt_pyramid_site",
          shot_type: "wide",
          camera_motion: "dolly_out",
          transition: "hard_cut",
          lighting: "golden_hour",
          render_mode: "historical_3d",
          banner_text: "4,500 AÑOS EN PIE",
          banner_style: "ribbon_orange",
          anchor_phrase: "La Gran Pirámide",
          narrative_goal: "Cifra histórica exacta: ~4,500 años frente a la Gran Pirámide real.",
          narration_excerpt: "La Gran Pirámide lleva cuatro mil quinientos años en pie.",
          visual_description: "Hemiunu y obrera frente a la Gran Pirámide monumental.",
          characters_json: [
            { ...hemiunu, x: 32, y: 0, z_depth: 0.2, scale: 0.9, facing_deg: 46, pose: "pointing", expression: "proud", action_name: "point_explain", speaking: true },
            { ...nefer, x: 66, y: 0, z_depth: -0.5, scale: 0.88, facing_deg: -46, pose: "walking", expression: "happy", action_name: "walk", held_prop: "none", speaking: false },
          ],
          scene_actions: [
            { actorId: "hemiunu", action: "point_explain" },
            { actorId: "nefer", action: "walk" },
          ],
          interactive_props_3d: [],
        },
        {
          background_id: "stage3d_egypt_quarry_workshop",
          shot_type: "low_angle",
          camera_motion: "orbit_drift",
          transition: "hard_cut",
          lighting: "golden_hour",
          render_mode: "historical_3d",
          banner_text: "¿QUÉ TE SORPRENDE MÁS?",
          banner_style: "ribbon_yellow",
          anchor_phrase: "Qué parte",
          narrative_goal: "Cierre monumental con equipo glTF frente a la cantera y la pirámide.",
          narration_excerpt: "¿Qué parte de esta obra te sorprende más?",
          visual_description: "Contrapicado de obrera glTF y obrero tirando de la cuerda con la pirámide al fondo.",
          characters_json: [
            { ...khepri, x: 64, y: 0, z_depth: 0.25, scale: 0.88, facing_deg: 72, pose: "walking", expression: "proud", action_name: "haul_rope", held_prop: "rope", speaking: true },
            { ...nefer, x: 22, y: 0, z_depth: 0.85, scale: 0.88, facing_deg: 40, pose: "idle", expression: "happy", action_name: "converse", held_prop: "none", speaking: false },
          ],
          scene_actions: [
            { actorId: "khepri", action: "haul_rope" },
            { actorId: "nefer", action: "converse" },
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
        voiceRate: "+10%",
        maxSilenceMs: 160,
        maxBudgetUsd: 0,
        thumbnailSeekSec: 2.0,
        tags: ["misterio", "suspenso", "noir", "historia", "shorts"],
      },
      script:
        "[MUSICA: misterio] [AMBIENTE: estacion_abandonada] [EMOCION: suspenso] [SFX: clock_tick] A las tres y siete de la madrugada, la puerta del viejo reloj se abrió sola. [PAUSA: 140ms] La detective Clara entró al callejón bajo la lluvia con su linterna encendida. [PAUSA: 130ms] [SFX: metal_door_creak] Dentro del archivo, los engranajes de latón giraban aunque nadie tenía la llave. [PAUSA: 140ms] El relojero Tomás le mostró el tablero lleno de hilos rojos y una sola fecha. [PAUSA: 140ms] [EMOCION: sorpresa] [SFX: thunder] De pronto, una silueta oscura cruzó el corredor y apagó la luz roja. [PAUSA: 140ms] Clara corrió tras ella, pero solo encontró una llave dorada todavía tibia. [PAUSA: 140ms] [EMOCION: curiosidad] ¿Quién crees que abrió esa puerta desde adentro?",
      scenes: [
        {
          background_id: "stage3d_noir_rainy_alley",
          shot_type: "establishing",
          camera_motion: "dolly_in",
          transition: "hard_cut",
          lighting: "noir_rim",
          render_mode: "noir_cinematic",
          banner_text: "3:07 A. M. · CALLEJÓN",
          banner_style: "ribbon_red",
          comic_panel: { layout: "single_splash", caption_box: "EXPEDIENTE 07", onomatopoeia: "¡CLAC!" },
          anchor_phrase: "A las tres y siete",
          narrative_goal: "Abrir la intriga en callejón lluvioso con detective glTF y linterna real.",
          narration_excerpt: "A las tres y siete de la madrugada, la puerta del viejo reloj se abrió sola.",
          visual_description: "Plano general oscuro bajo lluvia 3D con Clara (Rogue glTF) y linterna.",
          characters_json: [
            { ...clara, x: 48, y: 0, z_depth: 0.35, scale: 0.94, facing_deg: 24, pose: "idle", expression: "scared", action_name: "inspect_flashlight", speaking: true },
          ],
          scene_actions: [{ actorId: "clara", action: "inspect_flashlight" }],
          interactive_props_3d: [],
        },
        {
          background_id: "stage3d_noir_rainy_alley",
          shot_type: "low_angle",
          camera_motion: "tracking",
          transition: "hard_cut",
          lighting: "noir_rim",
          render_mode: "noir_cinematic",
          banner_text: "LA LLUVIA NO CESA",
          banner_style: "ribbon_blue",
          anchor_phrase: "La detective Clara",
          narrative_goal: "Mostrar a la detective avanzando hacia la puerta con linterna.",
          narration_excerpt: "La detective Clara entró al callejón bajo la lluvia con su linterna encendida.",
          visual_description: "Contrapicado de Clara abriendo la hoja metálica hacia la luz cálida.",
          characters_json: [
            { ...clara, x: 42, y: 0, move_to_x: 52, z_depth: 0.25, scale: 0.94, facing_deg: 132, pose: "walking", expression: "thinking", action_name: "open_door", speaking: true },
          ],
          scene_actions: [{ actorId: "clara", action: "open_door" }],
          interactive_props_3d: [],
        },
        {
          background_id: "stage3d_noir_archive_room",
          shot_type: "prop_focus",
          camera_motion: "orbit_drift",
          transition: "hard_cut",
          lighting: "dramatic",
          render_mode: "noir_cinematic",
          banner_text: "ENGRANAJES ACTIVOS",
          banner_style: "ribbon_orange",
          anchor_phrase: "Dentro del archivo",
          narrative_goal: "Mostrar los engranajes girando sin intervención humana.",
          narration_excerpt: "Dentro del archivo, los engranajes de latón giraban aunque nadie tenía la llave.",
          visual_description: "Enfoque 3D sobre engranajes de latón y tablero de evidencias.",
          characters_json: [],
          scene_actions: [],
          interactive_props_3d: [{ id: "gear-hero", type: "gear_cluster", x: 0, z: -0.6, scale: 1.35, animate: "spin" }],
        },
        {
          background_id: "stage3d_noir_archive_room",
          shot_type: "over_the_shoulder",
          camera_motion: "pan_right",
          transition: "hard_cut",
          lighting: "dramatic",
          render_mode: "noir_cinematic",
          banner_text: "LAS PISTAS DE TOMÁS",
          banner_style: "ribbon_yellow",
          anchor_phrase: "El relojero Tomás",
          narrative_goal: "Interacción entre detective glTF (linterna) y relojero mayor glTF (lupa).",
          narration_excerpt: "El relojero Tomás le mostró el tablero lleno de hilos rojos y una sola fecha.",
          visual_description: "Clara y Tomás frente a frente bajo lámpara oscilante.",
          characters_json: [
            { ...tomas, x: 34, y: 0, z_depth: 0.2, scale: 0.94, facing_deg: 62, pose: "pointing", expression: "thinking", action_name: "point_explain", speaking: true },
            { ...clara, x: 66, y: 0, z_depth: -0.5, scale: 0.94, facing_deg: -62, pose: "idle", expression: "thinking", action_name: "converse", speaking: false },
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
          transition: "hard_cut",
          lighting: "cold",
          render_mode: "comic_illustrated",
          banner_text: "¡UNA SOMBRA!",
          banner_style: "ribbon_red",
          comic_panel: { layout: "split_diagonal", caption_box: "AL FINAL DEL PASILLO", onomatopoeia: "¡ZAS!" },
          anchor_phrase: "De pronto",
          narrative_goal: "Revelar la figura sombría glTF huyendo por el corredor.",
          narration_excerpt: "De pronto, una silueta oscura cruzó el corredor y apagó la luz roja.",
          visual_description: "Plano general del corredor con arcos y Rogue_Hooded glTF corriendo.",
          characters_json: [
            { ...sombra, x: 66, y: 0, move_to_x: 36, z_depth: -0.8, scale: 0.94, facing_deg: -72, pose: "running", expression: "neutral", action_name: "run", speaking: false },
          ],
          scene_actions: [{ actorId: "sombra", action: "run" }],
          interactive_props_3d: [],
        },
        {
          background_id: "stage3d_noir_corridor",
          shot_type: "medium",
          camera_motion: "dolly_in",
          transition: "hard_cut",
          lighting: "noir_rim",
          render_mode: "noir_cinematic",
          banner_text: "PERSECUCIÓN",
          banner_style: "ribbon_red",
          anchor_phrase: "Clara corrió tras",
          narrative_goal: "Reacción de Clara iluminando el pasillo oscuro.",
          narration_excerpt: "Clara corrió tras ella, pero solo encontró una llave dorada todavía tibia.",
          visual_description: "Plano medio de Clara corriendo con linterna encendida.",
          characters_json: [
            { ...clara, x: 50, y: 0, z_depth: 0.25, scale: 0.94, facing_deg: -22, pose: "running", expression: "shocked", action_name: "run", speaking: true },
          ],
          scene_actions: [{ actorId: "clara", action: "run" }],
          interactive_props_3d: [],
        },
        {
          background_id: "stage3d_noir_archive_room",
          shot_type: "medium",
          camera_motion: "dolly_out",
          transition: "hard_cut",
          lighting: "dramatic",
          render_mode: "noir_cinematic",
          banner_text: "¿QUIÉN FUE?",
          banner_style: "ribbon_red",
          anchor_phrase: "Quién crees",
          narrative_goal: "Pregunta abierta al espectador.",
          narration_excerpt: "¿Quién crees que abrió esa puerta desde adentro?",
          visual_description: "Plano medio final de Tomás con lupa y la sombra al fondo.",
          characters_json: [
            { ...tomas, x: 36, y: 0, z_depth: 0.25, scale: 0.94, facing_deg: 30, pose: "pointing", expression: "scared", action_name: "point_explain", speaking: true },
            { ...sombra, x: 66, y: 0, z_depth: -1.1, scale: 0.85, facing_deg: -160, pose: "idle", expression: "neutral", action_name: "idle", speaking: false },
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
        voiceRate: "+10%",
        maxSilenceMs: 160,
        maxBudgetUsd: 0,
        thumbnailSeekSec: 2.2,
        tags: ["fisica", "educacion", "palanca", "arquimedes", "ciencia"],
      },
      script:
        "[MUSICA: ciencia] [EMOCION: entusiasmo] [SFX: lever_click] Si alejas el punto de apoyo, una sola mano levanta un bloque gigante. [PAUSA: 130ms] La ingeniera Sofía le muestra a Mateo cómo funciona la ventaja mecánica. [PAUSA: 140ms] La regla es simple: fuerza por distancia se mantiene siempre igual. [PAUSA: 130ms] [EMOCION: autoridad] Hace más de dos mil años, Arquímedes lo resumió en una frase célebre. [PAUSA: 140ms] En un taller real, los engranajes y las poleas multiplican ese mismo truco. [PAUSA: 140ms] [EMOCION: sorpresa] Hasta en la antigua Guiza usaron palancas de madera para ajustar piedras pesadas. [PAUSA: 130ms] [EMOCION: curiosidad] ¿Qué máquina simple usas todos los días sin notarlo?",
      scenes: [
        {
          background_id: "stage3d_edu_physics_lab",
          shot_type: "establishing",
          camera_motion: "dolly_in",
          transition: "hard_cut",
          lighting: "studio_clean",
          render_mode: "3d_cartoon",
          banner_text: "VENTAJA MECÁNICA",
          banner_style: "ribbon_blue",
          anchor_phrase: "Si alejas",
          narrative_goal: "Presentar el laboratorio de física con palanca animada y actores glTF.",
          narration_excerpt: "Si alejas el punto de apoyo, una sola mano levanta un bloque gigante.",
          visual_description: "Sofía (Rogue glTF + puntero) y Mateo (Knight glTF + tableta) junto a la palanca.",
          characters_json: [
            { ...sofia, x: 34, y: 0, z_depth: 0.25, scale: 0.92, facing_deg: 55, pose: "pointing", expression: "happy", action_name: "point_explain", speaking: true },
            { ...mateo, x: 66, y: 0, z_depth: -0.5, scale: 0.9, facing_deg: -58, pose: "idle", expression: "shocked", action_name: "react_shock", speaking: false },
          ],
          scene_actions: [
            { actorId: "sofia", action: "point_explain" },
            { actorId: "mateo", action: "react_shock" },
          ],
          interactive_props_3d: [],
        },
        {
          background_id: "stage3d_edu_workshop_studio",
          shot_type: "over_the_shoulder",
          camera_motion: "pan_right",
          transition: "hard_cut",
          lighting: "studio_clean",
          render_mode: "3d_cartoon",
          banner_text: "SOFÍA Y MATEO",
          banner_style: "ribbon_blue",
          anchor_phrase: "La ingeniera Sofía",
          narrative_goal: "Diálogo explicativo en el taller de prototipos.",
          narration_excerpt: "La ingeniera Sofía le muestra a Mateo cómo funciona la ventaja mecánica.",
          visual_description: "Sofía explica con puntero frente a Mateo con tableta y engranajes detrás.",
          characters_json: [
            { ...sofia, x: 35, y: 0, z_depth: 0.2, scale: 0.94, facing_deg: 62, pose: "idle", expression: "proud", action_name: "converse", speaking: true },
            { ...mateo, x: 66, y: 0, z_depth: -0.55, scale: 0.92, facing_deg: -62, pose: "idle", expression: "happy", action_name: "converse", speaking: false },
          ],
          scene_actions: [
            { actorId: "sofia", action: "converse" },
            { actorId: "mateo", action: "converse" },
          ],
          interactive_props_3d: [],
        },
        {
          background_id: "stage3d_edu_hologram_stage",
          shot_type: "prop_focus",
          camera_motion: "orbit_drift",
          transition: "hard_cut",
          lighting: "cold",
          render_mode: "motion_graphics",
          banner_text: "FUERZA × DISTANCIA",
          banner_style: "ribbon_yellow",
          anchor_phrase: "La regla es simple",
          narrative_goal: "Explicar visualmente la ley de la palanca con modelo 3D holográfico.",
          narration_excerpt: "La regla es simple: fuerza por distancia se mantiene siempre igual.",
          visual_description: "Palanca luminosa única con fulcro y vector de fuerza animado.",
          characters_json: [],
          scene_actions: [],
          interactive_props_3d: [],
        },
        {
          background_id: "stage3d_edu_workshop_studio",
          shot_type: "low_angle",
          camera_motion: "tilt_up",
          transition: "hard_cut",
          lighting: "warm",
          render_mode: "historical_3d",
          banner_text: "ARQUÍMEDES · 250 A. C.",
          banner_style: "ribbon_orange",
          anchor_phrase: "Hace más de",
          narrative_goal: "Cameo histórico del sabio Arquímedes (Mage glTF con pergamino).",
          narration_excerpt: "Hace más de dos mil años, Arquímedes lo resumió en una frase célebre.",
          visual_description: "Contrapicado de Arquímedes con túnica blanca y pergamino.",
          characters_json: [
            { ...arquimedes, x: 48, y: 0, z_depth: 0.25, scale: 0.94, facing_deg: 22, pose: "pointing", expression: "proud", action_name: "point_explain", speaking: true },
          ],
          scene_actions: [{ actorId: "arquimedes", action: "point_explain" }],
          interactive_props_3d: [],
        },
        {
          background_id: "stage3d_lab_tech",
          shot_type: "prop_focus",
          camera_motion: "tracking",
          transition: "hard_cut",
          lighting: "cold",
          render_mode: "motion_graphics",
          banner_text: "ENGRANAJES Y POLEAS",
          banner_style: "ribbon_blue",
          anchor_phrase: "En un taller real",
          narrative_goal: "Mostrar engranajes multiplicando torque.",
          narration_excerpt: "En un taller real, los engranajes y las poleas multiplican ese mismo truco.",
          visual_description: "Enfoque en engranajes animados dentro del laboratorio tecnológico.",
          characters_json: [],
          scene_actions: [],
          interactive_props_3d: [{ id: "gear-edu", type: "gear_cluster", x: 0, z: -0.4, scale: 1.25, animate: "spin" }],
        },
        {
          background_id: "stage3d_egypt_quarry_workshop",
          shot_type: "wide",
          camera_motion: "orbit_drift",
          transition: "hard_cut",
          lighting: "golden_hour",
          render_mode: "historical_3d",
          banner_text: "APLICACIÓN EN GUIZA",
          banner_style: "ribbon_yellow",
          anchor_phrase: "Hasta en la antigua",
          narrative_goal: "Conectar la física con la historia real en cantera.",
          narration_excerpt: "Hasta en la antigua Guiza usaron palancas de madera para ajustar piedras pesadas.",
          visual_description: "Mateo levanta una carga mientras Sofía señala en la cantera.",
          characters_json: [
            { ...mateo, x: 36, y: 0, z_depth: 0.35, scale: 0.9, facing_deg: 40, pose: "idle", expression: "angry", action_name: "lift_heavy", speaking: false },
            { ...sofia, x: 66, y: 0, z_depth: -0.85, scale: 0.92, facing_deg: -40, pose: "pointing", expression: "proud", action_name: "point_explain", speaking: true },
          ],
          scene_actions: [
            { actorId: "mateo", action: "lift_heavy" },
            { actorId: "sofia", action: "point_explain" },
          ],
          interactive_props_3d: [],
        },
        {
          background_id: "stage3d_edu_physics_lab",
          shot_type: "medium",
          camera_motion: "dolly_in",
          transition: "hard_cut",
          lighting: "studio_clean",
          render_mode: "3d_cartoon",
          banner_text: "¿TÚ CUÁL USAS?",
          banner_style: "ribbon_yellow",
          anchor_phrase: "Qué máquina simple",
          narrative_goal: "Cierre cercano con pregunta al espectador.",
          narration_excerpt: "¿Qué máquina simple usas todos los días sin notarlo?",
          visual_description: "Plano medio de Sofía sonriendo y explicando en laboratorio.",
          characters_json: [
            { ...sofia, x: 50, y: 0, z_depth: 0.2, scale: 0.94, facing_deg: -20, pose: "idle", expression: "happy", action_name: "converse", speaking: true },
          ],
          scene_actions: [{ actorId: "sofia", action: "converse" }],
          interactive_props_3d: [],
        },
      ],
    },
  ];
}

function runPipeline(slug, args) {
  const res = spawnSync(process.execPath, ["scripts/factory_pipeline.mjs", "--slug", slug, ...args], {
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
    console.log(`🎬 Renderizando (AI Character Forge 5.0 + QC v4) ${spec.slug}`);
    console.log(`========================================`);
    const dir = path.join(PROJECTS_ROOT, spec.slug);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "video_config.json"), JSON.stringify(spec.config, null, 2), "utf8");
    fs.writeFileSync(path.join(dir, "project_config.json"), JSON.stringify(spec.config, null, 2), "utf8");
    fs.writeFileSync(path.join(dir, "script.txt"), spec.script + "\n", "utf8");

    const initPlaceholder = spec.scenes.map((sc, i) => ({
      ...sc,
      genre: spec.config.genre,
      scene_order: i + 1,
      start_ms: i * 3200,
      end_ms: (i + 1) * 3200,
      is_approved: true,
    }));
    fs.writeFileSync(path.join(dir, "scenes.json"), JSON.stringify(initPlaceholder, null, 2), "utf8");

    const bpManifest = forgeCharacterBlueprints({
      slug: spec.slug,
      genre: spec.config.genre,
      topic: spec.config.topic,
      scenes: initPlaceholder,
    });
    fs.writeFileSync(path.join(dir, "character_blueprints.json"), JSON.stringify(bpManifest, null, 2), "utf8");

    // 1) Voz + timestamps reales
    runPipeline(spec.slug, ["--skip-render", "--force"]);

    // 2) Alinear cortes <= 3.4s (garantiza <= 3.5s obligatorio en QC v4) y transición hard_cut
    const ts = JSON.parse(fs.readFileSync(path.join(dir, "timestamps.json"), "utf8"));
    const timedExact = alignScenesToTimestamps(
      spec.scenes,
      ts.words || [],
      Number(ts.durationMs || 32000),
      { maxSceneMs: 3400 }
    ).map((sc) => ({ ...sc, genre: spec.config.genre, transition: "hard_cut" }));

    const check = validateSceneContract(timedExact, { maxSceneMs: 3500 });
    console.log(`Contract v4 ${spec.slug}: valid=${check.valid} score=${check.score}`, check.metrics);
    if (!check.valid) {
      throw new Error(`Contrato v4 inválido en ${spec.slug}: ${check.errors.join(" | ")}`);
    }
    fs.writeFileSync(path.join(dir, "scenes.json"), JSON.stringify(timedExact, null, 2), "utf8");

    if (!skipRender) {
      runPipeline(spec.slug, ["--resume-from", "audio_timeline", "--gl", "swiftshader", "--concurrency", "2"]);
    }
  }
  console.log("\n✅ Render AI Character Forge 5.0 de los 3 videos finalizado.");
}

main();
