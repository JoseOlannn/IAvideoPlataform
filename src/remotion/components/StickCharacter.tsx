import React from "react";
import { Easing, interpolate, spring, useVideoConfig } from "remotion";
import type { SceneCharacter } from "../../types/video";
import {
  classifyMouthViseme,
  inferDialoguePerformance,
} from "../../lib/character/performance.mjs";
import { getLayoutMetrics } from "../formats";

const INK = "#111827";
const STROKE = 9;

type StickCharacterProps = {
  character: SceneCharacter;
  sceneFrame: number;
  sceneDurationFrames?: number;
  isSpeaking: boolean;
  activeWord?: string | null;
  wordProgress?: number;
  dialogueContext?: string;
};

function hashSeed(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash * 31 + input.charCodeAt(i)) % 997;
  }
  return hash;
}

export function resolveCanvasCoord(value: number, totalPx: number): number {
  if (value <= 100) {
    return (value / 100) * totalPx;
  }
  return value;
}

export const StickCharacter: React.FC<StickCharacterProps> = ({
  character,
  sceneFrame,
  sceneDurationFrames = 90,
  isSpeaking,
  activeWord = null,
  wordProgress = 0.5,
  dialogueContext = "",
}) => {
  const { fps, width: canvasW, height: canvasH } = useVideoConfig();
  const metrics = getLayoutMetrics(canvasW, canvasH);
  const seed = hashSeed(character.id || "char");

  const startPxX = resolveCanvasCoord(character.x, canvasW);
  const startPxY = resolveCanvasCoord(character.y, canvasH);
  const targetPxX =
    character.move_to_x !== undefined
      ? resolveCanvasCoord(character.move_to_x, canvasW)
      : startPxX;
  const targetPxY =
    character.move_to_y !== undefined
      ? resolveCanvasCoord(character.move_to_y, canvasH)
      : startPxY;

  const moveProgress = interpolate(
    sceneFrame,
    [0, Math.max(2, sceneDurationFrames)],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.sin) }
  );

  const entrance = spring({
    frame: sceneFrame,
    fps,
    config: { damping: 13, stiffness: 150, mass: 0.75 },
  });

  const enterOffsetX =
    character.enter_from === "left"
      ? (1 - entrance) * -canvasW * 0.32
      : character.enter_from === "right"
        ? (1 - entrance) * canvasW * 0.32
        : 0;
  const enterOffsetY =
    character.enter_from === "bottom" ? (1 - entrance) * 260 : 0;

  const px = startPxX + (targetPxX - startPxX) * moveProgress + enterOffsetX;
  const py = startPxY + (targetPxY - startPxY) * moveProgress + enterOffsetY;
  const baseScale = (character.scale || 1) * metrics.characterScaleMultiplier;
  const enterScale = 0.92 + entrance * 0.08;

  const breathY = Math.sin((sceneFrame + seed * 0.3) * 0.12) * 3;
  const gesture = Math.sin((sceneFrame + seed) * 0.22);
  const isWalking = character.pose === "walking";
  const isRunning = character.pose === "running";
  const isJumping = character.pose === "jumping";
  const isBracing = character.pose === "bracing";
  const isReacting = character.pose === "reacting";
  const walkPhase = (sceneFrame + seed) * (isRunning ? 0.52 : 0.25);
  const jumpCycle = isJumping ? Math.abs(Math.sin((sceneFrame + seed) * 0.22)) : 0;
  const walkBounce = isRunning
    ? Math.abs(Math.sin(walkPhase)) * -22
    : isWalking
      ? Math.abs(Math.sin(walkPhase)) * -12
      : isJumping
        ? -jumpCycle * 58
        : isBracing
          ? Math.sin(sceneFrame * 1.4 + seed) * 3
          : 0;
  const bodyLeanDeg = isRunning
    ? 14
    : isBracing
      ? -18 + Math.sin(sceneFrame * 1.7 + seed) * 2.5
      : isReacting
        ? -10
        : isJumping
          ? -4
          : 0;

  // Parpadeo determinista + mirada viva guiada por significado del diálogo
  const perf = inferDialoguePerformance(activeWord, dialogueContext);
  const viseme = isSpeaking ? classifyMouthViseme(activeWord, wordProgress) : "closed";
  const blinkCycle = (sceneFrame + seed * 7) % 98;
  const isBlinking = character.expression !== "shocked" && blinkCycle >= 94;
  const gazeX = Math.sin((sceneFrame + seed) * 0.05) * 2.0 + perf.gazeBiasX;

  // Habla y micro-movimientos
  const mouthOpen = isSpeaking ? Math.abs(Math.sin(sceneFrame * 0.65)) : 0;
  const headTilt = isSpeaking
    ? Math.sin(sceneFrame * 0.28 + seed) * 3.0 + perf.headTiltBoost
    : character.expression === "thinking"
      ? -7
      : character.expression === "tired"
        ? 6
        : 0;
  const headBob = isSpeaking ? Math.abs(Math.sin(sceneFrame * 0.52)) * -3 : 0;

  const skinColor = character.skin_tone || "#FFFFFF";
  const hairColor =
    character.hair_color ||
    (character.age_stage === "senior" ? "#CBD5E1" : "#1E293B");
  const hairStyle =
    character.hair_style ??
    (character.age_stage === "senior" ? "bald_sides" : "none");

  const isLying = character.pose === "lying";
  const width = 260;
  const height = 400;

  const renderLegs = () => {
    if (character.pose === "sitting" || character.pose === "typing") {
      return (
        <g stroke={INK} strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <rect x="86" y="294" width="88" height="14" rx="7" fill="#94A3B8" stroke={INK} strokeWidth="6" />
          <line x1="98" y1="308" x2="90" y2="366" strokeWidth="7" />
          <line x1="162" y1="308" x2="170" y2="366" strokeWidth="7" />
          <polyline points="116,282 114,306 164,306 168,366" />
          <polyline points="144,282 148,314 190,314 196,366" />
        </g>
      );
    }

    if (isRunning) {
      const stride = Math.sin(walkPhase) * 46;
      const liftA = Math.max(0, -Math.cos(walkPhase)) * 32;
      const liftB = Math.max(0, Math.cos(walkPhase)) * 32;
      return (
        <g stroke={INK} strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <polyline points={`116,278 ${126 - stride * 0.55},324 ${106 - stride},${366 - liftA}`} />
          <polyline points={`144,278 ${150 + stride * 0.55},324 ${132 + stride},${366 - liftB}`} />
          <circle cx={96 - stride * 0.6} cy="366" r={6 + Math.abs(Math.sin(walkPhase)) * 5} fill="rgba(226,232,240,0.45)" stroke="none" />
          <circle cx={82 - stride * 0.4} cy="360" r={4 + Math.abs(Math.cos(walkPhase)) * 4} fill="rgba(226,232,240,0.3)" stroke="none" />
        </g>
      );
    }

    if (isJumping) {
      return (
        <g stroke={INK} strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <polyline points="116,278 96,312 114,344" />
          <polyline points="144,278 168,308 148,342" />
        </g>
      );
    }

    if (isBracing) {
      return (
        <g stroke={INK} strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <polyline points="116,278 94,322 76,366" />
          <polyline points="144,278 162,324 176,366" />
        </g>
      );
    }

    if (isWalking) {
      const stride = Math.sin(walkPhase) * 32;
      const liftA = Math.max(0, -Math.cos(walkPhase)) * 16;
      const liftB = Math.max(0, Math.cos(walkPhase)) * 16;
      return (
        <g stroke={INK} strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <polyline points={`116,278 ${120 - stride * 0.5},324 ${118 - stride},${366 - liftA}`} />
          <polyline points={`144,278 ${140 + stride * 0.5},324 ${142 + stride},${366 - liftB}`} />
        </g>
      );
    }

    return (
      <g stroke={INK} strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round" fill="none">
        <polyline points="116,278 112,324 106,366" />
        <polyline points="144,278 148,324 154,366" />
      </g>
    );
  };

  const renderArms = () => {
    const swing = isWalking ? Math.sin(walkPhase) * 28 : 0;
    const talkSwing = isSpeaking ? gesture * 12 : gesture * 4;

    switch (character.pose) {
      case "pointing":
        return (
          <g stroke={INK} strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round" fill="none">
            <polyline points={`94,186 72,226 ${78 + talkSwing * 0.4},262`} />
            <polyline points={`166,184 202,${166 + talkSwing * 0.5} 246,${156 + talkSwing * 0.7}`} />
          </g>
        );
      case "hands_up":
        return (
          <g stroke={INK} strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round" fill="none">
            <polyline points={`92,182 54,136 ${60 + talkSwing * 0.6},86`} />
            <polyline points={`168,182 206,136 ${200 - talkSwing * 0.6},86`} />
          </g>
        );
      case "walking":
        return (
          <g stroke={INK} strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round" fill="none">
            <polyline points={`94,186 ${78 + swing * 0.5},228 ${86 + swing},264`} />
            <polyline points={`166,186 ${182 - swing * 0.5},228 ${174 - swing},264`} />
          </g>
        );
      case "sitting":
        return (
          <g stroke={INK} strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round" fill="none">
            <polyline points={`94,192 80,236 ${116 + talkSwing * 0.4},256`} />
            <polyline points={`166,192 184,232 ${152 - talkSwing * 0.4},254`} />
          </g>
        );
      case "operating": {
        const op = Math.sin(sceneFrame * 0.4) * 6;
        return (
          <g stroke={INK} strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round" fill="none">
            <polyline points={`94,188 118,224 156,${226 + op}`} />
            <polyline points={`166,188 192,220 220,${216 - op}`} />
          </g>
        );
      }
      case "phone_call":
        return (
          <g stroke={INK} strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round" fill="none">
            <polyline points="94,186 76,228 84,262" />
            <polyline points="166,186 204,168 178,120" />
            <rect x="166" y="102" width="18" height="32" rx="4" fill="#1E293B" stroke={INK} strokeWidth="3" />
          </g>
        );
      case "typing": {
        const tap = Math.sin(sceneFrame * 0.8) * 5;
        return (
          <g stroke={INK} strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round" fill="none">
            <polyline points={`94,192 126,228 164,${234 + tap}`} />
            <polyline points={`166,192 192,226 218,${232 - tap}`} />
          </g>
        );
      }
      case "arms_crossed":
        return (
          <g stroke={INK} strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round" fill="none">
            <polyline points="94,190 120,224 164,218" />
            <polyline points="166,190 140,228 96,220" />
          </g>
        );
      case "running": {
        const pump = Math.sin(walkPhase) * 38;
        return (
          <g stroke={INK} strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round" fill="none">
            <polyline points={`94,186 ${72 + pump * 0.5},216 ${102 + pump * 0.8},196`} />
            <polyline points={`166,186 ${192 - pump * 0.5},214 ${216 - pump * 0.8},192`} />
          </g>
        );
      }
      case "jumping":
        return (
          <g stroke={INK} strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round" fill="none">
            <polyline points="92,182 54,132 72,78" />
            <polyline points="168,182 206,132 188,78" />
          </g>
        );
      case "bracing": {
        const shiver = Math.sin(sceneFrame * 2.1 + seed) * 4;
        return (
          <g stroke={INK} strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round" fill="none">
            <polyline points={`94,186 116,${156 + shiver} 152,${134 + shiver}`} />
            <polyline points={`166,186 196,${192 - shiver} 214,${164 - shiver}`} />
          </g>
        );
      }
      case "reacting": {
        const recoil = Math.sin(sceneFrame * 0.35 + seed) * 8;
        return (
          <g stroke={INK} strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round" fill="none">
            <polyline points={`92,182 48,${160 + recoil} 34,${124 + recoil}`} />
            <polyline points={`168,182 212,${160 - recoil} 226,${124 - recoil}`} />
          </g>
        );
      }
      case "waving": {
        const wave = Math.sin(sceneFrame * 0.48 + seed) * 26;
        const handX = 216 + wave * 0.7;
        const handY = 98 + Math.abs(wave) * 0.2;
        return (
          <g stroke={INK} strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round" fill="none">
            <polyline points={`94,186 72,${224 + talkSwing * 0.4} ${68 - talkSwing * 0.5},${254 + talkSwing * 0.4}`} />
            <polyline points={`166,184 202,${148 - wave * 0.15} ${handX},${handY}`} />
            <path d={`M${handX + 20},${handY - 12} Q${handX + 28},${handY} ${handX + 20},${handY + 12}`} stroke="#FDE047" strokeWidth="4" opacity="0.85" />
            <path d={`M${handX - 22},${handY - 10} Q${handX - 30},${handY} ${handX - 22},${handY + 10}`} stroke="#FDE047" strokeWidth="4" opacity="0.7" />
          </g>
        );
      }
      case "lying":
        return (
          <g stroke={INK} strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round" fill="none">
            <polyline points="94,192 78,236 86,272" />
            <polyline points="166,192 182,236 174,272" />
          </g>
        );
      case "idle":
      default:
        return (
          <g stroke={INK} strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round" fill="none">
            {character.expression === "thinking" ? (
              <>
                <polyline points="94,186 78,228 96,262" />
                <polyline points="166,186 192,208 156,144" />
              </>
            ) : (
              <>
                <polyline points={`94,186 72,${224 + talkSwing * 0.4} ${66 - talkSwing * 0.8},${250 + talkSwing}`} />
                <polyline points={`166,186 188,${224 - talkSwing * 0.4} ${194 + talkSwing * 0.8},${250 - talkSwing}`} />
              </>
            )}
          </g>
        );
    }
  };

  const renderOutfit = () => {
    switch (character.outfit) {
      case "doctor":
        return (
          <g>
            <ellipse cx="130" cy="222" rx="42" ry="64" fill="#FFFFFF" stroke={INK} strokeWidth={STROKE} />
            <polygon points="116,162 144,162 130,204" fill="#0EA5E9" />
            <line x1="130" y1="204" x2="130" y2="284" stroke={INK} strokeWidth="4" />
            <rect x="142" y="206" width="16" height="6" rx="2" fill="#EF4444" />
            <rect x="147" y="201" width="6" height="16" rx="2" fill="#EF4444" />
            <ellipse cx="130" cy="222" rx="42" ry="64" fill="none" stroke={INK} strokeWidth={STROKE} />
          </g>
        );
      case "suit":
        return (
          <g>
            <ellipse cx="130" cy="222" rx="42" ry="64" fill="#1E293B" stroke={INK} strokeWidth={STROKE} />
            <polygon points="114,161 146,161 130,214" fill="#F8FAFC" />
            <polygon points="126,164 134,164 137,208 130,224 123,208" fill="#DC2626" />
            <ellipse cx="130" cy="222" rx="42" ry="64" fill="none" stroke={INK} strokeWidth={STROKE} />
          </g>
        );
      case "street":
        return (
          <g>
            <ellipse cx="130" cy="222" rx="42" ry="64" fill="#334155" stroke={INK} strokeWidth={STROKE} />
            <rect x="90" y="216" width="80" height="16" fill="#FACC15" opacity="0.95" />
            <line x1="120" y1="164" x2="117" y2="200" stroke="#F8FAFC" strokeWidth="4" strokeLinecap="round" />
            <line x1="140" y1="164" x2="143" y2="200" stroke="#F8FAFC" strokeWidth="4" strokeLinecap="round" />
            <ellipse cx="130" cy="222" rx="42" ry="64" fill="none" stroke={INK} strokeWidth={STROKE} />
          </g>
        );
      case "scientist":
        return (
          <g>
            <ellipse cx="130" cy="222" rx="43" ry="66" fill="#F8FAFC" stroke={INK} strokeWidth={STROKE} />
            <polygon points="116,162 144,162 130,206" fill="#0F172A" />
            <polygon points="122,162 138,162 130,196" fill="#38BDF8" />
            <line x1="130" y1="206" x2="130" y2="286" stroke={INK} strokeWidth="4" />
            <rect x="98" y="206" width="22" height="16" rx="3" fill="#0284C7" stroke={INK} strokeWidth="2.5" />
            <rect x="102" y="210" width="14" height="4" rx="1" fill="#E0F2FE" />
            <rect x="142" y="218" width="20" height="26" rx="4" fill="#1E293B" stroke={INK} strokeWidth="2.5" />
            <ellipse cx="130" cy="222" rx="43" ry="66" fill="none" stroke={INK} strokeWidth={STROKE} />
          </g>
        );
      case "astronaut":
        return (
          <g>
            <rect x="82" y="168" width="96" height="92" rx="18" fill="#CBD5E1" stroke={INK} strokeWidth="6" />
            <ellipse cx="130" cy="222" rx="45" ry="66" fill="#F8FAFC" stroke={INK} strokeWidth={STROKE} />
            <rect x="90" y="208" width="80" height="12" fill="#F97316" />
            <rect x="106" y="182" width="48" height="22" rx="5" fill="#1E293B" stroke={INK} strokeWidth="3.5" />
            <circle cx="116" cy="193" r="4" fill="#38BDF8" />
            <circle cx="130" cy="193" r="4" fill="#22C55E" />
            <rect x="140" y="189" width="9" height="8" rx="1" fill="#FACC15" />
            <ellipse cx="130" cy="222" rx="45" ry="66" fill="none" stroke={INK} strokeWidth={STROKE} />
          </g>
        );
      case "casual":
      default:
        return (
          <g>
            <ellipse cx="130" cy="222" rx="42" ry="64" fill="#FFFFFF" stroke={INK} strokeWidth={STROKE} />
            <path d="M98,200 Q130,212 162,200" stroke="#3B82F6" strokeWidth="5" fill="none" strokeLinecap="round" />
          </g>
        );
    }
  };

  const renderHair = () => {
    if (hairStyle === "none") return null;
    if (hairStyle === "short") {
      return <path d="M84,96 Q90,54 130,54 Q170,54 176,96 Q152,72 130,72 Q108,72 84,96 Z" fill={hairColor} stroke={INK} strokeWidth="5" />;
    }
    if (hairStyle === "spiky") {
      return <path d="M86,92 L96,52 L114,68 L130,42 L148,68 L166,50 L174,92 Q130,70 86,92 Z" fill={hairColor} stroke={INK} strokeWidth="5" strokeLinejoin="round" />;
    }
    if (hairStyle === "long") {
      return <path d="M82,126 Q82,52 130,52 Q178,52 178,126 L168,144 L162,92 Q130,72 98,92 L92,144 Z" fill={hairColor} stroke={INK} strokeWidth="5" strokeLinejoin="round" />;
    }
    // bald_sides
    return (
      <g fill={hairColor} stroke={INK} strokeWidth="4">
        <path d="M82,110 Q78,86 96,80 Q92,98 92,112 Z" />
        <path d="M178,110 Q182,86 164,80 Q168,98 168,112 Z" />
      </g>
    );
  };

  const renderAccessoryTorso = () => {
    if (character.accessory === "chain") {
      return (
        <g>
          <path d="M108,168 Q130,208 152,168" fill="none" stroke="#FACC15" strokeWidth="6" strokeLinecap="round" />
          <circle cx="130" cy="194" r="9" fill="#FACC15" stroke="#B45309" strokeWidth="3" />
        </g>
      );
    }
    if (character.accessory === "stethoscope") {
      return (
        <g>
          <path d="M110,162 Q106,204 130,208 Q154,204 150,162" fill="none" stroke="#334155" strokeWidth="5" strokeLinecap="round" />
          <line x1="130" y1="208" x2="130" y2="232" stroke="#334155" strokeWidth="5" strokeLinecap="round" />
          <circle cx="130" cy="238" r="9" fill="#CBD5E1" stroke={INK} strokeWidth="3" />
        </g>
      );
    }
    return null;
  };

  const renderAccessoryHead = () => {
    if (character.accessory === "glasses") {
      return (
        <g fill="rgba(186,230,253,0.35)" stroke={INK} strokeWidth="4.5">
          <rect x="97" y="92" width="26" height="20" rx="5" />
          <rect x="137" y="92" width="26" height="20" rx="5" />
          <line x1="123" y1="101" x2="137" y2="101" />
        </g>
      );
    }
    if (character.accessory === "hat") {
      return (
        <g>
          <path d="M84,78 Q130,28 176,78 Z" fill="#1E293B" stroke={INK} strokeWidth="6" strokeLinejoin="round" />
          <rect x="74" y="72" width="112" height="14" rx="7" fill="#1E293B" stroke={INK} strokeWidth="5" />
          <rect x="94" y="64" width="72" height="8" rx="3" fill="#FACC15" />
        </g>
      );
    }
    if (character.accessory === "santa_hat") {
      const pomBob = Math.sin(sceneFrame * 0.28 + seed) * 5 + bodyLeanDeg * 0.35;
      const tipX = 194 - bodyLeanDeg * 0.6;
      const tipY = 74 + pomBob;
      return (
        <g>
          <path
            d={`M84,78 C98,28 158,20 ${tipX},${tipY} C176,66 154,60 174,78 Z`}
            fill="#DC2626"
            stroke={INK}
            strokeWidth="6"
            strokeLinejoin="round"
          />
          <rect
            x="76"
            y="68"
            width="108"
            height="19"
            rx="10"
            fill="#F8FAFC"
            stroke={INK}
            strokeWidth="5.5"
          />
          <circle
            cx={tipX + 4}
            cy={tipY + 2}
            r="14"
            fill="#F8FAFC"
            stroke={INK}
            strokeWidth="5.5"
          />
          <path d="M104,58 C122,40 144,38 164,46" stroke="rgba(255,255,255,0.35)" strokeWidth="4.5" strokeLinecap="round" fill="none" />
        </g>
      );
    }
    return null;
  };

  const renderFace = () => {
    const leftEyeX = 113 + gazeX;
    const rightEyeX = 147 + gazeX;
    const eyeY = 102;

    const renderEyes = () => {
      if (isBlinking || character.expression === "tired") {
        return (
          <g stroke={INK} strokeWidth="5" strokeLinecap="round">
            <line x1={leftEyeX - 7} y1={eyeY + 2} x2={leftEyeX + 7} y2={eyeY + 2} />
            <line x1={rightEyeX - 7} y1={eyeY + 2} x2={rightEyeX + 7} y2={eyeY + 2} />
          </g>
        );
      }
      if (character.expression === "shocked" || character.expression === "scared") {
        return (
          <g>
            <circle cx={leftEyeX} cy={eyeY} r="9" fill="#FFFFFF" stroke={INK} strokeWidth="4" />
            <circle cx={leftEyeX} cy={eyeY} r="3.5" fill={INK} />
            <circle cx={rightEyeX} cy={eyeY} r="9" fill="#FFFFFF" stroke={INK} strokeWidth="4" />
            <circle cx={rightEyeX} cy={eyeY} r="3.5" fill={INK} />
          </g>
        );
      }
      if (character.expression === "happy" || character.expression === "proud") {
        return (
          <g stroke={INK} strokeWidth="5" strokeLinecap="round" fill="none">
            <path d={`M${leftEyeX - 7},${eyeY + 2} Q${leftEyeX},${eyeY - 8} ${leftEyeX + 7},${eyeY + 2}`} />
            <path d={`M${rightEyeX - 7},${eyeY + 2} Q${rightEyeX},${eyeY - 8} ${rightEyeX + 7},${eyeY + 2}`} />
          </g>
        );
      }
      if (character.expression === "sad") {
        return (
          <g>
            <circle cx={leftEyeX} cy={eyeY + 3} r="5.5" fill={INK} />
            <circle cx={rightEyeX} cy={eyeY + 3} r="5.5" fill={INK} />
            <path d={`M${rightEyeX + 6},${eyeY + 12} Q${rightEyeX + 10},${eyeY + 20} ${rightEyeX + 6},${eyeY + 24} Q${rightEyeX + 2},${eyeY + 20} ${rightEyeX + 6},${eyeY + 12} Z`} fill="#38BDF8" />
          </g>
        );
      }
      return (
        <g fill={INK}>
          <circle cx={leftEyeX} cy={eyeY} r="5.5" />
          <circle cx={rightEyeX} cy={eyeY} r="5.5" />
        </g>
      );
    };

    const renderBrows = () => {
      switch (character.expression) {
        case "angry":
          return (
            <g stroke={INK} strokeWidth="5" strokeLinecap="round">
              <line x1="101" y1="84" x2="122" y2="93" />
              <line x1="159" y1="84" x2="138" y2="93" />
            </g>
          );
        case "shocked":
        case "scared":
          return (
            <g stroke={INK} strokeWidth="4.5" strokeLinecap="round" fill="none">
              <path d="M103,82 Q113,72 123,82" />
              <path d="M137,82 Q147,72 157,82" />
            </g>
          );
        case "sad":
        case "tired":
          return (
            <g stroke={INK} strokeWidth="4.5" strokeLinecap="round">
              <line x1="102" y1="90" x2="121" y2="83" />
              <line x1="158" y1="90" x2="139" y2="83" />
            </g>
          );
        case "thinking":
          return (
            <g stroke={INK} strokeWidth="4.5" strokeLinecap="round">
              <line x1="103" y1="88" x2="122" y2="88" />
              <line x1="138" y1="85" x2="157" y2="79" />
            </g>
          );
        case "proud":
          return (
            <g stroke={INK} strokeWidth="4.5" strokeLinecap="round" fill="none">
              <path d="M103,86 Q113,78 123,86" />
              <path d="M137,86 Q147,78 157,86" />
            </g>
          );
        default:
          return null;
      }
    };

    const renderMouth = () => {
      if (isSpeaking && activeWord) {
        if (viseme === "wide_a") {
          return <ellipse cx="130" cy="129" rx="12" ry={9 + mouthOpen * 5} fill={INK} />;
        }
        if (viseme === "round_o") {
          return <ellipse cx="130" cy="129" rx="8.5" ry={9 + mouthOpen * 4} fill={INK} />;
        }
        if (viseme === "smile_e") {
          return (
            <path
              d="M114,125 Q130,140 146,125 Q130,130 114,125 Z"
              fill={INK}
              stroke={INK}
              strokeWidth="3"
            />
          );
        }
        if (viseme === "narrow_f") {
          return <rect x="118" y="126" width="24" height="6" rx="3" fill={INK} />;
        }
        return <line x1="118" y1="128" x2="142" y2="128" stroke={INK} strokeWidth="5.5" strokeLinecap="round" />;
      }
      if (isSpeaking && mouthOpen > 0.22) {
        return <ellipse cx="130" cy="128" rx={11} ry={4 + mouthOpen * 9} fill={INK} />;
      }
      switch (character.expression) {
        case "happy":
        case "proud":
          return <path d="M112,123 Q130,141 148,123" stroke={INK} strokeWidth="5" strokeLinecap="round" fill="none" />;
        case "angry":
        case "sad":
          return <path d="M115,134 Q130,122 145,134" stroke={INK} strokeWidth="5" strokeLinecap="round" fill="none" />;
        case "shocked":
          return <ellipse cx="130" cy="130" rx="9" ry="12" fill={INK} />;
        case "scared":
          return <path d="M114,132 Q122,126 130,132 Q138,138 146,132" stroke={INK} strokeWidth="5" strokeLinecap="round" fill="none" />;
        case "thinking":
          return <line x1="120" y1="129" x2="142" y2="126" stroke={INK} strokeWidth="5" strokeLinecap="round" />;
        case "tired":
          return <ellipse cx="130" cy="131" rx="7" ry="5" fill="none" stroke={INK} strokeWidth="4" />;
        default:
          return <line x1="118" y1="128" x2="142" y2="128" stroke={INK} strokeWidth="5" strokeLinecap="round" />;
      }
    };

    return (
      <g>
        {renderBrows()}
        {renderEyes()}
        {renderMouth()}
      </g>
    );
  };

  return (
    <div
      style={{
        position: "absolute",
        left: px,
        top: py,
        width,
        height,
        transform: `translate(-50%, -92%) scale(${baseScale * enterScale}) ${character.flipX ? "scaleX(-1)" : ""} ${isLying ? "rotate(-90deg)" : ""}`,
        transformOrigin: "50% 92%",
        pointerEvents: "none",
      }}
    >
      <svg
        width={width}
        height={height}
        viewBox="0 0 260 400"
        style={{
          overflow: "visible",
          filter: "drop-shadow(0 0 3px rgba(248,250,252,0.75)) drop-shadow(0 6px 14px rgba(0,0,0,0.45))",
        }}
      >
        <ellipse
          cx="130"
          cy="368"
          rx={isJumping ? 46 : 64}
          ry={isJumping ? 10 : 14}
          fill={`rgba(15, 23, 42, ${isJumping ? 0.14 : 0.24})`}
        />
        <g transform={`translate(0, ${walkBounce}) rotate(${bodyLeanDeg}, 130, 320)`}>
          {isRunning ? (
            <g stroke="rgba(224,242,254,0.65)" strokeWidth="5.5" strokeLinecap="round">
              <line x1={-18 - ((sceneFrame * 9) % 24)} y1="120" x2={56 - ((sceneFrame * 9) % 18)} y2="120" />
              <line x1={-36 - ((sceneFrame * 11) % 30)} y1="184" x2={48 - ((sceneFrame * 11) % 20)} y2="184" opacity="0.85" />
              <line x1={-24 - ((sceneFrame * 10) % 22)} y1="248" x2={54 - ((sceneFrame * 10) % 16)} y2="248" opacity="0.72" />
              <line x1={-40 - ((sceneFrame * 8) % 28)} y1="306" x2={34 - ((sceneFrame * 8) % 14)} y2="306" opacity="0.58" />
            </g>
          ) : null}
          {renderLegs()}
          <g transform={`translate(0, ${breathY})`}>
            {renderArms()}
            {renderOutfit()}
            {renderAccessoryTorso()}
            <g transform={`translate(0, ${headBob}) rotate(${headTilt}, 130, 148)`}>
              <circle cx="130" cy="108" r="48" fill={skinColor} stroke={INK} strokeWidth={STROKE} />
              {renderHair()}
              {renderFace()}
              {character.outfit === "astronaut" ? (
                <g>
                  <circle cx="130" cy="108" r="56" fill="rgba(56,189,248,0.16)" stroke={INK} strokeWidth="8" />
                  <path d="M92,90 Q112,68 142,74" stroke="rgba(255,255,255,0.65)" strokeWidth="6" strokeLinecap="round" fill="none" />
                </g>
              ) : null}
              {renderAccessoryHead()}
            </g>
          </g>
        </g>
      </svg>
    </div>
  );
};
