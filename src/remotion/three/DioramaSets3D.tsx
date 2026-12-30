import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useVideoConfig } from "remotion";
import type { BackgroundId, InteractiveProp3DSpec, WorldSpec } from "../../types/video";
import {
  DioramaSetsNarrative3D,
  InteractiveProps3D,
  NARRATIVE_STAGE3D_BACKGROUNDS,
} from "./DioramaSetsNarrative3D";

type DioramaSetProps = {
  backgroundId: BackgroundId;
  sceneFrame: number;
  sceneDurationFrames?: number;
  interactiveProps3d?: InteractiveProp3DSpec[];
  crowdCount?: number;
  worldSpec?: WorldSpec | null;
  children?: React.ReactNode;
};

export const STAGE3D_BACKGROUNDS = new Set<string>([
  "stage3d_studio",
  "stage3d_hospital_night",
  "stage3d_rural_clinic",
  "stage3d_boardroom",
  "stage3d_egypt_village",
  "stage3d_lab_tech",
  "stage3d_dark_street",
  "stage3d_office_desk",
  "stage3d_giza_pyramids",
  "stage3d_wrangel_ice_island",
  ...NARRATIVE_STAGE3D_BACKGROUNDS,
]);

export function isStage3DBackground(backgroundId: string): boolean {
  return STAGE3D_BACKGROUNDS.has(backgroundId) || backgroundId.startsWith("stage3d_world_");
}

function makeCanvasTexture(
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

function useProceduralTexture(
  key: string,
  w: number,
  h: number,
  paint: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
): THREE.CanvasTexture | null {
  const tex = useMemo(() => makeCanvasTexture(w, h, paint), [key, w, h]);
  useEffect(() => {
    return () => {
      tex?.dispose();
    };
  }, [tex]);
  return tex;
}

/** 1. Estudio de grabación con paneles acústicos, escritorio con vetas de madera y micrófono */
const StudioSet3D: React.FC<{ t: number; children?: React.ReactNode }> = ({ t, children }) => {
  const pulse = 1 + Math.sin(t * 7.5) * 0.16;
  const woodTex = useProceduralTexture("studio-wood", 256, 128, (ctx, w, h) => {
    ctx.fillStyle = "#9A5B2C";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(69,34,12,0.42)";
    for (let y = 6; y < h; y += 11) {
      ctx.lineWidth = (y % 22 === 6) ? 3 : 1.5;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(w * 0.3, y + Math.sin(y) * 5, w * 0.7, y - Math.cos(y) * 5, w, y);
      ctx.stroke();
    }
  });

  return (
    <>
      <color attach="background" args={["#1A2238"]} />
      <ambientLight intensity={0.64} color="#FFE4C4" />
      <directionalLight
        position={[4, 7, 6]}
        intensity={1.55}
        color="#FFF3D6"
        castShadow
        shadow-mapSize={[512, 512]}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={6}
        shadow-camera-bottom={-4}
      />
      <pointLight position={[-2.5, 3.2, -1]} intensity={1.9} color="#38BDF8" distance={8} />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[18, 16]} />
        <meshStandardMaterial color="#3B2A20" roughness={0.85} />
      </mesh>
      <mesh position={[0, 3.5, -2.4]} receiveShadow>
        <boxGeometry args={[14, 9, 0.25]} />
        <meshStandardMaterial color="#1E293B" roughness={0.9} />
      </mesh>
      {[-3.2, -1.6, 0, 1.6, 3.2].map((px, ci) =>
        [1.8, 3.3, 4.8].map((py, ri) => (
          <mesh key={`${ci}-${ri}`} position={[px, py, -2.2]} castShadow receiveShadow>
            <boxGeometry args={[1.32, 1.22, 0.18]} />
            <meshStandardMaterial
              color={(ci + ri) % 2 === 0 ? "#EA580C" : "#1D4ED8"}
              roughness={0.82}
            />
          </mesh>
        ))
      )}

      <group position={[0, 0, -0.35]}>{children}</group>

      <mesh position={[0, 1.12, 0.95]} castShadow receiveShadow>
        <boxGeometry args={[6.4, 0.18, 1.55]} />
        <meshStandardMaterial color="#FFFFFF" map={woodTex ?? undefined} roughness={0.62} />
      </mesh>
      <mesh position={[-2.6, 0.55, 0.95]} castShadow>
        <boxGeometry args={[0.2, 1.12, 1.25]} />
        <meshStandardMaterial color="#4A2B15" />
      </mesh>
      <mesh position={[2.6, 0.55, 0.95]} castShadow>
        <boxGeometry args={[0.2, 1.12, 1.25]} />
        <meshStandardMaterial color="#4A2B15" />
      </mesh>

      <group position={[-1.4, 2.05, 0.85]} rotation={[0, 0.25, 0]}>
        <mesh castShadow>
          <boxGeometry args={[2.1, 1.32, 0.1]} />
          <meshStandardMaterial color="#0F172A" roughness={0.35} />
        </mesh>
        <mesh position={[0, 0, 0.06]}>
          <planeGeometry args={[1.92, 1.14]} />
          <meshStandardMaterial color="#0C4A6E" emissive="#0284C7" emissiveIntensity={0.65} />
        </mesh>
      </group>
      <mesh position={[-0.1, 1.36, 1.15]} castShadow>
        <cylinderGeometry args={[0.13, 0.11, 0.28, 12]} />
        <meshStandardMaterial color="#F97316" roughness={0.4} />
      </mesh>
      <group position={[1.25, 1.22, 1.25]}>
        <mesh position={[0, 0.3, 0]} castShadow>
          <cylinderGeometry args={[0.04, 0.04, 0.6, 8]} />
          <meshStandardMaterial color="#111827" metalness={0.7} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.66, 0]} castShadow>
          <capsuleGeometry args={[0.11, 0.22, 6, 12]} />
          <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.3} />
        </mesh>
        {[0.34, 0.5, 0.68].map((r, i) => (
          <mesh
            key={i}
            position={[0.18, 0.66, 0]}
            scale={[pulse * (1 + i * 0.04), pulse, 1]}
          >
            <torusGeometry args={[r, 0.02, 6, 18, Math.PI * 0.9]} />
            <meshBasicMaterial color="#FACC15" transparent opacity={0.8 - i * 0.2} />
          </mesh>
        ))}
      </group>
    </>
  );
};

