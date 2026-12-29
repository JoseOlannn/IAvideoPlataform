import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import type { InteractiveProp3DSpec, SceneCharacter } from "../../types/video";
import { ModularActor3D } from "./ModularActor3D";

export const NARRATIVE_STAGE3D_BACKGROUNDS = new Set<string>([
  "stage3d_egypt_pyramid_site",
  "stage3d_egypt_quarry_workshop",
  "stage3d_egypt_palace_hall",
  "stage3d_noir_rainy_alley",
  "stage3d_noir_archive_room",
  "stage3d_noir_corridor",
  "stage3d_edu_physics_lab",
  "stage3d_edu_hologram_stage",
  "stage3d_edu_workshop_studio",
]);

function makeTex(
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

function useTex(
  key: string,
  w: number,
  h: number,
  paint: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
): THREE.CanvasTexture | null {
  const tex = useMemo(() => makeTex(w, h, paint), [key, w, h]);
  useEffect(() => () => tex?.dispose(), [tex]);
  return tex;
}

/** Sky Dome 3D con gradiente vertical + nubes/estrellas según género */
const SkyDome3D: React.FC<{
  top: string;
  mid: string;
  horizon: string;
  stars?: boolean;
  clouds?: boolean;
}> = ({ top, mid, horizon, stars = false, clouds = false }) => {
  const key = `sky-v2-${top}-${mid}-${horizon}-${stars}-${clouds}`;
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
      // Estrellas de mayor contraste y bandas de nubes lunares en la franja visible (y=60..138)
      for (let i = 0; i < 140; i += 1) {
        const sx = (i * 97 + 13) % w;
        const sy = 16 + ((i * 53) % Math.floor(h * 0.56));
        const r = (i % 5) === 0 ? 2.6 : (i % 2) === 0 ? 1.8 : 1.1;
        ctx.fillStyle = (i % 7) === 0
          ? `rgba(186,230,253,${0.65 + (i % 3) * 0.14})`
          : `rgba(255,255,255,${0.55 + (i % 4) * 0.12})`;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      // Halo lunar suave y jirones de nubes nocturnas con contraste real
      const moonGrad = ctx.createRadialGradient(w * 0.68, h * 0.36, 6, w * 0.68, h * 0.36, 64);
      moonGrad.addColorStop(0, "rgba(226,232,240,0.45)");
      moonGrad.addColorStop(0.4, "rgba(148,163,184,0.18)");
      moonGrad.addColorStop(1, "rgba(15,23,42,0)");
      ctx.fillStyle = moonGrad;
      ctx.fillRect(0, 20, w, 140);
      for (let i = 0; i < 12; i += 1) {
        const cx = ((i * 57) + 18) % w;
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
      // Detalle a escala angular real de 9:16 (FOV horizontal ~28° ≈ 80 px en 1024 px)
      // 1) Cirros y bandas finas horizontales por toda la franja del cielo (y=120..300)
      for (let y = 110; y < 310; y += 11) {
        ctx.fillStyle = ((y / 11) % 2 === 0)
          ? "rgba(255, 255, 255, 0.14)"
          : "rgba(29, 78, 216, 0.12)";
        ctx.fillRect(0, y, w, 5);
      }
      // 2) Estratos altos y cúmulos esculpidos con borde nítido (36 nubes alrededor de la esfera)
      for (let i = 0; i < 42; i += 1) {
        const cx = ((i * 25) + 11) % w;
        const cy = 128 + ((i * 37) % 142);
        const rx = 11 + (i % 4) * 4;
        const ry = 4.5 + (i % 3) * 2.2;
        // Sombra azul-gris inferior bien definida
        ctx.fillStyle = "rgba(51, 65, 85, 0.36)";
        ctx.beginPath();
        ctx.ellipse(cx, cy + 4, rx, ry * 0.9, 0, 0, Math.PI * 2);
        ctx.fill();
        // Cuerpo principal blanco/marfil
        ctx.fillStyle = i % 3 === 0 ? "rgba(255, 251, 235, 0.92)" : "rgba(241, 245, 249, 0.85)";
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx * 0.9, ry * 0.85, 0, 0, Math.PI * 2);
        ctx.ellipse(cx - rx * 0.48, cy + 2, rx * 0.56, ry * 0.65, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + rx * 0.44, cy + 1, rx * 0.58, ry * 0.72, 0, 0, Math.PI * 2);
        ctx.fill();
        // Filo superior dorado del sol del desierto
        ctx.fillStyle = "rgba(254, 240, 138, 0.62)";
        ctx.beginPath();
        ctx.ellipse(cx - 2, cy - ry * 0.55, rx * 0.62, ry * 0.28, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // 3) Bandas de polvo/neblina cálida en el horizonte y siluetas de aves a escala 9:16
      ctx.strokeStyle = "rgba(15, 23, 42, 0.55)";
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 24; i += 1) {
        const bx = (i * 43 + 12) % w;
        const by = 152 + ((i * 29) % 86);
        ctx.beginPath();
        ctx.moveTo(bx - 5, by);
        ctx.quadraticCurveTo(bx - 2.5, by - 3.5, bx, by);
        ctx.quadraticCurveTo(bx + 2.5, by - 3.5, bx + 5, by);
        ctx.stroke();
      }
    }
  });

  return (
    <mesh scale={[-1, 1, 1]}>
      <sphereGeometry args={[36, 20, 14]} />
      <meshBasicMaterial map={tex ?? undefined} side={THREE.BackSide} depthWrite={false} fog={false} />
    </mesh>
  );
};

