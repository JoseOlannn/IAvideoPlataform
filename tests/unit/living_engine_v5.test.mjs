import assert from "node:assert/strict";
import test from "node:test";
import {
  computeCharacterRigPose,
  computeLocomotionState,
  computeSecondaryMotion,
  evaluateActionTimeline,
  RIG_SPACE,
  solveTwoBoneIK,
} from "../../src/lib/animation/ikRig.mjs";
import {
  classifySpanishPhonemeViseme,
  evaluateFacialRig,
} from "../../src/lib/animation/facialPerformance.mjs";
import {
  createSeededRandom,
  simulateParticles,
  simulateRigidBody,
} from "../../src/lib/animation/physics.mjs";
import { evaluateSceneInteractions } from "../../src/lib/animation/interactions.mjs";
import { computeCinematicCamera } from "../../src/lib/animation/cameraDirector.mjs";
import { propagateNarrativeContinuity } from "../../src/lib/storyboard/continuity.mjs";
import { runAnimationQc } from "../../src/lib/validation/animationQc.mjs";

test("Hito 1: solveTwoBoneIK mantiene longitud exacta de huesos sin deformación", () => {
  const targets = [
    { x: 100, y: 368 },
    { x: 185, y: 340 },
    { x: 40, y: 120 },
    { x: 250, y: 400 },
  ];
  for (const target of targets) {
    const res = solveTwoBoneIK({
      root: { x: 116, y: 274 },
      target,
      upperLen: 50,
      lowerLen: 48,
      bendDir: -1,
    });
    assert.ok(Math.abs(res.upperLength - 50) < 0.05, `Upper len err: ${res.upperLength}`);
    assert.ok(Math.abs(res.lowerLength - 48) < 0.05, `Lower len err: ${res.lowerLength}`);
  }
});

test("Hito 1: computeLocomotionState genera salto parabólico, aterrizaje y movimiento secundario determinista", () => {
  const jumpApex = computeLocomotionState({
    startX: 200,
    startY: 1400,
    endX: 620,
    endY: 1400,
    pose: "jumping",
    frame: 45,
    durationFrames: 90,
    fps: 30,
    jumpHeight: 160,
  });
  assert.equal(jumpApex.isAirborne, true);
  assert.ok(jumpApex.jumpOffsetY < -140, `Esperado ápice <-140, recibido ${jumpApex.jumpOffsetY}`);

  const land = computeLocomotionState({
    startX: 200,
    startY: 1400,
    endX: 620,
    endY: 1400,
    pose: "jumping",
    frame: 81,
    durationFrames: 90,
    fps: 30,
    jumpHeight: 160,
  });
  assert.ok(land.scaleX > 1.0 && land.scaleY < 1.0, "Esperado squash-and-stretch al aterrizar");

  const s1 = computeSecondaryMotion({ velocityX: 320, velocityY: -120, frame: 15, seed: 7 });
  const s2 = computeSecondaryMotion({ velocityX: 320, velocityY: -120, frame: 15, seed: 7 });
  assert.deepEqual(s1, s2);
});

test("Hito 1: evaluateActionTimeline hace transiciones suaves entre walking, running y jumping", () => {
  const ch = {
    id: "hero",
    x: 20,
    y: 76,
    scale: 1,
    pose: "walking",
    action_sequence: [
      { pose: "walking", from_ms: 0, to_ms: 1500, move_to_x: 40 },
      { pose: "running", from_ms: 1500, to_ms: 3000, move_to_x: 68 },
      { pose: "jumping", from_ms: 3000, to_ms: 4500, move_to_x: 82, jump_height: 150 },
    ],
  };
  const a1 = evaluateActionTimeline(ch, 5, 135, 30);
  const a2 = evaluateActionTimeline(ch, 48, 135, 30);
  const a3 = evaluateActionTimeline(ch, 105, 135, 30);
  assert.equal(a1.pose, "walking");
  assert.equal(a2.pose, "running");
  assert.ok(a2.blendWeight > 0 && a2.blendWeight < 1);
  assert.equal(a3.pose, "jumping");
});

