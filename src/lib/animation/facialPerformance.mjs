/**
 * IAvideoPlataform Motor 5.0 — Hito 2: Facial Performance Engine.
 * Lip-sync fonético en español (dígrafos + coarticulación) y emociones progresivas.
 */

import { inferDialoguePerformance } from "../character/performance.mjs";

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smoothStep(t) {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
}

const VISEME_SHAPES = {
  closed: { mouthOpen: 0.04, mouthWidth: 0.88, mouthRound: 0.0, teethVisible: false },
  wide_a: { mouthOpen: 0.92, mouthWidth: 1.05, mouthRound: 0.15, teethVisible: true },
  round_o: { mouthOpen: 0.68, mouthWidth: 0.62, mouthRound: 0.95, teethVisible: false },
  smile_e: { mouthOpen: 0.48, mouthWidth: 1.24, mouthRound: 0.05, teethVisible: true },
  narrow_f: { mouthOpen: 0.24, mouthWidth: 0.96, mouthRound: 0.1, teethVisible: true },
  dental_t: { mouthOpen: 0.34, mouthWidth: 1.02, mouthRound: 0.1, teethVisible: true },
};

function charToViseme(token) {
  if (!token) return "closed";
  if (token === "ch" || token === "ll" || token === "rr" || token === "qu") {
    return token === "qu" ? "round_o" : "dental_t";
  }
  if (token === "a") return "wide_a";
  if (token === "o" || token === "u") return "round_o";
  if (token === "e" || token === "i") return "smile_e";
  if (token === "m" || token === "b" || token === "p") return "closed";
  if (token === "f" || token === "v" || token === "s" || token === "z") return "narrow_f";
  return "dental_t";
}

function tokenizeSpanishWord(word) {
  const clean = String(word || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z]/g, "");
  if (!clean) return [];
  const tokens = [];
  let i = 0;
  while (i < clean.length) {
    const pair = clean.slice(i, i + 2);
    if (pair === "ch" || pair === "ll" || pair === "rr" || pair === "qu") {
      tokens.push(pair);
      i += 2;
    } else {
      tokens.push(clean[i]);
      i += 1;
    }
  }
  return tokens;
}

/**
 * Clasifica el visema fonético español actual con interpolación de coarticulación
 * entre el fonema actual y el siguiente según `progress` (0..1).
 */
export function classifySpanishPhonemeViseme(word, progress = 0.5) {
  const tokens = tokenizeSpanishWord(word);
  if (tokens.length === 0) {
    return { viseme: "closed", ...VISEME_SHAPES.closed };
  }

  const pos = clamp(Number(progress) || 0, 0, 0.9999) * tokens.length;
  const idx = Math.min(tokens.length - 1, Math.floor(pos));
  const frac = pos - idx;
  const nextIdx = Math.min(tokens.length - 1, idx + 1);

  const curVis = charToViseme(tokens[idx]);
  const nextVis = charToViseme(tokens[nextIdx]);
  const curShape = VISEME_SHAPES[curVis];
  const nextShape = VISEME_SHAPES[nextVis];
  const blend = smoothStep(clamp((frac - 0.55) / 0.45, 0, 1));

  return {
    viseme: curVis,
    mouthOpen: lerp(curShape.mouthOpen, nextShape.mouthOpen, blend),
    mouthWidth: lerp(curShape.mouthWidth, nextShape.mouthWidth, blend),
    mouthRound: lerp(curShape.mouthRound, nextShape.mouthRound, blend),
    teethVisible: curShape.teethVisible && lerp(curShape.mouthOpen, nextShape.mouthOpen, blend) > 0.2,
  };
}

const EXPRESSION_VECTORS = {
  neutral: { leftBrowY: 0, rightBrowY: 0, leftBrowAngle: 0, rightBrowAngle: 0, eyeScale: 1.0, mouthCurve: 0, restOpen: 0, sweat: 0, tear: 0 },
  happy: { leftBrowY: -4, rightBrowY: -4, leftBrowAngle: -4, rightBrowAngle: 4, eyeScale: 0.92, mouthCurve: 16, restOpen: 0.12, sweat: 0, tear: 0 },
  proud: { leftBrowY: -5, rightBrowY: -3, leftBrowAngle: -5, rightBrowAngle: 3, eyeScale: 0.96, mouthCurve: 14, restOpen: 0.08, sweat: 0, tear: 0 },
  angry: { leftBrowY: 4, rightBrowY: 4, leftBrowAngle: 20, rightBrowAngle: -20, eyeScale: 0.9, mouthCurve: -12, restOpen: 0.14, sweat: 0, tear: 0 },
  shocked: { leftBrowY: -10, rightBrowY: -10, leftBrowAngle: -8, rightBrowAngle: 8, eyeScale: 1.48, mouthCurve: 0, restOpen: 0.85, sweat: 0.65, tear: 0 },
  scared: { leftBrowY: -8, rightBrowY: -8, leftBrowAngle: -16, rightBrowAngle: 16, eyeScale: 1.38, mouthCurve: -10, restOpen: 0.45, sweat: 1.0, tear: 0 },
  sad: { leftBrowY: 2, rightBrowY: 2, leftBrowAngle: -16, rightBrowAngle: 16, eyeScale: 0.88, mouthCurve: -14, restOpen: 0.04, sweat: 0, tear: 1.0 },
  thinking: { leftBrowY: -2, rightBrowY: -8, leftBrowAngle: 2, rightBrowAngle: -10, eyeScale: 0.98, mouthCurve: -3, restOpen: 0.04, sweat: 0, tear: 0 },
  tired: { leftBrowY: 3, rightBrowY: 3, leftBrowAngle: -10, rightBrowAngle: 10, eyeScale: 0.34, mouthCurve: -6, restOpen: 0.18, sweat: 0, tear: 0 },
};

