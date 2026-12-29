import React, { useMemo } from "react";
import * as THREE from "three";
import type { SceneCharacter } from "../../types/video";
import { ModularActor3D } from "../three/ModularActor3D";
import stageColliders from "./stageColliders.json";
import { Brazier3D, LivingExtra3D, PalmTree3D, SkyDome3D, useTex } from "./shared";

const PYRAMID_CFG = stageColliders.sets.stage3d_egypt_pyramid_site;
const QUARRY_CFG = stageColliders.sets.stage3d_egypt_quarry_workshop;
const PALACE_CFG = stageColliders.sets.stage3d_egypt_palace_hall;

/**
 * 1. Gran Pirámide de Guiza (v5.1 — pirámide y rampa leídas de stageColliders.json:
 *    pirámide en z=-9.6 y rampa en z=-4.3 para CERO clipping con actores en primer plano).
 */
export const EgyptPyramidSite3D: React.FC<{
  t: number;
  progress: number;
  crowdCount?: number;
  children?: React.ReactNode;
}> = ({ t, progress, crowdCount = 12, children }) => {
  const stoneTex = useTex("egypt-site-stone-v3", 256, 256, (ctx, w, h) => {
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
        ctx.fillStyle = (x + y) % 40 === 0 ? "rgba(255,243,199,0.12)" : "rgba(120,72,22,0.08)";
        ctx.fillRect(x, y, 36, 20);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 20);
        ctx.stroke();
      }
    }
  });
  const sandTex = useTex("egypt-sand-floor-v3", 256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#DFB362";
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) {
      ctx.fillStyle = y % 32 === 0 ? "rgba(180,120,40,0.16)" : "rgba(255,240,180,0.14)";
      ctx.fillRect(0, y, w, 6);
    }
    for (let i = 0; i < 120; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? "rgba(120,72,22,0.22)" : "rgba(255,250,220,0.2)";
      ctx.fillRect((i * 47) % w, (i * 83) % h, 5, 3);
    }
  });
  if (sandTex) {
    sandTex.wrapS = THREE.RepeatWrapping;
    sandTex.wrapT = THREE.RepeatWrapping;
    sandTex.repeat.set(8, 8);
  }

  const [pyrX, , pyrZ] = PYRAMID_CFG.pyramidPos as [number, number, number];
  const [rampX, rampY, rampZ] = PYRAMID_CFG.rampPos as [number, number, number];
  const extraCount = Math.max(8, Math.min(14, crowdCount));
  const blockSlide = (progress * 1.4 + ((t * 0.14) % 0.6)) % 1.8;
  const dust = Array.from({ length: 18 }, (_, i) => [
    ((i * 1.7) % 8) - 4,
    0.45 + ((t * 0.8 + i * 0.4) % 3.4),
    -1.6 - (i % 4) * 0.85,
  ] as [number, number, number]);

  return (
    <>
      <SkyDome3D top="#1D4ED8" mid="#60A5FA" horizon="#FDE68A" clouds />
      <fog attach="fog" args={["#FDE68A", 16, 40]} />
      <hemisphereLight args={["#DBEAFE", "#B45309", 0.74]} />
      <directionalLight
        position={[7, 11, 6]}
        intensity={2.0}
        color="#FFFBEB"
        castShadow
        shadow-mapSize={[512, 512]}
        shadow-bias={-0.0006}
        shadow-normalBias={0.045}
      />
      <mesh position={[-3.6, 7.2, -16]}>
        <sphereGeometry args={[1.2, 16, 16]} />
        <meshBasicMaterial color="#FEF08A" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[52, 52]} />
        <meshStandardMaterial color="#FFFFFF" map={sandTex ?? undefined} roughness={0.95} />
      </mesh>
      <mesh position={[6.5, 0.4, -13.5]} scale={[4.2, 1.0, 1.5]}>
        <sphereGeometry args={[2.2, 16, 12]} />
        <meshStandardMaterial color="#C89B54" roughness={0.96} />
      </mesh>

      {/* Gran Pirámide monumental (posiciones derivadas de stageColliders.json) */}
      {[0, 1, 2, 3, 4, 5, 6].map((tier) => (
        <mesh
          key={tier}
          position={[pyrX, 0.48 + tier * 0.94, pyrZ]}
          rotation={[0, Math.PI / 4, 0]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[PYRAMID_CFG.pyramidBaseSize - tier * 1.1, 0.96, PYRAMID_CFG.pyramidBaseSize - tier * 1.1]} />
          <meshStandardMaterial color="#FFFFFF" map={stoneTex ?? undefined} roughness={0.88} />
        </mesh>
      ))}
      <mesh position={[pyrX, 6.95, pyrZ]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[0.72, 0.95, 4]} />
        <meshStandardMaterial color="#F59E0B" metalness={0.62} roughness={0.28} />
      </mesh>

      {/* Rampa de construcción retrasada en z=-4.3 (cero colisión con actores en primer plano) */}
      <mesh position={[rampX, rampY, rampZ]} rotation={[0.38, -0.35, 0]} receiveShadow castShadow>
        <boxGeometry args={[2.1, 0.42, 4.9]} />
        <meshStandardMaterial color="#C89B54" roughness={0.95} />
      </mesh>
      <group
        position={[rampX + 0.25 - blockSlide * 0.3, rampY + 0.22 + blockSlide * 0.46, rampZ + 1.2 - blockSlide * 1.0]}
        rotation={[0.38, -0.35, 0]}
      >
        <mesh position={[0, -0.32, 0]} castShadow>
          <boxGeometry args={[1.3, 0.14, 1.0]} />
          <meshStandardMaterial color="#78350F" roughness={0.86} />
        </mesh>
        <mesh castShadow>
          <boxGeometry args={[1.1, 0.68, 0.84]} />
          <meshStandardMaterial color="#B58947" roughness={0.9} />
        </mesh>
      </group>

      {/* Multitud viva de extras egipcios centrada (cero recorte lateral) */}
      {Array.from({ length: extraCount }, (_, i) => {
        const cols = 6;
        const row = Math.floor(i / cols);
        const col = i % cols;
        return (
          <LivingExtra3D
            key={i}
            position={[-1.55 + col * 0.62, 0, -2.55 - row * 0.9]}
            rotationY={Math.PI * 0.34}
            t={t}
            phase={i * 0.62}
            skin={i % 3 === 0 ? "#9A6230" : i % 3 === 1 ? "#C68642" : "#8D5524"}
            task="haul"
            scale={0.54}
          />
        );
      })}
      {/* Cuerdas bajas sobre la arena/rodillos (y=0.08, z=-2.15, cero cruce con torso/cuello en perspectiva) */}
      {[-0.18, 0.18].map((off, i) => (
        <mesh key={i} position={[0.05, 0.08, -2.15 + off]} rotation={[0, -0.18, Math.PI / 2]}>
          <cylinderGeometry args={[0.032, 0.032, 3.6, 6]} />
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
      <group position={[0, 0, PYRAMID_CFG.childrenOffsetZ]}>{children}</group>
    </>
  );
};

/** 2. Cantera egipcia en 3 planos con 5 trabajadores modulares vivos al fondo */
export const EgyptQuarryWorkshop3D: React.FC<{ t: number; children?: React.ReactNode }> = ({ t, children }) => {
  const sandTex = useTex("quarry-sand-v3", 256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#DCBC7F";
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) {
      ctx.fillStyle = y % 32 === 0 ? "rgba(180,120,40,0.18)" : "rgba(255,240,180,0.14)";
      ctx.fillRect(0, y, w, 6);
    }
    for (let i = 0; i < 160; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? "rgba(120,72,22,0.28)" : "rgba(255,245,200,0.22)";
      ctx.fillRect((i * 41) % w, (i * 67) % h, 4, 3);
    }
  });
  if (sandTex) {
    sandTex.wrapS = THREE.RepeatWrapping;
    sandTex.wrapT = THREE.RepeatWrapping;
    sandTex.repeat.set(6, 6);
  }
  const rockTex = useTex("quarry-rock-v3", 256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#C69C53";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(88, 52, 16, 0.58)";
    ctx.lineWidth = 3;
    for (let y = 0; y < h; y += 22) {
      ctx.fillStyle = (y / 22) % 2 === 0 ? "#D4A359" : "#BA8E45";
      ctx.fillRect(0, y, w, 20);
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

  const bgWorkers = useMemo<Array<{ char: SceneCharacter; pos: [number, number, number] }>>(
    () => [
      {
        char: {
          id: "bg_w1", x: 50, y: 0, scale: 0.68, pose: "walking", expression: "neutral",
          outfit: "egyptian_worker", outfit_color: "#E8D7B0", skin_tone: "#A66A38", hair_color: "#1F1612",
          accessory: "none", body_type: "muscular", action_name: "walk", action_phase: 0.2, facing_deg: 90,
        },
        pos: [-1.55, 0, -2.95],
      },
      {
        char: {
          id: "bg_w2", x: 50, y: 0, scale: 0.66, pose: "walking", expression: "neutral",
          outfit: "egyptian_worker", outfit_color: "#D9B98B", skin_tone: "#8D5524", hair_color: "#1F1612",
          accessory: "none", body_type: "slim", gender: "female", action_name: "walk", action_phase: 0.75, facing_deg: -90,
        },
        pos: [1.55, 0, -3.15],
      },
      {
        char: {
          id: "bg_w3", x: 50, y: 0, scale: 0.56, pose: "building", expression: "neutral",
          outfit: "egyptian_worker", outfit_color: "#F3E8C8", skin_tone: "#B87A3D", hair_color: "#1F1612",
          accessory: "none", body_type: "stocky", action_name: "build_chisel", action_phase: 0.4, facing_deg: 72,
        },
        pos: [-0.95, 2.08, -3.95],
      },
      {
        char: {
          id: "bg_w4", x: 50, y: 0, scale: 0.64, pose: "walking", expression: "neutral",
          outfit: "egyptian_worker", outfit_color: "#DFC393", skin_tone: "#9A6230", hair_color: "#1F1612",
          accessory: "none", body_type: "average", action_name: "walk", action_phase: 0.55, facing_deg: -72,
        },
        pos: [1.25, 0, -2.65],
      },
      {
        char: {
          id: "bg_w5", x: 50, y: 0, scale: 0.6, pose: "building", expression: "neutral",
          outfit: "egyptian_worker", outfit_color: "#E8D7B0", skin_tone: "#C68642", hair_color: "#1F1612",
          accessory: "none", body_type: "muscular", action_name: "build_chisel", action_phase: 0.9, facing_deg: 72,
        },
        pos: [-0.25, 0, -3.15],
      },
    ],
    []
  );

  const bgFrame = Math.floor(t * 30);
  const [tblX, tblY, tblZ] = QUARRY_CFG.papyrusTablePos as [number, number, number];
  const dust = Array.from({ length: 18 }, (_, i) => [
    ((i * 1.37) % 6.2) - 3.1,
    0.35 + ((t * 0.72 + i * 0.37) % 2.9),
    -0.5 - (i % 4) * 0.85,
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
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[44, 44]} />
        <meshStandardMaterial color="#FFFFFF" map={sandTex ?? undefined} roughness={0.95} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0.2]} receiveShadow>
        <planeGeometry args={[8.5, 2.25]} />
        <meshStandardMaterial color="#A87E43" roughness={0.72} />
      </mesh>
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
        <meshStandardMaterial color="#F59E0B" metalness={0.62} roughness={0.28} />
      </mesh>
      <mesh position={[0, 1.04, -4.45]} receiveShadow castShadow>
        <boxGeometry args={[12.5, 2.08, 1.75]} />
        <meshStandardMaterial color="#FFFFFF" map={rockTex ?? undefined} roughness={0.92} />
      </mesh>
      <mesh position={[-3.1, 2.45, -4.9]} receiveShadow castShadow>
        <boxGeometry args={[3.4, 2.9, 1.5]} />
        <meshStandardMaterial color="#FFFFFF" map={rockTex ?? undefined} roughness={0.92} />
      </mesh>
      <group position={[tblX, tblY, tblZ]}>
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
      <PalmTree3D position={[-3.45, 0, -3.55]} scale={0.95} t={t} />
      <PalmTree3D position={[3.35, 0, -3.6]} scale={0.86} t={t} />
      <group position={[-2.05, 0, 2.05]}>
        <mesh position={[0, 0.22, 0]} rotation={[0.1, 0.4, 0.05]} castShadow receiveShadow>
          <boxGeometry args={[0.62, 0.42, 0.5]} />
          <meshStandardMaterial color="#DFBF82" roughness={0.92} />
        </mesh>
      </group>
      <group position={[1.95, 0, 1.95]}>
        <mesh position={[0, 0.28, 0]} castShadow>
          <cylinderGeometry args={[0.18, 0.14, 0.56, 12]} />
          <meshStandardMaterial color="#B45309" roughness={0.78} />
        </mesh>
      </group>
      {dust.map(([dx, dy, dz], i) => (
        <mesh key={i} position={[dx, dy, dz]}>
          <sphereGeometry args={[0.045, 5, 5]} />
          <meshBasicMaterial color="#FEF3C7" transparent opacity={0.35} />
        </mesh>
      ))}
      <group position={[0, 0, QUARRY_CFG.childrenOffsetZ]}>{children}</group>
    </>
  );
};

