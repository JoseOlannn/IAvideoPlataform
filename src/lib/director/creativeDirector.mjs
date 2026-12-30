/**
 * P2 — AI Creative Director v6 (10 ejes + Character Bible persistente + anti solo-zoom).
 * Decide género, audiencia, dirección artística, número de escenas, cast de personajes,
 * estrategia de animación (`animationTier >= 1`), cámaras, voz, sonido, ritmo y presupuesto.
 */

import { planEnding } from "../audiovisual/endingDirector.mjs";
import { planOpening } from "../audiovisual/openingDirector.mjs";
import { planVoicePerformance } from "../audiovisual/voiceDirector.mjs";
import { estimateVideoCost, resolveProvider } from "../providers/registry.mjs";
import { buildCastBible } from "./visualSceneDirector.mjs";

const GENRE_PROFILES = {
  terror: {
    audience: "fans-misterio-suspenso-18-35",
    artDirection: "noir_horror",
    visualStyle: "ink-silhouette",
    subtitleStyle: "clean_storytelling",
    ambientBed: "estacion_abandonada",
    avgSceneSec: 3.4,
    stages3d: ["stage3d_dark_street", "stage3d_rural_clinic", "stage3d_hospital_night"],
    outfit: "street",
    outfitColor: "#334155",
  },
  misterio: {
    audience: "curiosos-enigmas-16-40",
    artDirection: "comic_illustrated",
    visualStyle: "2.5d-animation",
    subtitleStyle: "clean_storytelling",
    ambientBed: "hospital",
    avgSceneSec: 3.3,
    stages3d: ["stage3d_rural_clinic", "stage3d_boardroom", "stage3d_dark_street", "stage3d_office_desk"],
    outfit: "doctor",
    outfitColor: "#F8FAFC",
  },
  historia: {
    audience: "amantes-historia-18-45",
    artDirection: "historical_recreation",
    visualStyle: "storytime-cartoon",
    subtitleStyle: "clean_storytelling",
    ambientBed: "ciudad",
    avgSceneSec: 3.6,
    stages3d: ["stage3d_egypt_village", "stage3d_boardroom", "stage3d_office_desk"],
    outfit: "doctor",
    outfitColor: "#FEF3C7",
  },
  ciencia: {
    audience: "divulgacion-ciencia-tech-16-40",
    artDirection: "science_explainer",
    visualStyle: "3d-animation",
    subtitleStyle: "clean_storytelling",
    ambientBed: "laboratorio",
    avgSceneSec: 3.2,
    stages3d: ["stage3d_lab_tech", "stage3d_studio"],
    outfit: "casual",
    outfitColor: "#1D4ED8",
  },
  aventura: {
    audience: "entretenimiento-joven-14-32",
    artDirection: "diorama_3d_cartoon",
    visualStyle: "low-poly-90s",
    subtitleStyle: "kinetic",
    ambientBed: "cueva_cristal",
    avgSceneSec: 2.9,
    stages3d: ["stage3d_egypt_village", "stage3d_studio", "stage3d_lab_tech"],
    outfit: "casual",
    outfitColor: "#0EA5E9",
  },
  educacion: {
    audience: "estudiantes-autodidactas-15-40",
    artDirection: "diorama_3d_cartoon",
    visualStyle: "motion-graphics",
    subtitleStyle: "clean_storytelling",
    ambientBed: "none",
    avgSceneSec: 3.5,
    stages3d: ["stage3d_studio", "stage3d_boardroom", "stage3d_lab_tech"],
    outfit: "casual",
    outfitColor: "#1D4ED8",
  },
  curiosidades: {
    audience: "curiosos-viral-14-38",
    artDirection: "diorama_3d_cartoon",
    visualStyle: "3d-animation",
    subtitleStyle: "viral_yellow",
    ambientBed: "laboratorio",
    avgSceneSec: 2.8,
    stages3d: ["stage3d_lab_tech", "stage3d_studio", "stage3d_world_room"],
    outfit: "casual",
    outfitColor: "#F59E0B",
  },
  emocional: {
    audience: "storytelling-emocional-18-50",
    artDirection: "diorama_3d_cartoon",
    visualStyle: "storytime-cartoon",
    subtitleStyle: "clean_storytelling",
    ambientBed: "ciudad",
    avgSceneSec: 3.1,
    stages3d: ["stage3d_world_house", "stage3d_world_room", "stage3d_world_street"],
    outfit: "casual",
    outfitColor: "#78350F",
  },
};

