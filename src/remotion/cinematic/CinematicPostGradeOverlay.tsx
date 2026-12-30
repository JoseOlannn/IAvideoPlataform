import React from "react";
import { AbsoluteFill } from "remotion";
import type { CinematicProfileSpec } from "../../types/video";

/**
 * IAvideoPlataform v11.0 — Capas 4 y 6 (Bloom selectivo + Grading + Viñeta + Grano determinista).
 * Cero FBO extra (`multisampling={0}` CPU-safe); todo efecto deriva estrictamente de `frame`.
 */

export function getCinematicFilterCss(profile?: CinematicProfileSpec | null): string | undefined {
  if (!profile?.layers?.colorGrading) return undefined;
  return `contrast(${profile.contrast.toFixed(3)}) saturate(${profile.saturation.toFixed(3)})`;
}

export const CinematicPostGradeOverlay: React.FC<{
  profile: CinematicProfileSpec;
  frame: number;
}> = ({ profile, frame }) => {
  const { layers } = profile;
  if (!layers.emissiveBloom && !layers.colorGrading) return null;

  // Desplazamiento de grano 100% determinista por frame (cero reloj / cero aleatorio)
  const grainX = ((frame * 37) % 128) - 64;
  const grainY = ((frame * 53) % 128) - 64;

  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden" }}>
      {/* Capa 4 — Bloom suave selectivo en modo screen */}
      {layers.emissiveBloom && profile.bloomOpacity > 0.01 && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: `radial-gradient(ellipse 46% 32% at 62% 28%, ${profile.bloomColor} 0%, rgba(0,0,0,0) 72%), radial-gradient(ellipse 38% 26% at 32% 52%, ${profile.bloomColor} 0%, rgba(0,0,0,0) 76%)`,
            opacity: profile.bloomOpacity,
            mixBlendMode: "screen",
          }}
        />
      )}

      {/* Capa 6 — Split-tone cinematográfico no destructivo */}
      {layers.colorGrading && (
        <>
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: `linear-gradient(165deg, ${profile.splitToneShadow} 0%, rgba(0,0,0,0) 46%, ${profile.splitToneHighlight} 100%)`,
              opacity: 0.14,
              mixBlendMode: "soft-light",
            }}
          />
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: `radial-gradient(ellipse 76% 70% at 50% 48%, rgba(0,0,0,0) 56%, rgba(2,6,23,${profile.vignetteStrength.toFixed(2)}) 100%)`,
            }}
          />
          {profile.grainOpacity > 0.005 && (
            <svg
              width="120%"
              height="120%"
              style={{
                position: "absolute",
                left: -64 + grainX * 0.5,
                top: -64 + grainY * 0.5,
                opacity: profile.grainOpacity,
                mixBlendMode: "overlay",
              }}
            >
              <defs>
                <pattern id="iavGrain11" width="64" height="64" patternUnits="userSpaceOnUse">
                  <rect x="4" y="6" width="2" height="2" fill="#FFFFFF" />
                  <rect x="22" y="14" width="2" height="2" fill="#000000" />
                  <rect x="46" y="8" width="2" height="2" fill="#FFFFFF" />
                  <rect x="12" y="34" width="2" height="2" fill="#000000" />
                  <rect x="34" y="28" width="2" height="2" fill="#FFFFFF" />
                  <rect x="56" y="42" width="2" height="2" fill="#000000" />
                  <rect x="18" y="54" width="2" height="2" fill="#FFFFFF" />
                  <rect x="42" y="58" width="2" height="2" fill="#000000" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#iavGrain11)" />
            </svg>
          )}
        </>
      )}
    </AbsoluteFill>
  );
};
