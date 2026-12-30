import React from "react";
import { spring, useVideoConfig } from "remotion";
import type { BannerStyle } from "../../types/video";
import { computeBannerFrameState } from "../../lib/video/bannerContinuity.mjs";
import { getLayoutMetrics } from "../formats";

type TopBannerProps = {
  text: string | null;
  sceneFrame: number;
  sceneDurationFrames?: number;
  bannerStyle?: BannerStyle;
  /** Si el texto coincide con la escena previa, no reinicia la entrada ni parpadea */
  continuesFromPrev?: boolean;
  /** Si el texto coincide con la escena siguiente, no desvanece opacidad al salir */
  continuesToNext?: boolean;
  /** Si entra con hard_cut, usa snap de 2–3 frames y cero fade-out de salida */
  isHardCut?: boolean;
  /** 9.0 — Marca visual discreta cuando el banner pertenece a la ventana de hook (0–5 s) */
  isHookBanner?: boolean;
};

const BANNER_THEMES: Record<
  BannerStyle,
  { bg: string; accent: string; border: string; text: string; shadow: string }
> = {
  default: {
    bg: "#FFFFFF",
    accent: "#FACC15",
    border: "#111827",
    text: "#111827",
    shadow: "#111827",
  },
  info: {
    bg: "#0F172A",
    accent: "#38BDF8",
    border: "#38BDF8",
    text: "#F0F9FF",
    shadow: "#0284C7",
  },
  alert: {
    bg: "#7F1D1D",
    accent: "#EF4444",
    border: "#FCA5A5",
    text: "#FFFFFF",
    shadow: "#450A0A",
  },
  money: {
    bg: "#052E16",
    accent: "#22C55E",
    border: "#4ADE80",
    text: "#ECFDF5",
    shadow: "#14532D",
  },
  time: {
    bg: "#FACC15",
    accent: "#111827",
    border: "#111827",
    text: "#111827",
    shadow: "#111827",
  },
  ribbon_yellow: {
    bg: "#FACC15",
    accent: "#111827",
    border: "#111827",
    text: "#111827",
    shadow: "#111827",
  },
  ribbon_blue: {
    bg: "#93C5FD",
    accent: "#1E3A8A",
    border: "#111827",
    text: "#111827",
    shadow: "#111827",
  },
  ribbon_orange: {
    bg: "#FB923C",
    accent: "#7C2D12",
    border: "#111827",
    text: "#111827",
    shadow: "#111827",
  },
  ribbon_red: {
    bg: "#EF4444",
    accent: "#7F1D1D",
    border: "#111827",
    text: "#FFFFFF",
    shadow: "#111827",
  },
};

export const TopBanner: React.FC<TopBannerProps> = ({
  text,
  sceneFrame,
  sceneDurationFrames = 90,
  bannerStyle = "default",
  continuesFromPrev = false,
  continuesToNext = false,
  isHardCut = true,
  isHookBanner = false,
}) => {
  const { fps, width, height } = useVideoConfig();

  if (!text || !text.trim()) {
    return null;
  }

  const metrics = getLayoutMetrics(width, height);
  const theme = BANNER_THEMES[bannerStyle] ?? BANNER_THEMES.default;

  const snapState = computeBannerFrameState({
    sceneFrame,
    sceneDurationFrames,
    continuesFromPrev,
    continuesToNext,
    isHardCut,
  });

  const enter =
    continuesFromPrev || isHardCut
      ? snapState.opacity
      : spring({
          frame: sceneFrame,
          fps,
          config: { damping: 12, stiffness: 190, mass: 0.65 },
        });

  const exitOpacity = snapState.exitOpacity;
  const translateY = continuesFromPrev || isHardCut ? snapState.translateY : (1 - enter) * -90;
  const scale = continuesFromPrev || isHardCut ? snapState.scale : 0.88 + enter * 0.12;
  const fontSize =
    text.length > 42 ? metrics.bannerFontSizeLong : metrics.bannerFontSize;

  const isRibbon =
    bannerStyle === "ribbon_yellow" ||
    bannerStyle === "ribbon_blue" ||
    bannerStyle === "ribbon_orange" ||
    bannerStyle === "ribbon_red";

  if (isRibbon) {
    const accentColor =
      bannerStyle === "ribbon_yellow"
        ? "#FACC15"
        : bannerStyle === "ribbon_blue"
          ? "#38BDF8"
          : bannerStyle === "ribbon_orange"
            ? "#FB923C"
            : "#EF4444";
    return (
      <div
        style={{
          position: "absolute",
          top: metrics.bannerTop + 18,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          paddingLeft: 44,
          paddingRight: 44,
          pointerEvents: "none",
          transform: `translateY(${translateY}px) scale(${scale})`,
          opacity: Math.min(1, enter * 1.25) * exitOpacity,
        }}
      >
        <div
          style={{
            position: "relative",
            backgroundColor: "rgba(15, 23, 42, 0.92)",
            border: `6px solid ${accentColor}`,
            borderRadius: 16,
            padding: "14px 36px 14px 44px",
            boxShadow: isHookBanner
              ? `0 14px 32px rgba(0, 0, 0, 0.62), 0 0 24px ${accentColor}55, 0 0 0 3px #020617`
              : `0 12px 28px rgba(0, 0, 0, 0.52), 0 0 0 3px #020617`,
            textAlign: "center",
            fontFamily: '"Inter", "Segoe UI", system-ui, sans-serif',
            fontWeight: 900,
            fontSize: Math.max(36, fontSize - 4),
            lineHeight: 1.08,
            color: bannerStyle === "ribbon_yellow" ? "#FEF08A" : "#FFFFFF",
            textTransform: "uppercase",
            letterSpacing: "0.02em",
            minWidth: "56%",
            maxWidth: "88%",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              bottom: 0,
              width: 14,
              backgroundColor: accentColor,
            }}
          />
          {text}
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        position: "absolute",
        top: metrics.bannerTop,
        left: 0,
        right: 0,
        display: "flex",
        justifyContent: "center",
        paddingLeft: 54,
        paddingRight: 54,
        pointerEvents: "none",
        transform: `translateY(${translateY}px) scale(${scale})`,
        opacity: Math.min(1, enter * 1.25) * exitOpacity,
      }}
    >
      <div
        style={{
          maxWidth: metrics.bannerMaxWidth,
          width: "100%",
          backgroundColor: theme.bg,
          border: `6px solid ${theme.border}`,
          borderRadius: 24,
          boxShadow: `0 10px 0 ${theme.shadow}`,
          overflow: "hidden",
        }}
      >
        <div style={{ height: 14, backgroundColor: theme.accent, width: "100%" }} />
        <div
          style={{
            padding: metrics.isLandscape ? "14px 28px 18px" : "18px 30px 22px",
            textAlign: "center",
            fontFamily: '"Inter", "Segoe UI", system-ui, sans-serif',
            fontWeight: 900,
            fontSize,
            lineHeight: 1.12,
            color: theme.text,
            letterSpacing: "-0.02em",
            textTransform: "uppercase",
          }}
        >
          {text}
        </div>
      </div>
    </div>
  );
};
