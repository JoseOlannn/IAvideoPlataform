import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useVideoConfig } from "remotion";
import type {
  CharacterBodyType,
  HeldProp3D,
  SceneActionSpec,
  SceneCharacter,
} from "../../types/video";
import {
  evaluateAction3D,
  mapPoseToAction3D,
} from "../../lib/animation/actionEngine3d.mjs";
import { classifyMouthViseme } from "../../lib/character/performance.mjs";

type CartoonActor3DProps = {
  character: SceneCharacter;
  sceneFrame: number;
  sceneDurationFrames: number;
  isSpeaking: boolean;
  activeWord?: string | null;
  wordProgress?: number;
  /** Posición base opcional en coordenadas 3D del escenario */
  position?: [number, number, number];
  /** Acción narrativa sobrescrita desde scene.scene_actions */
  sceneAction?: SceneActionSpec | null;
};

type BodyProfile = {
  torsoRadius: number;
  torsoLen: number;
  torsoScaleX: number;
  legLen: number;
  legRadius: number;
  armLen: number;
  armRadius: number;
  headScale: number;
  heightScale: number;
};

const BODY_PROFILES: Record<CharacterBodyType, BodyProfile> = {
  average: {
    torsoRadius: 0.39,
    torsoLen: 0.68,
    torsoScaleX: 1.0,
    legLen: 0.86,
    legRadius: 0.08,
    armLen: 0.66,
    armRadius: 0.072,
    headScale: 1.0,
    heightScale: 1.0,
  },
  slim: {
    torsoRadius: 0.31,
    torsoLen: 0.72,
    torsoScaleX: 0.9,
    legLen: 0.92,
    legRadius: 0.068,
    armLen: 0.68,
    armRadius: 0.06,
    headScale: 0.96,
    heightScale: 1.02,
  },
  muscular: {
    torsoRadius: 0.45,
    torsoLen: 0.72,
    torsoScaleX: 1.18,
    legLen: 0.88,
    legRadius: 0.098,
    armLen: 0.68,
    armRadius: 0.095,
    headScale: 0.94,
    heightScale: 1.04,
  },
  stocky: {
    torsoRadius: 0.46,
    torsoLen: 0.62,
    torsoScaleX: 1.12,
    legLen: 0.76,
    legRadius: 0.095,
    armLen: 0.62,
    armRadius: 0.086,
    headScale: 1.02,
    heightScale: 0.94,
  },
  tall: {
    torsoRadius: 0.35,
    torsoLen: 0.8,
    torsoScaleX: 0.95,
    legLen: 1.02,
    legRadius: 0.076,
    armLen: 0.76,
    armRadius: 0.068,
    headScale: 0.92,
    heightScale: 1.1,
  },
  child: {
    torsoRadius: 0.3,
    torsoLen: 0.5,
    torsoScaleX: 0.95,
    legLen: 0.64,
    legRadius: 0.065,
    armLen: 0.5,
    armRadius: 0.06,
    headScale: 1.12,
    heightScale: 0.76,
  },
  elder: {
    torsoRadius: 0.38,
    torsoLen: 0.64,
    torsoScaleX: 0.98,
    legLen: 0.8,
    legRadius: 0.076,
    armLen: 0.64,
    armRadius: 0.068,
    headScale: 1.02,
    heightScale: 0.95,
  },
};

