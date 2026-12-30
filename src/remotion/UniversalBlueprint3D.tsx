import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import type { CinematicProfileSpec } from "../types/video";
import { getUniversalPbrMaps } from "./cinematic/pbrMaterialLibrary";
import { CinematicWater3D } from "./cinematic/CinematicShaders";

export interface BlueprintPrimitive {
  id: string;
  kind:
    | "box"
    | "cylinder"
    | "cone"
    | "sphere"
    | "torus"
    | "arch"
    | "stepped_pyramid"
    | "water_plane"
    | "dome";
  pos: [number, number, number];
  size: [number, number, number];
  color: string;
  accent?: string;
  roughness?: number;
  metalness?: number;
  isWalkable?: boolean;
}

export interface BlueprintPalette {
  bg60?: string;
  mid30?: string;
  accent10?: string;
  skyTop?: string;
  skyHorizon?: string;
  fog?: string;
}

export interface UniversalWorldBlueprint {
  id: string;
  type: "world";
  name?: string;
  tags?: string[];
  era?: string;
  style?: string;
  palette?: BlueprintPalette;
  primitives?: BlueprintPrimitive[];
  colliders?: Array<{
    id: string;
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    minZ: number;
    maxZ: number;
  }>;
}

export interface UniversalPropBlueprint {
  id: string;
  type: "prop_subject";
  name?: string;
  behavior?: "float_bob" | "water_flow" | "pulse_energy" | string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  palette?: BlueprintPalette;
  primitives?: BlueprintPrimitive[];
}

