import React from "react";
import { useVideoConfig } from "remotion";
import type { SceneEffect } from "../../types/video";

type ProceduralEffectsProps = {
  effectId?: SceneEffect;
  sceneFrame: number;
};

const PARTICLES = Array.from({ length: 18 }, (_, i) => ({
  id: i,
  xPct: ((i * 37 + 13) % 94) + 3,
  yPct: ((i * 53 + 7) % 90) + 5,
  r: 3 + (i % 4) * 2.2,
  speed: 0.6 + (i % 5) * 0.25,
  opacity: 0.2 + (i % 3) * 0.14,
}));

export const ProceduralEffects: React.FC<ProceduralEffectsProps> = ({
  effectId = "none",
  sceneFrame,
}) => {
  const { width, height } = useVideoConfig();

  if (effectId === "none") return null;

  if (effectId === "floating_particles") {
    return (
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
      >
        {PARTICLES.map((p) => {
          const driftY = (p.yPct - ((sceneFrame * p.speed * 0.12) % 100) + 100) % 100;
          const swayX = Math.sin(sceneFrame * 0.05 + p.id) * 14;
          return (
            <circle
              key={p.id}
              cx={(p.xPct / 100) * width + swayX}
              cy={(driftY / 100) * height}
              r={p.r}
              fill="#FEF08A"
              opacity={p.opacity}
            />
          );
        })}
      </svg>
    );
  }

  if (effectId === "speed_lines") {
    const cx = width / 2;
    const cy = height / 2;
    const outer = Math.max(width, height) * 0.72;
    const lines = 16;
    const pulse = 0.85 + Math.sin(sceneFrame * 0.35) * 0.15;

    return (
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
      >
        {Array.from({ length: lines }, (_, i) => {
          const angle = (i / lines) * Math.PI * 2 + sceneFrame * 0.01;
          const inner = Math.min(width, height) * (0.34 + (i % 2) * 0.05) * pulse;
          return (
            <line
              key={i}
              x1={cx + Math.cos(angle) * inner}
              y1={cy + Math.sin(angle) * inner}
              x2={cx + Math.cos(angle) * outer}
              y2={cy + Math.sin(angle) * outer}
              stroke="#FACC15"
              strokeWidth={i % 2 === 0 ? 6 : 3}
              opacity={0.28}
              strokeLinecap="round"
            />
          );
        })}
      </svg>
    );
  }

  if (effectId === "grid_pulse") {
    const opacity = 0.08 + Math.abs(Math.sin(sceneFrame * 0.08)) * 0.08;
    return (
      <div
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          backgroundImage:
            "linear-gradient(to right, rgba(56,189,248,0.5) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.5) 1px, transparent 1px)",
          backgroundSize: "72px 72px",
          opacity,
        }}
      />
    );
  }

  if (effectId === "spotlight") {
    const shift = Math.sin(sceneFrame * 0.04) * 6;
    return (
      <div
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          background: `radial-gradient(circle at ${50 + shift}% 48%, rgba(255,255,255,0.22) 0%, rgba(15,23,42,0.08) 38%, rgba(15,23,42,0.46) 100%)`,
        }}
      />
    );
  }

  return null;
};
