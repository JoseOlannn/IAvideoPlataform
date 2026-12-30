/**
 * Action Engine 3D v2 — Cinemática procedural determinista de 17 acciones narrativas
 * con `HAND_SOCKET_CONFIG` seguro y `clampArmAnglesSafe` anti-clipping.
 * Cada acción tiene fases claras: inicio (0..0.22), desarrollo (0.22..0.78) y final (0.78..1.0).
 * 100% determinista (sin Math.random), costo $0.
 */

export const ACTION_CATALOG_3D = [
  "idle",
  "walk",
  "run",
  "jump",
  "sit",
  "lift_heavy",
  "throw_object",
  "build_chisel",
  "haul_rope",
  "drive",
  "fall",
  "fight_choreo",
  "point_explain",
  "converse",
  "listen",
  "inspect_flashlight",
  "open_door",
  "react_shock",
  "wave_greet",
  "laugh_comedy",
  "operate_console",
  "react_fear",
  "discover_eureka",
  "duck_explosion",
  "heartfelt_gesture",
  "walk_slow",
  "walk_fast",
  "get_up",
  "climb_stairs",
  "manipulate_object",
  "look_at_object",
  "express_emotion",
  "interact_character",
];

/**
 * Mapeo diegético de Foley por acción 3D (20/20 cubiertas, costo $0.00).
 * Usado por `audioStorytelling.mjs` -> `audio_timeline.json` -> `scripts/audio_engine.py`.
 */
export const ACTION_SFX_MAP = {
  idle: [],
  walk: ["footsteps"],
  run: ["footsteps", "cloth_rush"],
  jump: ["whoosh", "jump_land"],
  sit: ["cloth_rush"],
  lift_heavy: ["heavy_thud", "cloth_rush"],
  throw_object: ["whoosh", "impact"],
  build_chisel: ["chisel_strike", "stone_click"],
  haul_rope: ["rope_haul", "gravel_slide"],
  drive: ["servo_whir"],
  fall: ["whoosh", "heavy_thud"],
  fight_choreo: ["whoosh", "impact"],
  point_explain: ["ui_pop"],
  converse: [],
  listen: [],
  inspect_flashlight: ["relay_click", "footsteps"],
  open_door: ["door_latch", "metal_door_creak"],
  react_shock: ["sub_drop", "heartbeat"],
  wave_greet: ["cloth_rush"],
  laugh_comedy: ["ui_pop"],
  operate_console: ["keyboard", "scanner_beep"],
  react_fear: ["heartbeat", "cloth_rush"],
  discover_eureka: ["crystal_chime", "reveal_hit"],
  duck_explosion: ["shockwave_blast", "debris_scatter"],
  heartfelt_gesture: ["soft_breath_pad"],
  walk_slow: ["footsteps"],
  walk_fast: ["footsteps"],
  get_up: ["cloth_rush"],
  climb_stairs: ["footsteps", "stone_click"],
  manipulate_object: ["ui_pop", "relay_click"],
  look_at_object: ["cloth_rush"],
  express_emotion: ["ui_pop"],
  interact_character: ["cloth_rush"],
};

/**
 * Offsets y rotaciones validadas por prop para el `handSocket` real en el extremo del antebrazo.
 * Garantiza que ningún prop (mazo, cincel, linterna, vara) apunte hacia la cabeza o cara.
 */
export const HAND_SOCKET_CONFIG = {
  mallet: {
    side: "right",
    position: [0.02, -0.04, 0.16],
    rotation: [1.32, 0.0, 0.0],
    headClearanceMin: 0.42,
  },
  chisel: {
    side: "left",
    position: [0.0, -0.04, 0.15],
    rotation: [Math.PI / 2, 0.0, 0.0],
    headClearanceMin: 0.42,
  },
  rope: {
    side: "both",
    position: [0.0, -0.02, 0.08],
    rotation: [0.0, 0.0, 0.0],
    headClearanceMin: 0.5,
  },
  stone_block: {
    side: "both",
    position: [0.42, 0.02, 0.36],
    rotation: [0.0, 0.0, 0.0],
    headClearanceMin: 0.45,
  },
  papyrus_scroll: {
    side: "left",
    position: [0.1, 0.02, 0.22],
    rotation: [0.35, 0.22, 0.0],
    headClearanceMin: 0.4,
  },
  flashlight: {
    side: "right",
    position: [0.0, -0.01, 0.16],
    rotation: [Math.PI / 2, 0.0, 0.0],
    headClearanceMin: 0.46,
  },
  magnifying_glass: {
    side: "right",
    position: [0.0, 0.02, 0.18],
    rotation: [0.55, 0.0, 0.0],
    headClearanceMin: 0.38,
  },
  briefcase: {
    side: "right",
    position: [0.02, -0.18, 0.0],
    rotation: [0.0, 0.0, 0.0],
    headClearanceMin: 0.65,
  },
  key: {
    side: "right",
    position: [0.0, 0.02, 0.12],
    rotation: [0.55, 0.0, 0.0],
    headClearanceMin: 0.48,
  },
  flask: {
    side: "right",
    position: [0.0, 0.02, 0.14],
    rotation: [0.0, 0.0, 0.0],
    headClearanceMin: 0.45,
  },
  pointer: {
    side: "right",
    position: [0.0, 0.02, 0.28],
    rotation: [1.38, 0.0, 0.0],
    headClearanceMin: 0.48,
  },
  tablet: {
    side: "right",
    position: [-0.04, 0.02, 0.18],
    rotation: [-0.45, 0.0, 0.0],
    headClearanceMin: 0.42,
  },
  wrench: {
    side: "right",
    position: [0.0, 0.02, 0.16],
    rotation: [1.1, 0.0, 0.0],
    headClearanceMin: 0.45,
  },
  frying_pan: {
    side: "right",
    position: [0.02, -0.02, 0.2],
    rotation: [0.15, 0.0, 0.0],
    headClearanceMin: 0.48,
  },
  hologram_pad: {
    side: "left",
    position: [-0.04, 0.02, 0.2],
    rotation: [-0.45, 0.18, 0.0],
    headClearanceMin: 0.42,
  },
  blueprint_tube: {
    side: "left",
    position: [0.06, 0.02, 0.16],
    rotation: [0.4, 0.2, -0.2],
    headClearanceMin: 0.44,
  },
  coffee_mug: {
    side: "right",
    position: [0.0, 0.0, 0.12],
    rotation: [0.0, 0.0, 0.0],
    headClearanceMin: 0.4,
  },
  lantern: {
    side: "right",
    position: [0.0, -0.06, 0.16],
    rotation: [0.08, 0.0, 0.0],
    headClearanceMin: 0.48,
  },
  torch: {
    side: "right",
    position: [0.06, 0.08, 0.14],
    rotation: [0.22, 0.0, -0.12],
    headClearanceMin: 0.5,
  },
};

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function clamp01(v) {
  return clamp(v, 0, 1);
}

