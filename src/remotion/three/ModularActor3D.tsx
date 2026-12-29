import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useVideoConfig } from "remotion";
import type {
  CharacterBlueprint,
  CharacterBodyType,
  SceneActionSpec,
  SceneCharacter,
} from "../../types/video";
import { mapPoseToAction3D } from "../../lib/animation/actionEngine3d.mjs";
import { classifyMouthViseme } from "../../lib/character/performance.mjs";
import { buildCharacterBlueprint } from "../../lib/character/characterForge.mjs";

export type ModularActor3DProps = {
  character: SceneCharacter;
  sceneFrame: number;
  sceneDurationFrames: number;
  isSpeaking: boolean;
  activeWord?: string | null;
  wordProgress?: number;
  position?: [number, number, number];
  sceneAction?: SceneActionSpec | null;
  singleActor?: boolean;
  isBackgroundWorker?: boolean;
  haulAdvance?: number;
  suppressActionProps?: boolean;
  genre?: string;
};

type BodyMetrics = {
  sx: number;
  sy: number;
  sz: number;
  shoulderW: number;
  chestR: number;
  waistR: number;
  hipR: number;
};

function getBodyMetrics(bodyType?: CharacterBodyType): BodyMetrics {
  switch (bodyType) {
    case "muscular":
      return { sx: 1.07, sy: 1.03, sz: 1.06, shoulderW: 0.34, chestR: 0.25, waistR: 0.19, hipR: 0.21 };
    case "stocky":
      return { sx: 1.1, sy: 0.96, sz: 1.12, shoulderW: 0.33, chestR: 0.26, waistR: 0.24, hipR: 0.24 };
    case "slim":
      return { sx: 0.91, sy: 1.02, sz: 0.9, shoulderW: 0.26, chestR: 0.19, waistR: 0.16, hipR: 0.19 };
    case "tall":
      return { sx: 0.95, sy: 1.08, sz: 0.94, shoulderW: 0.28, chestR: 0.2, waistR: 0.17, hipR: 0.21 };
    case "elder":
      return { sx: 0.97, sy: 0.97, sz: 1.0, shoulderW: 0.29, chestR: 0.22, waistR: 0.22, hipR: 0.22 };
    case "child":
      return { sx: 0.78, sy: 0.76, sz: 0.78, shoulderW: 0.25, chestR: 0.19, waistR: 0.18, hipR: 0.19 };
    default:
      return { sx: 1.0, sy: 1.0, sz: 1.0, shoulderW: 0.3, chestR: 0.22, waistR: 0.19, hipR: 0.21 };
  }
}

function makeCanvasTex(
  w: number,
  h: number,
  paint: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  repeat = false
): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (ctx) paint(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  tex.needsUpdate = true;
  return tex;
}

function buildFabricTexture(kind: string, primary: string, secondary: string, trim: string): THREE.CanvasTexture | null {
  return makeCanvasTex(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = primary;
      ctx.fillRect(0, 0, w, h);
      if (kind === "linen") {
        // Trama natural de lino egipcio con pliegues sutiles
        for (let y = 0; y < h; y += 6) {
          ctx.fillStyle = y % 12 === 0 ? "rgba(120, 82, 34, 0.08)" : "rgba(255, 255, 255, 0.08)";
          ctx.fillRect(0, y, w, 2);
        }
        for (let x = 0; x < w; x += 16) {
          ctx.fillStyle = "rgba(100, 72, 32, 0.11)";
          ctx.fillRect(x, 0, 2, h);
        }
        ctx.fillStyle = trim;
        ctx.fillRect(0, h - 18, w, 10);
      } else if (kind === "tweed") {
        for (let y = 0; y < h; y += 8) {
          for (let x = 0; x < w; x += 8) {
            ctx.fillStyle = (x + y) % 16 === 0 ? "rgba(255,255,255,0.09)" : "rgba(0,0,0,0.12)";
            ctx.fillRect(x, y, 4, 4);
          }
        }
        ctx.strokeStyle = secondary;
        ctx.lineWidth = 1;
        for (let i = 0; i < w; i += 24) {
          ctx.beginPath();
          ctx.moveTo(i, 0);
          ctx.lineTo(i, h);
          ctx.stroke();
        }
      } else if (kind === "trench") {
        for (let y = 0; y < h; y += 10) {
          ctx.fillStyle = y % 20 === 0 ? "rgba(0,0,0,0.09)" : "rgba(255,255,255,0.04)";
          ctx.fillRect(0, y, w, 3);
        }
        ctx.fillStyle = "rgba(0,0,0,0.16)";
        for (let x = 0; x < w; x += 64) {
          ctx.fillRect(x, 0, 3, h);
        }
      } else if (kind === "greek_trim") {
        for (let y = 0; y < h; y += 14) {
          ctx.fillStyle = "rgba(148, 163, 184, 0.14)";
          ctx.fillRect(0, y, w, 3);
        }
        // Cenefa meandro geométrica dorada en borde inferior
        ctx.fillStyle = secondary;
        ctx.fillRect(0, h - 46, w, 46);
        ctx.strokeStyle = trim;
        ctx.lineWidth = 6;
        for (let x = 0; x < w; x += 32) {
          ctx.strokeRect(x + 4, h - 38, 22, 26);
          ctx.beginPath();
          ctx.moveTo(x + 15, h - 38);
          ctx.lineTo(x + 15, h - 18);
          ctx.stroke();
        }
      } else {
        for (let y = 0; y < h; y += 12) {
          ctx.fillStyle = y % 24 === 0 ? "rgba(0,0,0,0.03)" : "rgba(255,255,255,0.05)";
          ctx.fillRect(0, y, w, 4);
        }
      }
    },
    true
  );
}

function buildNemesTexture(primary: string, stripeColor: string, gold: string): THREE.CanvasTexture | null {
  return makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = primary;
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 22) {
      ctx.fillStyle = (y / 22) % 2 === 0 ? stripeColor : primary;
      ctx.fillRect(0, y, w, 11);
    }
    ctx.fillStyle = gold;
    ctx.fillRect(0, 0, w, 14);
    ctx.fillRect(0, h - 16, w, 12);
  });
}

function shiftHex(hex: string, amount: number): string {
  const c = new THREE.Color(hex || "#E8B896");
  c.r = Math.min(1, Math.max(0, c.r + amount));
  c.g = Math.min(1, Math.max(0, c.g + amount));
  c.b = Math.min(1, Math.max(0, c.b + amount));
  return `#${c.getHexString()}`;
}

/**
 * Dibuja textura UV facial 512x512 mapeada sobre la esfera 3D de la cabeza.
 * Con rotación Y = -PI/2 en SphereGeometry, el centro facial (u=0.5, x=256) apunta exactamente a +Z.
 * Ningún vello facial tapa la zona labial ni rompe el lip-sync.
 */
