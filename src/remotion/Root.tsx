import React from "react";
import { Composition } from "remotion";
import { DEMO_VIDEO_PROPS } from "./demoProps";
import { VIDEO_FORMATS } from "./formats";
import { MainVideo } from "./MainVideo";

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
    </>
  );
};
