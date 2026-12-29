import React from "react";
import * as THREE from "three";
import stageColliders from "./stageColliders.json";
import { LivingExtra3D, SkyDome3D, useTex } from "./shared";

/**
 * AI Environment Generator (6.0 — 100% procedural, $0.00):
 * Construye escenarios dinámicos según época, ubicación, iluminación y escala de extras
 * sin depender únicamente de los 3 sets clásicos (Egipto / Noir / Laboratorio).
 */

const CypressTree3D: React.FC<{ position: [number, number, number]; scale?: number; t: number }> = ({
  position,
  scale = 1,
  t,
}) => {
  const sway = Math.sin(t * 1.5 + position[0]) * 0.03;
  return (
    <group position={position} scale={[scale, scale, scale]} rotation={[0, 0, sway]}>
      <mesh position={[0, 0.6, 0]} castShadow>
        <cylinderGeometry args={[0.11, 0.15, 1.2, 8]} />
        <meshStandardMaterial color="#5C3A21" roughness={0.9} />
      </mesh>
      <mesh position={[0, 2.35, 0]} castShadow>
        <coneGeometry args={[0.48, 3.1, 10]} />
        <meshStandardMaterial color="#166534" roughness={0.86} />
      </mesh>
      <mesh position={[0, 3.1, 0]}>
        <coneGeometry args={[0.34, 1.8, 10]} />
        <meshStandardMaterial color="#15803D" roughness={0.84} />
      </mesh>
    </group>
  );
};