/** 3. Sala hipóstila del palacio egipcio */
export const EgyptPalaceHall3D: React.FC<{ t: number; children?: React.ReactNode }> = ({ t, children }) => {
  const glyphTex = useTex("egypt-glyphs-v3", 512, 256, (ctx, w, h) => {
    ctx.fillStyle = "#78350F";
    ctx.fillRect(0, 0, w, h);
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
    }
  });
  const [tblX, tblY, tblZ] = PALACE_CFG.planTablePos as [number, number, number];

  return (
    <>
      <SkyDome3D top="#1C1917" mid="#451A03" horizon="#78350F" />
      <fog attach="fog" args={["#291509", 9, 24]} />
      <hemisphereLight args={["#FDE68A", "#451A03", 0.6]} />
      <directionalLight
        position={[0, 8, 6]}
        intensity={1.45}
        color="#FEF3C7"
        castShadow
        shadow-mapSize={[512, 512]}
        shadow-bias={-0.0006}
        shadow-normalBias={0.045}
      />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[28, 28]} />
        <meshStandardMaterial color="#5C2D0C" roughness={0.62} />
      </mesh>
      <mesh position={[0, 3.6, -4.0]} receiveShadow>
        <boxGeometry args={[14, 7.6, 0.3]} />
        <meshStandardMaterial color="#FFFFFF" map={glyphTex ?? undefined} roughness={0.85} />
      </mesh>
      <mesh position={[0, 4.95, -2.5]} castShadow>
        <boxGeometry args={[12, 0.65, 1.2]} />
        <meshStandardMaterial color="#B45309" roughness={0.75} />
      </mesh>
      <mesh position={[0, 4.55, -2.45]}>
        <boxGeometry args={[12, 0.14, 1.3]} />
        <meshStandardMaterial color="#FACC15" metalness={0.78} roughness={0.26} />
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
      <group position={[tblX, tblY, tblZ]}>
        <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.55, 0.9, 1.0]} />
          <meshStandardMaterial color="#B58947" roughness={0.88} />
        </mesh>
        <mesh position={[0, 0.92, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.35, 0.8]} />
          <meshStandardMaterial color="#FEF3C7" roughness={0.9} />
        </mesh>
      </group>
      <group position={[0, 0, PALACE_CFG.childrenOffsetZ]}>{children}</group>
    </>
  );
};