function drawFaceCanvas(
  canvas: HTMLCanvasElement,
  opts: {
    expression: string;
    blink: boolean;
    mouthOpen: number;
    mouthWidth: number;
    skinTone: string;
    hairColor: string;
    hasGlasses: boolean;
    facialHair: string;
    gender: string;
    hairStyle: string;
    lookX: number;
  }
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  const {
    expression,
    blink,
    mouthOpen,
    mouthWidth,
    skinTone,
    hairColor,
    hasGlasses,
    facialHair,
    gender,
    hairStyle,
    lookX,
  } = opts;

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = skinTone;
  ctx.fillRect(0, 0, w, h);

  // Sombreado lateral sutil para sensación de volumen
  const grad = ctx.createRadialGradient(w * 0.45, h * 0.45, 25, w * 0.5, h * 0.5, w * 0.62);
  grad.addColorStop(0, "rgba(255,255,255,0.12)");
  grad.addColorStop(1, "rgba(0,0,0,0.14)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Rubor sutil
  ctx.fillStyle = gender === "female" ? "rgba(244, 114, 130, 0.24)" : "rgba(244, 114, 114, 0.14)";
  ctx.beginPath();
  ctx.ellipse(w * 0.28, h * 0.57, 22, 12, 0, 0, Math.PI * 2);
  ctx.ellipse(w * 0.72, h * 0.57, 22, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Flequillo frontal según peinado (no cubrir frente si es calvo/nemes/headband)
  if (hairStyle !== "bald" && hairStyle !== "none" && hairStyle !== "nemes") {
    ctx.fillStyle = hairColor;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w, 0);
    if (hairStyle === "bob" || hairStyle === "long") {
      ctx.lineTo(w, h * 0.36);
      ctx.quadraticCurveTo(w * 0.78, h * 0.24, w * 0.5, h * 0.3);
      ctx.quadraticCurveTo(w * 0.22, h * 0.24, 0, h * 0.36);
    } else if (hairStyle === "curly") {
      ctx.lineTo(w, h * 0.33);
      for (let i = 5; i >= 0; i -= 1) {
        const cx = (i + 0.5) * (w / 6);
        ctx.arc(cx, h * 0.29, w / 12, 0, Math.PI, false);
      }
    } else {
      ctx.lineTo(w, h * 0.32);
      ctx.quadraticCurveTo(w * 0.74, h * 0.25, w * 0.58, h * 0.34);
      ctx.quadraticCurveTo(w * 0.44, h * 0.22, w * 0.28, h * 0.34);
      ctx.quadraticCurveTo(w * 0.12, h * 0.25, 0, h * 0.32);
    }
    ctx.closePath();
    ctx.fill();
  }

  // Ojos
  const eyeY = h * 0.49;
  const lx = w * 0.39 + lookX * 5;
  const rx = w * 0.61 + lookX * 5;
  ctx.strokeStyle = "#111827";
  ctx.fillStyle = "#111827";
  ctx.lineCap = "round";

  if (blink) {
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(lx - 14, eyeY);
    ctx.lineTo(lx + 14, eyeY);
    ctx.moveTo(rx - 14, eyeY);
    ctx.lineTo(rx + 14, eyeY);
    ctx.stroke();
  } else if (expression === "happy" || expression === "proud") {
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(lx, eyeY + 6, 13, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(rx, eyeY + 6, 13, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  } else if (expression === "shocked" || expression === "scared") {
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = "#111827";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(lx, eyeY, 16, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(rx, eyeY, 16, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#111827";
    ctx.beginPath();
    ctx.arc(lx, eyeY, 6.5, 0, Math.PI * 2);
    ctx.arc(rx, eyeY, 6.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.ellipse(lx, eyeY, 10, 14, 0, 0, Math.PI * 2);
    ctx.ellipse(rx, eyeY, 10, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(lx - 3, eyeY - 4, 3.5, 0, Math.PI * 2);
    ctx.arc(rx - 3, eyeY - 4, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pestañas femeninas
  if (gender === "female" && !blink) {
    ctx.strokeStyle = "#111827";
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(lx - 10, eyeY - 10);
    ctx.lineTo(lx - 18, eyeY - 16);
    ctx.moveTo(rx + 10, eyeY - 10);
    ctx.lineTo(rx + 18, eyeY - 16);
    ctx.stroke();
  }

  // Nariz sutil cartoon
  ctx.strokeStyle = "rgba(17,24,39,0.28)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.555, 6, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();

  // Cejas
  ctx.strokeStyle = hairStyle === "bald" ? "#475569" : hairColor;
  ctx.lineWidth = gender === "female" ? 5.5 : 8;
  const browY = h * 0.39;
  if (expression === "angry") {
    ctx.beginPath();
    ctx.moveTo(lx - 16, browY - 5);
    ctx.lineTo(lx + 14, browY + 7);
    ctx.moveTo(rx - 14, browY + 7);
    ctx.lineTo(rx + 16, browY - 5);
    ctx.stroke();
  } else if (expression === "sad" || expression === "scared" || expression === "tired") {
    ctx.beginPath();
    ctx.moveTo(lx - 15, browY + 6);
    ctx.lineTo(lx + 14, browY - 4);
    ctx.moveTo(rx - 14, browY - 4);
    ctx.lineTo(rx + 15, browY + 6);
    ctx.stroke();
  } else if (expression === "shocked") {
    ctx.beginPath();
    ctx.moveTo(lx - 14, browY - 12);
    ctx.quadraticCurveTo(lx, browY - 22, lx + 14, browY - 12);
    ctx.moveTo(rx - 14, browY - 12);
    ctx.quadraticCurveTo(rx, browY - 22, rx + 14, browY - 12);
    ctx.stroke();
  } else if (expression === "thinking") {
    ctx.beginPath();
    ctx.moveTo(lx - 14, browY);
    ctx.lineTo(lx + 14, browY);
    ctx.moveTo(rx - 14, browY - 9);
    ctx.lineTo(rx + 14, browY - 2);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(lx - 13, browY);
    ctx.lineTo(lx + 13, browY - 2);
    ctx.moveTo(rx - 13, browY - 2);
    ctx.lineTo(rx + 13, browY);
    ctx.stroke();
  }

  // Lentes
  if (hasGlasses) {
    ctx.strokeStyle = "#111827";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(lx, eyeY, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(rx, eyeY, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(lx + 22, eyeY);
    ctx.lineTo(rx - 22, eyeY);
    ctx.stroke();
  }

  // Vello facial diferenciado
  if (facialHair === "beard") {
    ctx.fillStyle = hairColor === "#CBD5E1" || hairColor === "#E2E8F0" ? "#94A3B8" : hairColor;
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.80, 62, 42, 0, 0, Math.PI);
    ctx.fill();
    ctx.strokeStyle = "rgba(17,24,39,0.28)";
    ctx.lineWidth = 3;
    ctx.stroke();
  } else if (facialHair === "goatee") {
    ctx.fillStyle = hairColor;
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.79, 24, 24, 0, 0, Math.PI);
    ctx.fill();
  } else if (facialHair === "mustache") {
    ctx.strokeStyle = hairColor;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(w * 0.36, h * 0.62);
    ctx.quadraticCurveTo(w * 0.5, h * 0.58, w * 0.64, h * 0.62);
    ctx.stroke();
  }

  // Boca con lip-sync
  const mouthY = h * 0.67;
  ctx.strokeStyle = "#111827";
  ctx.fillStyle = gender === "female" ? "#BE123C" : "#7F1D1D";
  ctx.lineWidth = 7;
  if (mouthOpen > 0.16) {
    const mw = 14 + mouthWidth * 18;
    const mh = 6 + mouthOpen * 22;
    ctx.beginPath();
    ctx.ellipse(w * 0.5, mouthY + 2, mw, mh, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (mouthOpen > 0.45) {
      ctx.fillStyle = "#F8FAFC";
      ctx.fillRect(w * 0.5 - mw * 0.55, mouthY - mh * 0.52, mw * 1.1, 6);
    }
  } else if (expression === "happy" || expression === "proud") {
    ctx.beginPath();
    ctx.arc(w * 0.5, mouthY - 8, 22, Math.PI * 0.18, Math.PI * 0.82);
    ctx.stroke();
  } else if (expression === "sad" || expression === "angry" || expression === "scared") {
    ctx.beginPath();
    ctx.arc(w * 0.5, mouthY + 18, 18, Math.PI * 1.18, Math.PI * 1.82);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(w * 0.5 - 16, mouthY + 2);
    ctx.lineTo(w * 0.5 + 16, mouthY + 2);
    ctx.stroke();
  }
}

/** Props 3D reales sostenidos en la mano (mazo, cincel, linterna con haz, papiro, antorcha, etc.) */
const HeldPropMesh: React.FC<{
  prop: HeldProp3D | undefined;
  side: "left" | "right";
  t: number;
  effectPulse: number;
}> = ({ prop, side, t, effectPulse }) => {
  if (!prop || prop === "none") return null;

  if (side === "left") {
    if (prop === "chisel" || prop === "mallet") {
      // Cincel sostenido en mano izquierda cuando está tallando
      return (
        <group position={[0, -0.05, 0.14]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.025, 0.015, 0.34, 8]} />
            <meshStandardMaterial color="#94A3B8" metalness={0.75} roughness={0.3} />
          </mesh>
        </group>
      );
    }
    if (prop === "stone_block") {
      // Bloque de piedra sostenido frente al pecho entre ambas manos
      return (
        <group position={[0.45, 0.02, 0.34]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.72, 0.44, 0.44]} />
            <meshStandardMaterial color="#D6B174" roughness={0.92} />
          </mesh>
        </group>
      );
    }
    if (prop === "papyrus_scroll") {
      return (
        <group position={[0.08, 0.04, 0.18]} rotation={[0.25, 0.2, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.42, 0.28, 0.02]} />
            <meshStandardMaterial color="#FEF3C7" roughness={0.9} />
          </mesh>
          <mesh position={[-0.22, 0, 0]}>
            <cylinderGeometry args={[0.03, 0.03, 0.32, 8]} />
            <meshStandardMaterial color="#92400E" />
          </mesh>
          <mesh position={[0.22, 0, 0]}>
            <cylinderGeometry args={[0.03, 0.03, 0.32, 8]} />
            <meshStandardMaterial color="#92400E" />
          </mesh>
        </group>
      );
    }
    return null;
  }

  // Mano derecha
  switch (prop) {
    case "mallet":
    case "chisel":
      return (
        <group position={[0, -0.06, 0.12]} rotation={[0.9, 0, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.026, 0.026, 0.42, 8]} />
            <meshStandardMaterial color="#78350F" roughness={0.75} />
          </mesh>
          <mesh position={[0, 0.22, 0]} castShadow>
            <boxGeometry args={[0.16, 0.16, 0.28]} />
            <meshStandardMaterial color="#A16207" roughness={0.7} />
          </mesh>
        </group>
      );
    case "flashlight": {
      const flicker = 0.85 + Math.sin(t * 11) * 0.1;
      return (
        <group position={[0, 0, 0.14]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.055, 0.04, 0.28, 10]} />
            <meshStandardMaterial color="#1E293B" metalness={0.6} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.15, 0]}>
            <cylinderGeometry args={[0.05, 0.05, 0.02, 10]} />
            <meshBasicMaterial color="#FEF9C3" />
          </mesh>
          {/* Cono de luz volumétrico real */}
          <mesh position={[0, 1.45, 0]}>
            <coneGeometry args={[0.72, 2.55, 14, 1, true]} />
            <meshBasicMaterial
              color="#FEF08A"
              transparent
              opacity={0.16 * flicker + effectPulse * 0.08}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
          <pointLight
            position={[0, 0.55, 0]}
            intensity={2.8 * flicker}
            color="#FEF3C7"
            distance={6.5}
          />
        </group>
      );
    }
    case "magnifying_glass":
      return (
        <group position={[0, 0.05, 0.15]} rotation={[0.4, 0, 0]}>
          <mesh>
            <cylinderGeometry args={[0.02, 0.02, 0.24, 8]} />
            <meshStandardMaterial color="#451A03" />
          </mesh>
          <mesh position={[0, 0.2, 0]}>
            <torusGeometry args={[0.12, 0.02, 8, 18]} />
            <meshStandardMaterial color="#D97706" metalness={0.8} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.2, 0]}>
            <circleGeometry args={[0.105, 16]} />
            <meshBasicMaterial color="#BAE6FD" transparent opacity={0.45} side={THREE.DoubleSide} />
          </mesh>
        </group>
      );
    case "torch": {
      const f = 1 + Math.sin(t * 15) * 0.18;
      return (
        <group position={[0, 0.16, 0.08]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.032, 0.025, 0.55, 8]} />
            <meshStandardMaterial color="#78350F" />
          </mesh>
          <mesh position={[0, 0.34, 0]} scale={[f, f * 1.15, f]}>
            <coneGeometry args={[0.09, 0.24, 8]} />
            <meshBasicMaterial color="#F97316" />
          </mesh>
          <mesh position={[0, 0.32, 0]} scale={[0.7 * f, 0.8 * f, 0.7 * f]}>
            <coneGeometry args={[0.06, 0.16, 8]} />
            <meshBasicMaterial color="#FEF08A" />
          </mesh>
          <pointLight position={[0, 0.42, 0]} intensity={2.4 * f} color="#FB923C" distance={6} />
        </group>
      );
    }
    case "flask":
      return (
        <group position={[0, 0.05, 0.12]}>
          <mesh castShadow>
            <coneGeometry args={[0.13, 0.26, 12]} />
            <meshStandardMaterial color="#22D3EE" emissive="#06B6D4" emissiveIntensity={0.75} transparent opacity={0.85} />
          </mesh>
          <mesh position={[0, 0.17, 0]}>
            <cylinderGeometry args={[0.04, 0.05, 0.1, 8]} />
            <meshStandardMaterial color="#E2E8F0" transparent opacity={0.75} />
          </mesh>
        </group>
      );
    case "pointer":
      return (
        <group position={[0, 0.06, 0.28]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh>
            <cylinderGeometry args={[0.015, 0.018, 0.65, 8]} />
            <meshStandardMaterial color="#E2E8F0" metalness={0.7} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.34, 0]}>
            <sphereGeometry args={[0.032, 8, 8]} />
            <meshBasicMaterial color="#EF4444" />
          </mesh>
        </group>
      );
    case "tablet":
      return (
        <group position={[0, 0.05, 0.16]} rotation={[-0.45, 0, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.32, 0.24, 0.025]} />
            <meshStandardMaterial color="#0F172A" />
          </mesh>
          <mesh position={[0, 0, 0.016]}>
            <planeGeometry args={[0.27, 0.19]} />
            <meshBasicMaterial color="#38BDF8" />
          </mesh>
        </group>
      );
    case "briefcase":
      return (
        <group position={[0, -0.18, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.14, 0.34, 0.44]} />
            <meshStandardMaterial color="#451A03" roughness={0.55} />
          </mesh>
        </group>
      );
    case "key":
      return (
        <group position={[0, 0.04, 0.1]} rotation={[0.4, 0, 0]}>
          <mesh>
            <torusGeometry args={[0.05, 0.014, 6, 12]} />
            <meshStandardMaterial color="#FACC15" metalness={0.85} roughness={0.25} />
          </mesh>
          <mesh position={[0, -0.12, 0]}>
            <cylinderGeometry args={[0.012, 0.012, 0.2, 6]} />
            <meshStandardMaterial color="#FACC15" metalness={0.85} roughness={0.25} />
          </mesh>
        </group>
      );
    case "rope":
      return (
        <group position={[0, -0.18, 0.42]} rotation={[1.18, 0, 0]}>
          <mesh>
            <cylinderGeometry args={[0.028, 0.028, 1.45, 8]} />
            <meshStandardMaterial color="#B45309" roughness={0.95} />
          </mesh>
        </group>
      );
    default:
      return null;
  }
};

/** Cabello y sombreros 3D reales */
const HairAndHat3D: React.FC<{
  hairStyle: string;
  hairColor: string;
  accessory: string;
  outfit: string;
  t: number;
}> = ({ hairStyle, hairColor, accessory, outfit, t }) => {
  const sway = Math.sin(t * 3.1) * 0.12;
  const isDetective = outfit === "detective" || accessory === "hat";

  return (
    <>
      {hairStyle === "ponytail" ? (
        <group position={[0, 0.12, -0.46]} rotation={[0.35, 0, sway]}>
          <mesh castShadow>
            <capsuleGeometry args={[0.14, 0.48, 8, 12]} />
            <meshStandardMaterial color={hairColor} roughness={0.78} />
          </mesh>
        </group>
      ) : null}

      {hairStyle === "bun" ? (
        <mesh position={[0, 0.42, -0.36]} castShadow>
          <sphereGeometry args={[0.24, 14, 14]} />
          <meshStandardMaterial color={hairColor} roughness={0.78} />
        </mesh>
      ) : null}

      {hairStyle === "long" ? (
        <mesh position={[0, -0.25, -0.32]} castShadow>
          <boxGeometry args={[1.05, 0.92, 0.36]} />
          <meshStandardMaterial color={hairColor} roughness={0.78} />
        </mesh>
      ) : null}

      {hairStyle === "bob" ? (
        <mesh position={[0, -0.1, -0.22]} castShadow>
          <cylinderGeometry args={[0.56, 0.62, 0.62, 16]} />
          <meshStandardMaterial color={hairColor} roughness={0.76} />
        </mesh>
      ) : null}

      {hairStyle === "curly" ? (
        <>
          {[-0.36, -0.14, 0.14, 0.36].map((cx, idx) => (
            <mesh key={idx} position={[cx, 0.48, -0.05]} castShadow>
              <sphereGeometry args={[0.22, 10, 10]} />
              <meshStandardMaterial color={hairColor} roughness={0.88} />
            </mesh>
          ))}
        </>
      ) : null}

      {hairStyle === "headband" ? (
        <mesh position={[0, 0.25, 0.04]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.52, 0.048, 8, 22]} />
          <meshStandardMaterial color="#FEF3C7" roughness={0.8} />
        </mesh>
      ) : null}

      {/* Tocado Nemes egipcio real solo cuando hairStyle === "nemes" */}
      {hairStyle === "nemes" ? (
        <group>
          <mesh position={[0, 0.28, -0.06]} castShadow>
            <cylinderGeometry args={[0.64, 0.54, 0.42, 18]} />
            <meshStandardMaterial color="#1D4ED8" roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.34, 0.02]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.56, 0.045, 8, 22]} />
            <meshStandardMaterial color="#FACC15" metalness={0.7} roughness={0.28} />
          </mesh>
          <mesh position={[-0.5, -0.25, -0.08]} rotation={[0, 0, 0.16]} castShadow>
            <boxGeometry args={[0.24, 0.72, 0.3]} />
            <meshStandardMaterial color="#1E3A8A" roughness={0.6} />
          </mesh>
          <mesh position={[0.5, -0.25, -0.08]} rotation={[0, 0, -0.16]} castShadow>
            <boxGeometry args={[0.24, 0.72, 0.3]} />
            <meshStandardMaterial color="#1E3A8A" roughness={0.6} />
          </mesh>
        </group>
      ) : null}

      {/* Fedora detective / sombrero */}
      {isDetective ? (
        <group position={[0, 0.5, -0.02]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.78, 0.82, 0.06, 22]} />
            <meshStandardMaterial color={outfit === "detective" ? "#1E293B" : "#44403C"} roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.2, 0]} castShadow>
            <cylinderGeometry args={[0.36, 0.45, 0.36, 18]} />
            <meshStandardMaterial color={outfit === "detective" ? "#0F172A" : "#292524"} roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.08, 0]}>
            <cylinderGeometry args={[0.455, 0.455, 0.07, 18]} />
            <meshStandardMaterial color="#D97706" roughness={0.45} />
          </mesh>
        </group>
      ) : null}

      {/* Corona */}
      {accessory === "crown" ? (
        <mesh position={[0, 0.58, 0]} castShadow>
          <cylinderGeometry args={[0.42, 0.36, 0.28, 6]} />
          <meshStandardMaterial color="#FACC15" metalness={0.85} roughness={0.22} />
        </mesh>
      ) : null}

      {/* Gorro navideño */}
      {accessory === "santa_hat" ? (
        <group position={[0, 0.52, -0.04]}>
          <mesh castShadow>
            <coneGeometry args={[0.46, 0.78, 16]} />
            <meshStandardMaterial color="#DC2626" roughness={0.75} />
          </mesh>
          <mesh position={[0, -0.32, 0]}>
            <torusGeometry args={[0.44, 0.08, 8, 20]} />
            <meshStandardMaterial color="#F8FAFC" />
          </mesh>
          <mesh position={[0, 0.42, 0]}>
            <sphereGeometry args={[0.11, 10, 10]} />
            <meshStandardMaterial color="#F8FAFC" />
          </mesh>
        </group>
      ) : null}
    </>
  );
};