/** Escenario modular romano: acueducto monumental de 2 niveles con arcos de medio punto, canal con agua fluyendo y extras romanos */
export const ModularAncientRomanSet3D: React.FC<{
  t: number;
  crowdCount?: number;
  children?: React.ReactNode;
}> = ({ t, crowdCount = 8, children }) => {
  const stoneTex = useTex("roman-travertine-v1", 256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#D6C6A8";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(92, 74, 52, 0.5)";
    ctx.lineWidth = 3;
    for (let y = 0; y < h; y += 24) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
      const off = ((y / 24) % 2) * 24;
      for (let x = off; x < w; x += 48) {
        ctx.fillStyle = (x + y) % 96 === 0 ? "rgba(255,250,235,0.2)" : "rgba(110,92,68,0.12)";
        ctx.fillRect(x + 2, y + 2, 44, 20);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 24);
        ctx.stroke();
      }
    }
  });
  const cobbleTex = useTex("roman-road-v1", 256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#9E8D72";
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 28) {
      const off = ((y / 28) % 2) * 20;
      for (let x = -16; x < w + 16; x += 40) {
        ctx.fillStyle = (x + y) % 80 === 0 ? "#B5A58B" : "#877559";
        ctx.fillRect(x + off + 2, y + 2, 34, 22);
      }
    }
    ctx.fillStyle = "rgba(52, 118, 42, 0.25)";
    ctx.fillRect(0, 0, w, 16);
    ctx.fillRect(0, h - 16, w, 16);
  });
  if (cobbleTex) {
    cobbleTex.wrapS = THREE.RepeatWrapping;
    cobbleTex.wrapT = THREE.RepeatWrapping;
    cobbleTex.repeat.set(7, 7);
  }
  if (stoneTex) {
    stoneTex.wrapS = THREE.RepeatWrapping;
    stoneTex.wrapT = THREE.RepeatWrapping;
    stoneTex.repeat.set(2, 2);
  }

  const waterOffset = (t * 2.2) % 1.6;
  const extraCount = Math.max(6, Math.min(12, crowdCount));

  return (
    <>
      <SkyDome3D top="#0369A1" mid="#60A5FA" horizon="#FDE68A" clouds />
      <fog attach="fog" args={["#E0F2FE", 16, 42]} />
      <hemisphereLight args={["#E0F2FE", "#78716C", 0.78]} />
      <directionalLight position={[7, 11, 6]} intensity={2.05} color="#FFFBEB" castShadow shadow-mapSize={[512, 512]} shadow-bias={-0.0006} shadow-normalBias={0.045} />

      {/* Calzada romana y pradera */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[52, 52]} />
        <meshStandardMaterial color="#FFFFFF" map={cobbleTex ?? undefined} roughness={0.92} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -6.5]} receiveShadow>
        <planeGeometry args={[52, 18]} />
        <meshStandardMaterial color="#4D7C0F" roughness={0.95} />
      </mesh>

      {/* Acueducto romano monumental de 2 niveles con arcos de medio punto */}
      <group position={[0, 0, -4.4]}>
        {/* Nivel 1: 5 pilares + 4 arcos */}
        {[-5.6, -2.8, 0, 2.8, 5.6].map((px, i) => (
          <mesh key={`p1-${i}`} position={[px, 1.85, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.92, 3.7, 1.45]} />
            <meshStandardMaterial color="#FFFFFF" map={stoneTex ?? undefined} roughness={0.86} />
          </mesh>
        ))}
        {[-4.2, -1.4, 1.4, 4.2].map((ax, i) => (
          <mesh key={`a1-${i}`} position={[ax, 2.55, 0]} rotation={[0, 0, 0]} castShadow>
            <torusGeometry args={[1.02, 0.34, 8, 16, Math.PI]} />
            <meshStandardMaterial color="#FFFFFF" map={stoneTex ?? undefined} roughness={0.84} />
          </mesh>
        ))}
        {/* Cornisa intermedia */}
        <mesh position={[0, 3.72, 0]} castShadow receiveShadow>
          <boxGeometry args={[13.6, 0.38, 1.68]} />
          <meshStandardMaterial color="#C8B696" roughness={0.84} />
        </mesh>
        {/* Nivel 2: arcos superiores */}
        {[-4.9, -2.45, 0, 2.45, 4.9].map((px, i) => (
          <mesh key={`p2-${i}`} position={[px, 4.75, 0]} castShadow>
            <boxGeometry args={[0.58, 1.7, 1.25]} />
            <meshStandardMaterial color="#FFFFFF" map={stoneTex ?? undefined} roughness={0.86} />
          </mesh>
        ))}
        {[-3.67, -1.22, 1.22, 3.67].map((ax, i) => (
          <mesh key={`a2-${i}`} position={[ax, 5.05, 0]} castShadow>
            <torusGeometry args={[0.88, 0.24, 8, 16, Math.PI]} />
            <meshStandardMaterial color="#FFFFFF" map={stoneTex ?? undefined} roughness={0.84} />
          </mesh>
        ))}
        {/* Canal superior (specus) + agua cristalina animada */}
        <mesh position={[0, 5.95, 0]} castShadow>
          <boxGeometry args={[13.8, 0.56, 1.5]} />
          <meshStandardMaterial color="#D6C6A8" roughness={0.82} />
        </mesh>
        <mesh position={[waterOffset - 0.8, 6.26, 0]}>
          <boxGeometry args={[13.4, 0.14, 0.92]} />
          <meshStandardMaterial color="#38BDF8" emissive="#0284C7" emissiveIntensity={0.28} roughness={0.18} metalness={0.35} />
        </mesh>
      </group>

      {/* Cipreses mediterráneos */}
      <CypressTree3D position={[-4.2, 0, -2.8]} scale={1.15} t={t} />
      <CypressTree3D position={[4.1, 0, -3.0]} scale={1.0} t={t} />
      <CypressTree3D position={[-2.2, 0, -7.8]} scale={1.25} t={t} />
      <CypressTree3D position={[2.8, 0, -8.2]} scale={1.1} t={t} />

      {/* Extras romanos vivos centrados (cero recorte en bordes laterales) */}
      {Array.from({ length: extraCount }, (_, i) => (
        <LivingExtra3D
          key={`rm-${i}`}
          position={[-1.55 + (i % 6) * 0.62, 0, -2.6 - Math.floor(i / 6) * 0.88]}
          rotationY={i % 2 === 0 ? 0.95 : -0.95}
          t={t}
          phase={i * 0.72}
          skin={i % 2 === 0 ? "#E0B38B" : "#C69063"}
          garmentColor={i % 3 === 0 ? "#B91C1C" : "#F5F0E1"}
          accentColor="#D97706"
          task={i % 3 === 0 ? "build" : "haul"}
          scale={0.54}
        />
      ))}

      {/* Banco de piedra izquierdo y trípode groma de topografía derecho */}
      <mesh position={[-3.05, 0.35, -1.35]} castShadow receiveShadow>
        <boxGeometry args={[1.05, 0.7, 0.75]} />
        <meshStandardMaterial color="#CFC2AB" roughness={0.86} />
      </mesh>
      <group position={[2.85, 0, -1.35]}>
        <mesh position={[0, 0.85, 0]} castShadow>
          <cylinderGeometry args={[0.04, 0.055, 1.7, 8]} />
          <meshStandardMaterial color="#78350F" roughness={0.78} />
        </mesh>
        <mesh position={[0, 1.72, 0]}>
          <boxGeometry args={[0.75, 0.05, 0.05]} />
          <meshStandardMaterial color="#D97706" metalness={0.8} roughness={0.26} />
        </mesh>
        <mesh position={[0, 1.72, 0]}>
          <boxGeometry args={[0.05, 0.05, 0.75]} />
          <meshStandardMaterial color="#D97706" metalness={0.8} roughness={0.26} />
        </mesh>
      </group>

      <group position={[0, 0, stageColliders.sets.stage3d_modular_ancient_roman.childrenOffsetZ]}>{children}</group>
    </>
  );
};

