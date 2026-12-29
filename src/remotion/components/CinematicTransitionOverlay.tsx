import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import type { SceneTransition } from "../../types/video";

type CinematicTransitionOverlayProps = {
  transition: SceneTransition;
  isFirst: boolean;
  sceneFrame: number;
  accentColor?: string;
};

/**
 * IAvideoPlataform 8.0 — Transiciones rápidas cero-fantasma (3–5 frames).
 * No mezclan dos escenas semitransparentes: producen impacto visual nítido en cortes.
 */
export function getTransitionContainerStyle(
  transition: SceneTransition,
  isFirst: boolean,
  sceneFrame: number,
  width: number
): React.CSSProperties {
  if (isFirst) return {};
  if (transition === "whip_pan" && sceneFrame < 4) {
    const p = sceneFrame / 4;
    const dx = Math.round((1 - p) * width * 0.22);
    const blur = ((1 - p) * 10).toFixed(1);
    return {
      transform: `translateX(${dx}px) scale(${1.04 - p * 0.04})`,
      filter: `blur(${blur}px)`,
    };
  }
  if (transition === "zoom_punch" && sceneFrame < 3) {
    const scale = interpolate(sceneFrame, [0, 1, 2], [1.08, 1.03, 1.0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    return {
      transform: `scale(${scale.toFixed(4)})`,
    };
  }
  return {};
}

export const CinematicTransitionOverlay: React.FC<CinematicTransitionOverlayProps> = ({
  transition,
  isFirst,
  sceneFrame,
  accentColor = "#FACC15",
}) => {
  if (isFirst) return null;

  if (transition === "wipe_band" && sceneFrame < 5) {
    const tx = interpolate(sceneFrame, [0, 4], [-35, 135], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    return (
      <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden" }}>
        <div
          style={{
            position: "absolute",
            top: "-20%",
            bottom: "-20%",
            width: "32%",
            left: `${tx}%`,
            transform: "skewX(-16deg)",
            background: `linear-gradient(90deg, ${accentColor} 0%, #0F172A 100%)`,
            opacity: 0.92,
          }}
        />
      </AbsoluteFill>
    );
  }

  if (transition === "flash_impact" && sceneFrame < 3) {
    const op = interpolate(sceneFrame, [0, 1, 2], [0.76, 0.36, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    return (
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          backgroundColor: "#FEF9C3",
          opacity: op,
        }}
      />
    );
  }

  if (transition === "whip_pan" && sceneFrame < 3) {
    const op = interpolate(sceneFrame, [0, 2], [0.35, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    return (
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          background:
            "repeating-linear-gradient(0deg, rgba(255,255,255,0.22) 0px, rgba(255,255,255,0.22) 10px, transparent 10px, transparent 36px)",
          opacity: op,
        }}
      />
    );
  }

  return null;
};
