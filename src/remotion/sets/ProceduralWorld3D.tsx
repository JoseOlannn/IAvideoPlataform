import React, { useMemo } from "react";
import * as THREE from "three";
import type { WorldSpec } from "../../types/video";
import { generateWorldSpec } from "../../lib/world/worldGenerator.mjs";
import { InstancedCrowd3D, SkyDome3D, useTex } from "./shared";
import { getUniversalPbrMaps } from "../cinematic/pbrMaterialLibrary";
import { CinematicWater3D } from "../cinematic/CinematicShaders";

function paintGroundPattern(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  g: WorldSpec["ground"]
) {
  ctx.fillStyle = g.primary;
  ctx.fillRect(0, 0, w, h);

  if (g.pattern === "wood") {
    for (let y = 0; y < h; y += 24) {
      ctx.fillStyle = (y / 24) % 2 === 0 ? g.primary : g.secondary;
      ctx.fillRect(0, y, w, 22);
      ctx.strokeStyle = "rgba(0,0,0,0.22)";
      ctx.strokeRect(0, y, w, 24);
    }
  } else if (g.pattern === "tile" || g.pattern === "marble") {
    // Losas pulidas multitono con vetas sutiles (sin tablero de ajedrez duro)
    ctx.fillStyle = g.primary;
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 64) {
      for (let x = 0; x < w; x += 64) {
        const shade = ((x * 3 + y * 5) % 192) / 192;
        ctx.fillStyle = shade > 0.5 ? g.primary : g.secondary;
        ctx.globalAlpha = 0.25 + shade * 0.2;
        ctx.fillRect(x + 2, y + 2, 60, 60);
      }
    }
    ctx.globalAlpha = 0.14;
    ctx.strokeStyle = "#0F172A";
    ctx.lineWidth = 2;
    for (let i = 0; i <= w; i += 64) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(w, i); ctx.stroke();
    }
    ctx.globalAlpha = 0.08;
    for (let i = 0; i < 160; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? "#FFFFFF" : "#0F172A";
      ctx.fillRect((i * 47) % w, (i * 89) % h, 18, 2);
    }
    ctx.globalAlpha = 1;
  } else if (g.pattern === "metal_grid") {
    ctx.fillStyle = g.primary;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = g.accent;
    ctx.globalAlpha = 0.2;
    ctx.lineWidth = 2;
    for (let i = 0; i <= w; i += 64) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(w, i); ctx.stroke();
    }
    ctx.fillStyle = g.accent;
    ctx.globalAlpha = 0.28;
    for (let y = 12; y < h; y += 64) {
      for (let x = 12; x < w; x += 64) {
        ctx.fillRect(x, y, 4, 4);
        ctx.fillRect(x + 40, y + 40, 4, 4);
      }
    }
    ctx.globalAlpha = 1;
  } else if (g.pattern === "asphalt") {
    for (let y = 0; y < h; y += 16) {
      for (let x = 0; x < w; x += 16) {
        ctx.fillStyle = (x * 3 + y * 5) % 32 === 0 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.1)";
        ctx.fillRect(x, y, 8, 8);
      }
    }
    ctx.fillStyle = g.accent;
    ctx.fillRect(w * 0.48, 12, 8, 56);
    ctx.fillRect(w * 0.48, 130, 8, 56);
  } else if (g.pattern === "cobble" || g.pattern === "stone") {
    // Lajas de piedra erosionada irregulares con mortero natural (adiós cuadrados perfectos)
    ctx.fillStyle = "#1F2937";
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 32) {
      const off = ((y / 32) % 2) * 24;
      for (let x = -24; x < w + 24; x += 48) {
        const j = ((x * 7 + y * 13) % 11) - 5;
        ctx.fillStyle = (x + y) % 96 === 0 ? g.primary : g.secondary;
        ctx.globalAlpha = 0.86;
        ctx.fillRect(x + off + 3, y + 3, 42 + j * 0.4, 26);
        ctx.fillStyle = "rgba(255,255,255,0.08)";
        ctx.fillRect(x + off + 5, y + 5, 36, 4);
      }
    }
    for (let i = 0; i < 220; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.1)";
      ctx.fillRect((i * 53) % w, (i * 97) % h, 5, 4);
    }
    ctx.globalAlpha = 1;
  } else if (g.pattern === "sand") {
    for (let y = 0; y < h; y += 10) {
      ctx.fillStyle = (y / 10) % 2 === 0 ? g.secondary : g.accent;
      ctx.globalAlpha = 0.48;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 16) {
        const wy = y + Math.sin(x * 0.09 + y * 0.15) * 4;
        if (x === 0) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.lineWidth = 4;
      ctx.strokeStyle = (y / 10) % 2 === 0 ? g.secondary : "#92400E";
      ctx.stroke();
    }
    for (let i = 0; i < 240; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? "#78350F" : "#FEF3C7";
      ctx.globalAlpha = 0.35;
      ctx.fillRect((i * 53) % w, (i * 97) % h, 4, 4);
    }
    ctx.globalAlpha = 1;
  } else if (g.pattern === "water_waves") {
    ctx.fillStyle = g.primary;
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 18) {
      ctx.strokeStyle = y % 36 === 0 ? g.accent : g.secondary;
      ctx.globalAlpha = 0.52;
      ctx.lineWidth = 4;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 16) {
        const wy = y + Math.sin(x * 0.08 + y * 0.12) * 5;
        if (x === 0) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else if (g.pattern === "hull_plating" || g.pattern === "crystal_stone" || g.pattern === "ancient_moss" || g.pattern === "alien_regolith") {
    // Textura orgánica/arquitectónica sin tablero de ajedrez
    ctx.fillStyle = g.primary;
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 64) {
      for (let x = 0; x < w; x += 64) {
        const shade = ((x * 5 + y * 9) % 128) / 128;
        ctx.fillStyle = shade > 0.52 ? g.secondary : g.primary;
        ctx.globalAlpha = 0.28 + shade * 0.16;
        ctx.fillRect(x, y, 64, 64);
      }
    }
    ctx.globalAlpha = 0.12;
    ctx.strokeStyle = g.pattern === "hull_plating" ? g.accent : "#0F172A";
    ctx.lineWidth = 2;
    for (let i = 0; i <= w; i += 64) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(w, i); ctx.stroke();
    }
    for (let i = 0; i < 180; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? g.accent : "rgba(0,0,0,0.22)";
      ctx.globalAlpha = 0.08;
      ctx.fillRect((i * 43) % w, (i * 71) % h, 14, 6);
    }
    ctx.globalAlpha = 1;
  } else {
    // grass
    for (let i = 0; i < 180; i += 1) {
      const gx = (i * 47) % w;
      const gy = (i * 83) % h;
      ctx.fillStyle = i % 2 === 0 ? g.secondary : g.accent;
      ctx.globalAlpha = 0.3;
      ctx.fillRect(gx, gy, 6, 10);
    }
    ctx.globalAlpha = 1;
  }
}

