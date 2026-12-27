/**
 * IAvideoPlataform Motor 5.0 — Hito 3: Interaction Engine.
 * Coordina agarre, transporte, lanzamiento físico, apertura de puertas, señalización,
 * colisiones y reacciones emocionales entre personajes, objetos y cámara.
 */

import { simulateRigidBody } from "./physics.mjs";

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function resolveCoord(val, totalPx) {
  if (val === undefined || val === null) return 0;
  return val <= 100 ? (val / 100) * totalPx : val;
}

/**
 * Convierte una posición en mundo a espacio local SVG del StickCharacter (260x400).
 */
export function worldToCharacterLocal(worldPt, charWorldX, charWorldY, charScale, flipX = false) {
  const s = Math.max(0.1, charScale || 1);
  let lx = (worldPt.x - charWorldX) / s + 130;
  const ly = (worldPt.y - charWorldY) / s + 368;
  if (flipX) lx = 260 - lx;
  return {
    x: clamp(lx, -20, 280),
    y: clamp(ly, 20, 380),
  };
}

/**
 * Convierte la mano derecha aproximada en espacio local a coordenadas de mundo.
 */
function charHandWorldPos(charState) {
  const s = charState.effectiveScale || 1;
  const handLocalX = charState.flipX ? 260 - 216 : 216;
  const handLocalY = 196;
  return {
    x: charState.worldX + (handLocalX - 130) * s,
    y: charState.worldY + (handLocalY - 368) * s,
  };
}

/**
 * Evalúa todas las interacciones, objetos físicos y emisores dinámicos de la escena.
 * @param {{
 *   scene: Record<string, any>,
 *   sceneFrame: number,
 *   sceneDurationFrames: number,
 *   fps?: number,
 *   canvasW?: number,
 *   canvasH?: number,
 *   characterStates?: Record<string, any>,
 * }} params
 */
