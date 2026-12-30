import React from "react";
import type { UniverseObjectSpec } from "../../types/video";

type UniverseObjects3DProps = {
  objects?: UniverseObjectSpec[];
  sceneFrame: number;
  sceneDurationFrames: number;
};

/**
 * IAvideoPlataform 10.0 — Renderizador 3D de objetos y criaturas forjados por Object Forge 10.0.
 * Soporta las 13 categorías con materiales PBR y animación conductual determinista.
 */
export const UniverseObjects3D: React.FC<UniverseObjects3DProps> = ({
  objects = [],
  sceneFrame,
  sceneDurationFrames,
}) => {
  if (!Array.isArray(objects) || objects.length === 0) return null;
  const t = sceneFrame / 30;
  const progress = Math.min(1, Math.max(0, sceneFrame / Math.max(1, sceneDurationFrames)));

  return (
    <group>
      {objects.map((obj, idx) => {
        const [bx, by, bz] = obj.position || [1.65, 0, -1.75];
        const s = Number(obj.scale ?? 1);
        const c1 = obj.materials?.primary || "#64748B";
        const c2 = obj.materials?.accent || "#38BDF8";
        const metal = obj.materials?.metalness ?? 0.55;
        const rough = obj.materials?.roughness ?? 0.35;
        const beh = obj.behavior || "hover";

        const hoverY = beh === "hover" ? Math.sin(t * 2.8 + idx) * 0.14 : 0;
        const rotY = beh === "rotate" || beh === "hover" ? t * 0.85 : beh === "swing_open" ? -progress * 0.45 : 0;
        const pulse = beh === "pulse_energy" ? 1 + Math.sin(t * 6.0) * 0.08 : beh === "breathe" ? 1 + Math.sin(t * 3.0) * 0.05 : 1;

        return (
          <group
            key={obj.id || idx}
            position={[bx, by + hoverY, bz]}
            rotation={[0, rotY, 0]}
            scale={[s * pulse, s * pulse, s * pulse]}
          >
            {obj.category === "sword" ? (
              <group position={[0, 0.85, 0]} rotation={[0.15, 0, -0.35]}>
                <mesh position={[0, 0.55, 0]} castShadow>
                  <boxGeometry args={[0.1, 1.15, 0.04]} />
                  <meshStandardMaterial color={c1} metalness={0.88} roughness={0.18} />
                </mesh>
                <mesh position={[0, 0, 0]}>
                  <boxGeometry args={[0.42, 0.08, 0.1]} />
                  <meshStandardMaterial color={c2} metalness={0.7} roughness={0.28} />
                </mesh>
                <mesh position={[0, -0.18, 0]}>
                  <cylinderGeometry args={[0.04, 0.045, 0.32, 8]} />
                  <meshStandardMaterial color="#78350F" roughness={0.72} />
                </mesh>
              </group>
            ) : obj.category === "monumental_door" ? (
              <group>
                <mesh position={[-0.95, 1.4, 0]} castShadow>
                  <boxGeometry args={[0.42, 2.8, 0.55]} />
                  <meshStandardMaterial color={c1} roughness={0.85} />
                </mesh>
                <mesh position={[0.95, 1.4, 0]} castShadow>
                  <boxGeometry args={[0.42, 2.8, 0.55]} />
                  <meshStandardMaterial color={c1} roughness={0.85} />
                </mesh>
                <mesh position={[0, 2.82, 0]} castShadow>
                  <boxGeometry args={[2.55, 0.48, 0.62]} />
                  <meshStandardMaterial color={c1} roughness={0.85} />
                </mesh>
                <mesh position={[0, 1.48, 0.18]}>
                  <torusGeometry args={[0.52, 0.075, 8, 24]} />
                  <meshStandardMaterial color={c2} emissive={c2} emissiveIntensity={0.65} />
                </mesh>
              </group>
            ) : obj.category === "vehicle" ? (
              <group>
                <mesh position={[0, 0.42, 0]} castShadow>
                  <boxGeometry args={[1.5, 0.44, 0.78]} />
                  <meshStandardMaterial color={c1} metalness={0.65} roughness={0.3} />
                </mesh>
                <mesh position={[0.12, 0.72, 0]} scale={[1.3, 0.7, 0.85]}>
                  <sphereGeometry args={[0.36, 12, 8]} />
                  <meshStandardMaterial color={c2} roughness={0.2} metalness={0.4} />
                </mesh>
                {[[-0.5, -0.42], [-0.5, 0.42], [0.5, -0.42], [0.5, 0.42]].map(([wx, wz], wi) => (
                  <mesh key={wi} position={[wx, 0.2, wz]} rotation={[Math.PI / 2, beh === "wheel_spin" ? t * 4 : 0, 0]}>
                    <cylinderGeometry args={[0.2, 0.2, 0.14, 12]} />
                    <meshStandardMaterial color="#0F172A" roughness={0.88} />
                  </mesh>
                ))}
              </group>
            ) : obj.category === "fantasy_creature" || obj.category === "animal" ? (
              <group position={[0, 0.5, 0]}>
                <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
                  <capsuleGeometry args={[0.2, 0.45, 8, 12]} />
                  <meshStandardMaterial color={c1} roughness={0.55} />
                </mesh>
                <mesh position={[0.38, 0.18, 0]}>
                  <sphereGeometry args={[0.18, 12, 10]} />
                  <meshStandardMaterial color={c2} emissive={c2} emissiveIntensity={0.25} roughness={0.42} />
                </mesh>
                <mesh position={[0, 0.28, 0]} rotation={[Math.sin(t * 7) * 0.35, 0, 0]}>
                  <boxGeometry args={[0.28, 0.05, 0.95]} />
                  <meshStandardMaterial color={c2} emissive={c2} emissiveIntensity={0.35} roughness={0.3} />
                </mesh>
              </group>
            ) : obj.category === "plant" ? (
              <group>
                <mesh position={[0, 0.48, 0]} castShadow>
                  <cylinderGeometry args={[0.06, 0.1, 0.96, 8]} />
                  <meshStandardMaterial color="#78350F" roughness={0.9} />
                </mesh>
                <mesh position={[0, 1.05, 0]}>
                  <sphereGeometry args={[0.42, 12, 10]} />
                  <meshStandardMaterial color={c1} roughness={0.7} />
                </mesh>
                <mesh position={[0, 1.42, 0]}>
                  <coneGeometry args={[0.22, 0.32, 8]} />
                  <meshStandardMaterial color={c2} emissive={c2} emissiveIntensity={0.55} />
                </mesh>
              </group>
            ) : (
              <group>
                <mesh position={[0, 0.35, 0]} castShadow>
                  <boxGeometry args={[0.62, 0.56, 0.56]} />
                  <meshStandardMaterial color={c1} metalness={metal} roughness={rough} />
                </mesh>
                <mesh position={[0, 0.78, 0]}>
                  <octahedronGeometry args={[0.24]} />
                  <meshStandardMaterial color={c2} emissive={c2} emissiveIntensity={0.72} roughness={0.2} />
                </mesh>
                <mesh position={[0, 0.78, 0]} rotation={[Math.PI / 2, t * 1.4, 0]}>
                  <torusGeometry args={[0.38, 0.04, 8, 22]} />
                  <meshStandardMaterial color={c2} emissive={c2} emissiveIntensity={0.4} />
                </mesh>
              </group>
            )}
          </group>
        );
      })}
    </group>
  );
};