/** Partículas atmosféricas deterministas (lluvia, nieve, chispas, luciérnagas, polvo, datos holográficos) */
const AtmosphereFX3D: React.FC<{ kind: WorldSpec["atmosphere"]; t: number }> = ({ kind, t }) => {
  if (!kind || kind === "none") return null;
  const count = kind === "rain" ? 42 : 24;
  const color =
    kind === "rain"
      ? "#93C5FD"
      : kind === "snow"
        ? "#F8FAFC"
        : kind === "sparks"
          ? "#FDE047"
          : kind === "fireflies"
            ? "#BEF264"
            : kind === "holo_data" || kind === "zero_g_dust"
              ? "#22D3EE"
              : "#FDE68A";

  return (
    <group>
      {Array.from({ length: count }, (_, i) => {
        const seedX = ((i * 37) % 100) / 100 - 0.5;
        const seedZ = ((i * 53) % 100) / 100;
        const x = seedX * 7.2 + Math.sin(t * 1.2 + i) * (kind === "rain" ? 0.04 : 0.35);
        const z = -3.8 + seedZ * 5.8;
        const fallSpeed = kind === "rain" ? 5.6 : kind === "snow" ? 1.1 : 0.65;
        const y =
          kind === "rain" || kind === "snow"
            ? 5.8 - ((t * fallSpeed + i * 0.61) % 5.6)
            : 0.5 + ((t * fallSpeed + i * 0.43) % 4.5);

        return (
          <mesh key={i} position={[x, y, z]}>
            {kind === "rain" ? (
              <boxGeometry args={[0.018, 0.34, 0.018]} />
            ) : kind === "holo_data" ? (
              <boxGeometry args={[0.06, 0.06, 0.06]} />
            ) : (
              <sphereGeometry args={[kind === "sparks" ? 0.045 : 0.055, 6, 6]} />
            )}
            <meshBasicMaterial color={color} transparent opacity={kind === "rain" ? 0.55 : 0.78} />
          </mesh>
        );
      })}
    </group>
  );
};

