import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useVideoConfig } from "remotion";
import type { SceneCharacter } from "../../types/video";
import { classifyMouthViseme } from "../../lib/character/performance.mjs";

type CartoonActor3DProps = {
  character: SceneCharacter;
  sceneFrame: number;
  sceneDurationFrames: number;
  isSpeaking: boolean;
  activeWord?: string | null;
  wordProgress?: number;
  /** Posición base en coordenadas 3D del escenario */
  position?: [number, number, number];
};

function drawFaceCanvas(
  canvas: HTMLCanvasElement,
  expression: string,
  blink: boolean,
  mouthOpen: number,
  mouthWidth: number,
  skinTone: string,
  hairColor: string,
  hasGlasses: boolean,
  hasBeard: boolean,
  lookX: number
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Base piel cálida
  ctx.fillStyle = skinTone;
  ctx.fillRect(0, 0, w, h);

  // Rubor sutil
  ctx.fillStyle = "rgba(244, 114, 114, 0.16)";
  ctx.beginPath();
  ctx.ellipse(w * 0.30, h * 0.56, 20, 12, 0, 0, Math.PI * 2);
  ctx.ellipse(w * 0.70, h * 0.56, 20, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Flequillo frontal 2.5D limpio (sobre frente)
  ctx.fillStyle = hairColor;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w, 0);
  ctx.lineTo(w, h * 0.34);
  ctx.quadraticCurveTo(w * 0.76, h * 0.28, w * 0.62, h * 0.36);
  ctx.quadraticCurveTo(w * 0.48, h * 0.26, w * 0.32, h * 0.36);
  ctx.quadraticCurveTo(w * 0.14, h * 0.29, 0, h * 0.35);
  ctx.closePath();
  ctx.fill();

  // Ojos
  const eyeY = h * 0.49;
  const lx = w * 0.40 + lookX * 6;
  const rx = w * 0.60 + lookX * 6;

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
    ctx.arc(lx, eyeY, 7, 0, Math.PI * 2);
    ctx.arc(rx, eyeY, 7, 0, Math.PI * 2);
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

  // Cejas expresivas
  ctx.strokeStyle = "#1F2937";
  ctx.lineWidth = 7;
  const browY = h * 0.40;
  if (expression === "angry") {
    ctx.beginPath();
    ctx.moveTo(lx - 15, browY - 4);
    ctx.lineTo(lx + 14, browY + 6);
    ctx.moveTo(rx - 14, browY + 6);
    ctx.lineTo(rx + 15, browY - 4);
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
    ctx.moveTo(rx - 14, browY - 8);
    ctx.lineTo(rx + 14, browY - 2);
    ctx.stroke();
  }

  // Lentes redondos estilo ejemplo/2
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

  // Barba opcional (personajes mayores / históricos)
  if (hasBeard) {
    ctx.fillStyle = "#E5E7EB";
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.78, 56, 36, 0, 0, Math.PI);
    ctx.fill();
  }

  // Boca con lip-sync por visemas
  const mouthY = h * 0.65;
  ctx.strokeStyle = "#111827";
  ctx.fillStyle = "#7F1D1D";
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
      ctx.fillRect(w * 0.5 - mw * 0.6, mouthY - mh * 0.55, mw * 1.2, 6);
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

