import React from "react";
import { Easing, interpolate, spring, useVideoConfig } from "remotion";
import type { MotionGraphicSpec } from "../../types/video";
import { getLayoutMetrics } from "../formats";

type MotionGraphicsProps = {
  spec?: MotionGraphicSpec | null;
  sceneFrame: number;
  sceneDurationFrames: number;
};

export const MotionGraphics: React.FC<MotionGraphicsProps> = ({
  spec,
  sceneFrame,
  sceneDurationFrames,
}) => {
  const { fps, width, height } = useVideoConfig();
  if (!spec) return null;

  const metrics = getLayoutMetrics(width, height);
  const enter = spring({
    frame: Math.max(0, sceneFrame - 4),
    fps,
    config: { damping: 13, stiffness: 160, mass: 0.7 },
  });

  if (spec.type === "counter") {
    const progress = interpolate(
      sceneFrame,
      [6, Math.max(16, Math.round(sceneDurationFrames * 0.65))],
      [0, 1],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) }
    );
    const val = Math.round(spec.from + (spec.to - spec.from) * progress);
    const accent = spec.color || "#FACC15";
    const topPct = spec.y ?? (metrics.isLandscape ? 28 : 26);

    return (
      <div
        style={{
          position: "absolute",
          top: `${topPct}%`,
          left: "50%",
          transform: `translate(-50%, -50%) scale(${0.86 + enter * 0.14})`,
          opacity: Math.min(1, enter * 1.4),
          backgroundColor: "rgba(15, 23, 42, 0.88)",
          border: `4px solid ${accent}`,
          borderRadius: 28,
          padding: "24px 40px",
          width: "90%",
          textAlign: "center",
          boxShadow: "0 20px 50px rgba(0,0,0,0.45)",
          pointerEvents: "none",
          fontFamily: '"Inter", "Segoe UI", system-ui, sans-serif',
        }}
      >
        <div style={{ fontSize: 28, fontWeight: 800, color: "#CBD5E1", letterSpacing: "0.08em", textTransform: "uppercase" }}>
          {spec.title}
        </div>
        <div style={{ fontSize: metrics.isLandscape ? 92 : 112, fontWeight: 900, color: accent, lineHeight: 1.02, marginTop: 6 }}>
          {val.toLocaleString("es-MX")}
          {spec.unit ? <span style={{ fontSize: 38, marginLeft: 10, color: "#F8FAFC" }}>{spec.unit}</span> : null}
        </div>
        <div style={{ marginTop: 14, height: 10, borderRadius: 99, backgroundColor: "rgba(255,255,255,0.12)", overflow: "hidden" }}>
          <div style={{ width: `${progress * 100}%`, height: "100%", backgroundColor: accent }} />
        </div>
        {spec.subtitle ? (
          <div style={{ marginTop: 10, fontSize: 22, color: "#94A3B8", fontWeight: 600 }}>{spec.subtitle}</div>
        ) : null}
      </div>
    );
  }

  if (spec.type === "comparison") {
    const topPct = spec.y ?? 30;
    const leftX = (1 - enter) * -90;
    const rightX = (1 - enter) * 90;
    return (
      <div
        style={{
          position: "absolute",
          top: `${topPct}%`,
          left: "50%",
          width: "90%",
          transform: "translate(-50%, -50%)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 14,
          pointerEvents: "none",
          fontFamily: '"Inter", "Segoe UI", system-ui, sans-serif',
        }}
      >
        {spec.title ? (
          <div
            style={{
              fontSize: 26,
              fontWeight: 900,
              color: "#FEF08A",
              backgroundColor: "rgba(2, 6, 23, 0.88)",
              border: "2px solid rgba(250, 204, 21, 0.55)",
              borderRadius: 999,
              padding: "8px 24px",
              textTransform: "uppercase",
              letterSpacing: "0.08em",
              boxShadow: "0 8px 20px rgba(0,0,0,0.5)",
            }}
          >
            {spec.title}
          </div>
        ) : null}
        <div style={{ display: "flex", width: "100%", gap: 18, alignItems: "stretch" }}>
          <div
            style={{
              flex: 1,
              transform: `translateX(${leftX}px)`,
              opacity: Math.min(1, enter * 1.4),
              backgroundColor: spec.leftColor || "rgba(234, 88, 12, 0.92)",
              border: "5px solid #FFFFFF",
              borderRadius: 24,
              padding: "24px 20px",
              textAlign: "center",
              boxShadow: "0 16px 36px rgba(0,0,0,0.45)",
            }}
          >
            <div style={{ fontSize: 26, fontWeight: 800, color: "rgba(255,255,255,0.88)", textTransform: "uppercase" }}>
              {spec.leftLabel}
            </div>
            <div style={{ fontSize: 60, fontWeight: 900, color: "#FFFFFF", marginTop: 8 }}>
              {spec.leftValue}
            </div>
          </div>
          <div
            style={{
              flex: 1,
              transform: `translateX(${rightX}px)`,
              opacity: Math.min(1, enter * 1.4),
              backgroundColor: spec.rightColor || "rgba(2, 132, 199, 0.92)",
              border: "5px solid #FFFFFF",
              borderRadius: 24,
              padding: "24px 20px",
              textAlign: "center",
              boxShadow: "0 16px 36px rgba(0,0,0,0.45)",
            }}
          >
            <div style={{ fontSize: 26, fontWeight: 800, color: "rgba(255,255,255,0.88)", textTransform: "uppercase" }}>
              {spec.rightLabel}
            </div>
            <div style={{ fontSize: 60, fontWeight: 900, color: "#FFFFFF", marginTop: 8 }}>
              {spec.rightValue}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (spec.type === "bar_chart") {
    const maxVal = Math.max(1, ...spec.items.map((i) => i.value));
    const topPct = spec.y ?? 28;
    return (
      <div
        style={{
          position: "absolute",
          top: `${topPct}%`,
          left: "50%",
          width: "90%",
          transform: `translate(-50%, -50%) scale(${0.92 + enter * 0.08})`,
          opacity: Math.min(1, enter * 1.3),
          backgroundColor: "rgba(15, 23, 42, 0.9)",
          border: "4px solid rgba(56, 189, 248, 0.7)",
          borderRadius: 24,
          padding: "26px 34px",
          boxShadow: "0 20px 44px rgba(0,0,0,0.45)",
          pointerEvents: "none",
          fontFamily: '"Inter", "Segoe UI", system-ui, sans-serif',
        }}
      >
        <div style={{ fontSize: 32, fontWeight: 900, color: "#F8FAFC", marginBottom: 18, textTransform: "uppercase" }}>
          {spec.title}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {spec.items.map((item, idx) => {
            const p = spring({
              frame: Math.max(0, sceneFrame - (8 + idx * 6)),
              fps,
              config: { damping: 16, stiffness: 120 },
            });
            const pct = Math.min(100, (item.value / maxVal) * 100 * p);
            return (
              <div key={item.label}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 28, fontWeight: 800, color: "#E2E8F0", marginBottom: 8 }}>
                  <span>{item.label}</span>
                  <span style={{ color: item.color || "#FACC15" }}>
                    {item.value.toLocaleString("es-MX")} {item.unit ?? ""}
                  </span>
                </div>
                <div style={{ height: 22, borderRadius: 99, backgroundColor: "rgba(255,255,255,0.12)", overflow: "hidden" }}>
                  <div style={{ width: `${pct}%`, height: "100%", borderRadius: 99, backgroundColor: item.color || "#38BDF8" }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (spec.type === "timeline") {
    const topPct = spec.y ?? 28;
    return (
      <div
        style={{
          position: "absolute",
          top: `${topPct}%`,
          left: "50%",
          width: "90%",
          transform: "translate(-50%, -50%)",
          backgroundColor: "rgba(15, 23, 42, 0.88)",
          border: "4px solid #FACC15",
          borderRadius: 24,
          padding: "22px 28px",
          pointerEvents: "none",
          fontFamily: '"Inter", "Segoe UI", system-ui, sans-serif',
        }}
      >
        {spec.title ? (
          <div style={{ fontSize: 24, fontWeight: 900, color: "#FACC15", marginBottom: 16, textTransform: "uppercase", textAlign: "center" }}>
            {spec.title}
          </div>
        ) : null}
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
          {spec.steps.map((step, idx) => {
            const p = spring({
              frame: Math.max(0, sceneFrame - (6 + idx * 10)),
              fps,
              config: { damping: 12, stiffness: 180 },
            });
            return (
              <div
                key={`${step.time}-${idx}`}
                style={{
                  flex: 1,
                  textAlign: "center",
                  transform: `translateY(${(1 - p) * 20}px)`,
                  opacity: Math.min(1, p * 1.4),
                }}
              >
                <div style={{ display: "inline-block", backgroundColor: "#FACC15", color: "#0F172A", fontWeight: 900, fontSize: 20, padding: "4px 14px", borderRadius: 99 }}>
                  {step.time}
                </div>
                <div style={{ fontSize: 22, fontWeight: 700, color: "#F8FAFC", marginTop: 8 }}>
                  {step.label}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (spec.type === "formula") {
    const topPct = spec.y ?? 27;
    return (
      <div
        style={{
          position: "absolute",
          top: `${topPct}%`,
          left: "50%",
          transform: `translate(-50%, -50%) scale(${0.85 + enter * 0.15})`,
          opacity: Math.min(1, enter * 1.4),
          backgroundColor: "rgba(6, 78, 59, 0.92)",
          border: "5px solid #34D399",
          borderRadius: 24,
          padding: "24px 36px",
          width: "90%",
          textAlign: "center",
          boxShadow: "0 16px 40px rgba(0,0,0,0.45)",
          pointerEvents: "none",
        }}
      >
        <div style={{ fontFamily: "ui-monospace, monospace", fontSize: 54, fontWeight: 900, color: "#FDE047" }}>
          {spec.expression}
        </div>
        {spec.caption ? (
          <div style={{ fontFamily: '"Inter", system-ui, sans-serif', fontSize: 24, fontWeight: 700, color: "#ECFDF5", marginTop: 8 }}>
            {spec.caption}
          </div>
        ) : null}
      </div>
    );
  }

  // arrow_callout
  const xPct = spec.x ?? 50;
  const yPct = spec.y ?? 45;
  return (
    <div
      style={{
        position: "absolute",
        left: `${xPct}%`,
        top: `${yPct}%`,
        transform: `translate(-50%, -50%) scale(${0.7 + enter * 0.3})`,
        opacity: Math.min(1, enter * 1.4),
        pointerEvents: "none",
        display: "flex",
        alignItems: "center",
        gap: 10,
      }}
    >
      <svg width="70" height="40" viewBox="0 0 70 40" style={{ transform: `rotate(${spec.angleDeg ?? 0}deg)` }}>
        <line x1="4" y1="20" x2="54" y2="20" stroke="#FACC15" strokeWidth="8" strokeLinecap="round" />
        <polyline points="38,6 58,20 38,34" fill="none" stroke="#FACC15" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span
        style={{
          backgroundColor: "#EF4444",
          color: "#FFFFFF",
          fontFamily: '"Inter", system-ui, sans-serif',
          fontWeight: 900,
          fontSize: 28,
          padding: "8px 18px",
          borderRadius: 14,
          border: "4px solid #FFFFFF",
          textTransform: "uppercase",
        }}
      >
        {spec.label}
      </span>
    </div>
  );
};
