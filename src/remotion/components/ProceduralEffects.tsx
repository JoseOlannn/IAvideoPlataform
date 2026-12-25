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

  if (effectId === "snowfall") {
    return (
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
      >
        {Array.from({ length: 34 }, (_, i) => {
          const isForeground = i >= 24;
          const baseX = ((i * 41 + 11) % 100) / 100;
          const fallSpeed = isForeground ? 0.011 + (i % 4) * 0.0028 : 0.005 + (i % 5) * 0.0016;
          const p = (sceneFrame * fallSpeed + i * 0.09) % 1;
          const sway = Math.sin(sceneFrame * (isForeground ? 0.07 : 0.04) + i * 1.7) * (isForeground ? 38 : 22);
          const x = (baseX * width + sway + width) % width;
          const y = -20 + p * (height + 40);
          const r = isForeground ? 5.5 + (i % 3) * 2.8 : 2.4 + (i % 3) * 1.5;
          const opacity = isForeground ? 0.42 + (i % 3) * 0.12 : 0.55 + (i % 3) * 0.14;
          return (
            <circle
              key={i}
              cx={x}
              cy={y}
              r={r}
              fill={i % 7 === 0 ? "#BAE6FD" : "#FFFFFF"}
              opacity={opacity}
            />
          );
        })}
      </svg>
    );
  }

  if (effectId === "snow_sparks") {
    return (
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
      >
        {Array.from({ length: 24 }, (_, i) => {
          const y = ((i * 83 + 29) % (height - 60)) + 30;
          const speed = 52 + (i % 5) * 18;
          const len = 95 + (i % 4) * 75;
          const x = width + len - ((sceneFrame * speed + i * 173) % (width + len * 2));
          const isSpark = i % 3 === 0;
          return (
            <line
              key={`ws-${i}`}
              x1={x}
              y1={y}
              x2={x + len}
              y2={y + 18}
              stroke={isSpark ? (i % 2 === 0 ? "#FDE047" : "#FB923C") : "#E0F2FE"}
              strokeWidth={isSpark ? 4.5 : 2.5}
              strokeLinecap="round"
              opacity={isSpark ? 0.72 : 0.45}
            />
          );
        })}
        {Array.from({ length: 18 }, (_, i) => {
          const seedX = ((i * 67 + 17) % 100) / 100;
          const speed = 0.025 + (i % 4) * 0.008;
          const p = (sceneFrame * speed + i * 0.14) % 1;
          const cx = width * (1.05 - p * 1.15);
          const cy = seedX * height + Math.sin(sceneFrame * 0.25 + i) * 34;
          const r = i % 2 === 0 ? 4.5 : 3.2;
          return (
            <circle
              key={`sp-${i}`}
              cx={cx}
              cy={cy}
              r={r}
              fill={i % 3 === 0 ? "#FFFFFF" : i % 3 === 1 ? "#FDE047" : "#FB923C"}
              opacity={0.78}
            />
          );
        })}
      </svg>
    );
  }

  if (effectId === "film_grain") {
    const jitterX = (sceneFrame * 37) % 120;
    const jitterY = (sceneFrame * 53) % 120;
    return (
      <div
        style={{
          position: "absolute",
          inset: -60,
          pointerEvents: "none",
          transform: `translate(${jitterX - 60}px, ${jitterY - 60}px)`,
          backgroundImage:
            "radial-gradient(rgba(255,255,255,0.06) 1px, transparent 0), radial-gradient(rgba(0,0,0,0.06) 1px, transparent 0)",
          backgroundSize: "6px 6px, 9px 9px",
          backgroundPosition: "0 0, 3px 4px",
          opacity: 0.72,
        }}
      />
    );
  }

  if (effectId === "bloom") {
    const pulse = 0.78 + Math.sin(sceneFrame * 0.08) * 0.22;
    return (
      <div
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          background: `radial-gradient(circle at 50% 38%, rgba(254,249,195,${(0.18 * pulse).toFixed(3)}) 0%, rgba(56,189,248,${(0.08 * pulse).toFixed(3)}) 42%, rgba(0,0,0,0) 76%)`,
          mixBlendMode: "screen",
        }}
      />
    );
  }

  if (effectId === "rain") {
    return (
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
      >
        {Array.from({ length: 42 }, (_, i) => {
          const baseX = ((i * 53 + 17) % 100) / 100;
          const speed = 64 + (i % 5) * 18;
          const len = 58 + (i % 4) * 26;
          const y = ((sceneFrame * speed + i * 197) % (height + len * 2)) - len;
          const x = baseX * width - (y * 0.16);
          const wrappedX = ((x % width) + width) % width;
          return (
            <line
              key={`rain-${i}`}
              x1={wrappedX}
              y1={y}
              x2={wrappedX - 10}
              y2={y + len}
              stroke="#BAE6FD"
              strokeWidth={i % 4 === 0 ? 3 : 1.8}
              strokeLinecap="round"
              opacity={i % 3 === 0 ? 0.55 : 0.32}
            />
          );
        })}
      </svg>
    );
  }

  if (effectId === "electricity") {
    const activeBolt = sceneFrame % 9 < 4;
    if (!activeBolt) return null;
    const baseY = height * (0.28 + ((sceneFrame * 13) % 40) / 100);
    const pts: string[] = [];
    for (let i = 0; i <= 8; i += 1) {
      const px = (i / 8) * width;
      const jitter = Math.sin(sceneFrame * 3.1 + i * 4.7) * (i === 0 || i === 8 ? 0 : 48);
      pts.push(`${px.toFixed(0)},${(baseY + jitter).toFixed(0)}`);
    }
    return (
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
      >
        <polyline
          points={pts.join(" ")}
          fill="none"
          stroke="#38BDF8"
          strokeWidth={12}
          strokeLinejoin="round"
          opacity={0.38}
        />
        <polyline
          points={pts.join(" ")}
          fill="none"
          stroke="#E0F2FE"
          strokeWidth={4}
          strokeLinejoin="round"
          opacity={0.95}
        />
      </svg>
    );
  }

  return null;
};