/** 2. Hospital exterior nocturno con letrero pintado "HOSPITAL GENERAL", camionetas y pluma */
const HospitalNightSet3D: React.FC<{ t: number; children?: React.ReactNode }> = ({ t, children }) => {
  const crash = Math.min(1, t / 1.4);
  const truckZ = 2.6 - crash * 2.1;
  const barrierAngle = crash > 0.35 ? (crash - 0.35) * 1.45 : 0;

  const signTex = useProceduralTexture("hosp-sign", 512, 96, (ctx, w, h) => {
    ctx.fillStyle = "#EFF6FF";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#1E3A8A";
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = "#1D4ED8";
    ctx.fillRect(18, 18, 60, 60);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 44px sans-serif";
    ctx.fillText("H", 32, 64);
    ctx.fillStyle = "#0F172A";
    ctx.font = "900 40px sans-serif";
    ctx.fillText("HOSPITAL GENERAL", 96, 62);
  });

  return (
    <>
      <color attach="background" args={["#0B1533"]} />
      <fog attach="fog" args={["#0B1533", 9, 24]} />
      <ambientLight intensity={0.58} color="#93C5FD" />
      <directionalLight
        position={[-4, 9, 6]}
        intensity={1.45}
        color="#DBEAFE"
        castShadow
        shadow-mapSize={[512, 512]}
      />
      <pointLight position={[0, 4.2, 1.5]} intensity={2.3} color="#FDE68A" distance={10} />

      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[20, 20]} />
        <meshStandardMaterial color="#1F2937" roughness={0.95} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 2.2]}>
        <planeGeometry args={[18, 0.16]} />
        <meshBasicMaterial color="#FACC15" />
      </mesh>

      <group position={[0, 0, -2.5]}>
        <mesh position={[0, 2.4, 0]} castShadow receiveShadow>
          <boxGeometry args={[10, 4.8, 2.4]} />
          <meshStandardMaterial color="#E5DEC9" roughness={0.85} />
        </mesh>
        {[-3.2, -1.6, 0, 1.6, 3.2].map((wx, i) => (
          <mesh key={i} position={[wx, 2.2, 1.22]}>
            <planeGeometry args={[0.95, 1.25]} />
            <meshStandardMaterial color="#FDE68A" emissive="#F59E0B" emissiveIntensity={0.72} />
          </mesh>
        ))}
        <mesh position={[0, 3.9, 1.28]}>
          <planeGeometry args={[5.8, 1.08]} />
          <meshBasicMaterial map={signTex ?? undefined} color={signTex ? "#FFFFFF" : "#EFF6FF"} />
        </mesh>
      </group>

      <group position={[-1.05, 0, 0.9]}>
        <mesh position={[0, 0.85, 0]} castShadow>
          <boxGeometry args={[0.26, 1.7, 0.26]} />
          <meshStandardMaterial color="#CBD5E1" />
        </mesh>
        <mesh position={[0, 1.72, 0]}>
          <boxGeometry args={[0.34, 0.22, 0.34]} />
          <meshStandardMaterial color="#B91C1C" />
        </mesh>
        <group position={[0, 1.55, 0.18]} rotation={[0, 0, -barrierAngle]}>
          <mesh position={[1.05, 0, 0]} castShadow>
            <boxGeometry args={[2.1, 0.18, 0.08]} />
            <meshStandardMaterial color="#EF4444" />
          </mesh>
        </group>
      </group>

      <group position={[1.45, 0.55, truckZ]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[1.6, 0.88, 2.7]} />
          <meshStandardMaterial color="#0F172A" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0.65, -0.25]} castShadow>
          <boxGeometry args={[1.45, 0.66, 1.4]} />
          <meshStandardMaterial color="#1E293B" roughness={0.35} />
        </mesh>
        <mesh position={[-0.5, 0.05, -1.38]}>
          <sphereGeometry args={[0.14, 10, 10]} />
          <meshBasicMaterial color="#FEF08A" />
        </mesh>
        <mesh position={[0.5, 0.05, -1.38]}>
          <sphereGeometry args={[0.14, 10, 10]} />
          <meshBasicMaterial color="#FEF08A" />
        </mesh>
      </group>

      {/* Actor centrado en 0.0 para evitar recorte lateral en 9:16 */}
      <group position={[0.0, 0, 0.15]}>{children}</group>
    </>
  );
};