const WorldStructureMesh: React.FC<{
  st: WorldSpec["structures"][number];
  idx: number;
  t: number;
  winTex: THREE.CanvasTexture | null;
  stoneWallTex: THREE.CanvasTexture | null;
  roofTex: THREE.CanvasTexture | null;
  cottageTex: THREE.CanvasTexture | null;
  woodDoorTex: THREE.CanvasTexture | null;
  panelWallTex: THREE.CanvasTexture | null;
  rockTex: THREE.CanvasTexture | null;
}> = ({ st, idx, t, winTex, stoneWallTex, roofTex, cottageTex, woodDoorTex, panelWallTex, rockTex }) => {
  const [x, y, z] = st.pos;
  const [sx, sy, sz] = st.size;

  switch (st.kind) {
    case "tower":
      return (
        <mesh position={[x, y, z]} castShadow receiveShadow>
          <boxGeometry args={[sx, sy, sz]} />
          <meshStandardMaterial color="#FFFFFF" map={winTex ?? undefined} roughness={0.68} />
        </mesh>
      );
    case "keep_wall":
      return (
        <group position={[x, y, z]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[sx, sy, sz]} />
            <meshStandardMaterial color="#FFFFFF" map={stoneWallTex ?? undefined} roughness={0.86} />
          </mesh>
          {/* Almenas */}
          {Array.from({ length: 7 }, (_, i) => (
            <mesh key={i} position={[-sx * 0.42 + i * (sx * 0.14), sy * 0.5 + 0.32, 0]} castShadow>
              <boxGeometry args={[0.72, 0.64, sz * 0.96]} />
              <meshStandardMaterial color="#FFFFFF" map={stoneWallTex ?? undefined} roughness={0.86} />
            </mesh>
          ))}
          {/* Estandartes con cenefa dorada + antorchas encendidas */}
          {[-2.4, 2.4].map((bx, i) => (
            <group key={i} position={[bx, sy * 0.15, sz * 0.56]}>
              <mesh>
                <boxGeometry args={[0.74, 1.65, 0.06]} />
                <meshStandardMaterial color={st.accent || "#991B1B"} roughness={0.75} />
              </mesh>
              <mesh position={[0, 0.72, 0.04]}>
                <boxGeometry args={[0.84, 0.12, 0.06]} />
                <meshStandardMaterial color="#F59E0B" metalness={0.7} roughness={0.3} />
              </mesh>
              <mesh position={[0, -0.2, 0.04]}>
                <boxGeometry args={[0.24, 0.6, 0.05]} />
                <meshStandardMaterial color="#FACC15" metalness={0.5} roughness={0.35} />
              </mesh>
            </group>
          ))}
          {[-1.55, 1.55].map((tx, i) => (
            <group key={`tr-${i}`} position={[tx, 0.25, sz * 0.62]}>
              <mesh>
                <cylinderGeometry args={[0.045, 0.035, 0.52, 8]} />
                <meshStandardMaterial color="#44403C" metalness={0.6} roughness={0.4} />
              </mesh>
              <mesh position={[0, 0.36, 0]} scale={[1 + Math.sin(t * 11 + i) * 0.14, 1.1 + Math.cos(t * 9 + i) * 0.14, 1]}>
                <coneGeometry args={[0.14, 0.36, 8]} />
                <meshBasicMaterial color="#FB923C" />
              </mesh>
              <mesh position={[0, 0.31, 0]}>
                <sphereGeometry args={[0.075, 6, 6]} />
                <meshBasicMaterial color="#FEF08A" />
              </mesh>
            </group>
          ))}
        </group>
      );
    case "tower_round":
      return (
        <group position={[x, y, z]}>
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[sx * 0.58, sx * 0.66, sy, 14]} />
            <meshStandardMaterial color="#FFFFFF" map={stoneWallTex ?? undefined} roughness={0.86} />
          </mesh>
          <mesh position={[0, sy * 0.5 + 0.85, 0]} castShadow>
            <coneGeometry args={[sx * 0.78, 1.8, 14]} />
            <meshStandardMaterial color="#FFFFFF" map={roofTex ?? undefined} roughness={0.72} />
          </mesh>
          {/* Aspillera medieval */}
          <mesh position={[0, sy * 0.18, sx * 0.62]}>
            <boxGeometry args={[0.16, 0.78, 0.08]} />
            <meshStandardMaterial color="#0F172A" />
          </mesh>
        </group>
      );
    case "gate_arch":
      return (
        <group position={[x, y, z]}>
          <mesh castShadow>
            <boxGeometry args={[sx, sy, sz]} />
            <meshStandardMaterial color="#FFFFFF" map={woodDoorTex ?? undefined} roughness={0.82} />
          </mesh>
          {[-0.65, 0, 0.65].map((rx, i) => (
            <mesh key={i} position={[rx, 0, sz * 0.55]}>
              <boxGeometry args={[0.08, sy * 0.92, 0.08]} />
              <meshStandardMaterial color={st.accent || "#D97706"} metalness={0.7} roughness={0.35} />
            </mesh>
          ))}
          {[-0.6, 0.6].map((hy, i) => (
            <mesh key={`hb-${i}`} position={[0, hy, sz * 0.56]}>
              <boxGeometry args={[sx * 0.96, 0.1, 0.06]} />
              <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.35} />
            </mesh>
          ))}
        </group>
      );
    case "cottage":
      return (
        <group position={[x, y, z]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[sx, sy, sz]} />
            <meshStandardMaterial color="#FFFFFF" map={cottageTex ?? undefined} roughness={0.88} />
          </mesh>
          <mesh position={[0, sy * 0.5 + 0.75, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <coneGeometry args={[sx * 0.9, 1.55, 4]} />
            <meshStandardMaterial color="#FFFFFF" map={roofTex ?? undefined} roughness={0.8} />
          </mesh>
          {/* Chimenea */}
          <mesh position={[sx * 0.25, sy * 0.5 + 0.85, -0.25]} castShadow>
            <boxGeometry args={[0.38, 1.1, 0.38]} />
            <meshStandardMaterial color="#FFFFFF" map={stoneWallTex ?? undefined} roughness={0.9} />
          </mesh>
          <mesh position={[0, -0.35, sz * 0.52]}>
            <boxGeometry args={[0.65, 1.15, 0.08]} />
            <meshStandardMaterial color="#FFFFFF" map={woodDoorTex ?? undefined} roughness={0.82} />
          </mesh>
          <mesh position={[-sx * 0.26, 0.28, sz * 0.52]}>
            <planeGeometry args={[0.48, 0.48]} />
            <meshBasicMaterial color="#FDE68A" />
          </mesh>
          <mesh position={[sx * 0.26, 0.28, sz * 0.52]}>
            <planeGeometry args={[0.48, 0.48]} />
            <meshBasicMaterial color="#FDE68A" />
          </mesh>
        </group>
      );
    case "column":
      return (
        <mesh position={[x, y, z]} castShadow receiveShadow>
          <cylinderGeometry args={[sx * 0.45, sx * 0.52, sy, 12]} />
          <meshStandardMaterial color="#FFFFFF" map={stoneWallTex ?? undefined} roughness={0.72} />
        </mesh>
      );
    case "pediment":
      return (
        <mesh position={[x, y, z]} rotation={[0, 0, 0]} castShadow>
          <cylinderGeometry args={[0.1, sx * 0.58, sy, 3]} />
          <meshStandardMaterial color="#FFFFFF" map={stoneWallTex ?? undefined} roughness={0.78} />
        </mesh>
      );
    case "ecg_panel":
      return (
        <group position={[x, y, z]}>
          <mesh>
            <boxGeometry args={[sx, sy, sz]} />
            <meshStandardMaterial color={st.color} roughness={0.35} metalness={0.45} />
          </mesh>
          <mesh position={[0, Math.sin(t * 5 + idx) * 0.08, sz * 0.6]}>
            <boxGeometry args={[sx * 0.78, 0.06, 0.04]} />
            <meshBasicMaterial color={st.accent || "#22C55E"} />
          </mesh>
        </group>
      );
    case "chalkboard":
      return (
        <group position={[x, y, z]}>
          <mesh>
            <boxGeometry args={[sx, sy, sz]} />
            <meshStandardMaterial color={st.color} roughness={0.88} />
          </mesh>
          <mesh position={[0, -sy * 0.52, 0.08]}>
            <boxGeometry args={[sx + 0.25, 0.14, 0.2]} />
            <meshStandardMaterial color={st.accent || "#78350F"} roughness={0.78} />
          </mesh>
        </group>
      );
    case "machine_bay":
      return (
        <group position={[x, y, z]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[sx, sy, sz]} />
            <meshStandardMaterial color={st.color} metalness={0.55} roughness={0.38} />
          </mesh>
          <mesh position={[0, sy * 0.2, sz * 0.52]}>
            <boxGeometry args={[sx * 0.72, 0.35, 0.05]} />
            <meshBasicMaterial color={st.accent || "#22D3EE"} />
          </mesh>
        </group>
      );
    case "conveyor":
      return (
        <group position={[x, y, z]}>
          <mesh receiveShadow>
            <boxGeometry args={[sx, sy, sz]} />
            <meshStandardMaterial color={st.color} roughness={0.6} />
          </mesh>
          {Array.from({ length: 5 }, (_, i) => {
            const cx = -sx * 0.45 + (((t * 1.4 + i * 1.7) % sx) * 0.9);
            return (
              <mesh key={i} position={[cx, 0.28, 0]}>
                <boxGeometry args={[0.38, 0.22, 0.38]} />
                <meshStandardMaterial color={st.accent || "#0EA5E9"} emissive={st.accent || "#0EA5E9"} emissiveIntensity={0.25} />
              </mesh>
            );
          })}
        </group>
      );
    case "pine":
      return (
        <group position={[x, y, z]} rotation={[0, 0, Math.sin(t * 1.4 + idx) * 0.025]}>
          <mesh position={[0, 0.75, 0]} castShadow>
            <cylinderGeometry args={[0.14, 0.2, 1.5, 8]} />
            <meshStandardMaterial color={st.accent || "#78350F"} roughness={0.9} />
          </mesh>
          <mesh position={[0, 2.2, 0]} castShadow>
            <coneGeometry args={[sx * 0.95, sy * 0.65, 10]} />
            <meshStandardMaterial color={st.color} roughness={0.86} />
          </mesh>
          <mesh position={[0, 3.1, 0]}>
            <coneGeometry args={[sx * 0.72, sy * 0.48, 10]} />
            <meshStandardMaterial color={st.color} roughness={0.84} />
          </mesh>
        </group>
      );
    case "peak": {
      const hasSnowCap = st.accent === "#F8FAFC" || st.accent === "#E2E8F0";
      const mainRockColor = hasSnowCap ? "#6E8299" : "#586E87";
      const sideRockColor = hasSnowCap ? "#5A6D84" : "#465B73";
      return (
        <group position={[x, y - sy * 0.28, z]}>
          {/* Masa rocosa principal multifaceta con tonalidad mineral legible */}
          <mesh scale={[sx * 0.42, sy * 0.52, sx * 0.36]} castShadow receiveShadow>
            <dodecahedronGeometry args={[1, 1]} />
            <meshStandardMaterial color={mainRockColor} map={rockTex ?? undefined} flatShading roughness={0.9} />
          </mesh>
          {/* Peñasco lateral asimétrico */}
          <mesh position={[sx * 0.26, -sy * 0.12, 0.28]} scale={[sx * 0.24, sy * 0.28, sx * 0.22]} castShadow receiveShadow>
            <dodecahedronGeometry args={[1, 0]} />
            <meshStandardMaterial color={sideRockColor} map={rockTex ?? undefined} flatShading roughness={0.92} />
          </mesh>
          {/* Cresta rocosa y cumbre nevada solo en montañas alpinas reales */}
          {hasSnowCap && (
            <>
              <mesh position={[0, sy * 0.22, 0.04]} scale={[sx * 0.3, sy * 0.16, sx * 0.26]}>
                <dodecahedronGeometry args={[1, 0]} />
                <meshStandardMaterial color="#8FA3B8" flatShading roughness={0.82} />
              </mesh>
              <mesh position={[0, sy * 0.34, 0]} scale={[sx * 0.22, sy * 0.19, sx * 0.2]}>
                <dodecahedronGeometry args={[1, 0]} />
                <meshStandardMaterial color="#F8FAFC" flatShading roughness={0.58} />
              </mesh>
            </>
          )}
        </group>
      );
    }
    case "dune":
      return (
        <mesh position={[x, y, z]} scale={[1, 0.42, 0.85]} receiveShadow>
          <sphereGeometry args={[sx * 0.55, 16, 12]} />
          <meshStandardMaterial color="#FFFFFF" map={rockTex ?? undefined} roughness={0.95} />
        </mesh>
      );
    case "cactus":
      return (
        <group position={[x, sy * 0.5, z]}>
          <mesh castShadow>
            <capsuleGeometry args={[0.16, sy * 0.75, 6, 10]} />
            <meshStandardMaterial color={st.color} roughness={0.82} />
          </mesh>
          <mesh position={[0.28, 0.25, 0]} rotation={[0, 0, -0.7]}>
            <capsuleGeometry args={[0.09, 0.5, 6, 8]} />
            <meshStandardMaterial color={st.color} roughness={0.82} />
          </mesh>
        </group>
      );
    case "window_frame":
      return (
        <group position={[x, y, z]}>
          <mesh>
            <boxGeometry args={[sx, sy, sz]} />
            <meshStandardMaterial color={st.color} roughness={0.72} />
          </mesh>
          <mesh position={[0, 0, sz * 0.55]}>
            <planeGeometry args={[sx * 0.82, sy * 0.78]} />
            <meshBasicMaterial color={st.accent || "#38BDF8"} />
          </mesh>
        </group>
      );
    case "holo_screen":
      return (
        <group position={[x, y, z]}>
          <mesh>
            <boxGeometry args={[sx, sy, sz]} />
            <meshStandardMaterial color={st.color} roughness={0.28} metalness={0.6} />
          </mesh>
          <mesh position={[0, Math.sin(t * 2.5) * 0.04, sz * 0.58]}>
            <planeGeometry args={[sx * 0.9, sy * 0.82]} />
            <meshBasicMaterial color={st.accent || "#22D3EE"} transparent opacity={0.34} />
          </mesh>
          {/* Barras y nodos holográficos internos para lectura técnica real */}
          {[-1.5, -0.75, 0, 0.75, 1.5].map((bx, i) => (
            <mesh key={i} position={[bx, -0.4 + ((i + 1) % 3) * 0.26, sz * 0.65]}>
              <boxGeometry args={[0.28, 0.45 + ((i + 1) % 3) * 0.36, 0.03]} />
              <meshBasicMaterial color={i % 2 === 0 ? "#38BDF8" : "#FACC15"} />
            </mesh>
          ))}
          {[-0.45, 0, 0.45].map((ly, i) => (
            <mesh key={`hl-${i}`} position={[0, ly, sz * 0.63]}>
              <boxGeometry args={[sx * 0.86, 0.045, 0.02]} />
              <meshBasicMaterial color="#0EA5E9" transparent opacity={0.75} />
            </mesh>
          ))}
        </group>
      );
    case "cryo_tube":
      return (
        <mesh position={[x, y, z]}>
          <cylinderGeometry args={[sx * 0.5, sx * 0.5, sy, 14]} />
          <meshStandardMaterial color={st.color} emissive={st.color} emissiveIntensity={0.42} transparent opacity={0.72} roughness={0.2} />
        </mesh>
      );
    case "spire":
      return (
        <group position={[x, y, z]}>
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[sx * 0.25, sx * 0.62, sy, 8]} />
            <meshStandardMaterial color={st.color} metalness={0.62} roughness={0.34} />
          </mesh>
          <mesh position={[0, sy * 0.22, sx * 0.42]}>
            <boxGeometry args={[0.14, sy * 0.5, 0.06]} />
            <meshBasicMaterial color={st.accent || "#22D3EE"} />
          </mesh>
        </group>
      );
    case "energy_ring":
    case "space_ring_dock":
      return (
        <mesh position={[x, y, z]} rotation={[0, t * 0.35, t * 0.2]}>
          <torusGeometry args={[sx * 0.5, st.kind === "space_ring_dock" ? 0.2 : 0.14, 10, 32]} />
          <meshStandardMaterial color={st.color || st.accent || "#22D3EE"} emissive={st.accent || "#38BDF8"} emissiveIntensity={0.55} metalness={0.6} roughness={0.28} />
        </mesh>
      );
    case "monumental_gate":
    case "ruined_arch":
      return (
        <group position={[x, y, z]}>
          <mesh position={[-sx * 0.38, 0, 0]} castShadow receiveShadow>
            <boxGeometry args={[sx * 0.24, sy, sz]} />
            <meshStandardMaterial color={st.color} map={stoneWallTex ?? undefined} roughness={0.86} />
          </mesh>
          <mesh position={[sx * 0.38, 0, 0]} castShadow receiveShadow>
            <boxGeometry args={[sx * 0.24, sy, sz]} />
            <meshStandardMaterial color={st.color} map={stoneWallTex ?? undefined} roughness={0.86} />
          </mesh>
          <mesh position={[0, sy * 0.42, 0]} castShadow>
            <boxGeometry args={[sx * 1.08, sy * 0.2, sz * 1.1]} />
            <meshStandardMaterial color={st.color} map={stoneWallTex ?? undefined} roughness={0.86} />
          </mesh>
          {/* Dintel tallado con piedra clave — sin aro amarillo flotante */}
          {st.kind === "monumental_gate" ? (
            <mesh position={[0, sy * 0.42, sz * 0.14]} castShadow>
              <octahedronGeometry args={[sx * 0.09]} />
              <meshStandardMaterial color={st.accent || "#2DD4BF"} emissive={st.accent || "#2DD4BF"} emissiveIntensity={0.38} roughness={0.28} />
            </mesh>
          ) : null}
        </group>
      );
    case "ancient_step_pyramid":
      return (
        <group position={[x, y - sy * 0.5, z]}>
          {[0, 1, 2, 3].map((step) => {
            const frac = 1 - step * 0.22;
            const sh = sy * 0.24;
            return (
              <mesh key={step} position={[0, step * sh + sh * 0.5, 0]} castShadow receiveShadow>
                <boxGeometry args={[sx * frac, sh, sz * frac]} />
                <meshStandardMaterial color={step % 2 === 0 ? st.color : st.accent} map={stoneWallTex ?? undefined} roughness={0.88} />
              </mesh>
            );
          })}
        </group>
      );
    case "observation_viewport":
      return (
        <group position={[x, y, z]}>
          <mesh>
            <boxGeometry args={[sx, sy, sz]} />
            <meshStandardMaterial color={st.color} metalness={0.72} roughness={0.32} />
          </mesh>
          <mesh position={[0, 0.15, sz * 0.55]}>
            <boxGeometry args={[sx * 0.72, sy * 0.56, 0.08]} />
            <meshBasicMaterial color="#020617" />
          </mesh>
          <mesh position={[0, -sy * 0.18, sz * 0.58]}>
            <sphereGeometry args={[1.35, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
            <meshStandardMaterial color="#0284C7" emissive="#0369A1" emissiveIntensity={0.45} roughness={0.4} />
          </mesh>
        </group>
      );
    case "alien_crater_spire":
      return (
        <group position={[x, y, z]}>
          <mesh castShadow receiveShadow>
            <coneGeometry args={[sx * 0.52, sy, 7]} />
            <meshStandardMaterial color={st.color} roughness={0.75} metalness={0.18} />
          </mesh>
          <mesh position={[0, sy * 0.28, 0]}>
            <octahedronGeometry args={[sx * 0.24]} />
            <meshStandardMaterial color={st.accent || "#22D3EE"} emissive={st.accent || "#22D3EE"} emissiveIntensity={0.65} />
          </mesh>
        </group>
      );
    case "ocean_lighthouse_pier":
      return (
        <group position={[x, y, z]}>
          {/* Base de muelle/roca en el agua */}
          <mesh position={[0, -sy * 0.44, 0]} scale={[1.3, 0.48, 1.3]} receiveShadow>
            <dodecahedronGeometry args={[sx * 0.85, 1]} />
            <meshStandardMaterial color="#1E293B" flatShading roughness={0.94} />
          </mesh>
          {/* Torre cónica blanca con 2 franjas rojas náuticas */}
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[sx * 0.3, sx * 0.5, sy, 18]} />
            <meshStandardMaterial color="#F1F5F9" roughness={0.62} />
          </mesh>
          <mesh position={[0, -sy * 0.16, 0]}>
            <cylinderGeometry args={[sx * 0.43, sx * 0.48, sy * 0.2, 18]} />
            <meshStandardMaterial color="#B91C1C" roughness={0.58} />
          </mesh>
          <mesh position={[0, sy * 0.18, 0]}>
            <cylinderGeometry args={[sx * 0.34, sx * 0.38, sy * 0.18, 18]} />
            <meshStandardMaterial color="#B91C1C" roughness={0.58} />
          </mesh>
          {/* Galería superior y cúpula roja */}
          <mesh position={[0, sy * 0.44, 0]}>
            <cylinderGeometry args={[sx * 0.42, sx * 0.42, sy * 0.05, 18]} />
            <meshStandardMaterial color="#0F172A" metalness={0.6} roughness={0.4} />
          </mesh>
          <mesh position={[0, sy * 0.54, 0]}>
            <cylinderGeometry args={[sx * 0.24, sx * 0.24, sy * 0.16, 16]} />
            <meshBasicMaterial color="#FEF08A" />
          </mesh>
          <mesh position={[0, sy * 0.65, 0]}>
            <coneGeometry args={[sx * 0.28, sy * 0.14, 16]} />
            <meshStandardMaterial color="#991B1B" roughness={0.5} />
          </mesh>
          {/* Haz luminoso Fresnel rotatorio */}
          <group position={[0, sy * 0.54, 0]} rotation={[0, t * 0.9, 0]}>
            <mesh position={[0, -0.15, 2.8]} rotation={[-Math.PI / 2 - 0.05, 0, 0]}>
              <coneGeometry args={[0.92, 5.6, 20, 1, true]} />
              <meshBasicMaterial color="#FEF08A" transparent opacity={0.22} side={THREE.DoubleSide} depthWrite={false} />
            </mesh>
          </group>
        </group>
      );
    case "floating_crystal_island":
      return (
        <group position={[x, y + Math.sin(t * 1.4 + idx) * 0.22, z]}>
          <mesh castShadow>
            <coneGeometry args={[sx * 0.58, sy * 0.75, 7]} />
            <meshStandardMaterial color={st.color} roughness={0.7} />
          </mesh>
          <mesh position={[0, sy * 0.45, 0]} rotation={[0, t * 0.6, 0]}>
            <octahedronGeometry args={[sx * 0.3]} />
            <meshStandardMaterial color={st.accent || "#67E8F9"} emissive={st.accent || "#67E8F9"} emissiveIntensity={0.6} roughness={0.2} />
          </mesh>
        </group>
      );
    case "bioluminescent_tree":
      return (
        <group position={[x, y, z]}>
          <mesh position={[0, sy * 0.42, 0]} castShadow>
            <cylinderGeometry args={[0.16, 0.28, sy * 0.84, 8]} />
            <meshStandardMaterial color="#312E81" roughness={0.85} />
          </mesh>
          <mesh position={[0, sy * 0.88, 0]}>
            <sphereGeometry args={[sx * 0.65, 14, 12]} />
            <meshStandardMaterial color={st.color} emissive={st.accent || "#67E8F9"} emissiveIntensity={0.45} roughness={0.45} />
          </mesh>
        </group>
      );
    case "door_double":
    case "shelf":
    case "counter":
    case "temple_base":
      return (
        <mesh position={[x, y, z]} castShadow receiveShadow>
          <boxGeometry args={[sx, sy, sz]} />
          <meshStandardMaterial color="#FFFFFF" map={woodDoorTex ?? undefined} roughness={0.78} />
        </mesh>
      );
    case "back_wall":
    default:
      return (
        <mesh position={[x, y, z]} castShadow receiveShadow>
          <boxGeometry args={[sx, sy, sz]} />
          <meshStandardMaterial color="#FFFFFF" map={panelWallTex ?? undefined} roughness={0.76} />
        </mesh>
      );
  }
};

