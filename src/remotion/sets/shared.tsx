import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { InteractiveProp3DSpec } from "../../types/video";
import { getCachedCanvasTexture } from "../three/textureCache";
import { computeDeterministicWindSway } from "../cinematic/CinematicShaders";

export function makeTex(
  w: number,
  h: number,
  paint: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (ctx) paint(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function useTex(
  key: string,
  w: number,
  h: number,
  paint: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  repeat = false
): THREE.CanvasTexture | null {
  return useMemo(() => getCachedCanvasTexture(key, w, h, paint, repeat), [key, w, h, repeat]);
}

/** Sky Dome 3D con gradiente vertical + nubes/estrellas */
export const SkyDome3D: React.FC<{
  top: string;
  mid: string;
  horizon: string;
  stars?: boolean;
  clouds?: boolean;
}> = ({ top, mid, horizon, stars = false, clouds = false }) => {
  const key = `sky-v3-${top}-${mid}-${horizon}-${stars}-${clouds}`;
  const texW = clouds ? 1024 : 512;
  const texH = clouds ? 512 : 256;
  const tex = useTex(key, texW, texH, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0.0, top);
    g.addColorStop(0.45, mid);
    g.addColorStop(0.75, horizon);
    g.addColorStop(1.0, horizon);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    if (stars) {
      for (let i = 0; i < 140; i += 1) {
        const sx = (i * 97 + 13) % w;
        const sy = 16 + ((i * 53) % Math.floor(h * 0.56));
        const r = i % 5 === 0 ? 2.6 : i % 2 === 0 ? 1.8 : 1.1;
        ctx.fillStyle =
          i % 7 === 0
            ? `rgba(186,230,253,${0.65 + (i % 3) * 0.14})`
            : `rgba(255,255,255,${0.55 + (i % 4) * 0.12})`;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      const moonGrad = ctx.createRadialGradient(w * 0.68, h * 0.36, 6, w * 0.68, h * 0.36, 64);
      moonGrad.addColorStop(0, "rgba(226,232,240,0.45)");
      moonGrad.addColorStop(0.4, "rgba(148,163,184,0.18)");
      moonGrad.addColorStop(1, "rgba(15,23,42,0)");
      ctx.fillStyle = moonGrad;
      ctx.fillRect(0, 20, w, 140);
      for (let i = 0; i < 12; i += 1) {
        const cx = (i * 57 + 18) % w;
        const cy = 62 + (i % 4) * 19;
        const cw = 36 + (i % 3) * 16;
        const ch = 7 + (i % 3) * 4;
        ctx.fillStyle = i % 2 === 0 ? "rgba(148, 163, 184, 0.22)" : "rgba(71, 85, 105, 0.30)";
        ctx.beginPath();
        ctx.ellipse(cx, cy, cw, ch, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (clouds) {
      for (let y = 110; y < 310; y += 11) {
        ctx.fillStyle = (y / 11) % 2 === 0 ? "rgba(255, 255, 255, 0.14)" : "rgba(29, 78, 216, 0.12)";
        ctx.fillRect(0, y, w, 5);
      }
      for (let i = 0; i < 42; i += 1) {
        const cx = (i * 25 + 11) % w;
        const cy = 128 + ((i * 37) % 142);
        const rx = 11 + (i % 4) * 4;
        const ry = 4.5 + (i % 3) * 2.2;
        ctx.fillStyle = "rgba(51, 65, 85, 0.34)";
        ctx.beginPath();
        ctx.ellipse(cx, cy + 4, rx, ry * 0.9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = i % 3 === 0 ? "rgba(255, 251, 235, 0.92)" : "rgba(241, 245, 249, 0.85)";
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx * 0.9, ry * 0.85, 0, 0, Math.PI * 2);
        ctx.ellipse(cx - rx * 0.48, cy + 2, rx * 0.56, ry * 0.65, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + rx * 0.44, cy + 1, rx * 0.58, ry * 0.72, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });

  return (
    <mesh scale={[-1, 1, 1]}>
      <sphereGeometry args={[38, 20, 14]} />
      <meshBasicMaterial map={tex ?? undefined} side={THREE.BackSide} depthWrite={false} fog={false} />
    </mesh>
  );
};

export const PalmTree3D: React.FC<{
  position: [number, number, number];
  scale?: number;
  t: number;
}> = ({ position, scale = 1, t }) => {
  const sway = computeDeterministicWindSway(t, position[0], position[2], 1.0);
  return (
    <group position={position} scale={[scale, scale, scale]}>
      {[0, 1, 2, 3, 4].map((seg) => (
        <mesh
          key={seg}
          position={[seg * 0.08, 0.4 + seg * 0.72, 0]}
          rotation={[0, 0, -0.09 - seg * 0.025]}
          castShadow
        >
          <cylinderGeometry args={[0.17 - seg * 0.018, 0.21 - seg * 0.018, 0.78, 8]} />
          <meshStandardMaterial color={seg % 2 === 0 ? "#78350F" : "#6B3410"} roughness={0.9} />
        </mesh>
      ))}
      <group position={[0.42, 3.85, 0]} rotation={[0, 0, sway]}>
        {[0, 1.05, 2.1, 3.15, 4.2, 5.25].map((ang, i) => (
          <group key={i} rotation={[0, ang, 0]}>
            <mesh position={[0.55, 0.05, 0]} rotation={[0, 0, -0.35]} castShadow>
              <boxGeometry args={[1.1, 0.08, 0.26]} />
              <meshStandardMaterial color="#15803D" roughness={0.78} />
            </mesh>
            <mesh position={[1.12, -0.26, 0]} rotation={[0, 0, -0.88]} castShadow>
              <coneGeometry args={[0.18, 0.82, 4]} />
              <meshStandardMaterial color="#166534" roughness={0.82} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
};

export const Brazier3D: React.FC<{
  position: [number, number, number];
  t: number;
}> = ({ position, t }) => {
  const f = 1 + Math.sin(t * 13 + position[0]) * 0.16;
  return (
    <group position={position}>
      <mesh position={[0, 0.48, 0]} castShadow>
        <cylinderGeometry args={[0.3, 0.18, 0.96, 10]} />
        <meshStandardMaterial color="#451A03" metalness={0.65} roughness={0.38} />
      </mesh>
      <mesh position={[0, 0.96, 0]}>
        <torusGeometry args={[0.28, 0.045, 8, 14]} />
        <meshStandardMaterial color="#B45309" metalness={0.75} roughness={0.28} />
      </mesh>
      <mesh position={[0, 1.24, 0]} scale={[f, f * 1.15, f]}>
        <coneGeometry args={[0.2, 0.5, 8]} />
        <meshBasicMaterial color="#F97316" toneMapped={false} />
      </mesh>
      <mesh position={[0, 1.18, 0]} scale={[0.62 * f, 0.72 * f, 0.62 * f]}>
        <coneGeometry args={[0.14, 0.34, 8]} />
        <meshBasicMaterial color="#FEF08A" toneMapped={false} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh
          key={i}
          position={[
            Math.sin(t * 3 + i * 2) * 0.16,
            1.45 + ((t * 1.2 + i * 0.33) % 0.95),
            Math.cos(t * 2.5 + i * 2) * 0.12,
          ]}
        >
          <sphereGeometry args={[0.035, 5, 5]} />
          <meshBasicMaterial color="#FDE047" />
        </mesh>
      ))}
      <pointLight position={[0, 1.48, 0]} intensity={2.6} color="#FB923C" distance={7} />
    </group>
  );
};

/**
 * Extra vivo reutilizable para multitudes y fondos (estándar v5.1):
 * NUNCA estático y NUNCA mirando de frente a cámara; orientado hacia su tarea
 * con ciclo de trabajo desfasado por índice.
 */
export const LivingExtra3D: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  t: number;
  phase: number;
  skin?: string;
  garmentColor?: string;
  accentColor?: string;
  scale?: number;
  task?: "haul" | "walk" | "build";
}> = ({
  position,
  rotationY = Math.PI * 0.35,
  t,
  phase,
  skin = "#B87A3D",
  garmentColor = "#F4ECDC",
  accentColor = "#92400E",
  scale = 0.6,
  task = "haul",
}) => {
  // Ningún extra mira de frente a cámara (|rotationY| >= 0.55 rad ≈ 32°)
  const safeRotY = Math.abs(rotationY) < 0.55 ? (rotationY >= 0 ? 0.72 : -0.72) : rotationY;
  const cyc = t * 4.6 + phase;
  const lean = task === "haul" ? -0.2 - Math.max(0, Math.sin(cyc)) * 0.16 : task === "build" ? 0.18 + Math.sin(cyc) * 0.14 : 0.08 + Math.sin(cyc) * 0.05;
  const legSwing = Math.sin(cyc) * (task === "walk" ? 0.35 : 0.22);
  const armSwing = task === "build" ? Math.sin(cyc * 1.4) * 0.6 : Math.sin(cyc) * 0.28;
  const headNod = Math.sin(cyc * 0.8) * 0.1;

  return (
    <group position={position} rotation={[0, safeRotY, 0]} scale={[scale, scale, scale]}>
      <mesh position={[-0.13, 0.36, 0]} rotation={[legSwing, 0, 0]} castShadow>
        <capsuleGeometry args={[0.065, 0.56, 6, 8]} />
        <meshStandardMaterial color={skin} roughness={0.6} />
      </mesh>
      <mesh position={[0.13, 0.36, 0]} rotation={[-legSwing, 0, 0]} castShadow>
        <capsuleGeometry args={[0.065, 0.56, 6, 8]} />
        <meshStandardMaterial color={skin} roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.72, 0]} castShadow>
        <cylinderGeometry args={[0.24, 0.3, 0.38, 10]} />
        <meshStandardMaterial color={garmentColor} roughness={0.88} />
      </mesh>
      <mesh position={[0, 0.9, 0]}>
        <cylinderGeometry args={[0.255, 0.255, 0.07, 10]} />
        <meshStandardMaterial color={accentColor} roughness={0.6} />
      </mesh>
      <group position={[0, 1.08, 0]} rotation={[lean, 0, 0]}>
        <mesh castShadow>
          <capsuleGeometry args={[0.22, 0.42, 6, 8]} />
          <meshStandardMaterial color={skin} roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.5, 0]} rotation={[headNod, 0.15, 0]} castShadow>
          <sphereGeometry args={[0.22, 10, 10]} />
          <meshStandardMaterial color={skin} roughness={0.58} />
        </mesh>
        <mesh position={[0, 0.58, -0.03]}>
          <sphereGeometry args={[0.22, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
          <meshStandardMaterial color="#1F1612" roughness={0.86} />
        </mesh>
        <mesh position={[-0.23, 0.16, 0.22]} rotation={[1.0 + armSwing, 0, 0]}>
          <capsuleGeometry args={[0.052, 0.42, 6, 8]} />
          <meshStandardMaterial color={skin} roughness={0.6} />
        </mesh>
        <mesh position={[0.23, 0.16, 0.22]} rotation={[1.0 - armSwing, 0, 0]}>
          <capsuleGeometry args={[0.052, 0.42, 6, 8]} />
          <meshStandardMaterial color={skin} roughness={0.6} />
        </mesh>
      </group>
    </group>
  );
};

/**
 * Multitud instanciada (7.0 — `THREE.InstancedMesh`):
 * Reduce ~96 draw calls de multitudes a 3 draw calls (cuerpos, cabezas, piernas).
 * 100% determinista frame a frame.
 */
export const InstancedCrowd3D: React.FC<{
  count: number;
  t: number;
  garmentColor?: string;
  secondaryColor?: string;
  skinColor?: string;
  zStart?: number;
}> = ({
  count,
  t,
  garmentColor = "#B45309",
  secondaryColor = "#1E293B",
  skinColor = "#C68642",
  zStart = -2.5,
}) => {
  const n = Math.max(0, Math.min(24, Math.floor(count)));
  const bodyRef = useRef<THREE.InstancedMesh>(null);
  const headRef = useRef<THREE.InstancedMesh>(null);
  const legRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const colorObj = useMemo(() => new THREE.Color(), []);

  useEffect(() => {
    if (!bodyRef.current || !headRef.current || !legRef.current || n === 0) return;
    for (let i = 0; i < n; i += 1) {
      const col = i % 6;
      const row = Math.floor(i / 6);
      const x = -2.9 + col * 1.15 + (row % 2) * 0.45;
      const z = zStart - row * 0.65;
      const phase = i * 0.85;
      const bob = Math.abs(Math.sin(t * 3.8 + phase)) * 0.045;
      const rotY = i % 2 === 0 ? 0.85 : -0.85;
      const sc = 0.56 + (i % 3) * 0.03;

      dummy.position.set(x, 0.44 * sc + bob, z);
      dummy.rotation.set(0, rotY, 0);
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      legRef.current.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, 0.92 * sc + bob, z);
      dummy.rotation.set(Math.sin(t * 2.6 + phase) * 0.08, rotY, 0);
      dummy.updateMatrix();
      bodyRef.current.setMatrixAt(i, dummy.matrix);
      colorObj.set(i % 2 === 0 ? garmentColor : secondaryColor);
      bodyRef.current.setColorAt(i, colorObj);

      dummy.position.set(x, 1.38 * sc + bob, z);
      dummy.rotation.set(0, rotY + Math.sin(t * 1.8 + phase) * 0.25, 0);
      dummy.updateMatrix();
      headRef.current.setMatrixAt(i, dummy.matrix);
    }
    bodyRef.current.instanceMatrix.needsUpdate = true;
    headRef.current.instanceMatrix.needsUpdate = true;
    legRef.current.instanceMatrix.needsUpdate = true;
    if (bodyRef.current.instanceColor) bodyRef.current.instanceColor.needsUpdate = true;
  }, [n, t, garmentColor, secondaryColor, zStart, dummy, colorObj]);

  if (n === 0) return null;
  return (
    <group>
      <instancedMesh ref={legRef} args={[undefined, undefined, n]} castShadow>
        <capsuleGeometry args={[0.14, 0.5, 4, 6]} />
        <meshStandardMaterial color={secondaryColor} roughness={0.85} />
      </instancedMesh>
      <instancedMesh ref={bodyRef} args={[undefined, undefined, n]} castShadow>
        <capsuleGeometry args={[0.24, 0.44, 6, 8]} />
        <meshStandardMaterial color="#FFFFFF" roughness={0.82} />
      </instancedMesh>
      <instancedMesh ref={headRef} args={[undefined, undefined, n]} castShadow>
        <sphereGeometry args={[0.22, 10, 8]} />
        <meshStandardMaterial color={skinColor} roughness={0.58} />
      </instancedMesh>
    </group>
  );
};

export const CompassNorth3D: React.FC<{ t: number }> = ({ t }) => {
  const dialTex = useTex("compass-dial-v2", 256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#0F172A";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#FACC15";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 112, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "rgba(56, 189, 248, 0.65)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(w / 2, 20);
    ctx.lineTo(w / 2, h - 20);
    ctx.moveTo(20, h / 2);
    ctx.lineTo(w - 20, h / 2);
    ctx.stroke();
    ctx.fillStyle = "#EF4444";
    ctx.font = "bold 44px sans-serif";
    ctx.fillText("N", w / 2 - 15, 58);
    ctx.fillStyle = "#E2E8F0";
    ctx.font = "bold 30px sans-serif";
    ctx.fillText("S", w / 2 - 10, h - 30);
    ctx.fillText("E", w - 50, h / 2 + 10);
    ctx.fillText("O", 28, h / 2 + 10);
  });

  return (
    <group position={[0, 0.08, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[1.68, 28]} />
        <meshBasicMaterial map={dialTex ?? undefined} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
        <ringGeometry args={[1.64, 1.84, 28]} />
        <meshStandardMaterial color="#FACC15" metalness={0.82} roughness={0.22} side={THREE.DoubleSide} />
      </mesh>
      <group position={[0, 0.18, 0]} rotation={[0, Math.sin(t * 2.2) * 0.08, 0]}>
        <mesh position={[0, 0, -0.62]} rotation={[-Math.PI / 2, 0, 0]} castShadow>
          <coneGeometry args={[0.18, 1.24, 4]} />
          <meshStandardMaterial color="#EF4444" emissive="#DC2626" emissiveIntensity={0.35} />
        </mesh>
        <mesh position={[0, 0, 0.62]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <coneGeometry args={[0.18, 1.24, 4]} />
          <meshStandardMaterial color="#E2E8F0" />
        </mesh>
        <mesh>
          <cylinderGeometry args={[0.12, 0.12, 0.22, 12]} />
          <meshStandardMaterial color="#FACC15" metalness={0.85} roughness={0.2} />
        </mesh>
      </group>
      {/* Pirámide miniatura detrás del eje (fuera de línea de visión del dial) */}
      <mesh position={[0, 0.48, -2.35]} castShadow>
        <coneGeometry args={[0.72, 0.92, 4]} />
        <meshStandardMaterial color="#D4A359" roughness={0.88} />
      </mesh>
    </group>
  );
};

export const InteractiveProps3D: React.FC<{
  propsList?: InteractiveProp3DSpec[];
  t: number;
  progress: number;
}> = ({ propsList, t, progress }) => {
  if (!propsList || propsList.length === 0) return null;
  return (
    <group>
      {propsList.map((prop) => {
        const s = prop.scale ?? 1;
        const py = prop.y ?? 0;
        const slideX = prop.animate === "slide_x" ? (progress - 0.5) * 1.4 : 0;
        const slideZ = prop.animate === "slide_z" ? (progress - 0.5) * 1.4 : 0;
        const rotY = (prop.rotationY ?? 0) + (prop.animate === "spin" ? t * 1.15 : 0);
        const bobY = prop.animate === "bob" ? Math.sin(t * 3) * 0.12 : 0;
        const leverTilt = prop.animate === "lever_tilt" ? Math.sin(t * 2.1) * 0.28 : 0;

        if (prop.type === "compass_north") {
          return (
            <group key={prop.id} position={[prop.x + slideX, py, prop.z + slideZ]} scale={[s, s, s]}>
              <CompassNorth3D t={t} />
            </group>
          );
        }
        if (prop.type === "gear_cluster") {
          return (
            <group key={prop.id} position={[prop.x + slideX, py + 1.25 + bobY, prop.z + slideZ]} scale={[s, s, s]}>
              <mesh rotation={[0, rotY * 0.2, rotY]}>
                <torusGeometry args={[0.72, 0.16, 10, 18]} />
                <meshStandardMaterial color={prop.color ?? "#D97706"} metalness={0.78} roughness={0.28} />
              </mesh>
              <mesh rotation={[0, rotY * 0.2, rotY]}>
                <boxGeometry args={[1.65, 0.2, 0.16]} />
                <meshStandardMaterial color="#92400E" metalness={0.72} roughness={0.32} />
              </mesh>
              <mesh rotation={[0, rotY * 0.2, rotY + Math.PI / 2]}>
                <boxGeometry args={[1.65, 0.2, 0.16]} />
                <meshStandardMaterial color="#92400E" metalness={0.72} roughness={0.32} />
              </mesh>
            </group>
          );
        }
        if (prop.type === "lever_rig") {
          return (
            <group key={prop.id} position={[prop.x, py, prop.z]} scale={[s, s, s]}>
              <mesh position={[0, 0.42, 0]} castShadow>
                <coneGeometry args={[0.45, 0.84, 3]} />
                <meshStandardMaterial color="#F59E0B" roughness={0.35} />
              </mesh>
              <group position={[0, 0.86, 0]} rotation={[0, 0, leverTilt]}>
                <mesh castShadow>
                  <boxGeometry args={[3.4, 0.16, 0.42]} />
                  <meshStandardMaterial color="#38BDF8" emissive="#0284C7" emissiveIntensity={0.25} />
                </mesh>
                <mesh position={[-1.35, 0.42, 0]} castShadow>
                  <boxGeometry args={[0.68, 0.68, 0.68]} />
                  <meshStandardMaterial color="#F97316" roughness={0.45} />
                </mesh>
              </group>
            </group>
          );
        }
        if (prop.type === "pyramid_model") {
          return (
            <group key={prop.id} position={[prop.x, py + 0.55 + bobY, prop.z]} rotation={[0, rotY, 0]} scale={[s, s, s]}>
              <mesh castShadow>
                <coneGeometry args={[0.88, 1.1, 4]} />
                <meshStandardMaterial color="#D4A359" roughness={0.86} />
              </mesh>
            </group>
          );
        }
        return (
          <group key={prop.id} position={[prop.x + slideX, py + 0.45 + bobY, prop.z + slideZ]} rotation={[0, rotY, 0]} scale={[s, s, s]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[0.8, 0.8, 0.8]} />
              <meshStandardMaterial color={prop.color ?? "#B45309"} roughness={0.82} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};
