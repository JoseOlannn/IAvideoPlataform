import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import type { ProgressiveTransformationSpec } from "../../types/video";

type ProgressiveHudOverlayProps = {
  spec: ProgressiveTransformationSpec;
  sceneFrame: number;
};

/**
 * HUD educativo limpio para `PROGRESSIVE_TRANSFORMATION`.
 * NUNCA se renderiza cuando `spec.showEducationalHud === false` (`AUTONOMOUS_CINEMATIC`).
 */
export const ProgressiveHudOverlay: React.FC<ProgressiveHudOverlayProps> = ({
  spec,
  sceneFrame,
}) => {
  if (!spec.showEducationalHud) return null;

  const isHook = Boolean(spec.isHookPreview);
  const isFinal = Boolean(spec.isFinalShowcase);
  const stageIdx = spec.stageIndex;
  const counterLabel = isHook
    ? "RESULTADO FINAL · 06 / 06"
    : isFinal
      ? "COMPARACIÓN · 00 → 06"
      : stageIdx === 0
        ? "BASELINE · 00 / 06"
        : `ETAPA 0${stageIdx} / 06`;

  // Barrido luminoso breve al cambiar de etapa (frames 0..14)
  const hasTransition = spec.transitionFromStage !== null && spec.transitionFromStage !== undefined;
  const showSweep = hasTransition && sceneFrame < 14;
  const sweepX = showSweep ? interpolate(sceneFrame, [0, 14], [-8, 108], { extrapolateRight: "clamp" }) : 0;
  const sweepOpacity = showSweep ? interpolate(sceneFrame, [0, 3, 11, 14], [0, 0.9, 0.72, 0], { extrapolateRight: "clamp" }) : 0;

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {/* Pill educativo compacto bajo TopBanner (zona segura 9:16) */}
      <div
        style={{
          position: "absolute",
          top: 232,
          left: "50%",
          transform: "translateX(-50%)",
          width: 780,
          padding: "14px 22px",
          borderRadius: 18,
          background: "rgba(9, 14, 28, 0.74)",
          border: "1.5px solid rgba(56, 189, 248, 0.42)",
          boxShadow: "0 12px 32px rgba(2, 6, 23, 0.55)",
          backdropFilter: "blur(8px)",
          display: "flex",
          flexDirection: "column",
          gap: 10,
          fontFamily: "Inter, 'Segoe UI', system-ui, sans-serif",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span
            style={{
              fontSize: 22,
              fontWeight: 800,
              letterSpacing: "0.06em",
              color: isHook || isFinal || stageIdx === 6 ? "#FACC15" : "#38BDF8",
            }}
          >
            {counterLabel}
          </span>
          <span
            style={{
              fontSize: 20,
              fontWeight: 600,
              color: "#E2E8F0",
            }}
          >
            {isHook ? "6 capas acumulativas" : isFinal ? `Hash ${spec.sceneIdentityHash.slice(0, 8)}` : spec.shortDelta}
          </span>
        </div>

        {/* Barra segmentada REAL (6 pasos exactos) */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 8 }}>
          {[1, 2, 3, 4, 5, 6].map((step) => {
            const active = isHook || isFinal || stageIdx >= step;
            const current = !isHook && !isFinal && stageIdx === step;
            return (
              <div
                key={step}
                style={{
                  height: 9,
                  borderRadius: 999,
                  background: active
                    ? current
                      ? "linear-gradient(90deg, #38BDF8, #FACC15)"
                      : "linear-gradient(90deg, #0EA5E9, #2DD4BF)"
                    : "rgba(148, 163, 184, 0.25)",
                  boxShadow: current ? "0 0 12px rgba(250, 204, 21, 0.7)" : "none",
                }}
              />
            );
          })}
        </div>
      </div>

      {/* Transición luminosa de barrido entre etapas */}
      {showSweep && (
        <div
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            left: `${sweepX}%`,
            width: 110,
            transform: "translateX(-50%) skewX(-8deg)",
            background:
              "linear-gradient(90deg, rgba(56,189,248,0) 0%, rgba(125,211,252,0.58) 42%, rgba(254,240,138,0.92) 52%, rgba(56,189,248,0) 100%)",
            opacity: sweepOpacity,
          }}
        />
      )}
    </AbsoluteFill>
  );
};