export const CartoonActor3D: React.FC<CartoonActor3DProps> = ({
  character,
  sceneFrame,
  sceneDurationFrames,
  isSpeaking,
  activeWord = null,
  wordProgress = 0.5,
  position,
  sceneAction = null,
}) => {
  const { fps } = useVideoConfig();
  const t = sceneFrame / Math.max(1, fps);
  const progress = Math.min(1, sceneFrame / Math.max(1, sceneDurationFrames));

  const bodyType: CharacterBodyType =
    character.body_type ||
    (character.age_stage === "senior" ? "elder" : "average");
  const bp = BODY_PROFILES[bodyType] || BODY_PROFILES.average;
  const gender = character.gender || "male";
  const outfit = character.outfit || "casual";
  const hairStyle =
    character.hair_style ||
    (outfit === "egyptian_architect" ? "nemes" : gender === "female" ? "ponytail" : "short");

  const faceCanvas = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    return c;
  }, []);

  const faceTexture = useMemo(() => {
    const tex = new THREE.CanvasTexture(faceCanvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [faceCanvas]);

  useEffect(() => {
    return () => {
      faceTexture.dispose();
    };
  }, [faceTexture]);

  const skinTone = character.skin_tone || "#F2C6A0";
  const hairColor =
    character.hair_color ||
    (character.age_stage === "senior" ? "#CBD5E1" : "#271F1B");
  const isDoctor = outfit === "doctor" || outfit === "scientist";
  const isSuit = outfit === "suit";
  const isEgyptWorker = outfit === "egyptian_worker";
  const isEgyptArchitect = outfit === "egyptian_architect";
  const isDetective = outfit === "detective";
  const isEngineer = outfit === "engineer";

  const torsoColor =
    character.outfit_color ||
    (isEgyptWorker
      ? skinTone
      : isEgyptArchitect
        ? "#FEFCE8"
        : isDetective
          ? "#334155"
          : isEngineer
            ? "#0284C7"
            : isDoctor
              ? "#F8FAFC"
              : isSuit
                ? "#1E293B"
                : outfit === "student"
                  ? "#10B981"
                  : "#1D4ED8");

  const sleeveColor = isEgyptWorker ? skinTone : torsoColor;
  const legColor = isEgyptWorker
    ? skinTone
    : isEgyptArchitect
      ? "#FEF3C7"
      : isDetective
        ? "#0F172A"
        : "#1E293B";

  const hasGlasses =
    character.accessory === "glasses" || isDoctor || isEngineer;
  const facialHair =
    character.facial_hair || (character.age_stage === "senior" && gender !== "female" ? "beard" : "none");
  const hasStetho = character.accessory === "stethoscope" || isDoctor;

  // Lip-sync real con visemas en español
  const viseme = isSpeaking
    ? classifyMouthViseme(activeWord || "", wordProgress)
    : "rest";
  const mouthMap: Record<string, { open: number; width: number }> = {
    rest: { open: 0.0, width: 0.5 },
    closed: { open: 0.04, width: 0.4 },
    wide: { open: 0.78, width: 0.9 },
    open: { open: 0.92, width: 0.7 },
    round: { open: 0.65, width: 0.35 },
    mid: { open: 0.42, width: 0.6 },
  };
  const m = mouthMap[String(viseme)] ?? {
    open: isSpeaking ? 0.45 : 0.0,
    width: 0.55,
  };
  const blinkSeed = (character.id || "a").charCodeAt(0) % 29;
  const blink = (sceneFrame + blinkSeed) % 94 >= 90;
  const lookX = Math.sin(t * 1.15 + blinkSeed) * 0.55;

  drawFaceCanvas(faceCanvas, {
    expression: character.expression || "neutral",
    blink,
    mouthOpen: m.open,
    mouthWidth: m.width,
    skinTone,
    hairColor,
    hasGlasses,
    facialHair,
    gender,
    hairStyle,
    lookX,
  });
  faceTexture.needsUpdate = true;

  // Action Engine 3D: toma scene_actions > character.action_name > mapeo de pose
  const actionName =
    sceneAction?.action ||
    character.action_name ||
    mapPoseToAction3D(character.pose);
  const startP = sceneAction?.startProgress ?? 0;
  const endP = sceneAction?.endProgress ?? 1;
  const localActionP = Math.max(
    0,
    Math.min(1, (progress - startP) / Math.max(0.05, endP - startP))
  );
  const facingDeg = character.facing_deg ?? (character.flipX ? 180 : 0);

  const act = evaluateAction3D({
    action: actionName,
    progress: localActionP,
    t,
    isSpeaking,
    facingDeg,
    phaseOffset: character.action_phase ?? (blinkSeed * 0.13),
  });

  // Posición mundial X/Z (acepta múltiples personajes lado a lado sin recorte)
  const rawBaseX = position
    ? position[0]
    : ((character.x ?? 50) - 50) * 0.044;
  const baseX = Math.max(-2.2, Math.min(2.2, rawBaseX));
  const moveX =
    character.move_to_x !== undefined
      ? ((character.move_to_x - (character.x ?? 50)) * 0.044) * progress
      : 0;
  const baseZ = position ? position[2] : (character.z_depth ?? 0.0);
  const moveZ =
    character.move_to_z !== undefined
      ? (character.move_to_z - baseZ) * progress
      : 0;
  const baseY = position ? position[1] : 0;
  const scale =
    Math.max(0.6, Math.min(1.42, character.scale || 1.0)) * bp.heightScale;

  // Rotación real del cuerpo en Y según facing_deg
  const facingRad = (facingDeg * Math.PI) / 180;
  const upperLegLen = bp.legLen * 0.5;
  const lowerLegLen = bp.legLen * 0.5;
  const upperArmLen = bp.armLen * 0.5;
  const lowerArmLen = bp.armLen * 0.5;
  const hipPivotY = bp.legLen + 0.08;
  const torsoY = hipPivotY + bp.torsoLen * 0.62 + act.hipY;
  const headY = bp.torsoLen * 0.85 + 0.36;

  return (
    <group
      position={[baseX + moveX, baseY, baseZ + moveZ]}
      scale={[scale, scale, scale]}
      rotation={[0, facingRad, 0]}
    >
      {/* Pierna izquierda (2 segmentos: muslo -> rodilla -> espinilla -> pie) */}
      <group
        position={[-0.2 * bp.torsoScaleX, hipPivotY + act.hipY, 0]}
        rotation={[act.leftHipX, 0, 0]}
      >
        <mesh position={[0, -upperLegLen / 2, 0]} castShadow>
          <cylinderGeometry args={[bp.legRadius, bp.legRadius * 0.92, upperLegLen, 10]} />
          <meshStandardMaterial color={legColor} roughness={0.65} />
        </mesh>
        <group position={[0, -upperLegLen, 0]} rotation={[act.leftKneeX, 0, 0]}>
          <mesh position={[0, -lowerLegLen / 2, 0]} castShadow>
            <cylinderGeometry args={[bp.legRadius * 0.9, bp.legRadius * 0.82, lowerLegLen, 10]} />
            <meshStandardMaterial color={legColor} roughness={0.65} />
          </mesh>
          <mesh position={[0, -lowerLegLen, 0.09]} castShadow>
            <boxGeometry args={[0.17, 0.11, 0.28]} />
            <meshStandardMaterial
              color={isEgyptWorker || isEgyptArchitect ? "#92400E" : isDoctor ? "#F8FAFC" : "#0F172A"}
              roughness={0.55}
            />
          </mesh>
        </group>
      </group>

      {/* Pierna derecha (2 segmentos) */}
      <group
        position={[0.2 * bp.torsoScaleX, hipPivotY + act.hipY, 0]}
        rotation={[act.rightHipX, 0, 0]}
      >
        <mesh position={[0, -upperLegLen / 2, 0]} castShadow>
          <cylinderGeometry args={[bp.legRadius, bp.legRadius * 0.92, upperLegLen, 10]} />
          <meshStandardMaterial color={legColor} roughness={0.65} />
        </mesh>
        <group position={[0, -upperLegLen, 0]} rotation={[act.rightKneeX, 0, 0]}>
          <mesh position={[0, -lowerLegLen / 2, 0]} castShadow>
            <cylinderGeometry args={[bp.legRadius * 0.9, bp.legRadius * 0.82, lowerLegLen, 10]} />
            <meshStandardMaterial color={legColor} roughness={0.65} />
          </mesh>
          <mesh position={[0, -lowerLegLen, 0.09]} castShadow>
            <boxGeometry args={[0.17, 0.11, 0.28]} />
            <meshStandardMaterial
              color={isEgyptWorker || isEgyptArchitect ? "#92400E" : isDoctor ? "#F8FAFC" : "#0F172A"}
              roughness={0.55}
            />
          </mesh>
        </group>
      </group>

      {/* Faldellín / gabardina sobre pelvis */}
      {isEgyptWorker ? (
        <mesh position={[0, hipPivotY + act.hipY - 0.14, 0]} castShadow>
          <cylinderGeometry args={[bp.torsoRadius * 0.94, bp.torsoRadius * 1.15, 0.44, 14]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.85} />
        </mesh>
      ) : null}
      {isEgyptArchitect ? (
        <mesh position={[0, hipPivotY + act.hipY - 0.24, 0]} castShadow>
          <cylinderGeometry args={[bp.torsoRadius * 0.96, bp.torsoRadius * 1.2, 0.68, 16]} />
          <meshStandardMaterial color="#FEFCE8" roughness={0.82} />
        </mesh>
      ) : null}
      {isDetective ? (
        <mesh position={[0, hipPivotY + act.hipY - 0.18, 0]} castShadow>
          <cylinderGeometry args={[bp.torsoRadius * 1.0, bp.torsoRadius * 1.24, 0.54, 14]} />
          <meshStandardMaterial color="#334155" roughness={0.72} />
        </mesh>
      ) : null}

      {/* Torso articulado con inclinación y torsión reales */}
      <group
        position={[0, torsoY, 0]}
        rotation={[act.torsoLeanX, act.torsoTwistY, 0]}
      >
        <mesh castShadow receiveShadow scale={[bp.torsoScaleX, 1, 0.92]}>
          <capsuleGeometry args={[bp.torsoRadius, bp.torsoLen, 10, 16]} />
          <meshStandardMaterial color={torsoColor} roughness={0.68} />
        </mesh>

        {/* Detalles de vestuario por arquetipo */}
        {isEgyptWorker ? (
          <mesh position={[0, -bp.torsoLen * 0.45, 0]}>
            <cylinderGeometry args={[bp.torsoRadius * 1.04, bp.torsoRadius * 1.04, 0.1, 14]} />
            <meshStandardMaterial color="#D97706" roughness={0.7} />
          </mesh>
        ) : isEgyptArchitect ? (
          <mesh position={[0, bp.torsoLen * 0.34, 0.08]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[bp.torsoRadius * 0.74, 0.042, 8, 20]} />
            <meshStandardMaterial color="#FACC15" metalness={0.78} roughness={0.28} />
          </mesh>
        ) : isDetective ? (
          <>
            <mesh position={[0, -0.05, 0]}>
              <cylinderGeometry args={[bp.torsoRadius * 1.02, bp.torsoRadius * 1.02, 0.09, 14]} />
              <meshStandardMaterial color="#78350F" roughness={0.5} />
            </mesh>
            <mesh position={[0, 0.16, bp.torsoRadius * 0.92]}>
              <boxGeometry args={[0.14, 0.44, 0.04]} />
              <meshStandardMaterial color="#991B1B" />
            </mesh>
          </>
        ) : isEngineer ? (
          <>
            <mesh position={[0, 0.0, 0]}>
              <cylinderGeometry args={[bp.torsoRadius * 1.02, bp.torsoRadius * 1.02, 0.1, 14]} />
              <meshBasicMaterial color="#FACC15" />
            </mesh>
            <mesh position={[0, 0.24, 0]}>
              <cylinderGeometry args={[bp.torsoRadius * 0.98, bp.torsoRadius * 0.98, 0.08, 14]} />
              <meshBasicMaterial color="#FACC15" />
            </mesh>
          </>
        ) : isDoctor ? (
          <>
            <mesh position={[0, 0.14, bp.torsoRadius * 0.96]}>
              <sphereGeometry args={[0.04, 8, 8]} />
              <meshStandardMaterial color="#111827" />
            </mesh>
            <mesh position={[0, -0.06, bp.torsoRadius * 0.96]}>
              <sphereGeometry args={[0.04, 8, 8]} />
              <meshStandardMaterial color="#111827" />
            </mesh>
          </>
        ) : isSuit ? (
          <mesh position={[0, 0.05, bp.torsoRadius * 0.94]}>
            <boxGeometry args={[0.13, 0.56, 0.04]} />
            <meshStandardMaterial color="#DC2626" roughness={0.45} />
          </mesh>
        ) : null}

        {hasStetho ? (
          <mesh position={[0, 0.34, 0.24]} rotation={[0.9, 0, 0]}>
            <torusGeometry args={[0.24, 0.03, 8, 18, Math.PI]} />
            <meshStandardMaterial color="#1E293B" metalness={0.5} roughness={0.35} />
          </mesh>
        ) : null}

        {/* Brazo izquierdo (2 segmentos: hombro -> codo -> mano + prop) */}
        <group
          position={[-(bp.torsoRadius * bp.torsoScaleX + 0.07), bp.torsoLen * 0.38, 0]}
          rotation={[act.leftShoulderX, 0, act.leftShoulderZ]}
        >
          <mesh position={[0, -upperArmLen / 2, 0]} castShadow>
            <cylinderGeometry args={[bp.armRadius, bp.armRadius * 0.92, upperArmLen, 10]} />
            <meshStandardMaterial color={sleeveColor} roughness={0.62} />
          </mesh>
          <group position={[0, -upperArmLen, 0]} rotation={[act.leftElbowX, 0, 0]}>
            <mesh position={[0, -lowerArmLen / 2, 0]} castShadow>
              <cylinderGeometry args={[bp.armRadius * 0.88, bp.armRadius * 0.8, lowerArmLen, 10]} />
              <meshStandardMaterial color={sleeveColor} roughness={0.62} />
            </mesh>
            <group position={[0, -lowerArmLen - 0.03, 0]}>
              <mesh castShadow>
                <sphereGeometry args={[bp.armRadius * 1.18, 10, 10]} />
                <meshStandardMaterial color={skinTone} roughness={0.55} />
              </mesh>
              <HeldPropMesh
                prop={character.held_prop}
                side="left"
                t={t}
                effectPulse={act.effectPulse}
              />
            </group>
          </group>
        </group>

        {/* Brazo derecho (2 segmentos + prop) */}
        <group
          position={[bp.torsoRadius * bp.torsoScaleX + 0.07, bp.torsoLen * 0.38, 0]}
          rotation={[act.rightShoulderX, 0, act.rightShoulderZ]}
        >
          <mesh position={[0, -upperArmLen / 2, 0]} castShadow>
            <cylinderGeometry args={[bp.armRadius, bp.armRadius * 0.92, upperArmLen, 10]} />
            <meshStandardMaterial color={sleeveColor} roughness={0.62} />
          </mesh>
          <group position={[0, -upperArmLen, 0]} rotation={[act.rightElbowX, 0, 0]}>
            <mesh position={[0, -lowerArmLen / 2, 0]} castShadow>
              <cylinderGeometry args={[bp.armRadius * 0.88, bp.armRadius * 0.8, lowerArmLen, 10]} />
              <meshStandardMaterial color={sleeveColor} roughness={0.62} />
            </mesh>
            <group position={[0, -lowerArmLen - 0.03, 0]}>
              <mesh castShadow>
                <sphereGeometry args={[bp.armRadius * 1.18, 10, 10]} />
                <meshStandardMaterial color={skinTone} roughness={0.55} />
              </mesh>
              <HeldPropMesh
                prop={character.held_prop}
                side="right"
                t={t}
                effectPulse={act.effectPulse}
              />
            </group>
          </group>
        </group>

        {/* Cabeza 3D con orejas, cabello/sombrero real y cara siempre iluminada */}
        <group
          position={[0, headY, 0]}
          scale={[bp.headScale, bp.headScale, bp.headScale]}
          rotation={[act.headPitchX, act.headYawY, act.headRollZ]}
        >
          <mesh castShadow receiveShadow scale={[1.0, 0.96, 0.76]}>
            <sphereGeometry args={[0.58, 22, 22]} />
            <meshStandardMaterial
              color={hairStyle === "bald" ? skinTone : hairColor}
              roughness={0.78}
            />
          </mesh>
          {/* Orejas 3D para vistas 3/4 y over-the-shoulder */}
          <mesh position={[-0.56, -0.02, 0.08]}>
            <sphereGeometry args={[0.1, 10, 10]} />
            <meshStandardMaterial color={skinTone} roughness={0.6} />
          </mesh>
          <mesh position={[0.56, -0.02, 0.08]}>
            <sphereGeometry args={[0.1, 10, 10]} />
            <meshStandardMaterial color={skinTone} roughness={0.6} />
          </mesh>
          {/* Aro contorno cartoon frontal */}
          <mesh position={[0, -0.01, 0.44]}>
            <circleGeometry args={[0.535, 24]} />
            <meshBasicMaterial color="#111827" />
          </mesh>
          {/* Cara frontal nítida siempre */}
          <mesh position={[0, -0.01, 0.453]}>
            <circleGeometry args={[0.498, 24]} />
            <meshBasicMaterial map={faceTexture} />
          </mesh>
          <HairAndHat3D
            hairStyle={hairStyle}
            hairColor={hairColor}
            accessory={character.accessory || "none"}
            outfit={outfit}
            t={t}
          />
        </group>
      </group>
    </group>
  );
};
