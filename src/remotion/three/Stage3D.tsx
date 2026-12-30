import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useVideoConfig } from "remotion";
import type {
  BackgroundId,
  CameraMotion,
  CinematicProfileSpec,
  InteractiveProp3DSpec,
  LightingMood,
  RenderMode,
  SceneActionSpec,
  SceneCharacter,
  ShotType,
  UniverseObjectSpec,
  VisualSubjectSpec,
  WordTimestamp,
  WorldSpec,
} from "../../types/video";
import { extractActionKeyframeEvents } from "../../lib/animation/actionEngine3d.mjs";
import { evaluateSpeechBeatAtTime, extractSpeechBeats } from "../../lib/animation/speechBeatDirector.mjs";
import { CartoonActor3D } from "./CartoonActor3D";
import { DioramaSets3D } from "./DioramaSets3D";
import { StudioLightingRig3D } from "./StudioLightingRig3D";
import { UniverseActor3D } from "./UniverseActor3D";
import { UniverseObjects3D } from "./UniverseObjects3D";
import { VisualSubject3D, VisualSubjectStudioBackdrop3D } from "../VisualSubject3D";
import {
  UniversalBlueprint3D,
  type UniversalPropBlueprint,
  type UniversalWorldBlueprint,
} from "../UniversalBlueprint3D";
import { resolveCinematicProfile } from "../../lib/cinematic/cinematicProfileResolver.mjs";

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
  renderMode?: RenderMode | string;
  sceneWords?: WordTimestamp[];
  sceneStartMs?: number;
  bannerText?: string | null;
  transition?: string;
  tensionLevel?: number;
  narrativeRole?: string;
  visualSubjectSpec?: VisualSubjectSpec | null;
  universeObjects3d?: UniverseObjectSpec[];
  universalWorldBlueprint?: UniversalWorldBlueprint | null;
  universalPropBlueprints?: UniversalPropBlueprint[];
  cinematicProfile?: CinematicProfileSpec | null;
};

