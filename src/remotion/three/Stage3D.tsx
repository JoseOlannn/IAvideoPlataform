import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useVideoConfig } from "remotion";
import type {
  BackgroundId,
  CameraMotion,
  InteractiveProp3DSpec,
  LightingMood,
  SceneActionSpec,
  SceneCharacter,
  ShotType,
  WorldSpec,
} from "../../types/video";
import { CartoonActor3D } from "./CartoonActor3D";
import { DioramaSets3D } from "./DioramaSets3D";

type Stage3DProps = {
  backgroundId: BackgroundId;
  cameraMotion: CameraMotion;
  sceneFrame: number;
  sceneDurationFrames: number;
  characters: SceneCharacter[];
  isAnyWordActive: boolean;
  activeWord?: string | null;
  wordProgress?: number;
  shotType?: ShotType;
  lighting?: LightingMood;
  cameraTargetId?: string | null;
  interactiveProps3d?: InteractiveProp3DSpec[];
  sceneActions?: SceneActionSpec[];
  genre?: string;
  crowdCount?: number;
  worldSpec?: WorldSpec | null;
  cameraYOffset?: number;
};

/**
 * 7.0 — Rig sutil de iluminación motivada por `lighting` (`LightingMood`).
 * Complementa las luces base de cada set sin sobreexponer ni aplastar contraste.
 */
const MoodLightingRig3D: React.FC<{ lighting?: LightingMood; isWorldSet: boolean }> = ({
  lighting,
  isWorldSet,
}) => {
  if (!lighting || lighting === "neutral" || isWorldSet) return null;
  let rimColor = "#93C5FD";
  let rimIntensity = 0.25;
  let keyTint = "#FFFBEB";
  let keyIntensity = 0.22;
  let keyPos: [number, number, number] = [4, 7, 5];

  switch (lighting) {
    case "golden_hour":
      rimColor = "#F97316";
      rimIntensity = 0.55;
      keyTint = "#FDE68A";
      keyIntensity = 0.35;
      keyPos = [7, 5, 4];
      break;
    case "noir_rim":
      rimColor = "#38BDF8";
      rimIntensity = 0.82;
      keyTint = "#E2E8F0";
      keyIntensity = 0.2;
      keyPos = [-4, 6, 3];
      break;
    case "warm_torch":
      rimColor = "#FB923C";
      rimIntensity = 0.65;
      keyTint = "#FED7AA";
      keyIntensity = 0.32;
      break;
    case "cold":
      rimColor = "#22D3EE";
      rimIntensity = 0.58;
      keyTint = "#E0F2FE";
      keyIntensity = 0.28;
      break;
    case "dramatic":
      rimColor = "#EF4444";
      rimIntensity = 0.68;
      keyTint = "#F8FAFC";
      keyIntensity = 0.3;
      break;
    case "alert":
      rimColor = "#EF4444";
      rimIntensity = 0.85;
      keyTint = "#FECACA";
      keyIntensity = 0.28;
      break;
    case "studio_clean":
    case "warm":
      rimColor = "#F8FAFC";
      rimIntensity = 0.32;
      keyTint = lighting === "warm" ? "#FEF3C7" : "#FFFFFF";
      keyIntensity = 0.28;
      break;
    default:
      break;
  }

  return (
    <>
      <directionalLight position={keyPos} intensity={keyIntensity} color={keyTint} />
      <directionalLight position={[-5, 4.5, -5]} intensity={rimIntensity} color={rimColor} />
    </>
  );
};

