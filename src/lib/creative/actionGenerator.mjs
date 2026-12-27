/**
 * Creative Evolution Engine — 2. Creative Action Generator & 5. Motion Diversity.
 * Genera coreografías contextuales encadenadas y perfiles de movimiento natural
 * con irregularidad controlada, micro-pausas y cambios de dirección (100 % determinista).
 */

import { createSeededRandom } from "../animation/physics.mjs";

const CHOREOGRAPHY_BANK = [
  {
    id: "discover_examine",
    tags: ["science", "discovery", "prisma", "energia", "misterio", "luz", "cuantic", "experimento"],
    steps: [
      { pose: "discovering", expr: "shocked", moveDeltaX: 10 },
      { pose: "pointing", expr: "thinking", moveDeltaX: 6 },
    ],
    emitter: { type: "sparks", color: "#38BDF8", count: 14 },
  },
  {
    id: "build_inspect",
    tags: ["educational", "build", "palanca", "constru", "maquina", "engran", "mecanis", "diseñ"],
    steps: [
      { pose: "building", expr: "thinking", moveDeltaX: 6 },
      { pose: "arms_crossed", expr: "proud", moveDeltaX: -4 },
    ],
    emitter: { type: "dust", color: "#FDE68A", count: 10 },
  },
  {
    id: "climb_leap",
    tags: ["adventure", "climb", "escala", "trepa", "templo", "montañ", "nube", "sube", "altura"],
    steps: [
      { pose: "climbing", expr: "angry", moveDeltaX: 8, jumpHeight: 150 },
      { pose: "jumping", expr: "shocked", moveDeltaX: 18, jumpHeight: 195 },
      { pose: "landing", expr: "proud", moveDeltaX: 4 },
    ],
    emitter: { type: "dust", color: "#CBD5E1", count: 14 },
  },
  {
    id: "dodge_slide",
    tags: ["adventure", "dodge", "esquiv", "peligro", "trampa", "desliz", "escap", "caid", "viento"],
    steps: [
      { pose: "dodging", expr: "scared", moveDeltaX: -12 },
      { pose: "sliding", expr: "angry", moveDeltaX: 22 },
      { pose: "reacting", expr: "shocked", moveDeltaX: 4 },
    ],
    emitter: { type: "debris", color: "#F59E0B", count: 12 },
  },
  {
    id: "chase_escape",
    tags: ["adventure", "chase", "escap", "corr", "perseg", "tormenta", "urgente", "rapido"],
    steps: [
      { pose: "running", expr: "scared", moveDeltaX: 24 },
      { pose: "jumping", expr: "angry", moveDeltaX: 16, jumpHeight: 180 },
    ],
    emitter: { type: "dust", color: "#E2E8F0", count: 16 },
  },
  {
    id: "transform_launch",
    tags: ["science", "transform", "lanza", "reaccion", "fusion", "pulso", "rayo", "espectr", "atom"],
    steps: [
      { pose: "grabbing", expr: "thinking", moveDeltaX: 8 },
      { pose: "throwing", expr: "shocked", moveDeltaX: -4 },
      { pose: "hands_up", expr: "happy", moveDeltaX: 0 },
    ],
    emitter: { type: "sparks", color: "#FACC15", count: 18 },
  },
  {
    id: "destroy_recoil",
    tags: ["destroy", "romp", "golpe", "impact", "colaps", "explot", "derrumb", "choqu", "piedra"],
    steps: [
      { pose: "bracing", expr: "scared", moveDeltaX: -10 },
      { pose: "reacting", expr: "shocked", moveDeltaX: -6 },
    ],
    emitter: { type: "debris", color: "#EF4444", count: 16 },
  },
  {
    id: "weather_brace",
    tags: ["weather", "viento", "tormenta", "lluv", "nube", "trueno", "frio", "bruma"],
    steps: [
      { pose: "bracing", expr: "tired", moveDeltaX: -6 },
      { pose: "walking", expr: "thinking", moveDeltaX: 14 },
    ],
    emitter: { type: "smoke", color: "#CBD5E1", count: 10 },
  },
  {
    id: "demo_balance",
    tags: ["educational", "equilibrio", "peso", "fuerza", "distancia", "calcul", "punto", "fulcro"],
    steps: [
      { pose: "pointing", expr: "thinking", moveDeltaX: 6 },
      { pose: "building", expr: "happy", moveDeltaX: 10 },
    ],
    emitter: { type: "sparks", color: "#34D399", count: 10 },
  },
  {
    id: "walk_discover",
    tags: ["science", "educational", "adventure", "explora", "llega", "entra", "camina", "observa"],
    steps: [
      { pose: "walking", expr: "neutral", moveDeltaX: 16 },
      { pose: "discovering", expr: "happy", moveDeltaX: 4 },
    ],
    emitter: { type: "dust", color: "#E2E8F0", count: 8 },
  },
  {
    id: "celebrate_explain",
    tags: ["educational", "science", "final", "conclusion", "logra", "rescat", "funciona", "mundo"],
    steps: [
      { pose: "arms_crossed", expr: "proud", moveDeltaX: 0 },
      { pose: "waving", expr: "happy", moveDeltaX: 2 },
    ],
    emitter: { type: "sparks", color: "#FACC15", count: 12 },
  },
  {
    id: "open_reveal",
    tags: ["adventure", "science", "puerta", "secreto", "portal", "entra", "abre", "revela"],
    steps: [
      { pose: "opening_door", expr: "thinking", moveDeltaX: 8 },
      { pose: "hands_up", expr: "shocked", moveDeltaX: -4 },
    ],
    emitter: { type: "smoke", color: "#BAE6FD", count: 12 },
  },
];

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

