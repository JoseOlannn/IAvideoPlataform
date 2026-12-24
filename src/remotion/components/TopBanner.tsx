import React from "react";
import { spring, useVideoConfig } from "remotion";

type TopBannerProps = {
  text: string | null;
  sceneFrame: number;
};

export const TopBanner: React.FC<TopBannerProps> = ({ text, sceneFrame }) => {
  const { fps } = useVideoConfig();

  if (!text || !text.trim()) {
    return null;
  }

  const enter = spring({
    frame: sceneFrame,
    fps,
    config: { damping: 12, stiffness: 180, mass: 0.7 },
  });

  const translateY = (1 - enter) * -90;
  const scale = 0.88 + enter * 0.12;
  const fontSize = text.length > 44 ? 38 : 46;

  return (
    <div
      style={{
        position: "absolute",
        top: 130,
        left: 0,
        right: 0,
        display: "flex",
        justifyContent: "center",
        paddingLeft: 70,
        paddingRight: 70,
        pointerEvents: "none",
        transform: `translateY(${translateY}px) scale(${scale})`,
        opacity: Math.min(1, enter * 1.25),
      }}
    >
      <div
        style={{
          maxWidth: 940,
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
            padding: "20px 32px 24px",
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