/** Palmera 3D realista con tronco segmentado curvo y frondas arqueadas */
const PalmTree3D: React.FC<{
  position: [number, number, number];
  scale?: number;
  t: number;
}> = ({ position, scale = 1, t }) => {
  const sway = Math.sin(t * 1.6 + position[0]) * 0.04;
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

/** Brasero 3D con llama volumétrica y brasas ascendentes (cero óvalos planos) */
const Brazier3D: React.FC<{
  position: [number, number, number];
  t: number;
}> = ({ position, t }) => {
  const f = 1 + Math.sin(t * 13 + position[0]) * 0.16;
  return (
    <group position={position}>
      <mesh position={[0, 0.48, 0]} castShadow>
        <cylinderGeometry args={[0.3, 0.18, 0.96, 10]} />
        <meshStandardMaterial color="#451A03" metalness={0.62} roughness={0.42} />
      </mesh>
      <mesh position={[0, 0.96, 0]}>
        <torusGeometry args={[0.28, 0.045, 8, 14]} />
        <meshStandardMaterial color="#B45309" metalness={0.7} roughness={0.32} />
      </mesh>
      <mesh position={[0, 1.24, 0]} scale={[f, f * 1.15, f]}>
        <coneGeometry args={[0.2, 0.5, 8]} />
        <meshBasicMaterial color="#F97316" />
      </mesh>
      <mesh position={[0, 1.18, 0]} scale={[0.62 * f, 0.72 * f, 0.62 * f]}>
        <coneGeometry args={[0.14, 0.34, 8]} />
        <meshBasicMaterial color="#FEF08A" />
      </mesh>
      <mesh position={[0, 1.28, 0]}>
        <sphereGeometry args={[0.42, 10, 10]} />
        <meshBasicMaterial
          color="#FB923C"
          transparent
          opacity={0.2}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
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

/** Obrero egipcio secundario 3D (multitud animada en rampa) */
const BackgroundWorker3D: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  t: number;
  phase: number;
  skin?: string;
}> = ({ position, rotationY = 0, t, phase, skin = "#B87A3D" }) => {
  const tug = Math.sin(t * 4.6 + phase);
  const lean = -0.22 - Math.max(0, tug) * 0.18;
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={[0.56, 0.56, 0.56]}>
      <mesh position={[-0.14, 0.36, 0]} rotation={[-0.25, 0, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.06, 0.72, 6]} />
        <meshStandardMaterial color={skin} />
      </mesh>
      <mesh position={[0.14, 0.36, 0]} rotation={[0.25, 0, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.06, 0.72, 6]} />
        <meshStandardMaterial color={skin} />
      </mesh>
      <mesh position={[0, 0.72, 0]} castShadow>
        <cylinderGeometry args={[0.26, 0.32, 0.36, 8]} />
        <meshStandardMaterial color="#F8FAFC" />
      </mesh>
      <group position={[0, 1.05, 0]} rotation={[lean, 0, 0]}>
        <mesh castShadow>
          <capsuleGeometry args={[0.24, 0.44, 6, 8]} />
          <meshStandardMaterial color={skin} />
        </mesh>
        <mesh position={[0, 0.52, 0]} castShadow>
          <sphereGeometry args={[0.24, 8, 8]} />
          <meshStandardMaterial color={skin} />
        </mesh>
        <mesh position={[0, 0.6, -0.04]}>
          <sphereGeometry args={[0.23, 8, 8, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
          <meshStandardMaterial color="#1F1612" />
        </mesh>
        <mesh position={[-0.24, 0.2, 0.28]} rotation={[1.2, 0, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 0.5, 6]} />
          <meshStandardMaterial color={skin} />
        </mesh>
        <mesh position={[0.24, 0.2, 0.28]} rotation={[1.2, 0, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 0.5, 6]} />
          <meshStandardMaterial color={skin} />
        </mesh>
      </group>
    </group>
  );
};

/** Brújula cardinal 3D (para escenas "alineada al norte verdadero") */
const CompassNorth3D: React.FC<{ t: number }> = ({ t }) => {
  const dialTex = useTex("compass-dial", 256, 256, (ctx, w, h) => {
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
    <group position={[0, 0.06, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[1.65, 28]} />
        <meshBasicMaterial map={dialTex ?? undefined} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
        <ringGeometry args={[1.62, 1.82, 28]} />
        <meshStandardMaterial color="#FACC15" metalness={0.78} roughness={0.25} side={THREE.DoubleSide} />
      </mesh>
      {/* Aguja 3D apuntando al norte verdadero */}
      <group position={[0, 0.16, 0]} rotation={[0, Math.sin(t * 2.2) * 0.08, 0]}>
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
      {/* Pirámide en miniatura alineada en el centro/eje */}
      <mesh position={[0, 0.48, -2.1]} rotation={[0, 0, 0]} castShadow>
        <coneGeometry args={[0.78, 0.96, 4]} />
        <meshStandardMaterial color="#D4A359" roughness={0.88} />
      </mesh>
    </group>
  );
};

/** Renderizador genérico de props 3D interactivos garantizando contacto con el suelo (y=0 si no es flying) */
export const InteractiveProps3D: React.FC<{
  propsList?: InteractiveProp3DSpec[];
  t: number;
  progress: number;
}> = ({ propsList = [], t, progress }) => {
  if (!propsList || propsList.length === 0) return null;
  return (
    <>
      {propsList.map((p) => {
        const s = p.scale ?? 1;
        const baseY = p.flying ? (p.y ?? 1.5) : 0;
        let ax = p.x;
        let ay = baseY;
        let az = p.z;
        let ry = p.rotationY ?? 0;
        let rz = 0;
        if (p.animate === "spin") ry += t * 1.1;
        if (p.animate === "bob" && p.flying) ay += Math.sin(t * 2.4) * 0.16;
        if (p.animate === "slide_x") ax += Math.sin(progress * Math.PI) * 1.1;
        if (p.animate === "slide_z") az -= progress * 1.4;
        if (p.animate === "swing") rz = Math.sin(t * 2.2) * 0.22;
        if (p.animate === "lever_tilt") rz = Math.sin(t * 2.1) * 0.28;
        const col = p.color || "#D6B174";

        return (
          <group key={p.id} position={[ax, ay, az]} rotation={[0, ry, rz]} scale={[s, s, s]}>
            {p.type === "compass_north" ? (
              <CompassNorth3D t={t} />
            ) : p.type === "stone_block" ? (
              <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
                <boxGeometry args={[1.15, 0.9, 0.9]} />
                <meshStandardMaterial color={col} roughness={0.92} />
              </mesh>
            ) : p.type === "crate" ? (
              <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
                <boxGeometry args={[0.84, 0.84, 0.84]} />
                <meshStandardMaterial color="#A16207" roughness={0.85} />
              </mesh>
            ) : p.type === "pyramid_model" ? (
              <group>
                <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
                  <boxGeometry args={[0.8, 0.9, 0.8]} />
                  <meshStandardMaterial color="#78350F" roughness={0.75} />
                </mesh>
                <mesh position={[0, 1.32, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
                  <coneGeometry args={[0.62, 0.85, 4]} />
                  <meshStandardMaterial color="#F59E0B" metalness={0.45} roughness={0.4} />
                </mesh>
              </group>
            ) : p.type === "gear_cluster" ? (
              <group position={[0, 1.15, 0]} rotation={[0, 0, t * 1.3]}>
                <mesh castShadow>
                  <torusGeometry args={[0.65, 0.14, 8, 12]} />
                  <meshStandardMaterial color="#D97706" metalness={0.72} roughness={0.32} />
                </mesh>
                <mesh rotation={[0, 0, Math.PI / 3]}>
                  <boxGeometry args={[1.55, 0.16, 0.12]} />
                  <meshStandardMaterial color="#B45309" metalness={0.65} roughness={0.35} />
                </mesh>
                <mesh rotation={[0, 0, -Math.PI / 3]}>
                  <boxGeometry args={[1.55, 0.16, 0.12]} />
                  <meshStandardMaterial color="#B45309" metalness={0.65} roughness={0.35} />
                </mesh>
              </group>
            ) : p.type === "lever_rig" ? (
              <group>
                <mesh position={[0, 0.36, 0]} castShadow>
                  <coneGeometry args={[0.42, 0.72, 3]} />
                  <meshStandardMaterial color="#FACC15" roughness={0.4} />
                </mesh>
                <group position={[0, 0.74, 0]} rotation={[0, 0, Math.sin(t * 2.0) * 0.22]}>
                  <mesh castShadow>
                    <boxGeometry args={[3.4, 0.14, 0.36]} />
                    <meshStandardMaterial color="#92400E" roughness={0.68} />
                  </mesh>
                  <mesh position={[-1.4, 0.42, 0]} castShadow>
                    <boxGeometry args={[0.68, 0.68, 0.68]} />
                    <meshStandardMaterial color="#64748B" roughness={0.8} />
                  </mesh>
                  <mesh position={[1.4, 0.28, 0]} castShadow>
                    <sphereGeometry args={[0.24, 12, 12]} />
                    <meshStandardMaterial color="#38BDF8" emissive="#0284C7" emissiveIntensity={0.45} />
                  </mesh>
                </group>
              </group>
            ) : p.type === "brazier" ? (
              <Brazier3D position={[0, 0, 0]} t={t} />
            ) : p.type === "energy_core" ? (
              <mesh position={[0, 1.15, 0]} castShadow>
                <octahedronGeometry args={[0.52, 0]} />
                <meshStandardMaterial color="#38BDF8" emissive="#0EA5E9" emissiveIntensity={0.85} />
              </mesh>
            ) : null}
          </group>
        );
      })}
    </>
  );
};

/** 1. Gran obra de la pirámide de Guiza (SkyDome, pirámide monumental 7 niveles, rampa + trineo + 12 obreros) */
const EgyptPyramidSite3D: React.FC<{ t: number; progress: number; children?: React.ReactNode }> = ({
  t,
  progress,
  children,
}) => {
  const stoneTex = useTex("egypt-site-stone-v2", 256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#D4A359";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(110, 68, 22, 0.48)";
    for (let y = 0; y < h; y += 20) {
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
      const off = (y / 20) % 2 === 0 ? 0 : 18;
      for (let x = off; x < w; x += 36) {
        ctx.fillStyle = ((x + y) % 40 === 0) ? "rgba(255,243,199,0.12)" : "rgba(120,72,22,0.08)";
        ctx.fillRect(x, y, 36, 20);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 20);
        ctx.stroke();
      }
    }
  });

  const blockSlide = (progress * 1.9 + ((t * 0.18) % 0.6)) % 2.4;
  const dust = Array.from({ length: 18 }, (_, i) => [
    ((i * 1.7) % 8) - 4,
    0.45 + ((t * 0.8 + i * 0.4) % 3.4),
    -1.2 - (i % 4) * 0.85,
  ] as [number, number, number]);

  return (
    <>
      <SkyDome3D top="#1D4ED8" mid="#60A5FA" horizon="#FDE68A" clouds />
      <fog attach="fog" args={["#FDE68A", 14, 34]} />
      <hemisphereLight args={["#DBEAFE", "#B45309", 0.72]} />
      <directionalLight position={[7, 11, 6]} intensity={2.0} color="#FFFBEB" castShadow shadow-mapSize={[512, 512]} />
      {/* Sol atmosférico */}
      <mesh position={[-3.6, 6.8, -14]}>
        <sphereGeometry args={[1.15, 16, 16]} />
        <meshBasicMaterial color="#FEF08A" />
      </mesh>
      <mesh position={[-3.6, 6.8, -14]}>
        <sphereGeometry args={[2.1, 14, 14]} />
        <meshBasicMaterial color="#FDE047" transparent opacity={0.22} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      {/* Suelo desértico */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[48, 48]} />
        <meshStandardMaterial color="#DFB362" roughness={0.96} />
      </mesh>
      {/* Dunas de fondo */}
      <mesh position={[5.5, 0.4, -10.5]} scale={[3.8, 0.9, 1.4]}>
        <sphereGeometry args={[2.2, 16, 12]} />
        <meshStandardMaterial color="#C89B54" roughness={0.96} />
      </mesh>
      {/* Gran Pirámide monumental (7 niveles con sillares) */}
      {[0, 1, 2, 3, 4, 5, 6].map((tier) => (
        <mesh
          key={tier}
          position={[-0.25, 0.48 + tier * 0.92, -5.2]}
          rotation={[0, Math.PI / 4, 0]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[8.4 - tier * 1.1, 0.94, 8.4 - tier * 1.1]} />
          <meshStandardMaterial color="#FFFFFF" map={stoneTex ?? undefined} roughness={0.88} />
        </mesh>
      ))}
      {/* Vértice dorado */}
      <mesh position={[-0.25, 6.8, -5.2]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[0.72, 0.95, 4]} />
        <meshStandardMaterial color="#F59E0B" metalness={0.55} roughness={0.32} />
      </mesh>
      {/* Rampa de construcción prominente con rodillos */}
      <mesh position={[1.5, 1.0, -2.6]} rotation={[0.42, -0.35, 0]} receiveShadow castShadow>
        <boxGeometry args={[2.25, 0.45, 5.8]} />
        <meshStandardMaterial color="#C89B54" roughness={0.95} />
      </mesh>
      {/* Bloque monumental de 2 toneladas sobre trineo */}
      <group
        position={[1.95 - blockSlide * 0.35, 0.7 + blockSlide * 0.68, -0.8 - blockSlide * 1.15]}
        rotation={[0.42, -0.35, 0]}
      >
        <mesh position={[0, -0.34, 0]} castShadow>
          <boxGeometry args={[1.38, 0.14, 1.1]} />
          <meshStandardMaterial color="#78350F" roughness={0.86} />
        </mesh>
        <mesh castShadow>
          <boxGeometry args={[1.18, 0.72, 0.88]} />
          <meshStandardMaterial color="#B58947" roughness={0.9} />
        </mesh>
      </group>
      {/* Multitud de 12 obreros 3D animados en 2 filas jalando cuerdas */}
      {Array.from({ length: 12 }, (_, i) => {
        const row = i < 6 ? 0 : 1;
        const col = i % 6;
        return (
          <BackgroundWorker3D
            key={i}
            position={[-2.1 + col * 0.68, 0, -1.65 - row * 0.92]}
            rotationY={Math.PI * 0.25}
            t={t}
            phase={i * 0.55}
            skin={i % 3 === 0 ? "#9A6230" : i % 3 === 1 ? "#C68642" : "#8D5524"}
          />
        );
      })}
      {/* Dos cuerdas paralelas tensadas hacia el bloque */}
      {[-0.25, 0.25].map((off, i) => (
        <mesh key={i} position={[0.1, 0.92 + off * 0.2, -1.65 + off]} rotation={[0, -0.25, Math.PI / 2 - 0.12]}>
          <cylinderGeometry args={[0.036, 0.036, 4.1, 6]} />
          <meshStandardMaterial color="#92400E" />
        </mesh>
      ))}
      <PalmTree3D position={[-3.35, 0, -2.5]} scale={0.95} t={t} />
      <PalmTree3D position={[3.55, 0, -3.9]} scale={0.82} t={t} />
      {dust.map(([dx, dy, dz], i) => (
        <mesh key={i} position={[dx, dy, dz]}>
          <sphereGeometry args={[0.055, 6, 6]} />
          <meshBasicMaterial color="#FEF3C7" transparent opacity={0.42} />
        </mesh>
      ))}
      <group position={[0, 0, 0.35]}>{children}</group>
    </>
  );
};

/** 2. Cantera egipcia en 3 planos (primer plano, plano medio y fondo) con trabajadores glTF animados */
const EgyptQuarryWorkshop3D: React.FC<{ t: number; children?: React.ReactNode }> = ({ t, children }) => {
  const sandTex = useTex("quarry-sand-v3", 512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#D4AE6A";
    ctx.fillRect(0, 0, w, h);
    // Ondas de arena, guijarros y surcos del arrastre
    for (let y = 0; y < h; y += 16) {
      ctx.fillStyle = y % 32 === 0 ? "rgba(120,72,22,0.14)" : "rgba(255,243,199,0.10)";
      ctx.fillRect(0, y, w, 6);
    }
    for (let i = 0; i < 240; i += 1) {
      const px = (i * 73) % w;
      const py = (i * 139) % h;
      const r = 2 + (i % 4);
      ctx.fillStyle = i % 3 === 0 ? "rgba(101,67,33,0.34)" : "rgba(254,243,199,0.3)";
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  const rockTex = useTex("quarry-rock-v3", 256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#C69C53";
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 22) {
      ctx.fillStyle = y % 44 === 0 ? "rgba(110,64,18,0.28)" : "rgba(255,243,199,0.14)";
      ctx.fillRect(0, y, w, 12);
      ctx.strokeStyle = "rgba(82,44,12,0.48)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
      const off = ((y / 22) % 2) * 20;
      for (let x = off; x < w; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 22);
        ctx.stroke();
      }
    }
  });
  const papyrusTex = useTex("papyrus-plan-v3", 256, 128, (ctx, w, h) => {
    ctx.fillStyle = "#FEF3C7";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#78350F";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(w * 0.2, h * 0.82);
    ctx.lineTo(w * 0.5, h * 0.18);
    ctx.lineTo(w * 0.8, h * 0.82);
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = "#92400E";
    ctx.font = "bold 20px sans-serif";
    ctx.fillText("146m · 2.3M", 68, 114);
  });

  const bgWorkers = useMemo<Array<{ char: SceneCharacter; pos: [number, number, number]; rot: number }>>(
    () => [
      {
        char: {
          id: "bg_w1", x: 50, y: 0, scale: 0.72, pose: "walking", expression: "neutral",
          outfit: "egyptian_worker", outfit_color: "#E8D7B0", skin_tone: "#A66A38", hair_color: "#1F1612",
          accessory: "none", body_type: "muscular", action_name: "walk", action_phase: 0.2, facing_deg: 90,
        },
        pos: [-2.4, 0, -2.95], rot: Math.PI * 0.5,
      },
      {
        char: {
          id: "bg_w2", x: 50, y: 0, scale: 0.7, pose: "walking", expression: "neutral",
          outfit: "egyptian_worker", outfit_color: "#D9B98B", skin_tone: "#8D5524", hair_color: "#1F1612",
          accessory: "none", body_type: "slim", gender: "female", action_name: "walk", action_phase: 0.75, facing_deg: -90,
        },
        pos: [2.25, 0, -3.15], rot: -Math.PI * 0.5,
      },
      {
        char: {
          id: "bg_w3", x: 50, y: 0, scale: 0.56, pose: "walking", expression: "neutral",
          outfit: "egyptian_worker", outfit_color: "#F3E8C8", skin_tone: "#B87A3D", hair_color: "#1F1612",
          accessory: "none", body_type: "stocky", action_name: "walk", action_phase: 0.4, facing_deg: 35,
        },
        pos: [-0.95, 2.08, -3.95], rot: 0.6,
      },
      {
        char: {
          id: "bg_w4", x: 50, y: 0, scale: 0.66, pose: "walking", expression: "neutral",
          outfit: "egyptian_worker", outfit_color: "#DFC393", skin_tone: "#9A6230", hair_color: "#1F1612",
          accessory: "none", body_type: "average", action_name: "walk", action_phase: 0.55, facing_deg: -35,
        },
        pos: [1.55, 0, -2.5], rot: -0.6,
      },
      {
        char: {
          id: "bg_w5", x: 50, y: 0, scale: 0.62, pose: "building", expression: "neutral",
          outfit: "egyptian_worker", outfit_color: "#E8D7B0", skin_tone: "#C68642", hair_color: "#1F1612",
          accessory: "none", body_type: "muscular", action_name: "walk", action_phase: 0.9, facing_deg: 72,
        },
        pos: [-0.25, 0, -3.45], rot: 1.25,
      },
    ],
    []
  );

  const bgFrame = Math.floor(t * 30);
  const dust = Array.from({ length: 20 }, (_, i) => [
    ((i * 1.37) % 6.2) - 3.1,
    0.35 + ((t * 0.72 + i * 0.37) % 2.9),
    -0.4 - (i % 4) * 0.85,
  ] as [number, number, number]);

  return (
    <>
      <SkyDome3D top="#1D4ED8" mid="#60A5FA" horizon="#FCD34D" clouds />
      <fog attach="fog" args={["#FDE68A", 14, 34]} />
      <hemisphereLight args={["#E0F2FE", "#92400E", 0.78]} />
      <directionalLight
        position={[6, 10, 6]}
        intensity={2.05}
        color="#FFFBEB"
        castShadow
        shadow-mapSize={[512, 512]}
        shadow-bias={-0.0006}
        shadow-normalBias={0.045}
      />

      {/* PLANO MEDIO: Suelo desértico con textura de arena, guijarros y pista húmeda */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[44, 44]} />
        <meshStandardMaterial color="#FFFFFF" map={sandTex ?? undefined} roughness={0.95} />
      </mesh>
      {/* Pista de arena húmeda más oscura bajo el trineo */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0.2]} receiveShadow>
        <planeGeometry args={[8.5, 2.25]} />
        <meshStandardMaterial color="#A87E43" roughness={0.72} />
      </mesh>

      {/* FONDO: Gran Pirámide monumental escalonada (7 niveles con sillares reales) */}
      {[0, 1, 2, 3, 4, 5, 6].map((tier) => (
        <mesh
          key={`qp-${tier}`}
          position={[0.85, 0.55 + tier * 0.96, -8.8]}
          rotation={[0, Math.PI / 4, 0]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[8.8 - tier * 1.15, 0.98, 8.8 - tier * 1.15]} />
          <meshStandardMaterial color="#FFFFFF" map={rockTex ?? undefined} roughness={0.88} />
        </mesh>
      ))}
      <mesh position={[0.85, 7.25, -8.8]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[0.75, 0.95, 4]} />
        <meshStandardMaterial color="#F59E0B" metalness={0.55} roughness={0.32} />
      </mesh>

      {/* Gradas rocosas estratificadas de la cantera */}
      <mesh position={[0, 1.04, -4.45]} receiveShadow castShadow>
        <boxGeometry args={[12.5, 2.08, 1.75]} />
        <meshStandardMaterial color="#FFFFFF" map={rockTex ?? undefined} roughness={0.92} />
      </mesh>
      <mesh position={[-3.1, 2.45, -4.9]} receiveShadow castShadow>
        <boxGeometry args={[4.6, 1.65, 1.5]} />
        <meshStandardMaterial color="#FFFFFF" map={rockTex ?? undefined} roughness={0.92} />
      </mesh>
      <mesh position={[3.4, 2.15, -5.1]} receiveShadow castShadow>
        <boxGeometry args={[3.9, 1.25, 1.4]} />
        <meshStandardMaterial color="#FFFFFF" map={rockTex ?? undefined} roughness={0.92} />
      </mesh>

      {/* Andamio de madera con polea y cuerda */}
      <group position={[-2.1, 0, -2.55]}>
        <mesh position={[-0.7, 1.65, 0]} castShadow>
          <cylinderGeometry args={[0.085, 0.095, 3.3, 8]} />
          <meshStandardMaterial color="#78350F" />
        </mesh>
        <mesh position={[0.7, 1.65, 0]} castShadow>
          <cylinderGeometry args={[0.085, 0.095, 3.3, 8]} />
          <meshStandardMaterial color="#78350F" />
        </mesh>
        <mesh position={[0, 2.85, 0]} castShadow>
          <boxGeometry args={[2.1, 0.16, 0.4]} />
          <meshStandardMaterial color="#92400E" />
        </mesh>
        <mesh position={[0, 2.55, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.2, 0.2, 0.12, 12]} />
          <meshStandardMaterial color="#475569" metalness={0.6} roughness={0.4} />
        </mesh>
        <mesh position={[0, 1.55, 0]}>
          <cylinderGeometry args={[0.025, 0.025, 2.0, 6]} />
          <meshStandardMaterial color="#8B5A2B" />
        </mesh>
      </group>

      {/* Mesa de planos de papiro a la derecha */}
      <group position={[2.25, 0, -1.65]}>
        <mesh position={[0, 0.65, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.25, 0.12, 0.8]} />
          <meshStandardMaterial color="#92400E" />
        </mesh>
        <mesh position={[-0.5, 0.32, -0.3]} castShadow>
          <cylinderGeometry args={[0.055, 0.055, 0.64, 6]} />
          <meshStandardMaterial color="#78350F" />
        </mesh>
        <mesh position={[0.5, 0.32, 0.3]} castShadow>
          <cylinderGeometry args={[0.055, 0.055, 0.64, 6]} />
          <meshStandardMaterial color="#78350F" />
        </mesh>
        <mesh position={[0, 0.72, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.05, 0.6]} />
          <meshBasicMaterial map={papyrusTex ?? undefined} />
        </mesh>
      </group>

      {/* Trabajadores egipcios modulares (AI Character Forge) animados al fondo */}
      {bgWorkers.map((bw, idx) => (
        <ModularActor3D
          key={`bw-${idx}`}
          character={{ ...bw.char, rig_type: "modular_forge_3d", era: "historical_egypt" }}
          sceneFrame={bgFrame}
          sceneDurationFrames={90}
          isSpeaking={false}
          position={bw.pos}
          isBackgroundWorker
          suppressActionProps
          genre="historia"
        />
      ))}

      {/* Palmeras 3D en bordes del fondo */}
      <PalmTree3D position={[-3.45, 0, -3.55]} scale={0.95} t={t} />
      <PalmTree3D position={[3.35, 0, -3.6]} scale={0.86} t={t} />

      {/* PRIMER PLANO: escombros de caliza, rodillos extra y vasija de agua para humedecer arena */}
      <group position={[-1.95, 0, 1.85]}>
        <mesh position={[0, 0.22, 0]} rotation={[0.1, 0.4, 0.05]} castShadow receiveShadow>
          <boxGeometry args={[0.68, 0.44, 0.52]} />
          <meshStandardMaterial color="#DFBF82" roughness={0.92} />
        </mesh>
        <mesh position={[0.52, 0.14, 0.25]} rotation={[0.2, -0.5, 0.15]} castShadow>
          <dodecahedronGeometry args={[0.2, 0]} />
          <meshStandardMaterial color="#C69C53" roughness={0.92} />
        </mesh>
      </group>
      <group position={[1.85, 0, 1.75]}>
        <mesh position={[0, 0.28, 0]} castShadow>
          <cylinderGeometry args={[0.18, 0.14, 0.56, 12]} />
          <meshStandardMaterial color="#B45309" roughness={0.78} />
        </mesh>
        <mesh position={[0, 0.58, 0]}>
          <torusGeometry args={[0.11, 0.025, 6, 12]} />
          <meshStandardMaterial color="#92400E" />
        </mesh>
        <mesh position={[-0.45, 0.08, 0.28]} rotation={[0, 0.25, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.08, 0.08, 1.25, 10]} />
          <meshStandardMaterial color="#6B3E17" roughness={0.88} />
        </mesh>
      </group>

      {/* Polvo flotando iluminado por el sol */}
      {dust.map(([dx, dy, dz], i) => (
        <mesh key={`qd-${i}`} position={[dx, dy, dz]}>
          <sphereGeometry args={[0.048, 6, 6]} />
          <meshBasicMaterial color="#FEF3C7" transparent opacity={0.44} />
        </mesh>
      ))}

      <group position={[0, 0, 0.1]}>{children}</group>
    </>
  );
};

/** 3. Sala hipóstila del palacio egipcio (friso superior, columnas, braseros 3D reales y maqueta piramidal) */
const EgyptPalaceHall3D: React.FC<{ t: number; children?: React.ReactNode }> = ({ t, children }) => {
  const glyphTex = useTex("egypt-glyphs-v3", 512, 256, (ctx, w, h) => {
    ctx.fillStyle = "#78350F";
    ctx.fillRect(0, 0, w, h);
    // Franjas arquitectónicas verticales y bandas doradas (cero óvalos estirados)
    for (let x = 0; x < w; x += 64) {
      ctx.fillStyle = (x / 64) % 2 === 0 ? "#92400E" : "#6D2E0A";
      ctx.fillRect(x, 0, 62, h);
      ctx.strokeStyle = "rgba(245,158,11,0.55)";
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 8, 28, 46, h - 56);
    }
    ctx.fillStyle = "#F59E0B";
    ctx.fillRect(0, 0, w, 18);
    ctx.fillRect(0, h - 18, w, 18);
    ctx.fillStyle = "#1D4ED8";
    ctx.fillRect(0, 22, w, 10);
    ctx.fillStyle = "#FEF3C7";
    for (let x = 22; x < w; x += 64) {
      ctx.fillRect(x, 54, 18, 12);
      ctx.fillRect(x + 4, 78, 10, 44);
      ctx.beginPath();
      ctx.moveTo(x + 9, 138);
      ctx.lineTo(x + 20, 152);
      ctx.lineTo(x + 9, 166);
      ctx.lineTo(x - 2, 152);
      ctx.closePath();
      ctx.fill();
    }
  });

  return (
    <>
      <SkyDome3D top="#1C1917" mid="#451A03" horizon="#78350F" />
      <fog attach="fog" args={["#291509", 9, 24]} />
      <hemisphereLight args={["#FDE68A", "#451A03", 0.6]} />
      <directionalLight position={[0, 8, 6]} intensity={1.45} color="#FEF3C7" castShadow shadow-mapSize={[512, 512]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[28, 28]} />
        <meshStandardMaterial color="#5C2D0C" roughness={0.62} />
      </mesh>
      <mesh position={[0, 3.6, -4.0]} receiveShadow>
        <boxGeometry args={[14, 7.6, 0.3]} />
        <meshStandardMaterial color="#FFFFFF" map={glyphTex ?? undefined} roughness={0.85} />
      </mesh>
      {/* Vigas y friso monumental superior */}
      <mesh position={[0, 4.95, -2.5]} castShadow>
        <boxGeometry args={[12, 0.65, 1.2]} />
        <meshStandardMaterial color="#B45309" roughness={0.75} />
      </mesh>
      <mesh position={[0, 4.55, -2.45]}>
        <boxGeometry args={[12, 0.14, 1.3]} />
        <meshStandardMaterial color="#FACC15" metalness={0.72} roughness={0.3} />
      </mesh>
      {[-2.8, 2.8].map((cx, i) => (
        <group key={i} position={[cx, 0, -2.3]}>
          <mesh position={[0, 2.4, 0]} castShadow>
            <cylinderGeometry args={[0.42, 0.5, 4.8, 14]} />
            <meshStandardMaterial color="#D97706" roughness={0.78} />
          </mesh>
          <mesh position={[0, 4.6, 0]}>
            <cylinderGeometry args={[0.72, 0.42, 0.55, 12]} />
            <meshStandardMaterial color="#1D4ED8" roughness={0.55} />
          </mesh>
        </group>
      ))}
      <Brazier3D position={[-1.95, 0, -1.6]} t={t} />
      <Brazier3D position={[1.95, 0, -1.6]} t={t} />
      {/* Mesa de planos de piedra arenisca (elimina la caja negra de relleno) */}
      <group position={[0, 0, -1.7]}>
        <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.55, 0.9, 1.0]} />
          <meshStandardMaterial color="#B58947" roughness={0.88} />
        </mesh>
        <mesh position={[0, 0.92, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.35, 0.8]} />
          <meshStandardMaterial color="#FEF3C7" roughness={0.9} />
        </mesh>
      </group>
      <group position={[0, 0, 0.45]}>{children}</group>
    </>
  );
};

