/**
 * Cinematic Director 5.0 — Envuelve `creativeDirector`, `visualSceneDirector` y
 * `characterForge` añadiendo `ContinuityMemory` persistente y guardia anti-repetición.
 */

import {
  assertNoRpgModelsInNonFantasy,
  forgeCharacterBlueprints,
  inferCharacterEra,
} from "../character/characterForge.mjs";
import { directVideoProduction } from "./creativeDirector.mjs";
import { buildCastBible } from "./visualSceneDirector.mjs";

export class ContinuityMemory {
  constructor() {
    /** @type {Map<string, { x: number, y: number, z: number, facingDeg: number, outfit: string, heldProp: string, lastAction: string }>} */
    this.actors = new Map();
    /** @type {Array<{ background: string, shot: string, camera: string, action: string }>} */
    this.sceneHistory = [];
    this.sledAdvance = 0;
    this.doorOpenAngle = 0;
    this.lastLighting = "neutral";
  }

  /**
   * Registra el estado final de una escena para que la siguiente herede continuidad real.
   * @param {Record<string, any>} scene
   */
  recordScene(scene) {
    const chars = Array.isArray(scene?.characters_json) ? scene.characters_json : [];
    for (const c of chars) {
      if (!c?.id) continue;
      this.actors.set(c.id, {
        x: Number(c.move_to_x ?? c.x ?? 50),
        y: Number(c.move_to_y ?? c.y ?? 0),
        z: Number(c.move_to_z ?? c.z_depth ?? 0),
        facingDeg: Number(c.facing_deg ?? 0),
        outfit: String(c.outfit || "casual"),
        heldProp: String(c.held_prop || "none"),
        lastAction: String(c.action_name || "idle"),
      });
      if (c.action_name === "haul_rope") {
        this.sledAdvance = Number((this.sledAdvance + 0.18).toFixed(2));
      }
      if (c.action_name === "open_door") {
        this.doorOpenAngle = Math.min(82, this.doorOpenAngle + 35);
      }
    }
    this.lastLighting = String(scene?.lighting || this.lastLighting);
    this.sceneHistory.push({
      background: String(scene?.background_id || ""),
      shot: String(scene?.shot_type || ""),
      camera: String(scene?.camera_motion || ""),
      action: String(chars[0]?.action_name || "idle"),
    });
  }

  /**
   * Detecta si la escena propuesta repite composición o cámara consecutiva.
   * @param {Record<string, any>} scene
   */
  checkAntiRepetition(scene) {
    const prev = this.sceneHistory[this.sceneHistory.length - 1];
    if (!prev) return { repeated: false, reason: null };
    const sameShot = prev.shot === String(scene?.shot_type || "");
    const sameBg = prev.background === String(scene?.background_id || "");
    const sameCam = prev.camera === String(scene?.camera_motion || "");
    if (sameShot && sameBg && sameCam) {
      return { repeated: true, reason: `Repetición consecutiva: ${sameBg}|${sameShot}|${sameCam}` };
    }
    return { repeated: false, reason: null };
  }

  snapshot() {
    return {
      actors: Object.fromEntries(this.actors.entries()),
      sledAdvance: this.sledAdvance,
      doorOpenAngle: this.doorOpenAngle,
      lastLighting: this.lastLighting,
      scenesTracked: this.sceneHistory.length,
    };
  }
}

/**
 * Orquesta dirección creativa + blueprints de personajes + memoria de continuidad.
 * @param {{ slug: string, topic: string, genre?: string, durationSec?: number, scenes?: Array<Record<string, any>>, env?: Record<string, string | undefined> }} params
 */