test("Hito 2: classifySpanishPhonemeViseme y evaluateFacialRig manejan dígrafos, coarticulación y mirada direccional", () => {
  const vA = classifySpanishPhonemeViseme("casa", 0.35);
  const vO = classifySpanishPhonemeViseme("todo", 0.35);
  const vP = classifySpanishPhonemeViseme("papa", 0.05);
  assert.equal(vA.viseme, "wide_a");
  assert.equal(vO.viseme, "round_o");
  assert.equal(vP.viseme, "closed");

  const startFace = evaluateFacialRig({
    expression: "shocked",
    expressionFrom: "thinking",
    transitionFrames: 10,
    sceneFrame: 0,
    isSpeaking: true,
    activeWord: "ahora",
    wordProgress: 0.4,
    gazeTargetPx: { x: 860, y: 1120 },
    charHeadPx: { x: 380, y: 1120 },
  });
  const endFace = evaluateFacialRig({
    expression: "shocked",
    expressionFrom: "thinking",
    transitionFrames: 10,
    sceneFrame: 10,
    isSpeaking: true,
    activeWord: "ahora",
    wordProgress: 0.4,
    gazeTargetPx: { x: 860, y: 1120 },
    charHeadPx: { x: 380, y: 1120 },
  });
  assert.ok(endFace.eyeScale > startFace.eyeScale, "Emoción debe interpolarse progresivamente");
  assert.ok(endFace.pupilOffsetX > 2.5, "Pupila debe mirar hacia la derecha al objetivo");
});

test("Hito 3: física determinista (simulateRigidBody + simulateParticles) e interacciones grab/throw/open_door", () => {
  const rng1 = createSeededRandom("lab_demo");
  const rng2 = createSeededRandom("lab_demo");
  assert.equal(rng1(), rng2());

  const b1 = simulateRigidBody({ x: 300, y: 900, vx: 380, vy: -520, floorY: 1480, restitution: 0.65 }, 3.2);
  const b2 = simulateRigidBody({ x: 300, y: 900, vx: 380, vy: -520, floorY: 1480, restitution: 0.65 }, 3.2);
  assert.deepEqual(b1, b2);
  assert.ok(b1.impacts.length >= 2, `Deben existir >=2 rebotes, hay ${b1.impacts.length}`);

  const parts = simulateParticles(
    [
      { id: "p1", type: "dust", x: 400, y: 1400, startSec: 0, count: 8 },
      { id: "p2", type: "sparks", x: 500, y: 1300, startSec: 0, count: 10 },
      { id: "p3", type: "smoke", x: 600, y: 1350, startSec: 0, count: 6 },
      { id: "p4", type: "fire", x: 700, y: 1350, startSec: 0, count: 6 },
      { id: "p5", type: "debris", x: 800, y: 1350, startSec: 0, count: 6 },
    ],
    6,
    30
  );
  assert.equal(parts.length, 36);

  const rig = computeCharacterRigPose({
    character: { id: "hero", x: 36, y: 78, scale: 1.0, pose: "grabbing" },
    sceneFrame: 30,
    sceneDurationFrames: 90,
    fps: 30,
  });
  const scene = {
    physics_objects_json: [
      { id: "door1", kind: "door", x: 70, y: 78, floor_y: 78 },
      { id: "orb", kind: "energy_orb", x: 60, y: 60, floor_y: 78, simulate: false, radius: 28 },
    ],
    interactions_json: [
      { type: "open_door", actor_id: "hero", target_id: "door1", at_ms: 0, end_ms: 900 },
      { type: "throw", actor_id: "hero", target_id: "orb", at_ms: 500, vx: 420, vy: -640 },
    ],
  };
  const inter = evaluateSceneInteractions({
    scene,
    sceneFrame: 55,
    sceneDurationFrames: 90,
    fps: 30,
    characterStates: { hero: rig },
  });
  assert.equal(inter.doorsState.door1.openAngleDeg, 78);
  assert.ok(inter.impactEvents.length >= 1, "El lanzamiento debe generar impactEvents");
  assert.ok(inter.dynamicEmitters.length >= 1, "El impacto debe emitir partículas dinámicas");
});