/** Escenario modular cósmico (agujero negro / astrofísica) */
export const ModularSpaceCosmosSet3D: React.FC<{ t: number; children?: React.ReactNode }> = ({ t, children }) => {
  const deckTex = useTex("cosmos-deck-v1", 256, 256, (ctx, w, h) => {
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
  });
  if (deckTex) {
    deckTex.wrapS = THREE.RepeatWrapping;
    deckTex.wrapT = THREE.RepeatWrapping;
    deckTex.repeat.set(6, 6);
  }

  return (
    <>
      <SkyDome3D top="#020617" mid="#090D16" horizon="#1E1B4B" stars />
      <fog attach="fog" args={["#090D16", 12, 34]} />
      <hemisphereLight args={["#7DD3FC", "#1E1B4B", 0.65]} />
      <directionalLight position={[4, 9, 6]} intensity={1.7} color="#E0F2FE" castShadow shadow-mapSize={[512, 512]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[32, 32]} />
        <meshStandardMaterial color="#FFFFFF" map={deckTex ?? undefined} roughness={0.42} metalness={0.45} />
      </mesh>
      <group position={[0, 3.1, -5.6]}>
        <mesh>
          <sphereGeometry args={[1.35, 28, 22]} />
          <meshBasicMaterial color="#020617" />
        </mesh>
        <mesh rotation={[Math.PI / 2 - 0.25, 0, t * 0.55]}>
          <torusGeometry args={[2.25, 0.22, 12, 42]} />
          <meshBasicMaterial color="#F97316" />
        </mesh>
        <mesh rotation={[Math.PI / 2 - 0.25, 0, -t * 0.35]}>
          <torusGeometry args={[2.85, 0.09, 10, 42]} />
          <meshBasicMaterial color="#38BDF8" transparent opacity={0.78} />
        </mesh>
      </group>
      <group position={[0, 0, stageColliders.sets.stage3d_modular_space_cosmos.childrenOffsetZ]}>{children}</group>
    </>
  );
};