/** 4. Callejón noir lluvioso con SkyDome estrellado, ladrillo texturizado, farola y puerta metálica */
const NoirRainyAlley3D: React.FC<{ t: number; progress: number; children?: React.ReactNode }> = ({
  t,
  progress,
  children,
}) => {
  const brickTex = useTex("noir-brick-v3", 256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#1E293B";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#0B1120";
    ctx.lineWidth = 3;
    for (let y = 0; y < h; y += 22) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
      const off = (y / 22) % 2 === 0 ? 0 : 18;
      for (let x = off; x < w; x += 36) {
        ctx.fillStyle = ((x + y) % 72 === 0) ? "#334155" : ((x + y) % 54 === 0) ? "#273449" : "#1A2332";
        ctx.fillRect(x + 2, y + 2, 32, 18);
        ctx.fillStyle = "rgba(148,163,184,0.12)";
        ctx.fillRect(x + 4, y + 4, 28, 3);
      }
    }
    // Ventanas altas iluminadas y con persianas en la textura
    const winCols = [
      { x: 24, y: 26, lit: true },
      { x: 108, y: 26, lit: false },
      { x: 192, y: 26, lit: true },
      { x: 24, y: 92, lit: false },
      { x: 108, y: 92, lit: true },
      { x: 192, y: 92, lit: false },
    ];
    for (const wc of winCols) {
      ctx.fillStyle = "#0F172A";
      ctx.fillRect(wc.x - 4, wc.y - 4, 42, 50);
      ctx.fillStyle = wc.lit ? "#FDE047" : "#475569";
      ctx.fillRect(wc.x, wc.y, 34, 42);
      ctx.strokeStyle = "#0F172A";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(wc.x + 17, wc.y);
      ctx.lineTo(wc.x + 17, wc.y + 42);
      ctx.moveTo(wc.x, wc.y + 21);
      ctx.lineTo(wc.x + 34, wc.y + 21);
      ctx.stroke();
    }
  });

  const floorTex = useTex("noir-alley-floor-v2", 256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#1E293B";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#090E1A";
    ctx.lineWidth = 4;
    for (let y = 0; y < h; y += 32) {
      const off = ((y / 32) % 2) * 20;
      for (let x = -20; x < w + 20; x += 40) {
        ctx.fillStyle = ((x + y) % 80 === 0) ? "#3B5373" : ((x + y) % 60 === 0) ? "#273A54" : "#182436";
        ctx.fillRect(x + off + 2, y + 2, 36, 28);
        ctx.fillStyle = "rgba(186,230,253,0.16)";
        ctx.fillRect(x + off + 4, y + 4, 32, 4);
      }
    }
    ctx.fillStyle = "rgba(147, 197, 253, 0.34)";
    ctx.fillRect(28, 48, 88, 22);
    ctx.fillStyle = "rgba(253, 224, 71, 0.28)";
    ctx.fillRect(142, 162, 78, 22);
  });
  if (floorTex) {
    floorTex.wrapS = THREE.RepeatWrapping;
    floorTex.wrapT = THREE.RepeatWrapping;
    floorTex.repeat.set(8, 8);
  }

  if (brickTex) {
    brickTex.wrapS = THREE.RepeatWrapping;
    brickTex.wrapT = THREE.RepeatWrapping;
    brickTex.repeat.set(2, 2);
  }

  const flicker = Math.sin(t * 21) > 0.72 ? 0.55 : 1.0;
  const doorAngle = -Math.min(1.15, Math.max(0, (progress - 0.12) * 1.45));
  const rain = Array.from({ length: 34 }, (_, i) => [
    ((i * 1.37) % 6.8) - 3.4,
    6.4 - ((t * 9.5 + i * 0.73) % 6.4),
    ((i * 0.91) % 4.6) - 2.0,
  ] as [number, number, number]);

  return (
    <>
      <SkyDome3D top="#020617" mid="#0F172A" horizon="#1E3A8A" stars />
      <fog attach="fog" args={["#0F172A", 11, 28]} />
      <hemisphereLight args={["#BFDBFE", "#1E293B", 0.72]} />
      <directionalLight position={[-4, 8, 4]} intensity={1.38} color="#CBD5E1" castShadow shadow-mapSize={[512, 512]} shadow-bias={-0.0006} shadow-normalBias={0.045} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[28, 28]} />
        <meshStandardMaterial color="#FFFFFF" map={floorTex ?? undefined} roughness={0.32} metalness={0.3} />
      </mesh>
      <mesh position={[-3.3, 3.2, -1.5]} receiveShadow>
        <boxGeometry args={[0.8, 6.8, 12]} />
        <meshStandardMaterial color="#FFFFFF" map={brickTex ?? undefined} roughness={0.88} />
      </mesh>
      <mesh position={[3.3, 3.2, -1.5]} receiveShadow>
        <boxGeometry args={[0.8, 6.8, 12]} />
        <meshStandardMaterial color="#FFFFFF" map={brickTex ?? undefined} roughness={0.88} />
      </mesh>
      <mesh position={[0, 3.2, -3.5]} receiveShadow>
        <boxGeometry args={[7.2, 6.8, 0.4]} />
        <meshStandardMaterial color="#FFFFFF" map={brickTex ?? undefined} roughness={0.85} />
      </mesh>
      {/* Ventanas 3D iluminadas con marcos y cables cruzando la parte alta del callejón */}
      {[-2.1, -0.7, 0.7, 2.1].map((wx, i) => (
        <group key={`win-back-${i}`} position={[wx, 4.15 + (i % 2) * 0.65, -3.26]}>
          <mesh>
            <boxGeometry args={[0.88, 1.05, 0.08]} />
            <meshStandardMaterial color="#0F172A" />
          </mesh>
          <mesh position={[0, 0, 0.05]}>
            <planeGeometry args={[0.68, 0.84]} />
            <meshBasicMaterial color={i % 2 === 0 ? "#FDE047" : "#38BDF8"} transparent opacity={i === 1 ? 0.55 : 0.88} />
          </mesh>
          <mesh position={[0, 0, 0.06]}>
            <boxGeometry args={[0.72, 0.05, 0.04]} />
            <meshBasicMaterial color="#0F172A" />
          </mesh>
          <mesh position={[0, 0, 0.06]}>
            <boxGeometry args={[0.05, 0.88, 0.04]} />
            <meshBasicMaterial color="#0F172A" />
          </mesh>
        </group>
      ))}
      {/* Cables y vigas aéreas cruzando el tercio superior */}
      <mesh position={[0, 4.85, -1.6]} rotation={[0, 0, 0.14]}>
        <cylinderGeometry args={[0.025, 0.025, 7.2, 6]} />
        <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh position={[0, 4.3, -2.0]} rotation={[0, 0, -0.1]}>
        <cylinderGeometry args={[0.02, 0.02, 7.2, 6]} />
        <meshStandardMaterial color="#64748B" metalness={0.6} roughness={0.35} />
      </mesh>
      <mesh position={[0, 3.65, -2.95]}>
        <boxGeometry args={[7.2, 0.16, 0.28]} />
        <meshStandardMaterial color="#475569" metalness={0.55} roughness={0.4} />
      </mesh>
      <mesh position={[0, 1.45, -3.28]}>
        <planeGeometry args={[1.65, 2.8]} />
        <meshBasicMaterial color="#FDE68A" />
      </mesh>
      <group position={[-0.82, 0, -3.2]} rotation={[0, doorAngle, 0]}>
        <mesh position={[0.82, 1.45, 0]} castShadow>
          <boxGeometry args={[1.65, 2.85, 0.12]} />
          <meshStandardMaterial color="#334155" metalness={0.55} roughness={0.4} />
        </mesh>
      </group>
      <group position={[-2.1, 0, -0.4]}>
        <mesh position={[0, 2.2, 0]} castShadow>
          <cylinderGeometry args={[0.08, 0.12, 4.4, 8]} />
          <meshStandardMaterial color="#0F172A" />
        </mesh>
        <mesh position={[0.42, 4.35, 0]}>
          <sphereGeometry args={[0.2, 10, 10]} />
          <meshBasicMaterial color="#FEF08A" />
        </mesh>
        <mesh position={[0.42, 2.3, 0]}>
          <coneGeometry args={[1.55, 4.1, 14, 1, true]} />
          <meshBasicMaterial color="#FEF08A" transparent opacity={0.14 * flicker} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        <pointLight position={[0.42, 4.1, 0]} intensity={2.8 * flicker} color="#FDE68A" distance={9} />
      </group>
      {rain.map(([rx, ry, rz], i) => (
        <mesh key={i} position={[rx, ry, rz]}>
          <cylinderGeometry args={[0.012, 0.012, 0.44, 4]} />
          <meshBasicMaterial color="#93C5FD" transparent opacity={0.55} />
        </mesh>
      ))}
      <group position={[0, 0, 0.35]}>{children}</group>
    </>
  );
};

