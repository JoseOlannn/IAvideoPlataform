import React from "react";
import { spring, useVideoConfig } from "remotion";
import type { ComicSceneSpec } from "../../types/video";

type ComicPanelLayerProps = {
  spec?: ComicSceneSpec | null;
  sceneFrame: number;
};

/**
 * P2 — Modo Cómic Ilustrado (marcos de viñeta, halftone sutil, caja narrativa amarilla
 * y onomatopeya animada con spring). 100% determinista en código ($0).
 */
export const ComicPanelLayer: React.FC<ComicPanelLayerProps> = ({ spec, sceneFrame }) => {
  const { fps } = useVideoConfig();
  if (!spec) return null;

  const ink = spec.ink_color || "#0F172A";
  const accent = spec.accent_color || "#FACC15";
  const onoIn = spring({
    frame: Math.max(0, sceneFrame - 4),
    fps,
    config: { damping: 9, stiffness: 240, mass: 0.55 },
  });

  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      {/* Marco exterior de viñeta de cómic + trama halftone sutil */}
      <div
        style={{
          position: "absolute",
          inset: 18,
          border: `10px solid ${ink}`,
          boxShadow: `inset 0 0 0 4px rgba(255,255,255,0.22), 0 0 0 18px ${ink}`,
          backgroundImage:
            "radial-gradient(rgba(15,23,42,0.16) 1.6px, transparent 1.7px)",
          backgroundSize: "14px 14px",
        }}
      />

      {/* Línea divisoria diagonal o doble panel cuando layout lo pide */}
      {spec.layout === "split_diagonal" ? (
        <div
          style={{
            position: "absolute",
            top: -120,
            bottom: -120,
            left: "49%",
            width: 14,
            backgroundColor: ink,
            transform: "rotate(12deg)",
            boxShadow: `0 0 0 4px #FFFFFF`,
          }}
        />
      ) : null}

      {spec.layout === "duo_panels" ? (
        <div
          style={{
            position: "absolute",
            left: 18,
            right: 18,
            top: "50%",
            height: 12,
            backgroundColor: ink,
            boxShadow: "0 0 0 4px #FFFFFF",
          }}
        />
      ) : null}

      {/* Caja narrativa clásica de novela gráfica */}
      {spec.caption_box ? (
        <div
          style={{
            position: "absolute",
            top: 204,
            left: 46,
            maxWidth: "74%",
            backgroundColor: accent,
            color: ink,
            border: `6px solid ${ink}`,
            boxShadow: `6px 6px 0 ${ink}`,
            padding: "12px 22px",
            fontFamily: '"Inter", "Segoe UI", system-ui, sans-serif',
            fontWeight: 900,
            fontSize: 30,
            lineHeight: 1.15,
            textTransform: "uppercase",
            letterSpacing: "0.02em",
          }}
        >
          {spec.caption_box}
        </div>
      ) : null}

      {/* Onomatopeya animada */}
      {spec.onomatopoeia ? (
        <div
          style={{
            position: "absolute",
            right: 54,
            top: "28%",
            transform: `rotate(-11deg) scale(${0.5 + onoIn * 0.55})`,
            opacity: Math.min(1, onoIn * 1.4),
            fontFamily: '"Inter", "Segoe UI", system-ui, sans-serif',
            fontWeight: 900,
            fontSize: 78,
            color: "#EF4444",
            WebkitTextStroke: `7px ${ink}`,
            paintOrder: "stroke fill",
            textShadow: `6px 8px 0 ${ink}`,
            letterSpacing: "0.03em",
            textTransform: "uppercase",
          }}
        >
          {spec.onomatopoeia}
        </div>
      ) : null}
    </div>
  );
};
