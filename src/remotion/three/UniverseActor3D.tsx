import React from "react";
import * as THREE from "three";
import { evaluateAction3D } from "../../lib/animation/actionEngine3d.mjs";
import type { SceneActionSpec, SceneCharacter } from "../../types/video";

type UniverseActor3DProps = {
  character: SceneCharacter;
  sceneFrame: number;
  sceneDurationFrames: number;
  isSpeaking: boolean;
  sceneAction?: SceneActionSpec | null;
  singleActor?: boolean;
};

/**
 * IAvideoPlataform 10.0 — Renderizador 3D Multi-Especie.
 * Dibuja morfologías genuinamente distintas para personajes inventados por Character Forge 10.0:
 *   - `robot` (chasis acorazado metálico, reactor en el pecho, visor emisivo, antena articulada)
 *   - `alien` (silueta alta esbelta, cráneo crestado, ojos rasgados luminosos, bio-traje)
 *   - `animal` / `creature` / `fantasy` (criatura cuadrúpeda/alada con alas, cuernos y cola articulada)
 */
export const UniverseActor3D: React.FC<UniverseActor3DProps> = ({
  character,
  sceneFrame,
  sceneDurationFrames,
  isSpeaking,
  sceneAction,
  singleActor = false,
}) => {
  const species = String(character.species || "robot").toLowerCase();
  const progress = Math.min(1, Math.max(0, sceneFrame / Math.max(1, sceneDurationFrames)));
  const t = sceneFrame / 30;
  const actionName = sceneAction?.action || character.action_name || "walk_slow";
  const pose = evaluateAction3D({
    action: actionName,
    t,
    progress,
    isSpeaking,
  });

  const prop = character.body_proportions || {};
  const hs = Number(prop.heightScale ?? 1);
  const sw = Number(prop.shoulderWidth ?? 1);
  const tr = Number(prop.torsoRatio ?? 1);
  const headS = Number(prop.headScale ?? 1);

  const sx = ((character.x ?? 50) - 50) * 0.048;
  const ex = character.move_to_x !== undefined ? (character.move_to_x - 50) * 0.048 : sx;
  const maxX = singleActor ? 0.9 : 1.55;
  const px = Math.max(-maxX, Math.min(maxX, sx + (ex - sx) * progress));
  const pz =
    (character.z_depth ?? 0) +
    ((character.move_to_z ?? character.z_depth ?? 0) - (character.z_depth ?? 0)) * progress;
  const facingRad =
    character.facing === "left" ? -Math.PI * 0.38 : character.facing === "right" ? Math.PI * 0.38 : 0;

  const primary = character.outfit_color || "#64748B";
  const accent = character.hair_color || "#22D3EE";
  const skin = character.skin_tone || "#5EEAD4";
  const mouthOpen = isSpeaking ? 0.45 + Math.abs(Math.sin(t * 14)) * 0.55 : 0.1;

  if (species === "robot") {
    return (
      <group position={[px, pose.hipY, pz]} rotation={[0, facingRad, 0]} scale={[hs, hs, hs]}>
        {/* Piernas servo */}
        {[-1, 1].map((side) => (
          <group
            key={side}
            position={[side * 0.22 * sw, 0.72, 0]}
            rotation={[side < 0 ? pose.leftHipX : pose.rightHipX, 0, 0]}
          >
            <mesh position={[0, -0.34, 0]} castShadow>
              <boxGeometry args={[0.19, 0.68, 0.21]} />
              <meshStandardMaterial color="#1E293B" metalness={0.76} roughness={0.3} />
            </mesh>
            <mesh position={[0, -0.68, 0.06]} castShadow>
              <boxGeometry args={[0.22, 0.12, 0.34]} />
              <meshStandardMaterial color={primary} metalness={0.78} roughness={0.28} />
            </mesh>
          </group>
        ))}

        {/* Torso blindado + reactor */}
        <group position={[0, 1.18, 0]} rotation={[pose.torsoLeanX, pose.torsoTwistY, 0]}>
          <mesh scale={[1, tr, 1]} castShadow>
            <boxGeometry args={[0.72 * sw, 0.76, 0.44]} />
            <meshStandardMaterial color={primary} metalness={0.78} roughness={0.26} />
          </mesh>
          <mesh position={[0, 0.06, 0.24]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.14, 0.14, 0.08, 16]} />
            <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.85 + Math.sin(t * 6) * 0.25} roughness={0.18} />
          </mesh>

          {/* Cabeza rectangular con visor LED */}
          <group position={[0, 0.64, 0]} rotation={[pose.headPitchX, pose.headYawY, pose.headRollZ]}>
            <mesh scale={[headS, headS, headS]} castShadow>
              <boxGeometry args={[0.48, 0.38, 0.4]} />
              <meshStandardMaterial color="#334155" metalness={0.82} roughness={0.22} />
            </mesh>
            <mesh position={[0, 0.03, 0.21 * headS]}>
              <boxGeometry args={[0.38 * headS, 0.11 * headS, 0.05]} />
              <meshBasicMaterial color={accent} />
            </mesh>
            {/* Barra de voz sincronizada */}
            <mesh position={[0, -0.09 * headS, 0.21 * headS]} scale={[0.5 + mouthOpen * 0.5, 0.6 + mouthOpen * 0.9, 1]}>
              <boxGeometry args={[0.2 * headS, 0.035 * headS, 0.04]} />
              <meshBasicMaterial color="#FACC15" />
            </mesh>
            {/* Antena */}
            <mesh position={[0.16 * headS, 0.3 * headS, 0]}>
              <cylinderGeometry args={[0.02, 0.02, 0.24, 6]} />
              <meshStandardMaterial color="#94A3B8" metalness={0.85} roughness={0.2} />
            </mesh>
            <mesh position={[0.16 * headS, 0.44 * headS, 0]}>
              <sphereGeometry args={[0.045, 8, 8]} />
              <meshBasicMaterial color={accent} />
            </mesh>
          </group>

          {/* Brazos articulados */}
          {[-1, 1].map((side) => (
            <group
              key={side}
              position={[side * 0.49 * sw, 0.22, 0]}
              rotation={[
                side < 0 ? pose.leftShoulderX : pose.rightShoulderX,
                0,
                side < 0 ? pose.leftShoulderZ : pose.rightShoulderZ,
              ]}
            >
              <mesh position={[0, -0.28, 0]} castShadow>
                <boxGeometry args={[0.16, 0.56, 0.16]} />
                <meshStandardMaterial color={primary} metalness={0.75} roughness={0.3} />
              </mesh>
              <mesh position={[0, -0.58, 0]}>
                <sphereGeometry args={[0.095, 10, 8]} />
                <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.45} />
              </mesh>
            </group>
          ))}
        </group>
      </group>
    );
  }

  if (species === "alien") {
    return (
      <group position={[px, pose.hipY, pz]} rotation={[0, facingRad, 0]} scale={[hs, hs, hs]}>
        {/* Piernas largas y esbeltas */}
        {[-1, 1].map((side) => (
          <group key={side} position={[side * 0.16 * sw, 0.85, 0]} rotation={[side < 0 ? pose.leftHipX : pose.rightHipX, 0, 0]}>
            <mesh position={[0, -0.4, 0]} castShadow>
              <capsuleGeometry args={[0.078, 0.72, 6, 10]} />
              <meshStandardMaterial color="#1E1B4B" roughness={0.42} metalness={0.28} />
            </mesh>
          </group>
        ))}

        {/* Torso bio-traje */}
        <group position={[0, 1.32, 0]} rotation={[pose.torsoLeanX, pose.torsoTwistY, 0]}>
          <mesh scale={[sw, tr, 0.9]} castShadow>
            <capsuleGeometry args={[0.23, 0.56, 8, 14]} />
            <meshStandardMaterial color={primary} roughness={0.36} metalness={0.35} />
          </mesh>
          {/* Cabeza alargada con cresta y ojos luminosos */}
          <group position={[0, 0.7, 0]} rotation={[pose.headPitchX, pose.headYawY, pose.headRollZ]}>
            <mesh scale={[0.88 * headS, 1.24 * headS, 0.96 * headS]} castShadow>
              <sphereGeometry args={[0.31, 18, 14]} />
              <meshStandardMaterial color={skin} roughness={0.34} />
            </mesh>
            <mesh position={[0, 0.34 * headS, -0.06]} rotation={[-0.35, 0, 0]}>
              <coneGeometry args={[0.14 * headS, 0.36 * headS, 6]} />
              <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.38} roughness={0.3} />
            </mesh>
            {[-1, 1].map((side) => (
              <mesh
                key={side}
                position={[side * 0.115 * headS, 0.03 * headS, 0.23 * headS]}
                rotation={[0, 0, side * -0.25]}
                scale={[1.25, 0.65, 0.45]}
              >
                <sphereGeometry args={[0.088 * headS, 12, 8]} />
                <meshBasicMaterial color={accent} />
              </mesh>
            ))}
            <mesh position={[0, -0.14 * headS, 0.23 * headS]} scale={[0.9, 0.35 + mouthOpen * 0.9, 0.5]}>
              <sphereGeometry args={[0.06 * headS, 8, 6]} />
              <meshBasicMaterial color="#0F172A" />
            </mesh>
          </group>

          {/* Brazos estilizados */}
          {[-1, 1].map((side) => (
            <group
              key={side}
              position={[side * 0.35 * sw, 0.22, 0]}
              rotation={[
                side < 0 ? pose.leftShoulderX : pose.rightShoulderX,
                0,
                side < 0 ? pose.leftShoulderZ : pose.rightShoulderZ,
              ]}
            >
              <mesh position={[0, -0.32, 0]} castShadow>
                <capsuleGeometry args={[0.062, 0.62, 6, 10]} />
                <meshStandardMaterial color={skin} roughness={0.36} />
              </mesh>
            </group>
          ))}
        </group>
      </group>
    );
  }

  // creature / animal / fantasy (criatura alada / compañero animal estilizado)
  const isWinged = species === "creature" || species === "fantasy";
  const wingFlap = Math.sin(t * 7.2) * 0.45;
  const hoverY = isWinged ? 0.42 + Math.sin(t * 3.1) * 0.12 : 0;
  return (
    <group position={[px, pose.hipY + hoverY, pz]} rotation={[0, facingRad || 0.35, 0]} scale={[hs * 1.15, hs * 1.15, hs * 1.15]}>
      {/* Cuerpo cuadrúpedo */}
      <mesh position={[0, 0.72, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <capsuleGeometry args={[0.28 * sw, 0.62 * tr, 8, 14]} />
        <meshStandardMaterial color={primary} roughness={0.58} />
      </mesh>
      {/* Cabeza con orejas / cuernos */}
      <group position={[0.52 * tr, 0.96, 0]} rotation={[pose.headPitchX, pose.headYawY, 0]}>
        <mesh scale={[headS, headS, headS]} castShadow>
          <sphereGeometry args={[0.27, 16, 12]} />
          <meshStandardMaterial color={primary} roughness={0.55} />
        </mesh>
        <mesh position={[0.24 * headS, -0.05, 0]} rotation={[0, 0, -Math.PI / 2]}>
          <coneGeometry args={[0.11 * headS, 0.28 * headS, 8]} />
          <meshStandardMaterial color={skin} roughness={0.55} />
        </mesh>
        {[-1, 1].map((side) => (
          <group key={side}>
            <mesh position={[0.02, 0.26 * headS, side * 0.14 * headS]} rotation={[side * -0.35, 0, -0.22]}>
              <coneGeometry args={[0.075, 0.28, 6]} />
              <meshStandardMaterial color={isWinged ? "#FACC15" : primary} roughness={0.4} />
            </mesh>
            <mesh position={[0.2 * headS, 0.06, side * 0.11 * headS]}>
              <sphereGeometry args={[0.055, 8, 8]} />
              <meshBasicMaterial color={accent} />
            </mesh>
          </group>
        ))}
      </group>
      {/* Alas bioluminiscentes para criaturas fantásticas */}
      {isWinged
        ? [-1, 1].map((side) => (
            <mesh
              key={side}
              position={[0.02, 0.98, side * 0.45 * sw]}
              rotation={[side * (0.45 + wingFlap), 0, 0.2]}
              castShadow
            >
              <boxGeometry args={[0.42, 0.06, 0.72]} />
              <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.4} roughness={0.32} side={THREE.DoubleSide} />
            </mesh>
          ))
        : null}
      {/* 4 patas */}
      {[[0.26, -0.17], [0.26, 0.17], [-0.28, -0.17], [-0.28, 0.17]].map(([lx, lz], i) => (
        <mesh
          key={i}
          position={[lx * tr, 0.34, lz * sw]}
          rotation={[0, 0, Math.sin(t * 5.2 + i * 1.5) * 0.22]}
          castShadow
        >
          <capsuleGeometry args={[0.072, 0.44, 6, 8]} />
          <meshStandardMaterial color={skin} roughness={0.62} />
        </mesh>
      ))}
      {/* Cola */}
      <mesh position={[-0.58 * tr, 0.85, 0]} rotation={[Math.sin(t * 5.5) * 0.25, 0, 0.85]} castShadow>
        <capsuleGeometry args={[0.06, 0.56, 6, 8]} />
        <meshStandardMaterial color={accent} roughness={0.55} />
      </mesh>
    </group>
  );
};