/** 5. Archivo oscuro / sala de relojería y pistas */
const NoirArchiveRoom3D: React.FC<{ t: number; children?: React.ReactNode }> = ({ t, children }) => {
  const boardTex = useTex("evidence-board-v2", 256, 160, (ctx, w, h) => {
    ctx.fillStyle = "#451A03";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#EF4444";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(45, 50);
    ctx.lineTo(135, 95);
    ctx.lineTo(210, 48);
    ctx.stroke();
    ctx.fillStyle = "#F8FAFC";
    ctx.fillRect(26, 26, 42, 48);
    ctx.fillRect(114, 72, 46, 52);
    ctx.fillRect(186, 24, 44, 48);
    ctx.fillStyle = "#DC2626";
    ctx.font = "bold 18px sans-serif";
    ctx.fillText("3:07 A.M.", 84, 146);
  });

  const archiveWallTex = useTex("archive-wall-v4", 256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#1E293B";
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 30) {
      ctx.fillStyle = y % 60 === 0 ? "#2D3B55" : "#182235";
      ctx.fillRect(0, y, w, 28);
      ctx.strokeStyle = "rgba(148,163,184,0.42)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
      for (let x = 8; x < w; x += 32) {
        // Lomos de carpetas/archivadores con contraste legible
        const colors = ["#92400E", "#334155", "#1D4ED8", "#78350F", "#475569"];
        ctx.fillStyle = colors[(x + y) % colors.length];
        ctx.fillRect(x, y + 5, 22, 20);
        ctx.fillStyle = "rgba(253,224,71,0.52)";
        ctx.fillRect(x + 4, y + 9, 14, 4);
      }
    }
  });
  const archiveFloorTex = useTex("archive-floor-v2", 256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#29211B";
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 32) {
      ctx.fillStyle = (y / 32) % 2 === 0 ? "#4A3728" : "#261B14";
      ctx.fillRect(0, y, w, 28);
      ctx.strokeStyle = "rgba(217, 119, 6, 0.42)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
      for (let x = ((y / 32) % 2) * 32; x < w; x += 64) {
        ctx.fillStyle = "rgba(255,243,199,0.18)";
        ctx.fillRect(x + 2, y + 4, 56, 7);
      }
    }
  });
  if (archiveFloorTex) {
    archiveFloorTex.wrapS = THREE.RepeatWrapping;
    archiveFloorTex.wrapT = THREE.RepeatWrapping;
    archiveFloorTex.repeat.set(4, 4);
  }
  const swing = Math.sin(t * 1.9) * 0.16;
  return (
    <>
      <SkyDome3D top="#020617" mid="#1E293B" horizon="#0F172A" />
      <fog attach="fog" args={["#1E293B", 8, 22]} />
      <hemisphereLight args={["#FDE68A", "#0F172A", 0.56]} />
      <directionalLight position={[2, 7, 5]} intensity={1.45} color="#FEF3C7" castShadow shadow-mapSize={[512, 512]} shadow-bias={-0.0006} shadow-normalBias={0.045} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[24, 24]} />
        <meshStandardMaterial color="#FFFFFF" map={archiveFloorTex ?? undefined} roughness={0.68} />
      </mesh>
      <mesh position={[0, 3.2, -3.0]} receiveShadow>
        <boxGeometry args={[12, 7, 0.3]} />
        <meshStandardMaterial color="#FFFFFF" map={archiveWallTex ?? undefined} roughness={0.82} />
      </mesh>
      {/* Vigas metálicas, tuberías y estanterías iluminadas en el tercio superior */}
      <mesh position={[0, 4.45, -2.72]}>
        <boxGeometry args={[10, 0.36, 0.52]} />
        <meshStandardMaterial color="#78350F" metalness={0.35} roughness={0.55} />
      </mesh>
      <mesh position={[0, 3.92, -2.68]}>
        <boxGeometry args={[10, 0.1, 0.38]} />
        <meshStandardMaterial color="#D97706" metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh position={[0, 4.92, -1.8]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.08, 0.08, 9.2, 8]} />
        <meshStandardMaterial color="#94A3B8" metalness={0.78} roughness={0.28} />
      </mesh>
      {[-2.4, 2.4].map((sx, i) => (
        <mesh key={`sconce-${i}`} position={[sx, 4.05, -2.72]}>
          <boxGeometry args={[0.42, 0.18, 0.14]} />
          <meshBasicMaterial color="#FDE68A" />
        </mesh>
      ))}
      <group position={[-1.95, 2.85, -2.5]} rotation={[0, 0, t * 0.65]}>
        <mesh castShadow>
          <torusGeometry args={[1.05, 0.18, 8, 16]} />
          <meshStandardMaterial color="#D97706" metalness={0.78} roughness={0.3} />
        </mesh>
        <mesh>
          <boxGeometry args={[2.3, 0.22, 0.16]} />
          <meshStandardMaterial color="#B45309" metalness={0.7} roughness={0.35} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <boxGeometry args={[2.3, 0.22, 0.16]} />
          <meshStandardMaterial color="#B45309" metalness={0.7} roughness={0.35} />
        </mesh>
      </group>
      <mesh position={[1.45, 2.85, -2.75]}>
        <boxGeometry args={[2.7, 1.75, 0.12]} />
        <meshBasicMaterial map={boardTex ?? undefined} />
      </mesh>
      <group position={[0, 5.1, -0.4]} rotation={[0, 0, swing]}>
        <mesh position={[0, -0.7, 0]}>
          <cylinderGeometry args={[0.025, 0.025, 1.4, 6]} />
          <meshStandardMaterial color="#0F172A" />
        </mesh>
        <mesh position={[0, -1.4, 0]}>
          <coneGeometry args={[0.42, 0.32, 12]} />
          <meshStandardMaterial color="#F59E0B" />
        </mesh>
        <pointLight position={[0, -1.65, 0]} intensity={2.6} color="#FEF08A" distance={8} />
      </group>
      <group position={[0, 0, 0.25]}>{children}</group>
    </>
  );
};