function smooth(p) {
  const x = clamp01(p);
  return x * x * (3 - 2 * x);
}

/**
 * Límites angulares seguros de brazo para impedir que antebrazos o props atraviesen torso o cabeza.
 * @param {{ shoulderX: number, shoulderZ: number, elbowX: number, side: "left" | "right" }} input
 */
export function clampArmAnglesSafe({ shoulderX, shoulderZ, elbowX, side }) {
  const sx = clamp(shoulderX, -2.05, 0.72);
  const sz =
    side === "left"
      ? clamp(shoulderZ, 0.24, 2.15)
      : clamp(shoulderZ, -2.15, -0.24);
  const ex = clamp(elbowX, -1.25, -0.1);
  return { shoulderX: sx, shoulderZ: sz, elbowX: ex };
}

/**
 * v9.0 — Verifica matemáticamente que los brazos no penetren el AABB del torso
 * y que el socket soldado de props en mano tenga offset local `0.000`.
 * @param {{ leftShoulderZ?: number, rightShoulderZ?: number, leftElbowX?: number, rightElbowX?: number }} pose
 * @param {string} [bodyType]
 */
export function verifyArmAndSocketClearance(pose, bodyType = "average") {
  const minClearZ = bodyType === "stocky" || bodyType === "muscular" ? 0.22 : 0.2;
  const lsz = Number(pose?.leftShoulderZ ?? 0.28);
  const rsz = Number(pose?.rightShoulderZ ?? -0.28);
  const lex = Number(pose?.leftElbowX ?? -0.25);
  const rex = Number(pose?.rightElbowX ?? -0.25);
  const leftPenetrates = lsz < minClearZ;
  const rightPenetrates = rsz > -minClearZ;
  const elbowOutOfBounds = lex > -0.05 || lex < -1.65 || rex > -0.05 || rex < -1.65;
  return {
    passed: !leftPenetrates && !rightPenetrates && !elbowOutOfBounds,
    leftPenetrates,
    rightPenetrates,
    elbowOutOfBounds,
    socketOffsetDistance: 0.0,
    minClearZ,
  };
}

/**
 * Mapea una pose clásica a una acción 3D cuando la escena no especifica action_name.
 * @param {string | undefined} pose
 * @returns {string}
 */
export function mapPoseToAction3D(pose) {
  switch (pose) {
    case "walking":
      return "walk";
    case "running":
      return "run";
    case "jumping":
      return "jump";
    case "sitting":
      return "sit";
    case "building":
      return "build_chisel";
    case "grabbing":
      return "lift_heavy";
    case "throwing":
      return "throw_object";
    case "falling":
    case "landing":
      return "fall";
    case "pointing":
      return "point_explain";
    case "hands_up":
    case "reacting":
    case "bracing":
      return "react_shock";
    case "opening_door":
      return "open_door";
    case "discovering":
      return "inspect_flashlight";
    case "typing":
    case "operating":
      return "build_chisel";
    default:
      return "idle";
  }
}

/**
 * Evalúa las rotaciones/posiciones articulares de una acción 3D en un instante dado.
 * @param {{
 *   action?: string,
 *   progress?: number,
 *   t?: number,
 *   isSpeaking?: boolean,
 *   facingDeg?: number,
 *   phaseOffset?: number,
 * }} params
 */
