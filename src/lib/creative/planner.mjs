/**
 * Creative Evolution Engine — 7. Creative Planner (9 pasos + congelado determinista).
 * Orquesta StoryMemory, ActionGenerator, ProceduralAssets, NoveltyEngine,
 * AntiRepetitionEngine y Propagación de Continuidad antes del render.
 */

import crypto from "node:crypto";
import { createSeededRandom } from "../animation/physics.mjs";
import { propagateNarrativeContinuity } from "../storyboard/continuity.mjs";
import { generateCreativeChoreography } from "./actionGenerator.mjs";
import { auditVideoDiversity } from "./antiRepetition.mjs";
import { designNovelComposition, LAYOUT_PATTERNS } from "./noveltyEngine.mjs";
import { generateProceduralAssetsForScene } from "./proceduralAssets.mjs";
import { createStoryMemory } from "./storyMemory.mjs";

const CAMERA_POOL = [
  "tracking",
  "dolly_in",
  "orbit_drift",
  "pan_right",
  "tilt_up",
  "rack_focus",
  "pan_left",
  "dolly_out",
  "whip_pan",
  "tilt_down",
  "push_in_lento",
];

const EFFECT_POOL = [
  "floating_particles",
  "volumetric_rays",
  "grid_pulse",
  "atmospheric_fog",
  "speed_lines",
  "bloom",
  "electricity",
  "spotlight",
];

const TRANSITION_POOL = [
  "cross_dissolve",
  "slide_left",
  "hard_cut",
  "fade",
  "zoom_in",
  "flash_white",
];

const GENRE_BACKGROUNDS = {
  science: [
    "sim_tech_ai_matrix_3d",
    "sim_dna_biology_3d",
    "space_lab",
    "sim_solar_system_3d",
    "sim_brain_neural_3d",
    "chalk_physics",
    "sim_black_hole_3d",
  ],
  adventure: [
    "rancho",
    "sim_ecosystem_forest_3d",
    "sim_mystery_lighthouse_3d",
    "sim_weather_storm_3d",
    "sim_ocean_depths_3d",
    "ciudad",
    "sim_architecture_blueprint_3d",
  ],
  educational: [
    "chalk_physics",
    "sim_architecture_blueprint_3d",
    "aula",
    "oficina",
    "sim_history_timeline_3d",
    "sim_city_skyline_3d",
    "sim_anatomy_heart_3d",
  ],
};

function pickLeastUsed(pool, bucket, memory, rng, avoid = null) {
  let best = pool[0];
  let bestScore = -Infinity;
  for (const item of pool) {
    const pen = memory ? memory.getRecencyPenalty(bucket, item, 6) : 0;
    const avoidPen = avoid && item === avoid ? 14 : 0;
    const score = rng() * 1.8 - pen - avoidPen;
    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  }
  return best;
}

/**
 * Ejecuta los 9 pasos del Creative Planner y devuelve un plan congelado con `planHash`.
 * @param {{
 *   slug: string,
 *   title: string,
 *   genre: "science" | "adventure" | "educational",
 *   events: Array<{ text: string, banner?: string, bannerStyle?: string, continueFromPrev?: boolean, actionArcId?: string, sfx?: string }>,
 *   durationMs: number,
 *   protagonist?: Record<string, any>,
 *   sharedMemory?: import("./storyMemory.mjs").StoryMemory | null,
 *   seed?: string | number,
 * }} params
 */
