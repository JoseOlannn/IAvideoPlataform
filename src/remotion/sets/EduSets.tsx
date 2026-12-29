import React from "react";
import stageColliders from "./stageColliders.json";
import { SkyDome3D, useTex } from "./shared";

const LAB_CFG = stageColliders.sets.stage3d_edu_physics_lab;
const HOLO_CFG = stageColliders.sets.stage3d_edu_hologram_stage;
const WORK_CFG = stageColliders.sets.stage3d_edu_workshop_studio;

export const EduPhysicsLab3D: React.FC<{ t: number; children?: React.ReactNode }> = ({ t, children }) => {
  const boardTex = useTex("physics-board-v3", 256, 144, (ctx, w, h) => {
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
  const wallTex = useTex("lab-wall-grid-v2", 256, 256, (ctx, w, h) => {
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
  const eduFloorTex = useTex("edu-floor-v2", 256, 256, (ctx, w, h) => {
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
  const [lx, ly, lz] = LAB_CFG.leverPos as [number, number, number];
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
      <group position={[lx, ly, lz]}>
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
      <group position={[0, 0, LAB_CFG.childrenOffsetZ]}>{children}</group>
    </>
  );
};

export const EduHologramStage3D: React.FC<{ t: number; children?: React.ReactNode }> = ({ t, children }) => {
  const gridTex = useTex("holo-grid-v2", 256, 256, (ctx, w, h) => {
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
      <group position={[0, 0, HOLO_CFG.childrenOffsetZ]}>{children}</group>
    </>
  );
};

export const EduWorkshopStudio3D: React.FC<{ t: number; children?: React.ReactNode }> = ({ t, children }) => {
  const studioGridTex = useTex("workshop-grid-v4", 256, 256, (ctx, w, h) => {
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
  const workshopFloorTex = useTex("workshop-floor-v2", 256, 256, (ctx, w, h) => {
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
  const [wx, wy, wz] = WORK_CFG.workbenchPos as [number, number, number];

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
      <mesh position={[0, 4.2, -2.95]}>
        <boxGeometry args={[5.8, 0.22, 0.1]} />
        <meshBasicMaterial color="#38BDF8" />
      </mesh>
      <group position={[-1.9, 2.9, -2.8]} rotation={[0, 0, t * 0.8]}>
        <mesh>
          <torusGeometry args={[0.7, 0.14, 8, 12]} />
          <meshStandardMaterial color="#FACC15" metalness={0.78} roughness={0.28} />
        </mesh>
      </group>
      <group position={[1.9, 2.5, -2.8]} rotation={[0, 0, -t * 1.15]}>
        <mesh>
          <torusGeometry args={[0.52, 0.12, 8, 10]} />
          <meshStandardMaterial color="#38BDF8" metalness={0.78} roughness={0.28} />
        </mesh>
      </group>
      <group>
        <mesh position={[wx, wy + 0.42, wz]} castShadow receiveShadow>
          <boxGeometry args={[3.4, 0.12, 1.0]} />
          <meshStandardMaterial color="#B45309" roughness={0.62} />
        </mesh>
        {([
          [wx - 1.48, wy + 0.21, wz - 0.38],
          [wx + 1.48, wy + 0.21, wz - 0.38],
          [wx - 1.48, wy + 0.21, wz + 0.38],
          [wx + 1.48, wy + 0.21, wz + 0.38],
        ] as [number, number, number][]).map((pos, idx) => (
          <mesh key={idx} position={pos} castShadow receiveShadow>
            <boxGeometry args={[0.14, 0.42, 0.14]} />
            <meshStandardMaterial color="#334155" roughness={0.65} />
          </mesh>
        ))}
        <mesh position={[wx, wy + 0.14, wz]} castShadow receiveShadow>
          <boxGeometry args={[3.0, 0.06, 0.72]} />
          <meshStandardMaterial color="#475569" roughness={0.7} />
        </mesh>
        <mesh position={[wx, wy + 0.74, wz]} rotation={[0, t * 0.5, 0]} castShadow>
          <dodecahedronGeometry args={[0.3, 0]} />
          <meshStandardMaterial color="#22C55E" emissive="#16A34A" emissiveIntensity={0.35} />
        </mesh>
      </group>
      <group position={[0, 0, WORK_CFG.childrenOffsetZ]}>{children}</group>
    </>
  );
};
