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
  const crowdNounRegex = /\b(?:miles|millones|cientos|multitud|ejército|ejercito|obreros|trabajadores|legiones|romanos|soldados|espectadores|habitantes|ciudadanos|marineros|tripulantes)\b/i;
  const quantifiedCrowdRegex = /\b(?:\d{1,3}(?:,\d{3})+|[5-9]\d|\d{3,})\s+(?:personas|gente|obreros|trabajadores|soldados|guerreros|romanos|legiones|espectadores|habitantes|vecinos|ciudadanos|marineros|tripulantes|hombres|mujeres)\b/i;
  return (scenes || []).map((sc) => {
    const raw = `${sc?.narration_excerpt || ""} ${sc?.banner_text || ""}`;
    // Descartar años calendario (ej. "En 1822", "AÑO 1822") y magnitudes físicas no humanas (ej. "400 km", "180 grados")
    const cleaned = raw
      .replace(/\b(?:en|año|desde|hasta|hacia|del|siglo)\s+(?:1\d{3}|20\d{2})\b/gi, " ")
      .replace(/\bAÑO\s+\d{4}\b/gi, " ")
      .replace(/\b\d+(?:[.,]\d+)?\s*(?:km|kil[oó]metros|metros|cm|mm|grados|°|segundos?|seg|horas?|d[ií]as?|meses|a[nñ]os?|veces|%|voltios|watts?|toneladas?)\b/gi, " ");
    if (crowdNounRegex.test(cleaned) || quantifiedCrowdRegex.test(cleaned)) {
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
 * Espeja la posición/orientación base de `CameraRig3D` para proyecciones 9:16 deterministas.
 */
export function getCameraSpecForScene(scene) {
  const chars = Array.isArray(scene?.characters_json) ? scene.characters_json : [];
  const speaker = chars.find((c) => c?.speaking) || chars[0];
  const targetX = speaker ? Math.max(-2.0, Math.min(2.0, ((speaker.x ?? 50) - 50) * 0.044)) : 0;
  const targetZ = Number(speaker?.z_depth ?? 0);
  const shot = String(scene?.shot_type || "wide");
  const yOff = Number(scene?.camera_y_offset || 0);

  let cx = 0; let cy = 2.45; let cz = 8.9;
  let lx = targetX * 0.28; let ly = 1.65; let lz = targetZ * 0.25 - 0.4;
  let fov = 50;

  switch (shot) {
    case "establishing": cx = 1.25; cy = 3.25; cz = 9.4; lx = 0; ly = 2.05; lz = -1.6; fov = 50; break;
    case "medium": cx = targetX * 0.35 + 0.55; cy = 2.15; cz = 6.9; lx = targetX * 0.45 + 0.15; ly = 1.35; lz = 0; fov = 48; break;
    case "closeup": cx = targetX * 0.58; cy = 2.02; cz = 5.45 + targetZ * 0.35; lx = targetX * 0.72; ly = 1.62; lz = targetZ * 0.5; fov = 44; break;
    case "extreme_closeup": cx = targetX * 0.8 + 0.12; cy = 2.66; cz = 3.85 + targetZ; lx = targetX * 0.9; ly = 2.56; lz = targetZ; fov = 36; break;
    case "over_the_shoulder": cx = targetX > 0 ? -1.45 : 1.45; cy = 2.55; cz = 5.25; lx = targetX * 0.5; ly = 2.15; lz = targetZ - 0.35; fov = 46; break;
    case "low_angle": cx = targetX * 0.25 + 0.1; cy = 1.35; cz = 7.25; lx = targetX * 0.45; ly = 1.65; lz = targetZ * 0.3 - 0.35; fov = 50; break;
    case "high_angle": cx = -0.75; cy = 4.65; cz = 7.4; lx = targetX * 0.35; ly = 1.5; lz = -0.7; fov = 50; break;
    case "prop_focus": cx = 0.95; cy = 2.3; cz = 5.4; lx = 0; ly = 1.05; lz = -0.6; fov = 44; break;
    default: break;
  }

  return { pos: [cx, cy + yOff, cz], lookAt: [lx, ly, lz], fov, aspect: 9 / 16 };
}

/**
 * Proyecta un punto 3D de mundo a coordenadas normalizadas de pantalla 9:16 `[0..1, 0..1]`.
 */
export function projectWorldToScreen916(pt, camSpec) {
  const [px, py, pz] = pt;
  const [cx, cy, cz] = camSpec.pos;
  const [lx, ly, lz] = camSpec.lookAt;
  const fx = lx - cx; const fy = ly - cy; const fz = lz - cz;
  const fl = Math.hypot(fx, fy, fz) || 1;
  const fwd = [fx / fl, fy / fl, fz / fl];
  // right = normalize(fwd x up)
  let rx = fwd[1] * 0 - fwd[2] * 1;
  let ry = fwd[2] * 0 - fwd[0] * 0;
  let rz = fwd[0] * 1 - fwd[1] * 0;
  const rl = Math.hypot(rx, ry, rz) || 1;
  rx /= rl; ry /= rl; rz /= rl;
  // up = right x fwd
  const ux = ry * fwd[2] - rz * fwd[1];
  const uy = rz * fwd[0] - rx * fwd[2];
  const uz = rx * fwd[1] - ry * fwd[0];

  const dx = px - cx; const dy = py - cy; const dz = pz - cz;
  const zCam = dx * fwd[0] + dy * fwd[1] + dz * fwd[2];
  const xCam = dx * rx + dy * ry + dz * rz;
  const yCam = dx * ux + dy * uy + dz * uz;
  const dist = Math.hypot(dx, dy, dz);
  if (zCam <= 0.1) return { screenX: -1, screenY: -1, dist, inFront: false };

  const f = 1 / Math.tan(((camSpec.fov || 48) * Math.PI) / 360);
  const ndcX = (xCam * (f / (camSpec.aspect || 9 / 16))) / zCam;
  const ndcY = (yCam * f) / zCam;
  return {
    screenX: Number((0.5 + ndcX * 0.5).toFixed(4)),
    screenY: Number((0.5 - ndcY * 0.5).toFixed(4)),
    dist: Number(dist.toFixed(3)),
    inFront: true,
  };
}

/**
 * Projection-Space Sightline & Cross-Over Check (v6.1):
 * Detecta si algún prop lineal de fondo (cuerda/barra/viga) se proyecta cruzando
 * la zona cabeza-cuello-torso (`y ∈ [0.92, 1.88]`) de algún actor principal.
 */
export function detectBgPropActorCrossovers(scene) {
  const reg = loadStageColliders();
  const cfg = reg.sets?.[scene?.background_id];
  const linearProps = Array.isArray(cfg?.linearProps) ? cfg.linearProps : [];
  const chars = Array.isArray(scene?.characters_json) ? scene.characters_json : [];
  if (!cfg || linearProps.length === 0 || chars.length === 0) return [];

  const cam = getCameraSpecForScene(scene);
  const offsetZ = Number(cfg.childrenOffsetZ || 0);
  const single = chars.length === 1;
  const hits = [];

  for (const ch of chars) {
    const wx = actorPctXToWorldX(ch.x ?? 50, single);
    const wz = Number(ch.z_depth ?? 0) + offsetZ;
    const sc = Number(ch.scale ?? 0.94);
    const pTop = projectWorldToScreen916([wx, 1.88 * sc, wz], cam);
    const pNeck = projectWorldToScreen916([wx, 0.92 * sc, wz], cam);
    const pSideL = projectWorldToScreen916([wx - 0.28 * sc, 1.4 * sc, wz], cam);
    const pSideR = projectWorldToScreen916([wx + 0.28 * sc, 1.4 * sc, wz], cam);
    if (!pTop.inFront || !pNeck.inFront) continue;
    const xMin = Math.min(pSideL.screenX, pSideR.screenX);
    const xMax = Math.max(pSideL.screenX, pSideR.screenX);
    const yMin = Math.min(pTop.screenY, pNeck.screenY);
    const yMax = Math.max(pTop.screenY, pNeck.screenY);

    for (const lp of linearProps) {
      const midZ = (lp.start[2] + lp.end[2]) * 0.5;
      if (midZ >= wz - 0.3) continue; // Solo props de FONDO detrás del actor
      for (let k = 0; k <= 8; k += 1) {
        const u = k / 8;
        const pt = [
          lp.start[0] + (lp.end[0] - lp.start[0]) * u,
          lp.start[1] + (lp.end[1] - lp.start[1]) * u,
          lp.start[2] + (lp.end[2] - lp.start[2]) * u,
        ];
        const sp = projectWorldToScreen916(pt, cam);
        if (sp.inFront && sp.screenX >= xMin && sp.screenX <= xMax && sp.screenY >= yMin && sp.screenY <= yMax) {
          hits.push({ actorId: ch.id || "actor", propId: lp.id, screenX: sp.screenX, screenY: sp.screenY });
          break;
        }
      }
    }
  }
  return hits;
}

/**
 * Margen lateral seguro para extras cercanos (`dist < 6.0` u) y check anti-mirada frontal (`|facingDeg| >= 25`).
 */
export function detectNearExtraEdgeClipping(scene) {
  const reg = loadStageColliders();
  const cfg = reg.sets?.[scene?.background_id];
  const extras = Array.isArray(cfg?.nearExtras) ? cfg.nearExtras : [];
  if (!cfg || extras.length === 0) return [];
  const cam = getCameraSpecForScene(scene);
  const violations = [];
  for (const ex of extras) {
    if (Math.abs(Number(ex.facingDeg ?? 0)) < 25) {
      violations.push({ extraId: ex.id, reason: "facing_camera", facingDeg: ex.facingDeg });
    }
    const sp = projectWorldToScreen916(ex.pos, cam);
    if (!sp.inFront || sp.dist >= 6.0) continue;
    // Solo se bloquea si cae cortado por la mitad dentro de las bandas [0..0.12] o [0.88..1.0]
    if ((sp.screenX > 0.0 && sp.screenX < 0.12) || (sp.screenX > 0.88 && sp.screenX < 1.0)) {
      violations.push({ extraId: ex.id, reason: "edge_clipping", screenX: sp.screenX, dist: sp.dist });
    }
  }
  return violations;
}

/**
 * v10.1 — Regla de soporte físico para poses en suelo/asiento.
 * Prohíbe ejecutar `sit` si no existe un objeto asiento real (`chair`, `bench`, `rock_seat`, `furniture`, `stool`)
 * colocado en la escena. También evita actores flotando en `y > 0.05` sin acción aérea.
 */
const SEAT_KEYWORDS = /\b(?:chair|bench|rock_seat|stool|furniture|seat|silla|banco|asiento|taburete)\b/i;
const AERIAL_ACTIONS = new Set(["jump", "fall", "fly", "hover", "glide"]);

export function enforceSeatSupportRule(scenes) {
  let fixes = 0;
  const out = (scenes || []).map((sc) => {
    const props = [
      ...(Array.isArray(sc?.interactive_props_3d) ? sc.interactive_props_3d : []),
      ...(Array.isArray(sc?.universe_objects_3d) ? sc.universe_objects_3d : []),
    ];
    const hasSeat =
      props.some((p) => SEAT_KEYWORDS.test(`${p?.type || ""} ${p?.category || ""} ${p?.id || ""} ${p?.name || ""}`)) ||
      Boolean(sc?.illustrated_spec?.hasSeat);
    const chars = Array.isArray(sc?.characters_json) ? sc.characters_json : [];
    const nextChars = chars.map((ch) => {
      const act = String(ch?.action_name || "");
      let next = ch;
      if (act === "sit" && !hasSeat) {
        fixes += 1;
        next = { ...next, action_name: "heartfelt_gesture" };
      }
      if (Number(next?.world_y ?? 0) > 0.05 && !AERIAL_ACTIONS.has(String(next?.action_name || ""))) {
        fixes += 1;
        next = { ...next, world_y: 0 };
      }
      return next;
    });
    return {
      ...sc,
      characters_json: nextChars,
      scene_actions: Array.isArray(sc?.scene_actions)
        ? sc.scene_actions.map((a) => {
            const match = nextChars.find((c) => c.id === a.actorId);
            return match && a.action === "sit" && !hasSeat ? { ...a, action: match.action_name } : a;
          })
        : sc?.scene_actions,
    };
  });
  return { scenes: out, fixes };
}

/**
 * Resuelve automáticamente la colocación de todos los actores en cada escena
 * garantizando margen >= 0.45 respecto a obstáculos sólidos y >= 0.72 entre actores,
 * más despeje vertical de cámara si un prop lineal de fondo cruza un actor en perspectiva.
 */
export function solveScenePlacements(scenes, options = {}) {
  const reg = loadStageColliders();
  const margin = Number(options.margin ?? reg.defaultSafetyMargin ?? 0.45);
  let totalAdjustments = 0;

  const { scenes: seatSafeScenes, fixes: seatFixes } = enforceSeatSupportRule(scenes || []);
  totalAdjustments += seatFixes;

  const solved = seatSafeScenes.map((sc) => {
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

    let solvedScene = { ...sc, characters_json: nextChars };
    // Auto-despeje de perspectiva si un prop lineal de fondo cruza el torso/cuello de un actor principal
    const crossovers = detectBgPropActorCrossovers(solvedScene);
    if (crossovers.length > 0) {
      for (const deltaY of [0.35, -0.35, 0.65, -0.65, 1.05, -0.95]) {
        const candidate = { ...solvedScene, camera_y_offset: Number(sc.camera_y_offset || 0) + deltaY };
        if (detectBgPropActorCrossovers(candidate).length === 0) {
          solvedScene = candidate;
          totalAdjustments += 1;
          break;
        }
      }
    }
    return solvedScene;
  });

  return {
    scenes: solved,
    totalAdjustments,
  };
}