/** 3. Clínica rural con grietas pintadas en pared y ventana con barrotes proyectando sombras */
const RuralClinicSet3D: React.FC<{ t: number; children?: React.ReactNode }> = ({ children }) => {
  const crackWallTex = useProceduralTexture("clinic-cracks", 512, 320, (ctx, w, h) => {
    ctx.fillStyle = "#C8A979";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(56, 38, 20, 0.52)";
    ctx.lineWidth = 3;
    const cracks = [
      [[80, 20], [96, 70], [74, 130], [102, 200]],
      [[420, 10], [405, 85], [432, 145], [412, 240]],
      [[260, 210], [280, 260], [250, 305]],
    ];
    for (const pts of cracks) {
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (const [x, y] of pts.slice(1)) ctx.lineTo(x, y);
      ctx.stroke();
    }
  });

  return (
    <>
      <color attach="background" args={["#6E5B3E"]} />
      <ambientLight intensity={0.52} color="#FDE68A" />
      <directionalLight
        position={[3.5, 5.8, -4.5]}
        intensity={2.4}
        color="#FFF7D6"
        castShadow
        shadow-mapSize={[512, 512]}
      />
      <directionalLight position={[-3, 5, 6]} intensity={0.95} color="#FEF3C7" />

      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[16, 16]} />
        <meshStandardMaterial color="#6F3424" roughness={0.9} />
      </mesh>
      <mesh position={[0, 3.2, -2.5]} receiveShadow>
        <boxGeometry args={[12, 7.2, 0.25]} />
        <meshStandardMaterial color="#FFFFFF" map={crackWallTex ?? undefined} roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.9, -2.35]} receiveShadow>
        <boxGeometry args={[12, 1.8, 0.06]} />
        <meshStandardMaterial color="#6E8565" roughness={0.9} />
      </mesh>
      <group position={[-0.35, 3.45, -2.3]}>
        <mesh>
          <planeGeometry args={[2.8, 2.1]} />
          <meshBasicMaterial color="#BAE6FD" />
        </mesh>
        <mesh position={[0, -0.7, 0.01]}>
          <planeGeometry args={[2.8, 0.7]} />
          <meshBasicMaterial color="#4D7C0F" />
        </mesh>
        {[-1.0, -0.5, 0, 0.5, 1.0].map((bx, i) => (
          <mesh key={i} position={[bx, 0, 0.08]} castShadow>
            <boxGeometry args={[0.09, 2.15, 0.1]} />
            <meshStandardMaterial color="#1F2937" />
          </mesh>
        ))}
      </group>

      <group position={[1.25, 0.45, -0.95]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[2.7, 0.45, 1.2]} />
          <meshStandardMaterial color="#FEF3C7" roughness={0.85} />
        </mesh>
        <mesh position={[1.35, 0.45, 0]} castShadow>
          <boxGeometry args={[0.14, 1.1, 1.26]} />
          <meshStandardMaterial color="#111827" />
        </mesh>
      </group>

      {/* Actor centrado en 0.0 */}
      <group position={[0.0, 0, 0.35]}>{children}</group>
    </>
  );
};

/** 4. Sala de juntas con mesa 3D en primer plano con textura de madera y expedientes */
const BoardroomSet3D: React.FC<{ t: number; children?: React.ReactNode }> = ({ children }) => {
  const tableTex = useProceduralTexture("boardroom-wood", 256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#4A2C1A";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(24, 12, 6, 0.45)";
    for (let y = 8; y < h; y += 16) {
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y + Math.sin(y) * 4);
      ctx.stroke();
    }
  });

  return (
    <>
      <color attach="background" args={["#E9D8A6"]} />
      <ambientLight intensity={0.68} color="#FFFBEB" />
      <directionalLight
        position={[2, 7, 5]}
        intensity={1.4}
        color="#FFFFFF"
        castShadow
        shadow-mapSize={[512, 512]}
      />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[18, 18]} />
        <meshStandardMaterial color="#451A03" roughness={0.82} />
      </mesh>
      <mesh position={[0, 3.2, -2.5]} receiveShadow>
        <boxGeometry args={[14, 8, 0.25]} />
        <meshStandardMaterial color="#F1E0B6" roughness={0.9} />
      </mesh>
      <mesh position={[0, 2.9, -2.3]} castShadow>
        <boxGeometry args={[5.4, 3.2, 0.1]} />
        <meshStandardMaterial color="#FFFFFF" emissive="#F8FAFC" emissiveIntensity={0.25} />
      </mesh>

      <group position={[0, 0, -0.55]}>{children}</group>

      <mesh position={[0, 1.02, 1.35]} castShadow receiveShadow>
        <boxGeometry args={[4.4, 0.2, 3.2]} />
        <meshStandardMaterial color="#FFFFFF" map={tableTex ?? undefined} roughness={0.55} />
      </mesh>
      {[[-1.1, 1.15, 0.9], [1.1, 1.15, 1.1], [-0.9, 1.15, 2.0], [1.0, 1.15, 2.1]].map(([fx, fy, fz], i) => (
        <mesh key={i} position={[fx, fy, fz]} castShadow receiveShadow>
          <boxGeometry args={[0.72, 0.06, 0.92]} />
          <meshStandardMaterial color="#FEFCE8" roughness={0.8} />
        </mesh>
      ))}
    </>
  );
};