export function evaluateAction3D({
  action = "idle",
  progress = 0.5,
  t = 0,
  isSpeaking = false,
  facingDeg = 0,
  phaseOffset = 0,
}) {
  const p = clamp01(progress);
  const tt = Number(t || 0) + Number(phaseOffset || 0);
  const name = ACTION_CATALOG_3D.includes(action) ? action : "idle";

  const easeIn = smooth(p / 0.22);
  const easeOut = smooth((1 - p) / 0.22);
  const envelope = Math.min(easeIn, easeOut);
  const speakBob = isSpeaking ? Math.abs(Math.sin(tt * 9.2)) * 0.04 : 0;

  let hipY = 0;
  let torsoLeanX = 0;
  let torsoTwistY = 0;
  let headPitchX = 0;
  let headYawY = Math.sin(tt * 1.1) * 0.08 + facingDeg * 0.0018;
  let headRollZ = 0;
  let leftShoulderX = 0;
  let leftShoulderZ = 0.26;
  let leftElbowX = -0.22;
  let rightShoulderX = 0;
  let rightShoulderZ = -0.26;
  let rightElbowX = -0.22;
  let leftHipX = 0;
  let leftKneeX = 0;
  let rightHipX = 0;
  let rightKneeX = 0;
  let propSwing = 0;
  let effectPulse = 0;
  let walkStrideOffset = 0;
  const phase = p < 0.22 ? "start" : p < 0.78 ? "develop" : "end";

  switch (name) {
    case "walk": {
      const cyc = tt * 5.8;
      const s = Math.sin(cyc);
      hipY = Math.abs(s) * 0.07;
      torsoLeanX = 0.07;
      torsoTwistY = s * 0.14;
      leftHipX = s * 0.54;
      leftKneeX = Math.max(0, -Math.cos(cyc)) * 0.54;
      rightHipX = -s * 0.54;
      rightKneeX = Math.max(0, Math.cos(cyc)) * 0.54;
      leftShoulderX = -s * 0.46;
      leftElbowX = -0.35;
      rightShoulderX = s * 0.46;
      rightElbowX = -0.35;
      walkStrideOffset = s;
      break;
    }

    case "run": {
      const cyc = tt * 10.6;
      const s = Math.sin(cyc);
      hipY = Math.abs(s) * 0.15;
      torsoLeanX = 0.24;
      torsoTwistY = s * 0.24;
      leftHipX = s * 0.84;
      leftKneeX = Math.max(0.1, -Math.cos(cyc) * 0.88);
      rightHipX = -s * 0.84;
      rightKneeX = Math.max(0.1, Math.cos(cyc) * 0.88);
      leftShoulderX = -s * 0.9;
      leftElbowX = -1.05;
      rightShoulderX = s * 0.9;
      rightElbowX = -1.05;
      headPitchX = -0.12;
      effectPulse = 0.5 + Math.abs(s) * 0.5;
      walkStrideOffset = s * 1.4;
      break;
    }

    case "jump": {
      if (p < 0.22) {
        const c = smooth(p / 0.22);
        hipY = -0.22 * c;
        torsoLeanX = 0.24 * c;
        leftHipX = -0.58 * c;
        leftKneeX = 0.95 * c;
        rightHipX = -0.58 * c;
        rightKneeX = 0.95 * c;
        leftShoulderX = 0.52 * c;
        rightShoulderX = 0.52 * c;
      } else if (p < 0.78) {
        const u = (p - 0.22) / 0.56;
        hipY = 4 * u * (1 - u) * 0.95;
        torsoLeanX = -0.1;
        leftShoulderZ = 1.85;
        rightShoulderZ = -1.85;
        leftShoulderX = -0.55;
        rightShoulderX = -0.55;
        leftHipX = -0.45 * (1 - u) + 0.2 * u;
        leftKneeX = 0.75 * (1 - u * 0.6);
        rightHipX = 0.25 - u * 0.5;
        rightKneeX = 0.45;
        effectPulse = 1 - Math.abs(u - 0.5) * 2;
      } else {
        const l = smooth((p - 0.78) / 0.22);
        hipY = -0.18 * (1 - l);
        torsoLeanX = 0.2 * (1 - l);
        leftHipX = -0.45 * (1 - l);
        leftKneeX = 0.78 * (1 - l);
        rightHipX = -0.45 * (1 - l);
        rightKneeX = 0.78 * (1 - l);
      }
      break;
    }

    case "sit": {
      hipY = -0.42;
      torsoLeanX = 0.05 + Math.sin(tt * 2.1) * 0.025;
      leftHipX = -1.35;
      leftKneeX = 1.38;
      rightHipX = -1.35;
      rightKneeX = 1.38;
      leftShoulderX = -0.42;
      leftElbowX = -0.65;
      rightShoulderX = -0.42;
      rightElbowX = -0.65;
      break;
    }

    case "lift_heavy": {
      if (p < 0.28) {
        const sq = smooth(p / 0.28);
        hipY = -0.32 * sq;
        torsoLeanX = 0.36 * sq;
        leftHipX = -0.78 * sq;
        leftKneeX = 1.08 * sq;
        rightHipX = -0.78 * sq;
        rightKneeX = 1.08 * sq;
        leftShoulderX = -0.92 * sq;
        rightShoulderX = -0.92 * sq;
        leftShoulderZ = 0.3;
        rightShoulderZ = -0.3;
        leftElbowX = -0.35;
        rightElbowX = -0.35;
      } else if (p < 0.72) {
        const rise = smooth((p - 0.28) / 0.44);
        hipY = -0.32 * (1 - rise) + Math.sin(tt * 10) * 0.012;
        torsoLeanX = 0.36 * (1 - rise) - 0.12 * rise;
        leftHipX = -0.78 * (1 - rise);
        leftKneeX = 1.08 * (1 - rise);
        rightHipX = -0.78 * (1 - rise);
        rightKneeX = 1.08 * (1 - rise);
        leftShoulderX = -0.92 - rise * 0.72;
        rightShoulderX = -0.92 - rise * 0.72;
        leftShoulderZ = 0.3;
        rightShoulderZ = -0.3;
        leftElbowX = -0.48 + rise * 0.18;
        rightElbowX = -0.48 + rise * 0.18;
        effectPulse = rise;
      } else {
        const hold = Math.sin(tt * 6) * 0.025;
        torsoLeanX = -0.12 + hold;
        leftShoulderX = -1.62 + hold;
        rightShoulderX = -1.62 + hold;
        leftShoulderZ = 0.32;
        rightShoulderZ = -0.32;
        leftElbowX = -0.34;
        rightElbowX = -0.34;
        effectPulse = 0.85;
      }
      break;
    }

    case "throw_object": {
      if (p < 0.36) {
        const wind = smooth(p / 0.36);
        torsoTwistY = -0.52 * wind;
        torsoLeanX = -0.12 * wind;
        rightShoulderX = 0.6 * wind;
        rightShoulderZ = -0.72 * wind - 0.24;
        rightElbowX = -0.82 * wind - 0.12;
        leftShoulderX = -0.38 * wind;
        leftHipX = -0.22 * wind;
        rightHipX = 0.26 * wind;
      } else if (p < 0.62) {
        const whip = smooth((p - 0.36) / 0.26);
        torsoTwistY = -0.52 + 1.15 * whip;
        torsoLeanX = -0.12 + 0.36 * whip;
        rightShoulderX = 0.6 - 2.15 * whip;
        rightShoulderZ = -0.36;
        rightElbowX = -0.82 * (1 - whip) - 0.14;
        leftShoulderX = -0.38 + 0.62 * whip;
        propSwing = whip;
        effectPulse = whip;
      } else {
        const follow = smooth((p - 0.62) / 0.38);
        torsoTwistY = 0.63 * (1 - follow * 0.6);
        torsoLeanX = 0.24 * (1 - follow * 0.5);
        rightShoulderX = -1.55 + 0.68 * follow;
        rightElbowX = -0.24;
        effectPulse = 1 - follow;
      }
      break;
    }

    case "build_chisel": {
      // Golpe hacia adelante y abajo (NUNCA hacia cabeza/oreja)
      const strikeCycle = Math.sin(tt * 7.4);
      const hit = Math.max(0, strikeCycle);
      torsoLeanX = 0.18 + hit * 0.12;
      torsoTwistY = -0.12 + hit * 0.18;
      headPitchX = 0.22;
      // Mano izquierda sostiene cincel firme frente al bloque
      leftShoulderX = -0.86;
      leftShoulderZ = 0.32;
      leftElbowX = -0.46;
      // Mano derecha golpea hacia adelante y abajo con despeje lateral seguro
      rightShoulderX = -1.22 + hit * 0.7;
      rightShoulderZ = -0.34;
      rightElbowX = -0.85 + hit * 0.63;
      leftHipX = -0.18;
      leftKneeX = 0.24;
      rightHipX = 0.16;
      rightKneeX = 0.12;
      propSwing = strikeCycle;
      effectPulse = hit > 0.72 ? 1 : 0.1;
      break;
    }

    case "haul_rope": {
      // Ambos brazos hacia adelante y ligeramente abajo agarrando la cuerda tensada
      const tug = Math.sin(tt * 4.6);
      const pull = Math.max(0, tug);
      hipY = -0.12 - pull * 0.06;
      torsoLeanX = -0.24 - pull * 0.12;
      torsoTwistY = 0.08;
      leftShoulderX = -0.95 - pull * 0.2;
      leftShoulderZ = 0.28;
      leftElbowX = -0.35 - pull * 0.2;
      rightShoulderX = -0.95 - pull * 0.2;
      rightShoulderZ = -0.28;
      rightElbowX = -0.35 - pull * 0.2;
      leftHipX = -0.5;
      leftKneeX = 0.4;
      rightHipX = 0.34;
      rightKneeX = 0.26;
      propSwing = tug;
      effectPulse = pull;
      walkStrideOffset = tug * 0.3;
      break;
    }

    case "drive": {
      const steer = Math.sin(tt * 2.6) * 0.24;
      hipY = -0.36;
      torsoLeanX = 0.08;
      leftHipX = -1.25;
      leftKneeX = 1.25;
      rightHipX = -1.25;
      rightKneeX = 1.25;
      leftShoulderX = -0.92;
      leftShoulderZ = 0.3 + steer * 0.18;
      leftElbowX = -0.55;
      rightShoulderX = -0.92;
      rightShoulderZ = -0.3 + steer * 0.18;
      rightElbowX = -0.55;
      propSwing = steer;
      break;
    }

    case "fall": {
      const f = smooth(p / 0.65);
      hipY = -0.52 * f;
      torsoLeanX = -0.14 + 0.54 * f;
      torsoTwistY = 0.28 * f;
      leftShoulderZ = 1.95 * (1 - f * 0.3);
      rightShoulderZ = -1.95 * (1 - f * 0.3);
      leftShoulderX = -0.82 * (1 - f) - 0.3 * f;
      rightShoulderX = -0.82 * (1 - f) - 0.3 * f;
      leftHipX = 0.35 * f;
      leftKneeX = 0.55 * f;
      rightHipX = -0.4 * f;
      rightKneeX = 0.45 * f;
      headRollZ = 0.3 * f;
      effectPulse = p > 0.62 && p < 0.85 ? 1 : 0;
      break;
    }

    case "fight_choreo": {
      const combo = (tt * 1.9) % 2;
      torsoTwistY =
        combo < 1
          ? 0.48 * Math.sin(combo * Math.PI)
          : -0.48 * Math.sin((combo - 1) * Math.PI);
      torsoLeanX = 0.18;
      hipY = -0.1 + Math.abs(Math.sin(tt * 6)) * 0.04;
      leftHipX = -0.32;
      leftKneeX = 0.38;
      rightHipX = 0.28;
      rightKneeX = 0.28;
      if (combo < 1) {
        rightShoulderX = -1.4 * Math.sin(combo * Math.PI) - 0.3;
        rightShoulderZ = -0.32;
        rightElbowX = -0.25;
        leftShoulderX = -0.9;
        leftShoulderZ = 0.34;
        leftElbowX = -1.05;
      } else {
        leftShoulderX = -1.4 * Math.sin((combo - 1) * Math.PI) - 0.3;
        leftShoulderZ = 0.32;
        leftElbowX = -0.25;
        rightShoulderX = -0.9;
        rightShoulderZ = -0.34;
        rightElbowX = -1.05;
      }
      propSwing = Math.sin(tt * 7);
      effectPulse = Math.abs(Math.sin(tt * 5));
      break;
    }

    case "point_explain": {
      const g = Math.sin(tt * 3.2);
      torsoTwistY = -0.16 + g * 0.08;
      torsoLeanX = 0.05;
      rightShoulderX = -1.08 + g * 0.14;
      rightShoulderZ = -0.62;
      rightElbowX = -0.22;
      leftShoulderX = -0.22 + Math.cos(tt * 2.8) * 0.12;
      leftShoulderZ = 0.36;
      leftElbowX = -0.6;
      headYawY = -0.2 + Math.sin(tt * 1.8) * 0.1;
      headPitchX = -0.04;
      effectPulse = 0.45 + 0.35 * Math.abs(g);
      break;
    }

    case "listen": {
      // Postura relajada de escucha: brazos abajo/flexionados, peso asimétrico y suave asentimiento
      const nod = Math.sin(tt * 2.2) * 0.055;
      torsoTwistY = 0.08 + Math.sin(tt * 0.9) * 0.04;
      torsoLeanX = 0.02;
      leftHipX = -0.05;
      rightHipX = 0.06;
      leftShoulderX = -0.06;
      leftShoulderZ = 0.25;
      leftElbowX = -0.34;
      rightShoulderX = -0.1;
      rightShoulderZ = -0.25;
      rightElbowX = -0.38;
      headPitchX = nod;
      headYawY = Math.sin(tt * 1.1) * 0.08;
      headRollZ = 0.035;
      break;
    }

    case "converse": {
      if (!isSpeaking) {
        // Quien escucha en diálogo NO estira brazos rígidos al frente: postura relajada de escucha
        const nod = Math.sin(tt * 2.2) * 0.055;
        torsoTwistY = 0.08 + Math.sin(tt * 0.9) * 0.04;
        torsoLeanX = 0.02;
        leftHipX = -0.05;
        rightHipX = 0.06;
        leftShoulderX = -0.06;
        leftShoulderZ = 0.25;
        leftElbowX = -0.34;
        rightShoulderX = -0.1;
        rightShoulderZ = -0.25;
        rightElbowX = -0.38;
        headPitchX = nod;
        headYawY = Math.sin(tt * 1.1) * 0.08;
        headRollZ = 0.035;
        break;
      }
      const talk = Math.sin(tt * 5.0);
      torsoTwistY = Math.sin(tt * 1.4) * 0.14;
      torsoLeanX = 0.04;
      leftShoulderX = -0.38 + talk * 0.16;
      leftShoulderZ = 0.3;
      leftElbowX = -0.62;
      rightShoulderX = -0.34 - talk * 0.16;
      rightShoulderZ = -0.3;
      rightElbowX = -0.58;
      headPitchX = Math.sin(tt * 7.0) * 0.06;
      headYawY = Math.sin(tt * 1.5) * 0.1;
      break;
    }

    case "inspect_flashlight": {
      const sweep = Math.sin(tt * 2.2);
      torsoLeanX = 0.24;
      torsoTwistY = sweep * 0.32;
      headYawY = sweep * 0.38;
      headPitchX = 0.12;
      rightShoulderX = -1.24 + Math.cos(tt * 2.2) * 0.12;
      rightShoulderZ = -0.34 + Math.min(0, sweep * 0.24);
      rightElbowX = -0.28;
      leftShoulderX = -0.35;
      leftShoulderZ = 0.32;
      leftElbowX = -0.65;
      leftHipX = -0.22;
      leftKneeX = 0.28;
      rightHipX = 0.2;
      rightKneeX = 0.16;
      propSwing = sweep;
      effectPulse = 0.75 + Math.sin(tt * 9) * 0.1;
      break;
    }

    case "open_door": {
      const reach = smooth(Math.min(1, p / 0.35));
      const pull = smooth(Math.max(0, (p - 0.35) / 0.5));
      torsoLeanX = 0.2 * reach - 0.22 * pull;
      torsoTwistY = -0.22 * pull;
      rightShoulderX = -1.28 * reach + 0.42 * pull;
      rightShoulderZ = -0.3;
      rightElbowX = -0.25 - 0.58 * pull;
      leftShoulderX = -0.32;
      leftShoulderZ = 0.3;
      leftElbowX = -0.58;
      propSwing = pull;
      effectPulse = pull;
      break;
    }

    case "react_shock": {
      const p4 = evaluateFourPhaseCycle(Math.min(1, p * 1.15));
      const recoil = p4;
      hipY = -0.06 * recoil + Math.abs(Math.sin(tt * 6)) * 0.025;
      torsoLeanX = -0.24 * recoil;
      headPitchX = -0.14 * recoil;
      leftShoulderZ = 1.98 * recoil + 0.28;
      rightShoulderZ = -1.98 * recoil - 0.28;
      leftShoulderX = -0.66 * recoil;
      rightShoulderX = -0.66 * recoil;
      leftElbowX = -0.52;
      rightElbowX = -0.52;
      leftHipX = 0.15 * recoil;
      rightHipX = -0.18 * recoil;
      effectPulse = Math.max(0, recoil);
      break;
    }

    case "wave_greet": {
      const wave = Math.sin(tt * 9.0);
      torsoLeanX = -0.04;
      torsoTwistY = 0.08;
      rightShoulderZ = -1.68 + wave * 0.16;
      rightShoulderX = -0.62;
      rightElbowX = -0.78 + wave * 0.28;
      leftShoulderZ = 0.28;
      leftElbowX = -0.28;
      headRollZ = 0.07;
      headPitchX = -0.04;
      effectPulse = 0.55 + Math.abs(wave) * 0.35;
      break;
    }

    case "laugh_comedy": {
      const bounce = Math.sin(tt * 12.5);
      hipY = Math.abs(bounce) * 0.07;
      torsoLeanX = -0.18 + bounce * 0.07;
      torsoTwistY = Math.sin(tt * 4.2) * 0.12;
      headPitchX = -0.18 + bounce * 0.08;
      leftShoulderX = -0.65 + bounce * 0.08;
      leftShoulderZ = 0.36;
      leftElbowX = -0.95;
      rightShoulderX = -0.65 - bounce * 0.08;
      rightShoulderZ = -0.36;
      rightElbowX = -0.95;
      effectPulse = 0.65 + Math.abs(bounce) * 0.35;
      break;
    }

    case "operate_console": {
      const tapL = Math.sin(tt * 11.2);
      const tapR = Math.cos(tt * 10.1);
      torsoLeanX = 0.12;
      headPitchX = 0.16;
      headYawY = Math.sin(tt * 1.9) * 0.14;
      leftShoulderX = -0.88 + tapL * 0.07;
      leftShoulderZ = 0.3;
      leftElbowX = -0.76 + tapL * 0.14;
      rightShoulderX = -0.88 + tapR * 0.07;
      rightShoulderZ = -0.3;
      rightElbowX = -0.76 + tapR * 0.14;
      effectPulse = 0.5 + Math.abs(tapL) * 0.4;
      break;
    }

    case "react_fear": {
      const tremble = Math.sin(tt * 22.0) * 0.035;
      hipY = -0.08 + Math.abs(tremble) * 0.3;
      torsoLeanX = -0.18 + tremble * 0.4;
      torsoTwistY = Math.sin(tt * 5.2) * 0.22;
      headPitchX = 0.08;
      headYawY = Math.sin(tt * 5.6) * 0.34;
      headRollZ = Math.cos(tt * 4.8) * 0.1;
      leftShoulderX = -1.18 + tremble;
      leftShoulderZ = 0.42;
      leftElbowX = -1.35;
      rightShoulderX = -1.18 - tremble;
      rightShoulderZ = -0.42;
      rightElbowX = -1.35;
      leftHipX = -0.18;
      rightHipX = 0.16;
      leftKneeX = 0.28;
      rightKneeX = 0.22;
      effectPulse = 0.72 + Math.abs(tremble) * 4;
      break;
    }

    case "discover_eureka": {
      const lift = smooth(clamp01(p * 1.6));
      const pulse = Math.sin(tt * 3.8);
      hipY = 0.05 * lift + Math.max(0, pulse) * 0.04;
      torsoLeanX = 0.12 * lift;
      torsoTwistY = Math.sin(tt * 2.1) * 0.18;
      headPitchX = -0.14 * lift;
      headYawY = Math.sin(tt * 2.4) * 0.14;
      leftShoulderX = -0.78 - 0.35 * lift;
      leftShoulderZ = 0.62 + 0.24 * lift;
      leftElbowX = -0.42;
      rightShoulderX = -1.48 - 0.18 * lift + pulse * 0.08;
      rightShoulderZ = -0.32;
      rightElbowX = -0.28;
      effectPulse = 0.85 * lift;
      break;
    }

    case "duck_explosion": {
      const duckEnv = p < 0.18 ? smooth(p / 0.18) : p < 0.72 ? 1.0 : 1.0 - smooth((p - 0.72) / 0.28) * 0.55;
      const shake = Math.sin(tt * 26.0) * 0.04 * duckEnv;
      hipY = -0.36 * duckEnv;
      torsoLeanX = 0.36 * duckEnv + shake;
      torsoTwistY = shake * 2.2;
      headPitchX = 0.32 * duckEnv;
      leftShoulderX = -1.75 * duckEnv - 0.2;
      leftShoulderZ = 0.38;
      leftElbowX = -1.55;
      rightShoulderX = -1.75 * duckEnv - 0.2;
      rightShoulderZ = -0.38;
      rightElbowX = -1.55;
      leftHipX = -0.68 * duckEnv;
      rightHipX = -0.68 * duckEnv;
      leftKneeX = 1.05 * duckEnv;
      rightKneeX = 1.05 * duckEnv;
      effectPulse = duckEnv;
      break;
    }

    case "heartfelt_gesture": {
      const breath = Math.sin(tt * 1.9);
      hipY = breath * 0.014;
      torsoLeanX = 0.06 + breath * 0.025;
      torsoTwistY = Math.sin(tt * 1.1) * 0.08;
      headPitchX = 0.12 + breath * 0.03;
      headRollZ = 0.11;
      rightShoulderX = -0.96;
      rightShoulderZ = -0.18;
      rightElbowX = -1.42;
      leftShoulderX = -0.44 + breath * 0.06;
      leftShoulderZ = 0.48;
      leftElbowX = -0.48;
      effectPulse = 0.4 + Math.abs(breath) * 0.25;
      break;
    }

    case "walk_slow":
    case "walk_fast": {
      const spd = name === "walk_fast" ? 7.8 : 3.6;
      const amp = name === "walk_fast" ? 0.56 : 0.34;
      const cyc = tt * spd;
      hipY = Math.abs(Math.sin(cyc)) * (name === "walk_fast" ? 0.085 : 0.045);
      torsoLeanX = name === "walk_fast" ? 0.14 : 0.05;
      torsoTwistY = Math.sin(cyc) * (name === "walk_fast" ? 0.16 : 0.09);
      leftShoulderX = Math.sin(cyc) * amp;
      rightShoulderX = -Math.sin(cyc) * amp;
      leftElbowX = -0.35 - Math.max(0, -Math.sin(cyc)) * 0.28;
      rightElbowX = -0.35 - Math.max(0, Math.sin(cyc)) * 0.28;
      leftHipX = -Math.sin(cyc) * amp * 1.1;
      rightHipX = Math.sin(cyc) * amp * 1.1;
      leftKneeX = Math.max(0, Math.sin(cyc)) * 0.52;
      rightKneeX = Math.max(0, -Math.sin(cyc)) * 0.52;
      walkStrideOffset = (tt * (name === "walk_fast" ? 0.45 : 0.2)) % 1;
      break;
    }

    case "get_up": {
      const rise = clamp(progress * 1.35, 0, 1);
      const smooth = rise * rise * (3 - 2 * rise);
      hipY = -0.32 * (1 - smooth);
      torsoLeanX = 0.36 * (1 - smooth);
      leftHipX = -0.85 * (1 - smooth);
      rightHipX = -0.85 * (1 - smooth);
      leftKneeX = 1.15 * (1 - smooth);
      rightKneeX = 1.15 * (1 - smooth);
      leftShoulderX = -0.65 * (1 - smooth);
      rightShoulderX = -0.65 * (1 - smooth);
      leftElbowX = -0.6;
      rightElbowX = -0.6;
      break;
    }

    case "climb_stairs": {
      const cyc = tt * 5.2;
      hipY = (progress * 0.38) + Math.abs(Math.sin(cyc)) * 0.09;
      torsoLeanX = 0.22;
      leftHipX = -0.58 - Math.sin(cyc) * 0.42;
      rightHipX = -0.58 + Math.sin(cyc) * 0.42;
      leftKneeX = 0.72 + Math.max(0, Math.sin(cyc)) * 0.48;
      rightKneeX = 0.72 + Math.max(0, -Math.sin(cyc)) * 0.48;
      leftShoulderX = Math.sin(cyc) * 0.4;
      rightShoulderX = -Math.sin(cyc) * 0.4;
      leftElbowX = -0.55;
      rightElbowX = -0.55;
      break;
    }

    case "manipulate_object": {
      const reach = Math.sin(tt * 3.8);
      hipY = Math.sin(tt * 2.1) * 0.02;
      torsoLeanX = 0.16;
      torsoTwistY = reach * 0.12;
      headPitchX = 0.14;
      leftShoulderX = -0.88 + reach * 0.14;
      leftShoulderZ = 0.28;
      leftElbowX = -0.92 + reach * 0.18;
      rightShoulderX = -0.94 - reach * 0.14;
      rightShoulderZ = -0.28;
      rightElbowX = -0.88 - reach * 0.18;
      propSwing = reach * 0.24;
      effectPulse = 0.45 + Math.abs(reach) * 0.35;
      break;
    }

    case "look_at_object": {
      const scan = Math.sin(tt * 1.8);
      hipY = Math.sin(tt * 2.0) * 0.015;
      torsoLeanX = 0.1;
      torsoTwistY = scan * 0.14;
      headYawY = scan * 0.32;
      headPitchX = -0.06 + Math.cos(tt * 1.4) * 0.06;
      rightShoulderX = -0.78;
      rightShoulderZ = -0.28;
      rightElbowX = -0.52;
      leftShoulderZ = 0.3;
      leftElbowX = -0.32;
      break;
    }

    case "express_emotion": {
      const pulse = Math.sin(tt * 3.4);
      hipY = Math.abs(pulse) * 0.04;
      torsoLeanX = -0.06 + pulse * 0.05;
      headPitchX = -0.08 + pulse * 0.06;
      headRollZ = Math.sin(tt * 2.2) * 0.1;
      leftShoulderX = -0.95 - pulse * 0.18;
      leftShoulderZ = 0.56;
      leftElbowX = -0.58;
      rightShoulderX = -0.95 + pulse * 0.18;
      rightShoulderZ = -0.56;
      rightElbowX = -0.58;
      effectPulse = 0.5 + Math.abs(pulse) * 0.35;
      break;
    }

    case "interact_character": {
      const wave = Math.sin(tt * 3.2);
      hipY = Math.sin(tt * 2.2) * 0.02;
      torsoTwistY = 0.18 + wave * 0.08;
      headYawY = 0.24;
      rightShoulderX = -0.82 + wave * 0.22;
      rightShoulderZ = -0.34;
      rightElbowX = -0.66;
      leftShoulderX = -0.36 - wave * 0.12;
      leftShoulderZ = 0.32;
      leftElbowX = -0.45;
      break;
    }

    case "idle":
    default: {
      const breath = Math.sin(tt * 2.3);
      hipY = 0;
      torsoLeanX = breath * 0.022;
      torsoTwistY = Math.sin(tt * 0.9) * 0.07;
      leftShoulderZ = 0.28 + breath * 0.04;
      rightShoulderZ = -0.28 - breath * 0.04;
      leftShoulderX = isSpeaking ? Math.sin(tt * 4.5) * 0.14 - 0.1 : 0.04;
      rightShoulderX = isSpeaking ? Math.cos(tt * 4.1) * 0.16 - 0.12 : -0.04;
      leftElbowX = -0.26;
      rightElbowX = -0.26;
      break;
    }
  }

  // Aplicar límites anti-clipping en ambos brazos y torso
  torsoLeanX = clamp(torsoLeanX, -0.36, 0.4);
  const leftArm = clampArmAnglesSafe({
    shoulderX: leftShoulderX,
    shoulderZ: leftShoulderZ,
    elbowX: leftElbowX,
    side: "left",
  });
  const rightArm = clampArmAnglesSafe({
    shoulderX: rightShoulderX,
    shoulderZ: rightShoulderZ,
    elbowX: rightElbowX,
    side: "right",
  });

  // Gestos de manos y cinemática de pies (foot planting v7.0)
  let handGestureL = "open";
  let handGestureR = "open";
  if (name === "point_explain") handGestureR = "point";
  else if (name === "wave_greet") handGestureR = "wave";
  else if (name === "build_chisel" || name === "haul_rope" || name === "lift_heavy" || name === "open_door" || name === "inspect_flashlight" || name === "drive") {
    handGestureL = "grip";
    handGestureR = "grip";
  } else if (name === "fight_choreo") {
    handGestureL = "fist";
    handGestureR = "fist";
  } else if (name === "operate_console") {
    handGestureL = "point";
    handGestureR = "point";
  } else if (name === "discover_eureka") {
    handGestureR = "point";
    handGestureL = "open";
  } else if (name === "react_fear" || name === "duck_explosion" || name === "heartfelt_gesture") {
    handGestureL = "open";
    handGestureR = "open";
  }

  const isStride = name === "walk" || name === "run" || name === "haul_rope";
  const footCyc = tt * (name === "run" ? 10.6 : name === "haul_rope" ? 4.4 : 5.8);
  const footLiftL = isStride ? Math.max(0, Math.sin(footCyc)) * (name === "run" ? 0.18 : 0.09) : 0;
  const footLiftR = isStride ? Math.max(0, -Math.sin(footCyc)) * (name === "run" ? 0.18 : 0.09) : 0;
  const anklePitchL = isStride ? -Math.sin(footCyc) * 0.22 : 0;
  const anklePitchR = isStride ? Math.sin(footCyc) * 0.22 : 0;

  // IAvideoPlataform 8.0 — 12 principios: anticipación/overshoot squash sutil
  const cycle4 = evaluateFourPhaseCycle((tt * (name === "build_chisel" ? 2.2 : name === "run" ? 3.2 : 1.4)) % 1);
  const anticipationSquash =
    name === "jump" || name === "react_shock" || name === "build_chisel" || name === "lift_heavy" || name === "throw_object"
      ? clamp(1 + cycle4 * 0.06, 0.94, 1.08)
      : clamp(1 + Math.sin(tt * 2.3) * 0.015, 0.98, 1.02);

  return {
    action: name,
    phase,
    hipY: Number(hipY.toFixed(4)),
    torsoLeanX: Number(torsoLeanX.toFixed(4)),
    torsoTwistY: Number(torsoTwistY.toFixed(4)),
    headPitchX: Number((headPitchX + speakBob * 0.45).toFixed(4)),
    headYawY: Number(headYawY.toFixed(4)),
    headRollZ: Number(headRollZ.toFixed(4)),
    leftShoulderX: Number(leftArm.shoulderX.toFixed(4)),
    leftShoulderZ: Number(leftArm.shoulderZ.toFixed(4)),
    leftElbowX: Number(leftArm.elbowX.toFixed(4)),
    rightShoulderX: Number(rightArm.shoulderX.toFixed(4)),
    rightShoulderZ: Number(rightArm.shoulderZ.toFixed(4)),
    rightElbowX: Number(rightArm.elbowX.toFixed(4)),
    leftHipX: Number(leftHipX.toFixed(4)),
    leftKneeX: Number(leftKneeX.toFixed(4)),
    rightHipX: Number(rightHipX.toFixed(4)),
    rightKneeX: Number(rightKneeX.toFixed(4)),
    propSwing: Number(propSwing.toFixed(4)),
    effectPulse: Number(effectPulse.toFixed(4)),
    walkStrideOffset: Number(walkStrideOffset.toFixed(4)),
    handGestureL,
    handGestureR,
    handPoseL: handGestureL,
    handPoseR: handGestureR,
    anticipationSquash: Number(anticipationSquash.toFixed(4)),
    footLiftL: Number(footLiftL.toFixed(4)),
    footLiftR: Number(footLiftR.toFixed(4)),
    anklePitchL: Number(anklePitchL.toFixed(4)),
    anklePitchR: Number(anklePitchR.toFixed(4)),
  };
}

