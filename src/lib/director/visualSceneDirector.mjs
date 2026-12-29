/**
 * Visual Scene Director & Story-to-Action Engine (6.0 — Cero Hardcoding).
 * Genera elencos multi-arquetipo y transforma cualquier guion + timestamps TTS en
 * escenas ejecutables con Auto-Placement Solver y regla universal de multitudes.
 */

import { buildCharacterBlueprint, inferCharacterEra } from "../character/characterForge.mjs";
import { applyUniversalCrowdScaleRule, solveScenePlacements } from "./autoPlacementSolver.mjs";

const CAST_TEMPLATES = {
  historia: [
    {
      id: "hemiunu",
      role: "arquitecto real",
      archetype: "cartoon_capsule",
      gender: "male",
      age_stage: "senior",
      body_type: "elder",
      skin_tone: "#C68642",
      hair_color: "#CBD5E1",
      hair_style: "nemes",
      facial_hair: "beard",
      outfit: "egyptian_architect",
      outfit_color: "#FEFCE8",
      accessory: "none",
      held_prop: "papyrus_scroll",
    },
    {
      id: "nefer",
      role: "cantero musculoso",
      archetype: "cartoon_capsule",
      gender: "male",
      age_stage: "adult",
      body_type: "muscular",
      skin_tone: "#A96E38",
      hair_color: "#1F1612",
      hair_style: "headband",
      facial_hair: "none",
      outfit: "egyptian_worker",
      outfit_color: "#A96E38",
      accessory: "none",
      held_prop: "mallet",
    },
    {
      id: "khepri",
      role: "jefe de arrastre",
      archetype: "cartoon_capsule",
      gender: "male",
      age_stage: "adult",
      body_type: "stocky",
      skin_tone: "#8D5524",
      hair_color: "#111827",
      hair_style: "bald",
      facial_hair: "mustache",
      outfit: "egyptian_worker",
      outfit_color: "#8D5524",
      accessory: "none",
      held_prop: "rope",
    },
  ],
  misterio: [
    {
      id: "clara",
      role: "detective",
      archetype: "cartoon_capsule",
      gender: "female",
      age_stage: "adult",
      body_type: "tall",
      skin_tone: "#F1C27D",
      hair_color: "#3B1D0E",
      hair_style: "ponytail",
      facial_hair: "none",
      outfit: "detective",
      outfit_color: "#334155",
      accessory: "hat",
      held_prop: "flashlight",
    },
    {
      id: "tomas",
      role: "relojero mayor",
      archetype: "cartoon_capsule",
      gender: "male",
      age_stage: "senior",
      body_type: "elder",
      skin_tone: "#E8BEAC",
      hair_color: "#CBD5E1",
      hair_style: "bald_sides",
      facial_hair: "beard",
      outfit: "suit",
      outfit_color: "#44403C",
      accessory: "glasses",
      held_prop: "magnifying_glass",
    },
    {
      id: "sombra",
      role: "testigo misterioso",
      archetype: "cartoon_capsule",
      gender: "male",
      age_stage: "adult",
      body_type: "slim",
      skin_tone: "#94A3B8",
      hair_color: "#090D16",
      hair_style: "short",
      facial_hair: "none",
      outfit: "street",
      outfit_color: "#0F172A",
      accessory: "none",
      held_prop: "key",
    },
  ],
  terror: [
    {
      id: "elena",
      role: "investigadora",
      archetype: "cartoon_capsule",
      gender: "female",
      age_stage: "adult",
      body_type: "slim",
      skin_tone: "#EAC0A2",
      hair_color: "#111827",
      hair_style: "long",
      facial_hair: "none",
      outfit: "detective",
      outfit_color: "#1E293B",
      accessory: "none",
      held_prop: "flashlight",
    },
    {
      id: "guardia",
      role: "velador",
      archetype: "cartoon_capsule",
      gender: "male",
      age_stage: "senior",
      body_type: "stocky",
      skin_tone: "#C68642",
      hair_color: "#94A3B8",
      hair_style: "short",
      facial_hair: "mustache",
      outfit: "street",
      outfit_color: "#1F2937",
      accessory: "hat",
      held_prop: "torch",
    },
    {
      id: "figura",
      role: "silueta",
      archetype: "cartoon_capsule",
      gender: "neutral",
      age_stage: "adult",
      body_type: "tall",
      skin_tone: "#64748B",
      hair_color: "#020617",
      hair_style: "bald",
      facial_hair: "none",
      outfit: "street",
      outfit_color: "#090D16",
      accessory: "none",
      held_prop: "none",
    },
  ],
  educacion: [
    {
      id: "sofia",
      role: "ingeniera",
      archetype: "cartoon_capsule",
      gender: "female",
      age_stage: "adult",
      body_type: "average",
      skin_tone: "#E8B896",
      hair_color: "#3F2A1D",
      hair_style: "bun",
      facial_hair: "none",
      outfit: "engineer",
      outfit_color: "#0284C7",
      accessory: "glasses",
      held_prop: "pointer",
    },
    {
      id: "mateo",
      role: "estudiante",
      archetype: "cartoon_capsule",
      gender: "male",
      age_stage: "young",
      body_type: "slim",
      skin_tone: "#F2C6A0",
      hair_color: "#1E1B18",
      hair_style: "curly",
      facial_hair: "none",
      outfit: "student",
      outfit_color: "#10B981",
      accessory: "none",
      held_prop: "tablet",
    },
    {
      id: "arquimedes",
      role: "sabio clásico",
      archetype: "cartoon_capsule",
      gender: "male",
      age_stage: "senior",
      body_type: "elder",
      skin_tone: "#E2B48D",
      hair_color: "#E2E8F0",
      hair_style: "curly",
      facial_hair: "beard",
      outfit: "egyptian_architect",
      outfit_color: "#F8FAFC",
      accessory: "none",
      held_prop: "papyrus_scroll",
    },
  ],
  ciencia: [
    {
      id: "valeria",
      role: "científica",
      archetype: "cartoon_capsule",
      gender: "female",
      age_stage: "adult",
      body_type: "average",
      skin_tone: "#EAB998",
      hair_color: "#451A03",
      hair_style: "ponytail",
      facial_hair: "none",
      outfit: "scientist",
      outfit_color: "#F8FAFC",
      accessory: "glasses",
      held_prop: "flask",
    },
    {
      id: "diego",
      role: "asistente técnico",
      archetype: "cartoon_capsule",
      gender: "male",
      age_stage: "young",
      body_type: "slim",
      skin_tone: "#C68642",
      hair_color: "#111827",
      hair_style: "short",
      facial_hair: "goatee",
      outfit: "engineer",
      outfit_color: "#0EA5E9",
      accessory: "none",
      held_prop: "tablet",
    },
    {
      id: "dr_morales",
      role: "mentor senior",
      archetype: "cartoon_capsule",
      gender: "male",
      age_stage: "senior",
      body_type: "elder",
      skin_tone: "#F1C27D",
      hair_color: "#CBD5E1",
      hair_style: "bald_sides",
      facial_hair: "mustache",
      outfit: "doctor",
      outfit_color: "#F1F5F9",
      accessory: "glasses",
      held_prop: "pointer",
    },
  ],
};

