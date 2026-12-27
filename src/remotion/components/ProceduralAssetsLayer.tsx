import React from "react";
import { useVideoConfig } from "remotion";
import { createSeededRandom } from "../../lib/animation/physics.mjs";
import type { ProceduralAssetSpec } from "../../types/video";

type ProceduralAssetsLayerProps = {
  assets?: ProceduralAssetSpec[];
  layer: "back" | "mid" | "front";
  sceneFrame: number;
};

const INK = "#0F172A";

function renderAsset(asset: ProceduralAssetSpec, frame: number, width: number, height: number) {
  const rng = createSeededRandom(asset.seed || 101);
  const cx = (asset.x / 100) * width;
  const cy = (asset.y / 100) * height;
  const s = asset.scale ?? 1;
  const p = asset.primaryColor || "#38BDF8";
  const sec = asset.secondaryColor || "#FDE68A";
  const acc = asset.accentColor || "#FACC15";
  const comp = Math.max(3, Math.min(10, asset.complexity ?? 5));
  const bob = Math.sin(frame * 0.08 + (asset.seed % 17)) * 10;

  switch (asset.archetype) {
    /* ---------- LANDSCAPES ---------- */
    case "fbm_mountain_ridge":
    case "canyon_layers":
    case "coastal_dunes":
    case "crater_horizon": {
      const pts: string[] = [`0,${height}`];
      const steps = 12 + comp;
      const baseLine = height * (asset.archetype === "canyon_layers" ? 0.56 : 0.68);
      for (let i = 0; i <= steps; i += 1) {
        const px = (i / steps) * width;
        const n1 = Math.sin(i * 0.8 + rng() * 2) * (asset.archetype === "coastal_dunes" ? 48 : 135);
        const n2 = Math.cos(i * 1.9 + rng() * 3) * (asset.archetype === "crater_horizon" ? 28 : 54);
        pts.push(`${px.toFixed(0)},${(baseLine - Math.abs(n1) + n2).toFixed(0)}`);
      }
      pts.push(`${width},${height}`);
      return (
        <g key={asset.id}>
          <polygon points={pts.join(" ")} fill={p} opacity={0.85} />
          <polygon
            points={`0,${height} ${pts.slice(1, -1).map((pt) => {
              const [x, y] = pt.split(",").map(Number);
              return `${x},${y + 115}`;
            }).join(" ")} ${width},${height}`}
            fill={sec}
            opacity={0.25}
          />
        </g>
      );
    }
    case "floating_islands": {
      return (
        <g key={asset.id} transform={`translate(0, ${bob * 0.8})`}>
          {[0, 1, 2].map((i) => {
            const ix = 190 + i * 330 + (rng() - 0.5) * 80;
            const iy = 520 + (i % 2) * 210 + Math.sin(frame * 0.05 + i) * 16;
            const iw = 150 + i * 24;
            return (
              <g key={i}>
                <polygon points={`${ix - iw},${iy} ${ix + iw},${iy} ${ix + iw * 0.35},${iy + 150} ${ix - iw * 0.4},${iy + 110}`} fill={p} stroke={INK} strokeWidth={5} />
                <ellipse cx={ix} cy={iy} rx={iw} ry={22} fill={sec} opacity={0.8} />
              </g>
            );
          })}
        </g>
      );
    }

    /* ---------- STRUCTURES ---------- */
    case "cloud_temple":
    case "monolith_gate":
      return (
        <g key={asset.id} transform={`translate(${cx}, ${cy}) scale(${s})`}>
          <rect x={-160} y={-240} width={58} height={360} rx={8} fill={p} stroke={INK} strokeWidth={7} />
          <rect x={102} y={-240} width={58} height={360} rx={8} fill={p} stroke={INK} strokeWidth={7} />
          <polygon points="-200,-240 0,-355 200,-240" fill={acc} stroke={INK} strokeWidth={7} strokeLinejoin="round" />
          <rect x={-175} y={-240} width={350} height={36} rx={6} fill={sec} stroke={INK} strokeWidth={6} />
          <circle cx={0} cy={-130} r={46 + Math.sin(frame * 0.14) * 5} fill={acc} opacity={0.28} />
        </g>
      );
    case "suspension_bridge":
      return (
        <g key={asset.id} transform={`translate(${cx}, ${cy}) scale(${s})`}>
          <rect x={-260} y={-10} width={520} height={24} rx={6} fill={p} stroke={INK} strokeWidth={6} />
          <rect x={-180} y={-230} width={28} height={260} fill={sec} stroke={INK} strokeWidth={6} />
          <rect x={152} y={-230} width={28} height={260} fill={sec} stroke={INK} strokeWidth={6} />
          <path d="M-260,-60 Q-166,-220 0,-90 T260,-60" fill="none" stroke={acc} strokeWidth={7} />
          {[-140, -80, -20, 40, 100, 140].map((x) => (
            <line key={x} x1={x} y1={-120} x2={x} y2={-10} stroke={sec} strokeWidth={3.5} opacity={0.75} />
          ))}
        </g>
      );
    case "crystal_tower":
    case "observatory_dome":
    case "gear_workshop":
      return (
        <g key={asset.id} transform={`translate(${cx}, ${cy}) scale(${s})`}>
          <polygon points="-110,160 -70,-210 0,-300 70,-210 110,160" fill={p} stroke={INK} strokeWidth={7} opacity={0.92} />
          <polygon points="0,-300 70,-210 110,160 0,160" fill={sec} opacity={0.28} />
          <circle cx={0} cy={-160} r={42} fill={acc} opacity={0.45 + Math.sin(frame * 0.16) * 0.18} />
          <line x1={0} y1={-300} x2={0} y2={-380} stroke={acc} strokeWidth={7} strokeLinecap="round" />
        </g>
      );

    /* ---------- VEHICLES ---------- */
    case "airship_glider":
    case "wind_skiff":
      return (
        <g key={asset.id} transform={`translate(${cx + Math.sin(frame * 0.05) * 42}, ${cy + bob * 1.4}) scale(${s})`}>
          <ellipse cx={0} cy={-40} rx={165} ry={74} fill={p} stroke={INK} strokeWidth={7} />
          <path d="M-165,-40 Q0,-96 165,-40" fill="none" stroke={sec} strokeWidth={8} opacity={0.65} />
          <rect x={-54} y={54} width={108} height={38} rx={10} fill={acc} stroke={INK} strokeWidth={6} />
          <line x1={-34} y1={28} x2={-34} y2={54} stroke={INK} strokeWidth={5} />
          <line x1={34} y1={28} x2={34} y2={54} stroke={INK} strokeWidth={5} />
          <polygon points="-190,-60 -138,-35 -190,-10" fill={acc} stroke={INK} strokeWidth={5} />
        </g>
      );
    case "research_rover":
    case "orbital_pod":
    case "micro_rocket": {
      const rotWheel = (frame * 6) % 360;
      return (
        <g key={asset.id} transform={`translate(${cx + Math.sin(frame * 0.04) * 28}, ${cy + bob * 0.4}) scale(${s})`}>
          <rect x={-120} y={-50} width={240} height={84} rx={22} fill={p} stroke={INK} strokeWidth={7} />
          <rect x={-64} y={-104} width={118} height={58} rx={14} fill={sec} stroke={INK} strokeWidth={6} />
          <circle cx={0} cy={-75} r={20} fill={acc} opacity={0.85} />
          {[-72, 0, 72].map((wx) => (
            <g key={wx} transform={`translate(${wx}, 44) rotate(${rotWheel})`}>
              <circle r={30} fill="#1E293B" stroke={INK} strokeWidth={6} />
              <line x1={-20} y1={0} x2={20} y2={0} stroke={sec} strokeWidth={4} />
            </g>
          ))}
        </g>
      );
    }

    /* ---------- SCIENTIFIC ---------- */
    case "quantum_prism":
      return (
        <g key={asset.id} transform={`translate(${cx}, ${cy + bob * 0.6}) scale(${s})`}>
          {/* Haz de entrada */}
          <line x1={-290} y1={16} x2={-52} y2={16} stroke="#FFFFFF" strokeWidth={11} strokeLinecap="round" opacity={0.88} />
          {/* Espectro disperso */}
          {["#EF4444", "#F59E0B", "#FACC15", "#22C55E", "#38BDF8", "#A855F7"].map((col, idx) => (
            <line
              key={col}
              x1={48}
              y1={-12 + idx * 11}
              x2={310}
              y2={-110 + idx * 46 + Math.sin(frame * 0.14 + idx) * 8}
              stroke={col}
              strokeWidth={9}
              strokeLinecap="round"
              opacity={0.85}
            />
          ))}
          <polygon points="0,-130 132,96 -132,96" fill={sec} opacity={0.34} stroke={p} strokeWidth={9} strokeLinejoin="round" />
        </g>
      );
    case "orbital_atom":
    case "magnetic_coil":
      return (
        <g key={asset.id} transform={`translate(${cx}, ${cy + bob * 0.6}) scale(${s})`}>
          {[0, 60, 120].map((deg, idx) => (
            <g key={deg} transform={`rotate(${deg + frame * (idx % 2 === 0 ? 1.4 : -1.1)})`}>
              <ellipse rx={165} ry={58} fill="none" stroke={idx === 1 ? acc : p} strokeWidth={6} opacity={0.85} />
              <circle cx={165} cy={0} r={14} fill={sec} stroke={INK} strokeWidth={4} />
            </g>
          ))}
          <circle r={34} fill={acc} stroke={INK} strokeWidth={6} />
        </g>
      );
    case "lever_fulcrum": {
      const tilt = Math.sin(frame * 0.1) * 18;
      return (
        <g key={asset.id} transform={`translate(${cx}, ${cy}) scale(${s})`}>
          <polygon points="-58,92 0,-6 58,92" fill={sec} stroke={INK} strokeWidth={7} strokeLinejoin="round" />
          <g transform={`translate(0, -6) rotate(${tilt})`}>
            <rect x={-230} y={-14} width={460} height={28} rx={10} fill={p} stroke={INK} strokeWidth={7} />
            <rect x={-210} y={-92} width={88} height={78} rx={10} fill="#475569" stroke={INK} strokeWidth={7} />
            <circle cx={185} cy={-46} r={34} fill={acc} stroke={INK} strokeWidth={6} />
          </g>
        </g>
      );
    }
    case "interlocking_gears":
    case "harmonic_pendulum": {
      const rot = frame * 1.8;
      return (
        <g key={asset.id} transform={`translate(${cx}, ${cy}) scale(${s})`}>
          <g transform={`translate(-64, -20) rotate(${rot})`}>
            <circle r={88} fill={p} stroke={INK} strokeWidth={7} strokeDasharray="24 14" />
            <circle r={32} fill={sec} stroke={INK} strokeWidth={6} />
          </g>
          <g transform={`translate(88, 52) rotate(${-rot * 1.35})`}>
            <circle r={66} fill={acc} stroke={INK} strokeWidth={7} strokeDasharray="20 12" />
            <circle r={24} fill="#0F172A" stroke={INK} strokeWidth={5} />
          </g>
        </g>
      );
    }

    /* ---------- OBJECTS ---------- */
    case "energy_crystal":
    case "ancient_compass":
    case "mechanical_cube":
    case "light_lens":
    case "signal_beacon":
      return (
        <g key={asset.id} transform={`translate(${cx}, ${cy + bob * 1.1}) scale(${s}) rotate(${Math.sin(frame * 0.08) * 10})`}>
          <polygon points="0,-102 68,-26 42,88 -42,88 -68,-26" fill={p} stroke={INK} strokeWidth={7} strokeLinejoin="round" />
          <polygon points="0,-102 68,-26 0,12" fill={sec} opacity={0.55} />
          <circle r={24 + Math.sin(frame * 0.25) * 6} fill={acc} opacity={0.5} />
        </g>
      );

    /* ---------- ENVIRONMENTAL ---------- */
    case "aurora_ribbons":
    case "lightning_arcs":
      return (
        <g key={asset.id}>
          {[0, 1].map((i) => (
            <path
              key={i}
              d={`M-40,${280 + i * 160} Q${width * 0.3},${200 + Math.sin(frame * 0.08 + i) * 70} ${width * 0.65},${320 + i * 120} T${width + 60},${240 + i * 140}`}
              fill="none"
              stroke={i === 0 ? p : acc}
              strokeWidth={28 - i * 10}
              opacity={0.28}
              strokeLinecap="round"
            />
          ))}
        </g>
      );
    case "wind_trees":
    case "floating_lanterns":
    case "energy_geyser":
      return (
        <g key={asset.id}>
          {Array.from({ length: 4 }, (_, i) => {
            const x = 110 + i * 280;
            const y = height - 90 - ((frame * 0.8 + i * 110) % 240) * (asset.archetype === "floating_lanterns" ? 1 : 0);
            const sway = Math.sin(frame * 0.1 + i) * 16;
            return asset.archetype === "floating_lanterns" ? (
              <rect key={i} x={x + sway} y={y} width={34} height={46} rx={10} fill={acc} opacity={0.7} stroke={INK} strokeWidth={4} />
            ) : (
              <path
                key={i}
                d={`M${x - 16},${height} Q${x + sway},${height - 150} ${x + sway * 1.3},${height - 250} Q${x + 28 + sway},${height - 130} ${x + 18},${height} Z`}
                fill={p}
                opacity={0.62}
              />
            );
          })}
        </g>
      );

    /* ---------- DECORATIONS ---------- */
    case "blueprint_arcs":
    case "constellation_net":
    case "hud_rings":
    case "geometric_banner":
    default: {
      const pts = Array.from({ length: comp }, (_, i) => ({
        x: width * (0.14 + rng() * 0.72),
        y: height * (0.16 + rng() * 0.36),
        r: 5 + (i % 3) * 4,
      }));
      return (
        <g key={asset.id} opacity={0.34}>
          {pts.map((pt, i) => (
            <React.Fragment key={i}>
              {i > 0 ? (
                <line x1={pts[i - 1].x} y1={pts[i - 1].y} x2={pt.x} y2={pt.y} stroke={p} strokeWidth={3} strokeDasharray="10 8" />
              ) : null}
              <circle cx={pt.x} cy={pt.y} r={pt.r} fill={acc} />
            </React.Fragment>
          ))}
        </g>
      );
    }
  }
}

export const ProceduralAssetsLayer: React.FC<ProceduralAssetsLayerProps> = ({
  assets = [],
  layer,
  sceneFrame,
}) => {
  const { width, height } = useVideoConfig();
  const filtered = assets.filter((a) => a.layer === layer);
  if (filtered.length === 0) return null;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{ position: "absolute", inset: 0, pointerEvents: "none", overflow: "visible" }}
    >
      {filtered.map((a) => renderAsset(a, sceneFrame, width, height))}
    </svg>
  );
};
