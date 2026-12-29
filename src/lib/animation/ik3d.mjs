/**
 * IAvideoPlataform 7.0 — Analytical 3D IK, Foot Planting, Pose Blending, Look-At & Secondary Motion.
 * 100% puro, determinista (cero Math.random), costo $0.00.
 */

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(t) {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
}

function v3Sub(a, b) {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

function v3Add(a, b) {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

function v3Scale(a, s) {
  return { x: a.x * s, y: a.y * s, z: a.z * s };
}

function v3Dot(a, b) {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

function v3Cross(a, b) {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

function v3Len(a) {
  return Math.hypot(a.x, a.y, a.z);
}

function v3Norm(a, fallback = { x: 0, y: -1, z: 0 }) {
  const l = v3Len(a);
  if (l < 1e-6) return { ...fallback };
  return { x: a.x / l, y: a.y / l, z: a.z / l };
}

/**
 * Resuelve cinemática inversa analítica de 2 huesos en 3D (ley de cosenos + plano pole vector).
 * Garantiza conservación exacta de `upperLen` y `lowerLen` sin deformación de extremidades.
 *
 * @param {{
 *   root: { x: number, y: number, z: number },
 *   target: { x: number, y: number, z: number },
 *   upperLen: number,
 *   lowerLen: number,
 *   poleDir?: { x: number, y: number, z: number },
 * }} input
 */
export function solveTwoBoneIK3D({
  root,
  target,
  upperLen,
  lowerLen,
  poleDir = { x: 0, y: 0, z: 1 },
}) {
  const toTarget = v3Sub(target, root);
  const rawDist = v3Len(toTarget);
  const minDist = Math.abs(upperLen - lowerLen) + 1e-4;
  const maxDist = upperLen + lowerLen - 1e-4;
  const d = clamp(rawDist, minDist, maxDist);

  const forward = v3Norm(toTarget, { x: 0, y: -1, z: 0 });
  // Proyectar poleDir ortogonalmente respecto al eje root->target
  const poleProj = v3Sub(poleDir, v3Scale(forward, v3Dot(poleDir, forward)));
  let bendAxis = v3Norm(poleProj, { x: 0, y: 0, z: 1 });
  if (v3Len(poleProj) < 1e-4) {
    const ortho = Math.abs(forward.y) < 0.9 ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 };
    bendAxis = v3Norm(v3Cross(forward, ortho), { x: 0, y: 0, z: 1 });
  }

  const cosAngle = clamp(
    (upperLen * upperLen + d * d - lowerLen * lowerLen) / (2 * upperLen * d),
    -1,
    1
  );
  const sinAngle = Math.sqrt(Math.max(0, 1 - cosAngle * cosAngle));

  const joint = v3Add(
    root,
    v3Add(v3Scale(forward, upperLen * cosAngle), v3Scale(bendAxis, upperLen * sinAngle))
  );

  const clampedTarget = v3Add(root, v3Scale(forward, d));
  const lowerDir = v3Norm(v3Sub(clampedTarget, joint), forward);
  const end = v3Add(joint, v3Scale(lowerDir, lowerLen));

  return {
    root: { ...root },
    joint,
    end,
    upperLength: v3Len(v3Sub(joint, root)),
    lowerLength: v3Len(v3Sub(end, joint)),
    reachable: rawDist <= upperLen + lowerLen + 1e-3,
  };
}

/**
 * Calcula fase de zancada con apoyo real de pie (`stance`) y elevación (`swing`)
 * para eliminar deslizamiento en locomoción 3D (`walk`, `run`, `haul_rope`).
 *
 * @param {{ action?: string, t?: number, phaseOffset?: number, speed?: number }} params
 */
export function computeFootPlanting3D({
  action = "idle",
  t = 0,
  phaseOffset = 0,
  speed = 1.0,
}) {
  if (action !== "walk" && action !== "run" && action !== "haul_rope") {
    return {
      leftPlanted: true,
      rightPlanted: true,
      leftLift: 0,
      rightLift: 0,
      anklePitchL: 0,
      anklePitchR: 0,
      stridePhase: phaseOffset,
      hipBobY: 0,
    };
  }

  const freq = action === "run" ? 10.6 : action === "haul_rope" ? 4.4 : 5.8;
  const cyc = (Number(t) || 0) * freq * Math.max(0.25, speed) + (Number(phaseOffset) || 0);
  const normL = ((cyc / Math.PI) % 2 + 2) % 2; // 0..1 stance, 1..2 swing
  const normR = (normL + 1) % 2;

  const evalSide = (norm) => {
    if (norm <= 1) {
      return { planted: true, lift: 0, anklePitch: (norm - 0.5) * 0.14 };
    }
    const swingU = norm - 1;
    const liftAmp = action === "run" ? 0.22 : action === "haul_rope" ? 0.06 : 0.12;
    return {
      planted: false,
      lift: Math.sin(swingU * Math.PI) * liftAmp,
      anklePitch: -Math.sin(swingU * Math.PI) * (action === "run" ? 0.42 : 0.24),
    };
  };

  const l = evalSide(normL);
  const r = evalSide(normR);
  const bobAmp = action === "run" ? 0.075 : action === "haul_rope" ? 0.025 : 0.036;

  return {
    leftPlanted: l.planted,
    rightPlanted: r.planted,
    leftLift: Number(l.lift.toFixed(4)),
    rightLift: Number(r.lift.toFixed(4)),
    anklePitchL: Number(l.anklePitch.toFixed(4)),
    anklePitchR: Number(r.anklePitch.toFixed(4)),
    stridePhase: Number(cyc.toFixed(4)),
    hipBobY: Number((Math.abs(Math.sin(cyc)) * bobAmp).toFixed(4)),
  };
}

const NUMERIC_POSE_KEYS = [
  "hipY",
  "torsoLeanX",
  "torsoTwistY",
  "headPitchX",
  "headYawY",
  "headRollZ",
  "leftShoulderX",
  "leftShoulderZ",
  "leftElbowX",
  "rightShoulderX",
  "rightShoulderZ",
  "rightElbowX",
  "leftHipX",
  "leftKneeX",
  "rightHipX",
  "rightKneeX",
  "propSwing",
  "effectPulse",
  "walkStrideOffset",
  "footLiftL",
  "footLiftR",
  "anklePitchL",
  "anklePitchR",
];

/**
 * Interpola suavemente (smoothstep) entre una pose previa y una pose nueva
 * para transiciones naturales entre escenas o segmentos de `action_sequence`.
 *
 * @param {Record<string, any> | null | undefined} prevPose
 * @param {Record<string, any>} nextPose
 * @param {number} alpha
 */
export function blendActionPoses3D(prevPose, nextPose, alpha = 1) {
  if (!prevPose || alpha >= 0.999) return nextPose;
  const w = smoothstep(alpha);
  if (w <= 0.001) return prevPose;

  const out = { ...nextPose };
  for (const key of NUMERIC_POSE_KEYS) {
    if (typeof prevPose[key] === "number" && typeof nextPose[key] === "number") {
      out[key] = Number(lerp(prevPose[key], nextPose[key], w).toFixed(4));
    }
  }
  out.handGestureL = w >= 0.45 ? nextPose.handGestureL : prevPose.handGestureL;
  out.handGestureR = w >= 0.45 ? nextPose.handGestureR : prevPose.handGestureR;
  return out;
}

/**
 * Calcula ángulos de cabeza y mirada ocular acotados anatómicamente hacia un objetivo 3D
 * (otro personaje hablando, un prop protagonista o la cámara).
 *
 * @param {{
 *   actorPos: [number, number, number],
 *   actorFacingRad?: number,
 *   targetPos: [number, number, number] | null | undefined,
 *   headHeight?: number,
 * }} input
 */
export function computeLookAtTarget3D({
  actorPos,
  actorFacingRad = 0,
  targetPos,
  headHeight = 1.65,
}) {
  if (!targetPos) {
    return { headYaw: 0, headPitch: 0, gazeX: 0, gazeY: 0 };
  }
  const dx = Number(targetPos[0] ?? 0) - Number(actorPos[0] ?? 0);
  const dy = Number(targetPos[1] ?? headHeight) - (Number(actorPos[1] ?? 0) + headHeight);
  const dz = Number(targetPos[2] ?? 0) - Number(actorPos[2] ?? 0);
  const horiz = Math.hypot(dx, dz);
  if (horiz < 0.08 && Math.abs(dy) < 0.05) {
    return { headYaw: 0, headPitch: 0, gazeX: 0, gazeY: 0 };
  }

  const worldYaw = Math.atan2(dx, dz);
  let relYaw = worldYaw - actorFacingRad;
  while (relYaw > Math.PI) relYaw -= Math.PI * 2;
  while (relYaw < -Math.PI) relYaw += Math.PI * 2;

  const relPitch = -Math.atan2(dy, Math.max(0.25, horiz));
  const headYaw = clamp(relYaw * 0.55, -0.52, 0.52);
  const headPitch = clamp(relPitch * 0.45, -0.28, 0.28);
  const gazeX = clamp((relYaw - headYaw) * 1.4, -1, 1);
  const gazeY = clamp(-(relPitch - headPitch) * 1.8, -1, 1);

  return {
    headYaw: Number(headYaw.toFixed(4)),
    headPitch: Number(headPitch.toFixed(4)),
    gazeX: Number(gazeX.toFixed(3)),
    gazeY: Number(gazeY.toFixed(3)),
  };
}

/**
 * Movimiento secundario determinista por inercia para cabello/coleta, gabardina/túnica y squash/stretch.
 *
 * @param {{ t?: number, velocityX?: number, hipBob?: number, action?: string, seed?: number }} params
 */
export function computeSecondaryMotion3D({
  t = 0,
  velocityX = 0,
  hipBob = 0,
  action = "idle",
  seed = 0,
}) {
  const tt = Number(t) || 0;
  const s = Number(seed) || 0;
  const energy =
    action === "run" || action === "laugh_comedy" || action === "fight_choreo"
      ? 1.5
      : action === "walk" || action === "jump" || action === "wave_greet"
        ? 1.15
        : 0.65;

  const hairLagX = clamp(hipBob * 2.2 + Math.sin(tt * 3.8 + s) * 0.08 * energy, -0.35, 0.35);
  const hairLagZ = clamp(-velocityX * 0.14 + Math.cos(tt * 3.1 + s) * 0.06 * energy, -0.32, 0.32);
  const coatSwayX = clamp(hipBob * 1.6 + Math.sin(tt * 2.6 + s * 0.7) * 0.05 * energy, -0.22, 0.22);
  const coatSwayZ = clamp(-velocityX * 0.09 + Math.cos(tt * 2.4 + s) * 0.035 * energy, -0.18, 0.18);

  let squashX = 1;
  let squashY = 1;
  if (action === "jump" || action === "fall") {
    squashY = clamp(1 + hipBob * 0.22, 0.9, 1.12);
    squashX = Number((1 / Math.sqrt(squashY)).toFixed(4));
  } else if (action === "laugh_comedy") {
    squashY = 1 + Math.abs(Math.sin(tt * 9.5)) * 0.04;
    squashX = Number((1 / Math.sqrt(squashY)).toFixed(4));
  }

  return {
    hairLagX: Number(hairLagX.toFixed(4)),
    hairLagZ: Number(hairLagZ.toFixed(4)),
    coatSwayX: Number(coatSwayX.toFixed(4)),
    coatSwayZ: Number(coatSwayZ.toFixed(4)),
    squashX,
    squashY: Number(squashY.toFixed(4)),
  };
}
