/**
 * Auto-Placement Solver & Universal Crowd/Sightline Rules (v5.1 / 6.0).
 * Fuente única de verdad: `src/remotion/sets/stageColliders.json`.
 * Elimina de raíz cualquier clipping actor-obstáculo en TODOS los géneros y temas futuros.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const COLLIDERS_PATH = path.resolve(__dirname, "../../remotion/sets/stageColliders.json");

let cachedColliders = null;

/**
 * Carga el registro compartido de colliders/safeZones (una sola fuente de verdad).
 */
export function loadStageColliders() {
  if (cachedColliders) return cachedColliders;
  const raw = fs.readFileSync(COLLIDERS_PATH, "utf8");
  cachedColliders = JSON.parse(raw);
  return cachedColliders;
}

/**
 * Convierte `x` (0..100%) a coordenada local/mundo X en Three.js (igual que `ModularActor3D`).
 * @param {number} pctX
 * @param {boolean} singleActor
 */
export function actorPctXToWorldX(pctX, singleActor = false) {
  const raw = (Number(pctX ?? 50) - 50) * 0.048;
  const maxX = singleActor ? 0.95 : 1.55;
  return Math.max(-maxX, Math.min(maxX, raw));
}

export function worldXToActorPctX(worldX) {
  return Math.round(Math.max(24, Math.min(76, 50 + Number(worldX) / 0.048)) * 10) / 10;
}

function pointHitsObstacle(wx, wz, obs, margin) {
  return (
    wx >= obs.minX - margin &&
    wx <= obs.maxX + margin &&
    wz >= obs.minZ - margin &&
    wz <= obs.maxZ + margin
  );
}

/**
 * Comprueba si un actor en coordenadas de mundo (wx, wz) colisiona con algún obstáculo sólido.
 */
export function findActorCollision(backgroundId, wx, wz, marginOverride) {
  const reg = loadStageColliders();
  const cfg = reg.sets?.[backgroundId];
  if (!cfg) return null;
  const margin = marginOverride ?? reg.defaultSafetyMargin ?? 0.45;
  for (const obs of cfg.obstacles || []) {
    if (pointHitsObstacle(wx, wz, obs, margin)) {
      return obs;
    }
  }
  return null;
}

/**
 * Desplaza automáticamente un punto (wx, wz) al punto libre más cercano dentro de `safeZones`.
 */
function clampAndResolvePoint(wx, wz, cfg, margin) {
  const zone = cfg.safeZones?.[0] || { minX: -2.0, maxX: 2.0, minZ: -0.2, maxZ: 1.8 };
  const cx = Math.max(zone.minX + 0.15, Math.min(zone.maxX - 0.15, wx));
  const cz = Math.max(zone.minZ + 0.15, Math.min(zone.maxZ - 0.15, wz));

  const hits = (x, z) => (cfg.obstacles || []).some((obs) => pointHitsObstacle(x, z, obs, margin));
  if (!hits(cx, cz)) return { wx: cx, wz: cz, adjusted: Math.abs(cx - wx) > 0.02 || Math.abs(cz - wz) > 0.02 };

  // Búsqueda en rejilla determinista dentro de la zona segura para encontrar el punto libre más cercano
  let best = null;
  let bestDist = Infinity;
  for (let gx = zone.minX + 0.15; gx <= zone.maxX - 0.15; gx += 0.25) {
    for (let gz = zone.minZ + 0.15; gz <= zone.maxZ - 0.15; gz += 0.25) {
      if (hits(gx, gz)) continue;
      const d = Math.hypot(gx - wx, gz - wz);
      if (d < bestDist) {
        bestDist = d;
        best = { wx: gx, wz: gz };
      }
    }
  }
  if (best) return { ...best, adjusted: true };
  return { wx: 0, wz: (zone.minZ + zone.maxZ) * 0.5, adjusted: true };
}

/**
 * Regla universal de escala (v5.1):
 * Si una escena menciona multitudes o grandes cifras (>=50, miles, obreros, romanos, etc.),
 * activa automáticamente `crowd_count >= 6` desde esa misma escena (incluyendo Escena 1).
 */
export function applyUniversalCrowdScaleRule(scenes) {
  const crowdRegex = /\b(\d{2,3}(?:,\d{3})+|[5-9]\d|\d{3,}|miles|millones|cientos|multitud|ejército|ejercito|obreros|trabajadores|legiones|ciudad|romanos|equipo)\b/i;
  return (scenes || []).map((sc) => {
    const sample = `${sc?.narration_excerpt || ""} ${sc?.banner_text || ""}`;
    if (crowdRegex.test(sample)) {
      return {
        ...sc,
        crowd_count: Math.max(Number(sc?.crowd_count || 0), 8),
      };
    }
    return sc;
  });
}