/**
 * Infiere género a partir del tema si no se especificó explícitamente.
 * @param {string} topic
 * @param {string} [hint]
 */
function detectGenre(topic, hint = "") {
  const txt = `${hint} ${topic}`.toLowerCase();
  if (/terror|miedo|fantasm|maldit|oscur|pesadilla/.test(txt)) return "terror";
  if (/histori|egipt|imperio|antigu|piramid|siglo|guerra|cleopatra/.test(txt)) return "historia";
  if (/mister|enigm|desapar|reloj|secret|extrañ|hospital|clinica|clínica/.test(txt)) return "misterio";
  if (/aventur|expedic|tesoro|isla|ciudad|cristal|viaj/.test(txt)) return "aventura";
  if (/cuántic|cuantic|gravedad|física|fisica|átom|atom|universo|planeta|agujero negro|ciencia/.test(txt)) return "ciencia";
  if (/aprende|educa|cómo funciona|como funciona|tutorial|paso a paso/.test(txt)) return "educacion";
  return "ciencia";
}

/**
 * Construye el plan maestro de 10 ejes + Character Bible persistente + plan de presupuesto.
 * @param {{
 *   slug: string,
 *   topic: string,
 *   genre?: string,
 *   durationSec?: number,
 *   targetPlatforms?: string[],
 *   maxBudgetUsd?: number,
 *   preferredStyle?: string,
 *   preferredVoice?: string,
 *   genderPreference?: "male" | "female" | "any",
 *   emotionArc?: string[],
 *   preferredOpening?: string,
 *   preferredEnding?: string,
 *   hookStrategy?: string,
 *   ambientBed?: string,
 *   audioMemory?: import("../audiovisual/audioMemory.mjs").AudioMemory | null,
 *   env?: Record<string, string | undefined>,
 * }} params
 */