/** 5. Aldea egipcia low-poly con pozo de ladrillos pintados, palmeras y sombras en arena */
const EgyptVillageSet3D: React.FC<{ t: number; children?: React.ReactNode }> = ({ t, children }) => {
  const sway = Math.sin(t * 1.4) * 0.08;
  const brickTex = useProceduralTexture("egypt-bricks", 256, 128, (ctx, w, h) => {
    ctx.fillStyle = "#64748B";
    ctx.fillRect(0, 0, w, h);
    const bh = 22;
    const bw = 46;
    for (let r = 0; r < h / bh; r += 1) {
      const off = r % 2 === 0 ? 0 : bw / 2;
      for (let x = -bw; x < w + bw; x += bw) {
        ctx.fillStyle = (r + x) % 3 === 0 ? "#CBD5E1" : "#94A3B8";
        ctx.fillRect(x + off + 2, r * bh + 2, bw - 4, bh - 4);
      }
    }
  });

  return (
    <>
      <color attach="background" args={["#93C5FD"]} />
      <ambientLight intensity={0.62} color="#FEF3C7" />
      <directionalLight
        position={[5, 9, 4]}
        intensity={1.9}
        color="#FFFBEB"
        castShadow
        shadow-mapSize={[512, 512]}
      />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[26, 24]} />
        <meshStandardMaterial color="#E6C27A" roughness={0.95} />
      </mesh>
      <mesh position={[-3.4, 1.4, -3.8]} castShadow receiveShadow>
        <boxGeometry args={[2.8, 2.8, 2.4]} />
        <meshStandardMaterial color="#D6B074" roughness={0.9} />
      </mesh>
      <mesh position={[3.6, 1.6, -4.2]} castShadow receiveShadow>
        <boxGeometry args={[3.1, 3.2, 2.4]} />
        <meshStandardMaterial color="#C89F62" roughness={0.9} />
      </mesh>
      <group position={[-1.4, 0, 0.2]}>
        <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.92, 0.96, 1.1, 14]} />
          <meshStandardMaterial color="#FFFFFF" map={brickTex ?? undefined} roughness={0.85} />
        </mesh>
        <mesh position={[0, 1.11, 0]}>
          <cylinderGeometry args={[0.72, 0.72, 0.06, 14]} />
          <meshStandardMaterial color="#0F172A" />
        </mesh>
        <mesh position={[-0.78, 1.5, 0]} castShadow>
          <boxGeometry args={[0.14, 1.8, 0.14]} />
          <meshStandardMaterial color="#78350F" />
        </mesh>
        <mesh position={[0.78, 1.5, 0]} castShadow>
          <boxGeometry args={[0.14, 1.8, 0.14]} />
          <meshStandardMaterial color="#78350F" />
        </mesh>
        <mesh position={[0, 2.38, 0]} castShadow>
          <boxGeometry args={[1.9, 0.16, 0.2]} />
          <meshStandardMaterial color="#78350F" />
        </mesh>
      </group>
      <group position={[1.9, 0, -2.0]} rotation={[0, 0, sway]}>
        <mesh position={[0, 1.9, 0]} castShadow>
          <cylinderGeometry args={[0.18, 0.28, 3.8, 7]} />
          <meshStandardMaterial color="#78350F" roughness={0.9} />
        </mesh>
        {[0, 1.25, 2.5, 3.75, 5.0].map((a, i) => (
          <mesh key={i} position={[Math.cos(a) * 0.9, 3.8, Math.sin(a) * 0.9]} rotation={[0, -a, -0.5]} castShadow>
            <boxGeometry args={[1.8, 0.12, 0.45]} />
            <meshStandardMaterial color="#15803D" roughness={0.8} />
          </mesh>
        ))}
      </group>

      <group position={[0.25, 0, -0.2]}>{children}</group>
    </>
  );
};

