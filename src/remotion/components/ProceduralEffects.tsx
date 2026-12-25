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

  if (effectId === "volumetric_rays") {
    const drift = Math.sin(sceneFrame * 0.03) * 18;
    const pulse = 0.72 + 0.28 * Math.sin(sceneFrame * 0.07);
    return (
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
      >
        <defs>
          <linearGradient id="vrayGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FEF08A" stopOpacity={0.2 * pulse} />
            <stop offset="50%" stopColor="#7DD3FC" stopOpacity={0.08 * pulse} />
            <stop offset="100%" stopColor="#7DD3FC" stopOpacity={0} />
          </linearGradient>
        </defs>
        <polygon points={`${-120 + drift},0 ${210 + drift},0 ${width * 0.72 + drift},${height} ${width * 0.34 + drift},${height}`} fill="url(#vrayGrad)" />
        <polygon points={`${260 - drift * 0.5},0 ${520 - drift * 0.5},0 ${width * 1.1},${height} ${width * 0.74},${height}`} fill="url(#vrayGrad)" opacity="0.55" />
      </svg>
    );
  }

  if (effectId === "atmospheric_fog") {
    const shiftA = ((sceneFrame * 1.6) % (width * 0.6)) - width * 0.15;
    const shiftB = ((sceneFrame * 2.4) % (width * 0.6)) - width * 0.2;
    return (
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none", overflow: "hidden" }}>
        <div
          style={{
            position: "absolute",
            left: shiftA - width * 0.2,
            bottom: "-6%",
            width: width * 1.6,
            height: height * 0.42,
            background: "radial-gradient(ellipse at center, rgba(148,163,184,0.22) 0%, rgba(15,23,42,0) 70%)",
          }}
        />
        <div
          style={{
            position: "absolute",
            left: -shiftB,
            top: "12%",
            width: width * 1.4,
            height: height * 0.34,
            background: "radial-gradient(ellipse at center, rgba(56,189,248,0.12) 0%, rgba(15,23,42,0) 68%)",
          }}
        />
      </div>
    );
  }

  if (effectId === "shockwave_rings") {
    const cx = width * 0.5;
    const cy = height * 0.46;
    const maxR = Math.max(width, height) * 0.68;
    return (
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
      >
        {[0, 0.33, 0.66].map((offset, idx) => {
          const p = (sceneFrame * 0.032 + offset) % 1;
          const r = 80 + p * maxR;
          const op = (1 - p) * 0.65;
          return (
            <circle
              key={idx}
              cx={cx}
              cy={cy}
              r={r}
              fill="none"
              stroke={idx === 1 ? "#FACC15" : "#EF4444"}
              strokeWidth={Math.max(2, (1 - p) * 14)}
              opacity={op}
            />
          );
        })}
      </svg>
    );
  }

  if (effectId === "wind_debris") {
    return (
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
      >
        {Array.from({ length: 24 }, (_, i) => {
          const y = ((i * 79 + 40) % (height - 80)) + 40;
          const speed = 44 + (i % 5) * 16;
          const len = 120 + (i % 4) * 85;
          const x = ((sceneFrame * speed + i * 190) % (width + len * 2)) - len;
          return (
            <line
              key={i}
              x1={x}
              y1={y}
              x2={x + len}
              y2={y - 6}
              stroke={i % 3 === 0 ? "#FEF08A" : "#E2E8F0"}
              strokeWidth={i % 4 === 0 ? 5 : 2.5}
              strokeLinecap="round"
              opacity={0.28 + (i % 3) * 0.14}
            />
          );
        })}
      </svg>
    );
  }

  if (effectId === "ember_storm") {
    return (
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
      >
        {Array.from({ length: 26 }, (_, i) => {
          const baseX = ((i * 47 + 19) % 100) / 100;
          const riseSpeed = 0.008 + (i % 4) * 0.003;
          const p = (sceneFrame * riseSpeed + i * 0.13) % 1;
          const x = baseX * width + Math.sin(sceneFrame * 0.1 + i) * 32;
          const y = height * (1.05 - p * 1.1);
          const r = 3 + (i % 4) * 2.4;
          return (
            <circle
              key={i}
              cx={x}
              cy={y}
              r={r}
              fill={i % 2 === 0 ? "#FB923C" : "#FDE047"}
              opacity={(1 - Math.abs(p - 0.45)) * 0.72}
            />
          );
        })}
      </svg>
    );
  }

  return null;
};