const ContactShadowDisc3D: React.FC<{ x: number; z: number; scale?: number }> = ({
  x,
  z,
  scale = 1,
}) => {
  const tex = React.useMemo(() => {
    if (typeof document === "undefined") return null;
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext("2d");
    if (!ctx) return null;
    const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
    g.addColorStop(0, "rgba(2,6,23,0.52)");
    g.addColorStop(0.55, "rgba(2,6,23,0.22)");
    g.addColorStop(1, "rgba(2,6,23,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    t.needsUpdate = true;
    return t;
  }, []);
  React.useEffect(() => () => tex?.dispose(), [tex]);

  return (
    <mesh position={[x, 0.015, z]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={false}>
      <circleGeometry args={[0.62 * scale, 20]} />
      <meshBasicMaterial map={tex ?? undefined} color="#020617" transparent opacity={tex ? 1 : 0.34} depthWrite={false} />
    </mesh>
  );
};

/**
 * 7.0 — Rig sutil de iluminación motivada por `lighting` (`LightingMood`).
 * Complementa las luces base de cada set sin sobreexponer ni aplastar contraste.
 */
const MoodLightingRig3D: React.FC<{
  lighting?: LightingMood;
  isWorldSet: boolean;
  tensionLevel?: number;
  narrativeRole?: string;
  sceneFrame?: number;
  impactRecoil?: number;
}> = ({
  lighting,
  isWorldSet,
  tensionLevel = 0.5,
  narrativeRole = "",
  sceneFrame = 0,
  impactRecoil = 0,
}) => {
  const pulse = tensionLevel >= 0.78 ? 1 + Math.sin(sceneFrame * 0.28) * 0.16 : 1;
  const flashBoost = impactRecoil > 0.35 ? impactRecoil * 0.45 : 0;
  const isWarmPayoff = narrativeRole === "payoff_resolution";
  if ((!lighting || lighting === "neutral" || isWorldSet) && !flashBoost && !isWarmPayoff) return null;
  let rimColor = isWarmPayoff ? "#FDE68A" : "#93C5FD";
  let rimIntensity = (isWarmPayoff ? 0.36 : 0.25) * pulse + flashBoost;
  let keyTint = isWarmPayoff ? "#FEF3C7" : "#FFFBEB";
  let keyIntensity = (isWarmPayoff ? 0.3 : 0.22) + flashBoost * 0.8;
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
  impactRecoil?: number;
  transition?: string;
  isVisualSubject?: boolean;
}> = ({
  cameraMotion,
  shotType,
  sceneFrame,
  sceneDurationFrames,
  targetX,
  targetZ,
  cameraYOffset = 0,
  impactRecoil = 0,
  transition,
  isVisualSubject = false,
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
    case "extreme_wide":
      cx = targetX * 0.15;
      cy = 3.85;
      cz = 11.4;
      lx = 0;
      ly = 1.95;
      lz = -2.2;
      fov = 54;
      break;
    case "dutch_angle":
      cx = targetX * 0.42 + 0.65;
      cy = 2.08;
      cz = 6.2;
      lx = targetX * 0.48 + 0.12;
      ly = 1.72;
      lz = targetZ * 0.4;
      fov = 46;
      break;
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

  // Encuadre seguro 9:16 para sujetos 3D protagonistas (sin recortar cabeza/cola ni tapar con TopBanner)
  if (isVisualSubject) {
    lx = 0;
    lz = 0.1;
    switch (shotType) {
      case "closeup":
        cx = 0.2;
        cy = 2.05;
        cz = 7.0;
        ly = 1.85;
        fov = 46;
        break;
      case "low_angle":
        cx = 0.25;
        cy = 1.48;
        cz = 7.6;
        ly = 1.85;
        fov = 48;
        break;
      case "medium":
        cx = 0.35;
        cy = 2.05;
        cz = 7.6;
        ly = 1.85;
        fov = 47;
        break;
      case "wide":
      case "establishing":
        cx = 0.2;
        cy = 2.25;
        cz = 8.6;
        ly = 1.85;
        fov = 49;
        break;
      default:
        cx = 0.25;
        cy = 2.08;
        cz = 7.4;
        ly = 1.85;
        fov = 47;
        break;
    }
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

  // IAvideoPlataform 8.0 — Respiración handheld orgánica + retroceso por impacto + golpe de entrada
  const tSec = sceneFrame / 30;
  const handheldX = Math.sin(tSec * 2.38) * 0.018 + Math.sin(tSec * 4.1) * 0.008;
  const handheldY = Math.cos(tSec * 3.33) * 0.014;
  const recoilX = impactRecoil > 0 ? Math.sin(sceneFrame * 2.7) * 0.08 * impactRecoil : 0;
  const recoilY = impactRecoil > 0 ? Math.cos(sceneFrame * 3.1) * 0.06 * impactRecoil : 0;
  const recoilZ = impactRecoil > 0 ? -0.18 * impactRecoil : 0;
  const punchFov = transition === "zoom_punch" && sceneFrame < 4 ? (1 - sceneFrame / 4) * -3.5 : 0;

  if (isVisualSubject) {
    cz = Math.max(6.4, cz);
  }

  camera.position.set(cx + handheldX + recoilX, cy + cameraYOffset + handheldY + recoilY, cz + recoilZ);
  if (camera instanceof THREE.PerspectiveCamera && Math.abs(camera.fov - (fov + punchFov)) > 0.1) {
    camera.fov = fov + punchFov;
    camera.updateProjectionMatrix();
  }
  camera.lookAt(lx, ly, lz);
  if (shotType === "dutch_angle") {
    camera.rotateZ((targetX >= 0 ? 1 : -1) * 0.145);
  }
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
  renderMode,
  sceneWords = [],
  sceneStartMs = 0,
  bannerText = null,
  transition = "hard_cut",
  tensionLevel = 0.5,
  narrativeRole = "",
  visualSubjectSpec = null,
  universeObjects3d = [],
  universalWorldBlueprint = null,
  universalPropBlueprints = [],
  cinematicProfile = null,
}) => {
  const { width, height, fps } = useVideoConfig();
  const resolvedCinematic = React.useMemo<CinematicProfileSpec>(
    () =>
      cinematicProfile ||
      (resolveCinematicProfile({
        genre,
        lighting,
        renderMode,
        backgroundId,
        worldSpec,
      }) as CinematicProfileSpec),
    [cinematicProfile, genre, lighting, renderMode, backgroundId, worldSpec]
  );
  const hasExplicitSpeaker = characters.some((c) => c.speaking === true);
  const sceneEndMs = sceneStartMs + (sceneDurationFrames / Math.max(1, fps)) * 1000;
  const localTimeSec = sceneFrame / Math.max(1, fps);

  const beatTimeline = React.useMemo(
    () => extractSpeechBeats(sceneWords, sceneStartMs, sceneEndMs, bannerText || ""),
    [sceneWords, sceneStartMs, sceneEndMs, bannerText]
  );
  const speechBeat = React.useMemo(
    () => evaluateSpeechBeatAtTime(beatTimeline, localTimeSec),
    [beatTimeline, localTimeSec]
  );

  const keyframeEvents = React.useMemo(
    () =>
      extractActionKeyframeEvents(
        { start_ms: sceneStartMs, end_ms: sceneEndMs, characters_json: characters },
        fps
      ),
    [sceneStartMs, sceneEndMs, characters, fps]
  );
  const impactRecoil = React.useMemo(() => {
    let peak = 0;
    const localMs = localTimeSec * 1000;
    for (const ev of keyframeEvents) {
      if (ev.type === "impact") {
        const dt = localMs - ev.offsetMs;
        if (dt >= 0 && dt <= 165) {
          peak = Math.max(peak, (1 - dt / 165) * ev.intensity);
        }
      }
    }
    return peak;
  }, [keyframeEvents, localTimeSec]);

  // Resolver objetivo de cámara real
  let targetChar =
    (cameraTargetId ? characters.find((c) => c.id === cameraTargetId) : undefined) ||
    characters.find((c) => c.speaking === true) ||
    characters[0];
  let targetX = targetChar ? Math.max(-2.0, Math.min(2.0, ((targetChar.x ?? 50) - 50) * 0.044)) : 0;
  let targetZ = targetChar?.z_depth ?? 0;

  if (visualSubjectSpec) {
    targetX = 0;
    targetZ = 0.15;
  } else if (shotType === "prop_focus" && interactiveProps3d && interactiveProps3d.length > 0) {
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
        impactRecoil={impactRecoil}
        transition={transition}
        isVisualSubject={Boolean(visualSubjectSpec)}
      />
      <StudioLightingRig3D
        lighting={lighting}
        genre={genre}
        renderMode={renderMode}
        sceneFrame={sceneFrame}
        backgroundId={backgroundId}
        cinematicProfile={resolvedCinematic}
      />
      <MoodLightingRig3D
        lighting={lighting}
        isWorldSet={backgroundId.startsWith("stage3d_world_")}
        tensionLevel={tensionLevel}
        narrativeRole={narrativeRole}
        sceneFrame={sceneFrame}
        impactRecoil={impactRecoil}
      />
      {visualSubjectSpec ? (
        <>
          <VisualSubjectStudioBackdrop3D
            backgroundId={backgroundId}
            spec={visualSubjectSpec}
            t={localTimeSec}
          />
          <VisualSubject3D
            spec={visualSubjectSpec}
            sceneFrame={sceneFrame}
            sceneDurationFrames={sceneDurationFrames}
            renderMode={renderMode}
          />
        </>
      ) : universalWorldBlueprint ? (
        <UniversalBlueprint3D
          worldBlueprint={universalWorldBlueprint}
          propBlueprints={universalPropBlueprints}
          sceneFrame={sceneFrame}
          sceneDurationFrames={sceneDurationFrames}
          cinematicProfile={resolvedCinematic}
        >
          {universeObjects3d && universeObjects3d.length > 0 ? (
            <UniverseObjects3D
              objects={universeObjects3d}
              sceneFrame={sceneFrame}
              sceneDurationFrames={sceneDurationFrames}
            />
          ) : null}
          {characters.map((ch, idx) => {
            const isSpeaking =
              isAnyWordActive &&
              (ch.speaking === true || (!hasExplicitSpeaker && idx === 0));
            const matchingAction = sceneActions?.find((a) => a.actorId === ch.id) ?? null;
            const actorProgress = Math.min(1, Math.max(0, sceneFrame / Math.max(1, sceneDurationFrames)));
            const sx = ((ch.x ?? 50) - 50) * 0.048;
            const ex = ch.move_to_x !== undefined ? (ch.move_to_x - 50) * 0.048 : sx;
            const maxX = characters.length === 1 ? 0.95 : 1.55;
            const shadowX = Math.max(-maxX, Math.min(maxX, sx + (ex - sx) * actorProgress));
            const shadowZ =
              (ch.z_depth ?? 0) +
              ((ch.move_to_z ?? ch.z_depth ?? 0) - (ch.z_depth ?? 0)) * actorProgress;
            const isNonHumanSpecies =
              ch.species === "robot" ||
              ch.species === "alien" ||
              ch.species === "animal" ||
              ch.species === "creature" ||
              (ch.species === "fantasy" && ch.body_plan === "quadruped");
            return (
              <React.Fragment key={`${ch.id}-${idx}`}>
                <ContactShadowDisc3D x={shadowX} z={shadowZ} scale={ch.scale ?? 1} />
                {isNonHumanSpecies ? (
                  <UniverseActor3D
                    character={ch}
                    sceneFrame={sceneFrame}
                    sceneDurationFrames={sceneDurationFrames}
                    isSpeaking={isSpeaking}
                    sceneAction={matchingAction}
                    singleActor={characters.length === 1}
                  />
                ) : (
                  <CartoonActor3D
                    character={ch}
                    sceneFrame={sceneFrame}
                    sceneDurationFrames={sceneDurationFrames}
                    isSpeaking={isSpeaking}
                    activeWord={isSpeaking ? activeWord : null}
                    wordProgress={wordProgress}
                    sceneAction={matchingAction}
                    singleActor={characters.length === 1}
                    genre={genre}
                    lookAtTarget={null}
                    lod={shotType === "establishing" ? "medium" : "high"}
                    renderMode={renderMode}
                    speechBeat={isSpeaking ? speechBeat : null}
                  />
                )}
              </React.Fragment>
            );
          })}
        </UniversalBlueprint3D>
      ) : (
        <DioramaSets3D
          backgroundId={backgroundId}
          sceneFrame={sceneFrame}
          sceneDurationFrames={sceneDurationFrames}
          interactiveProps3d={interactiveProps3d}
          crowdCount={crowdCount}
          worldSpec={worldSpec}
        >
          {universeObjects3d && universeObjects3d.length > 0 ? (
            <UniverseObjects3D
              objects={universeObjects3d}
              sceneFrame={sceneFrame}
              sceneDurationFrames={sceneDurationFrames}
            />
          ) : null}
          {characters.map((ch, idx) => {
            const isSpeaking =
              isAnyWordActive &&
              (ch.speaking === true || (!hasExplicitSpeaker && idx === 0));
            const matchingAction = sceneActions?.find((a) => a.actorId === ch.id) ?? null;
            const actorProgress = Math.min(1, Math.max(0, sceneFrame / Math.max(1, sceneDurationFrames)));
            const sx = ((ch.x ?? 50) - 50) * 0.048;
            const ex = ch.move_to_x !== undefined ? (ch.move_to_x - 50) * 0.048 : sx;
            const maxX = characters.length === 1 ? 0.95 : 1.55;
            const shadowX = Math.max(-maxX, Math.min(maxX, sx + (ex - sx) * actorProgress));
            const shadowZ =
              (ch.z_depth ?? 0) +
              ((ch.move_to_z ?? ch.z_depth ?? 0) - (ch.z_depth ?? 0)) * actorProgress;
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
            const isNonHumanSpecies =
              ch.species === "robot" ||
              ch.species === "alien" ||
              ch.species === "animal" ||
              ch.species === "creature" ||
              (ch.species === "fantasy" && ch.body_plan === "quadruped");
            return (
              <React.Fragment key={`${ch.id}-${idx}`}>
                <ContactShadowDisc3D x={shadowX} z={shadowZ} scale={ch.scale ?? 1} />
                {isNonHumanSpecies ? (
                  <UniverseActor3D
                    character={ch}
                    sceneFrame={sceneFrame}
                    sceneDurationFrames={sceneDurationFrames}
                    isSpeaking={isSpeaking}
                    sceneAction={matchingAction}
                    singleActor={characters.length === 1}
                  />
                ) : (
                  <CartoonActor3D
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
                    renderMode={renderMode}
                    speechBeat={isSpeaking ? speechBeat : null}
                  />
                )}
              </React.Fragment>
            );
          })}
        </DioramaSets3D>
      )}
    </ThreeCanvas>
  );
};
