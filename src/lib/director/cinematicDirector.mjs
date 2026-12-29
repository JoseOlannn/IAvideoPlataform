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
    version: "cinematic-director-5.0",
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