/** 6. Laboratorio científico 3D con paneles técnicos luminosos, vigas superiores y cámara de levitación */
const LabTechSet3D: React.FC<{ t: number; children?: React.ReactNode }> = ({ t, children }) => {
  const labWallTex = useProceduralTexture("lab-tech-wall-v2", 256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#0F172A";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(56,189,248,0.34)";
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
    ctx.fillStyle = "rgba(14,165,233,0.18)";
    ctx.fillRect(16, 24, 96, 56);
    ctx.fillRect(144, 24, 96, 56);
    ctx.strokeStyle = "#38BDF8";
    ctx.lineWidth = 3;
    ctx.strokeRect(16, 24, 96, 56);
    ctx.strokeRect(144, 24, 96, 56);
    ctx.fillStyle = "#FACC15";
    for (let b = 0; b < 4; b += 1) {
      ctx.fillRect(28 + b * 20, 62 - b * 8, 12, 10 + b * 8);
    }
    ctx.strokeStyle = "#22D3EE";
    ctx.beginPath();
    ctx.moveTo(154, 64);
    ctx.lineTo(176, 44);
    ctx.lineTo(198, 56);
    ctx.lineTo(226, 36);
    ctx.stroke();
  });

  const labFloorTex = useProceduralTexture("lab-floor-grid-v2", 256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#0B1526";
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 32) {
      for (let x = 0; x < w; x += 32) {
        ctx.fillStyle = ((x + y) / 32) % 2 === 0 ? "#16243D" : "#0E1A2E";
        ctx.fillRect(x + 1, y + 1, 30, 30);
        ctx.strokeStyle = "rgba(56,189,248,0.4)";
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 1, y + 1, 30, 30);
      }
    }
    ctx.fillStyle = "rgba(250,204,21,0.3)";
    ctx.fillRect(0, 120, w, 10);
  });

  return (
    <>
      <color attach="background" args={["#071A33"]} />
      <fog attach="fog" args={["#071A33", 10, 24]} />
      <ambientLight intensity={0.66} color="#BAE6FD" />
      <directionalLight position={[4, 7, 5]} intensity={1.55} color="#E0F2FE" castShadow shadow-mapSize={[512, 512]} shadow-bias={-0.0006} shadow-normalBias={0.045} />
      <pointLight position={[0, 2.8, 0.8]} intensity={2.2} color="#22D3EE" distance={8} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[18, 16]} />
        <meshStandardMaterial color="#FFFFFF" map={labFloorTex ?? undefined} roughness={0.42} metalness={0.25} />
      </mesh>
      <mesh position={[0, 3.4, -2.5]} receiveShadow>
        <boxGeometry args={[14, 8, 0.25]} />
        <meshStandardMaterial color="#FFFFFF" map={labWallTex ?? undefined} roughness={0.78} />
      </mesh>
      {/* Vigas estructurales y barras luminosas en el tercio superior */}
      <mesh position={[0, 4.55, -2.18]}>
        <boxGeometry args={[12, 0.26, 0.4]} />
        <meshStandardMaterial color="#334155" metalness={0.72} roughness={0.28} />
      </mesh>
      <mesh position={[0, 4.3, -2.18]}>
        <boxGeometry args={[7.4, 0.12, 0.16]} />
        <meshBasicMaterial color="#38BDF8" />
      </mesh>
      {[-2.2, 0, 2.2].map((bx, i) => (
        <mesh key={`lab-rib-${i}`} position={[bx, 3.9, -2.32]}>
          <boxGeometry args={[0.16, 2.6, 0.14]} />
          <meshStandardMaterial color="#475569" metalness={0.65} roughness={0.32} />
        </mesh>
      ))}
      <mesh position={[0, 3.45, -2.3]} rotation={[0, 0, t * 0.25]}>
        <torusGeometry args={[1.65, 0.04, 8, 28]} />
        <meshBasicMaterial color="#38BDF8" transparent opacity={0.55} />
      </mesh>
      <group position={[1.15, 2.1 + Math.sin(t * 2.8) * 0.24, 0.2]}>
        <mesh castShadow>
          <sphereGeometry args={[0.34, 18, 18]} />
          <meshStandardMaterial color="#38BDF8" emissive="#06B6D4" emissiveIntensity={1.25} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, t]}>
          <torusGeometry args={[0.7, 0.045, 8, 28]} />
          <meshBasicMaterial color="#67E8F9" />
        </mesh>
      </group>
      {/* Actor centrado en 0.0 para evitar recorte lateral */}
      <group position={[0.0, 0, -0.2]}>{children}</group>
      <mesh position={[0, 0.95, 1.2]} castShadow receiveShadow>
        <boxGeometry args={[5.8, 0.16, 1.1]} />
        <meshStandardMaterial color="#FFFFFF" map={labFloorTex ?? undefined} metalness={0.5} roughness={0.35} />
      </mesh>
    </>
  );
};

