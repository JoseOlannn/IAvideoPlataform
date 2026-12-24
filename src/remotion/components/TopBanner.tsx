import React from "react";
import { spring, useVideoConfig } from "remotion";
import { getLayoutMetrics } from "../formats";

type TopBannerProps = {
  text: string | null;
  sceneFrame: number;
};

export const TopBanner: React.FC<TopBannerProps> = ({ text, sceneFrame }) => {
  const { fps, width, height } = useVideoConfig();

  if (!text || !text.trim()) {
    return null;
  }

  const metrics = getLayoutMetrics(width, height);
  const enter = spring({
    frame: sceneFrame,
    fps,
    config: { damping: 12, stiffness: 180, mass: 0.7 },
  });

  const translateY = (1 - enter) * -90;
  const scale = 0.88 + enter * 0.12;
  const fontSize =
    text.length > 44 ? metrics.bannerFontSizeLong : metrics.bannerFontSize;

  return (
    <div
      style={{
        position: "absolute",
        top: metrics.bannerTop,
        left: 0,
        right: 0,
        display: "flex",
        justifyContent: "center",
        paddingLeft: 56,
        paddingRight: 56,
        pointerEvents: "none",
        transform: `translateY(${translateY}px) scale(${scale})`,
        opacity: Math.min(1, enter * 1.25),
      }}
    >
      <div
        style={{
          maxWidth: metrics.bannerMaxWidth,
          width: "100%",
          backgroundColor: "#FFFFFF",
          border: "6px solid #111827",
          borderRadius: 24,
          boxShadow: "0 10px 0 #111827",
          overflow: "hidden",
        }}
      >
        <div style={{ height: 14, backgroundColor: "#FACC15", width: "100%" }} />
        <div
          style={{
            padding: metrics.isLandscape ? "14px 28px 18px" : "20px 32px 24px",
            textAlign: "center",
            fontFamily: '"Inter", "Segoe UI", system-ui, sans-serif',
            fontWeight: 900,
            fontSize,
            lineHeight: 1.12,
            color: "#111827",
            letterSpacing: "-0.02em",
            textTransform: "uppercase",
          }}
        >
          {text}
        </div>
      </div>
    </div>
  );
};
