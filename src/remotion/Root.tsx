import React from "react";
import { Composition } from "remotion";
import { DEMO_VIDEO_PROPS } from "./demoProps";
import { MainVideo } from "./MainVideo";

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="MainVideo"
      component={MainVideo}
      width={1080}
      height={1920}
      fps={30}
      durationInFrames={DEMO_VIDEO_PROPS.durationInFrames}
      defaultProps={DEMO_VIDEO_PROPS}
      calculateMetadata={({ props }) => ({
        durationInFrames: Math.max(1, Math.round(props.durationInFrames || 150)),
      })}
    />
  );
};