/** 7. Calle / estación nocturna con rim light azulada, haz de farol y lluvia 3D animada */
const DarkStreetSet3D: React.FC<{ t: number; children?: React.ReactNode }> = ({ t, children }) => {
  const flicker = 2.0 + Math.sin(t * 17) * (Math.sin(t * 3.1) > 0.7 ? 0.55 : 0.08);
  const rainDrops = Array.from({ length: 24 }, (_, i) => {
    const rx = ((i * 1.37) % 6.0) - 3.0;
    const rz = ((i * 0.89) % 4.0) - 1.5;
    const ry = 6.2 - (((t * 7.5) + i * 0.43) % 6.2);
    return [rx, ry, rz] as [number, number, number];
  });

  return (
    <>
      <color attach="background" args={["#0E172A"]} />
      <fog attach="fog" args={["#0E172A", 7, 20]} />
      <ambientLight intensity={0.44} color="#CBD5E1" />
      <directionalLight position={[-3, 8, 4]} intensity={1.1} color="#E2E8F0" castShadow shadow-mapSize={[512, 512]} />
      {/* Rim light fría detrás del personaje para separarlo del fondo oscuro */}
      <pointLight position={[-1.4, 3.2, -1.8]} intensity={3.2} color="#38BDF8" distance={9} />
      <pointLight position={[2.0, 4.4, -0.8]} intensity={flicker} color="#FDE68A" distance={9} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[18, 24]} />
        <meshStandardMaterial color="#1E293B" roughness={0.78} />
      </mesh>
      {[-2.2, 2.2].map((cx, i) => (
        <mesh key={i} position={[cx, 3, -1.5]} castShadow receiveShadow>
          <boxGeometry args={[0.65, 6.2, 0.65]} />
          <meshStandardMaterial color="#334155" roughness={0.85} />
        </mesh>
      ))}
      {/* Farol y cono de luz visible */}
      <mesh position={[2.0, 4.55, -0.8]}>
        <sphereGeometry args={[0.24, 12, 12]} />
        <meshBasicMaterial color="#FEF08A" />
      </mesh>
      <mesh position={[2.0, 2.3, -0.8]}>
        <coneGeometry args={[1.65, 4.5, 16, 1, true]} />
        <meshBasicMaterial color="#FDE68A" transparent opacity={0.11} side={THREE.DoubleSide} />
      </mesh>
      {/* Gotas de lluvia 3D en movimiento real */}
      {rainDrops.map(([rx, ry, rz], i) => (
        <mesh key={i} position={[rx, ry, rz]}>
          <boxGeometry args={[0.025, 0.36, 0.025]} />
          <meshBasicMaterial color="#BAE6FD" transparent opacity={0.55} />
        </mesh>
      ))}
      <group position={[0, 0, 0.1]}>{children}</group>
    </>
  );
};

/** 8. Oficina cálida con maceta 3D en primer plano */
const OfficeDeskSet3D: React.FC<{ t: number; children?: React.ReactNode }> = ({ children }) => {
  return (
    <>
      <color attach="background" args={["#B45309"]} />
      <ambientLight intensity={0.62} color="#FEF3C7" />
      <directionalLight position={[4, 7, 5]} intensity={1.3} color="#FFFBEB" castShadow shadow-mapSize={[512, 512]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[16, 16]} />
        <meshStandardMaterial color="#9A3412" roughness={0.82} />
      </mesh>
      <mesh position={[0, 3.2, -2.2]} receiveShadow>
        <boxGeometry args={[12, 7.5, 0.25]} />
        <meshStandardMaterial color="#D97706" roughness={0.88} />
      </mesh>
      <mesh position={[0.4, 2.8, -2.0]} receiveShadow>
        <boxGeometry args={[4.4, 5.2, 0.18]} />
        <meshStandardMaterial color="#7C2D12" />
      </mesh>
      <group position={[0, 0, -0.3]}>{children}</group>
      <group position={[0, 0, 1.35]}>
        <mesh position={[0, 0.52, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.48, 0.34, 1.04, 12]} />
          <meshStandardMaterial color="#EA580C" roughness={0.75} />
        </mesh>
        <mesh position={[0, 1.48, 0]} castShadow>
          <icosahedronGeometry args={[0.68, 1]} />
          <meshStandardMaterial color="#84CC16" roughness={0.8} />
        </mesh>
      </group>
    </>
  );
};