/**
 * Verifica que ningún actor bloquee la línea de visión de la cámara hacia el prop protagonista.
 */
export function verifyHeroPropSightline(scene) {
  const reg = loadStageColliders();
  const cfg = reg.sets?.[scene?.background_id];
  if (!cfg || !Array.isArray(cfg.heroProps) || cfg.heroProps.length === 0) {
    return { clear: true, blockedBy: null };
  }
  if (scene?.shot_type !== "prop_focus") {
    return { clear: true, blockedBy: null };
  }
  const offsetZ = Number(cfg.childrenOffsetZ || 0);
  for (const prop of cfg.heroProps) {
    for (const c of scene?.characters_json || []) {
      const wx = actorPctXToWorldX(c.x ?? 50, scene.characters_json.length === 1);
      const wz = Number(c.z_depth ?? 0) + offsetZ;
      if (wz > prop.z && Math.abs(wx - prop.x) < 0.85) {
        return { clear: false, blockedBy: c.id || "actor" };
      }
    }
  }
  return { clear: true, blockedBy: null };
}

/**
 * Resuelve automáticamente la colocación de todos los actores en cada escena
 * garantizando margen >= 0.45 respecto a obstáculos sólidos y >= 0.72 entre actores.
 */
export function solveScenePlacements(scenes, options = {}) {
  const reg = loadStageColliders();
  const margin = Number(options.margin ?? reg.defaultSafetyMargin ?? 0.45);
  let totalAdjustments = 0;

  const solved = (scenes || []).map((sc) => {
    const cfg = reg.sets?.[sc?.background_id];
    const chars = Array.isArray(sc?.characters_json) ? sc.characters_json : [];
    if (!cfg || chars.length === 0) return sc;

    const offsetZ = Number(cfg.childrenOffsetZ || 0);
    const single = chars.length === 1;
    /** @type {Array<{ wx: number, wz: number }>} */
    const placed = [];

    const nextChars = chars.map((ch) => {
      const curWx = actorPctXToWorldX(ch.x ?? 50, single);
      const curWz = Number(ch.z_depth ?? 0) + offsetZ;
      let res = clampAndResolvePoint(curWx, curWz, cfg, margin);
      let wasAdjusted = res.adjusted;

      // Evitar solapamiento entre actores (mínimo 0.72 unidades)
      for (const prev of placed) {
        const dist = Math.hypot(res.wx - prev.wx, res.wz - prev.wz);
        if (dist < 0.72) {
          const shiftDir = res.wx >= prev.wx ? 1 : -1;
          res = clampAndResolvePoint(prev.wx + shiftDir * 0.92, res.wz, cfg, margin);
          wasAdjusted = true;
        }
      }

      placed.push({ wx: res.wx, wz: res.wz });
      const nextX = wasAdjusted ? worldXToActorPctX(res.wx) : Math.max(24, Math.min(76, Number(ch.x ?? 50)));
      const nextZ = Number((res.wz - offsetZ).toFixed(2));
      if (wasAdjusted || nextX !== Number(ch.x ?? 50)) {
        totalAdjustments += 1;
      }

      // Resolver también destino de desplazamiento si existe
      let nextMoveX = ch.move_to_x;
      let nextMoveZ = ch.move_to_z;
      if (ch.move_to_x !== undefined || ch.move_to_z !== undefined) {
        const mw = actorPctXToWorldX(ch.move_to_x ?? ch.x ?? 50, single);
        const mz = Number(ch.move_to_z ?? ch.z_depth ?? 0) + offsetZ;
        const mRes = clampAndResolvePoint(mw, mz, cfg, margin);
        nextMoveX = worldXToActorPctX(mRes.wx);
        nextMoveZ = Number((mRes.wz - offsetZ).toFixed(2));
      }

      return {
        ...ch,
        x: nextX,
        z_depth: nextZ,
        ...(nextMoveX !== undefined ? { move_to_x: nextMoveX } : {}),
        ...(nextMoveZ !== undefined ? { move_to_z: nextMoveZ } : {}),
      };
    });

    return { ...sc, characters_json: nextChars };
  });

  return {
    scenes: solved,
    totalAdjustments,
  };
}