/**
 * Evalúa el rig facial continuo: interpolación emocional progresiva, parpadeo suave
 * en campana, pupila direccional hacia `gazeTargetPx` y lip-sync fonético.
 * @param {{
 *   expression?: string,
 *   expressionFrom?: string | null,
 *   transitionFrames?: number,
 *   sceneFrame?: number,
 *   seed?: number,
 *   isSpeaking?: boolean,
 *   activeWord?: string | null,
 *   wordProgress?: number,
 *   dialogueContext?: string,
 *   gazeTargetPx?: { x: number, y: number } | null,
 *   charHeadPx?: { x: number, y: number } | null,
 * }} params
 */
export function evaluateFacialRig({
  expression = "neutral",
  expressionFrom = null,
  transitionFrames = 10,
  sceneFrame = 0,
  seed = 0,
  isSpeaking = false,
  activeWord = null,
  wordProgress = 0.5,
  dialogueContext = "",
  gazeTargetPx = null,
  charHeadPx = null,
}) {
  const toVec = EXPRESSION_VECTORS[expression] ?? EXPRESSION_VECTORS.neutral;
  const fromVec = expressionFrom
    ? EXPRESSION_VECTORS[expressionFrom] ?? toVec
    : toVec;
  const blendT =
    expressionFrom && expressionFrom !== expression
      ? smoothStep(clamp(sceneFrame / Math.max(1, transitionFrames), 0, 1))
      : 1;

  const perf = inferDialoguePerformance(activeWord, dialogueContext);

  // Parpadeo natural en curva suave de 5 frames (no corte binario)
  const blinkCycle = (sceneFrame + seed * 7) % 96;
  let blinkFactor = 0;
  if (expression !== "shocked" && blinkCycle >= 91) {
    const bp = (blinkCycle - 91) / 5;
    blinkFactor = Math.sin(clamp(bp, 0, 1) * Math.PI);
  }

  const eyeBaseScale = lerp(fromVec.eyeScale, toVec.eyeScale, blendT);
  const eyeOpenness = clamp((1 - blinkFactor * 0.92) * (expression === "tired" ? 0.32 : 1), 0.08, 1);

  // Mirada direccional hacia objetivo interactivo o movimiento orgánico sutil
  let pupilOffsetX = Math.sin((sceneFrame + seed) * 0.055) * 1.8 + perf.gazeBiasX;
  let pupilOffsetY = Math.cos((sceneFrame + seed) * 0.04) * 0.9 + perf.gazeBiasY;
  if (gazeTargetPx && charHeadPx) {
    const dx = gazeTargetPx.x - charHeadPx.x;
    const dy = gazeTargetPx.y - charHeadPx.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 4) {
      const mag = Math.min(4.2, dist / 95);
      pupilOffsetX = (dx / dist) * mag;
      pupilOffsetY = (dy / dist) * mag;
    }
  }

  const visemeState =
    isSpeaking && activeWord
      ? classifySpanishPhonemeViseme(activeWord, wordProgress)
      : {
          viseme: "closed",
          mouthOpen: isSpeaking ? 0.15 + Math.abs(Math.sin(sceneFrame * 0.6)) * 0.45 : lerp(fromVec.restOpen, toVec.restOpen, blendT),
          mouthWidth: 1.0,
          mouthRound: 0,
          teethVisible: false,
        };

  return {
    expression,
    blendProgress: blendT,
    mood: perf.mood,
    leftBrowY: lerp(fromVec.leftBrowY, toVec.leftBrowY, blendT) - perf.browLift * 0.7,
    rightBrowY: lerp(fromVec.rightBrowY, toVec.rightBrowY, blendT) - perf.browLift * 0.7,
    leftBrowAngle: lerp(fromVec.leftBrowAngle, toVec.leftBrowAngle, blendT),
    rightBrowAngle: lerp(fromVec.rightBrowAngle, toVec.rightBrowAngle, blendT),
    eyeScale: eyeBaseScale,
    eyeOpenness,
    isBlinking: blinkFactor > 0.55,
    pupilOffsetX: clamp(pupilOffsetX, -4.5, 4.5),
    pupilOffsetY: clamp(pupilOffsetY, -3.5, 3.5),
    mouthCurve: lerp(fromVec.mouthCurve, toVec.mouthCurve, blendT),
    viseme: visemeState.viseme,
    mouthOpen: clamp(visemeState.mouthOpen, 0, 1),
    mouthWidth: visemeState.mouthWidth,
    mouthRound: visemeState.mouthRound,
    teethVisible: visemeState.teethVisible,
    sweatOpacity: lerp(fromVec.sweat, toVec.sweat, blendT),
    tearOpacity: lerp(fromVec.tear, toVec.tear, blendT),
    headTiltBoost: perf.headTiltBoost,
  };
}