/** Escenario modular plaza histórica genérica */
export const ModularHistoricalPlazaSet3D: React.FC<{
  t: number;
  crowdCount?: number;
  children?: React.ReactNode;
}> = ({ t, crowdCount = 6, children }) => {
  const plazaTex = useTex("plaza-floor-v1", 256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#C7B299";
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 32) {
      for (let x = 0; x < w; x += 32) {
        ctx.fillStyle = ((x + y) / 32) % 2 === 0 ? "#D8C6AF" : "#B09A7E";
        ctx.fillRect(x + 1, y + 1, 30, 30);
      }
    }
  });
  if (plazaTex) {
    plazaTex.wrapS = THREE.RepeatWrapping;
    plazaTex.wrapT = THREE.RepeatWrapping;
    plazaTex.repeat.set(6, 6);
  }
  return (
    <>
      <SkyDome3D top="#1D4ED8" mid="#60A5FA" horizon="#FDE68A" clouds />
      <fog attach="fog" args={["#FDE68A", 14, 38]} />
      <hemisphereLight args={["#FEF3C7", "#78350F", 0.78]} />
      <directionalLight position={[6, 10, 6]} intensity={1.95} color="#FFFBEB" castShadow shadow-mapSize={[512, 512]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[42, 42]} />
        <meshStandardMaterial color="#FFFFFF" map={plazaTex ?? undefined} roughness={0.9} />
      </mesh>
      <group position={[0, 0, -4.4]}>
        <mesh position={[0, 2.2, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[1.6, 1.9, 4.4, 8]} />
          <meshStandardMaterial color="#D6C6A8" roughness={0.85} />
        </mesh>
        <mesh position={[0, 4.75, 0]}>
          <coneGeometry args={[2.0, 1.2, 8]} />
          <meshStandardMaterial color="#B45309" roughness={0.78} />
        </mesh>
      </group>
      {Array.from({ length: Math.max(4, Math.min(10, crowdCount)) }, (_, i) => (
        <LivingExtra3D
          key={`plz-${i}`}
          position={[-1.45 + (i % 5) * 0.72, 0, -2.6 - Math.floor(i / 5) * 0.85]}
          rotationY={i % 2 === 0 ? 0.85 : -0.85}
          t={t}
          phase={i * 0.8}
          garmentColor={i % 2 === 0 ? "#1D4ED8" : "#B45309"}
          task="walk"
          scale={0.54}
        />
      ))}
      <group position={[0, 0, stageColliders.sets.stage3d_modular_historical_plaza.childrenOffsetZ]}>{children}</group>
    </>
  );
};

