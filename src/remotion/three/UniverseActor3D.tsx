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
 * IAvideoPlataform — Renderizador 3D Multi-Especie esculpido (costo $0.00).
 * Morfologías genuinamente diferenciadas:
 *   - `robot`: armadura biselada, hombreras, cuello hidráulico, visor óptico dual, codos/rodillas y manos mecánicas.
 *   - `alien`: cráneo crestado alargado, marcas bioluminiscentes, bio-traje con aletas y costillas luminosas.
 *   - `animal`: cuadrúpedo terrestre articulado (hocico, orejas, torso arqueado, patas dobladas, cola peluda, SIN alas).
 *   - `creature`: guardián/dragón alado esculpido (hocico, cuernos curvos, alas de 2 segmentos con nervaduras translúcidas, cola crestada).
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
  const pose = evaluateAction3D({ action: actionName, t, progress, isSpeaking });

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
    character.facing_deg !== undefined
      ? (Number(character.facing_deg) * Math.PI) / 180
      : character.facing === "left"
        ? -Math.PI * 0.34
        : character.facing === "right"
          ? Math.PI * 0.34
          : 0;

  const primary = character.outfit_color || "#64748B";
  const accent = character.hair_color || "#22D3EE";
  const skin = character.skin_tone || "#5EEAD4";
  const mouthOpen = isSpeaking ? 0.45 + Math.abs(Math.sin(t * 14)) * 0.55 : 0.1;

  if (species === "robot") {
    return (
      <group position={[px, pose.hipY, pz]} rotation={[0, facingRad, 0]} scale={[hs, hs, hs]}>
        {/* Pelvis blindada */}
        <mesh position={[0, 0.78, 0]} castShadow>
          <cylinderGeometry args={[0.25 * sw, 0.21 * sw, 0.18, 8]} />
          <meshStandardMaterial color="#1E293B" metalness={0.82} roughness={0.28} />
        </mesh>
        {/* Piernas servo con rodilla articulada y botas mag-lock */}
        {[-1, 1].map((side) => (
          <group
            key={side}
            position={[side * 0.2 * sw, 0.74, 0]}
            rotation={[side < 0 ? pose.leftHipX : pose.rightHipX, 0, 0]}
          >
            <mesh position={[0, -0.2, 0]} castShadow>
              <cylinderGeometry args={[0.1, 0.085, 0.36, 8]} />
              <meshStandardMaterial color="#334155" metalness={0.82} roughness={0.26} />
            </mesh>
            <mesh position={[0, -0.38, 0.02]}>
              <sphereGeometry args={[0.09, 10, 8]} />
              <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.35} metalness={0.7} roughness={0.2} />
            </mesh>
            <group position={[0, -0.38, 0]} rotation={[Math.max(0.05, Math.abs(pose.leftHipX) * 0.35), 0, 0]}>
              <mesh position={[0, -0.17, 0]} castShadow>
                <boxGeometry args={[0.17, 0.34, 0.2]} />
                <meshStandardMaterial color={primary} metalness={0.78} roughness={0.28} />
              </mesh>
              <mesh position={[0, -0.35, 0.06]} castShadow>
                <boxGeometry args={[0.22, 0.11, 0.36]} />
                <meshStandardMaterial color="#0F172A" metalness={0.85} roughness={0.22} />
              </mesh>
            </group>
          </group>
        ))}

        {/* Torso blindado biselado + reactor + hombreras */}
        <group position={[0, 1.24, 0]} rotation={[pose.torsoLeanX, pose.torsoTwistY, 0]}>
          <mesh scale={[1, tr, 1]} castShadow>
            <cylinderGeometry args={[0.38 * sw, 0.26 * sw, 0.72, 6]} />
            <meshStandardMaterial color={primary} metalness={0.82} roughness={0.24} />
          </mesh>
          {/* Pechera frontal */}
          <mesh position={[0, 0.08, 0.21]} castShadow>
            <boxGeometry args={[0.48 * sw, 0.36, 0.14]} />
            <meshStandardMaterial color="#1E293B" metalness={0.85} roughness={0.22} />
          </mesh>
          {/* Reactor núcleo */}
          <mesh position={[0, 0.08, 0.3]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.11, 0.025, 8, 18]} />
            <meshStandardMaterial color="#94A3B8" metalness={0.9} roughness={0.18} />
          </mesh>
          <mesh position={[0, 0.08, 0.295]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.085, 0.085, 0.06, 16]} />
            <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={1.0 + Math.sin(t * 6) * 0.25} roughness={0.12} />
          </mesh>
          {/* Cuello hidráulico */}
          <mesh position={[0, 0.42, 0]}>
            <cylinderGeometry args={[0.1, 0.13, 0.18, 10]} />
            <meshStandardMaterial color="#0F172A" metalness={0.86} roughness={0.24} />
          </mesh>

          {/* Casco esculpido con visor dual óptico */}
          <group position={[0, 0.68, 0]} rotation={[pose.headPitchX, pose.headYawY, pose.headRollZ]}>
            <mesh scale={[headS, headS, headS]} castShadow>
              <boxGeometry args={[0.44, 0.36, 0.38]} />
              <meshStandardMaterial color="#334155" metalness={0.84} roughness={0.22} />
            </mesh>
            <mesh position={[0, 0.19 * headS, -0.02]} castShadow>
              <cylinderGeometry args={[0.16 * headS, 0.24 * headS, 0.1, 6]} />
              <meshStandardMaterial color={primary} metalness={0.84} roughness={0.22} />
            </mesh>
            {/* Visor oscuro */}
            <mesh position={[0, 0.02, 0.195 * headS]}>
              <boxGeometry args={[0.38 * headS, 0.13 * headS, 0.04]} />
              <meshStandardMaterial color="#020617" metalness={0.95} roughness={0.08} />
            </mesh>
            {[-1, 1].map((side) => (
              <mesh key={side} position={[side * 0.1 * headS, 0.02, 0.22 * headS]}>
                <sphereGeometry args={[0.042 * headS, 10, 8]} />
                <meshBasicMaterial color={accent} />
              </mesh>
            ))}
            {/* Ecualizador vocal sincronizado */}
            <mesh position={[0, -0.1 * headS, 0.2 * headS]} scale={[0.55 + mouthOpen * 0.45, 0.6 + mouthOpen * 0.85, 1]}>
              <boxGeometry args={[0.2 * headS, 0.032 * headS, 0.03]} />
              <meshBasicMaterial color="#FACC15" />
            </mesh>
            {/* Antena lateral */}
            <mesh position={[0.24 * headS, 0.16 * headS, -0.04]}>
              <cylinderGeometry args={[0.016, 0.018, 0.34, 6]} />
              <meshStandardMaterial color="#94A3B8" metalness={0.88} roughness={0.18} />
            </mesh>
            <mesh position={[0.24 * headS, 0.34 * headS, -0.04]}>
              <sphereGeometry args={[0.04, 8, 8]} />
              <meshBasicMaterial color={accent} />
            </mesh>
          </group>

          {/* Brazos con hombrera + codo + mano mecánica */}
          {[-1, 1].map((side) => (
            <group
              key={side}
              position={[side * 0.46 * sw, 0.26, 0]}
              rotation={[
                side < 0 ? pose.leftShoulderX : pose.rightShoulderX,
                0,
                side < 0 ? pose.leftShoulderZ : pose.rightShoulderZ,
              ]}
            >
              {/* Hombrera acorazada */}
              <mesh position={[side * 0.04, 0.02, 0]} castShadow>
                <sphereGeometry args={[0.15, 12, 10]} />
                <meshStandardMaterial color={primary} metalness={0.84} roughness={0.22} />
              </mesh>
              <mesh position={[0, -0.18, 0]} castShadow>
                <cylinderGeometry args={[0.075, 0.068, 0.32, 8]} />
                <meshStandardMaterial color="#1E293B" metalness={0.82} roughness={0.28} />
              </mesh>
              <group position={[0, -0.34, 0]} rotation={[side < 0 ? pose.leftElbowX : pose.rightElbowX, 0, 0]}>
                <mesh position={[0, -0.16, 0]} castShadow>
                  <boxGeometry args={[0.14, 0.3, 0.14]} />
                  <meshStandardMaterial color={primary} metalness={0.82} roughness={0.24} />
                </mesh>
                {/* Mano mecánica articulada */}
                <mesh position={[0, -0.35, 0.02]}>
                  <boxGeometry args={[0.11, 0.12, 0.11]} />
                  <meshStandardMaterial color="#0F172A" metalness={0.88} roughness={0.2} />
                </mesh>
                <mesh position={[0, -0.35, 0.085]}>
                  <sphereGeometry args={[0.036, 8, 6]} />
                  <meshBasicMaterial color={accent} />
                </mesh>
              </group>
            </group>
          ))}
        </group>
      </group>
    );
  }

  if (species === "alien") {
    return (
      <group position={[px, pose.hipY, pz]} rotation={[0, facingRad, 0]} scale={[hs, hs, hs]}>
        {/* Piernas esbeltas con rodillas */}
        {[-1, 1].map((side) => (
          <group key={side} position={[side * 0.16 * sw, 0.86, 0]} rotation={[side < 0 ? pose.leftHipX : pose.rightHipX, 0, 0]}>
            <mesh position={[0, -0.22, 0]} castShadow>
              <capsuleGeometry args={[0.072, 0.38, 8, 12]} />
              <meshStandardMaterial color="#1E1B4B" roughness={0.32} metalness={0.42} />
            </mesh>
            <group position={[0, -0.44, 0]} rotation={[Math.max(0.08, Math.abs(pose.leftHipX) * 0.3), 0, 0]}>
              <mesh position={[0, -0.22, 0]} castShadow>
                <capsuleGeometry args={[0.058, 0.38, 8, 12]} />
                <meshStandardMaterial color={primary} roughness={0.3} metalness={0.46} />
              </mesh>
              <mesh position={[0, -0.42, 0.06]}>
                <boxGeometry args={[0.11, 0.06, 0.24]} />
                <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.25} roughness={0.26} />
              </mesh>
            </group>
          </group>
        ))}

        {/* Torso bio-traje con aletas de cuello y costillas bioluminiscentes */}
        <group position={[0, 1.32, 0]} rotation={[pose.torsoLeanX, pose.torsoTwistY, 0]}>
          <mesh scale={[sw * 0.96, tr, 0.86]} castShadow>
            <capsuleGeometry args={[0.21, 0.56, 10, 16]} />
            <meshStandardMaterial color={primary} roughness={0.28} metalness={0.48} />
          </mesh>
          {[0.14, 0.02, -0.1].map((ry, ri) => (
            <mesh key={ri} position={[0, ry, 0.16]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.15 - ri * 0.02, 0.014, 6, 18]} />
              <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.85} />
            </mesh>
          ))}
          {/* Collar alto alienígena */}
          <mesh position={[0, 0.38, -0.06]} rotation={[-0.35, 0, 0]}>
            <cylinderGeometry args={[0.22, 0.15, 0.18, 10, 1, true]} />
            <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.3} side={THREE.DoubleSide} roughness={0.26} />
          </mesh>
          {/* Cráneo crestado con doble cresta barrida */}
          <group position={[0, 0.7, 0]} rotation={[pose.headPitchX, pose.headYawY, pose.headRollZ]}>
            <mesh scale={[0.84 * headS, 1.28 * headS, 0.98 * headS]} castShadow>
              <sphereGeometry args={[0.3, 20, 16]} />
              <meshStandardMaterial color={skin} roughness={0.28} metalness={0.18} />
            </mesh>
            {[-1, 1].map((side) => (
              <React.Fragment key={side}>
                <mesh position={[side * 0.08 * headS, 0.28 * headS, -0.12 * headS]} rotation={[-0.75, 0, side * 0.18]}>
                  <coneGeometry args={[0.075 * headS, 0.42 * headS, 8]} />
                  <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.5} roughness={0.25} />
                </mesh>
                <mesh
                  position={[side * 0.11 * headS, 0.03 * headS, 0.225 * headS]}
                  rotation={[0, side * 0.18, side * -0.28]}
                  scale={[1.3, 0.62, 0.45]}
                >
                  <sphereGeometry args={[0.084 * headS, 12, 8]} />
                  <meshBasicMaterial color={accent} />
                </mesh>
              </React.Fragment>
            ))}
            <mesh position={[0, 0.14 * headS, 0.24 * headS]}>
              <sphereGeometry args={[0.028 * headS, 8, 8]} />
              <meshBasicMaterial color="#FDE047" />
            </mesh>
            <mesh position={[0, -0.14 * headS, 0.225 * headS]} scale={[0.88, 0.3 + mouthOpen * 0.85, 0.45]}>
              <sphereGeometry args={[0.055 * headS, 8, 6]} />
              <meshBasicMaterial color="#0F172A" />
            </mesh>
          </group>
          {/* Brazos articulados esbeltos */}
          {[-1, 1].map((side) => (
            <group
              key={side}
              position={[side * 0.33 * sw, 0.24, 0]}
              rotation={[
                side < 0 ? pose.leftShoulderX : pose.rightShoulderX,
                0,
                side < 0 ? pose.leftShoulderZ : pose.rightShoulderZ,
              ]}
            >
              <mesh position={[0, -0.18, 0]} castShadow>
                <capsuleGeometry args={[0.056, 0.3, 8, 10]} />
                <meshStandardMaterial color={skin} roughness={0.3} />
              </mesh>
              <group position={[0, -0.34, 0]} rotation={[side < 0 ? pose.leftElbowX : pose.rightElbowX, 0, 0]}>
                <mesh position={[0, -0.18, 0]} castShadow>
                  <capsuleGeometry args={[0.048, 0.3, 8, 10]} />
                  <meshStandardMaterial color={primary} roughness={0.32} metalness={0.4} />
                </mesh>
                <mesh position={[0, -0.36, 0]}>
                  <sphereGeometry args={[0.055, 8, 8]} />
                  <meshBasicMaterial color={accent} />
                </mesh>
              </group>
            </group>
          ))}
        </group>
      </group>
    );
  }

  // `animal` (cuadrúpedo terrestre SIN alas) vs `creature` (dragón/grifo alado esculpido).
  // `fantasy` bípedo NUNCA cae a cuadrúpedo.
  const isWingedDragon = species === "creature";
  const wingFlap = Math.sin(t * 6.4) * 0.38;
  const hoverY = isWingedDragon ? 0.48 + Math.sin(t * 2.8) * 0.14 : 0;
  const bodyColor = isWingedDragon ? primary : primary || "#D97706";
  const wingColor = isWingedDragon ? "#38BDF8" : accent;
  const eyeColor = isWingedDragon ? "#FACC15" : "#0F172A";

  return (
    <group
      position={[px, pose.hipY + hoverY, pz]}
      rotation={[0, facingRad || 0.48, 0]}
      scale={[hs * 1.12, hs * 1.12, hs * 1.12]}
    >
      {/* Torso arqueado con pecho musculoso */}
      <mesh position={[0.05, 0.72, 0]} rotation={[0, 0, Math.PI / 2 - 0.1]} castShadow>
        <capsuleGeometry args={[0.24 * sw, 0.68 * tr, 10, 16]} />
        <meshStandardMaterial color={bodyColor} roughness={isWingedDragon ? 0.32 : 0.72} metalness={isWingedDragon ? 0.38 : 0.02} />
      </mesh>
      <mesh position={[0.32, 0.78, 0]} castShadow>
        <sphereGeometry args={[0.26 * sw, 14, 12]} />
        <meshStandardMaterial color={bodyColor} roughness={isWingedDragon ? 0.3 : 0.72} metalness={isWingedDragon ? 0.4 : 0.02} />
      </mesh>
      {/* Cuello erguido */}
      <mesh position={[0.48, 0.96, 0]} rotation={[0, 0, -0.48]} castShadow>
        <capsuleGeometry args={[0.14, 0.32, 8, 12]} />
        <meshStandardMaterial color={skin} roughness={isWingedDragon ? 0.3 : 0.68} />
      </mesh>
      {/* Cabeza esculpida con hocico + orejas/cuernos curvos */}
      <group position={[0.64, 1.14, 0]} rotation={[pose.headPitchX, pose.headYawY, 0]}>
        <mesh scale={[1.18 * headS, 0.9 * headS, 0.88 * headS]} castShadow>
          <sphereGeometry args={[0.22, 16, 12]} />
          <meshStandardMaterial color={bodyColor} roughness={isWingedDragon ? 0.28 : 0.68} metalness={isWingedDragon ? 0.42 : 0.02} />
        </mesh>
        {/* Hocico */}
        <mesh position={[0.26 * headS, -0.05, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.065 * headS, 0.115 * headS, 0.28 * headS, 10]} />
          <meshStandardMaterial color={skin} roughness={isWingedDragon ? 0.32 : 0.68} />
        </mesh>
        {/* Cuernos curvos (dragón) u orejas puntiagudas (animal) */}
        {[-1, 1].map((side) => (
          <React.Fragment key={side}>
            {isWingedDragon ? (
              <group position={[-0.04, 0.18 * headS, side * 0.11 * headS]} rotation={[side * -0.42, -0.3, 0.65]}>
                <mesh castShadow>
                  <coneGeometry args={[0.058, 0.32, 8]} />
                  <meshStandardMaterial color="#E0F2FE" emissive={wingColor} emissiveIntensity={0.45} roughness={0.18} metalness={0.55} />
                </mesh>
              </group>
            ) : (
              <mesh position={[0.0, 0.21 * headS, side * 0.12 * headS]} rotation={[side * -0.22, 0, -0.15]}>
                <coneGeometry args={[0.068, 0.2, 8]} />
                <meshStandardMaterial color={bodyColor} roughness={0.72} />
              </mesh>
            )}
            <mesh position={[0.17 * headS, 0.05, side * 0.115 * headS]}>
              <sphereGeometry args={[0.042, 10, 8]} />
              <meshBasicMaterial color={eyeColor} />
            </mesh>
          </React.Fragment>
        ))}
      </group>

      {/* Cresta dorsal de cristal para dragones */}
      {isWingedDragon
        ? [0.28, 0.1, -0.08, -0.26].map((cx, ci) => (
            <mesh key={ci} position={[cx, 0.99 - ci * 0.025, 0]} rotation={[0, 0, 0.28]}>
              <coneGeometry args={[0.055 - ci * 0.008, 0.22 - ci * 0.02, 5]} />
              <meshStandardMaterial color={accent} emissive={wingColor} emissiveIntensity={0.65} roughness={0.16} metalness={0.5} />
            </mesh>
          ))
        : null}

      {/* Alas esculpidas de 2 segmentos con membrana translúcida y nervaduras (SOLO dragón/criatura) */}
      {isWingedDragon
        ? [-1, 1].map((side) => (
            <group key={side} position={[0.16, 0.95, side * 0.22]} rotation={[side * (0.38 + wingFlap), 0, 0.12]}>
              {/* Brazo/nervadura principal */}
              <mesh position={[-0.04, 0.02, side * 0.36]} rotation={[Math.PI / 2, 0, 0]} castShadow>
                <cylinderGeometry args={[0.026, 0.042, 0.72, 8]} />
                <meshStandardMaterial color="#E0F2FE" metalness={0.6} roughness={0.22} />
              </mesh>
              {/* Membrana interior triangular/trapezoidal */}
              <mesh position={[-0.18, 0, side * 0.38]} rotation={[Math.PI / 2, 0, 0]}>
                <coneGeometry args={[0.42, 0.68, 3]} />
                <meshStandardMaterial
                  color={wingColor}
                  emissive={wingColor}
                  emissiveIntensity={0.42}
                  transparent
                  opacity={0.78}
                  roughness={0.14}
                  metalness={0.35}
                  side={THREE.DoubleSide}
                />
              </mesh>
              {/* Segmento exterior articulado */}
              <group position={[-0.1, 0, side * 0.68]} rotation={[side * (0.28 + wingFlap * 0.55), 0, 0]}>
                <mesh position={[-0.14, 0, side * 0.26]} rotation={[Math.PI / 2, 0, 0.35]}>
                  <coneGeometry args={[0.3, 0.62, 3]} />
                  <meshStandardMaterial
                    color={accent}
                    emissive={wingColor}
                    emissiveIntensity={0.5}
                    transparent
                    opacity={0.72}
                    roughness={0.14}
                    side={THREE.DoubleSide}
                  />
                </mesh>
              </group>
            </group>
          ))
        : null}

      {/* 4 patas articuladas (muslo + pantorrilla doblada + zarpa) */}
      {[[0.3, -0.17], [0.3, 0.17], [-0.28, -0.17], [-0.28, 0.17]].map(([lx, lz], i) => {
        const swing = Math.sin(t * 5.2 + i * 1.55) * 0.24;
        return (
          <group key={i} position={[lx * tr, 0.56, lz * sw]} rotation={[0, 0, swing]}>
            <mesh position={[0, -0.16, 0]} castShadow>
              <capsuleGeometry args={[0.072, 0.24, 6, 10]} />
              <meshStandardMaterial color={bodyColor} roughness={isWingedDragon ? 0.35 : 0.72} />
            </mesh>
            <group position={[0, -0.28, 0]} rotation={[0, 0, i < 2 ? -0.18 : 0.22]}>
              <mesh position={[0, -0.15, 0]} castShadow>
                <capsuleGeometry args={[0.056, 0.24, 6, 10]} />
                <meshStandardMaterial color={skin} roughness={isWingedDragon ? 0.35 : 0.72} />
              </mesh>
              <mesh position={[0.05, -0.27, 0]}>
                <boxGeometry args={[0.14, 0.06, 0.11]} />
                <meshStandardMaterial color={isWingedDragon ? "#E0F2FE" : "#451A03"} roughness={0.5} />
              </mesh>
            </group>
          </group>
        );
      })}

      {/* Cola articulada en 2 segmentos */}
      <group position={[-0.46 * tr, 0.72, 0]} rotation={[Math.sin(t * 4.8) * 0.22, 0, 0.52]}>
        <mesh position={[-0.24, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.05, 0.095, 0.5, 8]} />
          <meshStandardMaterial color={bodyColor} roughness={isWingedDragon ? 0.32 : 0.74} />
        </mesh>
        <group position={[-0.48, 0, 0]} rotation={[Math.sin(t * 4.8 - 0.8) * 0.3, 0, 0.38]}>
          <mesh position={[-0.2, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <coneGeometry args={[0.055, 0.42, 8]} />
            <meshStandardMaterial color={isWingedDragon ? wingColor : accent} emissive={isWingedDragon ? wingColor : "#000000"} emissiveIntensity={isWingedDragon ? 0.5 : 0} roughness={isWingedDragon ? 0.18 : 0.72} />
          </mesh>
        </group>
      </group>
    </group>
  );
};
