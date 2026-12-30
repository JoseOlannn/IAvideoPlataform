/**
 * IAvideoPlataform 10.0 — Animation Director (State Machine + IK/Root-Motion + Interacciones).
 * Orquesta secuencias de actuación física real (NO cambios aleatorios de pose ni solo zoom).
 */

import { evaluateAction3D } from "../animation/actionEngine3d.mjs";

export const ANIMATION_STATES_10 = [
  "idle",
  "walk_slow",
  "walk_fast",
  "run",
  "jump",
  "fall",
  "get_up",
  "sit",
  "climb_stairs",
  "open_door",
  "manipulate_object",
  "look_at_object",
  "point_explain",
  "converse",
  "listen",
  "express_emotion",
  "interact_character",
  "react_shock",
  "react_fear",
  "discover_eureka",
  "heartfelt_gesture",
];

/**
 * Construye una máquina de estados determinista de animación para una escena.
 * Incluye transiciones suaves (`blendMs`), root motion, targets IK de mirada/mano,
 * lip-sync, movimiento secundario y pares actor-objeto / actor-actor.
 */
export function buildAnimationStateMachine({
  beatText = "",
  sceneIndex = 0,
  totalScenes = 1,
  durationMs = 2000,
  characters = [],
  objects = [],
  prevState = "idle",
  emotion = "curiosidad",
} = {}) {
  const txt = String(beatText || "").toLowerCase();
  let primaryState = "converse";
  let secondaryState = "express_emotion";
  let rootMotionDelta = [0, 0, 0];

  if (/(sub[ií]|escaler|ascend|pelda[ñn]|escal[oó])/.test(txt)) {
    primaryState = "climb_stairs";
    secondaryState = "look_at_object";
    rootMotionDelta = [0.25, 0.22, -0.35];
  } else if (/(puerta|portal|compuerta|abri[oó]|entr[oó])/.test(txt)) {
    primaryState = "open_door";
    secondaryState = "react_shock";
    rootMotionDelta = [0, 0, -0.45];
  } else if (/(tom[oó]|toma|manipul|activ|toc[oó]|sostuvo|repar|forj|empuj|palanca|dispositivo)/.test(txt)) {
    primaryState = "manipulate_object";
    secondaryState = "look_at_object";
  } else if (/(mir[oó]|observ|descubr|hall|encontr|brill|reliquia|monumento)/.test(txt)) {
    primaryState = "look_at_object";
    secondaryState = "discover_eureka";
  } else if (/(corri|huy|escap|veloz|r[aá]pid)/.test(txt)) {
    primaryState = "run";
    secondaryState = "react_fear";
    rootMotionDelta = [0.55, 0, -0.2];
  } else if (/(camin|avanz|recorri|explor|paso)/.test(txt)) {
    primaryState = /lento|silencio|sigilo/.test(txt) ? "walk_slow" : "walk_fast";
    secondaryState = "look_at_object";
    rootMotionDelta = [0.32, 0, -0.18];
  } else if (/(salt|brinc|cruz[oó])/.test(txt)) {
    primaryState = "jump";
    secondaryState = "walk_fast";
    rootMotionDelta = [0.25, 0.45, 0];
  } else if (/(cay[oó]|tropiez|desplom)/.test(txt)) {
    primaryState = "fall";
    secondaryState = "get_up";
  } else if (/(levant|incorpor|puso en pie)/.test(txt)) {
    primaryState = "get_up";
    secondaryState = "express_emotion";
  } else if (/(sent|silla|banco|mesa)/.test(txt)) {
    primaryState = "sit";
    secondaryState = "converse";
  } else if (characters.length >= 2 && /(habl|respondi|junto|miraron|abrazo|salud|entregan|acuerdo|equipo)/.test(txt)) {
    primaryState = "interact_character";
    secondaryState = "express_emotion";
  } else if (/(miedo|terror|p[aá]nico|susto)/.test(txt)) {
    primaryState = "react_fear";
    secondaryState = "walk_slow";
  } else if (/(sorpresa|incre[ií]ble|imposible|shock)/.test(txt)) {
    primaryState = "react_shock";
    secondaryState = "express_emotion";
  } else if (sceneIndex === 0) {
    primaryState = "walk_fast";
    secondaryState = "look_at_object";
    rootMotionDelta = [0.35, 0, -0.25];
  } else if (sceneIndex === totalScenes - 1) {
    primaryState = "express_emotion";
    secondaryState = "wave_greet";
  } else {
    const cycle = ["walk_slow", "manipulate_object", "look_at_object", "point_explain", "interact_character"];
    primaryState = cycle[sceneIndex % cycle.length];
    secondaryState = "express_emotion";
  }

  // Verificar evaluación física válida sin NaN
  const probe = evaluateAction3D({ action: primaryState, t: 0.6, progress: 0.5, isSpeaking: true });
  const targetObj = objects[0] || null;
  const actorInteractions = [];

  if (characters[0] && targetObj && ["manipulate_object", "look_at_object", "open_door"].includes(primaryState)) {
    actorInteractions.push({
      type: "actor_object",
      actorId: characters[0].id,
      objectId: targetObj.id,
      objectCategory: targetObj.category,
      targetPos: targetObj.position,
      ikHand: primaryState === "open_door" ? "hand_R" : "both",
    });
  }
  if (characters.length >= 2 && ["interact_character", "converse"].includes(primaryState)) {
    actorInteractions.push({
      type: "actor_actor",
      actorA: characters[0].id,
      actorB: characters[1].id,
      lookAtMutual: true,
    });
  }

  return {
    version: "anim-director-10.0",
    fromState: prevState,
    primaryState,
    secondaryState,
    blendMs: 180,
    durationMs,
    emotion,
    rootMotionDelta,
    ikEnabled: true,
    lipSyncEnabled: true,
    secondaryMotionEnabled: true,
    lookAtTarget: targetObj?.position || null,
    interactions: actorInteractions,
    verifiedPoseFinite: Number.isFinite(probe.hipY) && Number.isFinite(probe.leftShoulderX),
  };
}