/** 6. Corredor profundo con arcos, tuberías metálicas y fluorescentes parpadeantes */
const NoirCorridor3D: React.FC<{ t: number; children?: React.ReactNode }> = ({ t, children }) => {
  const corrTex = useTex("corr-panels-v4", 256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#1E293B";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(148,163,184,0.48)";
    ctx.lineWidth = 3;
    for (let y = 0; y < h; y += 32) {
      ctx.strokeRect(4, y + 2, w - 8, 28);
      ctx.fillStyle = y % 64 === 0 ? "rgba(56,189,248,0.18)" : "rgba(15,23,42,0.4)";
      ctx.fillRect(8, y + 4, w - 16, 24);
      // Remaches metálicos en las esquinas de los paneles
      ctx.fillStyle = "rgba(226,232,240,0.48)";
      ctx.fillRect(12, y + 8, 4, 4);
      ctx.fillRect(w - 16, y + 8, 4, 4);
    }
  });
  const corrFloorTex = useTex("corr-floor-v2", 256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#1E293B";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(186,230,253,0.52)";
    ctx.lineWidth = 3;
    for (let y = 0; y < h; y += 32) {
      for (let x = 0; x < w; x += 32) {
        ctx.fillStyle = ((x + y) / 32) % 2 === 0 ? "#3B4F6E" : "#152033";
        ctx.fillRect(x + 1, y + 1, 30, 30);
        ctx.strokeRect(x + 1, y + 1, 30, 30);
      }
    }
    ctx.fillStyle = "rgba(248,113,113,0.42)";
    ctx.fillRect(0, 114, w, 26);
  });
  if (corrFloorTex) {
    corrFloorTex.wrapS = THREE.RepeatWrapping;
    corrFloorTex.wrapT = THREE.RepeatWrapping;
    corrFloorTex.repeat.set(5, 8);
  }
  const pulse = Math.sin(t * 17) > 0.68 ? 0.45 : 1.0;
  return (
    <>
      <SkyDome3D top="#020617" mid="#0B1120" horizon="#1E293B" stars />
      <fog attach="fog" args={["#0F172A", 5, 18]} />
      <hemisphereLight args={["#BFDBFE", "#1E293B", 0.72]} />
      <directionalLight position={[0, 6, 6]} intensity={1.3} color="#E0F2FE" castShadow shadow-mapSize={[512, 512]} shadow-bias={-0.0006} shadow-normalBias={0.045} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[18, 28]} />
        <meshStandardMaterial color="#FFFFFF" map={corrFloorTex ?? undefined} roughness={0.46} metalness={0.35} />
      </mesh>
      {/* Tuberías aéreas metálicas con brillo especular a lo largo del corredor */}
      {[-1.35, 1.35].map((px, i) => (
        <mesh key={`pipe-${i}`} position={[px, 4.35, -4.8]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.09, 0.09, 10.5, 8]} />
          <meshStandardMaterial color="#94A3B8" metalness={0.8} roughness={0.22} />
        </mesh>
      ))}
      {[-1.5, -3.8, -6.1, -8.4].map((az, i) => (
        <group key={i} position={[0, 0, az]}>
          <mesh position={[-2.5, 2.5, 0]} castShadow>
            <boxGeometry args={[0.6, 5.2, 0.5]} />
            <meshStandardMaterial color="#FFFFFF" map={corrTex ?? undefined} roughness={0.8} />
          </mesh>
          <mesh position={[2.5, 2.5, 0]} castShadow>
            <boxGeometry args={[0.6, 5.2, 0.5]} />
            <meshStandardMaterial color="#FFFFFF" map={corrTex ?? undefined} roughness={0.8} />
          </mesh>
          <mesh position={[0, 4.95, 0]}>
            <boxGeometry args={[5.6, 0.55, 0.5]} />
            <meshStandardMaterial color="#FFFFFF" map={corrTex ?? undefined} />
          </mesh>
          <mesh position={[0, 4.58, 0]}>
            <boxGeometry args={[2.3, 0.12, 0.18]} />
            <meshBasicMaterial color={i % 2 === 0 ? "#BAE6FD" : "#FDE68A"} transparent opacity={i === 1 ? pulse : 0.95} />
          </mesh>
          <mesh position={[0, 4.18, 0]}>
            <boxGeometry args={[4.4, 0.08, 0.16]} />
            <meshStandardMaterial color="#64748B" metalness={0.7} roughness={0.28} />
          </mesh>
        </group>
      ))}
      <pointLight position={[0, 2.4, -7.8]} intensity={3.0} color="#EF4444" distance={8} />
      <mesh position={[0, 1.5, -9.2]}>
        <planeGeometry args={[1.8, 3.0]} />
        <meshBasicMaterial color="#991B1B" />
      </mesh>
      <group position={[0, 0, 0.3]}>{children}</group>
    </>
  );
};