function buildFaceUvTexture(opts: {
  skinTone: string;
  hairColor: string;
  expression: string;
  viseme: string;
  isSpeaking: boolean;
  isFemale: boolean;
  ageStage: string;
  facialHair: string;
  gazeX: number;
  gazeY: number;
  blink: boolean;
}): THREE.CanvasTexture | null {
  return makeCanvasTex(512, 512, (ctx, w, h) => {
    const cx = w * 0.5; // +Z exacto
    const skin = opts.skinTone || "#E8B896";
    const darkSkin = shiftHex(skin, -0.14);
    const blushSkin = shiftHex(skin, -0.06);
    const lightSkin = shiftHex(skin, 0.08);

    ctx.fillStyle = skin;
    ctx.fillRect(0, 0, w, h);

    // Sombreado tridimensional suave de pómulos, frente y mandíbula
    const foreheadGrad = ctx.createRadialGradient(cx, 178, 12, cx, 195, 118);
    foreheadGrad.addColorStop(0, lightSkin);
    foreheadGrad.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = foreheadGrad;
    ctx.fillRect(100, 80, 312, 220);

    const jawGrad = ctx.createLinearGradient(0, 300, 0, 410);
    jawGrad.addColorStop(0, "rgba(0,0,0,0)");
    jawGrad.addColorStop(1, "rgba(60,30,15,0.22)");
    ctx.fillStyle = jawGrad;
    ctx.fillRect(0, 300, w, 120);

    // Mejillas cálidas (aporta calidez Pixar/3D y evita rostro plano)
    for (const side of [-1, 1]) {
      const chGrad = ctx.createRadialGradient(cx + side * 46, 268, 4, cx + side * 46, 268, 28);
      chGrad.addColorStop(0, opts.isFemale ? "rgba(225, 115, 105, 0.34)" : "rgba(185, 95, 70, 0.18)");
      chGrad.addColorStop(1, "rgba(225, 115, 105, 0)");
      ctx.fillStyle = chGrad;
      ctx.beginPath();
      ctx.arc(cx + side * 46, 268, 28, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ligeras líneas de expresión para personajes mayores (Hemiunu, Tomás, Arquímedes)
    if (opts.ageStage === "senior") {
      ctx.strokeStyle = darkSkin;
      ctx.globalAlpha = 0.42;
      ctx.lineWidth = 2.4;
      for (let i = 0; i < 2; i += 1) {
        const ly = 194 + i * 10;
        ctx.beginPath();
        ctx.moveTo(cx - 28, ly);
        ctx.quadraticCurveTo(cx, ly - 3, cx + 28, ly);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // Ojos expresivos (esclerótica, iris, pupila, brillo, pestañas)
    const eyeY = 246;
    const eyeDx = 30;
    const expr = opts.expression || "neutral";
    const eyeOpenScale =
      opts.blink
        ? 0.12
        : expr === "shocked" || expr === "scared"
          ? 1.18
          : expr === "tired"
            ? 0.68
            : expr === "angry"
              ? 0.88
              : 1.0;

    for (const side of [-1, 1]) {
      const ex = cx + side * eyeDx;
      ctx.save();
      ctx.translate(ex, eyeY);
      if (opts.blink) {
        ctx.strokeStyle = "#231710";
        ctx.lineWidth = 4.2;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(-14, 2);
        ctx.quadraticCurveTo(0, 8, 14, 2);
        ctx.stroke();
      } else {
        // Sombra suave de cuenca ocular
        ctx.fillStyle = blushSkin;
        ctx.beginPath();
        ctx.ellipse(0, 1, 18, 18 * eyeOpenScale, 0, 0, Math.PI * 2);
        ctx.fill();

        // Esclerótica
        ctx.fillStyle = "#F8FAFC";
        ctx.beginPath();
        ctx.ellipse(0, 0, 15, 14.5 * eyeOpenScale, 0, 0, Math.PI * 2);
        ctx.fill();

        // Iris + pupila con mirada direccional
        const gx = Math.max(-5, Math.min(5, opts.gazeX * 5));
        const gy = Math.max(-3, Math.min(3, opts.gazeY * 3));
        ctx.fillStyle = opts.ageStage === "senior" ? "#475569" : "#3B2414";
        ctx.beginPath();
        ctx.ellipse(gx, gy, 7.6, 8.2 * Math.min(1.05, eyeOpenScale), 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#0F172A";
        ctx.beginPath();
        ctx.ellipse(gx, gy, 4.4, 4.9 * Math.min(1.05, eyeOpenScale), 0, 0, Math.PI * 2);
        ctx.fill();

        // Destello especular vivo
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.arc(gx + 2.8, gy - 2.8, 2.5, 0, Math.PI * 2);
        ctx.fill();

        // Línea superior de párpado / pestaña
        ctx.strokeStyle = "#1E140E";
        ctx.lineWidth = opts.isFemale ? 4.4 : 3.2;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(0, 2, 15.2, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Cejas expresivas
    const browColor = opts.ageStage === "senior" && opts.facialHair !== "ceremonial_chin_beard" ? "#94A3B8" : opts.hairColor || "#1F1612";
    ctx.strokeStyle = browColor;
    ctx.lineWidth = opts.isFemale ? 5.2 : 6.6;
    ctx.lineCap = "round";
    for (const side of [-1, 1]) {
      const bx = cx + side * eyeDx;
      let yInner = 219;
      let yOuter = 219;
      if (expr === "angry") {
        yInner = 226;
        yOuter = 213;
      } else if (expr === "shocked" || expr === "scared") {
        yInner = 208;
        yOuter = 210;
      } else if (expr === "thinking") {
        yInner = side === -1 ? 214 : 222;
        yOuter = side === -1 ? 210 : 218;
      } else if (expr === "sad") {
        yInner = 213;
        yOuter = 225;
      } else if (expr === "happy" || expr === "proud") {
        yInner = 216;
        yOuter = 218;
      }
      ctx.beginPath();
      ctx.moveTo(bx - side * 14, yInner);
      ctx.quadraticCurveTo(bx, Math.min(yInner, yOuter) - 4, bx + side * 16, yOuter);
      ctx.stroke();
    }

    // Sombra sutil bajo el puente de la nariz (complementa la nariz 3D real)
    ctx.fillStyle = "rgba(70,35,15,0.22)";
    ctx.beginPath();
    ctx.ellipse(cx, 274, 9, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Bigote (siempre POR ENCIMA del labio superior, jamás tapa lip-sync)
    if (opts.facialHair === "mustache") {
      ctx.fillStyle = browColor;
      ctx.beginPath();
      ctx.ellipse(cx - 12, 286, 13, 5.5, -0.18, 0, Math.PI * 2);
      ctx.ellipse(cx + 12, 286, 13, 5.5, 0.18, 0, Math.PI * 2);
      ctx.fill();
    }

    // Boca con estados REALES de lip-sync (+35% rango visual legible en móvil)
    const mouthY = 306;
    const activeViseme = opts.isSpeaking ? opts.viseme : "closed";
    ctx.save();
    ctx.translate(cx, mouthY);
    if (activeViseme === "wide_a") {
      ctx.fillStyle = "#3F1219";
      ctx.beginPath();
      ctx.ellipse(0, 3, 21.5, 16.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#F8FAFC";
      ctx.fillRect(-13, -9, 26, 5.5);
      ctx.fillStyle = "#E11D48";
      ctx.beginPath();
      ctx.ellipse(0, 12.5, 12, 5.4, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (activeViseme === "round_o") {
      ctx.fillStyle = "#3F1219";
      ctx.beginPath();
      ctx.ellipse(0, 3, 12.8, 15.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = opts.isFemale ? "#9F1239" : "#7C2D12";
      ctx.lineWidth = 3.2;
      ctx.stroke();
    } else if (activeViseme === "smile_e") {
      ctx.fillStyle = "#3F1219";
      ctx.beginPath();
      ctx.ellipse(0, 2, 23, 9.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#F8FAFC";
      ctx.fillRect(-17, -5.5, 34, 5.2);
    } else if (activeViseme === "narrow_f") {
      ctx.fillStyle = "#5B232B";
      ctx.beginPath();
      ctx.ellipse(0, 2, 17, 6.2, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = opts.isFemale ? "#9F1239" : "#6B3322";
      ctx.lineWidth = opts.isFemale ? 4.4 : 3.8;
      ctx.lineCap = "round";
      ctx.beginPath();
      if (expr === "happy" || expr === "proud") {
        ctx.moveTo(-16, -2);
        ctx.quadraticCurveTo(0, 11, 16, -2);
      } else if (expr === "sad" || expr === "scared" || expr === "angry") {
        ctx.moveTo(-14, 5);
        ctx.quadraticCurveTo(0, -4, 14, 5);
      } else if (expr === "shocked") {
        ctx.fillStyle = "#4C1D24";
        ctx.ellipse(0, 2, 8.5, 9.5, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.moveTo(-14, 1);
        ctx.quadraticCurveTo(0, 5, 14, 1);
      }
      if (expr !== "shocked") ctx.stroke();
    }
    ctx.restore();

    // Barba cuidada o barba griega clásica (SIEMPRE DEBAJO de la boca, dejando lip-sync 100% libre)
    if (opts.facialHair === "beard_neat" || opts.facialHair === "beard") {
      ctx.fillStyle = browColor;
      ctx.beginPath();
      ctx.arc(cx, 336, 36, 0.12 * Math.PI, 0.88 * Math.PI);
      ctx.quadraticCurveTo(cx, 326, cx - 32, 336);
      ctx.fill();
    } else if (opts.facialHair === "greek_beard_below_mouth") {
      ctx.fillStyle = "#E2E8F0";
      ctx.beginPath();
      ctx.moveTo(cx - 42, 314);
      ctx.quadraticCurveTo(cx - 38, 386, cx, 396);
      ctx.quadraticCurveTo(cx + 38, 386, cx + 42, 314);
      ctx.quadraticCurveTo(cx + 22, 326, cx, 326);
      ctx.quadraticCurveTo(cx - 22, 326, cx - 42, 314);
      ctx.fill();
      ctx.strokeStyle = "#94A3B8";
      ctx.lineWidth = 3;
      for (const sx of [-18, 0, 18]) {
        ctx.beginPath();
        ctx.moveTo(cx + sx, 332);
        ctx.quadraticCurveTo(cx + sx * 0.7, 362, cx + sx * 0.35, 384);
        ctx.stroke();
      }
    }
  });
}

/** Mazo de madera 3D anclado en el origen del socket derecho */
const MalletPropMesh: React.FC = () => (
  <group>
    <mesh position={[0, 0.24, 0]} castShadow>
      <cylinderGeometry args={[0.04, 0.034, 0.58, 10]} />
      <meshStandardMaterial color="#7C3F19" roughness={0.78} />
    </mesh>
    <mesh position={[0, 0.49, 0]} castShadow>
      <cylinderGeometry args={[0.05, 0.05, 0.07, 10]} />
      <meshStandardMaterial color="#475569" metalness={0.72} roughness={0.32} />
    </mesh>
    <mesh position={[0, 0.56, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
      <cylinderGeometry args={[0.13, 0.13, 0.34, 12]} />
      <meshStandardMaterial color="#A16207" roughness={0.72} />
    </mesh>
    <mesh position={[0, 0.56, 0.17]} rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[0.136, 0.136, 0.036, 12]} />
      <meshStandardMaterial color="#6B3E17" roughness={0.62} />
    </mesh>
  </group>
);

/** Cincel de bronce 3D */
const ChiselPropMesh: React.FC = () => (
  <group>
    <mesh position={[0, -0.02, 0]} castShadow>
      <cylinderGeometry args={[0.036, 0.032, 0.36, 8]} />
      <meshStandardMaterial color="#B45309" metalness={0.75} roughness={0.28} />
    </mesh>
    <mesh position={[0, 0.17, 0]} castShadow>
      <cylinderGeometry args={[0.052, 0.04, 0.06, 8]} />
      <meshStandardMaterial color="#D97706" metalness={0.82} roughness={0.24} />
    </mesh>
    <mesh position={[0, -0.25, 0]} rotation={[Math.PI, 0, 0]} castShadow>
      <coneGeometry args={[0.034, 0.13, 4]} />
      <meshStandardMaterial color="#94A3B8" metalness={0.88} roughness={0.2} />
    </mesh>
  </group>
);

/** Bloque de caliza + fragmentos parabólicos deterministas */
const QuarryChiselBlockFX: React.FC<{
  contactX: number;
  contactY: number;
  contactZ: number;
  impactPhase: number;
  t: number;
}> = ({ contactX, contactY, contactZ, impactPhase, t }) => {
  const blockH = Math.max(0.55, Math.min(1.4, contactY));
  const burstActive = impactPhase > 0.02;
  const burstT = impactPhase;

  return (
    <group>
      <mesh position={[contactX, blockH * 0.5, contactZ]} castShadow receiveShadow>
        <boxGeometry args={[1.28, blockH, 0.96]} />
        <meshStandardMaterial color="#DFBF82" roughness={0.92} />
      </mesh>
      <mesh position={[contactX, blockH + 0.008, contactZ]}>
        <boxGeometry args={[0.16, 0.025, 0.09]} />
        <meshStandardMaterial color="#6B4F24" roughness={0.95} />
      </mesh>
      <mesh position={[contactX, 0.055, contactZ]} receiveShadow castShadow>
        <boxGeometry args={[1.42, 0.11, 1.08]} />
        <meshStandardMaterial color="#78350F" roughness={0.86} />
      </mesh>
      {burstActive
        ? Array.from({ length: 16 }, (_, i) => {
            const ang = (i / 16) * Math.PI * 2 + Math.floor(t * 2.2) * 0.65;
            const speed = 0.55 + (i % 4) * 0.32;
            const life = burstT * 0.55;
            const px = contactX + Math.cos(ang) * speed * life;
            const py = Math.max(0.06, blockH + 0.04 + (1.45 + (i % 3) * 0.62) * life - 3.6 * life * life);
            const pz = contactZ + Math.sin(ang) * speed * life;
            const s = (i % 5 === 0 ? 0.092 : 0.06) * (1 - burstT * 0.45);
            return (
              <mesh key={i} position={[px, py, pz]} rotation={[life * 9 + i, life * 7, i]}>
                <dodecahedronGeometry args={[Math.max(0.02, s), 0]} />
                <meshStandardMaterial
                  color={i % 4 === 0 ? "#FEF08A" : i % 2 === 0 ? "#F5E2B8" : "#C69C53"}
                  emissive={i % 4 === 0 ? "#F59E0B" : "#000000"}
                  emissiveIntensity={i % 4 === 0 ? 0.88 : 0}
                  roughness={0.8}
                />
              </mesh>
            );
          })
        : null}
      {burstActive ? (
        <mesh position={[contactX, blockH + 0.16 + burstT * 0.25, contactZ]} scale={[1 + burstT * 1.5, 0.7 + burstT * 0.6, 1 + burstT * 1.5]}>
          <sphereGeometry args={[0.22, 10, 8]} />
          <meshBasicMaterial color="#FEF3C7" transparent opacity={Math.max(0, 0.48 * (1 - burstT))} depthWrite={false} />
        </mesh>
      ) : null}
    </group>
  );
};

/** Cuerda trenzada real (TubeGeometry) conectando AMBAS manos exactas al trineo con bloque de 2.5 t */
const HaulRopeAndSledRig: React.FC<{
  leftHand: THREE.Vector3;
  rightHand: THREE.Vector3;
  sledLocalZ: number;
  advance: number;
}> = ({ leftHand, rightHand, sledLocalZ, advance }) => {
  const ropeAnchorLeft = useMemo(() => new THREE.Vector3(-0.34, 0.56, sledLocalZ + 0.52), [sledLocalZ]);
  const ropeAnchorRight = useMemo(() => new THREE.Vector3(0.34, 0.56, sledLocalZ + 0.52), [sledLocalZ]);

  const ropeGeo = useMemo(() => {
    const midLeft = new THREE.Vector3(
      (leftHand.x + ropeAnchorLeft.x) * 0.5,
      (leftHand.y + ropeAnchorLeft.y) * 0.5 - 0.04,
      (leftHand.z + ropeAnchorLeft.z) * 0.5
    );
    const midRight = new THREE.Vector3(
      (rightHand.x + ropeAnchorRight.x) * 0.5,
      (rightHand.y + ropeAnchorRight.y) * 0.5 - 0.04,
      (rightHand.z + ropeAnchorRight.z) * 0.5
    );
    const curve = new THREE.CatmullRomCurve3([
      ropeAnchorLeft,
      midLeft,
      leftHand.clone(),
      rightHand.clone(),
      midRight,
      ropeAnchorRight,
    ]);
    return new THREE.TubeGeometry(curve, 32, 0.046, 8, false);
  }, [leftHand.x, leftHand.y, leftHand.z, rightHand.x, rightHand.y, rightHand.z, ropeAnchorLeft, ropeAnchorRight]);

  useEffect(() => () => ropeGeo.dispose(), [ropeGeo]);
  const rollerRot = advance * 6.5;

  return (
    <group>
      <mesh geometry={ropeGeo} castShadow>
        <meshStandardMaterial color="#A67438" roughness={0.92} />
      </mesh>
      <mesh position={[leftHand.x, leftHand.y, leftHand.z]}>
        <torusGeometry args={[0.058, 0.022, 6, 12]} />
        <meshStandardMaterial color="#6D411A" roughness={0.92} />
      </mesh>
      <mesh position={[rightHand.x, rightHand.y, rightHand.z]}>
        <torusGeometry args={[0.058, 0.022, 6, 12]} />
        <meshStandardMaterial color="#6D411A" roughness={0.92} />
      </mesh>
      <group position={[0, 0, sledLocalZ]}>
        {[-0.65, 0.0, 0.65].map((rz, idx) => (
          <mesh key={idx} position={[0, 0.085, rz]} rotation={[rollerRot, 0, Math.PI / 2]} castShadow receiveShadow>
            <cylinderGeometry args={[0.085, 0.085, 1.85, 10]} />
            <meshStandardMaterial color="#6B3E17" roughness={0.88} />
          </mesh>
        ))}
        {[-0.58, 0.58].map((rx, idx) => (
          <mesh key={idx} position={[rx, 0.22, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.16, 0.14, 1.92]} />
            <meshStandardMaterial color="#78350F" roughness={0.85} />
          </mesh>
        ))}
        {[-0.55, 0, 0.55].map((tz, idx) => (
          <mesh key={idx} position={[0, 0.31, tz]} castShadow>
            <boxGeometry args={[1.4, 0.08, 0.18]} />
            <meshStandardMaterial color="#92400E" roughness={0.84} />
          </mesh>
        ))}
        <mesh position={[0, 0.86, -0.05]} castShadow receiveShadow>
          <boxGeometry args={[1.36, 1.04, 1.18]} />
          <meshStandardMaterial color="#E2C384" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.6, -0.05]}>
          <boxGeometry args={[1.42, 0.09, 1.24]} />
          <meshStandardMaterial color="#7C4D22" roughness={0.95} />
        </mesh>
      </group>
    </group>
  );
};

/**
 * Calcula posición exacta en espacio local del actor para sockets de mano usando cinemática directa (FK).
 */
function computeFkHandPos(
  hipPos: THREE.Vector3,
  hipRotX: number,
  torsoHeight: number,
  shoulderLocal: THREE.Vector3,
  shoulderRot: [number, number, number],
  elbowRotX: number,
  upperLen: number,
  foreLen: number
): THREE.Vector3 {
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();

  m.makeTranslation(hipPos.x, hipPos.y, hipPos.z);
  e.set(hipRotX, 0, 0, "XYZ");
  m.multiply(new THREE.Matrix4().makeRotationFromQuaternion(q.setFromEuler(e)));
  m.multiply(new THREE.Matrix4().makeTranslation(shoulderLocal.x, torsoHeight + shoulderLocal.y, shoulderLocal.z));
  e.set(shoulderRot[0], shoulderRot[1], shoulderRot[2], "XYZ");
  m.multiply(new THREE.Matrix4().makeRotationFromQuaternion(q.setFromEuler(e)));
  m.multiply(new THREE.Matrix4().makeTranslation(0, -upperLen, 0));
  e.set(elbowRotX, 0, 0, "XYZ");
  m.multiply(new THREE.Matrix4().makeRotationFromQuaternion(q.setFromEuler(e)));
  m.multiply(new THREE.Matrix4().makeTranslation(0, -foreLen, 0));

  return new THREE.Vector3().setFromMatrixPosition(m);
}

/**
 * Motor paramétrico 3D nativo de IAvideoPlataform 5.0 (AI Character Forge).
 * Rig humanoide 2 segmentos, sockets reales, rostro UV 512x512 con lip-sync,
 * vestuario fiel a época/género y CERO modelos KayKit RPG.
 */
export const ModularActor3D: React.FC<ModularActor3DProps> = ({
  character,
  sceneFrame,
  sceneDurationFrames,
  isSpeaking,
  activeWord = null,
  wordProgress = 0.5,
  position,
  sceneAction = null,
  singleActor = false,
  isBackgroundWorker = false,
  haulAdvance,
  suppressActionProps = false,
  genre = "ciencia",
}) => {
  const { fps } = useVideoConfig();
  const progress = Math.min(1, Math.max(0, sceneFrame / Math.max(1, sceneDurationFrames)));
  const t = sceneFrame / Math.max(1, fps);
  const actionName = sceneAction?.action ?? character.action_name ?? mapPoseToAction3D(character.pose);

  const blueprint: CharacterBlueprint = useMemo(() => {
    if (character.character_blueprint) return character.character_blueprint;
    return buildCharacterBlueprint(character, { genre });
  }, [character, genre]);

  const metrics = useMemo(() => getBodyMetrics(blueprint.bodyType || character.body_type), [blueprint.bodyType, character.body_type]);
  const isFemale = blueprint.gender === "female";

  const skinColor = blueprint.skinTone || "#E8B896";
  const primaryCol = blueprint.palette.primary;
  const secondaryCol = blueprint.palette.secondary;
  const accentCol = blueprint.palette.accent;
  const trimCol = blueprint.palette.trim;
  const leatherCol = blueprint.palette.leather;
  const hairCol = blueprint.hairColor || "#1F1612";

  const fabricTex = useMemo(
    () => buildFabricTexture(blueprint.fabricTexture, primaryCol, secondaryCol, trimCol),
    [blueprint.fabricTexture, primaryCol, secondaryCol, trimCol]
  );
  useEffect(() => () => fabricTex?.dispose(), [fabricTex]);

  const nemesTex = useMemo(
    () => (blueprint.headwear === "nemes_cloth" ? buildNemesTexture("#F8F3E6", "#1E3A8A", "#FACC15") : null),
    [blueprint.headwear]
  );
  useEffect(() => () => nemesTex?.dispose(), [nemesTex]);

  const viseme = isSpeaking && !isBackgroundWorker ? classifyMouthViseme(activeWord || "", wordProgress) : "closed";
  const blink = !isBackgroundWorker && Math.sin(t * 1.45 + (character.action_phase ?? 0) * 5) > 0.96;

  // Mirada sutil viva según acción/expresión
  const gazeX = isSpeaking ? Math.sin(t * 1.6) * 0.25 : 0;
  const gazeY = actionName === "build_chisel" ? 0.5 : isSpeaking ? -0.1 : 0;

  const faceTex = useMemo(
    () =>
      buildFaceUvTexture({
        skinTone: skinColor,
        hairColor: hairCol,
        expression: character.expression || "neutral",
        viseme,
        isSpeaking: isSpeaking && !isBackgroundWorker,
        isFemale,
        ageStage: blueprint.ageStage || "adult",
        facialHair: blueprint.facialHair || "none",
        gazeX,
        gazeY,
        blink,
      }),
    [
      skinColor,
      hairCol,
      character.expression,
      viseme,
      isSpeaking,
      isBackgroundWorker,
      isFemale,
      blueprint.ageStage,
      blueprint.facialHair,
      gazeX,
      gazeY,
      blink,
    ]
  );
  useEffect(() => () => faceTex?.dispose(), [faceTex]);

  // Dimensiones anatómicas articuladas (en espacio local del actor, pies en y=0)
  const upperLegLen = 0.42;
  const lowerLegLen = 0.4;
  const footH = 0.08;
  const hipYBase = upperLegLen + lowerLegLen + footH; // ~0.90
  const torsoLen = 0.62;
  const upperArmLen = 0.34;
  const foreArmLen = 0.31;

  // Cinemática determinista por acción
  const phaseOffset = Number(character.action_phase ?? 0) * Math.PI * 2;
  const cyc = t * 5.2 + phaseOffset;
  const breath = Math.sin(t * 2.4 + phaseOffset) * 0.012;

  let hipRotX = 0;
  let hipBob = breath;
  let headRotX = isSpeaking ? Math.sin(t * 7.8) * 0.04 : 0;
  let headRotY = isSpeaking ? Math.sin(t * 1.9) * 0.06 : 0;
  let lLegRot = 0;
  let rLegRot = 0;
  let lKneeRot = 0;
  let rKneeRot = 0;
  let armLRot: [number, number, number] = [-0.08, 0, 0.14];
  let armRRot: [number, number, number] = [-0.08, 0, -0.14];
  let elbowLRot = -0.25;
  let elbowRRot = -0.25;
  let impactPhase = 0;

  if (actionName === "walk" || actionName === "run") {
    const amp = actionName === "run" ? 0.68 : 0.42;
    lLegRot = Math.sin(cyc) * amp;
    rLegRot = -Math.sin(cyc) * amp;
    lKneeRot = Math.max(0, -Math.sin(cyc) * 0.55);
    rKneeRot = Math.max(0, Math.sin(cyc) * 0.55);
    hipBob += Math.abs(Math.cos(cyc)) * (actionName === "run" ? 0.06 : 0.03);
    armLRot = [-Math.sin(cyc) * amp * 0.78, 0, 0.14];
    armRRot = [Math.sin(cyc) * amp * 0.78, 0, -0.14];
    elbowLRot = -0.45;
    elbowRRot = -0.45;
    hipRotX = actionName === "run" ? 0.18 : 0.05;
  } else if (actionName === "build_chisel") {
    const strikePeriod = 0.85;
    const raw = (t * (1 / strikePeriod) + Number(character.action_phase ?? 0)) % 1.0;
    const swing = raw < 0.52 ? -1.45 + (raw / 0.52) * 0.45 : -1.0 + ((raw - 0.52) / 0.12) * 1.1;
    impactPhase = raw >= 0.62 ? Math.min(1, (raw - 0.62) / 0.36) : 0;
    const malletAngle = raw >= 0.62 ? 0.08 - impactPhase * 0.55 : swing;

    hipRotX = 0.16;
    headRotX = 0.2;
    lLegRot = -0.2;
    rLegRot = 0.22;
    // Mano izquierda sostiene firme el cincel sobre el bloque frontal
    armLRot = [-1.18, 0.14, 0.1];
    elbowLRot = -0.48;
    // Mano derecha alza y golpea con el mazo
    armRRot = [malletAngle, -0.12, -0.1];
    elbowRRot = -0.58;
  } else if (actionName === "haul_rope") {
    const tug = Math.sin(t * 4.4 + phaseOffset);
    hipRotX = 0.24 + Math.max(0, tug) * 0.08;
    headRotX = -0.12;
    lLegRot = -0.34 + tug * 0.14;
    rLegRot = 0.32 - tug * 0.14;
    lKneeRot = 0.28;
    rKneeRot = 0.22;
    // Ambas manos se extienden hacia atrás-lados agarrando firme la cuerda continua
    armLRot = [0.65, 0.18, 0.24];
    armRRot = [0.65, -0.18, -0.24];
    elbowLRot = -0.35;
    elbowRRot = -0.35;
  } else if (actionName === "inspect_flashlight") {
    hipRotX = 0.08;
    armRRot = [-1.18, -0.12, -0.08];
    elbowRRot = -0.32;
    armLRot = [-0.24, 0, 0.22];
    elbowLRot = -0.45;
    headRotY = Math.sin(t * 1.4) * 0.22;
  } else if (actionName === "point_explain" || actionName === "converse") {
    const wave = Math.sin(t * 3.1 + phaseOffset) * 0.14;
    armRRot = [-1.05 + wave, -0.22, -0.22];
    elbowRRot = -0.38;
    armLRot = [-0.42 + wave * 0.5, 0.15, 0.18];
    elbowLRot = -0.68;
  } else if (actionName === "react_shock") {
    hipRotX = -0.08;
    armLRot = [-1.35, 0.2, 0.38];
    armRRot = [-1.35, -0.2, -0.38];
    elbowLRot = -0.75;
    elbowRRot = -0.75;
  } else {
    // Reposo vivo: respiración + microgesto sutil con la mano del prop
    const holdLeft = blueprint.defaultProp === "papyrus_scroll" || blueprint.defaultProp === "tablet";
    const holdRight =
      blueprint.defaultProp === "flashlight" ||
      blueprint.defaultProp === "magnifying_glass" ||
      blueprint.defaultProp === "pointer" ||
      blueprint.defaultProp === "key";
    if (holdLeft) {
      armLRot = [-0.82 + breath * 2, 0.18, 0.12];
      elbowLRot = -0.82;
    }
    if (holdRight) {
      armRRot = [-0.95 + Math.sin(t * 2.2) * 0.08, -0.15, -0.1];
      elbowRRot = -0.62;
    }
  }

  // Posición global del actor en el diorama
  const baseX = position
    ? position[0]
    : (() => {
        const startX = ((character.x ?? 50) - 50) * 0.048;
        const endX = character.move_to_x !== undefined ? (character.move_to_x - 50) * 0.048 : startX;
        const maxX = singleActor ? 0.95 : 1.55;
        return Math.max(-maxX, Math.min(maxX, startX + (endX - startX) * progress));
      })();

  const baseZ = position
    ? position[2]
    : (character.z_depth ?? 0) +
      ((character.move_to_z ?? character.z_depth ?? 0) - (character.z_depth ?? 0)) * progress;
  const baseY = position ? position[1] : 0;

  const localHaulAdvance =
    haulAdvance !== undefined
      ? haulAdvance
      : actionName === "haul_rope"
        ? -0.3 + progress * 0.78 + Math.sin(progress * Math.PI * 2) * 0.03
        : 0;

  const facingDeg = Number(character.facing_deg ?? 0);
  const facingRad = (facingDeg * Math.PI) / 180;
  const dxAdv = Math.sin(facingRad) * localHaulAdvance;
  const dzAdv = Math.cos(facingRad) * localHaulAdvance;

  const hipPos = useMemo(() => new THREE.Vector3(0, hipYBase + hipBob, 0), [hipYBase, hipBob]);
  const armAttachX = metrics.shoulderW * 0.88;
  const handLPos = computeFkHandPos(
    hipPos,
    hipRotX,
    torsoLen - 0.08,
    new THREE.Vector3(-armAttachX, 0, 0),
    armLRot,
    elbowLRot,
    upperArmLen,
    foreArmLen
  );
  const handRPos = computeFkHandPos(
    hipPos,
    hipRotX,
    torsoLen - 0.08,
    new THREE.Vector3(armAttachX, 0, 0),
    armRRot,
    elbowRRot,
    upperArmLen,
    foreArmLen
  );

  // Geometría exacta de trabajo (build_chisel): bloque delante del trabajador
  const blockX = -0.05;
  const blockYTop = 0.84;
  const blockZ = 0.96;
  const chiselTarget = new THREE.Vector3(blockX, blockYTop + 0.02, blockZ - 0.14);
  const chiselCenter = handLPos.clone().lerp(chiselTarget, 0.52);
  const chiselDir = chiselTarget.clone().sub(handLPos);
  const chiselLen = Math.max(0.45, Math.min(0.95, chiselDir.length()));
  const chiselQuat = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, -1, 0),
    chiselDir.clone().normalize()
  );
  const malletStrikeLerp = impactPhase > 0 ? Math.sin(Math.min(1, impactPhase * 2.1) * (Math.PI / 2)) : 0;
  const malletPitch = -0.95 + malletStrikeLerp * 1.15;

  const sledLocalZ = -1.52;
  const activeProp = character.held_prop && character.held_prop !== "none" ? character.held_prop : blueprint.defaultProp;
  const totalScale = (character.scale ?? 1.0) * 1.0;

  const isBareTorso = blueprint.garmentTop === "bare_chest_sash";
  const hasLongCoat =
    blueprint.garmentTop === "trench_coat" ||
    blueprint.garmentTop === "long_overcoat" ||
    blueprint.garmentTop === "lab_coat";
  const isSkirtGarment =
    blueprint.garmentBottom === "shendyt" ||
    blueprint.garmentBottom === "greek_chiton" ||
    blueprint.garmentBottom === "roman_tunic";
  const hasGlasses = blueprint.accessories.includes("glasses") || character.accessory === "glasses";

  // Geometría orgánica de torso (LatheGeometry esculpida por bodyType — adiós cilindro rígido)
  const torsoGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(metrics.hipR * 0.96, 0.04),
      new THREE.Vector2(metrics.waistR * 0.98, torsoLen * 0.34),
      new THREE.Vector2(metrics.chestR * 1.12, torsoLen * 0.72),
      new THREE.Vector2(metrics.chestR * 1.04, torsoLen * 0.92),
      new THREE.Vector2(0.135, torsoLen),
      new THREE.Vector2(0.0, torsoLen),
    ];
    return new THREE.LatheGeometry(pts, 20);
  }, [metrics.hipR, metrics.waistR, metrics.chestR, torsoLen]);
  useEffect(() => () => torsoGeo.dispose(), [torsoGeo]);

  const torsoMatColor = isBareTorso ? skinColor : "#FFFFFF";
  const legColor = isSkirtGarment || blueprint.footwear === "sandals"
    ? skinColor
    : blueprint.id === "tomas"
      ? "#3F3A36"
      : blueprint.id === "mateo"
        ? "#1E293B"
        : blueprint.id === "sofia"
          ? "#1E3A5F"
          : secondaryCol;
  const upperSleeveColor = isBareTorso ? skinColor : primaryCol;
  const shoeColor = leatherCol;

  return (
    <group
      position={[baseX + dxAdv, baseY, baseZ + dzAdv]}
      rotation={[0, facingRad, 0]}
      scale={[totalScale * metrics.sx, totalScale * metrics.sy, totalScale * metrics.sz]}
    >
      {/* CADERA + TREN INFERIOR */}
      <group position={[0, hipPos.y, 0]}>
        {/* Unión suave de cadera (evita hueco entre torso y piernas) */}
        <mesh position={[0, 0.0, 0]} castShadow receiveShadow={false}>
          <sphereGeometry args={[metrics.hipR * 0.92, 14, 10]} />
          <meshStandardMaterial color={isSkirtGarment ? primaryCol : legColor} roughness={0.78} />
        </mesh>

        {/* Pierna izquierda */}
        <group position={[-0.125, 0, 0]} rotation={[lLegRot, 0, 0]}>
          <mesh position={[0, -upperLegLen * 0.5, 0]} castShadow receiveShadow={false}>
            <capsuleGeometry args={[0.088, upperLegLen * 0.56, 6, 10]} />
            <meshStandardMaterial color={legColor} roughness={0.78} />
          </mesh>
          <mesh position={[0, -upperLegLen, 0]} receiveShadow={false}>
            <sphereGeometry args={[0.078, 10, 8]} />
            <meshStandardMaterial color={legColor} roughness={0.78} />
          </mesh>
          <group position={[0, -upperLegLen, 0]} rotation={[lKneeRot, 0, 0]}>
            <mesh position={[0, -lowerLegLen * 0.5, 0]} castShadow receiveShadow={false}>
              <capsuleGeometry args={[0.072, lowerLegLen * 0.56, 6, 10]} />
              <meshStandardMaterial color={legColor} roughness={0.76} />
            </mesh>
            {/* Pie / calzado esculpido con volumen real (suela + puntera redondeada + correa en sandalias) */}
            <group position={[0, -lowerLegLen - 0.02, 0.04]}>
              <mesh position={[0, -0.025, 0.015]} castShadow receiveShadow={false}>
                <boxGeometry args={[0.14, 0.036, 0.24]} />
                <meshStandardMaterial color={shoeColor} roughness={0.78} />
              </mesh>
              <mesh position={[0, 0.008, 0.075]} scale={[1.0, 0.65, 1.15]} castShadow receiveShadow={false}>
                <sphereGeometry args={[0.07, 10, 8]} />
                <meshStandardMaterial color={blueprint.footwear === "sandals" ? skinColor : shoeColor} roughness={blueprint.footwear === "sandals" ? 0.56 : 0.62} />
              </mesh>
              {blueprint.footwear === "sandals" ? (
                <mesh position={[0, 0.022, 0.045]} rotation={[0.15, 0, Math.PI / 2]} receiveShadow={false}>
                  <cylinderGeometry args={[0.018, 0.018, 0.145, 8]} />
                  <meshStandardMaterial color={shoeColor} roughness={0.72} />
                </mesh>
              ) : null}
            </group>
          </group>
        </group>

        {/* Pierna derecha */}
        <group position={[0.125, 0, 0]} rotation={[rLegRot, 0, 0]}>
          <mesh position={[0, -upperLegLen * 0.5, 0]} castShadow receiveShadow={false}>
            <capsuleGeometry args={[0.088, upperLegLen * 0.56, 6, 10]} />
            <meshStandardMaterial color={legColor} roughness={0.78} />
          </mesh>
          <mesh position={[0, -upperLegLen, 0]} receiveShadow={false}>
            <sphereGeometry args={[0.078, 10, 8]} />
            <meshStandardMaterial color={legColor} roughness={0.78} />
          </mesh>
          <group position={[0, -upperLegLen, 0]} rotation={[rKneeRot, 0, 0]}>
            <mesh position={[0, -lowerLegLen * 0.5, 0]} castShadow receiveShadow={false}>
              <capsuleGeometry args={[0.072, lowerLegLen * 0.56, 6, 10]} />
              <meshStandardMaterial color={legColor} roughness={0.76} />
            </mesh>
            <group position={[0, -lowerLegLen - 0.02, 0.04]}>
              <mesh position={[0, -0.025, 0.015]} castShadow receiveShadow={false}>
                <boxGeometry args={[0.14, 0.036, 0.24]} />
                <meshStandardMaterial color={shoeColor} roughness={0.78} />
              </mesh>
              <mesh position={[0, 0.008, 0.075]} scale={[1.0, 0.65, 1.15]} castShadow receiveShadow={false}>
                <sphereGeometry args={[0.07, 10, 8]} />
                <meshStandardMaterial color={blueprint.footwear === "sandals" ? skinColor : shoeColor} roughness={blueprint.footwear === "sandals" ? 0.56 : 0.62} />
              </mesh>
              {blueprint.footwear === "sandals" ? (
                <mesh position={[0, 0.022, 0.045]} rotation={[0.15, 0, Math.PI / 2]} receiveShadow={false}>
                  <cylinderGeometry args={[0.018, 0.018, 0.145, 8]} />
                  <meshStandardMaterial color={shoeColor} roughness={0.72} />
                </mesh>
              ) : null}
            </group>
          </group>
        </group>

        {/* hipSocket: Shendyt egipcio / chiton griego / cinturón + faldón de gabardina */}
        {blueprint.garmentBottom === "shendyt" ? (
          <group position={[0, -0.04, 0]}>
            <mesh position={[0, -0.11, 0]} castShadow receiveShadow={false}>
              <cylinderGeometry args={[metrics.hipR + 0.02, metrics.hipR + 0.08, 0.34, 14]} />
              <meshStandardMaterial color="#FFFFFF" map={fabricTex ?? undefined} roughness={0.84} />
            </mesh>
            {/* Cinturón dorado/cuero */}
            <mesh position={[0, 0.06, 0]} receiveShadow={false}>
              <cylinderGeometry args={[metrics.hipR + 0.032, metrics.hipR + 0.032, 0.085, 14]} />
              <meshStandardMaterial color={trimCol} roughness={0.45} metalness={0.35} />
            </mesh>
            {/* Pliegue delantero ceremonial */}
            <mesh position={[0, -0.11, metrics.hipR + 0.038]} rotation={[-0.08, 0, 0]} receiveShadow={false}>
              <boxGeometry args={[0.16, 0.32, 0.035]} />
              <meshStandardMaterial color={blueprint.id === "hemiunu" ? trimCol : primaryCol} roughness={0.72} />
            </mesh>
          </group>
        ) : blueprint.garmentBottom === "greek_chiton" || blueprint.garmentBottom === "roman_tunic" ? (
          <group>
            <mesh position={[0, -0.22, 0]} castShadow receiveShadow={false}>
              <cylinderGeometry args={[metrics.hipR + 0.02, metrics.hipR + 0.14, 0.52, 16]} />
              <meshStandardMaterial color="#FFFFFF" map={fabricTex ?? undefined} roughness={0.88} />
            </mesh>
            <mesh position={[0, 0.04, 0]} receiveShadow={false}>
              <cylinderGeometry args={[metrics.hipR + 0.036, metrics.hipR + 0.036, 0.07, 16]} />
              <meshStandardMaterial color={trimCol} roughness={0.35} metalness={0.55} />
            </mesh>
          </group>
        ) : hasLongCoat ? (
          <mesh position={[0, -0.18, 0]} castShadow receiveShadow={false}>
            <cylinderGeometry args={[metrics.hipR + 0.035, metrics.hipR + 0.13, 0.44, 14]} />
            <meshStandardMaterial color="#FFFFFF" map={fabricTex ?? undefined} roughness={0.78} />
          </mesh>
        ) : (
          <mesh position={[0, 0.02, 0]} receiveShadow={false}>
            <cylinderGeometry args={[metrics.hipR + 0.02, metrics.hipR + 0.02, 0.08, 12]} />
            <meshStandardMaterial color={leatherCol} roughness={0.6} />
          </mesh>
        )}

        {/* TORSO + CUELLO + CABEZA + BRAZOS */}
        <group rotation={[hipRotX, 0, 0]}>
          {/* Torso esculpido orgánico con LatheGeometry (adiós cilindro recto) */}
          <mesh geometry={torsoGeo} castShadow receiveShadow={false}>
            <meshStandardMaterial
              color={torsoMatColor}
              map={isBareTorso ? undefined : fabricTex ?? undefined}
              roughness={isBareTorso ? 0.56 : 0.88}
              metalness={0.02}
            />
          </mesh>
          {/* Puente anatómico de clavícula y hombros */}
          <mesh position={[0, torsoLen - 0.06, 0]} scale={[1.05, 0.42, 0.72]} castShadow receiveShadow={false}>
            <sphereGeometry args={[metrics.shoulderW * 0.94, 16, 12]} />
            <meshStandardMaterial
              color={isBareTorso ? skinColor : primaryCol}
              roughness={isBareTorso ? 0.56 : 0.86}
            />
          </mesh>

          {/* Detalles auténticos de vestuario superior (torsoSocket / neckSocket) */}
          {isBareTorso ? (
            <>
              {/* Banda diagonal de lino/cuerda de obrero egipcio */}
              <mesh position={[0, torsoLen * 0.52, 0]} rotation={[0, 0, 0.62]} receiveShadow={false}>
                <torusGeometry args={[metrics.chestR + 0.025, 0.035, 8, 22]} />
                <meshStandardMaterial color={secondaryCol} roughness={0.88} />
              </mesh>
              {blueprint.collarType === "bronze_pectoral" ? (
                <mesh position={[0, torsoLen * 0.8, 0.18]} receiveShadow={false}>
                  <boxGeometry args={[0.24, 0.09, 0.04]} />
                  <meshStandardMaterial color="#D97706" metalness={0.7} roughness={0.3} />
                </mesh>
              ) : null}
            </>
          ) : null}

          {blueprint.collarType === "usekh_collar" ? (
            <group position={[0, torsoLen - 0.02, 0]}>
              <mesh rotation={[Math.PI / 2, 0, 0]} receiveShadow={false}>
                <torusGeometry args={[metrics.chestR + 0.03, 0.045, 8, 20]} />
                <meshStandardMaterial color={trimCol} metalness={0.6} roughness={0.3} />
              </mesh>
              <mesh position={[0, -0.05, 0]} rotation={[Math.PI / 2, 0, 0]} receiveShadow={false}>
                <torusGeometry args={[metrics.chestR + 0.05, 0.032, 8, 20]} />
                <meshStandardMaterial color={accentCol} roughness={0.45} />
              </mesh>
            </group>
          ) : null}

          {blueprint.garmentTop === "greek_himation" || blueprint.garmentTop === "roman_tunic_toga" ? (
            <mesh position={[0.02, torsoLen * 0.56, 0]} rotation={[0.18, 0.25, -0.58]} receiveShadow={false}>
              <torusGeometry args={[metrics.chestR + 0.052, 0.072, 8, 24]} />
              <meshStandardMaterial color={secondaryCol} roughness={0.86} />
            </mesh>
          ) : null}

          {blueprint.garmentTop === "trench_coat" || blueprint.garmentTop === "lab_coat" ? (
            <>
              {/* Camisa interior visible en escote */}
              <mesh position={[0, torsoLen * 0.62, metrics.chestR * 0.72]} receiveShadow={false}>
                <boxGeometry args={[0.16, 0.42, 0.08]} />
                <meshStandardMaterial color={blueprint.garmentTop === "lab_coat" ? secondaryCol : "#E2E8F0"} roughness={0.7} />
              </mesh>
              {/* Solapas */}
              {[-1, 1].map((s) => (
                <mesh key={s} position={[s * 0.1, torsoLen * 0.72, metrics.chestR * 0.78]} rotation={[0, s * -0.25, s * 0.18]} receiveShadow={false}>
                  <boxGeometry args={[0.09, 0.28, 0.035]} />
                  <meshStandardMaterial color={primaryCol} roughness={0.75} />
                </mesh>
              ))}
              {blueprint.accessories.includes("id_badge") ? (
                <mesh position={[0.13, torsoLen * 0.72, metrics.chestR * 0.96]} receiveShadow={false}>
                  <boxGeometry args={[0.082, 0.1, 0.014]} />
                  <meshStandardMaterial color="#38BDF8" emissive="#0284C7" emissiveIntensity={0.25} />
                </mesh>
              ) : null}
              {blueprint.accessories.includes("trench_belt") ? (
                <mesh position={[0, 0.14, 0]} receiveShadow={false}>
                  <cylinderGeometry args={[metrics.waistR + 0.038, metrics.waistR + 0.038, 0.075, 16]} />
                  <meshStandardMaterial color={secondaryCol} roughness={0.55} />
                </mesh>
              ) : null}
            </>
          ) : null}

          {blueprint.collarType === "shirt_tie" ? (
            <>
              <mesh position={[0, torsoLen * 0.72, metrics.chestR * 0.78]} receiveShadow={false}>
                <boxGeometry args={[0.15, 0.34, 0.06]} />
                <meshStandardMaterial color="#F8FAFC" roughness={0.68} />
              </mesh>
              <mesh position={[0, torsoLen * 0.66, metrics.chestR * 0.92]} receiveShadow={false}>
                <boxGeometry args={[0.055, 0.28, 0.025]} />
                <meshStandardMaterial color={accentCol} roughness={0.55} />
              </mesh>
            </>
          ) : null}

          {blueprint.garmentTop === "hoodie" ? (
            <>
              {/* Capucha recogida atrás + cordones frontales */}
              <mesh position={[0, torsoLen - 0.02, -0.06]} rotation={[0.45, 0, 0]} receiveShadow={false}>
                <torusGeometry args={[0.18, 0.065, 8, 16]} />
                <meshStandardMaterial color={secondaryCol} roughness={0.88} />
              </mesh>
              {[-0.06, 0.06].map((dx, i) => (
                <mesh key={i} position={[dx, torsoLen * 0.7, metrics.chestR + 0.025]} receiveShadow={false}>
                  <cylinderGeometry args={[0.01, 0.01, 0.22, 6]} />
                  <meshStandardMaterial color="#F8FAFC" roughness={0.8} />
                </mesh>
              ))}
            </>
          ) : null}

          {/* Cuello anatómico engrosado y suavizado (adiós cuello de palillo) */}
          <mesh position={[0, torsoLen + 0.05, 0]} castShadow receiveShadow={false}>
            <cylinderGeometry args={[0.118, 0.148, 0.17, 16]} />
            <meshStandardMaterial color={skinColor} roughness={0.56} />
          </mesh>

          {/* CABEZA 3D con textura UV 512x512 + nariz/orejas 3D + tocado */}
          <group position={[0, torsoLen + 0.34, 0.01]} rotation={[headRotX, headRotY, 0]}>
            {/* Esfera rotada -PI/2 para que u=0.5 (rostro) mire a +Z y la costura quede atrás (-Z) */}
            <mesh rotation={[0, -Math.PI / 2, 0]} castShadow receiveShadow={false}>
              <sphereGeometry args={[0.29, 32, 24]} />
              <meshStandardMaterial map={faceTex ?? undefined} roughness={0.58} metalness={0.02} />
            </mesh>

            {/* Nariz 3D sutil integrada al rostro */}
            <mesh position={[0, -0.02, 0.278]} castShadow={false} receiveShadow={false}>
              <sphereGeometry args={[0.038, 12, 10]} />
              <meshStandardMaterial color={shiftHex(skinColor, -0.04)} roughness={0.58} />
            </mesh>

            {/* Orejas 3D */}
            {[-1, 1].map((s) => (
              <mesh key={s} position={[s * 0.278, -0.01, -0.015]} receiveShadow={false}>
                <sphereGeometry args={[0.056, 10, 8]} />
                <meshStandardMaterial color={shiftHex(skinColor, -0.05)} roughness={0.62} />
              </mesh>
            ))}

            {/* Barba ceremonial egipcia fina (Hemiunu) */}
            {blueprint.facialHair === "ceremonial_chin_beard" ? (
              <mesh position={[0, -0.25, 0.19]} rotation={[-0.25, 0, 0]} castShadow receiveShadow={false}>
                <cylinderGeometry args={[0.024, 0.016, 0.15, 8]} />
                <meshStandardMaterial color="#1E293B" roughness={0.48} metalness={0.35} />
              </mesh>
            ) : null}

            {/* Lentes 3D (Sofía / Tomás) */}
            {hasGlasses ? (
              <group position={[0, 0.018, 0.278]}>
                {[-0.088, 0.088].map((gx, i) => (
                  <group key={i} position={[gx, 0, 0]}>
                    <mesh>
                      <torusGeometry args={[0.066, 0.011, 8, 18]} />
                      <meshStandardMaterial color="#1E293B" metalness={0.8} roughness={0.25} />
                    </mesh>
                    <mesh position={[0, 0, -0.005]}>
                      <circleGeometry args={[0.062, 14]} />
                      <meshBasicMaterial color="#BAE6FD" transparent opacity={0.22} />
                    </mesh>
                  </group>
                ))}
                <mesh position={[0, 0, 0]}>
                  <boxGeometry args={[0.055, 0.013, 0.013]} />
                  <meshStandardMaterial color="#1E293B" metalness={0.8} roughness={0.25} />
                </mesh>
              </group>
            ) : null}

            {/* headSocket: Tocado auténtico por época */}
            {blueprint.headwear === "nemes_cloth" ? (
              <group>
                <mesh position={[0, 0.1, -0.025]} castShadow receiveShadow={false}>
                  <sphereGeometry args={[0.315, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
                  <meshStandardMaterial map={nemesTex ?? undefined} roughness={0.68} />
                </mesh>
                {/* Solapas laterales del nemes sobre los hombros */}
                {[-1, 1].map((s) => (
                  <mesh key={s} position={[s * 0.245, -0.14, -0.07]} rotation={[0.08, 0, s * 0.1]} castShadow receiveShadow={false}>
                    <boxGeometry args={[0.14, 0.39, 0.21]} />
                    <meshStandardMaterial map={nemesTex ?? undefined} roughness={0.7} />
                  </mesh>
                ))}
                {/* Cinta dorada frontal */}
                <mesh position={[0, 0.148, 0.015]} rotation={[Math.PI / 2 - 0.18, 0, 0]} receiveShadow={false}>
                  <torusGeometry args={[0.295, 0.024, 8, 24]} />
                  <meshStandardMaterial color="#FACC15" metalness={0.78} roughness={0.25} />
                </mesh>
              </group>
            ) : blueprint.headwear === "linen_headband" ? (
              <group>
                <mesh position={[0, 0.09, -0.02]} castShadow receiveShadow={false}>
                  <sphereGeometry args={[0.305, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
                  <meshStandardMaterial color={hairCol} roughness={0.86} />
                </mesh>
                <mesh position={[0, 0.135, 0.01]} rotation={[Math.PI / 2 - 0.14, 0, 0]} receiveShadow={false}>
                  <torusGeometry args={[0.296, 0.028, 8, 24]} />
                  <meshStandardMaterial color={primaryCol} roughness={0.85} />
                </mesh>
              </group>
            ) : blueprint.headwear === "fedora" || blueprint.headwear === "noir_hat" ? (
              <group position={[0, 0.195, -0.01]} rotation={[-0.12, 0, 0]}>
                <mesh position={[0, 0, 0]} castShadow receiveShadow={false}>
                  <cylinderGeometry args={[0.41, 0.43, 0.03, 24]} />
                  <meshStandardMaterial color={blueprint.headwear === "noir_hat" ? "#090D16" : "#1E293B"} roughness={0.75} />
                </mesh>
                <mesh position={[0, 0.125, 0]} castShadow receiveShadow={false}>
                  <cylinderGeometry args={[0.21, 0.25, 0.23, 20]} />
                  <meshStandardMaterial color={blueprint.headwear === "noir_hat" ? "#0F172A" : "#334155"} roughness={0.72} />
                </mesh>
                <mesh position={[0, 0.035, 0]} receiveShadow={false}>
                  <cylinderGeometry args={[0.255, 0.255, 0.05, 20]} />
                  <meshStandardMaterial color={blueprint.headwear === "noir_hat" ? "#1E293B" : accentCol} roughness={0.5} />
                </mesh>
              </group>
            ) : (
              <group>
                {blueprint.hairStyle === "bald_sides" ? (
                  <mesh position={[0, 0.02, -0.07]} receiveShadow={false}>
                    <torusGeometry args={[0.255, 0.062, 8, 18, Math.PI * 1.15]} />
                    <meshStandardMaterial color={hairCol} roughness={0.84} />
                  </mesh>
                ) : (
                  <mesh position={[0, 0.09, -0.025]} castShadow receiveShadow={false}>
                    <sphereGeometry args={[0.31, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
                    <meshStandardMaterial color={hairCol} roughness={0.82} />
                  </mesh>
                )}
                {blueprint.hairStyle === "bun" ? (
                  <mesh position={[0, 0.2, -0.29]} castShadow receiveShadow={false}>
                    <sphereGeometry args={[0.125, 14, 12]} />
                    <meshStandardMaterial color={hairCol} roughness={0.82} />
                  </mesh>
                ) : null}
                {blueprint.hairStyle === "ponytail" ? (
                  <mesh position={[0, 0.02, -0.31]} rotation={[0.4, 0, 0]} castShadow receiveShadow={false}>
                    <capsuleGeometry args={[0.068, 0.24, 6, 10]} />
                    <meshStandardMaterial color={hairCol} roughness={0.82} />
                  </mesh>
                ) : null}
                {blueprint.hairStyle === "curly" ? (
                  <>
                    {[-0.2, -0.07, 0.07, 0.2].map((cx, i) => (
                      <mesh key={i} position={[cx, 0.235 + (i % 2) * 0.036, 0.055 - (i % 2) * 0.075]} receiveShadow={false}>
                        <sphereGeometry args={[0.105, 10, 8]} />
                        <meshStandardMaterial color={hairCol} roughness={0.86} />
                      </mesh>
                    ))}
                  </>
                ) : null}
              </group>
            )}
          </group>

          {/* BRAZO IZQUIERDO (2 segmentos FK con hombro y codo redondeados) */}
          <group position={[-armAttachX, torsoLen - 0.08, 0]} rotation={armLRot}>
            <mesh position={[0, 0, 0]} castShadow receiveShadow={false}>
              <sphereGeometry args={[0.084, 10, 8]} />
              <meshStandardMaterial color={upperSleeveColor} roughness={0.72} />
            </mesh>
            <mesh position={[0, -upperArmLen * 0.5, 0]} castShadow receiveShadow={false}>
              <capsuleGeometry args={[0.068, upperArmLen * 0.54, 6, 10]} />
              <meshStandardMaterial color={upperSleeveColor} roughness={0.72} />
            </mesh>
            <mesh position={[0, -upperArmLen, 0]} receiveShadow={false}>
              <sphereGeometry args={[0.06, 10, 8]} />
              <meshStandardMaterial color={skinColor} roughness={0.62} />
            </mesh>
            <group position={[0, -upperArmLen, 0]} rotation={[elbowLRot, 0, 0]}>
              <mesh position={[0, -foreArmLen * 0.5, 0]} castShadow receiveShadow={false}>
                <capsuleGeometry args={[0.056, foreArmLen * 0.54, 6, 10]} />
                <meshStandardMaterial color={skinColor} roughness={0.62} />
              </mesh>
              {blueprint.accessories.includes("wrist_wraps") ? (
                <mesh position={[0, -foreArmLen + 0.05, 0]} receiveShadow={false}>
                  <cylinderGeometry args={[0.062, 0.062, 0.08, 10]} />
                  <meshStandardMaterial color={primaryCol} roughness={0.86} />
                </mesh>
              ) : null}
              {/* Mano estilizada con palma + pulgar */}
              <group position={[0, -foreArmLen, 0]}>
                <mesh receiveShadow={false}>
                  <sphereGeometry args={[0.068, 12, 10]} />
                  <meshStandardMaterial color={skinColor} roughness={0.56} />
                </mesh>
                <mesh position={[0.052, 0.012, 0.032]} receiveShadow={false}>
                  <sphereGeometry args={[0.03, 8, 6]} />
                  <meshStandardMaterial color={skinColor} roughness={0.56} />
                </mesh>
              </group>
            </group>
          </group>

          {/* BRAZO DERECHO (2 segmentos FK con hombro y codo redondeados) */}
          <group position={[armAttachX, torsoLen - 0.08, 0]} rotation={armRRot}>
            <mesh position={[0, 0, 0]} castShadow receiveShadow={false}>
              <sphereGeometry args={[0.084, 10, 8]} />
              <meshStandardMaterial color={upperSleeveColor} roughness={0.72} />
            </mesh>
            <mesh position={[0, -upperArmLen * 0.5, 0]} castShadow receiveShadow={false}>
              <capsuleGeometry args={[0.068, upperArmLen * 0.54, 6, 10]} />
              <meshStandardMaterial color={upperSleeveColor} roughness={0.72} />
            </mesh>
            <mesh position={[0, -upperArmLen, 0]} receiveShadow={false}>
              <sphereGeometry args={[0.06, 10, 8]} />
              <meshStandardMaterial color={skinColor} roughness={0.62} />
            </mesh>
            <group position={[0, -upperArmLen, 0]} rotation={[elbowRRot, 0, 0]}>
              <mesh position={[0, -foreArmLen * 0.5, 0]} castShadow receiveShadow={false}>
                <capsuleGeometry args={[0.056, foreArmLen * 0.54, 6, 10]} />
                <meshStandardMaterial color={skinColor} roughness={0.62} />
              </mesh>
              {blueprint.accessories.includes("wrist_wraps") ? (
                <mesh position={[0, -foreArmLen + 0.05, 0]} receiveShadow={false}>
                  <cylinderGeometry args={[0.062, 0.062, 0.08, 10]} />
                  <meshStandardMaterial color={primaryCol} roughness={0.86} />
                </mesh>
              ) : null}
              <group position={[0, -foreArmLen, 0]}>
                <mesh receiveShadow={false}>
                  <sphereGeometry args={[0.068, 12, 10]} />
                  <meshStandardMaterial color={skinColor} roughness={0.56} />
                </mesh>
                <mesh position={[-0.052, 0.012, 0.032]} receiveShadow={false}>
                  <sphereGeometry args={[0.03, 8, 6]} />
                  <meshStandardMaterial color={skinColor} roughness={0.56} />
                </mesh>
              </group>
            </group>
          </group>
        </group>
      </group>

      {/* PROPS DE ACCIÓN EN SOCKETS REALES (handRPos / handLPos exactos vía FK) */}
      {!isBackgroundWorker && actionName === "build_chisel" ? (
        <>
          <group position={handRPos} rotation={[malletPitch, -0.16, -0.1]}>
            <MalletPropMesh />
          </group>
          <group position={chiselCenter} quaternion={chiselQuat} scale={[1, chiselLen / 0.56, 1]}>
            <ChiselPropMesh />
          </group>
          {!suppressActionProps ? (
            <QuarryChiselBlockFX
              contactX={blockX}
              contactY={blockYTop}
              contactZ={blockZ}
              impactPhase={impactPhase}
              t={t}
            />
          ) : null}
        </>
      ) : null}

      {!isBackgroundWorker && actionName === "haul_rope" && !suppressActionProps ? (
        <HaulRopeAndSledRig
          leftHand={handLPos}
          rightHand={handRPos}
          sledLocalZ={sledLocalZ}
          advance={localHaulAdvance}
        />
      ) : null}

      {!isBackgroundWorker && actionName !== "build_chisel" && actionName !== "haul_rope" ? (
        <>
          {activeProp === "flashlight" || actionName === "inspect_flashlight" ? (
            <group position={handRPos} rotation={[0.16, 0, 0]}>
              <mesh position={[0, 0, 0.14]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow={false}>
                <cylinderGeometry args={[0.055, 0.042, 0.3, 10]} />
                <meshStandardMaterial color="#1E293B" metalness={0.72} roughness={0.3} />
              </mesh>
              <mesh position={[0, 0, 0.29]}>
                <sphereGeometry args={[0.048, 8, 8]} />
                <meshBasicMaterial color="#FEF08A" />
              </mesh>
              <mesh position={[0, -0.05, 1.35]} rotation={[-Math.PI / 2, 0, 0]}>
                <coneGeometry args={[0.62, 2.2, 14, 1, true]} />
                <meshBasicMaterial
                  color="#FEF08A"
                  transparent
                  opacity={0.18}
                  side={THREE.DoubleSide}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                />
              </mesh>
            </group>
          ) : null}

          {activeProp === "magnifying_glass" ? (
            <group position={handRPos} rotation={[0.15, 0, 0]}>
              <mesh position={[0, 0.12, 0.05]} castShadow receiveShadow={false}>
                <cylinderGeometry args={[0.024, 0.024, 0.28, 8]} />
                <meshStandardMaterial color="#78350F" roughness={0.65} />
              </mesh>
              <mesh position={[0, 0.34, 0.05]}>
                <torusGeometry args={[0.125, 0.024, 8, 18]} />
                <meshStandardMaterial color="#FACC15" metalness={0.8} roughness={0.24} />
              </mesh>
              <mesh position={[0, 0.34, 0.05]}>
                <circleGeometry args={[0.115, 16]} />
                <meshBasicMaterial color="#BAE6FD" transparent opacity={0.42} side={THREE.DoubleSide} />
              </mesh>
            </group>
          ) : null}

          {activeProp === "papyrus_scroll" ? (
            <group position={handLPos} rotation={[0.25, 0.2, -0.28]}>
              <mesh castShadow receiveShadow={false}>
                <cylinderGeometry args={[0.064, 0.064, 0.54, 12]} />
                <meshStandardMaterial color="#FEF3C7" roughness={0.85} />
              </mesh>
              <mesh position={[0, 0.27, 0]} receiveShadow={false}>
                <cylinderGeometry args={[0.072, 0.072, 0.055, 10]} />
                <meshStandardMaterial color="#B45309" roughness={0.6} />
              </mesh>
              <mesh position={[0, -0.27, 0]} receiveShadow={false}>
                <cylinderGeometry args={[0.072, 0.072, 0.055, 10]} />
                <meshStandardMaterial color="#B45309" roughness={0.6} />
              </mesh>
            </group>
          ) : null}

          {activeProp === "pointer" ? (
            <group position={handRPos} rotation={[0.32, 0.25, -0.45]}>
              <mesh position={[0, 0.32, 0.1]} castShadow receiveShadow={false}>
                <cylinderGeometry args={[0.018, 0.024, 0.72, 8]} />
                <meshStandardMaterial color="#E2E8F0" metalness={0.68} roughness={0.28} />
              </mesh>
              <mesh position={[0, 0.68, 0.1]}>
                <sphereGeometry args={[0.042, 8, 8]} />
                <meshBasicMaterial color="#EF4444" />
              </mesh>
            </group>
          ) : null}

          {activeProp === "tablet" ? (
            <group position={handLPos} rotation={[-0.42, 0.22, 0]}>
              <mesh castShadow receiveShadow={false}>
                <boxGeometry args={[0.38, 0.28, 0.032]} />
                <meshStandardMaterial color="#0F172A" roughness={0.35} metalness={0.45} />
              </mesh>
              <mesh position={[0, 0, 0.02]}>
                <planeGeometry args={[0.32, 0.22]} />
                <meshBasicMaterial color="#38BDF8" />
              </mesh>
            </group>
          ) : null}

          {activeProp === "key" ? (
            <group position={handRPos} rotation={[0.2, 0, -0.25]}>
              <mesh position={[0, 0.08, 0]} receiveShadow={false}>
                <cylinderGeometry args={[0.016, 0.016, 0.24, 8]} />
                <meshStandardMaterial color="#FACC15" metalness={0.85} roughness={0.22} />
              </mesh>
              <mesh position={[0, -0.05, 0]} receiveShadow={false}>
                <torusGeometry args={[0.06, 0.016, 8, 14]} />
                <meshStandardMaterial color="#FACC15" metalness={0.85} roughness={0.22} />
              </mesh>
            </group>
          ) : null}
        </>
      ) : null}
    </group>
  );
};