test("Hito 4: computeCinematicCamera soporta tracking, whip_pan, rack_focus y sacudida reactiva", () => {
  const tr = computeCinematicCamera({
    cameraMotion: "tracking",
    shotType: "medium",
    frame: 20,
    durationFrames: 90,
    subjectPos: { x: 850, y: 1200 },
  });
  assert.ok(tr.translateX < -40, "Tracking debe seguir al sujeto desplazado a la derecha");
  assert.ok(tr.parallaxLayers.far.translateX !== tr.parallaxLayers.front.translateX);

  const rf = computeCinematicCamera({ cameraMotion: "rack_focus", frame: 0, durationFrames: 90 });
  assert.ok(rf.rackBlurPx > 4);

  const wp = computeCinematicCamera({ cameraMotion: "whip_pan", frame: 0, durationFrames: 90 });
  assert.ok(wp.rackBlurPx > 5);

  const noImp = computeCinematicCamera({ cameraMotion: "static", frame: 32, durationFrames: 90, fps: 30 });
  const withImp = computeCinematicCamera({
    cameraMotion: "static",
    frame: 32,
    durationFrames: 90,
    fps: 30,
    impactEvents: [{ atMs: 1000, intensity: 1.0 }],
  });
  assert.ok(Math.abs(withImp.translateX - noImp.translateX) > 2);
});

test("Hito 5: propagateNarrativeContinuity hereda expresión y fase de zancada entre escenas", () => {
  const out = propagateNarrativeContinuity([
    {
      scene_order: 0,
      start_ms: 0,
      end_ms: 2000,
      background_id: "rancho",
      characters_json: [{ id: "hero", x: 20, y: 78, move_to_x: 52, expression: "thinking", pose: "walking", outfit: "casual" }],
    },
    {
      scene_order: 1,
      start_ms: 2000,
      end_ms: 4000,
      background_id: "rancho",
      continue_from_prev: true,
      characters_json: [{ id: "hero", x: 52, y: 78, move_to_x: 78, expression: "shocked", pose: "running", outfit: "casual" }],
    },
  ]);
  assert.equal(out[1].characters_json[0].expression_from, "thinking");
  assert.ok(out[1].characters_json[0].initial_stride_phase > 0);
});

test("Hito 6: runAnimationQc valida una secuencia 5.0 sana y reporta huesos exactos", () => {
  const scenes = [
    {
      scene_order: 0,
      start_ms: 0,
      end_ms: 2000,
      background_id: "rancho",
      camera_motion: "tracking",
      characters_json: [
        {
          id: "hero",
          x: 24,
          y: 78,
          scale: 1.0,
          pose: "walking",
          expression: "happy",
          outfit: "casual",
          accessory: "none",
          move_to_x: 64,
        },
      ],
      physics_objects_json: [{ id: "orb", kind: "energy_orb", x: 50, y: 55, floor_y: 78, vy: -200, vx: 180 }],
      interactions_json: [{ type: "throw", actor_id: "hero", target_id: "orb", at_ms: 300, vx: 260, vy: -500 }],
    },
  ];
  const captions = [
    { word: "Hola", startMs: 100, endMs: 450 },
    { word: "mira", startMs: 500, endMs: 900 },
    { word: "esto", startMs: 1100, endMs: 1550 },
  ];
  const qc = runAnimationQc({ scenes, captions });
  assert.equal(qc.passed, true, JSON.stringify(qc));
  assert.ok(qc.metrics.maxBoneErrorPx < 0.05);
  assert.ok(qc.metrics.interactionsEvaluated > 0);
  assert.equal(qc.metrics.teleportCount, 0);
  assert.ok(qc.overallAnimationScore >= 90);
});
