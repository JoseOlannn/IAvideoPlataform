import React from "react";
import { interpolate, spring, useVideoConfig } from "remotion";
import type { BannerStyle } from "../../types/video";
import { getLayoutMetrics } from "../formats";

type TopBannerProps = {
  text: string | null;
  sceneFrame: number;
  sceneDurationFrames?: number;
  bannerStyle?: BannerStyle;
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
};

export const TopBanner: React.FC<TopBannerProps> = ({
  text,
  sceneFrame,
  sceneDurationFrames = 90,
  bannerStyle = "default",
}) => {
  const { fps, width, height } = useVideoConfig();

  if (!text || !text.trim()) {
    return null;
  }

  const metrics = getLayoutMetrics(width, height);
  const theme = BANNER_THEMES[bannerStyle] ?? BANNER_THEMES.default;

  const enter = spring({
    frame: sceneFrame,
    fps,
    config: { damping: 12, stiffness: 190, mass: 0.65 },
  });

  const exitOpacity =
    sceneDurationFrames > 20
      ? interpolate(
          sceneFrame,
          [sceneDurationFrames - 8, sceneDurationFrames - 1],
          [1, 0],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
        )
      : 1;

  const translateY = (1 - enter) * -90;
  const scale = 0.88 + enter * 0.12;
  const fontSize =
    text.length > 42 ? metrics.bannerFontSizeLong : metrics.bannerFontSize;

  return (
    <div
      style={{
        position: "absolute",
        top: metrics.bannerTop,
        left: 0,
        right: 0,
        display: "flex",
        justifyContent: "center",
        paddingLeft: 56,
        paddingRight: 56,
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