/** 7. Laboratorio de física educativo con paneles, pizarra y palanca animada */
const EduPhysicsLab3D: React.FC<{ t: number; children?: React.ReactNode }> = ({ t, children }) => {
  const boardTex = useTex("physics-board-v2", 256, 144, (ctx, w, h) => {
    ctx.fillStyle = "#0F172A";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#38BDF8";
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = "#FACC15";
    ctx.font = "bold 26px sans-serif";
    ctx.fillText("F1 · d1 = F2 · d2", 26, 62);
    ctx.fillStyle = "#E2E8F0";
    ctx.font = "bold 18px sans-serif";
    ctx.fillText("Ventaja mecánica 10x", 32, 106);
  });
  const wallTex = useTex("lab-wall-grid", 256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#CBD5E1";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(15,23,42,0.14)";
    ctx.lineWidth = 2;
    for (let i = 0; i <= w; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(w, i);
      ctx.stroke();
    }
    ctx.fillStyle = "#0284C7";
    ctx.fillRect(0, 0, w, 18);
  });

  const eduFloorTex = useTex("edu-floor-v1", 256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#CBD5E1";
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 32) {
      for (let x = 0; x < w; x += 32) {
        ctx.fillStyle = ((x + y) / 32) % 2 === 0 ? "#E2E8F0" : "#94A3B8";
        ctx.fillRect(x + 1, y + 1, 30, 30);
        ctx.strokeStyle = "rgba(15,23,42,0.22)";
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 1, y + 1, 30, 30);
      }
    }
  });
  const tilt = Math.sin(t * 2.0) * 0.2;
  return (
    <>
      <SkyDome3D top="#0284C7" mid="#7DD3FC" horizon="#E0F2FE" />
      <fog attach="fog" args={["#E0F2FE", 12, 28]} />
      <hemisphereLight args={["#FFFFFF", "#64748B", 0.78]} />
      <directionalLight position={[5, 9, 6]} intensity={1.7} color="#FFFBEB" castShadow shadow-mapSize={[512, 512]} shadow-bias={-0.0006} shadow-normalBias={0.045} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[28, 28]} />
        <meshStandardMaterial color="#FFFFFF" map={eduFloorTex ?? undefined} roughness={0.55} />
      </mesh>
      <mesh position={[0, 3.2, -3.2]} receiveShadow>
        <boxGeometry args={[14, 6.8, 0.3]} />
        <meshStandardMaterial color="#FFFFFF" map={wallTex ?? undefined} roughness={0.85} />
      </mesh>
      <mesh position={[0, 3.25, -2.96]}>
        <boxGeometry args={[4.2, 2.25, 0.08]} />
        <meshBasicMaterial map={boardTex ?? undefined} />
      </mesh>
      <group position={[0, 0, -1.35]}>
        <mesh position={[0, 0.42, 0]} castShadow>
          <coneGeometry args={[0.45, 0.84, 3]} />
          <meshStandardMaterial color="#F59E0B" roughness={0.35} />
        </mesh>
        <group position={[0, 0.86, 0]} rotation={[0, 0, tilt]}>
          <mesh castShadow>
            <boxGeometry args={[3.6, 0.16, 0.42]} />
            <meshStandardMaterial color="#1E293B" roughness={0.45} />
          </mesh>
          <mesh position={[-1.45, 0.44, 0]} castShadow>
            <boxGeometry args={[0.72, 0.72, 0.72]} />
            <meshStandardMaterial color="#64748B" roughness={0.7} />
          </mesh>
          <mesh position={[1.48, 0.28, 0]} castShadow>
            <sphereGeometry args={[0.25, 14, 14]} />
            <meshStandardMaterial color="#0EA5E9" roughness={0.3} />
          </mesh>
        </group>
      </group>
      <group position={[0, 0, 0.55]}>{children}</group>
    </>
  );
};