export function buildCinematicPackage5(params) {
  const genre = String(params.genre || "ciencia").toLowerCase();
  const topic = String(params.topic || params.slug);
  const era = inferCharacterEra(genre, topic);
  const castBible = buildCastBible(genre, topic);
  const directorPlan = directVideoProduction({
    slug: params.slug,
    topic,
    genre,
    durationSec: params.durationSec || 35,
    maxBudgetUsd: 0,
    env: params.env,
  });

  const blueprints = forgeCharacterBlueprints({
    slug: params.slug,
    genre,
    topic,
    cast: castBible.members,
    scenes: params.scenes || [],
  });

  const memory = new ContinuityMemory();
  const repetitionWarnings = [];
  for (const sc of params.scenes || []) {
    const rep = memory.checkAntiRepetition(sc);
    if (rep.repeated) repetitionWarnings.push(`Escena ${sc.scene_order}: ${rep.reason}`);
    memory.recordScene(sc);
  }

  const rpgGuard = assertNoRpgModelsInNonFantasy(genre, params.scenes || []);

  return {
    version: "cinematic-director-7.0",
    slug: params.slug,
    genre,
    era,
    directorPlan,
    characterBlueprints: blueprints,
    continuity: memory.snapshot(),
    repetitionWarnings,
    rpgGuard,
  };
}

/**
 * AI Cinematic Director 7.0 — Selecciona encuadre, movimiento de cámara, iluminación,
 * transición y profundidad de campo con intención dramática según la función del beat.
 * @param {{
 *   beatText: string,
 *   beatIndex: number,
 *   totalBeats: number,
 *   genre?: string,
 *   actorCount?: number,
 *   prevScene?: Record<string, any> | null,
 *   hasHeroProp?: boolean,
 *   narrativeRole?: string,
 *   hookStrategy?: string,
 * }} input
 */
