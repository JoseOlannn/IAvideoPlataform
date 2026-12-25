import React from "react";
import { AbsoluteFill, staticFile, useVideoConfig } from "remotion";
import type { SceneCharacter, ThumbnailVariant } from "../../types/video";
import { FORMAT_PRESETS, STYLE_PRESETS } from "../../lib/thumbnails/core.mjs";
import { SceneEnvironment } from "./SceneEnvironment";
import { StickCharacter } from "./StickCharacter";

export type ThumbnailCoverProps = {
  variant: ThumbnailVariant;
  character?: SceneCharacter | null;
  sceneFrame?: number;
};

function resolveAsset(src?: string | null): string | null {
  if (!src) return null;
  if (src.startsWith("http://") || src.startsWith("https://") || src.startsWith("data:")) {
    return src;
  }
  return staticFile(src.replace(/^\/+/, ""));
}

export const ThumbnailCover: React.FC<ThumbnailCoverProps> = ({
  variant,
  character = null,
  sceneFrame = 28,
}) => {
  const { width, height } = useVideoConfig();
  const preset =
    STYLE_PRESETS[variant.style as keyof typeof STYLE_PRESETS] ??
    STYLE_PRESETS.viral;
  const formatPreset =
    FORMAT_PRESETS[variant.format as keyof typeof FORMAT_PRESETS] ??
    FORMAT_PRESETS["1080x1920"];

  const isLandscape = width > height;
  const scaleFactor = variant.textScale ?? 1;
  const headlinePx = Math.round(
    formatPreset.headlineSize * scaleFactor * (variant.headline.length > 22 ? 0.78 : variant.headline.length > 16 ? 0.88 : 1)
  );
  const kickerPx = Math.round(formatPreset.kickerSize * Math.max(0.85, scaleFactor));
  const align =
    variant.layout === "bold_left" && isLandscape
      ? "left"
      : variant.layout === "split_dramatic"
        ? "center"
        : "center";

  const customImg = resolveAsset(variant.customImageUrl);

  const safeChar: SceneCharacter | null = variant.showCharacter
    ? character
      ? {
          ...character,
          x: isLandscape ? 76 : variant.textY > 55 ? 50 : 50,
          y: isLandscape ? 94 : variant.textY > 55 ? 64 : 88,
          scale: isLandscape ? 1.15 : 1.05,
        }
      : {
          id: "cover_hero",
          x: isLandscape ? 76 : 50,
          y: isLandscape ? 94 : variant.textY > 55 ? 64 : 88,
          scale: isLandscape ? 1.15 : 1.05,
          pose: "pointing",
          expression: "shocked",
          outfit: "casual",
          accessory: "glasses",
          speaking: false,
        }
    : null;

  return (
    <AbsoluteFill style={{ backgroundColor: "#020617", overflow: "hidden" }}>
      {customImg ? (
        <img
          src={customImg}
          alt={variant.headline}
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
          }}
        />
      ) : (
        <SceneEnvironment
          backgroundId={variant.backgroundId}
          cameraMotion="zoom_in"
          sceneFrame={sceneFrame}
          sceneDurationFrames={90}
          shotType="medium"
          lighting={variant.style === "mystery" ? "dramatic" : "neutral"}
          worldAction="pulse"
        >
          {safeChar ? (
            <StickCharacter
              character={safeChar}
              sceneFrame={sceneFrame}
              sceneDurationFrames={90}
              isSpeaking={false}
            />
          ) : null}
        </SceneEnvironment>
      )}

      {/* Gradiente cinematográfico por estilo */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: preset.bgOverlay,
          pointerEvents: "none",
        }}
      />

      {/* Acento lateral dramático */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          border: `10px solid ${variant.accentColor || preset.accentColor}44`,
          boxShadow: `inset 0 0 110px ${variant.accentColor || preset.accentColor}26`,
          pointerEvents: "none",
        }}
      />

      {/* Logotipo discreto de marca */}
      {variant.showLogo ? (
        <div
          style={{
            position: "absolute",
            top: isLandscape ? 34 : 56,
            left: isLandscape ? 42 : 48,
            display: "flex",
            alignItems: "center",
            gap: 12,
            padding: "10px 18px",
            borderRadius: 999,
            backgroundColor: "rgba(2,6,23,0.78)",
            border: `2px solid ${variant.accentColor || preset.accentColor}`,
            fontFamily: '"Inter", "Segoe UI", system-ui, sans-serif',
          }}
        >
          <div
            style={{
              width: 18,
              height: 18,
              borderRadius: 999,
              backgroundColor: variant.accentColor || preset.accentColor,
            }}
          />
          <span
            style={{
              color: "#FFFFFF",
              fontWeight: 900,
              fontSize: isLandscape ? 20 : 24,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
            }}
          >
            STICKMAN EXPLICA
          </span>
        </div>
      ) : null}

      {/* Bloque tipográfico principal */}
      <div
        style={{
          position: "absolute",
          left: `${variant.textX}%`,
          top: `${variant.textY}%`,
          transform: "translate(-50%, -50%)",
          width: isLandscape && variant.layout === "bold_left" ? "58%" : "86%",
          display: "flex",
          flexDirection: "column",
          alignItems: align === "left" ? "flex-start" : "center",
          textAlign: align,
          gap: 18,
          fontFamily: preset.fontFamily,
        }}
      >
        {variant.kicker ? (
          <div
            style={{
              backgroundColor: preset.kickerBg,
              color: preset.kickerText,
              padding: "10px 26px",
              borderRadius: 14,
              fontWeight: 900,
              fontSize: kickerPx,
              letterSpacing: "0.09em",
              textTransform: "uppercase",
              border: "3px solid rgba(2,6,23,0.85)",
              boxShadow: "0 10px 24px rgba(0,0,0,0.45)",
            }}
          >
            {variant.kicker}
          </div>
        ) : null}

        <div
          style={{
            color: variant.textColor || preset.textColor,
            fontWeight: 900,
            fontSize: headlinePx,
            lineHeight: 0.98,
            letterSpacing: "-0.03em",
            textTransform: "uppercase",
            textShadow: preset.shadow,
            textWrap: "balance",
          }}
        >
          {variant.headline}
        </div>
      </div>

      {/* Grano cinematográfico sutil determinista */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          backgroundImage:
            "radial-gradient(rgba(255,255,255,0.035) 1px, transparent 0)",
          backgroundSize: "4px 4px",
          opacity: 0.55,
        }}
      />
    </AbsoluteFill>
  );
};