export function evaluateSceneInteractions({
  scene,
  sceneFrame,
  sceneDurationFrames,
  fps = 30,
  canvasW = 1080,
  canvasH = 1920,
  characterStates = {},
}) {
  const currentMs = (sceneFrame / fps) * 1000;
  const physicsSpecs = Array.isArray(scene?.physics_objects_json)
    ? scene.physics_objects_json
    : [];
  const interactions = Array.isArray(scene?.interactions_json)
    ? scene.interactions_json
    : [];
  const baseEmitters = Array.isArray(scene?.particle_emitters_json)
    ? scene.particle_emitters_json
    : [];

  /** @type {Record<string, any>} */
  const objectsState = {};
  /** @type {Record<string, any>} */
  const doorsState = {};
  /** @type {Record<string, any>} */
  const handTargetsByChar = {};
  /** @type {Record<string, any>} */
  const gazeOverridesByChar = {};
  /** @type {Record<string, string>} */
  const expressionOverridesByChar = {};
  /** @type {Record<string, any>} */
  const recoilByChar = {};
  /** @type {Record<string, any>[]} */
  const dynamicEmitters = [...baseEmitters];
  /** @type {{ id: string, atMs: number, frame: number, x: number, y: number, intensity: number }[]} */
  const impactEvents = [];

  // 1. Inicializar objetos físicos y puertas
  for (const spec of physicsSpecs) {
    const id = spec.id || "obj";
    const startX = resolveCoord(spec.x ?? 50, canvasW);
    const startY = resolveCoord(spec.y ?? 70, canvasH);
    const floorY = resolveCoord(spec.floor_y ?? 78, canvasH);
    if (spec.kind === "door") {
      doorsState[id] = {
        id,
        x: startX,
        y: startY,
        floorY,
        width: spec.width ?? 140,
        height: spec.height ?? 320,
        openAngleDeg: Number(spec.open_angle_deg ?? 0),
        glowColor: spec.color || "#38BDF8",
      };
      continue;
    }

    const activeAtMs = Number(spec.start_ms ?? 0);
    const tElapsed = Math.max(0, (currentMs - activeAtMs) / 1000);
    if (spec.simulate === false) {
      objectsState[id] = {
        id,
        kind: spec.kind || "energy_orb",
        x: startX,
        y: startY,
        vx: 0,
        vy: 0,
        rotationDeg: 0,
        radius: Number(spec.radius ?? 30),
        floorY,
        heightAboveFloor: Math.max(0, floorY - (startY + Number(spec.radius ?? 30))),
        color: spec.color || "#38BDF8",
        heldBy: null,
        grounded: Math.abs(floorY - (startY + Number(spec.radius ?? 30))) <= 4,
      };
    } else {
      const sim = simulateRigidBody(
        {
          x: startX,
          y: startY,
          vx: spec.vx ?? 0,
          vy: spec.vy ?? 0,
          gravity: spec.gravity ?? 1480,
          restitution: spec.restitution ?? 0.64,
          friction: spec.friction ?? 0.8,
          radius: spec.radius ?? 30,
          floorY,
          minX: 40,
          maxX: canvasW - 40,
        },
        tElapsed
      );
      objectsState[id] = {
        id,
        kind: spec.kind || "energy_orb",
        ...sim,
        color: spec.color || "#38BDF8",
        heldBy: null,
      };
      for (const imp of sim.impacts) {
        const impMs = activeAtMs + imp.timeSec * 1000;
        impactEvents.push({
          id: `${id}-imp-${Math.round(impMs)}`,
          atMs: impMs,
          frame: Math.round((impMs / 1000) * fps),
          x: imp.x,
          y: imp.y,
          intensity: imp.intensity,
        });
        dynamicEmitters.push({
          id: `${id}-dust-${Math.round(impMs)}`,
          type: spec.kind === "energy_orb" ? "sparks" : "dust",
          x: imp.x,
          y: imp.y - 6,
          floorY,
          startSec: impMs / 1000,
          lifetimeSec: 0.65,
          count: 14,
          color: spec.kind === "energy_orb" ? spec.color || "#38BDF8" : "#CBD5E1",
        });
      }
    }
  }

  // 2. Evaluar interacciones declaradas
  for (const act of interactions) {
    const actorId = act.actor_id;
    const targetId = act.target_id;
    const actor = actorId ? characterStates[actorId] : null;
    const fromMs = Number(act.at_ms ?? 0);
    const endMs = Number(act.end_ms ?? (sceneDurationFrames / fps) * 1000);
    const type = act.type;

    if (type === "open_door" && targetId && doorsState[targetId]) {
      const door = doorsState[targetId];
      const p = clamp((currentMs - fromMs) / Math.max(200, endMs - fromMs), 0, 1);
      door.openAngleDeg = Math.round(p * 78);
      if (actor && currentMs >= fromMs - 180 && currentMs <= endMs + 150) {
        const handleWorld = { x: door.x - door.width * 0.18, y: door.floorY - door.height * 0.44 };
        handTargetsByChar[actorId] = {
          ...(handTargetsByChar[actorId] || {}),
          right: worldToCharacterLocal(
            handleWorld,
            actor.worldX,
            actor.worldY,
            actor.effectiveScale,
            actor.flipX
          ),
        };
        gazeOverridesByChar[actorId] = handleWorld;
      }
      if (p > 0.12 && p < 0.35) {
        dynamicEmitters.push({
          id: `door-glow-${targetId}`,
          type: "smoke",
          x: door.x,
          y: door.floorY - 30,
          floorY: door.floorY,
          startSec: fromMs / 1000,
          lifetimeSec: 1.2,
          count: 8,
          color: "#E0F2FE",
        });
      }
    }

    if ((type === "grab" || type === "carry") && targetId && objectsState[targetId] && actor) {
      const obj = objectsState[targetId];
      if (currentMs >= fromMs && currentMs <= endMs) {
        const handWorld = charHandWorldPos(actor);
        obj.x = handWorld.x;
        obj.y = handWorld.y;
        obj.vx = actor.velocityX || 0;
        obj.vy = actor.velocityY || 0;
        obj.heldBy = actorId;
        obj.grounded = false;
        obj.heightAboveFloor = Math.max(0, obj.floorY - (obj.y + obj.radius));
        handTargetsByChar[actorId] = {
          ...(handTargetsByChar[actorId] || {}),
          right: { x: 214, y: 192 },
        };
        gazeOverridesByChar[actorId] = { x: obj.x, y: obj.y };
      } else if (currentMs < fromMs && currentMs >= fromMs - 320) {
        // Estirar brazo hacia el objeto antes de agarrarlo
        handTargetsByChar[actorId] = {
          ...(handTargetsByChar[actorId] || {}),
          right: worldToCharacterLocal(
            { x: obj.x, y: obj.y },
            actor.worldX,
            actor.worldY,
            actor.effectiveScale,
            actor.flipX
          ),
        };
        gazeOverridesByChar[actorId] = { x: obj.x, y: obj.y };
      }
    }

    if ((type === "throw" || type === "release") && targetId && objectsState[targetId]) {
      const obj = objectsState[targetId];
      const originX =
        act.origin_x !== undefined
          ? resolveCoord(act.origin_x, canvasW)
          : actor
            ? charHandWorldPos(actor).x
            : obj.x;
      const originY =
        act.origin_y !== undefined
          ? resolveCoord(act.origin_y, canvasH)
          : actor
            ? charHandWorldPos(actor).y
            : obj.y;

      if (currentMs < fromMs && actor) {
        obj.x = originX;
        obj.y = originY;
        obj.heldBy = actorId;
        gazeOverridesByChar[actorId] = { x: originX, y: originY };
      } else if (currentMs >= fromMs) {
        const tThrow = (currentMs - fromMs) / 1000;
        const sim = simulateRigidBody(
          {
            x: originX,
            y: originY,
            vx: Number(act.vx ?? 420),
            vy: Number(act.vy ?? -680),
            gravity: Number(act.gravity ?? 1480),
            restitution: Number(act.restitution ?? 0.66),
            friction: Number(act.friction ?? 0.82),
            radius: obj.radius,
            floorY: obj.floorY,
            minX: 48,
            maxX: canvasW - 48,
          },
          tThrow
        );
        objectsState[targetId] = {
          ...obj,
          ...sim,
          heldBy: null,
        };
        if (actorId) {
          gazeOverridesByChar[actorId] = { x: sim.x, y: sim.y };
        }
        // Impacto inicial de lanzamiento
        impactEvents.push({
          id: `${targetId}-throw-${fromMs}`,
          atMs: fromMs,
          frame: Math.round((fromMs / 1000) * fps),
          x: originX,
          y: originY,
          intensity: 0.45,
        });
        for (const imp of sim.impacts) {
          const impMs = fromMs + imp.timeSec * 1000;
          impactEvents.push({
            id: `${targetId}-bounce-${Math.round(impMs)}`,
            atMs: impMs,
            frame: Math.round((impMs / 1000) * fps),
            x: imp.x,
            y: imp.y,
            intensity: imp.intensity,
          });
          dynamicEmitters.push({
            id: `${targetId}-sparks-${Math.round(impMs)}`,
            type: "sparks",
            x: imp.x,
            y: imp.y - 6,
            floorY: obj.floorY,
            startSec: impMs / 1000,
            lifetimeSec: 0.72,
            count: 16,
            color: obj.color || "#38BDF8",
          });
          dynamicEmitters.push({
            id: `${targetId}-debris-${Math.round(impMs)}`,
            type: "debris",
            x: imp.x,
            y: imp.y - 8,
            floorY: obj.floorY,
            startSec: impMs / 1000,
            lifetimeSec: 0.85,
            count: 8,
            color: "#FACC15",
          });
          dynamicEmitters.push({
            id: `${targetId}-smoke-${Math.round(impMs)}`,
            type: "smoke",
            x: imp.x,
            y: imp.y - 12,
            floorY: obj.floorY,
            startSec: impMs / 1000,
            lifetimeSec: 1.1,
            count: 7,
            color: "#94A3B8",
          });
        }
      }
    }

    if ((type === "point_at" || type === "touch") && actor) {
      const targetPt = targetId && objectsState[targetId]
        ? { x: objectsState[targetId].x, y: objectsState[targetId].y }
        : {
            x: resolveCoord(act.target_x ?? 72, canvasW),
            y: resolveCoord(act.target_y ?? 52, canvasH),
          };
      if (currentMs >= fromMs && currentMs <= endMs) {
        handTargetsByChar[actorId] = {
          ...(handTargetsByChar[actorId] || {}),
          right: worldToCharacterLocal(
            targetPt,
            actor.worldX,
            actor.worldY,
            actor.effectiveScale,
            actor.flipX
          ),
        };
        gazeOverridesByChar[actorId] = targetPt;
      }
    }

    if ((type === "collide" || type === "character_react") && actorId) {
      if (currentMs >= fromMs && currentMs <= fromMs + 480) {
        const u = (currentMs - fromMs) / 480;
        const decay = Math.sin(u * Math.PI) * Math.exp(-u * 2.2);
        const dir = Number(act.recoil_dir ?? -1);
        recoilByChar[actorId] = {
          x: dir * decay * 28,
          y: -decay * 10,
          leanDeg: dir * decay * 14,
        };
      }
      if (act.reaction_expression && currentMs >= fromMs) {
        expressionOverridesByChar[actorId] = act.reaction_expression;
      }
      if (type === "collide") {
        impactEvents.push({
          id: `col-${actorId}-${fromMs}`,
          atMs: fromMs,
          frame: Math.round((fromMs / 1000) * fps),
          x: actor?.worldX ?? canvasW * 0.5,
          y: actor?.worldY ?? canvasH * 0.65,
          intensity: 0.78,
        });
      }
    }
  }

  // 3. Emitir polvo determinista en pisadas y aterrizajes
  for (const [cid, st] of Object.entries(characterStates)) {
    if (st.footstepEvent) {
      dynamicEmitters.push({
        id: `step-${cid}-${sceneFrame}`,
        type: "dust",
        x: st.worldX,
        y: st.worldY - 6,
        floorY: st.baseWorldY,
        startSec: sceneFrame / fps,
        lifetimeSec: 0.55,
        count: st.pose === "running" ? 10 : 6,
        color: "#E2E8F0",
      });
    }
    if (st.landingEvent) {
      dynamicEmitters.push({
        id: `land-${cid}-${sceneFrame}`,
        type: "dust",
        x: st.worldX,
        y: st.baseWorldY - 4,
        floorY: st.baseWorldY,
        startSec: sceneFrame / fps,
        lifetimeSec: 0.72,
        count: 16,
        color: "#CBD5E1",
      });
      impactEvents.push({
        id: `land-imp-${cid}-${sceneFrame}`,
        atMs: currentMs,
        frame: sceneFrame,
        x: st.worldX,
        y: st.baseWorldY,
        intensity: 0.62,
      });
    }
  }

  return {
    objectsState,
    doorsState,
    handTargetsByChar,
    gazeOverridesByChar,
    expressionOverridesByChar,
    recoilByChar,
    dynamicEmitters,
    impactEvents,
  };
}