export function chooseCinematicFraming7({
  beatText = "",
  beatIndex = 0,
  totalBeats = 1,
  genre = "ciencia",
  actorCount = 1,
  prevScene = null,
  hasHeroProp = false,
  narrativeRole = "",
  hookStrategy = "",
}) {
  const txt = String(beatText || "").toLowerCase();
  const g = String(genre || "ciencia").toLowerCase();
  const isHook = beatIndex === 0;
  const isEnding = beatIndex === totalBeats - 1;
  const isClimax = totalBeats >= 4 && beatIndex === Math.floor(totalBeats * 0.72);
  const isQuestion = /[¿?]/.test(txt);
  const isTension = /(sombra|oscur|miedo|peligro|imposible|nunca|nadie|alerta|grit|corri|desaparec|apag)/.test(txt);
  const isReveal = /(descubr|secreto|verdad|clave|mira|en realidad|sorpresa|plano|señal)/.test(txt);
  const isComedy = g === "comedia" || g === "comedy" || /(risa|broma|explot|levadura|sal|confundi|desastre)/.test(txt);

  let shot = "medium";
  let cam = "dolly_track";
  let lighting =
    g === "misterio" || g === "terror"
      ? "noir_rim"
      : g === "historia"
        ? "golden_hour"
        : g === "scifi" || g === "ciencia_ficcion"
          ? "cold"
          : "studio_clean";
  let dof = false;

  if (hasHeroProp) {
    shot = "prop_focus";
    cam = "rack_focus";
    dof = true;
  } else if (isHook) {
    if (hookStrategy === "mystery_hook") {
      shot = "closeup";
      cam = "rack_focus";
      lighting = "noir_rim";
    } else if (hookStrategy === "action_hook") {
      shot = "medium";
      cam = "whip_pan";
    } else if (hookStrategy === "emotional_hook") {
      shot = "closeup";
      cam = "push_in_lento";
      lighting = "golden_hour";
    } else if (hookStrategy === "contradiction_hook") {
      shot = "closeup";
      cam = "rack_focus";
      lighting = "dramatic";
    } else if (hookStrategy === "curiosity_hook") {
      shot = "closeup";
      cam = "zoom_in";
    } else if (hookStrategy === "shock_hook") {
      shot = "low_angle";
      cam = "dolly_zoom";
      lighting = "alert";
    } else if (hookStrategy === "outcome_hook") {
      shot = "low_angle";
      cam = "arc_low";
    } else {
      shot = "low_angle";
      cam = isTension ? "dolly_zoom" : "arc_low";
    }
    dof = true;
  } else if (isEnding || narrativeRole === "payoff_resolution") {
    shot = isQuestion ? "closeup" : "wide";
    cam = isQuestion ? "dolly_in" : "crane_up";
  } else if (isClimax) {
    shot = "low_angle";
    cam = isTension ? "dolly_zoom" : "orbit_hero";
    lighting = isTension ? "alert" : "dramatic";
    dof = true;
  } else if (isReveal) {
    shot = "closeup";
    cam = "rack_focus";
    lighting = g === "misterio" || g === "terror" ? "noir_rim" : "dramatic";
    dof = true;
  } else if (isComedy) {
    shot = beatIndex % 2 === 0 ? "medium" : "closeup";
    cam = beatIndex % 2 === 0 ? "pan_right" : "handheld";
    lighting = "warm";
  } else if (actorCount >= 2 && beatIndex % 2 === 1) {
    shot = "over_the_shoulder";
    cam = "tracking";
  } else {
    const cycleShots = ["medium", "wide", "high_angle", "low_angle", "closeup"];
    const cycleCams = ["dolly_track", "orbit_hero", "crane_down", "dolly_in", "pan_left", "crane_up"];
    shot = cycleShots[beatIndex % cycleShots.length];
    cam = cycleCams[beatIndex % cycleCams.length];
  }

  // Evitar repetir exactamente el plano o la cámara de la escena anterior
  if (prevScene) {
    if (prevScene.shot_type === shot) {
      const alts = ["medium", "low_angle", "closeup", "high_angle", "wide", "over_the_shoulder"];
      shot = alts.find((s) => s !== prevScene.shot_type) || "medium";
    }
    if (prevScene.camera_motion === cam) {
      const altCams = ["dolly_track", "orbit_hero", "crane_up", "pan_right", "dolly_in", "arc_low", "rack_focus"];
      cam = altCams.find((c) => c !== prevScene.camera_motion) || "orbit_hero";
    }
  }

  // IAvideoPlataform 8.0 — Transiciones motivadas cero-fantasma + render_mode por género
  let transition = "hard_cut";
  if (!isHook) {
    if (isClimax) transition = "zoom_punch";
    else if (isReveal) transition = "flash_impact";
    else if (prevScene && prevScene.background_id && prevScene.background_id !== (hasHeroProp ? "prop" : "")) {
      transition = beatIndex % 3 === 0 ? "wipe_band" : "whip_pan";
    } else if (beatIndex % 3 === 1) {
      transition = "whip_pan";
    } else if (beatIndex % 4 === 2) {
      transition = "zoom_punch";
    }
  }

  const render_mode =
    g === "comedia" || g === "comedy" || g === "curiosidades"
      ? "comic_3d"
      : g === "misterio" || g === "terror"
        ? beatIndex % 2 === 0
          ? "comic_3d"
          : "noir_cinematic"
        : g === "historia"
          ? "historical_3d"
          : g === "emocional"
            ? "3d_cartoon"
            : g === "scifi" || g === "ciencia_ficcion" || g === "tecnologia"
              ? "motion_graphics"
              : "3d_cartoon";

  const yearMatch = txt.match(/(?:en|año|desde|hasta|hacia)\s+(1[0-9]{3}|20[0-9]{2})\b/i);
  const numMatch = txt.match(/(\d[\d.,]*(?:\s*(?:toneladas|ton|años|anos|meses|millones|mil|grados|km\/h|km|metros|kg|veces|%|segundos|horas|obreros|días|dias|m))?(?=\s|$|[.,;:!?]))/i);
  const counterValue = yearMatch
    ? `AÑO ${yearMatch[1]}`
    : numMatch
      ? numMatch[1].trim().toUpperCase()
      : null;
  const kinetic_overlay = counterValue
    ? {
        counter: { value: counterValue, accent: render_mode === "comic_3d" ? "#FACC15" : "#38BDF8" },
        speed_lines: isClimax || isComedy,
        impact_burst: isClimax || isTension,
      }
    : isClimax || (render_mode === "comic_3d" && isReveal)
      ? { speed_lines: true, impact_burst: isClimax }
      : null;

  return {
    shot_type: shot,
    camera_motion: cam,
    lighting,
    transition,
    depth_of_field: dof,
    render_mode,
    ...(kinetic_overlay ? { kinetic_overlay } : {}),
  };
}