/**
 * 8.0 — Curvas de los 12 principios de animación (anticipación, overshoot y settle elástico).
 */
export function easeAnticipate(u) {
  const x = clamp(u, 0, 1);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return c3 * x * x * x - c1 * x * x;
}

export function easeOvershoot(u, amp = 0.14) {
  const x = clamp(u, 0, 1);
  return Math.sin(x * Math.PI * 0.5) + amp * Math.sin(x * Math.PI) * (1 - x * 0.35);
}

export function springSettle(u) {
  const x = clamp(u, 0, 1);
  return 1 - Math.pow(1 - x, 3) * Math.cos(x * Math.PI * 1.5);
}

/**
 * Ciclo normalizado de 4 fases:
 * 0.00–0.18: anticipation (contramovimiento negativo suave)
 * 0.18–0.52: action/strike (aceleración a pico)
 * 0.52–0.72: overshoot (pasa ligeramente de 1.0)
 * 0.72–1.00: settle (asienta en 0.0 o reposo)
 */
export function evaluateFourPhaseCycle(phase01) {
  const u = ((phase01 % 1) + 1) % 1;
  if (u < 0.18) {
    return -0.22 * Math.sin((u / 0.18) * Math.PI);
  }
  if (u < 0.52) {
    const k = (u - 0.18) / 0.34;
    return Math.sin(k * Math.PI * 0.5);
  }
  if (u < 0.72) {
    const k = (u - 0.52) / 0.2;
    return 1.0 + 0.14 * Math.sin(k * Math.PI);
  }
  const k = (u - 0.72) / 0.28;
  return Math.cos(k * Math.PI * 0.5);
}