export function buildCreativePlan({
  slug,
  title,
  genre = "science",
  events = [],
  durationMs = 18000,
  protagonist = { id: "hero", outfit: "casual", accessory: "glasses", age_stage: "adult", hair_style: "short" },
  sharedMemory = null,
  seed = slug,
}) {
  const memory = sharedMemory ?? createStoryMemory();
  const rng = createSeededRandom(`${seed}:planner:${genre}`);
  const safeEvents = events.length > 0 ? events : [{ text: title, banner: title.toUpperCase().slice(0, 26) }];
  const n = safeEvents.length;
  const segMs = Math.max(1800, Math.round(durationMs / n));

  const scenes = [];
  let prevComp = null;
  let prevBg = null;
  let prevCam = null;
  let prevFx = null;
  let prevChoreo = null;
  let prevEndX = 28;

  // Pasos 1–6: construir storyboard, coreografías, composición, assets, cámaras y transiciones
  for (let i = 0; i < n; i += 1) {
    const ev = safeEvents[i];
    const start_ms = i * segMs;
    const end_ms = i === n - 1 ? durationMs : (i + 1) * segMs;
    const durMs = Math.max(1000, end_ms - start_ms);
    const continueFlag = Boolean(ev.continueFromPrev);

    const novelty = designNovelComposition({
      genre,
      sceneIndex: i,
      seed,
      memory,
      continueFromPrev: continueFlag,
      prevComposition: prevComp,
    });

    const bgPool = GENRE_BACKGROUNDS[genre] || GENRE_BACKGROUNDS.science;
    const bg =
      continueFlag && prevBg
        ? prevBg
        : pickLeastUsed(bgPool, "backgrounds", memory, rng, prevBg);

    const cam = pickLeastUsed(CAMERA_POOL, "cameras", memory, rng, prevCam);
    const fx = pickLeastUsed(EFFECT_POOL, "effects", memory, rng, prevFx);
    const tr = i === 0 ? "hard_cut" : pickLeastUsed(TRANSITION_POOL, "transitions", memory, rng, scenes[i - 1]?.transition);

    const startX = continueFlag ? prevEndX : novelty.layout.charX;
    const choreo = generateCreativeChoreography({
      eventText: ev.text,
      genre,
      durationMs: durMs,
      startX,
      floorY: 1500,
      seed,
      sceneIndex: i,
      memory,
      avoidChoreo: continueFlag ? null : prevChoreo,
    });

    const proceduralAssets = generateProceduralAssetsForScene({
      genre,
      eventText: ev.text,
      palette: novelty.palette,
      seed,
      sceneIndex: i,
      memory,
      layoutPattern: novelty.layout.id,
    });

    const creativeSignature = crypto
      .createHash("sha256")
      .update(`${slug}|${i}|${bg}|${novelty.layout.id}|${novelty.palette.id}|${choreo.choreographyKey}|${cam}|${fx}`)
      .digest("hex")
      .slice(0, 12);

    const scene = {
      scene_order: i,
      start_ms,
      end_ms,
      background_id: bg,
      camera_motion: cam,
      transition: tr,
      effect_id: fx,
      shot_type: novelty.layout.shot,
      lighting: novelty.palette.lighting,
      color_grade: novelty.palette.colorGrade,
      banner_text: ev.banner || null,
      banner_style: ev.bannerStyle || (genre === "adventure" ? "alert" : genre === "educational" ? "money" : "info"),
      speech_bubble: null,
      sfx_cue: ev.sfx || null,
      props_json: [],
      motion_graphic: null,
      is_approved: true,
      continue_from_prev: continueFlag,
      ...(ev.actionArcId ? { action_arc_id: ev.actionArcId } : {}),
      camera_target_id: protagonist.id || "hero",
      environment_animation: novelty.environmentAnimation,
      composition_spec: novelty.compositionSpec,
      procedural_assets_json: proceduralAssets,
      particle_emitters_json: choreo.emitters,
      creative_signature: creativeSignature,
      characters_json: [
        {
          ...protagonist,
          x: startX,
          y: novelty.layout.charY,
          scale: novelty.layout.scale,
          pose: choreo.initialPose,
          expression: choreo.initialExpression,
          speaking: true,
          rig_mode: "v5",
          action_sequence: choreo.actionSequence,
          motion_profile: choreo.motionProfile,
        },
      ],
    };

    scenes.push(scene);
    memory.recordScene(scene, { justifiedContinuity: continueFlag });

    prevComp = novelty.compositionSpec;
    prevBg = bg;
    prevCam = cam;
    prevFx = fx;
    prevChoreo = choreo.choreographyKey;
    prevEndX = choreo.endX;
  }

  // Pasos 7–8: Auditar diversidad y auto-corregir repeticiones (hasta 3 rondas deterministas)
  let diversity = auditVideoDiversity(scenes);
  for (let round = 0; round < 3 && diversity.violations.length > 0; round += 1) {
    for (const v of diversity.violations) {
      const idx = scenes.findIndex((s) => s.scene_order === v.sceneOrder);
      if (idx <= 0) continue;
      const sc = scenes[idx];
      const prev = scenes[idx - 1];
      if (v.type === "same_camera") {
        sc.camera_motion = pickLeastUsed(CAMERA_POOL, "cameras", memory, rng, prev.camera_motion);
      } else if (v.type === "same_effect") {
        sc.effect_id = pickLeastUsed(EFFECT_POOL, "effects", memory, rng, prev.effect_id);
      } else if (v.type === "same_background") {
        const bgPool = GENRE_BACKGROUNDS[genre] || GENRE_BACKGROUNDS.science;
        sc.background_id = pickLeastUsed(bgPool, "backgrounds", memory, rng, prev.background_id);
      } else if (v.type === "same_composition") {
        const alt = LAYOUT_PATTERNS.find((l) => l.id !== prev.composition_spec?.layout && l.id !== sc.composition_spec?.layout) || LAYOUT_PATTERNS[(idx + round + 2) % LAYOUT_PATTERNS.length];
        sc.composition_spec = { ...sc.composition_spec, layout: alt.id, horizonPct: alt.horizonPct };
        sc.shot_type = alt.shot;
        sc.characters_json[0].x = alt.charX;
      } else if (v.type === "same_action") {
        const rep = generateCreativeChoreography({
          eventText: safeEvents[idx]?.text || "",
          genre,
          durationMs: sc.end_ms - sc.start_ms,
          startX: sc.characters_json[0].x,
          seed: `${seed}:fix:${round}`,
          sceneIndex: idx,
          memory,
          avoidChoreo: (prev.characters_json[0]?.action_sequence || []).map((s) => s.pose).join("->"),
        });
        sc.characters_json[0].pose = rep.initialPose;
        sc.characters_json[0].action_sequence = rep.actionSequence;
        sc.characters_json[0].motion_profile = rep.motionProfile;
      }
    }
    diversity = auditVideoDiversity(scenes);
  }

  // Paso 9: Propagar continuidad narrativa y congelar plan con hash determinista SHA-256
  const frozenScenes = propagateNarrativeContinuity(scenes);
  memory.markProject(slug);

  const planHash = crypto
    .createHash("sha256")
    .update(JSON.stringify(frozenScenes))
    .digest("hex")
    .slice(0, 16);

  return {
    slug,
    title,
    genre,
    frozen: true,
    planHash,
    diversity,
    scenes: frozenScenes,
    memorySummary: memory.getSummary(),
  };
}
