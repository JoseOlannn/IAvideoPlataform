import React from "react";
import type { UniverseObjectSpec } from "../../types/video";

type UniverseObjects3DProps = {
  objects?: UniverseObjectSpec[];
  sceneFrame: number;
  sceneDurationFrames: number;
};

/**
 * IAvideoPlataform — Renderizador 3D de objetos esculpidos y diferenciados por época/estilo.
 * Elimina el clon de puerta café + aro amarillo flotante en todos los géneros.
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
        const isSciFi = /scifi|anime/i.test(String(obj.artStyle || "")) || /space|sci_fi|future/i.test(String(obj.era || ""));
        const isMedieval = /medieval|castle/i.test(String(obj.era || ""));

        const hoverY = beh === "hover" ? Math.sin(t * 2.4 + idx) * 0.08 : 0;
        const rotY = beh === "rotate" ? t * 0.72 : beh === "hover" ? Math.sin(t * 0.8 + idx) * 0.25 : 0;
        const pulse = beh === "pulse_energy" ? 1 + Math.sin(t * 5.2) * 0.06 : beh === "breathe" ? 1 + Math.sin(t * 2.8) * 0.04 : 1;

        return (
          <group
            key={obj.id || idx}
            position={[bx, by + hoverY, bz]}
            rotation={[0, rotY, 0]}
            scale={[s * pulse, s * pulse, s * pulse]}
          >
            {obj.category === "sword" ? (
              <group position={[0, 0.9, 0]} rotation={[0.14, 0, -0.3]}>
                <mesh position={[0, 0.55, 0]} castShadow>
                  <boxGeometry args={[0.09, 1.18, 0.032]} />
                  <meshStandardMaterial color="#E2E8F0" metalness={0.92} roughness={0.14} />
                </mesh>
                <mesh position={[0, 1.18, 0]} castShadow>
                  <coneGeometry args={[0.06, 0.2, 4]} />
                  <meshStandardMaterial color="#F8FAFC" metalness={0.92} roughness={0.14} />
                </mesh>
                <mesh position={[0, -0.02, 0]} castShadow>
                  <boxGeometry args={[0.46, 0.075, 0.11]} />
                  <meshStandardMaterial color={c2} metalness={0.78} roughness={0.22} />
                </mesh>
                <mesh position={[0, -0.2, 0]}>
                  <cylinderGeometry args={[0.038, 0.044, 0.32, 8]} />
                  <meshStandardMaterial color="#451A03" roughness={0.78} />
                </mesh>
                <mesh position={[0, -0.39, 0]}>
                  <sphereGeometry args={[0.065, 10, 8]} />
                  <meshStandardMaterial color={c2} metalness={0.82} roughness={0.2} />
                </mesh>
              </group>
            ) : obj.category === "monumental_door" ? (
              isSciFi ? (
                /* Compuerta blindada sci-fi con luces LED verticales (cero arco café ni aro amarillo) */
                <group>
                  <mesh position={[-1.08, 1.45, 0]} castShadow>
                    <boxGeometry args={[0.44, 2.9, 0.58]} />
                    <meshStandardMaterial color="#1E293B" metalness={0.82} roughness={0.28} />
                  </mesh>
                  <mesh position={[1.08, 1.45, 0]} castShadow>
                    <boxGeometry args={[0.44, 2.9, 0.58]} />
                    <meshStandardMaterial color="#1E293B" metalness={0.82} roughness={0.28} />
                  </mesh>
                  <mesh position={[0, 2.9, 0]} castShadow>
                    <boxGeometry args={[2.68, 0.42, 0.66]} />
                    <meshStandardMaterial color="#334155" metalness={0.84} roughness={0.25} />
                  </mesh>
                  {/* Hojas corredizas que se abren progresivamente */}
                  <mesh position={[-0.44 - progress * 0.28, 1.38, 0.02]}>
                    <boxGeometry args={[0.84, 2.66, 0.14]} />
                    <meshStandardMaterial color="#0F172A" metalness={0.85} roughness={0.26} />
                  </mesh>
                  <mesh position={[0.44 + progress * 0.28, 1.38, 0.02]}>
                    <boxGeometry args={[0.84, 2.66, 0.14]} />
                    <meshStandardMaterial color="#0F172A" metalness={0.85} roughness={0.26} />
                  </mesh>
                  {[-0.84, 0.84].map((lx, li) => (
                    <mesh key={li} position={[lx, 1.45, 0.31]}>
                      <boxGeometry args={[0.06, 2.1, 0.04]} />
                      <meshStandardMaterial color="#22D3EE" emissive="#22D3EE" emissiveIntensity={0.85} />
                    </mesh>
                  ))}
                </group>
              ) : isMedieval ? (
                /* Portón de castillo con rastrillo de hierro y antorchas */
                <group>
                  {[-1.08, 1.08].map((px, pi) => (
                    <mesh key={pi} position={[px, 1.5, 0]} castShadow>
                      <boxGeometry args={[0.52, 3.0, 0.62]} />
                      <meshStandardMaterial color="#57534E" roughness={0.92} />
                    </mesh>
                  ))}
                  <mesh position={[0, 2.95, 0]} castShadow>
                    <boxGeometry args={[2.75, 0.52, 0.68]} />
                    <meshStandardMaterial color="#44403C" roughness={0.92} />
                  </mesh>
                  {/* Barras verticales del rastrillo */}
                  {[-0.6, -0.3, 0, 0.3, 0.6].map((gx, gi) => (
                    <mesh key={gi} position={[gx, 1.45 + progress * 0.35, 0.04]}>
                      <cylinderGeometry args={[0.042, 0.042, 2.45, 8]} />
                      <meshStandardMaterial color="#1C1917" metalness={0.85} roughness={0.34} />
                    </mesh>
                  ))}
                </group>
              ) : (
                /* Arco monumental rúnico / de cámara secreta con pilares escalonados y cristal central */
                <group>
                  {[-1.06, 1.06].map((px, pi) => (
                    <group key={pi} position={[px, 0, 0]}>
                      <mesh position={[0, 0.25, 0]} castShadow>
                        <boxGeometry args={[0.62, 0.5, 0.66]} />
                        <meshStandardMaterial color="#334155" roughness={0.82} />
                      </mesh>
                      <mesh position={[0, 1.55, 0]} castShadow>
                        <cylinderGeometry args={[0.24, 0.28, 2.2, 8]} />
                        <meshStandardMaterial color={c1} roughness={0.78} />
                      </mesh>
                      <mesh position={[0, 1.55, 0.26]}>
                        <boxGeometry args={[0.06, 1.45, 0.04]} />
                        <meshStandardMaterial color={c2} emissive={c2} emissiveIntensity={0.6} />
                      </mesh>
                    </group>
                  ))}
                  <mesh position={[0, 2.86, 0]} castShadow>
                    <boxGeometry args={[2.8, 0.44, 0.72]} />
                    <meshStandardMaterial color="#475569" roughness={0.76} />
                  </mesh>
                  <mesh position={[0, 3.2, 0]}>
                    <octahedronGeometry args={[0.22]} />
                    <meshStandardMaterial color={c2} emissive={c2} emissiveIntensity={0.9} roughness={0.14} />
                  </mesh>
                  {/* Hoja interior tallada entreabierta */}
                  <mesh position={[-0.38, 1.42, -0.08]} rotation={[0, -0.2 - progress * 0.48, 0]} castShadow>
                    <boxGeometry args={[0.88, 2.55, 0.16]} />
                    <meshStandardMaterial color="#1E293B" roughness={0.7} metalness={0.35} />
                  </mesh>
                  <mesh position={[0.38, 1.42, -0.08]} rotation={[0, 0.2 + progress * 0.48, 0]} castShadow>
                    <boxGeometry args={[0.88, 2.55, 0.16]} />
                    <meshStandardMaterial color="#1E293B" roughness={0.7} metalness={0.35} />
                  </mesh>
                </group>
              )
            ) : obj.category === "furniture" ? (
              /* Estantería / mesa de biblioteca esculpida */
              <group>
                <mesh position={[0, 0.9, 0]} castShadow receiveShadow>
                  <boxGeometry args={[1.3, 1.8, 0.46]} />
                  <meshStandardMaterial color="#451A03" roughness={0.84} />
                </mesh>
                {[0.45, 0.9, 1.35].map((sy, si) => (
                  <React.Fragment key={si}>
                    <mesh position={[0, sy, 0.25]}>
                      <boxGeometry args={[1.18, 0.05, 0.08]} />
                      <meshStandardMaterial color="#78350F" roughness={0.78} />
                    </mesh>
                    {[-0.4, -0.18, 0.05, 0.26, 0.44].map((kx, ki) => (
                      <mesh key={ki} position={[kx, sy + 0.16, 0.18]}>
                        <boxGeometry args={[0.11, 0.26, 0.18]} />
                        <meshStandardMaterial color={ki % 2 === 0 ? "#0E7490" : "#B45309"} roughness={0.68} />
                      </mesh>
                    ))}
                  </React.Fragment>
                ))}
              </group>
            ) : obj.category === "machine" ? (
              /* Reactor / máquina toroidal de fusión o taller industrial */
              <group position={[0, 0.85, 0]}>
                <mesh position={[0, -0.62, 0]} castShadow>
                  <cylinderGeometry args={[0.68, 0.78, 0.46, 16]} />
                  <meshStandardMaterial color="#334155" metalness={0.82} roughness={0.28} />
                </mesh>
                <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
                  <torusGeometry args={[0.56, 0.16, 14, 28]} />
                  <meshStandardMaterial color={c1} metalness={0.84} roughness={0.24} />
                </mesh>
                <mesh rotation={[Math.PI / 2, t * 1.6, 0]}>
                  <torusGeometry args={[0.56, 0.065, 10, 28]} />
                  <meshStandardMaterial color={c2} emissive={c2} emissiveIntensity={1.1 + Math.sin(t * 8) * 0.3} />
                </mesh>
                {[0, 1, 2, 3].map((bi) => {
                  const ang = (bi * Math.PI) / 2;
                  return (
                    <mesh key={bi} position={[Math.cos(ang) * 0.56, Math.sin(ang) * 0.56, 0]} rotation={[0, 0, ang]}>
                      <boxGeometry args={[0.14, 0.42, 0.38]} />
                      <meshStandardMaterial color="#1E293B" metalness={0.88} roughness={0.22} />
                    </mesh>
                  );
                })}
              </group>
            ) : obj.category === "historical_artifact" ? (
              /* Pedestal tallado + reliquia / cofre de cartas */
              <group>
                <mesh position={[0, 0.42, 0]} castShadow>
                  <cylinderGeometry args={[0.3, 0.38, 0.84, 8]} />
                  <meshStandardMaterial color="#57534E" roughness={0.88} />
                </mesh>
                <mesh position={[0, 0.9, 0]} castShadow>
                  <boxGeometry args={[0.42, 0.16, 0.3]} />
                  <meshStandardMaterial color="#92400E" roughness={0.72} />
                </mesh>
                <mesh position={[0, 1.0, 0.14]}>
                  <boxGeometry args={[0.08, 0.06, 0.04]} />
                  <meshStandardMaterial color="#FACC15" metalness={0.85} roughness={0.2} />
                </mesh>
              </group>
            ) : obj.category === "vehicle" ? (
              <group>
                <mesh position={[0, 0.42, 0]} castShadow>
                  <boxGeometry args={[1.55, 0.44, 0.8]} />
                  <meshStandardMaterial color={c1} metalness={0.68} roughness={0.28} />
                </mesh>
                <mesh position={[0.12, 0.72, 0]} scale={[1.3, 0.7, 0.85]}>
                  <sphereGeometry args={[0.36, 12, 8]} />
                  <meshStandardMaterial color="#BAE6FD" roughness={0.14} metalness={0.5} />
                </mesh>
                {[[-0.5, -0.44], [-0.5, 0.44], [0.5, -0.44], [0.5, 0.44]].map(([wx, wz], wi) => (
                  <mesh key={wi} position={[wx, 0.2, wz]} rotation={[Math.PI / 2, beh === "wheel_spin" ? t * 4 : 0, 0]}>
                    <cylinderGeometry args={[0.2, 0.2, 0.15, 14]} />
                    <meshStandardMaterial color="#0F172A" roughness={0.88} />
                  </mesh>
                ))}
              </group>
            ) : obj.category === "plant" ? (
              <group>
                <mesh position={[0, 0.48, 0]} castShadow>
                  <cylinderGeometry args={[0.06, 0.12, 0.96, 8]} />
                  <meshStandardMaterial color="#78350F" roughness={0.9} />
                </mesh>
                <mesh position={[0, 1.05, 0]}>
                  <sphereGeometry args={[0.42, 12, 10]} />
                  <meshStandardMaterial color={c1} roughness={0.7} />
                </mesh>
                <mesh position={[0, 1.42, 0]}>
                  <coneGeometry args={[0.22, 0.34, 8]} />
                  <meshStandardMaterial color={c2} emissive={c2} emissiveIntensity={0.55} />
                </mesh>
              </group>
            ) : (
              /* Terminal holográfico / dispositivo tecnológico esculpido */
              <group>
                <mesh position={[0, 0.45, 0]} castShadow>
                  <boxGeometry args={[0.66, 0.9, 0.44]} />
                  <meshStandardMaterial color={c1} metalness={metal} roughness={rough} />
                </mesh>
                <mesh position={[0, 0.92, 0.08]} rotation={[-0.45, 0, 0]}>
                  <boxGeometry args={[0.58, 0.34, 0.06]} />
                  <meshStandardMaterial color="#0F172A" metalness={0.8} roughness={0.18} />
                </mesh>
                <mesh position={[0, 0.93, 0.12]} rotation={[-0.45, 0, 0]}>
                  <planeGeometry args={[0.48, 0.24]} />
                  <meshBasicMaterial color={c2} transparent opacity={0.88} />
                </mesh>
                <mesh position={[0, 1.24, 0.04]} rotation={[0, t * 1.1, 0]}>
                  <octahedronGeometry args={[0.14]} />
                  <meshStandardMaterial color={c2} emissive={c2} emissiveIntensity={0.9} transparent opacity={0.85} />
                </mesh>
              </group>
            )}
          </group>
        );
      })}
    </group>
  );
};
