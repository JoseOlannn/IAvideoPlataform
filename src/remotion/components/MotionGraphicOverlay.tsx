import React from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";
import { getLayoutMetrics } from "../formats";

type MotionGraphicOverlayProps = {
  totalDurationFrames: number;
  calloutText?: string | null;
  sceneFrame: number;
};

export const VideoProgressBar: React.FC<{ totalDurationFrames: number }> = ({
  totalDurationFrames,
}) => {
  const frame = useCurrentFrame();
  const safeTotal = Math.max(1, totalDurationFrames);
  const progressPct = Math.min(100, Math.max(0, (frame / safeTotal) * 100));

  return (
    <div
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        height: 10,
        backgroundColor: "rgba(15, 23, 42, 0.35)",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          height: "100%",
          width: `${progressPct}%`,
          backgroundColor: "#FACC15",
        }}
      />
    </div>
  );
};

export const CalloutBadge: React.FC<{
  text?: string | null;
  sceneFrame: number;
}> = ({ text, sceneFrame }) => {
  const { fps, width, height } = useVideoConfig();
  if (!text || !text.trim()) return null;

  const metrics = getLayoutMetrics(width, height);
  const enter = spring({
    frame: Math.max(0, sceneFrame - 6),
    fps,
    config: { damping: 11, stiffness: 200, mass: 0.6 },
  });

  return (
    <div
      style={{
        position: "absolute",
        top: metrics.calloutTop,
        left: 0,
        right: 0,
        display: "flex",
        justifyContent: "center",
        pointerEvents: "none",
        transform: `scale(${0.65 + enter * 0.35}) rotate(${(1 - enter) * -5}deg)`,
        opacity: Math.min(1, enter * 1.4),
      }}
    >
      <div
        style={{
          backgroundColor: "#FACC15",
          color: "#111827",
          border: "5px solid #111827",
          borderRadius: 999,
          padding: "10px 28px",
          fontFamily: '"Inter", "Segoe UI", system-ui, sans-serif',
          fontWeight: 900,
          fontSize: metrics.isLandscape ? 28 : 30,
          letterSpacing: "0.02em",
          textTransform: "uppercase",
          boxShadow: "0 6px 0 #111827",
        }}
      >
        {text}
      </div>
    </div>
  );
};

export const MotionGraphicOverlay: React.FC<MotionGraphicOverlayProps> = ({
  totalDurationFrames,
  calloutText,
  sceneFrame,
}) => (
  <>
    <CalloutBadge text={calloutText} sceneFrame={sceneFrame} />
    <VideoProgressBar totalDurationFrames={totalDurationFrames} />
  </>
);
