import React from "react";
import { AbsoluteFill, interpolate, spring, useVideoConfig } from "remotion";
import type { SceneRecord } from "../../types/video";

type KineticStageOverlayProps = {
  scene: SceneRecord;
  sceneFrame: number;
  sceneDurationFrames: number;
};

function parseCounterFromText(raw: string | null | undefined) {
  if (!raw) return null;
  const m = String(raw).match(/(\d[\d.,]*\s*(?:TONELADAS|TON|AÑOS|KM\/H|KM|M|CM|KG|G|%|VECES|MS|S|HORAS|OBREROS|DIAS|DÍAS)?)/i);
  if (!m) return null;
  const token = m[1].trim();
  const numPart = token.match(/^[\d.,]+/)?.[0];
  if (!numPart) return null;
  return {
    value: token,
    label: "",
    accent: "#FACC15",
  };
}

/**
 * IAvideoPlataform 8.0 — Overlays cinéticos 2D sobre `Stage3D`.
 * Siempre respeta zonas seguras: sin tapar `TopBanner` (arriba <14%) ni subtítulos (abajo >76%).
 */
export const KineticStageOverlay: React.FC<KineticStageOverlayProps> = ({
  scene,
  sceneFrame,
}) => {
  const { fps } = useVideoConfig();
  const ko = scene.kinetic_overlay;
  const isComic = scene.render_mode === "comic_3d";
  const showSpeedLines = Boolean(ko?.speed_lines) || scene.effect_id === "speed_lines";
  const showImpactBurst =
    Boolean(ko?.impact_burst) && sceneFrame >= 0 && sceneFrame <= 8;

  const rawCounter =
    ko?.counter ??
    (scene.callout_text ? parseCounterFromText(scene.callout_text) : null);

  // 9.0 — Deduplicación estricta HUD: si TopBanner ya muestra la misma cifra o texto clave,
  // no repetir contador ni mostrar valores intermedios contradictorios (ej. 0.2 vs 0.3 s).
  const bannerNorm = String(scene.banner_text || "").toUpperCase();
  const counterDigits = rawCounter?.value.match(/\d+(?:[.,]\d+)?/g) || [];
  const counterDuplicatesBanner =
    Boolean(rawCounter) &&
    bannerNorm.length > 0 &&
    (counterDigits.some((d) => bannerNorm.includes(d)) ||
      bannerNorm.includes(String(rawCounter?.value || "").toUpperCase()));
  const autoCounter = counterDuplicatesBanner ? null : rawCounter;

  const rawTimeScale = Number((scene.visual_subject_spec as { timeScale?: number } | null)?.timeScale ?? 1.0);
  const isTrueSlowMo = Boolean(scene.visual_subject_spec?.slowMotion) && rawTimeScale < 0.6;
  const pipBadge =
    ko?.pip_badge && !bannerNorm.includes(String(ko.pip_badge.title || "").toUpperCase())
      ? ko.pip_badge
      : scene.visual_subject_spec?.annotationLabel &&
          !bannerNorm.includes(scene.visual_subject_spec.annotationLabel.toUpperCase())
        ? {
            title: scene.visual_subject_spec.annotationLabel,
            subtitle: isTrueSlowMo ? "CÁMARA LENTA" : undefined,
          }
        : null;

  if (!showSpeedLines && !showImpactBurst && !autoCounter && !pipBadge) {
    return null;
  }

  const entry = spring({
    frame: sceneFrame,
    fps,
    config: { damping: 14, stiffness: 210, mass: 0.7 },
  });

  const countProg = interpolate(sceneFrame, [0, 6], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // 9.0 / P1 — Cero valores falsos intermedios en decimales, cifras < 10 ni comas de miles en años calendario (1822, 2026)
  const animatedCounterValue = autoCounter
    ? /^AÑO\s+\d{4}$/i.test(autoCounter.value.trim())
      ? autoCounter.value
      : autoCounter.value.replace(/^([\d.,]+)/, (rawNum, _g, _off, fullStr) => {
          const clean = rawNum.replace(/,/g, "");
          const target = Number.parseFloat(clean);
          if (!Number.isFinite(target)) return rawNum;
          const hasQuantityUnit = /\b(km|metros|ton|mil|millones|personas|latidos|obreros|dias|días|horas|segundos|kg|m)\b/i.test(
            String(fullStr)
          );
          if (!hasQuantityUnit && /^\d{4}$/.test(clean) && target >= 1000 && target <= 2100) {
            return clean;
          }
          if (clean.includes(".") || target < 10) return rawNum;
          const current = target * (0.78 + 0.22 * countProg);
          return Math.round(current).toLocaleString("en-US");
        })
    : null;

  const burstOp = showImpactBurst
    ? interpolate(sceneFrame, [0, 2, 8], [0.78, 0.55, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    : 0;

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {/* Líneas radiales de velocidad estilo cómic/short */}
      {showSpeedLines ? (
        <svg
          width="100%"
          height="100%"
          viewBox="0 0 1080 1920"
          style={{ position: "absolute", inset: 0, opacity: isComic ? 0.34 : 0.22 }}
        >
          {Array.from({ length: 18 }, (_, i) => {
            const ang = (i / 18) * Math.PI * 2 + (sceneFrame % 3) * 0.04;
            const r1 = 380 + (i % 3) * 45;
            const r2 = 1120;
            const x1 = 540 + Math.cos(ang) * r1;
            const y1 = 920 + Math.sin(ang) * r1;
            const x2 = 540 + Math.cos(ang) * r2;
            const y2 = 920 + Math.sin(ang) * r2;
            return (
              <line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={isComic ? "#0F172A" : "#FEF08A"}
                strokeWidth={i % 3 === 0 ? 7 : 3.5}
                strokeLinecap="round"
              />
            );
          })}
        </svg>
      ) : null}

      {/* Impact burst radial breve (solo en comic_3d; en estilos editoriales usa destello periférico sutil) */}
      {showImpactBurst && burstOp > 0.02 && isComic ? (
        <svg
          width="100%"
          height="100%"
          viewBox="0 0 1080 1920"
          style={{ position: "absolute", inset: 0, opacity: burstOp }}
        >
          <polygon
            points="540,680 585,840 740,790 620,910 770,990 605,980 650,1135 540,1010 430,1135 475,980 310,990 460,910 340,790 495,840"
            fill="#FACC15"
            stroke="#0F172A"
            strokeWidth={10}
            transform={`translate(540 910) scale(${0.75 + entry * 0.4}) translate(-540 -910)`}
          />
        </svg>
      ) : null}

      {/* Contador cinético de dato en zona segura (debajo del banner, sin tapar rostro central) */}
      {autoCounter && animatedCounterValue ? (
        <div
          style={{
            position: "absolute",
            top: "14.5%",
            right: "5%",
            transform: `scale(${0.78 + entry * 0.22}) rotate(${isComic ? "-2deg" : "0deg"})`,
            transformOrigin: "top right",
            background: isComic ? "#FACC15" : "rgba(15, 23, 42, 0.86)",
            border: isComic ? "4px solid #0F172A" : `2px solid ${autoCounter.accent || "#38BDF8"}`,
            boxShadow: isComic ? "6px 6px 0 #0F172A" : "0 10px 28px rgba(2,6,23,0.45)",
            borderRadius: 16,
            padding: "10px 18px",
            textAlign: "right",
            maxWidth: "46%",
          }}
        >
          <div
            style={{
              fontFamily: "Inter, system-ui, sans-serif",
              fontWeight: 900,
              fontSize: 42,
              lineHeight: 1.02,
              color: isComic ? "#0F172A" : autoCounter.accent || "#FACC15",
              fontVariantNumeric: "tabular-nums",
              letterSpacing: "-0.02em",
            }}
          >
            {animatedCounterValue}
          </div>
          {autoCounter.label ? (
            <div
              style={{
                fontFamily: "Inter, system-ui, sans-serif",
                fontWeight: 700,
                fontSize: 20,
                marginTop: 2,
                color: isComic ? "#1E293B" : "#E2E8F0",
                textTransform: "uppercase",
                letterSpacing: "0.06em",
              }}
            >
              {autoCounter.label}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Badge / PiP informativo complementario en esquina superior izquierda segura (>= 28px legible en móvil) */}
      {pipBadge ? (
        <div
          style={{
            position: "absolute",
            top: "14.5%",
            left: "5%",
            transform: `translateY(${(1 - entry) * -14}px)`,
            background: "rgba(11, 18, 32, 0.9)",
            border: isComic ? "4px solid #0F172A" : "2px solid rgba(56,189,248,0.78)",
            boxShadow: "0 10px 26px rgba(2,6,23,0.45)",
            borderRadius: 16,
            padding: "10px 18px",
            maxWidth: "56%",
          }}
        >
          <div
            style={{
              fontFamily: "Inter, system-ui, sans-serif",
              fontWeight: 900,
              fontSize: 28,
              lineHeight: 1.08,
              color: "#F8FAFC",
              textTransform: "uppercase",
              letterSpacing: "0.02em",
            }}
          >
            {pipBadge.title}
          </div>
          {pipBadge.subtitle ? (
            <div
              style={{
                fontFamily: "Inter, system-ui, sans-serif",
                fontWeight: 700,
                fontSize: 22,
                marginTop: 2,
                color: "#FACC15",
              }}
            >
              {pipBadge.subtitle}
            </div>
          ) : null}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