export const ProceduralWorld3D: React.FC<{
  backgroundId: string;
  worldSpec?: WorldSpec | null;
  t: number;
  crowdCount?: number;
  children?: React.ReactNode;
}> = ({ backgroundId, worldSpec, t, crowdCount, children }) => {
  const spec = useMemo<WorldSpec>(() => {
    if (worldSpec && worldSpec.archetype) return worldSpec;
    const arch = backgroundId.replace(/^stage3d_world_/, "");
    return generateWorldSpec({ archetype: arch, seed: 42, crowdCount: crowdCount ?? 0 }) as unknown as WorldSpec;
  }, [worldSpec, backgroundId, crowdCount]);

  const groundTex = useTex(
    `world-ground-${spec.archetype}-${spec.ground.pattern}-${spec.ground.primary}`,
    256,
    256,
    (ctx, w, h) => paintGroundPattern(ctx, w, h, spec.ground),
    true
  );
  if (groundTex) {
    groundTex.repeat.set(7, 7);
  }

  const winTex = useTex(
    `world-win-${spec.palette.primary}-${spec.palette.accent}`,
    128,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = spec.palette.primary;
      ctx.fillRect(0, 0, w, h);
      for (let y = 12; y < h - 12; y += 26) {
        for (let x = 14; x < w - 14; x += 28) {
          const lit = (x * 7 + y * 13) % 5 !== 0;
          ctx.fillStyle = lit ? spec.palette.accent : "#0F172A";
          ctx.fillRect(x, y, 16, 16);
        }
      }
    }
  );

  const stoneWallTex = useTex(
    `world-stone-wall-${spec.palette.primary}`,
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = spec.palette.primary;
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 24) {
        const off = ((y / 24) % 2) * 22;
        for (let x = -22; x < w + 22; x += 44) {
          const tone = (x * 3 + y * 7) % 3;
          ctx.fillStyle = tone === 0 ? "rgba(255,255,255,0.18)" : tone === 1 ? "rgba(0,0,0,0.16)" : "rgba(120,100,80,0.12)";
          ctx.fillRect(x + off + 2, y + 2, 40, 20);
          ctx.strokeStyle = "rgba(30,24,20,0.52)";
          ctx.lineWidth = 2;
          ctx.strokeRect(x + off + 1, y + 1, 42, 22);
        }
      }
    },
    true
  );

  const roofTex = useTex(
    `world-roof-${spec.palette.secondary}-${spec.palette.accent}`,
    128,
    128,
    (ctx, w, h) => {
      ctx.fillStyle = spec.palette.accent;
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 14) {
        const off = ((y / 14) % 2) * 10;
        for (let x = -10; x < w + 10; x += 20) {
          ctx.fillStyle = (x + y) % 28 === 0 ? "rgba(255,255,255,0.18)" : "rgba(0,0,0,0.2)";
          ctx.fillRect(x + off + 1, y + 1, 18, 12);
        }
      }
    },
    true
  );

  const cottageTex = useTex(
    `world-cottage-${spec.palette.primary}-${spec.palette.trim}`,
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = spec.palette.primary;
      ctx.fillRect(0, 0, w, h);
      // Entramado de madera medieval
      ctx.fillStyle = spec.palette.trim || "#78350F";
      for (let y = 0; y < h; y += 64) ctx.fillRect(0, y, w, 14);
      for (let x = 0; x < w; x += 64) ctx.fillRect(x, 0, 14, h);
      ctx.strokeStyle = spec.palette.trim || "#78350F";
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(w, h);
      ctx.moveTo(w, 0);
      ctx.lineTo(0, h);
      ctx.stroke();
    }
  );

  const woodDoorTex = useTex(
    `world-wood-door-${spec.palette.trim}`,
    128,
    128,
    (ctx, w, h) => {
      ctx.fillStyle = "#5C3317";
      ctx.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 18) {
        ctx.fillStyle = (x / 18) % 2 === 0 ? "#6B3A1E" : "#4A2711";
        ctx.fillRect(x, 0, 16, h);
        ctx.fillStyle = "#2A1508";
        ctx.fillRect(x + 16, 0, 2, h);
      }
    }
  );

  const panelWallTex = useTex(
    `world-panel-wall-${spec.archetype}-${spec.palette.primary}-${spec.palette.accent}`,
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = spec.palette.primary;
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 32) {
        ctx.fillStyle = (y / 32) % 2 === 0 ? "rgba(255,255,255,0.09)" : "rgba(0,0,0,0.09)";
        ctx.fillRect(0, y, w, 28);
        ctx.fillStyle = spec.palette.secondary;
        ctx.globalAlpha = 0.35;
        ctx.fillRect(0, y + 28, w, 4);
        ctx.globalAlpha = 1;
      }
      for (let x = 0; x < w; x += 64) {
        ctx.fillStyle = spec.palette.accent;
        ctx.globalAlpha = 0.25;
        ctx.fillRect(x, 0, 6, h);
        ctx.globalAlpha = 1;
      }
      // Franja de acento horizontal (moldura / zócalo arquitectónico)
      ctx.fillStyle = spec.palette.secondary;
      ctx.fillRect(0, h * 0.54, w, 14);
      ctx.fillStyle = spec.palette.accent;
      ctx.fillRect(0, h * 0.54 + 14, w, 6);
    },
    true
  );

  const rockTex = useTex(
    "world-rock-organic-neutral-v4",
    256,
    256,
    (ctx, w, h) => {
      // Base mineral gris-piedra clara neutra para no oscurecer al cuadrado al multiplicar por st.color
      ctx.fillStyle = "#DCE3EE";
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 90; i += 1) {
        const px = (i * 59) % w;
        const py = (i * 83) % h;
        const pw = 18 + (i % 5) * 11;
        const ph = 14 + (i % 4) * 9;
        ctx.fillStyle = i % 3 === 0 ? "rgba(255,255,255,0.22)" : "rgba(100,116,139,0.22)";
        ctx.fillRect(px, py, pw, ph);
      }
      ctx.strokeStyle = "rgba(71,85,105,0.26)";
      ctx.lineWidth = 2;
      for (let i = 0; i < 24; i += 1) {
        const sx = (i * 47) % w;
        const sy = (i * 67) % h;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + ((i * 19) % 34) - 12, sy + 16 + (i % 18));
        ctx.stroke();
      }
    }
  );

  // Jamás flotar peatones sobre agua abierta
  const effCrowd = spec.ground.pattern === "water_waves" ? 0 : Math.max(0, Number(crowdCount ?? spec.crowdCount ?? 0));

  return (
    <>
      <SkyDome3D
        top={spec.sky.top}
        mid={spec.sky.mid}
        horizon={spec.sky.horizon}
        stars={spec.sky.stars}
        clouds={spec.sky.clouds}
      />
      <fog attach="fog" args={[spec.fog.color, spec.fog.near, spec.fog.far]} />
      <hemisphereLight args={[spec.lighting.hemiSky, spec.lighting.hemiGround, spec.lighting.hemiIntensity]} />
      <directionalLight
        position={spec.lighting.keyPos}
        intensity={spec.lighting.keyIntensity}
        color={spec.lighting.keyColor}
        castShadow
        shadow-mapSize={[512, 512]}
        shadow-bias={-0.0006}
        shadow-normalBias={0.045}
      />
      <directionalLight
        position={[-5, 5, -6]}
        intensity={spec.lighting.rimIntensity}
        color={spec.lighting.rimColor}
      />

      {spec.ground.pattern === "water_waves" ? (
        <CinematicWater3D
          position={[0, 0, 0]}
          width={52}
          depth={52}
          t={t}
          deepColor={spec.ground.primary}
          shallowColor={spec.ground.secondary}
          skyTop={spec.sky.top}
          skyHorizon={spec.sky.horizon}
          opacity={0.96}
        />
      ) : (
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[52, 52]} />
          <meshStandardMaterial
            color="#FFFFFF"
            map={groundTex ?? undefined}
            roughnessMap={
              getUniversalPbrMaps(
                spec.ground.pattern === "asphalt"
                  ? "wet_asphalt"
                  : spec.ground.pattern === "wood"
                    ? "weathered_wood"
                    : "earth_terrain",
                spec.ground.primary
              )?.roughnessMap ?? undefined
            }
            bumpMap={
              getUniversalPbrMaps(
                spec.ground.pattern === "asphalt"
                  ? "wet_asphalt"
                  : spec.ground.pattern === "wood"
                    ? "weathered_wood"
                    : "earth_terrain",
                spec.ground.primary
              )?.bumpMap ?? undefined
            }
            bumpScale={0.03}
            roughness={spec.ground.roughness}
            metalness={spec.ground.metalness ?? 0.04}
          />
        </mesh>
      )}

      {spec.structures.map((st, idx) => (
        <WorldStructureMesh
          key={`${st.kind}-${idx}`}
          st={st}
          idx={idx}
          t={t}
          winTex={winTex}
          stoneWallTex={stoneWallTex}
          roofTex={roofTex}
          cottageTex={cottageTex}
          woodDoorTex={woodDoorTex}
          panelWallTex={panelWallTex}
          rockTex={rockTex}
        />
      ))}

      <AtmosphereFX3D kind={spec.atmosphere} t={t} />

      {effCrowd > 0 ? (
        <InstancedCrowd3D
          count={Math.min(18, effCrowd)}
          t={t}
          garmentColor={spec.palette.accent}
          secondaryColor={spec.palette.secondary}
          zStart={-2.55}
        />
      ) : null}

      <group position={[0, 0, spec.childrenOffsetZ]}>{children}</group>
    </>
  );
};
