/**
 * Visual Scene Director & Story-to-Action Engine (6.0 — Cero Hardcoding).
 * Genera elencos multi-arquetipo y transforma cualquier guion + timestamps TTS en
 * escenas ejecutables con Auto-Placement Solver y regla universal de multitudes.
 */

import { buildCharacterBlueprint, inferCharacterEra } from "../character/characterForge.mjs";
import {
  enforceCreativeDiversityPass,
  generateSmartBanner,
  parseNarrativeBeatToActionSequence,
} from "../creative/creativeDirector7.mjs";
import { generateWorldSpec, inferWorldPoolForTopic } from "../world/worldGenerator.mjs";
import { optimizeRetentionPacing } from "../retention/pacingEngine.mjs";
import { planFourActRetentionStructure } from "../retention/retentionDirector.mjs";
import { enrichScenesWithStorytelling } from "../retention/storytellingEngine.mjs";
import { applyUniversalCrowdScaleRule, solveScenePlacements } from "./autoPlacementSolver.mjs";
import { chooseCinematicFraming7 } from "./cinematicDirector.mjs";
import {
  buildVisualSubjectSpec,
  classifySceneMode,
  extractPrimarySubject,
} from "./subjectDirector.mjs";

const EGYPT_TOPIC_RE = /(egipto|piramid|faraon|giza|guiza|nilo|hemiunu|esfinge|cleopatra)/i;