const CameraRig3D: React.FC<{
  cameraMotion: CameraMotion;
  shotType: ShotType;
  sceneFrame: number;
  sceneDurationFrames: number;
  targetX: number;
  targetZ: number;
  cameraYOffset?: number;
}> = ({
  cameraMotion,
  shotType,
  sceneFrame,
  sceneDurationFrames,
  targetX,
  targetZ,
  cameraYOffset = 0,
}) => {
  const { camera } = useThree();
  const p = Math.min(1, Math.max(0, sceneFrame / Math.max(1, sceneDurationFrames)));
  const ease = p * p * (3 - 2 * p);

  // Encuadre base real por shotType (9 planos cinematográficos distintos)
  let cx = 0;
  let cy = 2.55;
  let cz = 7.4;
  let lx = targetX * 0.45;
  let ly = 2.05;
  let lz = targetZ * 0.5;
  let fov = 48;

  switch (shotType) {
    case "establishing":
      cx = 1.25;
      cy = 3.25;
      cz = 9.4;
      lx = 0;
      ly = 2.05;
      lz = -1.6;
      fov = 50;
      break;
    case "wide":
      cx = targetX * 0.2;
      cy = 2.45;
      cz = 8.9;
      lx = targetX * 0.28;
      ly = 1.65;
      lz = targetZ * 0.25 - 0.4;
      fov = 50;
      break;
    case "medium":
      cx = targetX * 0.35 + 0.55;
      cy = 2.15;
      cz = 6.9;
      lx = targetX * 0.45 + 0.15;
      ly = 1.35;
      fov = 48;
      break;
    case "closeup":
      cx = targetX * 0.58;
      cy = 2.02;
      cz = 5.45 + targetZ * 0.35;
      lx = targetX * 0.72;
      ly = 1.62;
      lz = targetZ * 0.5;
      fov = 44;
      break;
    case "extreme_closeup":
      cx = targetX * 0.8 + 0.12;
      cy = 2.66;
      cz = 3.85 + targetZ;
      lx = targetX * 0.9;
      ly = 2.56;
      lz = targetZ;
      fov = 36;
      break;
    case "over_the_shoulder":
      cx = targetX > 0 ? -1.45 : 1.45;
      cy = 2.55;
      cz = 5.25;
      lx = targetX * 0.5;
      ly = 2.15;
      lz = targetZ - 0.35;
      fov = 46;
      break;
    case "low_angle":
      cx = targetX * 0.25 + 0.1;
      cy = 1.35;
      cz = 7.25;
      lx = targetX * 0.45;
      ly = 1.65;
      lz = targetZ * 0.3 - 0.35;
      fov = 50;
      break;
    case "high_angle":
      cx = -0.75;
      cy = 4.65;
      cz = 7.4;
      lx = targetX * 0.35;
      ly = 1.5;
      lz = -0.7;
      fov = 50;
      break;
    case "prop_focus":
      cx = 0.95;
      cy = 2.3;
      cz = 5.4;
      lx = 0.0;
      ly = 1.05;
      lz = -0.6;
      fov = 44;
      break;
    default:
      break;
  }

  // Combinar con el movimiento de cámara narrativo
  switch (cameraMotion) {
    case "push_in_lento":
    case "dolly_in":
    case "zoom_in":
      cz -= ease * 1.1;
      cy -= ease * 0.1;
      break;
    case "dolly_out":
    case "zoom_out":
      cz += ease * 1.55;
      break;
    case "orbit_drift":
      cx += Math.sin(ease * 1.25 - 0.62) * 1.75;
      cz -= Math.cos(ease * 1.25 - 0.62) * 0.35;
      break;
    case "pan_left":
      cx += 0.95 - ease * 1.9;
      lx += 0.5 - ease * 1.0;
      break;
    case "pan_right":
      cx += -0.95 + ease * 1.9;
      lx += -0.5 + ease * 1.0;
      break;
    case "tracking":
      cx += -0.75 + ease * 1.5;
      cz -= ease * 0.55;
      break;
    case "tilt_up":
      cy -= 0.75 - ease * 1.45;
      ly -= 0.5 - ease * 1.15;
      break;
    case "tilt_down":
      cy += 0.75 - ease * 1.3;
      ly += 0.5 - ease * 1.0;
      break;
    case "shake_suave":
    case "handheld":
      cx += Math.sin(sceneFrame * 0.42) * 0.14;
      cy += Math.cos(sceneFrame * 0.55) * 0.09;
      cz -= ease * 0.45;
      break;
    case "whip_pan":
      cx += (1 - Math.min(1, p * 3.0)) * 2.6;
      break;
    case "crane_up":
      cy += -0.6 + ease * 2.25;
      cz += ease * 1.1;
      ly += ease * 0.6;
      break;
    case "crane_down":
      cy += 2.0 - ease * 1.9;
      cz -= ease * 0.8;
      break;
    case "dolly_track":
      cx += -1.1 + ease * 2.2;
      cz -= ease * 1.2;
      lx += -0.3 + ease * 0.6;
      break;
    case "orbit_hero":
      cx += Math.sin(ease * Math.PI * 0.65 - 0.55) * 2.1;
      cz = 6.5 - Math.cos(ease * Math.PI * 0.65 - 0.55) * 0.6;
      break;
    case "rack_focus":
      // Cambio progresivo de plano focal simulado vía compresión suave de FOV + micro-dolly
      cz -= ease * 0.65;
      fov = fov - Math.sin(ease * Math.PI) * 6.5;
      break;
    case "dolly_zoom":
      // Efecto Vertigo: cámara retrocede mientras el FOV se estrecha (sujeto mantiene escala)
      cz += ease * 2.2;
      fov = Math.max(28, fov - ease * 11.5);
      break;
    case "arc_low":
      cx += Math.sin(ease * 1.15 - 0.55) * 1.65;
      cy = Math.max(1.55, cy - 0.1) + ease * 0.35;
      cz += 0.65;
      ly = 1.45;
      break;
    default:
      cz -= ease * 0.45;
      break;
  }

  camera.position.set(cx, cy + cameraYOffset, cz);
  if (camera instanceof THREE.PerspectiveCamera && Math.abs(camera.fov - fov) > 0.1) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
  camera.lookAt(lx, ly, lz);
  return null;
};