function makeSkyGradientTexture(topHex: string, horizonHex: string, midHex?: string): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0.0, topHex);
  g.addColorStop(0.48, midHex || horizonHex);
  g.addColorStop(0.76, horizonHex);
  g.addColorStop(1.0, topHex);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  // Sun corona rays & textured golden clouds so upper frame has rich cinematic depth
  const sunG = ctx.createRadialGradient(340, 235, 10, 340, 235, 165);
  sunG.addColorStop(0, "rgba(255, 248, 224, 0.75)");
  sunG.addColorStop(0.32, "rgba(253, 211, 128, 0.36)");
  sunG.addColorStop(0.68, "rgba(244, 162, 97, 0.14)");
  sunG.addColorStop(1, "rgba(253, 211, 128, 0)");
  ctx.fillStyle = sunG;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle volumetric sun rays
  ctx.save();
  for (let i = 0; i < 11; i += 1) {
    const angle = -Math.PI * 0.85 + (i / 10) * Math.PI * 0.7;
    ctx.beginPath();
    ctx.moveTo(340, 235);
    ctx.lineTo(340 + Math.cos(angle) * 380, 235 + Math.sin(angle) * 380);
    ctx.lineTo(340 + Math.cos(angle + 0.08) * 380, 235 + Math.sin(angle + 0.08) * 380);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? "rgba(255, 240, 195, 0.12)" : "rgba(255, 255, 255, 0.05)";
    ctx.fill();
  }
  ctx.restore();

  // Layered sunlit cumulus cloud banks across the upper horizon
  const clouds = [
    [60, 110, 90, 22, 0.24],
    [185, 86, 115, 28, 0.22],
    [350, 108, 125, 26, 0.28],
    [455, 145, 95, 22, 0.20],
    [110, 165, 110, 24, 0.26],
    [280, 178, 130, 26, 0.25],
    [420, 200, 105, 22, 0.22],
    [45, 225, 90, 18, 0.19],
    [200, 236, 120, 22, 0.20],
  ];
  for (const [cx, cy, rx, ry, alpha] of clouds) {
    ctx.fillStyle = `rgba(255, 246, 226, ${alpha})`;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(18, 52, 86, ${alpha * 0.65})`;
    ctx.beginPath();
    ctx.ellipse(cx, cy + ry * 0.55, rx * 0.92, ry * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft distant atmospheric mountain silhouettes
  ctx.fillStyle = "rgba(19, 49, 76, 0.45)";
  ctx.beginPath();
  ctx.moveTo(0, 320);
  for (let x = 0; x <= 512; x += 24) {
    const h = 250 - Math.sin(x * 0.025) * 28 - Math.cos(x * 0.06) * 16;
    ctx.lineTo(x, h);
  }
  ctx.lineTo(512, 340);
  ctx.lineTo(0, 340);
  ctx.closePath();
  ctx.fill();

  // Subtle high-altitude sky grain / birds texture for depth
  for (let i = 0; i < 420; i += 1) {
    const x = (Math.sin(i * 17.3) * 0.5 + 0.5) * 512;
    const y = (Math.cos(i * 9.7) * 0.5 + 0.5) * 260;
    ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.06)" : "rgba(15,23,42,0.08)";
    ctx.fillRect(x, y, 5, 2);
  }

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

function makeWaterTexture(baseHex: string): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 48; i += 1) {
    const y = (i / 48) * 256;
    ctx.fillStyle = i % 2 === 0 ? "rgba(186,230,253,0.14)" : "rgba(8,51,68,0.18)";
    ctx.fillRect((i * 37) % 256, y, 74, 3);
    ctx.fillRect(((i * 37) + 128) % 256, y + 2, 58, 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(4, 4);
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

function makeStoneTexture(baseHex: string, lineColor = "rgba(30,20,10,0.18)"): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = lineColor;
  ctx.lineWidth = 2;
  for (let row = 0; row < 8; row += 1) {
    const y = row * 32;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
    const offset = (row % 2) * 32;
    for (let x = offset; x < 256; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 32);
      ctx.stroke();
    }
  }
  for (let i = 0; i < 240; i += 1) {
    const x = (Math.sin(i * 19.3) * 0.5 + 0.5) * 256;
    const y = (Math.cos(i * 7.7) * 0.5 + 0.5) * 256;
    ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)";
    ctx.fillRect(x, y, 4, 4);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 2);
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

const PrimitiveMesh3D: React.FC<{
  prim: BlueprintPrimitive;
  t: number;
  waterTex: THREE.CanvasTexture | null;
  cinematicProfile?: CinematicProfileSpec | null;
}> = ({ prim, t, waterTex, cinematicProfile = null }) => {
  const [sx, sy, sz] = prim.size;
  const [px, py, pz] = prim.pos;
  const rough = prim.roughness ?? 0.82;
  const metal = prim.metalness ?? 0.05;
  const layers = cinematicProfile?.layers;
  const usePbr = layers ? layers.pbrTextures : true;
  const useWaterShader = layers ? layers.proceduralMotion || layers.fresnelReflections : true;

  const pbrMaps = useMemo(() => {
    if (!usePbr) return null;
    if (prim.kind === "stepped_pyramid" || prim.kind === "arch" || prim.isWalkable) {
      return getUniversalPbrMaps("stone_masonry", prim.color, prim.accent || "#78350F");
    }
    return null;
  }, [usePbr, prim.kind, prim.color, prim.accent, prim.isWalkable]);

  const stoneTex = pbrMaps?.map ?? null;

  if (prim.kind === "water_plane") {
    if (useWaterShader) {
      return (
        <CinematicWater3D
          position={[px, py + sy * 0.5, pz]}
          width={Math.max(0.5, sx)}
          depth={Math.max(0.5, sz)}
          t={t}
          deepColor={cinematicProfile?.waterColorDeep || "#0D354F"}
          shallowColor={prim.color || cinematicProfile?.waterColorShallow || "#1E6F8C"}
          skyTop={cinematicProfile?.skyTop || "#1E4B7A"}
          skyHorizon={cinematicProfile?.skyHorizon || "#F3C685"}
          motionEnabled={layers ? layers.proceduralMotion : true}
          fresnelEnabled={layers ? layers.fresnelReflections : true}
          opacity={0.93}
        />
      );
    }
    const waveY = py + Math.sin(t * 1.4) * 0.025;
    if (waterTex) {
      waterTex.offset.x = (t * 0.02) % 1;
      waterTex.offset.y = (t * 0.012) % 1;
    }
    return (
      <mesh position={[px, waveY, pz]} receiveShadow>
        <boxGeometry args={[sx, sy, sz]} />
        <meshStandardMaterial
          color={prim.color}
          map={waterTex ?? undefined}
          roughness={rough}
          metalness={metal}
          transparent
          opacity={0.93}
        />
      </mesh>
    );
  }

  if (prim.kind === "stepped_pyramid") {
    const tiers = 4;
    const tierH = sy / tiers;
    const baseY = py - sy * 0.5;
    const accent = prim.accent || "#9A3412";
    return (
      <group position={[px, baseY, pz]}>
        {Array.from({ length: tiers }).map((_, idx) => {
          const factor = 1 - idx * 0.17;
          const yCenter = tierH * idx + tierH * 0.5;
          return (
            <React.Fragment key={idx}>
              <mesh position={[0, yCenter, 0]} castShadow receiveShadow>
                <boxGeometry args={[sx * factor, tierH * 0.96, sz * factor]} />
                <meshStandardMaterial
                  color={stoneTex ? "#FFFFFF" : prim.color}
                  map={stoneTex ?? undefined}
                  roughnessMap={pbrMaps?.roughnessMap ?? undefined}
                  bumpMap={pbrMaps?.bumpMap ?? undefined}
                  bumpScale={pbrMaps ? 0.045 : 0}
                  roughness={rough}
                  metalness={metal}
                />
              </mesh>
              <mesh position={[0, yCenter + tierH * 0.44, 0]}>
                <boxGeometry args={[sx * factor * 1.015, tierH * 0.1, sz * factor * 1.015]} />
                <meshStandardMaterial color={accent} roughness={0.78} metalness={0.08} />
              </mesh>
            </React.Fragment>
          );
        })}
        {/* Grand central stairway facing camera */}
        <mesh position={[0, sy * 0.44, sz * 0.34]} rotation={[-0.46, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[sx * 0.28, sy * 0.98, 0.42]} />
          <meshStandardMaterial color="#D6B98C" roughness={0.85} />
        </mesh>
        {/* Twin Mesoamerican shrines on top */}
        <mesh position={[-sx * 0.12, sy + 0.36, 0]} castShadow>
          <boxGeometry args={[sx * 0.18, 0.72, sz * 0.2]} />
          <meshStandardMaterial color="#E7E5E4" roughness={0.72} />
        </mesh>
        <mesh position={[-sx * 0.12, sy + 0.76, 0]} castShadow>
          <boxGeometry args={[sx * 0.2, 0.14, sz * 0.22]} />
          <meshStandardMaterial color="#0284C7" roughness={0.55} />
        </mesh>
        <mesh position={[sx * 0.12, sy + 0.36, 0]} castShadow>
          <boxGeometry args={[sx * 0.18, 0.72, sz * 0.2]} />
          <meshStandardMaterial color="#E7E5E4" roughness={0.72} />
        </mesh>
        <mesh position={[sx * 0.12, sy + 0.76, 0]} castShadow>
          <boxGeometry args={[sx * 0.2, 0.14, sz * 0.22]} />
          <meshStandardMaterial color="#DC2626" roughness={0.55} />
        </mesh>
      </group>
    );
  }

  if (prim.kind === "arch") {
    const colW = sx * 0.22;
    const accent = prim.accent || prim.color;
    return (
      <group position={[px, py - sy * 0.5, pz]}>
        <mesh position={[-sx * 0.36, sy * 0.44, 0]} castShadow receiveShadow>
          <boxGeometry args={[colW, sy * 0.88, sz]} />
          <meshStandardMaterial color={prim.color} map={stoneTex ?? undefined} roughness={rough} />
        </mesh>
        <mesh position={[sx * 0.36, sy * 0.44, 0]} castShadow receiveShadow>
          <boxGeometry args={[colW, sy * 0.88, sz]} />
          <meshStandardMaterial color={prim.color} map={stoneTex ?? undefined} roughness={rough} />
        </mesh>
        <mesh position={[0, sy * 0.9, 0]} castShadow receiveShadow>
          <boxGeometry args={[sx * 1.04, sy * 0.24, sz * 1.06]} />
          <meshStandardMaterial color={accent} roughness={0.68} />
        </mesh>
      </group>
    );
  }

  if (prim.kind === "cone") {
    const hasSnowCap = Boolean(prim.accent);
    return (
      <group position={[px, py, pz]}>
        <mesh castShadow receiveShadow>
          <coneGeometry args={[sx * 0.5, sy, 20]} />
          <meshStandardMaterial color={prim.color} roughness={rough} metalness={metal} />
        </mesh>
        {hasSnowCap ? (
          <mesh position={[0, sy * 0.32, 0]}>
            <coneGeometry args={[sx * 0.185, sy * 0.36, 16]} />
            <meshStandardMaterial color={prim.accent} roughness={0.62} />
          </mesh>
        ) : null}
      </group>
    );
  }

  if (prim.kind === "cylinder") {
    return (
      <mesh position={[px, py, pz]} castShadow receiveShadow>
        <cylinderGeometry args={[sx * 0.5, sz * 0.5, sy, 18]} />
        <meshStandardMaterial color={prim.color} roughness={rough} metalness={metal} />
      </mesh>
    );
  }

  if (prim.kind === "sphere") {
    return (
      <mesh position={[px, py, pz]} scale={[sx, sy, sz]} castShadow receiveShadow>
        <sphereGeometry args={[0.5, 22, 18]} />
        <meshStandardMaterial color={prim.color} roughness={rough} metalness={metal} />
      </mesh>
    );
  }

  if (prim.kind === "torus") {
    return (
      <mesh position={[px, py, pz]} castShadow>
        <torusGeometry args={[sx * 0.5, Math.max(0.04, sy * 0.16), 14, 32]} />
        <meshStandardMaterial color={prim.color} roughness={rough} metalness={metal} />
      </mesh>
    );
  }

  if (prim.kind === "dome") {
    return (
      <mesh position={[px, py, pz]}>
        <sphereGeometry args={[sx * 0.5, 36, 24]} />
        <meshStandardMaterial
          color={prim.color}
          emissive={prim.accent || "#0284C7"}
          emissiveIntensity={0.18}
          roughness={rough}
          metalness={metal}
        />
      </mesh>
    );
  }

  return (
    <mesh position={[px, py, pz]} castShadow receiveShadow>
      <boxGeometry args={[sx, sy, sz]} />
      <meshStandardMaterial
        color={prim.color}
        map={stoneTex ?? undefined}
        roughness={rough}
        metalness={metal}
      />
    </mesh>
  );
};

const UniversalPropInstance3D: React.FC<{
  prop: UniversalPropBlueprint;
  t: number;
  waterTex: THREE.CanvasTexture | null;
}> = ({ prop, t, waterTex }) => {
  const pos = prop.position || [1.35, 0, -1.5];
  const rot = prop.rotation || [0, -0.32, 0];
  const scale = prop.scale ?? 1;
  const behavior = prop.behavior || "static";

  const bobY = behavior === "float_bob" ? Math.sin(t * 2.2) * 0.08 : 0;
  const bobRotZ = behavior === "float_bob" ? Math.sin(t * 1.45) * 0.025 : 0;
  const pulseScale = behavior === "pulse_energy" ? 1 + Math.sin(t * 3.1) * 0.04 : 1;

  return (
    <group
      position={[pos[0], pos[1] + bobY, pos[2]]}
      rotation={[rot[0], rot[1], rot[2] + bobRotZ]}
      scale={scale * pulseScale}
    >
      {(prop.primitives || []).map((prim, idx) => {
        const isFlowWater =
          behavior === "water_flow" &&
          (prim.id.includes("water") || prim.color.toLowerCase() === "#38bdf8");
        if (isFlowWater && waterTex) {
          waterTex.offset.x = (t * 0.48) % 1;
        }
        return (
          <PrimitiveMesh3D
            key={`${prop.id}-${prim.id}-${idx}`}
            prim={
              isFlowWater
                ? { ...prim, kind: "water_plane", roughness: 0.12, metalness: 0.25 }
                : prim
            }
            t={t}
            waterTex={isFlowWater ? waterTex : null}
          />
        );
      })}
    </group>
  );
};

export const UniversalBlueprint3D: React.FC<{
  worldBlueprint: UniversalWorldBlueprint;
  propBlueprints?: UniversalPropBlueprint[];
  sceneFrame: number;
  sceneDurationFrames?: number;
  cinematicProfile?: CinematicProfileSpec | null;
  children?: React.ReactNode;
}> = ({
  worldBlueprint,
  propBlueprints = [],
  sceneFrame,
  cinematicProfile = null,
  children,
}) => {
  const t = sceneFrame / 30;
  const palette = worldBlueprint.palette || {};
  const skyTop = palette.skyTop || "#0D3B66";
  const skyHorizon = palette.skyHorizon || "#F4D35E";
  const fogColor = palette.fog || "#84A9AC";
  const accentColor = palette.accent10 || "#F4A261";

  const skyTex = useMemo(
    () => makeSkyGradientTexture(skyTop, skyHorizon, palette.bg60),
    [skyTop, skyHorizon, palette.bg60]
  );
  const waterTex = useMemo(
    () => makeWaterTexture("#0E7490"),
    []
  );

  useEffect(() => {
    return () => {
      skyTex?.dispose();
      waterTex?.dispose();
    };
  }, [skyTex, waterTex]);

  return (
    <group>
      <color attach="background" args={[skyTop]} />
      <fog attach="fog" args={[fogColor, 9, 28]} />

      {/* Sky dome with curated 60-30-10 atmospheric gradient */}
      <mesh scale={[-1, 1, 1]}>
        <sphereGeometry args={[32, 32, 20]} />
        <meshBasicMaterial
          map={skyTex ?? undefined}
          color={skyTex ? "#FFFFFF" : skyTop}
          side={THREE.BackSide}
          depthWrite={false}
          fog={false}
        />
      </mesh>

      {/* Distant atmospheric horizon glow disk */}
      <mesh position={[3.8, 5.2, -16]}>
        <circleGeometry args={[2.1, 32]} />
        <meshBasicMaterial color={skyHorizon} transparent opacity={0.42} fog={false} />
      </mesh>

      {/* Curated studio 3-point + hemisphere lighting */}
      <hemisphereLight args={[skyHorizon, palette.bg60 || "#1B4965", 0.78]} />
      <directionalLight
        position={[6.5, 9.2, 6.2]}
        intensity={1.55}
        color="#FFF6E0"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <directionalLight position={[-6.0, 4.5, -5.0]} intensity={0.82} color={accentColor} />

      {/* World blueprint primitives */}
      {(worldBlueprint.primitives || []).map((prim, idx) => (
        <PrimitiveMesh3D
          key={`${worldBlueprint.id}-${prim.id}-${idx}`}
          prim={prim}
          t={t}
          waterTex={prim.kind === "water_plane" ? waterTex : null}
          cinematicProfile={cinematicProfile}
        />
      ))}

      {/* Reusable prop / subject blueprints */}
      {propBlueprints.map((prop, idx) => (
        <UniversalPropInstance3D
          key={`${prop.id}-${idx}`}
          prop={prop}
          t={t}
          waterTex={waterTex}
        />
      ))}

      {/* Characters / actors placed on the walkable ground */}
      {(() => {
        const walkable = (worldBlueprint.primitives || []).find((p) => p.isWalkable);
        const groundY = walkable ? Math.max(0, walkable.pos[1] + walkable.size[1] * 0.5) : 0;
        return groundY > 0.01 ? <group position={[0, groundY, 0]}>{children}</group> : children;
      })()}
    </group>
  );
};
