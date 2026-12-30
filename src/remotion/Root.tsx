import React from "react";
import { Composition, Still } from "remotion";
import { DEMO_VIDEO_PROPS } from "./demoProps";
import { VIDEO_FORMATS } from "./formats";
import { MainVideo } from "./MainVideo";
import {
  ThumbnailCover,
  type ThumbnailCoverProps,
} from "./components/ThumbnailCover";
import { ProgressiveStageStill } from "./three/ProgressiveScene3D";
import { planProgressiveTransformation } from "../lib/progressive/progressiveDirector.mjs";
import type { ProgressiveTransformationSpec } from "../types/video";

const DEFAULT_PROGRESSIVE_STILL_SPEC = planProgressiveTransformation({
  archetype: "harbor_fishing_boat",
  mode: "PROGRESSIVE_TRANSFORMATION",
}).stageSpecs[0] as ProgressiveTransformationSpec;

const DEFAULT_THUMBNAIL_PROPS: ThumbnailCoverProps = {
  variant: {
    id: "preview",
    label: "Demo",
    style: "viral",
    format: "1080x1920",
    layout: "center_hero",
    headline: "¿Y SI LA TIERRA FRENA?",
    kicker: "STICKMAN EXPLICA",
    accentColor: "#FACC15",
    textColor: "#FFFFFF",
    shadowStrength: 1,
    textX: 50,
    textY: 26,
    textScale: 1,
    sceneIndex: 0,
    backgroundId: "sim_earth_3d_orbit",
    showCharacter: true,
    showLogo: true,
    createdAt: "2026-12-25T00:00:00.000Z",
    status: "draft",
  },
  character: null,
  sceneFrame: 28,
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id={VIDEO_FORMATS["9:16"].compositionId}
        component={MainVideo}
        width={VIDEO_FORMATS["9:16"].width}
        height={VIDEO_FORMATS["9:16"].height}
        fps={VIDEO_FORMATS["9:16"].fps}
        durationInFrames={DEMO_VIDEO_PROPS.durationInFrames}
        defaultProps={{ ...DEMO_VIDEO_PROPS, aspectRatio: "9:16" }}
        calculateMetadata={({ props }) => ({
          durationInFrames: Math.max(1, Math.round(props.durationInFrames || 150)),
        })}
      />
      <Composition
        id={VIDEO_FORMATS["16:9"].compositionId}
        component={MainVideo}
        width={VIDEO_FORMATS["16:9"].width}
        height={VIDEO_FORMATS["16:9"].height}
        fps={VIDEO_FORMATS["16:9"].fps}
        durationInFrames={DEMO_VIDEO_PROPS.durationInFrames}
        defaultProps={{ ...DEMO_VIDEO_PROPS, aspectRatio: "16:9" }}
        calculateMetadata={({ props }) => ({
          durationInFrames: Math.max(1, Math.round(props.durationInFrames || 150)),
        })}
      />
      <Composition
        id={VIDEO_FORMATS["1:1"].compositionId}
        component={MainVideo}
        width={VIDEO_FORMATS["1:1"].width}
        height={VIDEO_FORMATS["1:1"].height}
        fps={VIDEO_FORMATS["1:1"].fps}
        durationInFrames={DEMO_VIDEO_PROPS.durationInFrames}
        defaultProps={{ ...DEMO_VIDEO_PROPS, aspectRatio: "1:1" }}
        calculateMetadata={({ props }) => ({
          durationInFrames: Math.max(1, Math.round(props.durationInFrames || 150)),
        })}
      />

      {/* Thumbnail & Cover Studio 4.0 */}
      <Still
        id="ThumbnailYouTube"
        component={ThumbnailCover}
        width={1280}
        height={720}
        defaultProps={{
          ...DEFAULT_THUMBNAIL_PROPS,
          variant: { ...DEFAULT_THUMBNAIL_PROPS.variant, format: "1280x720", textY: 50 },
        }}
      />
      <Still
        id="ThumbnailVertical"
        component={ThumbnailCover}
        width={1080}
        height={1920}
        defaultProps={DEFAULT_THUMBNAIL_PROPS}
      />
      <Still
        id="ThumbnailSquare"
        component={ThumbnailCover}
        width={1080}
        height={1080}
        defaultProps={{
          ...DEFAULT_THUMBNAIL_PROPS,
          variant: { ...DEFAULT_THUMBNAIL_PROPS.variant, format: "1080x1080", textY: 28 },
        }}
      />

      {/* Progressive Visual Transformation Engine — Stage Stills (0..6) */}
      <Still
        id="ProgressiveStageStill"
        component={ProgressiveStageStill}
        width={1080}
        height={1920}
        defaultProps={{
          spec: DEFAULT_PROGRESSIVE_STILL_SPEC,
          canonicalFrame: 45,
        }}
      />
    </>
  );
};