/** Subcomponente reutilizable: Mamut lanudo 3D low-poly con trompa animada y colmillos curvos */
const WoollyMammoth3D: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  scale?: number;
  t: number;
}> = ({ position, rotationY = 0, scale = 1, t }) => {
  const trunkSwing = Math.sin(t * 2.2) * 0.2;
  const breath = Math.sin(t * 1.9) * 0.035;
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={[scale, scale, scale]}>
      {/* Patas gruesas */}
      {[[-0.42, 0.45, 0.36], [0.42, 0.45, 0.36], [-0.42, 0.45, -0.36], [0.42, 0.45, -0.36]].map(([lx, ly, lz], i) => (
        <mesh key={i} position={[lx, ly, lz]} castShadow receiveShadow>
          <cylinderGeometry args={[0.16, 0.14, 0.9, 10]} />
          <meshStandardMaterial color="#4A2E1B" roughness={0.95} />
        </mesh>
      ))}
      {/* Cuerpo peludo */}
      <mesh position={[0, 1.15 + breath, 0]} scale={[1.05, 0.95, 1.32]} castShadow receiveShadow>
        <sphereGeometry args={[0.78, 16, 14]} />
        <meshStandardMaterial color="#5C3A21" roughness={0.96} />
      </mesh>
      {/* Joroba superior lanuda */}
      <mesh position={[0, 1.56 + breath, 0.36]} scale={[0.82, 0.65, 0.78]} castShadow>
        <sphereGeometry args={[0.62, 14, 12]} />
        <meshStandardMaterial color="#6B4423" roughness={0.96} />
      </mesh>
      {/* Cabeza */}
      <group position={[0, 1.48 + breath, 0.98]}>
        <mesh castShadow receiveShadow>
          <sphereGeometry args={[0.48, 14, 12]} />
          <meshStandardMaterial color="#5C3A21" roughness={0.95} />
        </mesh>
        {/* Orejas pequeñas de mamut */}
        <mesh position={[-0.44, 0.08, -0.08]} castShadow>
          <boxGeometry args={[0.14, 0.42, 0.3]} />
          <meshStandardMaterial color="#4A2E1B" roughness={0.95} />
        </mesh>
        <mesh position={[0.44, 0.08, -0.08]} castShadow>
          <boxGeometry args={[0.14, 0.42, 0.3]} />
          <meshStandardMaterial color="#4A2E1B" roughness={0.95} />
        </mesh>
        {/* Ojos */}
        <mesh position={[-0.18, 0.08, 0.41]}>
          <sphereGeometry args={[0.055, 8, 8]} />
          <meshBasicMaterial color="#111827" />
        </mesh>
        <mesh position={[0.18, 0.08, 0.41]}>
          <sphereGeometry args={[0.055, 8, 8]} />
          <meshBasicMaterial color="#111827" />
        </mesh>
        {/* Colmillos curvos marfil */}
        <mesh position={[-0.24, -0.22, 0.56]} rotation={[0.55, -0.25, -0.18]} castShadow>
          <torusGeometry args={[0.46, 0.065, 8, 16, Math.PI * 0.72]} />
          <meshStandardMaterial color="#FEFCE8" roughness={0.35} />
        </mesh>
        <mesh position={[0.24, -0.22, 0.56]} rotation={[0.55, 0.25, 0.18]} castShadow>
          <torusGeometry args={[0.46, 0.065, 8, 16, Math.PI * 0.72]} />
          <meshStandardMaterial color="#FEFCE8" roughness={0.35} />
        </mesh>
        {/* Trompa animada */}
        <group position={[0, -0.14, 0.42]} rotation={[trunkSwing - 0.15, 0, 0]}>
          <mesh position={[0, -0.34, 0.05]} rotation={[0.18, 0, 0]} castShadow>
            <cylinderGeometry args={[0.13, 0.09, 0.7, 10]} />
            <meshStandardMaterial color="#4A2E1B" roughness={0.95} />
          </mesh>
          <mesh position={[0, -0.74, 0.16]} rotation={[0.55, 0, 0]} castShadow>
            <cylinderGeometry args={[0.09, 0.065, 0.42, 8]} />
            <meshStandardMaterial color="#4A2E1B" roughness={0.95} />
          </mesh>
        </group>
      </group>
    </group>
  );
};

/** 9. Gran Pirámide de Guiza + mamut lanudo 3D (personaje centrado entre ambos) */
const GizaPyramidsSet3D: React.FC<{ t: number; children?: React.ReactNode }> = ({ t, children }) => {
  const stoneTex = useProceduralTexture("giza-stone", 256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#D4A359";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(120, 72, 22, 0.45)";
    for (let y = 0; y < h; y += 22) {
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
      const off = (y / 22) % 2 === 0 ? 0 : 20;
      for (let x = off; x < w; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 22);
        ctx.stroke();
      }
    }
  });

  return (
    <>
      <color attach="background" args={["#60A5FA"]} />
      <fog attach="fog" args={["#FDE68A", 14, 34]} />
      <ambientLight intensity={0.68} color="#FEF3C7" />
      <directionalLight
        position={[6, 10, 6]}
        intensity={1.95}
        color="#FFFBEB"
        castShadow
        shadow-mapSize={[512, 512]}
      />
      {/* Sol desértico */}
      <mesh position={[-2.6, 5.8, -8.5]}>
        <sphereGeometry args={[0.95, 16, 16]} />
        <meshBasicMaterial color="#FEF08A" />
      </mesh>
      {/* Arena del desierto */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[32, 30]} />
        <meshStandardMaterial color="#E6BE72" roughness={0.95} />
      </mesh>
      {/* Gran Pirámide de Guiza (izquierda) */}
      <mesh position={[-1.95, 2.35, -3.2]} rotation={[0, Math.PI / 4, 0]} castShadow receiveShadow>
        <coneGeometry args={[2.95, 4.7, 4]} />
        <meshStandardMaterial color="#FFFFFF" map={stoneTex ?? undefined} roughness={0.88} />
      </mesh>
      {/* Pirámide secundaria al fondo */}
      <mesh position={[-4.2, 1.45, -5.8]} rotation={[0, Math.PI / 4, 0]} castShadow receiveShadow>
        <coneGeometry args={[1.85, 2.9, 4]} />
        <meshStandardMaterial color="#CFA15A" roughness={0.9} />
      </mesh>
      {/* Mamut lanudo 3D (derecha) */}
      <WoollyMammoth3D position={[1.72, 0, -0.55]} rotationY={-0.78} scale={0.92} t={t} />
      {/* Personaje exactamente entre la pirámide y el mamut */}
      <group position={[-0.18, 0, 0.25]}>{children}</group>
    </>
  );
};