export const CartoonActor3D: React.FC<CartoonActor3DProps> = ({
  character,
  sceneFrame,
  sceneDurationFrames,
  isSpeaking,
  activeWord = null,
  wordProgress = 0.5,
  position,
}) => {
  const { fps } = useVideoConfig();
  const t = sceneFrame / Math.max(1, fps);
  const progress = Math.min(1, sceneFrame / Math.max(1, sceneDurationFrames));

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
    (character.age_stage === "senior" ? "#94A3B8" : "#271F1B");
  const isDoctor = character.outfit === "doctor" || character.outfit === "scientist";
  const isSuit = character.outfit === "suit";
  const torsoColor =
    character.outfit_color ||
    (isDoctor
      ? "#F8FAFC"
      : isSuit
        ? "#1E293B"
        : character.outfit === "street"
          ? "#334155"
          : "#1D4ED8"); // sudadera azul estilo ejemplo/1

  const hasGlasses = character.accessory === "glasses" || isDoctor;
  const hasBeard = character.age_stage === "senior";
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
  const m = mouthMap[String(viseme)] ?? { open: isSpeaking ? 0.45 : 0.0, width: 0.55 };
  const blink = sceneFrame % 96 >= 92;
  const lookX = Math.sin(t * 1.1) * 0.6;

  drawFaceCanvas(
    faceCanvas,
    character.expression || "neutral",
    blink,
    m.open,
    m.width,
    skinTone,
    hairColor,
    hasGlasses,
    hasBeard,
    lookX
  );
  faceTexture.needsUpdate = true;

  // Cinemática corporal viva y determinista
  const pose = character.pose || "idle";
  const isMoving = pose === "walking" || pose === "running";
  const speedMul = pose === "running" ? 11.5 : 6.0;
  const legSwing = isMoving ? Math.sin(t * speedMul) * 0.62 : 0;
  const armSwing = isMoving ? -legSwing * 0.85 : 0;
  const breath = Math.sin(t * 2.4) * 0.035;
  const headBob = isSpeaking ? Math.abs(Math.sin(t * 9.0)) * 0.04 : Math.sin(t * 1.8) * 0.02;
  const headTurnY = Math.sin(t * 1.2) * 0.14 + (pose === "pointing" ? -0.18 : 0);

  let leftArmRotZ = 0.25 + Math.sin(t * 2.1) * 0.06;
  let rightArmRotZ = -0.25 - Math.sin(t * 2.1 + 0.5) * 0.06;
  let leftArmRotX = armSwing;
  let rightArmRotX = -armSwing;

  if (pose === "hands_up") {
    leftArmRotZ = 2.45 + Math.sin(t * 4.5) * 0.14;
    rightArmRotZ = -2.45 - Math.sin(t * 4.5 + 0.3) * 0.14;
  } else if (pose === "waving") {
    leftArmRotZ = 0.22;
    rightArmRotZ = -2.25 + Math.sin(t * 8.5) * 0.32;
  } else if (pose === "pointing") {
    rightArmRotZ = -1.35 + Math.sin(t * 3.0) * 0.08;
    rightArmRotX = -0.45;
  } else if (pose === "arms_crossed") {
    leftArmRotZ = -0.35;
    rightArmRotZ = 0.35;
    leftArmRotX = -0.9;
    rightArmRotX = -0.9;
  } else if (pose === "typing" || pose === "operating") {
    leftArmRotX = -0.75 + Math.sin(t * 12) * 0.08;
    rightArmRotX = -0.75 + Math.cos(t * 11) * 0.08;
  } else if (pose === "phone_call") {
    rightArmRotZ = -2.0;
    rightArmRotX = -0.45;
  }

  // Posición base acotada [-1.25, 1.25] para evitar recortes en 9:16
  const rawBaseX = position
    ? position[0]
    : ((character.x ?? 50) - 50) * 0.048;
  const baseX = Math.max(-1.25, Math.min(1.25, rawBaseX));
  const moveX =
    character.move_to_x !== undefined
      ? ((character.move_to_x - (character.x ?? 50)) * 0.048) * progress
      : 0;
  const baseY = position ? position[1] : 0;
  const baseZ = position ? position[2] : (character.z_depth ?? 0.0);
  const scale = Math.max(0.65, Math.min(1.45, character.scale || 1.0));
  const jumpY = pose === "jumping" ? Math.abs(Math.sin(t * 5.2)) * 0.55 : 0;
  const walkBounce = isMoving ? Math.abs(Math.sin(t * speedMul)) * 0.09 : 0;

  return (
    <group
      position={[baseX + moveX, baseY + jumpY + walkBounce, baseZ]}
      scale={[scale, scale, scale]}
      rotation={[0, character.flipX ? Math.PI : 0, 0]}
    >
      {/* Piernas */}
      <group position={[-0.22, 0.92, 0]} rotation={[legSwing, 0, 0]}>
        <mesh position={[0, -0.42, 0]} castShadow>
          <cylinderGeometry args={[0.075, 0.07, 0.84, 12]} />
          <meshStandardMaterial color="#1E293B" roughness={0.6} />
        </mesh>
        <mesh position={[0, -0.84, 0.1]} castShadow>
          <boxGeometry args={[0.18, 0.12, 0.3]} />
          <meshStandardMaterial color={isDoctor ? "#F8FAFC" : "#0F172A"} roughness={0.5} />
        </mesh>
      </group>
      <group position={[0.22, 0.92, 0]} rotation={[-legSwing, 0, 0]}>
        <mesh position={[0, -0.42, 0]} castShadow>
          <cylinderGeometry args={[0.075, 0.07, 0.84, 12]} />
          <meshStandardMaterial color="#1E293B" roughness={0.6} />
        </mesh>
        <mesh position={[0, -0.84, 0.1]} castShadow>
          <boxGeometry args={[0.18, 0.12, 0.3]} />
          <meshStandardMaterial color={isDoctor ? "#F8FAFC" : "#0F172A"} roughness={0.5} />
        </mesh>
      </group>

      {/* Torso cápsula 3D con ropa real */}
      <group position={[0, 1.56 + breath, 0]}>
        <mesh castShadow receiveShadow>
          <capsuleGeometry args={[0.42, 0.72, 10, 18]} />
          <meshStandardMaterial color={torsoColor} roughness={0.65} />
        </mesh>
        {/* Detalles de ropa */}
        {isDoctor ? (
          <>
            <mesh position={[0, 0.14, 0.42]}>
              <sphereGeometry args={[0.04, 8, 8]} />
              <meshStandardMaterial color="#111827" />
            </mesh>
            <mesh position={[0, -0.04, 0.43]}>
              <sphereGeometry args={[0.04, 8, 8]} />
              <meshStandardMaterial color="#111827" />
            </mesh>
            <mesh position={[0, -0.22, 0.42]}>
              <sphereGeometry args={[0.04, 8, 8]} />
              <meshStandardMaterial color="#111827" />
            </mesh>
          </>
        ) : isSuit ? (
          <mesh position={[0, 0.05, 0.42]}>
            <boxGeometry args={[0.14, 0.62, 0.05]} />
            <meshStandardMaterial color="#DC2626" roughness={0.45} />
          </mesh>
        ) : (
          /* Cordones blancos de sudadera estilo ejemplo/1 */
          <>
            <mesh position={[-0.1, 0.18, 0.41]} rotation={[0, 0, 0.06]}>
              <cylinderGeometry args={[0.018, 0.018, 0.42, 6]} />
              <meshStandardMaterial color="#F8FAFC" />
            </mesh>
            <mesh position={[0.1, 0.18, 0.41]} rotation={[0, 0, -0.06]}>
              <cylinderGeometry args={[0.018, 0.018, 0.42, 6]} />
              <meshStandardMaterial color="#F8FAFC" />
            </mesh>
          </>
        )}
        {hasStetho ? (
          <mesh position={[0, 0.36, 0.25]} rotation={[0.9, 0, 0]}>
            <torusGeometry args={[0.26, 0.032, 8, 20, Math.PI]} />
            <meshStandardMaterial color="#1E293B" metalness={0.5} roughness={0.35} />
          </mesh>
        ) : null}

        {/* Brazos articulados */}
        <group position={[-0.48, 0.28, 0]} rotation={[leftArmRotX, 0, leftArmRotZ]}>
          <mesh position={[0, -0.34, 0]} castShadow>
            <cylinderGeometry args={[0.075, 0.068, 0.68, 10]} />
            <meshStandardMaterial color={torsoColor} roughness={0.6} />
          </mesh>
          <mesh position={[0, -0.7, 0]} castShadow>
            <sphereGeometry args={[0.095, 10, 10]} />
            <meshStandardMaterial color={skinTone} roughness={0.55} />
          </mesh>
        </group>
        <group position={[0.48, 0.28, 0]} rotation={[rightArmRotX, 0, rightArmRotZ]}>
          <mesh position={[0, -0.34, 0]} castShadow>
            <cylinderGeometry args={[0.075, 0.068, 0.68, 10]} />
            <meshStandardMaterial color={torsoColor} roughness={0.6} />
          </mesh>
          <mesh position={[0, -0.7, 0]} castShadow>
            <sphereGeometry args={[0.095, 10, 10]} />
            <meshStandardMaterial color={skinTone} roughness={0.55} />
          </mesh>
        </group>
      </group>

      {/* Cabeza 3D toon + disco facial expresivo (lip-sync + parpadeo + cejas + lentes) */}
      <group position={[0, 2.74 + breath + headBob, 0]} rotation={[0, headTurnY, 0]}>
        {/* Cráneo / contorno posterior (rebanado ligeramente plano al frente para no tapar la cara) */}
        <mesh castShadow receiveShadow scale={[1.0, 0.96, 0.72]}>
          <sphereGeometry args={[0.62, 24, 24]} />
          <meshStandardMaterial color={hairColor} roughness={0.78} />
        </mesh>
        {/* Aro de contorno estilo cartoon/cómic (en frente de z=0.45) */}
        <mesh position={[0, -0.01, 0.455]}>
          <circleGeometry args={[0.575, 28]} />
          <meshBasicMaterial color="#111827" />
        </mesh>
        {/* Cara frontal iluminada SIEMPRE (meshBasicMaterial evita sombras negras sobre ojos/boca) */}
        <mesh position={[0, -0.01, 0.468]}>
          <circleGeometry args={[0.535, 28]} />
          <meshBasicMaterial map={faceTexture} />
        </mesh>
      </group>
    </group>
  );
};