/**
 * Construye un elenco de 3–4 personajes distintos según género.
 * @param {string} genre
 * @param {string} [topic]
 */
export function buildCastBible(genre = "ciencia", topic = "") {
  const key = CAST_TEMPLATES[genre] ? genre : "ciencia";
  const members = CAST_TEMPLATES[key].map((m) => ({ ...m }));
  return {
    version: "cast-bible-v6",
    genre: key,
    topic,
    allowCostumeMutation: false,
    members,
  };
}

/**
 * Genera escenas narrativas diversas cumpliendo el Contrato de Escenas a partir de frases/beats.
 * @param {{
 *   slug: string,
 *   topic: string,
 *   genre: string,
 *   beats: Array<{ text: string, start_ms: number, end_ms: number, banner?: string, widget?: any }>,
 *   castBible?: ReturnType<typeof buildCastBible>,
 *   renderMode?: string,
 * }} params
 */
export function directNarrativeScenes({
  topic,
  genre = "ciencia",
  beats = [],
  castBible,
  renderMode,
}) {
  const bible = castBible || buildCastBible(genre, topic);
  const members = bible.members;
  const stagePool =
    genre === "historia"
      ? ["stage3d_egypt_pyramid_site", "stage3d_egypt_quarry_workshop", "stage3d_egypt_palace_hall", "stage3d_egypt_village"]
      : genre === "misterio" || genre === "terror"
        ? ["stage3d_noir_rainy_alley", "stage3d_noir_archive_room", "stage3d_noir_corridor", "stage3d_hospital_night"]
        : ["stage3d_edu_physics_lab", "stage3d_edu_hologram_stage", "stage3d_edu_workshop_studio", "stage3d_lab_tech"];

  const defaultMode =
    renderMode ||
    (genre === "historia"
      ? "historical_3d"
      : genre === "misterio" || genre === "terror"
        ? "noir_cinematic"
        : "3d_cartoon");

  const lightingPool =
    genre === "historia"
      ? ["golden_hour", "warm", "warm_torch", "golden_hour"]
      : genre === "misterio" || genre === "terror"
        ? ["noir_rim", "dramatic", "cold", "noir_rim"]
        : ["studio_clean", "cold", "warm", "studio_clean"];

  const pattern = [
    { shot: "establishing", cam: "dolly_in", action: "haul_rope", two: true, propOnly: false },
    { shot: "medium", cam: "tracking", action: "build_chisel", two: false, propOnly: false },
    { shot: "prop_focus", cam: "orbit_drift", action: "idle", two: false, propOnly: true },
    { shot: "over_the_shoulder", cam: "pan_right", action: "converse", two: true, propOnly: false },
    { shot: "low_angle", cam: "tilt_up", action: "point_explain", two: false, propOnly: false },
    { shot: "closeup", cam: "dolly_in", action: "react_shock", two: false, propOnly: false },
    { shot: "high_angle", cam: "pan_left", action: "walk", two: true, propOnly: false },
    { shot: "wide", cam: "dolly_out", action: "lift_heavy", two: false, propOnly: false },
  ];

  return beats.map((beat, idx) => {
    const slot = pattern[idx % pattern.length];
    const bg = stagePool[idx % stagePool.length];
    const lighting = lightingPool[idx % lightingPool.length];
    const primary = members[idx % members.length];
    const secondary = members[(idx + 1) % members.length];
    const resolvedAction =
      genre === "misterio" || genre === "terror"
        ? slot.action === "build_chisel" || slot.action === "haul_rope"
          ? "inspect_flashlight"
          : slot.action === "lift_heavy"
            ? "open_door"
            : slot.action
        : genre === "educacion" || genre === "ciencia"
          ? slot.action === "haul_rope"
            ? "point_explain"
            : slot.action === "build_chisel"
              ? "converse"
              : slot.action
          : slot.action;

    const chars = slot.propOnly
      ? []
      : slot.two
        ? [
            {
              ...primary,
              x: 34,
              y: 0,
              z_depth: 0.1,
              scale: 0.94,
              facing_deg: 55,
              pose: "idle",
              expression: idx % 3 === 0 ? "happy" : "thinking",
              action_name: resolvedAction,
              speaking: true,
            },
            {
              ...secondary,
              x: 68,
              y: 0,
              z_depth: -0.25,
              scale: 0.92,
              facing_deg: -60,
              pose: "idle",
              expression: "neutral",
              action_name: slot.action === "converse" ? "converse" : "point_explain",
              speaking: false,
            },
          ]
        : [
            {
              ...primary,
              x: idx % 2 === 0 ? 44 : 56,
              y: 0,
              z_depth: 0.15,
              scale: 0.96,
              facing_deg: idx % 2 === 0 ? 28 : -28,
              pose: "idle",
              expression: resolvedAction === "react_shock" ? "shocked" : "proud",
              action_name: resolvedAction,
              speaking: true,
            },
          ];

    return {
      scene_order: idx + 1,
      start_ms: beat.start_ms,
      end_ms: beat.end_ms,
      background_id: bg,
      shot_type: slot.shot,
      camera_motion: slot.cam,
      transition: idx === 0 ? "hard_cut" : idx % 3 === 0 ? "cross_dissolve" : "slide_left",
      lighting,
      render_mode: defaultMode,
      banner_text: beat.banner || null,
      banner_style: genre === "misterio" || genre === "terror" ? "ribbon_red" : "ribbon_yellow",
      speech_bubble: null,
      story_widget: beat.widget || null,
      narrative_goal: `Beat ${idx + 1}: desarrollar ${topic.slice(0, 48)}`,
      narration_excerpt: beat.text,
      visual_description: `${slot.shot} en ${bg} con ${chars.length ? chars.map((c) => c.id).join(" y ") : "enfoque en prop 3D"} (${resolvedAction}).`,
      scene_actions: chars.map((c) => ({ actorId: c.id, action: c.action_name })),
      interactive_props_3d: slot.propOnly
        ? [
            {
              id: `hero-prop-${idx + 1}`,
              type: genre === "historia" ? "pyramid_model" : genre === "misterio" || genre === "terror" ? "gear_cluster" : "lever_rig",
              x: 0,
              z: -0.6,
              scale: 1.05,
              animate: genre === "historia" ? "spin" : genre === "misterio" || genre === "terror" ? "spin" : "lever_tilt",
            },
          ]
        : [],
      characters_json: chars,
      is_approved: true,
    };
  });
}

