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
};

const CameraRig3D: React.FC<{
  cameraMotion: CameraMotion;
  shotType: ShotType;
  sceneFrame: number;
  sceneDurationFrames: number;
  targetX: number;
  targetZ: number;
}> = ({
  cameraMotion,
  shotType,
  sceneFrame,
  sceneDurationFrames,
  targetX,
  targetZ,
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
      cx = 1.65;
      cy = 4.65;
      cz = 10.6;
      lx = 0;
      ly = 1.85;
      lz = -1.6;
      fov = 52;
      break;
    case "wide":
      cx = 0.0;
      cy = 2.85;
      cz = 8.4;
      lx = 0;
      ly = 1.9;
      lz = -0.5;
      fov = 50;
      break;
    case "medium":
      cx = targetX * 0.55;
      cy = 2.55;
      cz = 6.3;
      lx = targetX * 0.72;
      ly = 2.15;
      fov = 44;
      break;
    case "closeup":
      cx = targetX * 0.65 + 0.18;
      cy = 2.68;
      cz = 5.15 + targetZ;
      lx = targetX * 0.88;
      ly = 2.48;
      lz = targetZ;
      fov = 42;
      break;
    case "extreme_closeup":
      cx = targetX + 0.15;
      cy = 2.72;
      cz = 3.15 + targetZ;
      lx = targetX;
      ly = 2.66;
      lz = targetZ;
      fov = 34;
      break;
    case "over_the_shoulder":
      cx = targetX > 0 ? -1.85 : 1.85;
      cy = 2.9;
      cz = 4.25;
      lx = targetX * 0.8;
      ly = 2.3;
      lz = targetZ - 0.3;
      fov = 44;
      break;
    case "low_angle":
      cx = 0.45;
      cy = 0.88;
      cz = 5.4;
      lx = targetX * 0.5;
      ly = 2.95;
      lz = -0.8;
      fov = 54;
      break;
    case "high_angle":
      cx = -0.9;
      cy = 5.3;
      cz = 6.5;
      lx = targetX * 0.4;
      ly = 1.3;
      lz = -0.6;
      fov = 50;
      break;
    case "prop_focus":
      cx = 1.25;
      cy = 2.25;
      cz = 5.1;
      lx = 0.0;
      ly = 1.15;
      lz = -0.75;
      fov = 42;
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
    default:
      cz -= ease * 0.45;
      break;
  }

  camera.position.set(cx, cy, cz);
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
  cameraTargetId = null,
  interactiveProps3d,
  sceneActions,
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
      />
      <DioramaSets3D
        backgroundId={backgroundId}
        sceneFrame={sceneFrame}
        sceneDurationFrames={sceneDurationFrames}
        interactiveProps3d={interactiveProps3d}
      >
        {characters.map((ch, idx) => {
          const isSpeaking =
            isAnyWordActive &&
            (ch.speaking === true || (!hasExplicitSpeaker && idx === 0));
          const matchingAction = sceneActions?.find((a) => a.actorId === ch.id) ?? null;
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
            />
          );
        })}
      </DioramaSets3D>
    </ThreeCanvas>
  );
};
