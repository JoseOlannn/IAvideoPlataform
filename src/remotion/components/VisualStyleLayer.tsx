import React from "react";
import { useVideoConfig } from "remotion";

type VisualStyleLayerProps = {
  preset?: string;
};

/**
 * Capa de identidad visual real por preset de estilo (Command Center 6.0).
 * Diferencia whiteboard, cómic, anime, documental realista, motion graphics, etc.
 */
export const VisualStyleLayer: React.FC<VisualStyleLayerProps> = ({ preset }) => {
  const { width, height } = useVideoConfig();
  if (!preset || preset === "2d-animation" || preset === "2.5d-animation") {
    return null;
  }

  const isLandscape = width > height;

  if (preset === "whiteboard-animation") {
    return (
      <div
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          border: "18px solid rgba(254,249,195,0.88)",
          boxShadow: "inset 0 0 0 4px #334155, inset 0 0 80px rgba(254,243,199,0.18)",
          backgroundImage:
            "linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px)",
          backgroundSize: "52px 52px",
        }}
      />
    );
  }

  if (preset === "comic-animation") {
    return (
      <div
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          border: "14px solid #020617",
          boxShadow: "inset 0 0 0 5px #FACC15",
          backgroundImage:
            "radial-gradient(rgba(2,6,23,0.18) 1.5px, transparent 1.5px)",
          backgroundSize: "12px 12px",
          opacity: 0.72,
        }}
      />
    );
  }

  if (preset === "anime-inspired-original") {
    const barH = isLandscape ? "6%" : "4%";
    return (
      <>
        <div
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            background:
              "linear-gradient(125deg, rgba(244,63,94,0.08) 0%, transparent 40%, rgba(56,189,248,0.1) 100%)",
          }}
        />
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: barH, backgroundColor: "rgba(2,6,23,0.82)", pointerEvents: "none" }} />
        <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: barH, backgroundColor: "rgba(2,6,23,0.82)", pointerEvents: "none" }} />
      </>
    );
  }

  if (preset === "realistic-documentary" || preset === "3d-animation" || preset === "cinematic-cartoon") {
    const barH = isLandscape ? "7%" : "0%";
    return (
      <>
        <div
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            backgroundImage:
              "radial-gradient(rgba(255,255,255,0.04) 1px, transparent 0)",
            backgroundSize: "5px 5px",
            opacity: 0.65,
          }}
        />
        {barH !== "0%" ? (
          <>
            <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: barH, backgroundColor: "#020617", pointerEvents: "none" }} />
            <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: barH, backgroundColor: "#020617", pointerEvents: "none" }} />
          </>
        ) : null}
      </>
    );
  }

  if (preset === "motion-graphics" || preset === "educational-illustration") {
    return (
      <div
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          backgroundImage:
            "linear-gradient(to right, rgba(56,189,248,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.06) 1px, transparent 1px)",
          backgroundSize: "64px 64px",
        }}
      />
    );
  }

  if (preset === "storytime-cartoon") {
    return (
      <div
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          boxShadow: "inset 0 0 110px rgba(251,191,36,0.16)",
        }}
      />
    );
  }

  return null;
};