/**
 * Genera un perfil de diversidad de movimiento único y reproducible.
 * @param {string | number} seed
 * @param {number} sceneIndex
 */
export function generateMotionProfile(seed, sceneIndex = 0) {
  const rng = createSeededRandom(`${seed}:motion:${sceneIndex}`);
  return {
    irregularity: Number((0.06 + rng() * 0.16).toFixed(3)),
    pause_at: Number((0.28 + rng() * 0.44).toFixed(3)),
    pause_width: Number((0.06 + rng() * 0.08).toFixed(3)),
    direction_flip_at: rng() > 0.65 ? Number((0.55 + rng() * 0.25).toFixed(3)) : null,
    secondary_gain: Number((0.85 + rng() * 0.55).toFixed(3)),
  };
}

/**
 * Selecciona y adapta una coreografía contextual nueva minimizando la repetición
 * registrada en `StoryMemory`.
 * @param {{
 *   eventText?: string,
 *   genre?: string,
 *   durationMs: number,
 *   startX: number,
 *   floorY?: number,
 *   seed?: string | number,
 *   sceneIndex?: number,
 *   memory?: import("./storyMemory.mjs").StoryMemory | null,
 *   avoidChoreo?: string | null,
 * }} params
 */
export function generateCreativeChoreography({
  eventText = "",
  genre = "science",
  durationMs,
  startX,
  floorY = 1480,
  seed = "scene",
  sceneIndex = 0,
  memory = null,
  avoidChoreo = null,
}) {
  const rng = createSeededRandom(`${seed}:choreo:${genre}:${sceneIndex}`);
  const text = `${genre} ${eventText}`.toLowerCase();

  let best = CHOREOGRAPHY_BANK[0];
  let bestScore = -Infinity;

  for (const cand of CHOREOGRAPHY_BANK) {
    let relevance = 0;
    for (const tag of cand.tags) {
      if (text.includes(tag)) relevance += 2.4;
    }
    const choreoKey = cand.steps.map((s) => s.pose).join("->");
    const memPenalty = memory
      ? memory.getRecencyPenalty("choreographies", choreoKey, 8) +
        cand.steps.reduce((acc, s) => acc + memory.getRecencyPenalty("actions", s.pose, 6) * 0.6, 0)
      : 0;
    const avoidPenalty = avoidChoreo && avoidChoreo === choreoKey ? 15 : 0;
    const tieBreak = rng() * 1.4;
    const score = relevance + tieBreak - memPenalty - avoidPenalty;
    if (score > bestScore) {
      bestScore = score;
      best = cand;
    }
  }

  const count = best.steps.length;
  const stepMs = Math.max(400, Math.round(durationMs / count));
  let curX = startX;
  const actionSequence = best.steps.map((step, i) => {
    const from_ms = i * stepMs;
    const to_ms = i === count - 1 ? durationMs : (i + 1) * stepMs;
    const nextX = clamp(curX + step.moveDeltaX, 16, 84);
    curX = nextX;
    return {
      pose: step.pose,
      from_ms,
      to_ms,
      move_to_x: nextX,
      ...(step.jumpHeight ? { jump_height: step.jumpHeight } : {}),
      transition_frames: 6,
    };
  });

  const lastStep = best.steps[best.steps.length - 1];
  const firstStep = best.steps[0];
  const motionProfile = generateMotionProfile(seed, sceneIndex);
  const emitterX = (clamp(startX + (firstStep.moveDeltaX ?? 0), 18, 82) / 100) * 1080;

  return {
    choreographyId: best.id,
    choreographyKey: best.steps.map((s) => s.pose).join("->"),
    initialPose: firstStep.pose,
    finalPose: lastStep.pose,
    initialExpression: firstStep.expr,
    finalExpression: lastStep.expr,
    endX: curX,
    actionSequence,
    motionProfile,
    emitters: [
      {
        id: `ce-em-${sceneIndex}-${best.id}`,
        type: best.emitter.type,
        x: Math.round(emitterX),
        y: Math.round(floorY - 40),
        floorY: Math.round(floorY),
        startSec: Number(((durationMs * 0.22) / 1000).toFixed(2)),
        lifetimeSec: 1.25,
        count: best.emitter.count,
        color: best.emitter.color,
      },
    ],
  };
}
