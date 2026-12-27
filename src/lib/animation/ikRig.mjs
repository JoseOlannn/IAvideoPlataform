/**
 * IAvideoPlataform Motor 5.0 — Hito 1: Character Animation Engine (IK + Foot Planting + Secondary Motion).
 * 100% puro, determinista (cero Math.random) y reproducible frame a frame.
 */

export const RIG_SPACE = {
  width: 260,
  height: 400,
  centerX: 130,
  groundY: 368,
  hipLeft: { x: 116, y: 274 },
  hipRight: { x: 144, y: 274 },
  shoulderLeft: { x: 94, y: 186 },
  shoulderRight: { x: 166, y: 186 },
  upperLegLen: 50,
  lowerLegLen: 48,
  upperArmLen: 46,
  lowerArmLen: 44,
};

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function easeInOutCubic(t) {
  const c = clamp(t, 0, 1);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

function hashSeed(input) {
  const s = String(input || "char");
  let h = 0;
  for (let i = 0; i < s.length; i += 1) {
    h = (h * 31 + s.charCodeAt(i)) % 997;
  }
  return h;
}

/**
 * Resuelve cinemática inversa analítica de 2 huesos (ley de cosenos).
 * Garantiza longitudes de hueso exactas (cero deformación de extremidades).
 */
export function solveTwoBoneIK({
  root,
  target,
  upperLen,
  lowerLen,
  bendDir = 1,
}) {
  const dx = target.x - root.x;
  const dy = target.y - root.y;
  const rawDist = Math.hypot(dx, dy);
  const minDist = Math.abs(upperLen - lowerLen) + 0.05;
  const maxDist = upperLen + lowerLen - 0.05;
  const d = clamp(rawDist, minDist, maxDist);

  const baseAngle = rawDist > 1e-5 ? Math.atan2(dy, dx) : Math.PI / 2;
  const cosShoulder = clamp(
    (upperLen * upperLen + d * d - lowerLen * lowerLen) / (2 * upperLen * d),
    -1,
    1
  );
  const offsetAngle = Math.acos(cosShoulder) * (bendDir >= 0 ? 1 : -1);
  const jointAngle = baseAngle + offsetAngle;

  const joint = {
    x: root.x + Math.cos(jointAngle) * upperLen,
    y: root.y + Math.sin(jointAngle) * upperLen,
  };

  // Extremo exacto a distancia lowerLen desde la articulación hacia el objetivo proyectado
  const projEndX = rawDist > 1e-5 ? root.x + (dx / rawDist) * d : root.x;
  const projEndY = rawDist > 1e-5 ? root.y + (dy / rawDist) * d : root.y + d;
  const jdx = projEndX - joint.x;
  const jdy = projEndY - joint.y;
  const jd = Math.hypot(jdx, jdy);
  const end =
    jd > 1e-5
      ? {
          x: joint.x + (jdx / jd) * lowerLen,
          y: joint.y + (jdy / jd) * lowerLen,
        }
      : {
          x: joint.x,
          y: joint.y + lowerLen,
        };

  return {
    root: { x: root.x, y: root.y },
    joint,
    end,
    upperLength: Math.hypot(joint.x - root.x, joint.y - root.y),
    lowerLength: Math.hypot(end.x - joint.x, end.y - joint.y),
  };
}

function resolveCoord(val, totalPx) {
  if (val === undefined || val === null) return undefined;
  return val <= 100 ? (val / 100) * totalPx : val;
}

/**
 * Evalúa la línea de tiempo de acciones del personaje (`action_sequence`)
 * con transiciones suaves (`blendWeight`) de 6–8 frames entre estados.
 */
export function evaluateActionTimeline(
  character,
  sceneFrame,
  sceneDurationFrames,
  fps = 30
) {
  const durationMs = Math.max(100, (sceneDurationFrames / fps) * 1000);
  const currentMs = (sceneFrame / fps) * 1000;
  const seq = Array.isArray(character?.action_sequence)
    ? character.action_sequence
    : [];

  if (seq.length === 0) {
    return {
      pose: character?.pose || "idle",
      prevPose: character?.pose || "idle",
      blendWeight: 1,
      segmentStartFrame: 0,
      segmentEndFrame: Math.max(1, sceneDurationFrames),
      segmentProgress: clamp(sceneFrame / Math.max(1, sceneDurationFrames), 0, 1),
      moveFromX: character?.x,
      moveToX: character?.move_to_x ?? character?.x,
      moveFromY: character?.y,
      moveToY: character?.move_to_y ?? character?.y,
      jumpHeight: character?.pose === "jumping" ? 130 : 0,
      activeSegment: null,
    };
  }

  const ordered = [...seq].sort((a, b) => (a.from_ms ?? 0) - (b.from_ms ?? 0));
  let activeIdx = ordered.findIndex(
    (seg) => currentMs >= (seg.from_ms ?? 0) && currentMs <= (seg.to_ms ?? durationMs)
  );
  if (activeIdx === -1) {
    activeIdx = currentMs < (ordered[0].from_ms ?? 0) ? 0 : ordered.length - 1;
  }

  const seg = ordered[activeIdx];
  const prevSeg = activeIdx > 0 ? ordered[activeIdx - 1] : seg;

  const segFromMs = Number(seg.from_ms ?? 0);
  const segToMs = Math.max(segFromMs + 100, Number(seg.to_ms ?? durationMs));
  const segStartFrame = Math.round((segFromMs / 1000) * fps);
  const segEndFrame = Math.max(segStartFrame + 1, Math.round((segToMs / 1000) * fps));
  const segProgress = clamp((currentMs - segFromMs) / (segToMs - segFromMs), 0, 1);

  const transitionFrames = Number(seg.transition_frames ?? 7);
  const framesIntoSeg = Math.max(0, sceneFrame - segStartFrame);
  const blendWeight =
    activeIdx === 0
      ? 1
      : clamp(framesIntoSeg / Math.max(1, transitionFrames), 0, 1);

  // Acumular posición inicial de cada segmento para evitar teletransportaciones
  let curX = Number(character?.x ?? 50);
  let curY = Number(character?.y ?? 76);
  for (let i = 0; i < activeIdx; i += 1) {
    if (ordered[i].move_to_x !== undefined) curX = Number(ordered[i].move_to_x);
    if (ordered[i].move_to_y !== undefined) curY = Number(ordered[i].move_to_y);
  }

  return {
    pose: seg.pose || character?.pose || "idle",
    prevPose: prevSeg.pose || character?.pose || "idle",
    blendWeight: easeInOutCubic(blendWeight),
    segmentStartFrame: segStartFrame,
    segmentEndFrame: segEndFrame,
    segmentProgress: segProgress,
    moveFromX: curX,
    moveToX: seg.move_to_x !== undefined ? Number(seg.move_to_x) : curX,
    moveFromY: curY,
    moveToY: seg.move_to_y !== undefined ? Number(seg.move_to_y) : curY,
    jumpHeight: Number(seg.jump_height ?? (seg.pose === "jumping" ? 135 : 0)),
    activeSegment: seg,
  };
}

/**
 * Calcula locomoción con **foot planting real** basado en distancia recorrida.
 * Durante stance (fase de apoyo), el pie se desplaza en sentido opuesto a `vx`
 * en espacio local para quedar clavado en coordenadas de mundo (slip ≈ 0 px).
 */
export function computeLocomotionState({
  startX,
  startY,
  endX,
  endY,
  pose,
  frame,
  durationFrames,
  fps = 30,
  jumpHeight = 130,
  initialPhase = 0,
  facingSign = 1,
  motionProfile = null,
}) {
  const safeDur = Math.max(1, durationFrames);
  const t = clamp(frame / safeDur, 0, 1);
  const dt = 1 / Math.max(1, fps);

  const dxTotal = endX - startX;
  const dyTotal = endY - startY;
  const isMovingPose = pose === "walking" || pose === "running" || pose === "jumping" || pose === "falling";

  // Curva de aceleración/desaceleración suave solo cuando se desplaza desde parado
  const moveEased =
    pose === "running"
      ? t < 0.14
        ? (t / 0.14) * (t / 0.14) * 0.14
        : t > 0.88
          ? 1 - Math.pow((1 - t) / 0.12, 2) * 0.12
          : t
      : pose === "walking" || pose === "sliding"
        ? easeInOutCubic(t)
        : pose === "jumping" || pose === "falling"
          ? t
          : easeInOutCubic(t);

  const irreg = Number(motionProfile?.irregularity ?? 0);
  const pauseAt = Number(motionProfile?.pause_at ?? -1);
  const pauseW = Number(motionProfile?.pause_width ?? 0.08);
  const pauseDip =
    pauseAt >= 0 && Math.abs(t - pauseAt) < pauseW
      ? (1 - Math.abs(t - pauseAt) / pauseW) * -0.04
      : 0;
  const effectiveMove = clamp(
    moveEased + (irreg > 0 ? Math.sin(t * Math.PI * 3) * irreg * 0.14 : 0) + pauseDip,
    0,
    1
  );

  const worldX = startX + dxTotal * effectiveMove;
  const baseWorldY = startY + dyTotal * effectiveMove;

  // Derivada de velocidad (px/s) por diferencia finita central
  const eps = 0.5 / safeDur;
  const tPrev = clamp(t - eps, 0, 1);
  const tNext = clamp(t + eps, 0, 1);
  const easedOf = (u) =>
    pose === "running"
      ? u < 0.14
        ? (u / 0.14) * (u / 0.14) * 0.14
        : u > 0.88
          ? 1 - Math.pow((1 - u) / 0.12, 2) * 0.12
          : u
      : pose === "jumping" || pose === "falling"
        ? u
        : easeInOutCubic(u);
  const spanT = Math.max(1e-5, (tNext - tPrev) * (safeDur * dt));
  const velocityX = (dxTotal * (easedOf(tNext) - easedOf(tPrev))) / spanT;
  const baseVelY = (dyTotal * (easedOf(tNext) - easedOf(tPrev))) / spanT;

  // Arco parabólico para salto / caída
  let jumpOffsetY = 0;
  let velocityY = baseVelY;
  let isAirborne = false;
  let scaleX = 1;
  let scaleY = 1;
  let footstepEvent = false;
  let landingEvent = false;

  if (pose === "jumping") {
    const H = Math.max(60, jumpHeight);
    if (t < 0.16) {
      // Anticipación (agacharse antes de saltar)
      const prep = t / 0.16;
      const dip = Math.sin(prep * Math.PI);
      jumpOffsetY = dip * 22;
      scaleX = 1 + dip * 0.08;
      scaleY = 1 - dip * 0.09;
    } else if (t <= 0.84) {
      isAirborne = true;
      const u = (t - 0.16) / 0.68;
      jumpOffsetY = -4 * H * u * (1 - u);
      velocityY = (-4 * H * (1 - 2 * u)) / Math.max(0.1, 0.68 * safeDur * dt);
      scaleX = 0.94 + Math.abs(u - 0.5) * 0.08;
      scaleY = 1.07 - Math.abs(u - 0.5) * 0.09;
    } else {
      // Aterrizaje con squash-and-stretch
      const land = (t - 0.84) / 0.16;
      const squash = Math.sin(land * Math.PI) * Math.exp(-land * 1.4);
      jumpOffsetY = squash * 24;
      scaleX = 1 + squash * 0.12;
      scaleY = 1 - squash * 0.13;
      if (Math.abs(t - 0.84) < 0.5 / safeDur) {
        landingEvent = true;
      }
    }
  } else if (pose === "falling") {
    isAirborne = true;
    jumpOffsetY = lerp(-jumpHeight * 0.85, 0, t * t);
    velocityY = (2 * t * jumpHeight * 0.85) / Math.max(0.1, safeDur * dt);
    scaleX = 0.95;
    scaleY = 1.06;
  } else if (pose === "landing") {
    const squash = Math.sin(t * Math.PI) * Math.exp(-t * 1.6);
    jumpOffsetY = squash * 26;
    scaleX = 1 + squash * 0.13;
    scaleY = 1 - squash * 0.14;
    if (frame <= 1) landingEvent = true;
  }

  // Fase de zancada acoplada a la distancia real para foot planting exacto
  const dir = Math.abs(dxTotal) > 4 ? Math.sign(dxTotal) : facingSign;
  const distPx = Math.abs(worldX - startX);
  const strideLen = pose === "running" ? 78 : 54;
  const hasRealTravel = distPx > 3 && (pose === "walking" || pose === "running");

  let cycleAngle;
  if (hasRealTravel) {
    cycleAngle = initialPhase + (distPx / strideLen) * Math.PI;
  } else if (pose === "walking" || pose === "running") {
    cycleAngle = initialPhase + frame * (pose === "running" ? 0.42 : 0.24);
  } else {
    cycleAngle = initialPhase;
  }

  // Normalizar fase por paso (0..2π = 2 pasos)
  const normA = ((cycleAngle / Math.PI) % 2 + 2) % 2; // 0..1 stance, 1..2 swing
  const normB = (normA + 1) % 2;

  const evalFoot = (normPhase, baseHipX) => {
    if (isAirborne) {
      const tucked = normPhase < 1 ? 14 : -12;
      return {
        x: baseHipX + tucked * dir,
        y: RIG_SPACE.groundY - 40 + Math.sin(normPhase * Math.PI) * 14,
        planted: false,
      };
    }
    if (pose !== "walking" && pose !== "running") {
      return {
        x: baseHipX + (baseHipX < RIG_SPACE.centerX ? -10 : 10),
        y: RIG_SPACE.groundY,
        planted: true,
      };
    }
    const halfSpan = strideLen * 0.5;
    if (normPhase <= 1) {
      // STANCE (pie anclado al suelo): avanza en espacio local exactamente opuesto a la marcha
      const stanceX = lerp(halfSpan, -halfSpan, normPhase) * dir;
      return {
        x: RIG_SPACE.centerX + stanceX,
        y: RIG_SPACE.groundY,
        planted: true,
      };
    }
    // SWING (pie en el aire): regresa hacia adelante en arco suave
    const swingU = normPhase - 1;
    const swingX = lerp(-halfSpan, halfSpan, easeInOutCubic(swingU)) * dir;
    const lift = pose === "running" ? 36 : 20;
    const swingY = RIG_SPACE.groundY - Math.sin(swingU * Math.PI) * lift;
    return {
      x: RIG_SPACE.centerX + swingX,
      y: swingY,
      planted: false,
    };
  };

  const footLeft = evalFoot(normA, RIG_SPACE.hipLeft.x);
  const footRight = evalFoot(normB, RIG_SPACE.hipRight.x);

  // Detectar instante exacto de pisada para emitir polvo determinista
  const prevDist = frame > 0 ? Math.abs(startX + dxTotal * easedOf(clamp((frame - 1) / safeDur, 0, 1)) - startX) : 0;
  if (
    isMovingPose &&
    (pose === "walking" || pose === "running") &&
    Math.floor((initialPhase + (prevDist / strideLen) * Math.PI) / Math.PI) <
      Math.floor(cycleAngle / Math.PI)
  ) {
    footstepEvent = true;
  }

  // Bob vertical de pelvis coherente con el ciclo de marcha
  const pelvisBob =
    pose === "running"
      ? -Math.abs(Math.sin(cycleAngle)) * 14
      : pose === "walking"
        ? -Math.abs(Math.sin(cycleAngle)) * 7
        : 0;

  const speedLean = clamp((velocityX / 480) * 14, -18, 18);
  const torsoLeanDeg =
    pose === "running"
      ? (Math.abs(speedLean) > 2 ? speedLean : 12 * dir)
      : pose === "walking"
        ? (Math.abs(speedLean) > 1 ? speedLean * 0.65 : 4 * dir)
        : pose === "bracing"
          ? -16 * dir
          : pose === "reacting"
            ? -11 * dir
            : pose === "throwing"
              ? 10 * dir
              : pose === "grabbing" || pose === "opening_door"
                ? 6 * dir
                : 0;

  return {
    worldX,
    worldY: baseWorldY + jumpOffsetY,
    baseWorldY,
    jumpOffsetY,
    velocityX,
    velocityY,
    dir,
    stridePhase: cycleAngle,
    strideLengthPx: strideLen,
    pelvisBob,
    torsoLeanDeg,
    scaleX,
    scaleY,
    isAirborne,
    footLeft,
    footRight,
    footstepEvent,
    landingEvent,
  };
}

/**
 * Calcula movimiento secundario determinista por inercia (cabello, ropa, accesorios, cabeza).
 */
export function computeSecondaryMotion({
  velocityX = 0,
  velocityY = 0,
  frame = 0,
  seed = 0,
  isSpeaking = false,
}) {
  const vxClamped = clamp(velocityX / 360, -1.6, 1.6);
  const vyClamped = clamp(velocityY / 520, -1.4, 1.4);
  const flutter = Math.sin(frame * 0.34 + seed * 0.7) * (0.4 + Math.abs(vxClamped) * 1.1);
  return {
    hairLagDeg: clamp(-vxClamped * 14 + flutter * 3.5, -24, 24),
    accessoryLagDeg: clamp(-vxClamped * 12 + flutter * 2.8, -22, 22),
    accessoryBobY: clamp(vyClamped * 8 + Math.sin(frame * 0.28 + seed) * 2.5, -12, 12),
    coatSwayDeg: clamp(-vxClamped * 8 + flutter * 1.8, -14, 14),
    headFollowDeg:
      clamp(-vxClamped * 5, -9, 9) +
      (isSpeaking ? Math.sin(frame * 0.26 + seed) * 2.8 : 0),
  };
}

function defaultHandTargets(pose, cycleAngle, frame, seed, isSpeaking, dir = 1) {
  const swing = Math.sin(cycleAngle) * 32;
  const talk = isSpeaking ? Math.sin((frame + seed) * 0.24) * 11 : Math.sin((frame + seed) * 0.14) * 3;
  switch (pose) {
    case "running":
      return {
        left: { x: 86 + swing * 1.25 * dir, y: 232 - Math.abs(swing) * 0.35 },
        right: { x: 174 - swing * 1.25 * dir, y: 232 - Math.abs(swing) * 0.35 },
      };
    case "walking":
      return {
        left: { x: 84 + swing * 0.9 * dir, y: 256 },
        right: { x: 176 - swing * 0.9 * dir, y: 256 },
      };
    case "jumping":
      return {
        left: { x: 52, y: 122 },
        right: { x: 208, y: 122 },
      };
    case "falling":
      return {
        left: { x: 46, y: 140 + Math.sin(frame * 0.6) * 8 },
        right: { x: 214, y: 140 - Math.sin(frame * 0.6) * 8 },
      };
    case "landing":
      return {
        left: { x: 56, y: 236 },
        right: { x: 204, y: 236 },
      };
    case "pointing":
      return {
        left: { x: 76, y: 258 + talk * 0.3 },
        right: { x: 244, y: 158 + talk * 0.6 },
      };
    case "grabbing":
      return {
        left: { x: 112, y: 222 },
        right: { x: 216, y: 196 },
      };
    case "throwing": {
      const follow = Math.sin(Math.min(Math.PI, frame * 0.25));
      return {
        left: { x: 64, y: 212 },
        right: { x: 198 + follow * 44, y: 138 - follow * 22 },
      };
    }
    case "opening_door":
      return {
        left: { x: 78, y: 248 },
        right: { x: 230, y: 214 },
      };
    case "hands_up":
      return {
        left: { x: 58 + talk * 0.5, y: 92 },
        right: { x: 202 - talk * 0.5, y: 92 },
      };
    case "waving":
      return {
        left: { x: 76, y: 258 },
        right: { x: 210 + Math.sin(frame * 0.48) * 20, y: 110 },
      };
    case "arms_crossed":
      return {
        left: { x: 150, y: 214 },
        right: { x: 110, y: 222 },
      };
    case "phone_call":
      return {
        left: { x: 78, y: 258 },
        right: { x: 170, y: 114 },
      };
    case "typing":
      return {
        left: { x: 154, y: 228 + Math.sin(frame * 0.9) * 4 },
        right: { x: 186, y: 226 - Math.sin(frame * 0.9) * 4 },
      };
    case "sitting":
      return {
        left: { x: 118, y: 252 },
        right: { x: 156, y: 252 },
      };
    case "operating":
      return {
        left: { x: 154, y: 224 + Math.sin(frame * 0.4) * 5 },
        right: { x: 216, y: 214 - Math.sin(frame * 0.4) * 5 },
      };
    case "bracing":
      return {
        left: { x: 156, y: 170 },
        right: { x: 204, y: 162 },
      };
    case "climbing": {
      const alt = Math.sin(frame * 0.34);
      return {
        left: { x: 96, y: 108 + alt * 28 },
        right: { x: 164, y: 108 - alt * 28 },
      };
    }
    case "sliding":
      return {
        left: { x: 64, y: 212 },
        right: { x: 218, y: 244 },
      };
    case "dodging":
      return {
        left: { x: 58, y: 168 },
        right: { x: 196, y: 144 },
      };
    case "building": {
      const tap = Math.abs(Math.sin(frame * 0.42)) * 18;
      return {
        left: { x: 150, y: 222 },
        right: { x: 214, y: 206 - tap },
      };
    }
    case "discovering":
      return {
        left: { x: 86, y: 198 },
        right: { x: 226, y: 154 + Math.sin(frame * 0.18) * 6 },
      };
    case "reacting":
      return {
        left: { x: 64, y: 156 },
        right: { x: 196, y: 156 },
      };
    case "idle":
    default:
      return {
        left: { x: 76, y: 258 + talk * 0.35 },
        right: { x: 184, y: 258 - talk * 0.35 },
      };
  }
}

/**
 * Compone el rig completo articulado (IK 2 huesos para piernas y brazos, foot planting,
 * squash-and-stretch y movimiento secundario) listo para SVG y QC.
 * @param {{
 *   character: Record<string, any>,
 *   sceneFrame: number,
 *   sceneDurationFrames: number,
 *   fps?: number,
 *   canvasW?: number,
 *   canvasH?: number,
 *   isSpeaking?: boolean,
 *   handTargets?: { left?: { x: number, y: number }, right?: { x: number, y: number } } | null,
 *   scaleMultiplier?: number,
 * }} params
 */
export function computeCharacterRigPose({
  character,
  sceneFrame,
  sceneDurationFrames,
  fps = 30,
  canvasW = 1080,
  canvasH = 1920,
  isSpeaking = false,
  handTargets = null,
  scaleMultiplier = 1,
}) {
  const seed = hashSeed(character?.id || "char");
  const timeline = evaluateActionTimeline(
    character,
    sceneFrame,
    sceneDurationFrames,
    fps
  );

  const startX = resolveCoord(timeline.moveFromX ?? character?.x ?? 50, canvasW);
  const startY = resolveCoord(timeline.moveFromY ?? character?.y ?? 76, canvasH);
  const endX = resolveCoord(timeline.moveToX ?? character?.x ?? 50, canvasW);
  const endY = resolveCoord(timeline.moveToY ?? character?.y ?? 76, canvasH);

  const segFrame = Math.max(0, sceneFrame - timeline.segmentStartFrame);
  const segDur = Math.max(1, timeline.segmentEndFrame - timeline.segmentStartFrame);
  const facingSign = character?.flipX ? -1 : 1;

  const loco = computeLocomotionState({
    startX,
    startY,
    endX,
    endY,
    pose: timeline.pose,
    frame: segFrame,
    durationFrames: segDur,
    fps,
    jumpHeight: timeline.jumpHeight,
    initialPhase: Number(character?.initial_stride_phase ?? 0),
    facingSign,
    motionProfile: character?.motion_profile ?? null,
  });

  const secondary = computeSecondaryMotion({
    velocityX: loco.velocityX,
    velocityY: loco.velocityY,
    frame: sceneFrame,
    seed,
    isSpeaking,
  });

  // Ajustar caderas con bob de pelvis
  const hipL = { x: RIG_SPACE.hipLeft.x, y: RIG_SPACE.hipLeft.y + loco.pelvisBob };
  const hipR = { x: RIG_SPACE.hipRight.x, y: RIG_SPACE.hipRight.y + loco.pelvisBob };

  // IK piernas (bendDir: rodilla doblada hacia adelante)
  const kneeBend = loco.dir >= 0 ? -1 : 1;
  const leftLeg = solveTwoBoneIK({
    root: hipL,
    target: loco.footLeft,
    upperLen: RIG_SPACE.upperLegLen,
    lowerLen: RIG_SPACE.lowerLegLen,
    bendDir: kneeBend,
  });
  const rightLeg = solveTwoBoneIK({
    root: hipR,
    target: loco.footRight,
    upperLen: RIG_SPACE.upperLegLen,
    lowerLen: RIG_SPACE.lowerLegLen,
    bendDir: kneeBend,
  });

  const breathY = Math.sin((sceneFrame + seed * 0.3) * 0.12) * 3;
  const shoulderL = {
    x: RIG_SPACE.shoulderLeft.x,
    y: RIG_SPACE.shoulderLeft.y + loco.pelvisBob + breathY,
  };
  const shoulderR = {
    x: RIG_SPACE.shoulderRight.x,
    y: RIG_SPACE.shoulderRight.y + loco.pelvisBob + breathY,
  };

  const defaults = defaultHandTargets(
    timeline.pose,
    loco.stridePhase,
    sceneFrame,
    seed,
    isSpeaking,
    loco.dir
  );

  // Mezcla suave si existe target interactivo desde Interaction Engine
  const finalLeftTarget = handTargets?.left ?? defaults.left;
  const finalRightTarget = handTargets?.right ?? defaults.right;

  const leftArm = solveTwoBoneIK({
    root: shoulderL,
    target: finalLeftTarget,
    upperLen: RIG_SPACE.upperArmLen,
    lowerLen: RIG_SPACE.lowerArmLen,
    bendDir: 1,
  });
  const rightArm = solveTwoBoneIK({
    root: shoulderR,
    target: finalRightTarget,
    upperLen: RIG_SPACE.upperArmLen,
    lowerLen: RIG_SPACE.lowerArmLen,
    bendDir: -1,
  });

  const effectiveScale = (Number(character?.scale) || 1) * scaleMultiplier;

  return {
    seed,
    pose: timeline.pose,
    prevPose: timeline.prevPose,
    blendWeight: timeline.blendWeight,
    worldX: loco.worldX,
    worldY: loco.worldY,
    baseWorldY: loco.baseWorldY,
    jumpOffsetY: loco.jumpOffsetY,
    velocityX: loco.velocityX,
    velocityY: loco.velocityY,
    dir: loco.dir,
    stridePhase: loco.stridePhase,
    pelvisBob: loco.pelvisBob,
    breathY,
    torsoLeanDeg: loco.torsoLeanDeg,
    scaleX: loco.scaleX,
    scaleY: loco.scaleY,
    effectiveScale,
    isAirborne: loco.isAirborne,
    footLeft: loco.footLeft,
    footRight: loco.footRight,
    footstepEvent: loco.footstepEvent,
    landingEvent: loco.landingEvent,
    bones: {
      leftLeg,
      rightLeg,
      leftArm,
      rightArm,
    },
    secondary,
  };
}