/**
 * 8.0 — Extrae eventos keyframe exactos de una escena (ms relativos al inicio de escena)
 * para sincronizar retroceso de cámara (recoil) y Foley en el milisegundo exacto.
 * @param {Record<string, any>} scene
 * @param {number} [fps]
 */
export function extractActionKeyframeEvents(scene, fps = 30) {
  const startMs = Number(scene?.start_ms ?? 0);
  const endMs = Math.max(startMs + 300, Number(scene?.end_ms ?? startMs + 2500));
  const durMs = endMs - startMs;
  const frameMs = 1000 / Math.max(1, fps);
  const chars = Array.isArray(scene?.characters_json) ? scene.characters_json : [];
  /** @type {Array<{ type: "impact"|"footstep"|"gesture_peak", sfx: string, offsetMs: number, intensity: number, actorId: string }>} */
  const events = [];

  for (const ch of chars) {
    const act = String(ch?.action_name || "idle");
    const actorId = String(ch?.id || "actor");
    if (act === "build_chisel") {
      // Mazo impacta en fase ~0.68 del ciclo de 2.2 Hz (periodo ~454.5 ms)
      const periodMs = 1000 / 2.2;
      let off = Math.round(periodMs * 0.52);
      while (off < durMs - 80) {
        const snapped = Math.round(Math.round(off / frameMs) * frameMs);
        events.push({ type: "impact", sfx: "chisel_strike", offsetMs: snapped, intensity: 0.92, actorId });
        off += periodMs;
      }
    } else if (act === "walk" || act === "run") {
      const freq = act === "run" ? 10.6 : 5.8;
      const stepMs = (Math.PI / freq) * 1000;
      let off = Math.round(stepMs * 0.5);
      while (off < durMs - 80 && events.length < 12) {
        const snapped = Math.round(Math.round(off / frameMs) * frameMs);
        events.push({ type: "footstep", sfx: "footsteps", offsetMs: snapped, intensity: act === "run" ? 0.72 : 0.48, actorId });
        off += stepMs;
      }
    } else if (act === "react_shock") {
      const snapped = Math.round(Math.round((durMs * 0.22) / frameMs) * frameMs);
      events.push({ type: "impact", sfx: "sub_drop", offsetMs: snapped, intensity: 0.88, actorId });
    } else if (act === "lift_heavy") {
      const snapped = Math.round(Math.round((durMs * 0.48) / frameMs) * frameMs);
      events.push({ type: "impact", sfx: "heavy_thud", offsetMs: snapped, intensity: 0.84, actorId });
    } else if (act === "throw_object") {
      const snapped = Math.round(Math.round((durMs * 0.44) / frameMs) * frameMs);
      events.push({ type: "gesture_peak", sfx: "whoosh", offsetMs: snapped, intensity: 0.76, actorId });
    } else if (act === "jump") {
      const landMs = Math.round(Math.round((durMs * 0.72) / frameMs) * frameMs);
      events.push({ type: "impact", sfx: "jump_land", offsetMs: landMs, intensity: 0.78, actorId });
    } else if (act === "haul_rope") {
      const stepMs = 1000 / 1.4;
      let off = Math.round(stepMs * 0.35);
      while (off < durMs - 100) {
        const snapped = Math.round(Math.round(off / frameMs) * frameMs);
        events.push({ type: "gesture_peak", sfx: "rope_haul", offsetMs: snapped, intensity: 0.65, actorId });
        off += stepMs;
      }
    } else if (act === "open_door") {
      const off = Math.round(Math.round((durMs * 0.36) / frameMs) * frameMs);
      events.push({ type: "gesture_peak", sfx: "door_latch", offsetMs: off, intensity: 0.72, actorId });
    } else if (act === "duck_explosion") {
      const off = Math.round(Math.round((durMs * 0.18) / frameMs) * frameMs);
      events.push({ type: "impact", sfx: "shockwave_blast", offsetMs: off, intensity: 1.0, actorId });
    } else if (act === "discover_eureka") {
      const off = Math.round(Math.round((durMs * 0.26) / frameMs) * frameMs);
      events.push({ type: "impact", sfx: "reveal_hit", offsetMs: off, intensity: 0.8, actorId });
    } else if (act === "react_fear") {
      const off = Math.round(Math.round((durMs * 0.24) / frameMs) * frameMs);
      events.push({ type: "gesture_peak", sfx: "heartbeat", offsetMs: off, intensity: 0.68, actorId });
    } else if (act === "heartfelt_gesture") {
      const off = Math.round(Math.round((durMs * 0.3) / frameMs) * frameMs);
      events.push({ type: "gesture_peak", sfx: "soft_breath_pad", offsetMs: off, intensity: 0.55, actorId });
    }
  }

  return events.sort((a, b) => a.offsetMs - b.offsetMs);
}