/** 8. Escenario holográfico con retícula y palanca 3D */
const EduHologramStage3D: React.FC<{ t: number; children?: React.ReactNode }> = ({ t, children }) => {
  const gridTex = useTex("holo-grid", 256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#0B1224";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(56,189,248,0.28)";
    ctx.lineWidth = 2;
    for (let i = 0; i <= w; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(w, i);
      ctx.stroke();
    }
  });
  const tilt = Math.sin(t * 1.9) * 0.24;
  return (
    <>
      <SkyDome3D top="#020617" mid="#0C4A6E" horizon="#0F172A" stars />
      <fog attach="fog" args={["#0F172A", 11, 28]} />
      <hemisphereLight args={["#7DD3FC", "#0F172A", 0.65]} />
      <directionalLight position={[4, 8, 5]} intensity={1.6} color="#FFFFFF" castShadow shadow-mapSize={[512, 512]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[30, 30]} />
        <meshStandardMaterial color="#FFFFFF" map={gridTex ?? undefined} roughness={0.45} metalness={0.3} />
      </mesh>
      {/* Telón de fondo holográfico con retícula y anillos luminosos */}
      <mesh position={[0, 3.4, -4.6]}>
        <planeGeometry args={[14, 7.6]} />
        <meshBasicMaterial map={gridTex ?? undefined} transparent opacity={0.92} fog={false} />
      </mesh>
      <mesh position={[0, 3.25, -4.2]} rotation={[0, 0, t * 0.3]}>
        <torusGeometry args={[2.1, 0.055, 8, 32]} />
        <meshBasicMaterial color="#38BDF8" transparent opacity={0.62} />
      </mesh>
      <mesh position={[0, 3.25, -4.1]} rotation={[0, 0, -t * 0.45]}>
        <torusGeometry args={[1.35, 0.045, 8, 24]} />
        <meshBasicMaterial color="#FACC15" transparent opacity={0.55} />
      </mesh>
      <mesh position={[0, 0.08, -0.4]} receiveShadow>
        <cylinderGeometry args={[2.6, 2.8, 0.16, 28]} />
        <meshStandardMaterial color="#1E293B" emissive="#0284C7" emissiveIntensity={0.28} />
      </mesh>
      <group position={[0, 0.18, -0.4]}>
        <mesh position={[-0.35, 0.55, 0]} castShadow>
          <coneGeometry args={[0.52, 1.1, 3]} />
          <meshStandardMaterial color="#FACC15" emissive="#EAB308" emissiveIntensity={0.25} />
        </mesh>
        <group position={[-0.35, 1.12, 0]} rotation={[0, 0, tilt]}>
          <mesh castShadow>
            <boxGeometry args={[4.4, 0.18, 0.52]} />
            <meshStandardMaterial color="#38BDF8" emissive="#0284C7" emissiveIntensity={0.3} />
          </mesh>
          <mesh position={[-1.55, 0.55, 0]} castShadow>
            <boxGeometry args={[0.92, 0.92, 0.92]} />
            <meshStandardMaterial color="#F97316" roughness={0.4} />
          </mesh>
          <mesh position={[1.85, 0.72 + Math.sin(t * 4) * 0.12, 0]} rotation={[0, 0, Math.PI]}>
            <coneGeometry args={[0.24, 0.65, 10]} />
            <meshBasicMaterial color="#22C55E" />
          </mesh>
        </group>
      </group>
      <group position={[0, 0, 1.1]}>{children}</group>
    </>
  );
};