/** Escenario modular observatorio científico */
export const ModularScienceObservatorySet3D: React.FC<{ t: number; children?: React.ReactNode }> = ({ t, children }) => {
  const floorTex = useTex("obs-floor-v1", 256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#1E293B";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(56,189,248,0.3)";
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
  return (
    <>
      <SkyDome3D top="#020617" mid="#0F172A" horizon="#1E3A8A" stars />
      <fog attach="fog" args={["#0F172A", 11, 28]} />
      <hemisphereLight args={["#BAE6FD", "#0F172A", 0.72]} />
      <directionalLight position={[5, 9, 6]} intensity={1.65} color="#E0F2FE" castShadow shadow-mapSize={[512, 512]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[28, 28]} />
        <meshStandardMaterial color="#FFFFFF" map={floorTex ?? undefined} roughness={0.5} metalness={0.3} />
      </mesh>
      <mesh position={[0, 2.8, -4.9]}>
        <boxGeometry args={[12, 6, 0.4]} />
        <meshStandardMaterial color="#1E293B" roughness={0.78} />
      </mesh>
      <mesh position={[0, 0.65, -2.1]} castShadow>
        <boxGeometry args={[4.2, 1.3, 0.9]} />
        <meshStandardMaterial color="#334155" roughness={0.5} metalness={0.45} />
      </mesh>
      <mesh position={[0, 2.5, -2.4]} rotation={[0.45, Math.sin(t * 0.5) * 0.25, 0]} castShadow>
        <cylinderGeometry args={[0.32, 0.42, 2.8, 14]} />
        <meshStandardMaterial color="#E2E8F0" metalness={0.72} roughness={0.26} />
      </mesh>
      <group position={[0, 0, stageColliders.sets.stage3d_modular_science_observatory.childrenOffsetZ]}>{children}</group>
    </>
  );
};

/** Escenario modular genérico: cantera mediterránea y taller de arcos/sillares */
export const ModularStoneQuarrySet3D: React.FC<{
  t: number;
  crowdCount?: number;
  children?: React.ReactNode;
}> = ({ t, crowdCount = 6, children }) => {
  const quarryTex = useTex("med-quarry-v1", 256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#C9B99B";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(87, 72, 50, 0.5)";
    ctx.lineWidth = 3;
    for (let y = 0; y < h; y += 22) {
      ctx.fillStyle = (y / 22) % 2 === 0 ? "#D6C6A8" : "#B8A686";
      ctx.fillRect(0, y, w, 20);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  });
  if (quarryTex) {
    quarryTex.wrapS = THREE.RepeatWrapping;
    quarryTex.wrapT = THREE.RepeatWrapping;
    quarryTex.repeat.set(3, 2);
  }
  return (
    <>
      <SkyDome3D top="#0284C7" mid="#7DD3FC" horizon="#FEF3C7" clouds />
      <fog attach="fog" args={["#FEF3C7", 15, 38]} />
      <hemisphereLight args={["#E0F2FE", "#78716C", 0.78]} />
      <directionalLight position={[6, 10, 6]} intensity={2.0} color="#FFFBEB" castShadow shadow-mapSize={[512, 512]} shadow-bias={-0.0006} shadow-normalBias={0.045} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[48, 48]} />
        <meshStandardMaterial color="#FFFFFF" map={quarryTex ?? undefined} roughness={0.94} />
      </mesh>
      <mesh position={[0, 1.9, -4.8]} castShadow receiveShadow>
        <boxGeometry args={[14, 3.8, 2.2]} />
        <meshStandardMaterial color="#FFFFFF" map={quarryTex ?? undefined} roughness={0.9} />
      </mesh>
      {/* Grúa de madera (cabria romana) */}
      <group position={[2.85, 0, -2.0]}>
        <mesh position={[-0.35, 1.75, 0]} rotation={[0, 0, -0.18]} castShadow>
          <cylinderGeometry args={[0.08, 0.1, 3.6, 8]} />
          <meshStandardMaterial color="#78350F" roughness={0.82} />
        </mesh>
        <mesh position={[0.35, 1.75, 0]} rotation={[0, 0, 0.18]} castShadow>
          <cylinderGeometry args={[0.08, 0.1, 3.6, 8]} />
          <meshStandardMaterial color="#78350F" roughness={0.82} />
        </mesh>
        <mesh position={[0, 1.5, 0]}>
          <cylinderGeometry args={[0.03, 0.03, 2.8, 6]} />
          <meshStandardMaterial color="#92400E" />
        </mesh>
      </group>
      <CypressTree3D position={[-4.0, 0, -3.2]} scale={1.1} t={t} />
      {Array.from({ length: Math.max(4, Math.min(8, crowdCount)) }, (_, i) => (
        <LivingExtra3D
          key={`mq-${i}`}
          position={[-1.4 + (i % 4) * 0.92, 0, -2.65 - Math.floor(i / 4) * 0.85]}
          rotationY={i % 2 === 0 ? 0.9 : -0.9}
          t={t}
          phase={i * 0.65}
          garmentColor={i % 2 === 0 ? "#E5DAC2" : "#991B1B"}
          accentColor="#B45309"
          task="build"
          scale={0.54}
        />
      ))}
      <group position={[0, 0, stageColliders.sets.stage3d_modular_stone_quarry.childrenOffsetZ]}>{children}</group>
    </>
  );
};
