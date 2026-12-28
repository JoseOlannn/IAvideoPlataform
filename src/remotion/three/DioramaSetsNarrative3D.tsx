import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import type { InteractiveProp3DSpec } from "../../types/video";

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

/** Obrero egipcio secundario 3D (multitud animada en rampa) */
const BackgroundWorker3D: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  t: number;
  phase: number;
  skin?: string;
}> = ({ position, rotationY = 0, t, phase, skin = "#C68642" }) => {
  const tug = Math.sin(t * 4.5 + phase);
  const lean = -0.25 - Math.max(0, tug) * 0.2;
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={[0.58, 0.58, 0.58]}>
      {/* Piernas */}
      <mesh position={[-0.14, 0.36, 0]} rotation={[-0.25, 0, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.06, 0.72, 6]} />
        <meshStandardMaterial color={skin} />
      </mesh>
      <mesh position={[0.14, 0.36, 0]} rotation={[0.25, 0, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.06, 0.72, 6]} />
        <meshStandardMaterial color={skin} />
      </mesh>
      {/* Faldellín */}
      <mesh position={[0, 0.72, 0]} castShadow>
        <cylinderGeometry args={[0.26, 0.32, 0.34, 8]} />
        <meshStandardMaterial color="#F8FAFC" />
      </mesh>
      {/* Torso + cabeza inclinados jalando */}
      <group position={[0, 1.05, 0]} rotation={[lean, 0, 0]}>
        <mesh castShadow>
          <capsuleGeometry args={[0.24, 0.44, 6, 8]} />
          <meshStandardMaterial color={skin} />
        </mesh>
        <mesh position={[0, 0.52, 0]} castShadow>
          <sphereGeometry args={[0.24, 8, 8]} />
          <meshStandardMaterial color={skin} />
        </mesh>
        <mesh position={[0, 0.62, -0.02]}>
          <sphereGeometry args={[0.23, 8, 8]} />
          <meshStandardMaterial color="#1F1612" />
        </mesh>
        <mesh position={[-0.25, 0.2, 0.26]} rotation={[1.2, 0, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 0.5, 6]} />
          <meshStandardMaterial color={skin} />
        </mesh>
        <mesh position={[0.25, 0.2, 0.26]} rotation={[1.2, 0, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 0.5, 6]} />
          <meshStandardMaterial color={skin} />
        </mesh>
      </group>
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
        if (p.animate === "slide_x") ax += Math.sin(progress * Math.PI) * 1.2;
        if (p.animate === "slide_z") az -= progress * 1.5;
        if (p.animate === "swing") rz = Math.sin(t * 2.2) * 0.22;
        if (p.animate === "lever_tilt") rz = Math.sin(t * 2.1) * 0.28;
        const col = p.color || "#D6B174";

        return (
          <group key={p.id} position={[ax, ay, az]} rotation={[0, ry, rz]} scale={[s, s, s]}>
            {p.type === "stone_block" ? (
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
                {/* Fulcro triangular en y=0 */}
                <mesh position={[0, 0.36, 0]} castShadow>
                  <coneGeometry args={[0.42, 0.72, 3]} />
                  <meshStandardMaterial color="#FACC15" roughness={0.4} />
                </mesh>
                {/* Viga que se inclina */}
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
              <group>
                <mesh position={[0, 0.45, 0]} castShadow>
                  <cylinderGeometry args={[0.32, 0.2, 0.9, 10]} />
                  <meshStandardMaterial color="#451A03" metalness={0.6} roughness={0.45} />
                </mesh>
                <mesh position={[0, 1.05, 0]} scale={[1, 1 + Math.sin(t * 14) * 0.16, 1]}>
                  <coneGeometry args={[0.22, 0.48, 8]} />
                  <meshBasicMaterial color="#F97316" />
                </mesh>
                <pointLight position={[0, 1.25, 0]} intensity={2.2} color="#FB923C" distance={6} />
              </group>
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

/** 1. Gran obra de la pirámide de Guiza (rampa, bloque en ascenso, multitud 3D, polvo) */
const EgyptPyramidSite3D: React.FC<{ t: number; progress: number; children?: React.ReactNode }> = ({
  t,
  progress,
  children,
}) => {
  const stoneTex = useTex("egypt-site-stone", 256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#D4A359";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(110, 68, 22, 0.45)";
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

  const blockSlide = (progress * 1.9 + (t * 0.18) % 0.6) % 2.4;
  const dust = Array.from({ length: 18 }, (_, i) => [
    ((i * 1.7) % 8) - 4,
    0.4 + ((t * 0.8 + i * 0.4) % 3.2),
    -1.2 - (i % 4) * 0.8,
  ] as [number, number, number]);

  return (
    <>
      <color attach="background" args={["#60A5FA"]} />
      <fog attach="fog" args={["#FDE68A", 11, 30]} />
      <ambientLight intensity={0.68} color="#FEF3C7" />
      <directionalLight position={[7, 10, 5]} intensity={2.05} color="#FFFBEB" castShadow shadow-mapSize={[512, 512]} />
      {/* Sol */}
      <mesh position={[-3.2, 6.2, -10.5]}>
        <sphereGeometry args={[1.05, 16, 16]} />
        <meshBasicMaterial color="#FEF08A" />
      </mesh>
      {/* Suelo arenoso */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#E5BA68" roughness={0.96} />
      </mesh>
      {/* Pirámide escalonada en construcción */}
      {[0, 1, 2, 3, 4].map((tier) => (
        <mesh
          key={tier}
          position={[-0.3, 0.55 + tier * 0.92, -4.4]}
          rotation={[0, Math.PI / 4, 0]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[6.2 - tier * 1.05, 0.92, 6.2 - tier * 1.05]} />
          <meshStandardMaterial color="#FFFFFF" map={stoneTex ?? undefined} roughness={0.9} />
        </mesh>
      ))}
      {/* Rampa de construcción */}
      <mesh position={[1.45, 0.95, -2.55]} rotation={[0.42, -0.35, 0]} receiveShadow castShadow>
        <boxGeometry args={[2.1, 0.45, 5.4]} />
        <meshStandardMaterial color="#C89B54" roughness={0.95} />
      </mesh>
      {/* Bloque monumental subiendo por la rampa */}
      <mesh
        position={[1.9 - blockSlide * 0.35, 0.65 + blockSlide * 0.68, -0.8 - blockSlide * 1.15]}
        rotation={[0.42, -0.35, 0]}
        castShadow
      >
        <boxGeometry args={[1.15, 0.72, 0.85]} />
        <meshStandardMaterial color="#B58947" roughness={0.9} />
      </mesh>
      {/* Multitud de obreros 3D jalando cuerda en la rampa */}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <BackgroundWorker3D
          key={i}
          position={[-1.4 + i * 0.58, 0, -1.7 - (i % 2) * 0.55]}
          rotationY={Math.PI * 0.25}
          t={t}
          phase={i * 0.7}
        />
      ))}
      {/* Cuerda tensa hacia el bloque */}
      <mesh position={[0.1, 0.92, -1.65]} rotation={[0, -0.25, Math.PI / 2 - 0.12]}>
        <cylinderGeometry args={[0.04, 0.04, 3.8, 6]} />
        <meshStandardMaterial color="#92400E" />
      </mesh>
      {/* Palmera lejana */}
      <group position={[-3.3, 0, -2.6]}>
        <mesh position={[0, 1.8, 0]} rotation={[0, 0, -0.1]} castShadow>
          <cylinderGeometry args={[0.12, 0.19, 3.6, 8]} />
          <meshStandardMaterial color="#78350F" />
        </mesh>
        {[0, 1.4, 2.8, 4.2, 5.4].map((ang, i) => (
          <mesh key={i} position={[Math.cos(ang) * 0.55, 3.55, Math.sin(ang) * 0.55]} rotation={[0.45, -ang, 0]}>
            <boxGeometry args={[1.15, 0.09, 0.28]} />
            <meshStandardMaterial color="#15803D" />
          </mesh>
        ))}
      </group>
      {/* Polvo desértico en suspensión */}
      {dust.map(([dx, dy, dz], i) => (
        <mesh key={i} position={[dx, dy, dz]}>
          <sphereGeometry args={[0.055, 6, 6]} />
          <meshBasicMaterial color="#FEF3C7" transparent opacity={0.42} />
        </mesh>
      ))}
      <group position={[0, 0, 0.2]}>{children}</group>
    </>
  );
};

/** 2. Cantera y taller de canteros egipcios */
const EgyptQuarryWorkshop3D: React.FC<{ t: number; children?: React.ReactNode }> = ({ t, children }) => {
  const papyrusTex = useTex("papyrus-plan", 256, 128, (ctx, w, h) => {
    ctx.fillStyle = "#FEF3C7";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#78350F";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(w * 0.2, h * 0.85);
    ctx.lineTo(w * 0.5, h * 0.2);
    ctx.lineTo(w * 0.8, h * 0.85);
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = "#92400E";
    ctx.font = "bold 20px sans-serif";
    ctx.fillText("146m · 2.3M", 72, 118);
  });

  const spark = Math.abs(Math.sin(t * 7.2));
  return (
    <>
      <color attach="background" args={["#F59E0B"]} />
      <fog attach="fog" args={["#FDE68A", 10, 24]} />
      <ambientLight intensity={0.62} color="#FEF3C7" />
      <directionalLight position={[5, 8, 5]} intensity={1.9} color="#FFF7ED" castShadow shadow-mapSize={[512, 512]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[32, 32]} />
        <meshStandardMaterial color="#D6B06C" roughness={0.95} />
      </mesh>
      {/* Pared escalonada de cantera */}
      <mesh position={[0, 2.2, -3.5]} receiveShadow>
        <boxGeometry args={[12, 4.8, 1.4]} />
        <meshStandardMaterial color="#C69C53" roughness={0.94} />
      </mesh>
      {/* Bloques tallados en y=0 */}
      <mesh position={[-1.45, 0.5, -0.75]} castShadow receiveShadow>
        <boxGeometry args={[1.3, 1.0, 0.95]} />
        <meshStandardMaterial color="#E0BA74" roughness={0.9} />
      </mesh>
      <mesh position={[1.65, 0.45, -1.4]} castShadow receiveShadow>
        <boxGeometry args={[1.2, 0.9, 0.9]} />
        <meshStandardMaterial color="#C89E54" roughness={0.9} />
      </mesh>
      {/* Trineo de madera */}
      <mesh position={[-1.45, 0.08, -0.75]} castShadow>
        <boxGeometry args={[1.65, 0.14, 1.25]} />
        <meshStandardMaterial color="#78350F" roughness={0.85} />
      </mesh>
      {/* Mesa de planos de papiro */}
      <group position={[1.35, 0, 0.4]}>
        <mesh position={[0, 0.65, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.35, 0.12, 0.85]} />
          <meshStandardMaterial color="#92400E" />
        </mesh>
        <mesh position={[0, 0.72, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.1, 0.62]} />
          <meshBasicMaterial map={papyrusTex ?? undefined} />
        </mesh>
      </group>
      {/* Chispas de cincel */}
      {spark > 0.65 ? (
        <mesh position={[-0.75, 1.12, -0.5]}>
          <octahedronGeometry args={[0.12 * spark, 0]} />
          <meshBasicMaterial color="#FEF08A" />
        </mesh>
      ) : null}
      <group position={[0, 0, 0.15]}>{children}</group>
    </>
  );
};

/** 3. Sala hipóstila del palacio egipcio (columnas, braseros, maqueta de pirámide) */
const EgyptPalaceHall3D: React.FC<{ t: number; children?: React.ReactNode }> = ({ t, children }) => {
  const glyphTex = useTex("egypt-glyphs", 256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#B45309";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#FEF3C7";
    for (let y = 24; y < h; y += 44) {
      ctx.fillRect(28, y, 36, 18);
      ctx.beginPath();
      ctx.arc(110, y + 9, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(154, y, 48, 12);
    }
  });

  const flame = 1 + Math.sin(t * 13) * 0.18;
  return (
    <>
      <color attach="background" args={["#1C1917"]} />
      <fog attach="fog" args={["#451A03", 8, 22]} />
      <ambientLight intensity={0.45} color="#FED7AA" />
      <directionalLight position={[0, 8, 6]} intensity={1.35} color="#FDE68A" castShadow shadow-mapSize={[512, 512]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[28, 28]} />
        <meshStandardMaterial color="#78350F" roughness={0.62} />
      </mesh>
      <mesh position={[0, 3.6, -3.8]} receiveShadow>
        <boxGeometry args={[14, 7.6, 0.3]} />
        <meshStandardMaterial color="#FFFFFF" map={glyphTex ?? undefined} roughness={0.85} />
      </mesh>
      {/* Columnas monumentales */}
      {[-2.8, 2.8].map((cx, i) => (
        <group key={i} position={[cx, 0, -2.1]}>
          <mesh position={[0, 2.6, 0]} castShadow>
            <cylinderGeometry args={[0.42, 0.5, 5.2, 14]} />
            <meshStandardMaterial color="#D97706" roughness={0.8} />
          </mesh>
          <mesh position={[0, 5.2, 0]}>
            <cylinderGeometry args={[0.72, 0.42, 0.55, 12]} />
            <meshStandardMaterial color="#1D4ED8" roughness={0.6} />
          </mesh>
        </group>
      ))}
      {/* Braseros encendidos */}
      {[-1.75, 1.75].map((bx, i) => (
        <group key={i} position={[bx, 0, -1.2]}>
          <mesh position={[0, 0.55, 0]} castShadow>
            <cylinderGeometry args={[0.28, 0.18, 1.1, 10]} />
            <meshStandardMaterial color="#451A03" metalness={0.6} roughness={0.4} />
          </mesh>
          <mesh position={[0, 1.25, 0]} scale={[flame, flame * 1.1, flame]}>
            <coneGeometry args={[0.18, 0.42, 8]} />
            <meshBasicMaterial color="#F97316" />
          </mesh>
          <pointLight position={[0, 1.45, 0]} intensity={2.4} color="#FB923C" distance={7} />
        </group>
      ))}
      {/* Maqueta piramidal dorada sobre pedestal */}
      <group position={[0, 0, -1.45]}>
        <mesh position={[0, 0.55, 0]} castShadow>
          <boxGeometry args={[1.1, 1.1, 1.1]} />
          <meshStandardMaterial color="#292524" roughness={0.5} />
        </mesh>
        <mesh position={[0, 1.62, 0]} rotation={[0, Math.PI / 4 + t * 0.25, 0]} castShadow>
          <coneGeometry args={[0.72, 1.05, 4]} />
          <meshStandardMaterial color="#F59E0B" metalness={0.7} roughness={0.28} />
        </mesh>
      </group>
      <group position={[0, 0, 0.45]}>{children}</group>
    </>
  );
};

/** 4. Callejón noir lluvioso con farola parpadeante y puerta metálica que se abre */
const NoirRainyAlley3D: React.FC<{ t: number; progress: number; children?: React.ReactNode }> = ({
  t,
  progress,
  children,
}) => {
  const flicker = Math.sin(t * 21) > 0.72 ? 0.55 : 1.0;
  const doorAngle = -Math.min(1.15, Math.max(0, (progress - 0.15) * 1.45));
  const rain = Array.from({ length: 34 }, (_, i) => [
    ((i * 1.37) % 6.8) - 3.4,
    6.4 - ((t * 9.5 + i * 0.73) % 6.4),
    ((i * 0.91) % 4.6) - 2.0,
  ] as [number, number, number]);

  return (
    <>
      <color attach="background" args={["#090D16"]} />
      <fog attach="fog" args={["#0F172A", 6, 20]} />
      <ambientLight intensity={0.42} color="#94A3B8" />
      <directionalLight position={[-4, 8, 4]} intensity={1.15} color="#CBD5E1" castShadow shadow-mapSize={[512, 512]} />
      {/* Adoquines húmedos */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[28, 28]} />
        <meshStandardMaterial color="#1E293B" roughness={0.28} metalness={0.35} />
      </mesh>
      {/* Muros de ladrillo del callejón */}
      <mesh position={[-3.3, 3.2, -1.5]} receiveShadow>
        <boxGeometry args={[0.8, 6.8, 12]} />
        <meshStandardMaterial color="#27272A" roughness={0.88} />
      </mesh>
      <mesh position={[3.3, 3.2, -1.5]} receiveShadow>
        <boxGeometry args={[0.8, 6.8, 12]} />
        <meshStandardMaterial color="#18181B" roughness={0.88} />
      </mesh>
      {/* Fondo con puerta metálica articulada */}
      <mesh position={[0, 3.2, -3.5]} receiveShadow>
        <boxGeometry args={[7.2, 6.8, 0.4]} />
        <meshStandardMaterial color="#1E293B" roughness={0.85} />
      </mesh>
      {/* Hueco iluminado detrás de la puerta */}
      <mesh position={[0, 1.45, -3.28]}>
        <planeGeometry args={[1.65, 2.8]} />
        <meshBasicMaterial color="#FDE68A" />
      </mesh>
      {/* Hoja de puerta que gira realmente */}
      <group position={[-0.82, 0, -3.2]} rotation={[0, doorAngle, 0]}>
        <mesh position={[0.82, 1.45, 0]} castShadow>
          <boxGeometry args={[1.65, 2.85, 0.12]} />
          <meshStandardMaterial color="#334155" metalness={0.55} roughness={0.4} />
        </mesh>
      </group>
      {/* Farola con cono volumétrico */}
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
          <meshBasicMaterial color="#FEF08A" transparent opacity={0.14 * flicker} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
        <pointLight position={[0.42, 4.1, 0]} intensity={2.8 * flicker} color="#FDE68A" distance={9} />
      </group>
      {/* Lluvia 3D intensa */}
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
  const boardTex = useTex("evidence-board", 256, 160, (ctx, w, h) => {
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

  const swing = Math.sin(t * 1.9) * 0.18;
  return (
    <>
      <color attach="background" args={["#0F172A"]} />
      <fog attach="fog" args={["#1E293B", 8, 22]} />
      <ambientLight intensity={0.44} color="#CBD5E1" />
      <directionalLight position={[2, 7, 5]} intensity={1.25} color="#FEF3C7" castShadow shadow-mapSize={[512, 512]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[24, 24]} />
        <meshStandardMaterial color="#1E1B18" roughness={0.78} />
      </mesh>
      <mesh position={[0, 3.2, -3.0]} receiveShadow>
        <boxGeometry args={[12, 7, 0.3]} />
        <meshStandardMaterial color="#1E293B" roughness={0.85} />
      </mesh>
      {/* Engranajes gigantes de latón girando */}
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
      {/* Tablero de evidencias con hilos rojos */}
      <mesh position={[1.45, 2.85, -2.75]}>
        <boxGeometry args={[2.7, 1.75, 0.12]} />
        <meshBasicMaterial map={boardTex ?? undefined} />
      </mesh>
      {/* Lámpara colgante oscilante */}
      <group position={[0, 5.2, -0.4]} rotation={[0, 0, swing]}>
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

/** 6. Corredor profundo con arcos y fluorescentes parpadeantes */
const NoirCorridor3D: React.FC<{ t: number; children?: React.ReactNode }> = ({ t, children }) => {
  const pulse = Math.sin(t * 17) > 0.68 ? 0.35 : 1.0;
  return (
    <>
      <color attach="background" args={["#0B1120"]} />
      <fog attach="fog" args={["#0F172A", 5, 18]} />
      <ambientLight intensity={0.4} color="#94A3B8" />
      <directionalLight position={[0, 6, 6]} intensity={1.1} color="#E0F2FE" castShadow shadow-mapSize={[512, 512]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[18, 28]} />
        <meshStandardMaterial color="#1E293B" roughness={0.5} />
      </mesh>
      {/* Arcos en perspectiva real */}
      {[-1.5, -3.8, -6.1, -8.4].map((az, i) => (
        <group key={i} position={[0, 0, az]}>
          <mesh position={[-2.5, 2.5, 0]} castShadow>
            <boxGeometry args={[0.6, 5.2, 0.5]} />
            <meshStandardMaterial color="#334155" roughness={0.85} />
          </mesh>
          <mesh position={[2.5, 2.5, 0]} castShadow>
            <boxGeometry args={[0.6, 5.2, 0.5]} />
            <meshStandardMaterial color="#334155" roughness={0.85} />
          </mesh>
          <mesh position={[0, 4.95, 0]}>
            <boxGeometry args={[5.6, 0.55, 0.5]} />
            <meshStandardMaterial color="#334155" />
          </mesh>
          <mesh position={[0, 4.62, 0]}>
            <boxGeometry args={[1.6, 0.08, 0.14]} />
            <meshBasicMaterial color={i % 2 === 0 ? "#BAE6FD" : "#FDE68A"} transparent opacity={i === 1 ? pulse : 0.85} />
          </mesh>
        </group>
      ))}
      {/* Luz roja de alerta al fondo */}
      <pointLight position={[0, 2.4, -7.8]} intensity={3.0} color="#EF4444" distance={8} />
      <mesh position={[0, 1.5, -9.2]}>
        <planeGeometry args={[1.8, 3.0]} />
        <meshBasicMaterial color="#991B1B" />
      </mesh>
      <group position={[0, 0, 0.3]}>{children}</group>
    </>
  );
};

/** 7. Laboratorio de física educativo con palanca real animada y pizarra técnica */
const EduPhysicsLab3D: React.FC<{ t: number; children?: React.ReactNode }> = ({ t, children }) => {
  const boardTex = useTex("physics-board", 256, 144, (ctx, w, h) => {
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

  const tilt = Math.sin(t * 2.0) * 0.2;
  return (
    <>
      <color attach="background" args={["#E0F2FE"]} />
      <fog attach="fog" args={["#BAE6FD", 12, 28]} />
      <ambientLight intensity={0.72} color="#FFFFFF" />
      <directionalLight position={[5, 9, 6]} intensity={1.65} color="#FFFBEB" castShadow shadow-mapSize={[512, 512]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[28, 28]} />
        <meshStandardMaterial color="#CBD5E1" roughness={0.62} />
      </mesh>
      <mesh position={[0, 3.3, -3.2]} receiveShadow>
        <boxGeometry args={[14, 7.2, 0.3]} />
        <meshStandardMaterial color="#F8FAFC" roughness={0.85} />
      </mesh>
      {/* Pizarra científica */}
      <mesh position={[0, 3.35, -2.96]}>
        <boxGeometry args={[3.9, 2.1, 0.08]} />
        <meshBasicMaterial map={boardTex ?? undefined} />
      </mesh>
      {/* Aparato de palanca en suelo y=0 */}
      <group position={[0, 0, -1.25]}>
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

/** 8. Escenario holográfico de enfoque de objeto (diagramas de fuerza 3D sin clon central) */
const EduHologramStage3D: React.FC<{ t: number; children?: React.ReactNode }> = ({ t, children }) => {
  const tilt = Math.sin(t * 1.9) * 0.24;
  return (
    <>
      <color attach="background" args={["#0B1224"]} />
      <fog attach="fog" args={["#0F172A", 10, 26]} />
      <ambientLight intensity={0.55} color="#BAE6FD" />
      <directionalLight position={[4, 8, 5]} intensity={1.6} color="#FFFFFF" castShadow shadow-mapSize={[512, 512]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[30, 30]} />
        <meshStandardMaterial color="#0F172A" roughness={0.45} metalness={0.35} />
      </mesh>
      {/* Plataforma circular luminosa */}
      <mesh position={[0, 0.08, -0.4]} receiveShadow>
        <cylinderGeometry args={[2.6, 2.8, 0.16, 28]} />
        <meshStandardMaterial color="#1E293B" emissive="#0284C7" emissiveIntensity={0.28} />
      </mesh>
      {/* Modelo 3D héroe: palanca + vectores de fuerza + barras de torque */}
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
          {/* Vector de fuerza descendente animado */}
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

/** 9. Taller educativo colaborativo para dos personajes */
const EduWorkshopStudio3D: React.FC<{ t: number; children?: React.ReactNode }> = ({ t, children }) => {
  return (
    <>
      <color attach="background" args={["#1E293B"]} />
      <fog attach="fog" args={["#1E293B", 11, 26]} />
      <ambientLight intensity={0.65} color="#FEF3C7" />
      <directionalLight position={[5, 9, 5]} intensity={1.55} color="#FFFBEB" castShadow shadow-mapSize={[512, 512]} />
      <pointLight position={[-3, 3.2, -1]} intensity={1.8} color="#38BDF8" distance={9} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[28, 28]} />
        <meshStandardMaterial color="#334155" roughness={0.75} />
      </mesh>
      <mesh position={[0, 3.3, -3.2]} receiveShadow>
        <boxGeometry args={[14, 7.2, 0.3]} />
        <meshStandardMaterial color="#0F172A" roughness={0.8} />
      </mesh>
      {/* Engranajes de muestra */}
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
      {/* Banco de prototipos al fondo */}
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