export const Stage3D: React.FC<Stage3DProps> = ({
  backgroundId,
  cameraMotion,
  sceneFrame,
  sceneDurationFrames,
  characters,
  isAnyWordActive,
  activeWord = null,
  wordProgress = 0.5,
  shotType = "wide",
  lighting,
  cameraTargetId = null,
  interactiveProps3d,
  sceneActions,
  genre,
  crowdCount,
  worldSpec,
  cameraYOffset = 0,
}) => {
  const { width, height } = useVideoConfig();
  const hasExplicitSpeaker = characters.some((c) => c.speaking === true);

  // Resolver objetivo de cámara real
  let targetChar =
    (cameraTargetId ? characters.find((c) => c.id === cameraTargetId) : undefined) ||
    characters.find((c) => c.speaking === true) ||
    characters[0];
  let targetX = targetChar ? Math.max(-2.0, Math.min(2.0, ((targetChar.x ?? 50) - 50) * 0.044)) : 0;
  let targetZ = targetChar?.z_depth ?? 0;

  if (shotType === "prop_focus" && interactiveProps3d && interactiveProps3d.length > 0) {
    const pTarget =
      (cameraTargetId ? interactiveProps3d.find((pr) => pr.id === cameraTargetId) : undefined) ||
      interactiveProps3d[0];
    if (pTarget) {
      targetX = pTarget.x;
      targetZ = pTarget.z;
    }
  }

  return (
    <ThreeCanvas
      width={width}
      height={height}
      shadows
      dpr={1}
      camera={{ fov: 48, near: 0.1, far: 80, position: [0, 2.55, 7.4] }}
      style={{ position: "absolute", inset: 0 }}
    >
      <CameraRig3D
        cameraMotion={cameraMotion}
        shotType={shotType}
        sceneFrame={sceneFrame}
        sceneDurationFrames={sceneDurationFrames}
        targetX={targetX}
        targetZ={targetZ}
        cameraYOffset={cameraYOffset}
      />
      <MoodLightingRig3D lighting={lighting} isWorldSet={backgroundId.startsWith("stage3d_world_")} />
      <DioramaSets3D
        backgroundId={backgroundId}
        sceneFrame={sceneFrame}
        sceneDurationFrames={sceneDurationFrames}
        interactiveProps3d={interactiveProps3d}
        crowdCount={crowdCount}
        worldSpec={worldSpec}
      >
        {characters.map((ch, idx) => {
          const isSpeaking =
            isAnyWordActive &&
            (ch.speaking === true || (!hasExplicitSpeaker && idx === 0));
          const matchingAction = sceneActions?.find((a) => a.actorId === ch.id) ?? null;
          // Mirada dirigida (7.0): en escenas de 2+ actores se miran entre sí; en prop_focus miran al prop
          let lookTarget: [number, number, number] | null = null;
          if (shotType === "prop_focus" && interactiveProps3d?.[0]) {
            const pr = interactiveProps3d[0];
            lookTarget = [pr.x, pr.y ?? 1.2, pr.z];
          } else if (characters.length >= 2) {
            const other = characters.find((_, oIdx) => oIdx !== idx);
            if (other) {
              const ox = Math.max(-1.55, Math.min(1.55, ((other.x ?? 50) - 50) * 0.048));
              lookTarget = [ox, 1.65, other.z_depth ?? 0];
            }
          }
          return (
            <CartoonActor3D
              key={`${ch.id}-${idx}`}
              character={ch}
              sceneFrame={sceneFrame}
              sceneDurationFrames={sceneDurationFrames}
              isSpeaking={isSpeaking}
              activeWord={isSpeaking ? activeWord : null}
              wordProgress={wordProgress}
              sceneAction={matchingAction}
              singleActor={characters.length === 1}
              genre={genre}
              lookAtTarget={lookTarget}
              lod={shotType === "establishing" ? "medium" : "high"}
            />
          );
        })}
      </DioramaSets3D>
    </ThreeCanvas>
  );
};