/** 9. Taller educativo colaborativo */
const EduWorkshopStudio3D: React.FC<{ t: number; children?: React.ReactNode }> = ({ t, children }) => {
  const studioGridTex = useTex("workshop-grid-v3", 256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#1E293B";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(56,189,248,0.28)";
    ctx.lineWidth = 2;
    for (let i = 0; i <= w; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(w, i);
      ctx.stroke();
    }
    ctx.fillStyle = "#F59E0B";
    for (let x = 8; x < w; x += 64) {
      ctx.fillRect(x, 12, 34, 14);
    }
  });
  const workshopFloorTex = useTex("workshop-floor-v1", 256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#1E293B";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(56,189,248,0.34)";
    ctx.lineWidth = 2;
    for (let y = 0; y < h; y += 32) {
      for (let x = 0; x < w; x += 32) {
        ctx.fillStyle = ((x + y) / 32) % 2 === 0 ? "#334155" : "#243044";
        ctx.fillRect(x + 1, y + 1, 30, 30);
        ctx.strokeRect(x + 1, y + 1, 30, 30);
      }
    }
    ctx.fillStyle = "rgba(250,204,21,0.36)";
    ctx.fillRect(0, 118, w, 12);
  });
  return (
    <>
      <SkyDome3D top="#0F172A" mid="#1E293B" horizon="#334155" />
      <fog attach="fog" args={["#1E293B", 11, 26]} />
      <hemisphereLight args={["#E0F2FE", "#1E293B", 0.68]} />
      <directionalLight position={[5, 9, 5]} intensity={1.55} color="#FFFBEB" castShadow shadow-mapSize={[512, 512]} shadow-bias={-0.0006} shadow-normalBias={0.045} />
      <pointLight position={[-3, 3.2, -1]} intensity={1.8} color="#38BDF8" distance={9} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[28, 28]} />
        <meshStandardMaterial color="#FFFFFF" map={workshopFloorTex ?? undefined} roughness={0.68} />
      </mesh>
      <mesh position={[0, 3.3, -3.2]} receiveShadow>
        <boxGeometry args={[14, 7.2, 0.3]} />
        <meshStandardMaterial color="#FFFFFF" map={studioGridTex ?? undefined} roughness={0.8} />
      </mesh>
      {/* Panel superior luminoso */}
      <mesh position={[0, 4.2, -2.95]}>
        <boxGeometry args={[5.8, 0.22, 0.1]} />
        <meshBasicMaterial color="#38BDF8" />
      </mesh>
      <group position={[-1.9, 2.9, -2.8]} rotation={[0, 0, t * 0.8]}>
        <mesh>
          <torusGeometry args={[0.7, 0.14, 8, 12]} />
          <meshStandardMaterial color="#FACC15" metalness={0.7} roughness={0.3} />
        </mesh>
      </group>
      <group position={[1.9, 2.5, -2.8]} rotation={[0, 0, -t * 1.15]}>
        <mesh>
          <torusGeometry args={[0.52, 0.12, 8, 10]} />
          <meshStandardMaterial color="#38BDF8" metalness={0.7} roughness={0.3} />
        </mesh>
      </group>
      <mesh position={[0, 0.65, -1.65]} castShadow receiveShadow>
        <boxGeometry args={[3.4, 0.14, 1.0]} />
        <meshStandardMaterial color="#B45309" roughness={0.62} />
      </mesh>
      <mesh position={[0, 1.0, -1.65]} rotation={[0, t * 0.5, 0]} castShadow>
        <dodecahedronGeometry args={[0.3, 0]} />
        <meshStandardMaterial color="#22C55E" emissive="#16A34A" emissiveIntensity={0.35} />
      </mesh>
      <group position={[0, 0, 0.25]}>{children}</group>
    </>
  );
};

export const DioramaSetsNarrative3D: React.FC<{
  backgroundId: string;
  t: number;
  progress: number;
  interactiveProps3d?: InteractiveProp3DSpec[];
  children?: React.ReactNode;
}> = ({ backgroundId, t, progress, interactiveProps3d, children }) => {
  const propsNode = (
    <InteractiveProps3D propsList={interactiveProps3d} t={t} progress={progress} />
  );

  switch (backgroundId) {
    case "stage3d_egypt_pyramid_site":
      return (
        <EgyptPyramidSite3D t={t} progress={progress}>
          {children}
          {propsNode}
        </EgyptPyramidSite3D>
      );
    case "stage3d_egypt_quarry_workshop":
      return (
        <EgyptQuarryWorkshop3D t={t}>
          {children}
          {propsNode}
        </EgyptQuarryWorkshop3D>
      );
    case "stage3d_egypt_palace_hall":
      return (
        <EgyptPalaceHall3D t={t}>
          {children}
          {propsNode}
        </EgyptPalaceHall3D>
      );
    case "stage3d_noir_rainy_alley":
      return (
        <NoirRainyAlley3D t={t} progress={progress}>
          {children}
          {propsNode}
        </NoirRainyAlley3D>
      );
    case "stage3d_noir_archive_room":
      return (
        <NoirArchiveRoom3D t={t}>
          {children}
          {propsNode}
        </NoirArchiveRoom3D>
      );
    case "stage3d_noir_corridor":
      return (
        <NoirCorridor3D t={t}>
          {children}
          {propsNode}
        </NoirCorridor3D>
      );
    case "stage3d_edu_physics_lab":
      return (
        <EduPhysicsLab3D t={t}>
          {children}
          {propsNode}
        </EduPhysicsLab3D>
      );
    case "stage3d_edu_hologram_stage":
      return (
        <EduHologramStage3D t={t}>
          {children}
          {propsNode}
        </EduHologramStage3D>
      );
    case "stage3d_edu_workshop_studio":
    default:
      return (
        <EduWorkshopStudio3D t={t}>
          {children}
          {propsNode}
        </EduWorkshopStudio3D>
      );
  }
};