export function directVideoProduction(params) {
  const topic = String(params.topic || params.slug || "Historia original");
  const genre = /** @type {keyof typeof GENRE_PROFILES} */ (
    GENRE_PROFILES[/** @type {keyof typeof GENRE_PROFILES} */ (params.genre)]
      ? params.genre
      : detectGenre(topic, params.genre || "")
  );
  const profile = GENRE_PROFILES[genre] || GENRE_PROFILES.ciencia;
  const durationSec = Math.max(15, Number(params.durationSec || 45));
  const sceneCount = Math.max(4, Math.round(durationSec / profile.avgSceneSec));
  const maxBudgetUsd = Math.max(0, Number(params.maxBudgetUsd ?? 0));

  const openingPlan = planOpening({
    genre,
    topic,
    preferredOpening: params.preferredOpening,
    hookStrategy: params.hookStrategy,
    memory: params.audioMemory || null,
  });
  const voicePlan = planVoicePerformance({
    genre,
    genderPreference: params.genderPreference || "any",
    preferredVoice: params.preferredVoice,
    emotionArc: params.emotionArc,
    memory: params.audioMemory || null,
  });
  const endingPlan = planEnding({
    genre,
    topic,
    openingType: openingPlan.type,
    preferredEnding: params.preferredEnding,
    memory: params.audioMemory || null,
  });

  // Biblia persistente de personajes (protagonist retrocompatible + elenco multi-arquetipo cast)
  const castBible = buildCastBible(genre, topic);
  const renderMode =
    genre === "historia"
      ? "historical_3d"
      : genre === "terror" || genre === "misterio"
        ? "noir_cinematic"
        : genre === "educacion"
          ? "motion_graphics"
          : "3d_cartoon";
  const characterBible = {
    version: "character-bible-v6",
    slug: params.slug,
    renderMode,
    protagonist: {
      id: "protagonista",
      archetype: "cartoon_capsule",
      skin_tone: "#F2C6A0",
      hair_color: genre === "terror" ? "#111827" : "#271F1B",
      outfit: profile.outfit,
      outfit_color: profile.outfitColor,
      accessory: genre === "misterio" || genre === "ciencia" ? "glasses" : "none",
      age_stage: genre === "historia" ? "senior" : "adult",
      voiceId: voicePlan.voiceId,
    },
    cast: castBible.members,
    allowCostumeMutation: false,
  };

  // Resolución de proveedores respetando BudgetGuard (sin llamadas falsas a APIs pagas)
  const imgRes = resolveProvider("image", maxBudgetUsd > 0 ? "flux-schnell" : "procedural-local", {
    maxBudgetUsd,
    estimatedUnits: Math.min(8, sceneCount),
    env: params.env,
  });
  const vidRes = resolveProvider("video", maxBudgetUsd >= 0.4 ? "wan-2.1" : "remotion-3d-local", {
    maxBudgetUsd,
    estimatedUnits: 5,
    env: params.env,
  });
  const voiceRes = resolveProvider("voice", maxBudgetUsd >= 0.06 ? "elevenlabs" : "edge-tts-local", {
    maxBudgetUsd,
    estimatedUnits: Math.max(1, Math.round(durationSec / 25)),
    env: params.env,
  });
  const soundRes = resolveProvider("sound", maxBudgetUsd >= 0.04 ? "ace-step" : "audio-engine-cc0", {
    maxBudgetUsd,
    estimatedUnits: 1,
    env: params.env,
  });

  const budgetEstimate = estimateVideoCost({
    image: { provider: imgRes.provider, units: Math.min(8, sceneCount) },
    video: { provider: vidRes.provider, units: 5 },
    voice: { provider: voiceRes.provider, units: Math.max(1, Math.round(durationSec / 25)) },
    sound: { provider: soundRes.provider, units: 1 },
  });

  const cameraCycle = ["dolly_in", "pan_right", "orbit_drift", "dolly_out", "tracking", "shake_suave"];
  const shotCycle = ["wide", "medium", "closeup", "medium", "detail"];
  const animationPlan = Array.from({ length: sceneCount }, (_, i) => ({
    sceneOrder: i + 1,
    stage3d: profile.stages3d[i % profile.stages3d.length],
    shotType: shotCycle[i % shotCycle.length],
    cameraMotion: cameraCycle[i % cameraCycle.length],
    animationTier: vidRes.provider.isLocalFree ? (i % 2 === 0 ? 1 : 2) : (i === 0 || i === sceneCount - 2 ? 3 : 1),
    forbidsZoomOnly: true,
  }));

  return {
    version: "director-v6",
    slug: params.slug,
    topic,
    targetPlatforms: params.targetPlatforms || ["tiktok", "youtube-shorts", "facebook-reels"],
    axes: {
      genre,
      audience: profile.audience,
      artDirection: profile.artDirection,
      sceneCount,
      characterBible,
      animationStrategy: {
        mode: vidRes.provider.isLocalFree ? "3d_diorama_plus_2.5d_rig" : "hybrid_3d_and_i2v_hero",
        zoomOnlyAllowed: false,
        perScene: animationPlan,
      },
      cameraPlan: animationPlan.map((a) => ({ scene: a.sceneOrder, shot: a.shotType, camera: a.cameraMotion })),
      voicePlan,
      soundPlan: {
        opening: openingPlan,
        ending: endingPlan,
        musicGenre: genre,
        ambientBed: params.ambientBed || profile.ambientBed,
      },
      editingRhythm: {
        durationSec,
        avgSceneSec: Number((durationSec / sceneCount).toFixed(2)),
        visualStyle: params.preferredStyle || profile.visualStyle,
        subtitleStyle: profile.subtitleStyle,
      },
    },
    providers: {
      image: imgRes,
      video: vidRes,
      voice: voiceRes,
      sound: soundRes,
    },
    budget: {
      maxBudgetUsd,
      ...budgetEstimate,
    },
  };
}
