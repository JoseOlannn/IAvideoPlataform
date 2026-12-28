import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { useVideoConfig } from "remotion";
import type {
  BackgroundId,
  CameraMotion,
  SceneCharacter,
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
};

const CameraRig3D: React.FC<{
  cameraMotion: CameraMotion;
  sceneFrame: number;
  sceneDurationFrames: number;
}> = ({ cameraMotion, sceneFrame, sceneDurationFrames }) => {
  const { camera } = useThree();
  const p = Math.min(1, Math.max(0, sceneFrame / Math.max(1, sceneDurationFrames)));
  const ease = p * p * (3 - 2 * p);

  let cx = 0;
  let cy = 2.55;
  let cz = 7.4;
  let lx = 0;
  let ly = 2.05;

  switch (cameraMotion) {
    case "push_in_lento":
    case "dolly_in":
    case "zoom_in":
      cz = 7.8 - ease * 1.15;
      cy = 2.6 - ease * 0.12;
      break;
    case "dolly_out":
    case "zoom_out":
      cz = 6.2 + ease * 1.85;
      break;
    case "orbit_drift":
      cx = Math.sin(ease * 1.1 - 0.55) * 1.85;
      cz = 7.3 - Math.cos(ease * 1.1 - 0.55) * 0.4;
      break;
    case "pan_left":
      cx = 1.0 - ease * 2.0;
      lx = 0.45 - ease * 0.9;
      break;
    case "pan_right":
      cx = -1.0 + ease * 2.0;
      lx = -0.45 + ease * 0.9;
      break;
    case "tracking":
      cx = -0.7 + ease * 1.4;
      cz = 7.2 - ease * 0.5;
      break;
    case "tilt_up":
      cy = 1.7 + ease * 1.25;
      ly = 1.45 + ease * 1.0;
      break;
    case "tilt_down":
      cy = 3.3 - ease * 1.1;
      ly = 2.75 - ease * 0.85;
      break;
    case "shake_suave":
    case "handheld":
      cx = Math.sin(sceneFrame * 0.42) * 0.14;
      cy = 2.52 + Math.cos(sceneFrame * 0.55) * 0.08;
      cz = 7.2 - ease * 0.55;
      break;
    case "whip_pan":
      cx = (1 - Math.min(1, p * 3.0)) * 2.8;
      break;
    default:
      cz = 7.4 - ease * 0.55;
      break;
  }

  camera.position.set(cx, cy, cz);
  camera.lookAt(lx, ly, 0);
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
}) => {
  const { width, height } = useVideoConfig();
  const hasExplicitSpeaker = characters.some((c) => c.speaking === true);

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
        sceneFrame={sceneFrame}
        sceneDurationFrames={sceneDurationFrames}
      />
      <DioramaSets3D backgroundId={backgroundId} sceneFrame={sceneFrame}>
        {characters.map((ch, idx) => {
          const isSpeaking =
            isAnyWordActive &&
            (ch.speaking === true || (!hasExplicitSpeaker && idx === 0));
          return (
            <CartoonActor3D
              key={`${ch.id}-${idx}`}
              character={ch}
              sceneFrame={sceneFrame}
              sceneDurationFrames={sceneDurationFrames}
              isSpeaking={isSpeaking}
              activeWord={isSpeaking ? activeWord : null}
              wordProgress={wordProgress}
            />
          );
        })}
      </DioramaSets3D>
    </ThreeCanvas>
  );
};