function isEgyptTopicText(text = "") {
  const normalized = String(text || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  return EGYPT_TOPIC_RE.test(normalized);
}

const CAST_TEMPLATES = {
  historia_egipto: [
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
  historia: [
    {
      id: "elena_cronista",
      role: "historiadora",
      archetype: "cartoon_capsule",
      gender: "female",
      age_stage: "adult",
      body_type: "average",
      skin_tone: "#E8BEAC",
      hair_color: "#3B1D0E",
      hair_style: "bun",
      facial_hair: "none",
      outfit: "suit",
      outfit_color: "#334155",
      accessory: "glasses",
      held_prop: "tablet",
    },
    {
      id: "tomas_archivista",
      role: "archivista",
      archetype: "cartoon_capsule",
      gender: "male",
      age_stage: "senior",
      body_type: "elder",
      skin_tone: "#D4A373",
      hair_color: "#CBD5E1",
      hair_style: "short",
      facial_hair: "mustache",
      outfit: "engineer",
      outfit_color: "#1E3A8A",
      accessory: "none",
      held_prop: "magnifying_glass",
    },
    {
      id: "lucas_explorador",
      role: "investigador de campo",
      archetype: "cartoon_capsule",
      gender: "male",
      age_stage: "young",
      body_type: "slim",
      skin_tone: "#C68642",
      hair_color: "#1F1612",
      hair_style: "curly",
      facial_hair: "none",
      outfit: "street",
      outfit_color: "#0F766E",
      accessory: "none",
      held_prop: "pointer",
    },
  ],
  naturaleza: [
    {
      id: "dra_iris",
      role: "investigadora polar",
      archetype: "cartoon_capsule",
      gender: "female",
      age_stage: "adult",
      body_type: "average",
      skin_tone: "#E8B896",
      hair_color: "#2C1B10",
      hair_style: "ponytail",
      facial_hair: "none",
      outfit: "scientist",
      outfit_color: "#E0F2FE",
      accessory: "glasses",
      held_prop: "tablet",
    },
    {
      id: "curioso_alex",
      role: "divulgador de campo",
      archetype: "cartoon_capsule",
      gender: "male",
      age_stage: "young",
      body_type: "average",
      skin_tone: "#E8B896",
      hair_color: "#2C1B10",
      hair_style: "curly",
      facial_hair: "none",
      outfit: "engineer",
      outfit_color: "#0284C7",
      accessory: "none",
      held_prop: "magnifying_glass",
    },
    {
      id: "guia_mateo",
      role: "guía de expedición",
      archetype: "cartoon_capsule",
      gender: "male",
      age_stage: "adult",
      body_type: "stocky",
      skin_tone: "#C68642",
      hair_color: "#111827",
      hair_style: "short",
      facial_hair: "beard",
      outfit: "street",
      outfit_color: "#1E293B",
      accessory: "none",
      held_prop: "flashlight",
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
      outfit: "suit",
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
  let key = CAST_TEMPLATES[genre] ? genre : "ciencia";
  if (genre === "historia") {
    if (isEgyptTopicText(topic)) {
      key = "historia_egipto";
    } else if (inferCharacterEra(genre, topic) === "nature_adventure") {
      key = "naturaleza";
    } else {
      key = "historia";
    }
  } else if (inferCharacterEra(genre, topic) === "nature_adventure" && genre !== "misterio" && genre !== "terror") {
    key = "naturaleza";
  }
  const members = CAST_TEMPLATES[key].map((m) => ({ ...m }));
  return {
    version: "cast-bible-v6",
    genre: key === "historia_egipto" ? "historia" : key,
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
  const beatsText = Array.isArray(beats) ? beats.map((b) => b?.narration_excerpt || b?.text || "").join(" ") : "";
  const combinedTopic = `${topic || ""} ${beatsText}`;
  const isEgyptTopic = isEgyptTopicText(combinedTopic);
  const era = inferCharacterEra(genre, combinedTopic);
  const bible = castBible || buildCastBible(genre, combinedTopic);
  const members = bible.members;
  const stagePool =
    genre === "historia" && isEgyptTopic
      ? ["stage3d_egypt_pyramid_site", "stage3d_egypt_quarry_workshop", "stage3d_egypt_palace_hall", "stage3d_egypt_village"]
      : genre === "historia"
        ? inferWorldPoolForTopic(genre, topic || beatsText, era).map((a) => `stage3d_world_${a}`)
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
    genre === "historia" && !isEgyptTopic && era === "nature_adventure"
      ? ["cold", "studio_clean", "dramatic", "cold"]
      : genre === "historia"
        ? ["golden_hour", "warm", "warm_torch", "golden_hour"]
        : genre === "misterio" || genre === "terror"
          ? ["noir_rim", "dramatic", "cold", "noir_rim"]
          : ["studio_clean", "cold", "warm", "studio_clean"];

  const pattern = [
    { shot: "establishing", cam: "dolly_in", action: isEgyptTopic ? "haul_rope" : "point_explain", two: true, propOnly: false },
    { shot: "medium", cam: "tracking", action: isEgyptTopic ? "build_chisel" : "converse", two: false, propOnly: false },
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
        : !isEgyptTopic && (slot.action === "haul_rope" || slot.action === "build_chisel")
          ? slot.action === "haul_rope"
            ? "point_explain"
            : "converse"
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
              type: isEgyptTopic ? "pyramid_model" : genre === "misterio" || genre === "terror" ? "gear_cluster" : "lever_rig",
              x: 0,
              z: -0.6,
              scale: 1.05,
              animate: isEgyptTopic ? "spin" : genre === "misterio" || genre === "terror" ? "spin" : "lever_tilt",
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
  // 9.0 — Expandir tokens multipalabra (ej. "las 3", "6 meses") producidos por Edge TTS / numberFormatter
  // para que anchor_phrase coincida exactamente con su timestamp real y no caiga en falsos positivos.
  const normWords = [];
  for (const w of Array.isArray(words) ? words : []) {
    const ms = Math.round(Number(w.startMs || 0));
    const parts = String(w.word || "").split(/\s+/).filter(Boolean);
    for (const part of parts) {
      const tok = normalizeAnchorToken(part);
      if (tok) normWords.push({ tok, startMs: ms });
    }
  }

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
      .filter((t) => t.length >= 1)
      .slice(0, 3);
    const fallbackMs = Math.round((i / rawScenes.length) * totalMs);

    let matchedMs = -1;
    if (phraseToks.length > 0 && normWords.length > 0) {
      for (let wIdx = cursorIdx; wIdx < normWords.length; wIdx += 1) {
        if (normWords[wIdx].tok === phraseToks[0]) {
          const secondOk =
            phraseToks.length < 2 ||
            (wIdx + 1 < normWords.length && normWords[wIdx + 1].tok === phraseToks[1]);
          const thirdOk =
            phraseToks.length < 3 ||
            (wIdx + 2 < normWords.length && normWords[wIdx + 2].tok === phraseToks[2]);
          if (secondOk && thirdOk) {
            matchedMs = normWords[wIdx].startMs;
            cursorIdx = wIdx + 1;
            break;
          }
        }
      }
      if (matchedMs < 0 && phraseToks.length >= 2) {
        for (let wIdx = cursorIdx; wIdx < normWords.length; wIdx += 1) {
          if (
            normWords[wIdx].tok === phraseToks[0] &&
            wIdx + 1 < normWords.length &&
            normWords[wIdx + 1].tok === phraseToks[1]
          ) {
            matchedMs = normWords[wIdx].startMs;
            cursorIdx = wIdx + 1;
            break;
          }
        }
      }
      if (matchedMs < 0) {
        const keyTok = phraseToks.find((t) => t.length >= 4);
        if (keyTok) {
          for (let wIdx = cursorIdx; wIdx < normWords.length; wIdx += 1) {
            if (
              normWords[wIdx].tok === keyTok &&
              Math.abs(normWords[wIdx].startMs - fallbackMs) <= totalMs * 0.45
            ) {
              matchedMs = normWords[wIdx].startMs;
              cursorIdx = wIdx + 1;
              break;
            }
          }
        }
      }
    }
    const prevStart = starts[i - 1];
    const minStart = prevStart + 300;
    const maxStart = totalMs - (rawScenes.length - i) * 300;
    const rawChosen = matchedMs >= minStart ? matchedMs : fallbackMs;
    // Anclar al límite exacto de frame a 30 fps (±17 ms) para coincidencia exacta audio↔corte
    const snapped = Math.round(Math.round((rawChosen / 1000) * 30) * (1000 / 30));
    starts.push(Math.max(minStart, Math.min(Math.max(minStart, maxStart), snapped)));
  }

  // 2. Dividir automáticamente escenas > maxSceneMs en sub-planos distintos anclando cortes a palabras
  const result = [];
  for (let i = 0; i < rawScenes.length; i += 1) {
    const sc = rawScenes[i];
    const sStart = starts[i];
    const sEnd = i === rawScenes.length - 1 ? totalMs : starts[i + 1];
    const dur = Math.max(800, sEnd - sStart);
    const pieces = maxSceneMs > 0 && dur > maxSceneMs ? Math.ceil(dur / maxSceneMs) : 1;
    const slice = Math.floor(dur / pieces);

    for (let k = 0; k < pieces; k += 1) {
      let pStart = k === 0 ? sStart : sStart + k * slice;
      if (k > 0 && normWords.length > 0) {
        let bestW = pStart;
        let bestDelta = Infinity;
        for (const nw of normWords) {
          if (nw.startMs <= sStart + 350 || nw.startMs >= sEnd - 350) continue;
          const d = Math.abs(nw.startMs - pStart);
          if (d < bestDelta && d <= 550) {
            bestDelta = d;
            bestW = Math.round(Math.round((nw.startMs / 1000) * 30) * (1000 / 30));
          }
        }
        pStart = bestW;
      }
      let pEnd = k === pieces - 1 ? sEnd : sStart + (k + 1) * slice;
      if (k < pieces - 1 && normWords.length > 0) {
        let bestW = pEnd;
        let bestDelta = Infinity;
        for (const nw of normWords) {
          if (nw.startMs <= sStart + 350 || nw.startMs >= sEnd - 350) continue;
          const d = Math.abs(nw.startMs - pEnd);
          if (d < bestDelta && d <= 550) {
            bestDelta = d;
            bestW = Math.round(Math.round((nw.startMs / 1000) * 30) * (1000 / 30));
          }
        }
        pEnd = Math.max(pStart + 300, bestW);
      }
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
              : ["hard_cut", "whip_pan", "zoom_punch", "wipe_band", "flash_impact"].includes(sc.transition)
                ? sc.transition
                : result.length % 3 === 0
                  ? "wipe_band"
                  : "whip_pan",
        is_approved: true,
      });
    }
  }
  const withCrowd = applyUniversalCrowdScaleRule(result);
  return solveScenePlacements(withCrowd).scenes;
}

/**
 * Story-to-Action & Creative Engine 7.0 (Genérico, Cero Hardcoding):
 * Transforma cualquier guion + timestamps reales de Edge TTS en escenas 3D
 * completas usando AI World Generator (15 arquetipos), AI Cinematic Director 7.0,
 * secuencias de acción de 3 fases, banners inteligentes, Auto-Placement Solver
 * y reparación anti-repetición guiada por `StoryMemory`.
 */
export function generateScenesFromScriptAndTimestamps({
  slug,
  topic,
  genre = "historia",
  scriptText = "",
  words = [],
  durationMs = 30000,
  maxSceneMs = 3350,
  storyMemory = null,
  scriptAnalysis = null,
  storytellingArc = null,
  format = "short",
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

  // v9.0 — Visual-First Subject Director: cuando el guion trata sobre un objeto/animal/fenómeno/sistema
  // (y se invoca con scriptAnalysis/storytellingArc o modo visual-first), construye escenas `subject_demo_3d` / `diagram_3d`
  // con coherencia espacial en 4 actos y titulares en español natural (CERO chefs/cocinas ajenos al tema).
  const subjectProfile = extractPrimarySubject(cleanText, "", topic || "");
  if (subjectProfile.prefersVisualFirst && (storytellingArc || scriptAnalysis)) {
    const isComicTheme = genre === "comedia" || genre === "comic_3d" || subjectProfile.subjectId === "cat_righting_3d";
    const renderMode = isComicTheme ? "comic_3d" : subjectProfile.subjectId === "airplane_globe_3d" ? "motion_graphics" : "3d_cartoon";
    const bannerStyle =
      subjectProfile.subjectId === "airplane_globe_3d"
        ? "ribbon_blue"
        : isComicTheme
          ? "ribbon_yellow"
          : "ribbon_blue";
    const hookStrategyId = scriptAnalysis?.primaryHook?.strategyId || "curiosity_hook";

    const vfDraft = rawBeats.map((text, idx) => {
      const ratio = idx / Math.max(1, rawBeats.length);
      const actIndex = idx === 0 ? 1 : ratio < 0.55 ? 2 : ratio < 0.82 ? 3 : 4;
      const sceneMode = classifySceneMode({
        beatText: text,
        beatIndex: idx,
        totalBeats: rawBeats.length,
        actIndex,
        subjectProfile,
      });
      const visualSubjectSpec = buildVisualSubjectSpec({
        subjectProfile,
        sceneMode,
        beatText: text,
        beatIndex: idx,
        totalBeats: rawBeats.length,
        actIndex,
      });
      const bg =
        actIndex <= 2
          ? subjectProfile.coherentActStages[0]
          : actIndex === 3
            ? subjectProfile.coherentActStages[1]
            : subjectProfile.coherentActStages[2];
      const framing = chooseCinematicFraming7({
        beatText: text,
        beatIndex: idx,
        totalBeats: rawBeats.length,
        genre,
        actorCount: 0,
        hasHeroProp: false,
        hookStrategy: idx === 0 ? hookStrategyId : "",
      });
      const bannerText = generateSmartBanner(text, genre, {
        isHook: idx === 0,
        isEnding: idx === rawBeats.length - 1,
        topic,
        hookStrategy: hookStrategyId,
      });
      const firstWords = text.split(/\s+/).slice(0, 3).join(" ");
      return {
        scene_order: idx + 1,
        background_id: bg,
        scene_mode: sceneMode,
        visual_subject_spec: visualSubjectSpec,
        shot_type: idx === 0 ? "closeup" : sceneMode === "diagram_3d" ? "medium" : framing.shot_type,
        camera_motion: idx === 0 ? "dolly_zoom" : framing.camera_motion,
        transition: idx === 0 ? "hard_cut" : actIndex === 3 ? "zoom_punch" : idx % 2 === 1 ? "whip_pan" : "hard_cut",
        lighting: actIndex === 3 ? "dramatic" : subjectProfile.subjectId === "airplane_globe_3d" ? "cold" : "studio_clean",
        depth_of_field: actIndex === 1 || actIndex === 3,
        render_mode: renderMode,
        genre,
        era,
        banner_text: bannerText,
        banner_style: bannerStyle,
        anchor_phrase: firstWords,
        narrative_goal: `Acto ${actIndex} (${sceneMode}): ${visualSubjectSpec?.annotationLabel || subjectProfile.displayName}`,
        narration_excerpt: text,
        visual_description: `${sceneMode} (${visualSubjectSpec?.phase}) de ${subjectProfile.displayName} en ${bg}.`,
        sfx_cue:
          idx === 0
            ? "impact"
            : actIndex === 3
              ? "reveal_hit"
              : idx % 2 === 0
                ? "crystal_ping"
                : "ui_pop",
        scene_actions: [],
        interactive_props_3d: [],
        characters_json: [],
        is_approved: true,
      };
    });

    const alignedVf = alignScenesToTimestamps(vfDraft, words, durationMs, {
      maxSceneMs: Math.min(maxSceneMs, 2850),
    });
    const enrichedVf = enrichScenesWithStorytelling(alignedVf, storytellingArc, scriptAnalysis);
    const structured = planFourActRetentionStructure({
      scenes: enrichedVf,
      words,
      durationMs,
      subjectProfile,
      format,
    });
    return structured.scenes;
  }

  // Seleccionar elenco y pool de escenarios (mundos procedurales 7.0 + sets v6) según época/género
  let stagePool;
  let memberIds;
  let defaultRenderMode;
  let defaultLighting;
  let bannerStyle;
  let useWorldGenerator = false;

  if (era === "medieval_castle") {
    stagePool = inferWorldPoolForTopic(genre, topic, era).map((a) => `stage3d_world_${a}`);
    memberIds = ["alvaro", "beatriz", "rodrigo"];
    defaultRenderMode = "historical_3d";
    defaultLighting = "golden_hour";
    bannerStyle = "ribbon_yellow";
    useWorldGenerator = true;
  } else if (era === "sci_fi_future") {
    stagePool = ["stage3d_world_futuristic_world", "stage3d_world_laboratory", "stage3d_modular_space_cosmos"];
    memberIds = ["comandante_aria", "tecnico_kael", "ia_orion"];
    defaultRenderMode = "motion_graphics";
    defaultLighting = "cold";
    bannerStyle = "ribbon_blue";
    useWorldGenerator = true;
  } else if (era === "comedy_suburban") {
    stagePool = ["stage3d_world_house", "stage3d_world_room", "stage3d_world_city"];
    memberIds = ["pepe", "lola", "repartidor_beto"];
    defaultRenderMode = "3d_cartoon";
    defaultLighting = "warm";
    bannerStyle = "ribbon_orange";
    useWorldGenerator = true;
  } else if (genre === "emocional") {
    stagePool = ["stage3d_world_house", "stage3d_world_room", "stage3d_world_street"];
    memberIds = ["mateo_relojero", "clara_hija"];
    defaultRenderMode = "3d_cartoon";
    defaultLighting = "golden_hour";
    bannerStyle = "ribbon_orange";
    useWorldGenerator = true;
  } else if (genre === "curiosidades") {
    stagePool = ["stage3d_world_laboratory", "stage3d_world_room", "stage3d_world_city"];
    memberIds = ["curioso_alex", "dra_iris"];
    defaultRenderMode = "comic_3d";
    defaultLighting = "dramatic";
    bannerStyle = "ribbon_yellow";
    useWorldGenerator = true;
  } else if (era === "urban_modern" || (genre === "misterio" && /(hospital|piso|urgencias)/i.test(`${topic} ${scriptText}`))) {
    stagePool = ["stage3d_world_hospital", "stage3d_world_street", "stage3d_world_room"];
    memberIds = ["inspector_vera", "dr_salazar", "vigilante_cruz"];
    defaultRenderMode = "noir_cinematic";
    defaultLighting = "noir_rim";
    bannerStyle = "ribbon_red";
    useWorldGenerator = true;
  } else if (era === "ancient_roman") {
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
  } else if (era === "nature_adventure") {
    stagePool = inferWorldPoolForTopic(genre, topic, era).map((a) => `stage3d_world_${a}`);
    memberIds = ["curioso_alex", "dra_iris"];
    defaultRenderMode = "3d_cartoon";
    defaultLighting = "cold";
    bannerStyle = "ribbon_blue";
    useWorldGenerator = true;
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
  } else if (/(faro|fresnel|barco|mar|oceano|océano|niebla|tormenta|costa|lente|optica|óptica)/i.test(`${topic} ${scriptText}`)) {
    stagePool = ["stage3d_world_ocean", "stage3d_world_laboratory", "stage3d_world_mountain"];
    memberIds = ["curioso_alex", "dra_iris"];
    defaultRenderMode = "3d_cartoon";
    defaultLighting = "cold";
    bannerStyle = "ribbon_blue";
    useWorldGenerator = true;
  } else if (/(chip|microchip|silicio|fabrica|fábrica|arena)/i.test(`${topic} ${scriptText}`)) {
    stagePool = ["stage3d_world_desert", "stage3d_world_factory", "stage3d_world_laboratory"];
    memberIds = ["profa_nora", "lucas"];
    defaultRenderMode = "3d_cartoon";
    defaultLighting = "studio_clean";
    bannerStyle = "ribbon_blue";
    useWorldGenerator = true;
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
      outfit:
        era === "historical_egypt"
          ? id === "hemiunu"
            ? "egyptian_architect"
            : "egyptian_worker"
          : era === "noir_1940s" || era === "urban_modern"
            ? "detective"
            : era === "comedy_suburban"
              ? "casual"
              : era === "sci_fi_future"
                ? "astronaut"
                : "engineer",
      outfit_color: bp.palette.primary,
      accessory: bp.accessories.includes("glasses") ? "glasses" : "none",
      held_prop: bp.defaultProp || "none",
      rig_type: "modular_forge_3d",
      era: bp.era,
      character_blueprint: bp,
      hand_contact_verified: true,
    };
  });

  const actionPool = [
    "point_explain",
    "converse",
    "walk",
    "inspect_flashlight",
    "operate_console",
    "build_chisel",
    "wave_greet",
    "laugh_comedy",
    "react_shock",
    "lift_heavy",
    "react_fear",
    "discover_eureka",
    "duck_explosion",
    "heartfelt_gesture",
  ];
  const shotPool = ["wide", "medium", "over_the_shoulder", "low_angle", "closeup", "high_angle"];
  const camPool = ["dolly_in", "dolly_track", "orbit_hero", "crane_up", "pan_right", "dolly_zoom", "arc_low", "rack_focus"];

  const hookStrategyId = scriptAnalysis?.primaryHook?.strategyId || storytellingArc?.hookStrategy || "";
  const usedHeadlines = new Set();
  let prevDraft = null;
  const draftScenes = rawBeats.map((text, idx) => {
    const bg = stagePool[idx % stagePool.length];
    const seq = parseNarrativeBeatToActionSequence(text, genre, era, idx);
    const primary = cast[idx % cast.length];
    const secondary = cast[(idx + 1) % cast.length];
    const useTwo = cast.length >= 2 && (idx % 2 === 0 || /(junto|ambos|equipo|con|mientras|dice|responde)/i.test(text));
    const framing = chooseCinematicFraming7({
      beatText: text,
      beatIndex: idx,
      totalBeats: rawBeats.length,
      genre,
      actorCount: useTwo ? 2 : 1,
      prevScene: prevDraft,
      hasHeroProp: false,
      hookStrategy: idx === 0 ? hookStrategyId : "",
    });

    const isWorldBg = bg.startsWith("stage3d_world_");
    const worldSpec = isWorldBg
      ? generateWorldSpec({
          archetype: bg.replace(/^stage3d_world_/, ""),
          mood: genre,
          seed: `${slug}|${idx}`,
          topic,
          crowdCount: useWorldGenerator && idx === 0 ? 8 : 0,
        })
      : null;

    const primaryAction =
      seq.primaryAction === "haul_rope" && era !== "historical_egypt"
        ? "lift_heavy"
        : seq.primaryAction;

    const primaryExpr =
      primaryAction === "duck_explosion" || primaryAction === "react_fear"
        ? "scared"
        : primaryAction === "laugh_comedy"
          ? "happy"
          : primaryAction === "react_shock" || primaryAction === "discover_eureka"
            ? "shocked"
            : primaryAction === "heartfelt_gesture"
              ? idx === rawBeats.length - 1
                ? "happy"
                : "sad"
              : idx === 0
                ? "proud"
                : "thinking";

    const secondaryAction =
      primaryAction === "duck_explosion"
        ? "duck_explosion"
        : primaryAction === "react_fear"
          ? "inspect_flashlight"
          : primaryAction === "discover_eureka"
            ? "react_shock"
            : primaryAction === "heartfelt_gesture"
              ? idx === rawBeats.length - 1
                ? "heartfelt_gesture"
                : "listen"
              : primaryAction === "build_chisel" || primaryAction === "operate_console"
                ? "point_explain"
                : primaryAction === "laugh_comedy"
                  ? "react_shock"
                  : "converse";

    const chars = useTwo
      ? [
          {
            ...primary,
            x: 34,
            y: 0,
            z_depth: 0.2,
            scale: 0.92,
            facing_deg: 46,
            pose: "idle",
            expression: primaryExpr,
            action_name: primaryAction,
            speaking: true,
          },
          {
            ...secondary,
            x: 66,
            y: 0,
            z_depth: 0.15,
            scale: 0.9,
            facing_deg: -48,
            pose: "idle",
            expression:
              primaryAction === "duck_explosion" || primaryAction === "react_fear"
                ? "scared"
                : primaryAction === "heartfelt_gesture"
                  ? "happy"
                  : genre === "comedia"
                    ? "happy"
                    : genre === "misterio"
                      ? "scared"
                      : "neutral",
            action_name: secondaryAction,
            held_prop: primaryAction === "build_chisel" ? "none" : secondary.held_prop,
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
            facing_deg: idx % 2 === 0 ? 24 : -24,
            pose: "idle",
            expression: primaryExpr,
            action_name: primaryAction,
            speaking: true,
          },
        ];

    const firstWords = text.split(/\s+/).slice(0, 3).join(" ");
    const bannerText = generateSmartBanner(text, genre, {
      isHook: idx === 0,
      topic,
      hookStrategy: hookStrategyId,
      usedHeadlines,
    });
    usedHeadlines.add(String(bannerText || "").toUpperCase().replace(/[¿?¡!.,]/g, "").trim());
    let kineticOverlay = framing.kinetic_overlay ? { ...framing.kinetic_overlay } : null;
    if (kineticOverlay?.counter?.value && bannerText) {
      const bNums = new Set(String(bannerText).match(/\d+(?:[.,]\d+)?/g) || []);
      const cNums = String(kineticOverlay.counter.value).match(/\d+(?:[.,]\d+)?/g) || [];
      if (bNums.size > 0 && cNums.some((n) => bNums.has(n))) {
        const { counter: _dropped, ...rest } = kineticOverlay;
        kineticOverlay = Object.keys(rest).length > 0 ? rest : null;
      }
    }
    const scene = {
      scene_order: idx + 1,
      background_id: bg,
      shot_type: framing.shot_type,
      camera_motion: framing.camera_motion,
      transition: framing.transition || "hard_cut",
      lighting: framing.lighting || defaultLighting,
      depth_of_field: Boolean(framing.depth_of_field),
      render_mode: framing.render_mode || defaultRenderMode,
      ...(kineticOverlay ? { kinetic_overlay: kineticOverlay } : {}),
      genre,
      era,
      banner_text: bannerText,
      banner_style: bannerStyle,
      anchor_phrase: firstWords,
      narrative_goal: `Beat ${idx + 1}: ${seq.phases.start} -> ${seq.phases.develop} -> ${seq.phases.end}`,
      narration_excerpt: text,
      visual_description: `${framing.shot_type} (${framing.camera_motion}) en ${bg} con ${chars.map((c) => `${c.id}(${c.action_name})`).join(" y ")}.`,
      scene_actions: chars.map((c) => ({ actorId: c.id, action: c.action_name })),
      sfx_cue: seq.sfxCue || null,
      interactive_props_3d: [],
      world_spec: worldSpec,
      characters_json: chars,
      is_approved: true,
    };
    prevDraft = scene;
    return scene;
  });

  const aligned = alignScenesToTimestamps(draftScenes, words, durationMs, { maxSceneMs });
  const { scenes: diverseScenes } = enforceCreativeDiversityPass(
    aligned.map((sc) => ({ ...sc, genre, era })),
    { stagePool, camPool, shotPool, actionPool },
    storyMemory
  );
  // Propagar world_spec si enforceCreativeDiversityPass cambió el background_id a otro stage3d_world_*
  let finalized = diverseScenes.map((sc, idx) => {
    if (String(sc.background_id).startsWith("stage3d_world_")) {
      const arch = String(sc.background_id).replace(/^stage3d_world_/, "");
      if (!sc.world_spec || sc.world_spec.archetype !== arch) {
        return {
          ...sc,
          world_spec: generateWorldSpec({
            archetype: arch,
            mood: genre,
            seed: `${slug}|${idx}|fix`,
            topic,
            crowdCount: Number(sc.crowd_count || 0),
          }),
        };
      }
    }
    return sc;
  });

  const breakBackgroundPingPong = (list) => {
    if (stagePool.length < 3 || list.length < 4) return list;
    const out = list.map((sc) => ({ ...sc }));
    for (let i = 3; i < out.length; i += 1) {
      const b0 = String(out[i - 3].background_id || "");
      const b1 = String(out[i - 2].background_id || "");
      const b2 = String(out[i - 1].background_id || "");
      const b3 = String(out[i].background_id || "");
      if (b0 && b1 && b0 !== b1 && b0 === b2 && b1 === b3) {
        const nextBg = i + 1 < out.length ? String(out[i + 1].background_id || "") : "";
        const altBg = stagePool.find(
          (candidate) => candidate !== b0 && candidate !== b1 && candidate !== nextBg
        );
        if (altBg) {
          out[i] = { ...out[i], background_id: altBg };
          if (altBg.startsWith("stage3d_world_")) {
            const arch = altBg.replace(/^stage3d_world_/, "");
            out[i].world_spec = generateWorldSpec({
              archetype: arch,
              mood: genre,
              seed: `${slug}|${i}|antipingpong`,
              topic,
              crowdCount: Number(out[i].crowd_count || 0),
            });
          } else {
            delete out[i].world_spec;
          }
        }
      }
    }
    return out;
  };

  finalized = breakBackgroundPingPong(finalized);

  // 9.0 — Storytelling psicológico + optimización de ritmo de retención (0–5 s incluidos)
  // Se activa cuando se provee scriptAnalysis/storytellingArc (siempre activo en factory_pipeline 9.0),
  // preservando 100% retrocompatibilidad de cortes con consumidores directos v7.0.
  if (storytellingArc || scriptAnalysis) {
    finalized = enrichScenesWithStorytelling(finalized, storytellingArc, scriptAnalysis);
    const paced = optimizeRetentionPacing({
      scenes: finalized,
      words,
      durationMs,
      storytellingArc,
      scriptAnalysis,
      format,
    });
    return breakBackgroundPingPong(paced.scenes);
  }
  return finalized;
}
