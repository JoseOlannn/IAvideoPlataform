import React from "react";
import {
  AbsoluteFill,
  Audio,
  interpolate,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type { MainVideoProps, SceneRecord, WordTimestamp } from "../types/video";
import { AnimatedCaptions } from "./components/AnimatedCaptions";
import { ColorGradeLayer } from "./components/ColorGradeLayer";
import { PodcastVisualizer } from "./components/PodcastVisualizer";
import { VisualStyleLayer } from "./components/VisualStyleLayer";
import { MotionGraphicOverlay } from "./components/MotionGraphicOverlay";
import { MotionGraphics } from "./components/MotionGraphics";
import { ProceduralEffects } from "./components/ProceduralEffects";
import { PropsLibrary } from "./components/PropsLibrary";
import { SceneEnvironment } from "./components/SceneEnvironment";
import { SpeechBubble } from "./components/SpeechBubble";
import { StickCharacter } from "./components/StickCharacter";
import { TopBanner } from "./components/TopBanner";

const CROSSFADE_FRAMES = 8;

function resolveMediaUrl(url: string | null): string | null {
  if (!url || !url.trim()) return null;
  if (url.startsWith("http://") || url.startsWith("https://")) {
    return url;
  }
  return staticFile(url.replace(/^\/+/, ""));
}

type SceneLayerProps = {
  scene: SceneRecord;
  isFirst: boolean;
  sceneDurationFrames: number;
  totalDurationFrames: number;
  captions: WordTimestamp[];
};

const SceneLayer: React.FC<SceneLayerProps> = ({
  scene,
  isFirst,
  sceneDurationFrames,
  totalDurationFrames,
  captions,
}) => {
  const localFrame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const globalMs = scene.start_ms + (localFrame / fps) * 1000;

  const transition = scene.transition ?? "fade";
  const isHardCut = transition === "hard_cut" || isFirst;
  const isFlashWhite = transition === "flash_white" && !isFirst;

  const t = isHardCut
    ? 1
    : interpolate(localFrame, [0, CROSSFADE_FRAMES], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });

  const flashOpacity = isFlashWhite
    ? interpolate(localFrame, [0, 2, 7], [0.95, 0.72, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    : 0;

  const layerTransform =
    transition === "slide_left" && !isFirst
      ? `translateX(${(1 - t) * width * 0.25}px)`
      : transition === "zoom_in" && !isFirst
        ? `scale(${1.1 - t * 0.1})`
        : undefined;

  // Motion blur condicional solo durante los primeros 4 frames de transiciones rápidas
  const transitionBlurPx =
    !isFirst && (transition === "slide_left" || transition === "zoom_in") && localFrame < 4
      ? (1 - localFrame / 4) * 5
      : 0;

  const activeWordObj =
    captions.length > 0
      ? captions.find((w) => globalMs >= w.startMs - 20 && globalMs <= w.endMs + 40) ?? null
      : null;
  const isAnyWordActive = captions.length > 0 ? Boolean(activeWordObj) : true;
  const activeWordProgress = activeWordObj
    ? Math.max(
        0,
        Math.min(
          1,
          (globalMs - activeWordObj.startMs) /
            Math.max(1, activeWordObj.endMs - activeWordObj.startMs)
        )
      )
    : 0.5;
  const dialogueContext =
    captions.length > 0
      ? captions
          .filter((w) => w.startMs >= scene.start_ms - 500 && w.endMs <= scene.end_ms + 500)
          .map((w) => w.word)
          .join(" ")
      : "";

  const characters = Array.isArray(scene.characters_json)
    ? scene.characters_json
    : [];
  const hasExplicitSpeaker = characters.some((c) => c.speaking === true);
  const bubbleAnchor =
    characters.find((c) => c.speaking === true) ?? characters[0];

  return (
    <AbsoluteFill
      style={{
        opacity: isFlashWhite ? 1 : t,
        transform: layerTransform,
        filter: transitionBlurPx > 0.2 ? `blur(${transitionBlurPx.toFixed(1)}px)` : undefined,
      }}
    >
      <SceneEnvironment
        backgroundId={scene.background_id}
        cameraMotion={scene.camera_motion}
        sceneFrame={localFrame}
        sceneDurationFrames={sceneDurationFrames}
        shotType={scene.shot_type}
        lighting={scene.lighting}
        worldAction={scene.world_action}
        mediaAsset={scene.media_asset}
        backLayer={
          <PropsLibrary
            propsList={scene.props_json}
            layer="back"
            sceneFrame={localFrame}
          />
        }
        frontLayer={
          <PropsLibrary
            propsList={scene.props_json}
            layer="front"
            sceneFrame={localFrame}
          />
        }
      >
        <ProceduralEffects effectId={scene.effect_id} sceneFrame={localFrame} />

        <PropsLibrary
          propsList={scene.props_json}
          layer="mid"
          sceneFrame={localFrame}
        />

        {characters.map((character, idx) => {
          const isSpeaking =
            isAnyWordActive &&
            (character.speaking === true || (!hasExplicitSpeaker && idx === 0));
          return (
            <StickCharacter
              key={`${scene.scene_order}-${character.id}-${idx}`}
              character={character}
              sceneFrame={localFrame}
              sceneDurationFrames={sceneDurationFrames}
              isSpeaking={isSpeaking}
              activeWord={isSpeaking ? activeWordObj?.word ?? null : null}
              wordProgress={activeWordProgress}
              dialogueContext={dialogueContext}
            />
          );
        })}

        <SpeechBubble
          text={scene.speech_bubble}
          anchorX={bubbleAnchor?.x ?? 50}
          anchorY={bubbleAnchor?.y ?? 72}
          sceneFrame={localFrame}
        />
      </SceneEnvironment>

      <MotionGraphics
        spec={scene.motion_graphic}
        sceneFrame={localFrame}
        sceneDurationFrames={sceneDurationFrames}
      />

      <TopBanner
        text={scene.banner_text}
        sceneFrame={localFrame}
        sceneDurationFrames={sceneDurationFrames}
        bannerStyle={scene.banner_style}
      />

      <MotionGraphicOverlay
        totalDurationFrames={totalDurationFrames}
        calloutText={scene.callout_text}
        sceneFrame={localFrame}
      />

      <ColorGradeLayer grade={scene.color_grade} />

      {flashOpacity > 0 ? (
        <AbsoluteFill
          style={{
            backgroundColor: "#FFFFFF",
            opacity: flashOpacity,
            pointerEvents: "none",
          }}
        />
      ) : null}
    </AbsoluteFill>
  );
};

export const MainVideo: React.FC<MainVideoProps> = ({
  scenes,
  audioUrl,
  captions,
  durationInFrames,
  subtitleStyle = "viral_yellow",
  visualStylePreset,
  showPodcastVisualizer = false,
}) => {
  const { fps } = useVideoConfig();
  const sortedScenes = [...scenes].sort((a, b) => a.scene_order - b.scene_order);
  const resolvedAudioUrl = resolveMediaUrl(audioUrl);

  if (sortedScenes.length === 0) {
    return (
      <AbsoluteFill
        style={{
          backgroundColor: "#0f172a",
          color: "#f8fafc",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: '"Inter", "Segoe UI", system-ui, sans-serif',
          padding: 72,
          textAlign: "center",
        }}
      >
        <div
          style={{
            backgroundColor: "#FACC15",
            color: "#111827",
            fontWeight: 900,
            fontSize: 30,
            padding: "10px 24px",
            borderRadius: 999,
            marginBottom: 28,
          }}
        >
          IAVIDEO STUDIO 2.0
        </div>
        <div style={{ fontSize: 54, fontWeight: 900, marginBottom: 18 }}>
          Sin escenas todavía
        </div>
        <div style={{ fontSize: 30, color: "#94a3b8" }}>
          Agrega escenas en Supabase o usa /crear-video para generar el guion visual.
        </div>
      </AbsoluteFill>
    );
  }

  const totalFrames = Math.max(1, Math.round(durationInFrames));

  return (
    <AbsoluteFill style={{ backgroundColor: "#0f172a" }}>
      {resolvedAudioUrl ? <Audio src={resolvedAudioUrl} /> : null}

      {sortedScenes.map((scene, index) => {
        const startFrame = Math.max(0, Math.round((scene.start_ms / 1000) * fps));
        const endFrame = Math.max(
          startFrame + 1,
          Math.round((scene.end_ms / 1000) * fps)
        );
        const isLast = index === sortedScenes.length - 1;
        const baseDuration = endFrame - startFrame;
        const extendedDuration = isLast
          ? Math.max(baseDuration, totalFrames - startFrame)
          : Math.min(totalFrames - startFrame, baseDuration + CROSSFADE_FRAMES);

        if (extendedDuration <= 0) {
          return null;
        }

        return (
          <Sequence
            key={scene.id ?? `scene-${scene.scene_order}`}
            from={startFrame}
            durationInFrames={extendedDuration}
          >
            <SceneLayer
              scene={scene}
              isFirst={index === 0}
              sceneDurationFrames={baseDuration}
              totalDurationFrames={totalFrames}
              captions={captions}
            />
          </Sequence>
        );
      })}

      <VisualStyleLayer preset={visualStylePreset} />

      {showPodcastVisualizer ? <PodcastVisualizer captions={captions} /> : null}

      <AnimatedCaptions captions={captions} subtitleStyle={subtitleStyle} />
    </AbsoluteFill>
  );
};