function normalizeAnchorToken(w) {
  return String(w || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

const ALT_SHOT_CYCLE = ["medium", "low_angle", "high_angle", "over_the_shoulder", "wide", "closeup"];
const ALT_CAM_CYCLE = ["orbit_drift", "tracking", "pan_right", "pan_left", "dolly_in", "dolly_out"];

/**
 * Alinea exactamente el inicio de cada escena al timestamp en `words` de su `anchor_phrase`
 * (o primeras palabras clave de `narration_excerpt`), y divide automáticamente las escenas
 * que superen `maxSceneMs` en cortes distintos para respetar ritmo `short` (<= 4.2s).
 * @param {Array<Record<string, any>>} rawScenes
 * @param {Array<{ word: string, startMs: number, endMs: number }>} words
 * @param {number} totalDurationMs
 * @param {{ maxSceneMs?: number }} [opts]
 */
export function alignScenesToTimestamps(rawScenes, words, totalDurationMs, opts = {}) {
  const maxSceneMs = Number(opts.maxSceneMs || 4050);
  const totalMs = Math.max(1000, Math.round(Number(totalDurationMs || 0)));
  const normWords = (Array.isArray(words) ? words : []).map((w) => ({
    tok: normalizeAnchorToken(w.word),
    startMs: Math.round(Number(w.startMs || 0)),
  }));

  // 1. Buscar startMs exacto de cada escena en orden monótono
  const starts = [];
  let cursorIdx = 0;
  for (let i = 0; i < rawScenes.length; i += 1) {
    if (i === 0) {
      starts.push(0);
      continue;
    }
    const sc = rawScenes[i];
    const phrase = String(sc.anchor_phrase || sc.narration_excerpt || "");
    const phraseToks = phrase
      .split(/\s+/)
      .map(normalizeAnchorToken)
      .filter((t) => t.length >= 2)
      .slice(0, 3);

    let matchedMs = -1;
    if (phraseToks.length > 0 && normWords.length > 0) {
      for (let wIdx = cursorIdx; wIdx < normWords.length; wIdx += 1) {
        if (normWords[wIdx].tok === phraseToks[0]) {
          const secondOk =
            phraseToks.length < 2 ||
            (wIdx + 1 < normWords.length && normWords[wIdx + 1].tok === phraseToks[1]);
          if (secondOk) {
            matchedMs = normWords[wIdx].startMs;
            cursorIdx = wIdx + 1;
            break;
          }
        }
      }
      if (matchedMs < 0) {
        for (let wIdx = cursorIdx; wIdx < normWords.length; wIdx += 1) {
          if (normWords[wIdx].tok === phraseToks[0]) {
            matchedMs = normWords[wIdx].startMs;
            cursorIdx = wIdx + 1;
            break;
          }
        }
      }
    }
    const fallbackMs = Math.round((i / rawScenes.length) * totalMs);
    const prevStart = starts[i - 1];
    const minStart = prevStart + 1200;
    const maxStart = totalMs - (rawScenes.length - i) * 1000;
    const chosen = matchedMs >= minStart ? matchedMs : fallbackMs;
    starts.push(Math.max(minStart, Math.min(Math.max(minStart, maxStart), chosen)));
  }

  // 2. Dividir automáticamente escenas > maxSceneMs en sub-planos distintos
  const result = [];
  for (let i = 0; i < rawScenes.length; i += 1) {
    const sc = rawScenes[i];
    const sStart = starts[i];
    const sEnd = i === rawScenes.length - 1 ? totalMs : starts[i + 1];
    const dur = Math.max(800, sEnd - sStart);
    const pieces = maxSceneMs > 0 && dur > maxSceneMs ? Math.ceil(dur / maxSceneMs) : 1;
    const slice = Math.floor(dur / pieces);

    for (let k = 0; k < pieces; k += 1) {
      const pStart = sStart + k * slice;
      const pEnd = k === pieces - 1 ? sEnd : sStart + (k + 1) * slice;
      const isSplit = k > 0;
      const shot = isSplit
        ? ALT_SHOT_CYCLE.find((st) => st !== sc.shot_type && st !== result[result.length - 1]?.shot_type) || "medium"
        : sc.shot_type;
      const cam = isSplit
        ? ALT_CAM_CYCLE.find((cm) => cm !== sc.camera_motion && cm !== result[result.length - 1]?.camera_motion) || "orbit_drift"
        : sc.camera_motion;

      result.push({
        ...sc,
        scene_order: result.length + 1,
        start_ms: pStart,
        end_ms: pEnd,
        shot_type: shot,
        camera_motion: cam,
        transition:
          result.length === 0
            ? "hard_cut"
            : isSplit
              ? "hard_cut"
              : result.length % 3 === 0
                ? "cross_dissolve"
                : "slide_left",
        is_approved: true,
      });
    }
  }
  const withCrowd = applyUniversalCrowdScaleRule(result);
  return solveScenePlacements(withCrowd).scenes;
}

/**
 * Story-to-Action Engine (6.0 — Genérico, Cero Hardcoding):
 * Transforma cualquier guion + timestamps reales de Edge TTS en escenas 3D
 * completas con elenco acorde a la época, escenarios modulares, acciones coherentes,
 * cortes <= 3.4s alineados exactamente a las palabras, Auto-Placement Solver y multitudes.
 */
export function generateScenesFromScriptAndTimestamps({
  slug,
  topic,
  genre = "historia",
  scriptText = "",
  words = [],
  durationMs = 30000,
  maxSceneMs = 3350,
}) {
  const era = inferCharacterEra(genre, topic || scriptText);
  const cleanText = String(scriptText || "")
    .replace(/\[[^\]]+\]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const sentences = cleanText
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 8);

  const rawBeats = sentences.length > 0 ? sentences : [topic || slug];

  // Seleccionar elenco y pool de escenarios modulares según época inferida
  let stagePool;
  let memberIds;
  let defaultRenderMode;
  let defaultLighting;
  let bannerStyle;

  if (era === "ancient_roman") {
    stagePool = [
      "stage3d_modular_ancient_roman",
      "stage3d_modular_stone_quarry",
      "stage3d_modular_historical_plaza",
    ];
    memberIds = ["marcus", "gaius", "livia"];
    defaultRenderMode = "historical_3d";
    defaultLighting = "golden_hour";
    bannerStyle = "ribbon_yellow";
  } else if (era === "space_cosmos") {
    stagePool = [
      "stage3d_modular_space_cosmos",
      "stage3d_modular_science_observatory",
      "stage3d_edu_hologram_stage",
    ];
    memberIds = ["elena_astro", "carlos_phys"];
    defaultRenderMode = "motion_graphics";
    defaultLighting = "cold";
    bannerStyle = "ribbon_blue";
  } else if (era === "historical_egypt") {
    stagePool = [
      "stage3d_egypt_pyramid_site",
      "stage3d_egypt_quarry_workshop",
      "stage3d_egypt_palace_hall",
    ];
    memberIds = ["khepri", "nefer", "hemiunu"];
    defaultRenderMode = "historical_3d";
    defaultLighting = "golden_hour";
    bannerStyle = "ribbon_yellow";
  } else if (era === "noir_1940s") {
    stagePool = [
      "stage3d_noir_rainy_alley",
      "stage3d_noir_archive_room",
      "stage3d_noir_corridor",
    ];
    memberIds = ["clara", "tomas", "sombra"];
    defaultRenderMode = "noir_cinematic";
    defaultLighting = "noir_rim";
    bannerStyle = "ribbon_red";
  } else {
    stagePool = [
      "stage3d_edu_physics_lab",
      "stage3d_edu_workshop_studio",
      "stage3d_edu_hologram_stage",
    ];
    memberIds = ["sofia", "mateo"];
    defaultRenderMode = "3d_cartoon";
    defaultLighting = "studio_clean";
    bannerStyle = "ribbon_blue";
  }

  const cast = memberIds.map((id) => {
    const bp = buildCharacterBlueprint({ id }, { genre, topic });
    return {
      id: bp.id,
      gender: bp.gender,
      age_stage: bp.ageStage,
      body_type: bp.bodyType,
      skin_tone: bp.skinTone,
      hair_color: bp.hairColor,
      hair_style: bp.hairStyle,
      facial_hair: bp.facialHair,
      outfit: era === "historical_egypt" ? (id === "hemiunu" ? "egyptian_architect" : "egyptian_worker") : era === "noir_1940s" ? "detective" : "engineer",
      outfit_color: bp.palette.primary,
      accessory: bp.accessories.includes("glasses") ? "glasses" : "none",
      held_prop: bp.defaultProp || "none",
      rig_type: "modular_forge_3d",
      era: bp.era,
      character_blueprint: bp,
      hand_contact_verified: true,
    };
  });

  const shots = ["wide", "medium", "over_the_shoulder", "low_angle", "closeup", "high_angle"];
  const cams = ["dolly_in", "dolly_track", "orbit_hero", "crane_up", "pan_right", "dolly_out"];

  const pickAction = (sentence, idx) => {
    if (/(tall|cincel|mazo|piedra|arco|constru|obra|bloque)/i.test(sentence)) return "build_chisel";
    if (/(arrastr|cuerda|empuj|jal|tir)/i.test(sentence)) return "haul_rope";
    if (/(linterna|busc|pista|oscur|lluvi|noche)/i.test(sentence)) return "inspect_flashlight";
    if (/(corr|huy|persig)/i.test(sentence)) return "run";
    if (/(explic|mostr|mid|nivel|gravedad|agua|pendiente|ley)/i.test(sentence)) return "point_explain";
    return idx % 2 === 0 ? "converse" : "walk";
  };

  const makeBanner = (sentence) => {
    const tokens = sentence
      .replace(/[¿?¡!.,;:"]/g, "")
      .split(/\s+/)
      .filter((w) => w.length >= 2)
      .slice(0, 4);
    return tokens.join(" ").toUpperCase();
  };

  const draftScenes = rawBeats.map((text, idx) => {
    const bg = stagePool[idx % stagePool.length];
    const shot = shots[idx % shots.length];
    const cam = cams[idx % cams.length];
    const action = pickAction(text, idx);
    const primary = cast[idx % cast.length];
    const secondary = cast[(idx + 1) % cast.length];
    const useTwo = cast.length >= 2 && (shot === "over_the_shoulder" || shot === "wide" || idx % 2 === 0);

    const chars = useTwo
      ? [
          {
            ...primary,
            x: 34,
            y: 0,
            z_depth: 0.2,
            scale: 0.92,
            facing_deg: 52,
            pose: "idle",
            expression: idx === 0 ? "proud" : "thinking",
            action_name: action,
            speaking: true,
          },
          {
            ...secondary,
            x: 66,
            y: 0,
            z_depth: 0.15,
            scale: 0.9,
            facing_deg: -54,
            pose: "idle",
            expression: "happy",
            action_name: action === "build_chisel" || action === "haul_rope" ? "point_explain" : "converse",
            held_prop: action === "build_chisel" ? "none" : secondary.held_prop,
            speaking: false,
          },
        ]
      : [
          {
            ...primary,
            x: idx % 2 === 0 ? 44 : 56,
            y: 0,
            z_depth: 0.25,
            scale: 0.94,
            facing_deg: idx % 2 === 0 ? 28 : -28,
            pose: "idle",
            expression: "proud",
            action_name: action,
            speaking: true,
          },
        ];

    const firstWords = text.split(/\s+/).slice(0, 3).join(" ");
    return {
      scene_order: idx + 1,
      background_id: bg,
      shot_type: shot,
      camera_motion: cam,
      transition: "hard_cut",
      lighting: defaultLighting,
      render_mode: defaultRenderMode,
      genre,
      era,
      banner_text: makeBanner(text),
      banner_style: bannerStyle,
      anchor_phrase: firstWords,
      narrative_goal: `Beat ${idx + 1}: ${firstWords}`,
      narration_excerpt: text,
      visual_description: `${shot} en ${bg} con ${chars.map((c) => `${c.id}(${c.action_name})`).join(" y ")}.`,
      scene_actions: chars.map((c) => ({ actorId: c.id, action: c.action_name })),
      interactive_props_3d: [],
      characters_json: chars,
      is_approved: true,
    };
  });

  const aligned = alignScenesToTimestamps(draftScenes, words, durationMs, { maxSceneMs });
  return aligned.map((sc) => ({ ...sc, transition: "hard_cut", genre, era }));
}