/** 10. Isla de Wrangel (hielo ártico, océano, mamuts lanudos y nieve 3D cayendo) */
const WrangelIceIslandSet3D: React.FC<{ t: number; children?: React.ReactNode }> = ({ t, children }) => {
  const snowflakes = Array.from({ length: 30 }, (_, i) => {
    const sx = ((i * 1.49) % 6.6) - 3.3;
    const sz = ((i * 1.13) % 5.0) - 2.2;
    const sy = 6.2 - (((t * 1.85) + i * 0.52) % 6.2);
    return [sx, sy, sz] as [number, number, number];
  });

  return (
    <>
      <color attach="background" args={["#BAE6FD"]} />
      <fog attach="fog" args={["#E0F2FE", 10, 26]} />
      <ambientLight intensity={0.72} color="#E0F2FE" />
      <directionalLight
        position={[-5, 9, 5]}
        intensity={1.7}
        color="#FFFFFF"
        castShadow
        shadow-mapSize={[512, 512]}
      />
      {/* Océano ártico */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.18, 0]} receiveShadow>
        <planeGeometry args={[36, 36]} />
        <meshStandardMaterial color="#0369A1" roughness={0.35} metalness={0.18} />
      </mesh>
      {/* Isla nevada de Wrangel */}
      <mesh position={[0, -0.12, -0.5]} scale={[1.25, 0.28, 1.0]} receiveShadow>
        <cylinderGeometry args={[3.4, 3.9, 1.4, 18]} />
        <meshStandardMaterial color="#F8FAFC" roughness={0.92} />
      </mesh>
      {/* Glaciares / picos helados al fondo */}
      <mesh position={[-2.2, 1.45, -3.6]} rotation={[0, 0.4, 0]} castShadow receiveShadow>
        <coneGeometry args={[1.65, 3.1, 6]} />
        <meshStandardMaterial color="#7DD3FC" roughness={0.62} />
      </mesh>
      <mesh position={[2.4, 1.75, -4.1]} rotation={[0, -0.3, 0]} castShadow receiveShadow>
        <coneGeometry args={[1.85, 3.6, 6]} />
        <meshStandardMaterial color="#38BDF8" roughness={0.58} />
      </mesh>
      {/* Mamuts sobrevivientes en Wrangel */}
      <WoollyMammoth3D position={[1.38, 0.08, -0.95]} rotationY={-0.65} scale={0.96} t={t} />
      <WoollyMammoth3D position={[-1.55, 0.08, -1.85]} rotationY={0.75} scale={0.66} t={t + 1.3} />
      {/* Nieve 3D cayendo */}
      {snowflakes.map(([sx, sy, sz], i) => (
        <mesh key={i} position={[sx, sy, sz]}>
          <sphereGeometry args={[0.055, 6, 6]} />
          <meshBasicMaterial color="#FFFFFF" transparent opacity={0.85} />
        </mesh>
      ))}
      <group position={[-0.08, 0.08, 0.55]}>{children}</group>
    </>
  );
};

export const DioramaSets3D: React.FC<DioramaSetProps> = ({
  backgroundId,
  sceneFrame,
  sceneDurationFrames = 90,
  interactiveProps3d,
  crowdCount,
  worldSpec,
  children,
}) => {
  const { fps } = useVideoConfig();
  const t = sceneFrame / Math.max(1, fps);
  const progress = Math.min(1, Math.max(0, sceneFrame / Math.max(1, sceneDurationFrames)));

  if (NARRATIVE_STAGE3D_BACKGROUNDS.has(backgroundId)) {
    return (
      <DioramaSetsNarrative3D
        backgroundId={backgroundId}
        t={t}
        progress={progress}
        interactiveProps3d={interactiveProps3d}
        crowdCount={crowdCount}
        worldSpec={worldSpec}
      >
        {children}
      </DioramaSetsNarrative3D>
    );
  }

  const combinedChildren = (
    <>
      {children}
      <InteractiveProps3D propsList={interactiveProps3d} t={t} progress={progress} />
    </>
  );

  switch (backgroundId) {
    case "stage3d_studio":
      return <StudioSet3D t={t}>{combinedChildren}</StudioSet3D>;
    case "stage3d_hospital_night":
      return <HospitalNightSet3D t={t}>{combinedChildren}</HospitalNightSet3D>;
    case "stage3d_rural_clinic":
      return <RuralClinicSet3D t={t}>{combinedChildren}</RuralClinicSet3D>;
    case "stage3d_boardroom":
      return <BoardroomSet3D t={t}>{combinedChildren}</BoardroomSet3D>;
    case "stage3d_egypt_village":
      return <EgyptVillageSet3D t={t}>{combinedChildren}</EgyptVillageSet3D>;
    case "stage3d_lab_tech":
      return <LabTechSet3D t={t}>{combinedChildren}</LabTechSet3D>;
    case "stage3d_dark_street":
      return <DarkStreetSet3D t={t}>{combinedChildren}</DarkStreetSet3D>;
    case "stage3d_giza_pyramids":
      return <GizaPyramidsSet3D t={t}>{combinedChildren}</GizaPyramidsSet3D>;
    case "stage3d_wrangel_ice_island":
      return <WrangelIceIslandSet3D t={t}>{combinedChildren}</WrangelIceIslandSet3D>;
    case "stage3d_office_desk":
    default:
      return <OfficeDeskSet3D t={t}>{combinedChildren}</OfficeDeskSet3D>;
  }
};
