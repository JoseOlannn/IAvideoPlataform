import React from "react";
import * as THREE from "three";
import stageColliders from "./stageColliders.json";
import { SkyDome3D, useTex } from "./shared";

export const NoirRainyAlley3D: React.FC<{ t: number; progress: number; children?: React.ReactNode }> = ({
  t,
  progress,
  children,
}) => {
  const brickTex = useTex("noir-brick-v4", 256, 256, (ctx, w, h) => {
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
        ctx.fillStyle = (x + y) % 72 === 0 ? "#334155" : (x + y) % 54 === 0 ? "#273449" : "#1A2332";
        ctx.fillRect(x + 2, y + 2, 32, 18);
        ctx.fillStyle = "rgba(148,163,184,0.12)";
        ctx.fillRect(x + 4, y + 4, 28, 3);
      }
    }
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
  const floorTex = useTex("noir-alley-floor-v3", 256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#1E293B";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#090E1A";
    ctx.lineWidth = 4;
    for (let y = 0; y < h; y += 32) {
      const off = ((y / 32) % 2) * 20;
      for (let x = -20; x < w + 20; x += 40) {
        ctx.fillStyle = (x + y) % 80 === 0 ? "#3B5373" : (x + y) % 60 === 0 ? "#273A54" : "#182436";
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
      <group position={[0.55, 0, -3.1]} rotation={[0, doorAngle, 0]}>
        <mesh position={[-0.65, 1.35, 0]} castShadow>
          <boxGeometry args={[1.3, 2.7, 0.14]} />
          <meshStandardMaterial color="#0F172A" metalness={0.62} roughness={0.35} />
        </mesh>
      </group>
      <mesh position={[-0.1, 1.35, -3.22]}>
        <planeGeometry args={[1.25, 2.6]} />
        <meshBasicMaterial color="#FEF08A" transparent opacity={0.42 + Math.abs(doorAngle) * 0.45} />
      </mesh>
      <group position={[-2.1, 0, -1.4]}>
        <mesh position={[0, 2.0, 0]} castShadow>
          <cylinderGeometry args={[0.06, 0.08, 4.0, 8]} />
          <meshStandardMaterial color="#0F172A" metalness={0.75} roughness={0.3} />
        </mesh>
        <mesh position={[0.25, 3.9, 0]}>
          <sphereGeometry args={[0.2, 10, 10]} />
          <meshBasicMaterial color="#FEF08A" />
        </mesh>
        <pointLight position={[0.3, 3.6, 0.2]} intensity={3.0 * flicker} color="#FEF08A" distance={8} />
      </group>
      {rain.map(([rx, ry, rz], i) => (
        <mesh key={i} position={[rx, ry, rz]}>
          <cylinderGeometry args={[0.012, 0.012, 0.42, 4]} />
          <meshBasicMaterial color="#BAE6FD" transparent opacity={0.45} />
        </mesh>
      ))}
      <group position={[0, 0, stageColliders.sets.stage3d_noir_rainy_alley.childrenOffsetZ]}>{children}</group>
    </>
  );
};

export const NoirArchiveRoom3D: React.FC<{ t: number; children?: React.ReactNode }> = ({ t, children }) => {
  const boardTex = useTex("evidence-board-v3", 256, 160, (ctx, w, h) => {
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
  const archiveWallTex = useTex("archive-wall-v5", 256, 256, (ctx, w, h) => {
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
        const colors = ["#92400E", "#334155", "#1D4ED8", "#78350F", "#475569"];
        ctx.fillStyle = colors[(x + y) % colors.length];
        ctx.fillRect(x, y + 5, 22, 20);
        ctx.fillStyle = "rgba(253,224,71,0.52)";
        ctx.fillRect(x + 4, y + 9, 14, 4);
      }
    }
  });
  const archiveFloorTex = useTex("archive-floor-v3", 256, 256, (ctx, w, h) => {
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
      <mesh position={[0, 4.45, -2.72]}>
        <boxGeometry args={[10, 0.36, 0.52]} />
        <meshStandardMaterial color="#78350F" metalness={0.35} roughness={0.55} />
      </mesh>
      <mesh position={[0, 3.92, -2.68]}>
        <boxGeometry args={[10, 0.1, 0.38]} />
        <meshStandardMaterial color="#D97706" metalness={0.76} roughness={0.28} />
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
          <meshStandardMaterial color="#D97706" metalness={0.8} roughness={0.26} />
        </mesh>
        <mesh>
          <boxGeometry args={[2.3, 0.22, 0.16]} />
          <meshStandardMaterial color="#B45309" metalness={0.74} roughness={0.3} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <boxGeometry args={[2.3, 0.22, 0.16]} />
          <meshStandardMaterial color="#B45309" metalness={0.74} roughness={0.3} />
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
      <group position={[0, 0, stageColliders.sets.stage3d_noir_archive_room.childrenOffsetZ]}>{children}</group>
    </>
  );
};

export const NoirCorridor3D: React.FC<{ t: number; children?: React.ReactNode }> = ({ t, children }) => {
  const corrTex = useTex("corr-panels-v5", 256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#1E293B";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(148,163,184,0.48)";
    ctx.lineWidth = 3;
    for (let y = 0; y < h; y += 32) {
      ctx.strokeRect(4, y + 2, w - 8, 28);
      ctx.fillStyle = y % 64 === 0 ? "rgba(56,189,248,0.18)" : "rgba(15,23,42,0.4)";
      ctx.fillRect(8, y + 4, w - 16, 24);
      ctx.fillStyle = "rgba(226,232,240,0.48)";
      ctx.fillRect(12, y + 8, 4, 4);
      ctx.fillRect(w - 16, y + 8, 4, 4);
    }
  });
  const corrFloorTex = useTex("corr-floor-v3", 256, 256, (ctx, w, h) => {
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
      {[-1.35, 1.35].map((px, i) => (
        <mesh key={`pipe-${i}`} position={[px, 4.35, -4.8]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.09, 0.09, 10.5, 8]} />
          <meshStandardMaterial color="#94A3B8" metalness={0.82} roughness={0.22} />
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
      <group position={[0, 0, stageColliders.sets.stage3d_noir_corridor.childrenOffsetZ]}>{children}</group>
    </>
  );
};
