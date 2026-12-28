/**
 * Action Engine 3D — Cinemática procedural determinista de 17 acciones narrativas.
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
  "inspect_flashlight",
  "open_door",
  "react_shock",
];

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function smooth(p) {
  const x = clamp01(p);
  return x * x * (3 - 2 * x);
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
  const speakBob = isSpeaking ? Math.abs(Math.sin(tt * 9.2)) * 0.045 : 0;

  let hipY = 0;
  let torsoLeanX = 0;
  let torsoTwistY = 0;
  let headPitchX = 0;
  let headYawY = Math.sin(tt * 1.1) * 0.09 + (facingDeg * 0.002);
  let headRollZ = 0;
  let leftShoulderX = 0;
  let leftShoulderZ = 0.16;
  let leftElbowX = -0.18;
  let rightShoulderX = 0;
  let rightShoulderZ = -0.16;
  let rightElbowX = -0.18;
  let leftHipX = 0;
  let leftKneeX = 0;
  let rightHipX = 0;
  let rightKneeX = 0;
  let propSwing = 0;
  let effectPulse = 0;
  let walkStrideOffset = 0;
  let phase = p < 0.22 ? "start" : p < 0.78 ? "develop" : "end";

  switch (name) {
    case "walk": {
      const cyc = tt * 5.8;
      const s = Math.sin(cyc);
      hipY = Math.abs(s) * 0.075;
      torsoLeanX = 0.08;
      torsoTwistY = s * 0.16;
      leftHipX = s * 0.56;
      leftKneeX = Math.max(0, -Math.cos(cyc)) * 0.58;
      rightHipX = -s * 0.56;
      rightKneeX = Math.max(0, Math.cos(cyc)) * 0.58;
      leftShoulderX = -s * 0.48;
      leftElbowX = -0.35;
      rightShoulderX = s * 0.48;
      rightElbowX = -0.35;
      walkStrideOffset = s;
      break;
    }

    case "run": {
      const cyc = tt * 10.6;
      const s = Math.sin(cyc);
      hipY = Math.abs(s) * 0.16;
      torsoLeanX = 0.26;
      torsoTwistY = s * 0.28;
      leftHipX = s * 0.88;
      leftKneeX = Math.max(0.1, -Math.cos(cyc) * 0.92);
      rightHipX = -s * 0.88;
      rightKneeX = Math.max(0.1, Math.cos(cyc) * 0.92);
      leftShoulderX = -s * 0.95;
      leftElbowX = -1.15;
      rightShoulderX = s * 0.95;
      rightElbowX = -1.15;
      headPitchX = -0.14;
      effectPulse = 0.5 + Math.abs(s) * 0.5;
      walkStrideOffset = s * 1.4;
      break;
    }

    case "jump": {
      if (p < 0.22) {
        const c = smooth(p / 0.22);
        hipY = -0.22 * c;
        torsoLeanX = 0.28 * c;
        leftHipX = -0.58 * c;
        leftKneeX = 0.95 * c;
        rightHipX = -0.58 * c;
        rightKneeX = 0.95 * c;
        leftShoulderX = 0.55 * c;
        rightShoulderX = 0.55 * c;
      } else if (p < 0.78) {
        const u = (p - 0.22) / 0.56;
        hipY = 4 * u * (1 - u) * 0.95;
        torsoLeanX = -0.12;
        leftShoulderZ = 1.95;
        rightShoulderZ = -1.95;
        leftShoulderX = -0.6;
        rightShoulderX = -0.6;
        leftHipX = -0.45 * (1 - u) + 0.2 * u;
        leftKneeX = 0.75 * (1 - u * 0.6);
        rightHipX = 0.25 - u * 0.5;
        rightKneeX = 0.45;
        effectPulse = 1 - Math.abs(u - 0.5) * 2;
      } else {
        const l = smooth((p - 0.78) / 0.22);
        hipY = -0.18 * (1 - l);
        torsoLeanX = 0.22 * (1 - l);
        leftHipX = -0.45 * (1 - l);
        leftKneeX = 0.78 * (1 - l);
        rightHipX = -0.45 * (1 - l);
        rightKneeX = 0.78 * (1 - l);
      }
      break;
    }

    case "sit": {
      hipY = -0.42;
      torsoLeanX = 0.06 + Math.sin(tt * 2.1) * 0.03;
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
        hipY = -0.34 * sq;
        torsoLeanX = 0.55 * sq;
        leftHipX = -0.82 * sq;
        leftKneeX = 1.15 * sq;
        rightHipX = -0.82 * sq;
        rightKneeX = 1.15 * sq;
        leftShoulderX = -0.95 * sq;
        rightShoulderX = -0.95 * sq;
        leftElbowX = -0.35;
        rightElbowX = -0.35;
      } else if (p < 0.72) {
        const rise = smooth((p - 0.28) / 0.44);
        hipY = -0.34 * (1 - rise) + Math.sin(tt * 10) * 0.015;
        torsoLeanX = 0.55 * (1 - rise) - 0.14 * rise;
        leftHipX = -0.82 * (1 - rise);
        leftKneeX = 1.15 * (1 - rise);
        rightHipX = -0.82 * (1 - rise);
        rightKneeX = 1.15 * (1 - rise);
        leftShoulderX = -0.95 - rise * 1.15;
        rightShoulderX = -0.95 - rise * 1.15;
        leftShoulderZ = 0.28;
        rightShoulderZ = -0.28;
        leftElbowX = -0.48 + rise * 0.2;
        rightElbowX = -0.48 + rise * 0.2;
        effectPulse = rise;
      } else {
        const hold = Math.sin(tt * 6) * 0.03;
        torsoLeanX = -0.15 + hold;
        leftShoulderX = -2.1 + hold;
        rightShoulderX = -2.1 + hold;
        leftShoulderZ = 0.3;
        rightShoulderZ = -0.3;
        leftElbowX = -0.32;
        rightElbowX = -0.32;
        effectPulse = 0.85;
      }
      break;
    }

    case "throw_object": {
      if (p < 0.36) {
        const wind = smooth(p / 0.36);
        torsoTwistY = -0.58 * wind;
        torsoLeanX = -0.14 * wind;
        rightShoulderX = 0.65 * wind;
        rightShoulderZ = -0.75 * wind;
        rightElbowX = -0.9 * wind;
        leftShoulderX = -0.4 * wind;
        leftHipX = -0.22 * wind;
        rightHipX = 0.26 * wind;
      } else if (p < 0.62) {
        const whip = smooth((p - 0.36) / 0.26);
        torsoTwistY = -0.58 + 1.25 * whip;
        torsoLeanX = -0.14 + 0.42 * whip;
        rightShoulderX = 0.65 - 2.35 * whip;
        rightShoulderZ = -0.35;
        rightElbowX = -0.9 * (1 - whip);
        leftShoulderX = -0.4 + 0.65 * whip;
        propSwing = whip;
        effectPulse = whip;
      } else {
        const follow = smooth((p - 0.62) / 0.38);
        torsoTwistY = 0.67 * (1 - follow * 0.6);
        torsoLeanX = 0.28 * (1 - follow * 0.5);
        rightShoulderX = -1.7 + 0.75 * follow;
        rightElbowX = -0.22;
        effectPulse = 1 - follow;
      }
      break;
    }

    case "build_chisel": {
      const strikeCycle = Math.sin(tt * 7.2);
      const hit = Math.max(0, strikeCycle);
      torsoLeanX = 0.22 + hit * 0.14;
      torsoTwistY = -0.18 + hit * 0.22;
      headPitchX = 0.25;
      // Mano izquierda sostiene cincel firme hacia adelante
      leftShoulderX = -0.95;
      leftShoulderZ = 0.26;
      leftElbowX = -0.55;
      // Mano derecha golpea con mazo cíclicamente
      rightShoulderX = -1.95 + hit * 1.15;
      rightShoulderZ = -0.22;
      rightElbowX = -0.75 + hit * 0.45;
      leftHipX = -0.22;
      leftKneeX = 0.28;
      rightHipX = 0.18;
      rightKneeX = 0.12;
      propSwing = strikeCycle;
      effectPulse = hit > 0.75 ? 1 : 0.1;
      break;
    }

    case "haul_rope": {
      const tug = Math.sin(tt * 4.4);
      const pull = Math.max(0, tug);
      hipY = -0.14 - pull * 0.08;
      torsoLeanX = -0.34 - pull * 0.18;
      torsoTwistY = 0.12;
      leftShoulderX = -1.15 - pull * 0.25;
      leftShoulderZ = 0.22;
      leftElbowX = -0.45 + pull * 0.2;
      rightShoulderX = -1.08 - pull * 0.25;
      rightShoulderZ = -0.22;
      rightElbowX = -0.5 + pull * 0.2;
      leftHipX = -0.55;
      leftKneeX = 0.42;
      rightHipX = 0.36;
      rightKneeX = 0.28;
      propSwing = tug;
      effectPulse = pull;
      walkStrideOffset = tug * 0.3;
      break;
    }

    case "drive": {
      const steer = Math.sin(tt * 2.6) * 0.28;
      hipY = -0.36;
      torsoLeanX = 0.08;
      leftHipX = -1.25;
      leftKneeX = 1.25;
      rightHipX = -1.25;
      rightKneeX = 1.25;
      leftShoulderX = -0.92;
      leftShoulderZ = 0.25 + steer * 0.3;
      leftElbowX = -0.55;
      rightShoulderX = -0.92;
      rightShoulderZ = -0.25 + steer * 0.3;
      rightElbowX = -0.55;
      propSwing = steer;
      break;
    }

    case "fall": {
      const f = smooth(p / 0.65);
      hipY = -0.55 * f;
      torsoLeanX = -0.18 + 1.15 * f;
      torsoTwistY = 0.3 * f;
      leftShoulderZ = 2.1 * (1 - f * 0.3);
      rightShoulderZ = -2.1 * (1 - f * 0.3);
      leftShoulderX = -0.9 * (1 - f) - 0.3 * f;
      rightShoulderX = -0.9 * (1 - f) - 0.3 * f;
      leftHipX = 0.35 * f;
      leftKneeX = 0.55 * f;
      rightHipX = -0.4 * f;
      rightKneeX = 0.45 * f;
      headRollZ = 0.32 * f;
      effectPulse = p > 0.62 && p < 0.85 ? 1 : 0;
      break;
    }

    case "fight_choreo": {
      const combo = (tt * 1.9) % 2;
      torsoTwistY = combo < 1 ? 0.55 * Math.sin(combo * Math.PI) : -0.55 * Math.sin((combo - 1) * Math.PI);
      torsoLeanX = 0.2;
      hipY = -0.12 + Math.abs(Math.sin(tt * 6)) * 0.05;
      leftHipX = -0.35;
      leftKneeX = 0.4;
      rightHipX = 0.3;
      rightKneeX = 0.3;
      if (combo < 1) {
        rightShoulderX = -1.48 * Math.sin(combo * Math.PI) - 0.3;
        rightElbowX = -0.25;
        leftShoulderX = -0.95;
        leftElbowX = -1.15;
      } else {
        leftShoulderX = -1.48 * Math.sin((combo - 1) * Math.PI) - 0.3;
        leftElbowX = -0.25;
        rightShoulderX = -0.95;
        rightElbowX = -1.15;
      }
      propSwing = Math.sin(tt * 7);
      effectPulse = Math.abs(Math.sin(tt * 5));
      break;
    }

    case "point_explain": {
      const g = Math.sin(tt * 3.2);
      torsoTwistY = -0.18 + g * 0.08;
      torsoLeanX = 0.06;
      rightShoulderX = -1.15 + g * 0.16;
      rightShoulderZ = -0.68;
      rightElbowX = -0.22;
      leftShoulderX = -0.22 + Math.cos(tt * 2.8) * 0.14;
      leftShoulderZ = 0.34;
      leftElbowX = -0.65;
      headYawY = -0.22 + Math.sin(tt * 1.8) * 0.12;
      headPitchX = -0.04;
      effectPulse = 0.45 + 0.35 * Math.abs(g);
      break;
    }

    case "converse": {
      const talk = Math.sin(tt * 5.0);
      torsoTwistY = Math.sin(tt * 1.4) * 0.16;
      torsoLeanX = 0.04;
      leftShoulderX = -0.52 + talk * 0.24;
      leftShoulderZ = 0.32;
      leftElbowX = -0.82;
      rightShoulderX = -0.44 - talk * 0.22;
      rightShoulderZ = -0.32;
      rightElbowX = -0.78;
      headPitchX = isSpeaking ? Math.sin(tt * 7.0) * 0.07 : Math.sin(tt * 2.2) * 0.05;
      headYawY = Math.sin(tt * 1.5) * 0.12;
      break;
    }

    case "inspect_flashlight": {
      const sweep = Math.sin(tt * 2.2);
      torsoLeanX = 0.28;
      torsoTwistY = sweep * 0.36;
      headYawY = sweep * 0.42;
      headPitchX = 0.14;
      rightShoulderX = -1.32 + Math.cos(tt * 2.2) * 0.14;
      rightShoulderZ = -0.25 + sweep * 0.35;
      rightElbowX = -0.3;
      leftShoulderX = -0.35;
      leftElbowX = -0.7;
      leftHipX = -0.25;
      leftKneeX = 0.3;
      rightHipX = 0.22;
      rightKneeX = 0.18;
      propSwing = sweep;
      effectPulse = 0.75 + Math.sin(tt * 9) * 0.1;
      break;
    }

    case "open_door": {
      const reach = smooth(Math.min(1, p / 0.35));
      const pull = smooth(Math.max(0, (p - 0.35) / 0.5));
      torsoLeanX = 0.22 * reach - 0.28 * pull;
      torsoTwistY = -0.25 * pull;
      rightShoulderX = -1.35 * reach + 0.45 * pull;
      rightShoulderZ = -0.2;
      rightElbowX = -0.25 - 0.65 * pull;
      leftShoulderX = -0.35;
      leftElbowX = -0.6;
      propSwing = pull;
      effectPulse = pull;
      break;
    }

    case "react_shock": {
      const recoil = envelope;
      hipY = -0.06 * recoil + Math.abs(Math.sin(tt * 6)) * 0.03;
      torsoLeanX = -0.26 * recoil;
      headPitchX = -0.14 * recoil;
      leftShoulderZ = 2.05 * recoil + 0.25;
      rightShoulderZ = -2.05 * recoil - 0.25;
      leftShoulderX = -0.65 * recoil;
      rightShoulderX = -0.65 * recoil;
      leftElbowX = -0.55;
      rightElbowX = -0.55;
      leftHipX = 0.15 * recoil;
      rightHipX = -0.18 * recoil;
      effectPulse = recoil;
      break;
    }

    case "idle":
    default: {
      const breath = Math.sin(tt * 2.3);
      hipY = 0;
      torsoLeanX = breath * 0.025;
      torsoTwistY = Math.sin(tt * 0.9) * 0.08;
      leftShoulderZ = 0.22 + breath * 0.04;
      rightShoulderZ = -0.22 - breath * 0.04;
      leftShoulderX = isSpeaking ? Math.sin(tt * 4.5) * 0.15 - 0.12 : 0.04;
      rightShoulderX = isSpeaking ? Math.cos(tt * 4.1) * 0.18 - 0.14 : -0.04;
      leftElbowX = -0.26;
      rightElbowX = -0.26;
      break;
    }
  }

  return {
    action: name,
    phase,
    hipY: Number(hipY.toFixed(4)),
    torsoLeanX: Number(torsoLeanX.toFixed(4)),
    torsoTwistY: Number(torsoTwistY.toFixed(4)),
    headPitchX: Number((headPitchX + speakBob * 0.5).toFixed(4)),
    headYawY: Number(headYawY.toFixed(4)),
    headRollZ: Number(headRollZ.toFixed(4)),
    leftShoulderX: Number(leftShoulderX.toFixed(4)),
    leftShoulderZ: Number(leftShoulderZ.toFixed(4)),
    leftElbowX: Number(leftElbowX.toFixed(4)),
    rightShoulderX: Number(rightShoulderX.toFixed(4)),
    rightShoulderZ: Number(rightShoulderZ.toFixed(4)),
    rightElbowX: Number(rightElbowX.toFixed(4)),
    leftHipX: Number(leftHipX.toFixed(4)),
    leftKneeX: Number(leftKneeX.toFixed(4)),
    rightHipX: Number(rightHipX.toFixed(4)),
    rightKneeX: Number(rightKneeX.toFixed(4)),
    propSwing: Number(propSwing.toFixed(4)),
    effectPulse: Number(effectPulse.toFixed(4)),
    walkStrideOffset: Number(walkStrideOffset.toFixed(4)),
  };
}
