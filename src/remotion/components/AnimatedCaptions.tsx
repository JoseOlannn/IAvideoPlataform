import React, { useMemo } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import type { SubtitleStyle, WordTimestamp } from "../../types/video";
import { formatCaptionNumbers } from "../../lib/captions/numberFormatter.mjs";
import { getLayoutMetrics } from "../formats";

type AnimatedCaptionsProps = {
  captions: WordTimestamp[];
  subtitleStyle?: SubtitleStyle;
};

type CaptionPage = {
  startMs: number;
  endMs: number;
  words: WordTimestamp[];
};

const MAX_WORDS_PER_PAGE = 3;
const MAX_CHARS_PER_PAGE = 20;
const MAX_PAUSE_GAP_MS = 480;

const RETENTION_KEYWORDS = new Set([
  "PERO", "NUNCA", "NADIE", "SECRETO", "IMPOSIBLE", "OCULTO", "VERDAD",
  "EXPLOTÓ", "EXPLOTO", "MISTERIO", "DESCUBRIÓ", "DESCUBRIO", "SORPRESA",
  "CORAZÓN", "CORAZON", "FINAL", "BORRADO", "INVISIBLE", "BRILLA", "MILLONES",
  "AÑOS", "MESES", "ROTO", "DETENIDO", "ESPUMA", "RESPUESTA", "RELOJ", "ARENA",
]);

function isRetentionEmphasisWord(word: string): boolean {
  if (/[\d!?¡¿]/.test(word) || word.length >= 10) return true;
  const clean = word.replace(/[.,;:!?¡¿"']/g, "").toUpperCase();
  return RETENTION_KEYWORDS.has(clean);
}

function groupIntoPages(captions: WordTimestamp[]): CaptionPage[] {
  const pages: CaptionPage[] = [];
  let current: WordTimestamp[] = [];
  let currentChars = 0;

  for (const item of captions) {
    const word = item.word.trim();
    if (!word) continue;

    const prev = current[current.length - 1];
    const gap = prev ? item.startMs - prev.endMs : 0;
    const wouldExceedWords = current.length >= MAX_WORDS_PER_PAGE;
    const wouldExceedChars =
      current.length > 0 && currentChars + 1 + word.length > MAX_CHARS_PER_PAGE;
    const bigPause = prev && gap > MAX_PAUSE_GAP_MS;

    if (current.length > 0 && (wouldExceedWords || wouldExceedChars || bigPause)) {
      pages.push({
        startMs: current[0].startMs,
        endMs: current[current.length - 1].endMs,
        words: current,
      });
      current = [];
      currentChars = 0;
    }

    current.push({ ...item, word });
    currentChars += (current.length > 1 ? 1 : 0) + word.length;
  }

  if (current.length > 0) {
    pages.push({
      startMs: current[0].startMs,
      endMs: current[current.length - 1].endMs,
      words: current,
    });
  }

  return pages;
}

export const AnimatedCaptions: React.FC<AnimatedCaptionsProps> = ({
  captions,
  subtitleStyle = "viral_yellow",
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const currentMs = (frame / fps) * 1000;
  const metrics = getLayoutMetrics(width, height);

  const pages = useMemo(
    () => groupIntoPages(formatCaptionNumbers(captions)),
    [captions]
  );
  if (pages.length === 0) return null;

  const activePage = pages.find(
    (page) => currentMs >= page.startMs - 50 && currentMs <= page.endMs + 50
  );
  if (!activePage) return null;

  const getWordStyle = (isActive: boolean, isEmphasis: boolean, wordLen = 0): React.CSSProperties => {
    const sizeAdjust = wordLen >= 11 ? -8 : isEmphasis ? 6 : 0;
    const base: React.CSSProperties = {
      display: "inline-block",
      fontFamily: '"Inter", "Segoe UI", system-ui, sans-serif',
      fontWeight: 900,
      fontSize: metrics.captionFontSize + sizeAdjust,
      lineHeight: 1.06,
      textTransform: "uppercase",
      letterSpacing: "-0.02em",
      whiteSpace: "nowrap",
      wordBreak: "keep-all",
    };

    if (subtitleStyle === "cinematic_glow") {
      return {
        ...base,
        padding: "4px 10px",
        color: isActive ? "#FDE047" : "#FFFFFF",
        textShadow: isActive
          ? "0 0 28px rgba(250,204,21,0.9), -4px -4px 0 #020617, 4px 4px 0 #020617"
          : "-3px -3px 0 #020617, 3px -3px 0 #020617, -3px 3px 0 #020617, 3px 3px 0 #020617, 0 8px 18px rgba(0,0,0,0.8)",
      };
    }

    if (subtitleStyle === "neon_cyan") {
      return {
        ...base,
        padding: isActive ? "6px 18px" : "6px 6px",
        borderRadius: 16,
        backgroundColor: isActive ? "#06B6D4" : "transparent",
        color: isActive ? "#020617" : "#E0F2FE",
        border: isActive ? "4px solid #FFFFFF" : "4px solid transparent",
        textShadow: isActive
          ? "none"
          : "0 0 18px rgba(34,211,238,0.65), -3px -3px 0 #020617, 3px 3px 0 #020617",
        boxShadow: isActive ? "0 0 26px rgba(34,211,238,0.75)" : "none",
      };
    }

    if (subtitleStyle === "editorial_clean") {
      return {
        ...base,
        fontWeight: 800,
        padding: isActive ? "4px 14px" : "4px 8px",
        borderRadius: 10,
        backgroundColor: isActive ? "rgba(250,204,21,0.95)" : "rgba(15,23,42,0.72)",
        color: isActive ? "#0F172A" : "#F8FAFC",
      };
    }

    if (subtitleStyle === "minimalist") {
      return {
        ...base,
        fontWeight: 700,
        padding: "2px 6px",
        color: isActive ? "#FFFFFF" : "rgba(241,245,249,0.78)",
        borderBottom: isActive ? "5px solid #FACC15" : "5px solid transparent",
        textShadow: "0 4px 14px rgba(0,0,0,0.85)",
      };
    }

    if (subtitleStyle === "podcast") {
      return {
        ...base,
        fontWeight: 800,
        padding: isActive ? "8px 18px" : "8px 12px",
        borderRadius: 14,
        backgroundColor: isActive ? "#F97316" : "rgba(15,23,42,0.88)",
        color: isActive ? "#0F172A" : "#F8FAFC",
        border: isActive ? "3px solid #FFF7ED" : "3px solid rgba(255,255,255,0.12)",
      };
    }

    if (subtitleStyle === "kinetic") {
      return {
        ...base,
        fontWeight: 900,
        letterSpacing: isActive ? "0.02em" : "-0.02em",
        padding: isActive ? "6px 16px" : "4px 6px",
        borderRadius: 12,
        backgroundColor: isActive ? "#EF4444" : "transparent",
        color: isActive ? "#FFFFFF" : "#FEF08A",
        textShadow: isActive
          ? "0 8px 24px rgba(239,68,68,0.65)"
          : "-4px -4px 0 #020617, 4px 4px 0 #020617",
      };
    }

    if (subtitleStyle === "cards_viral_white") {
      // Estilo limpio del kit Illustrated 2.5D: blanco ultra-bold + contorno tinta #241726,
      // 1–3 palabras a ~70% de altura (zona segura móvil), pop sutil en palabra activa.
      return {
        ...base,
        fontFamily: '"Archivo Black", "Inter", "Segoe UI", system-ui, sans-serif',
        fontWeight: 900,
        fontSize: metrics.captionFontSize + (isActive ? 6 : 2) + (wordLen >= 11 ? -8 : 0),
        padding: "2px 6px",
        color: isActive ? "#F2E3C0" : "#FFFFFF",
        WebkitTextStroke: "7px #241726",
        paintOrder: "stroke fill",
        textShadow: "0 6px 0 #241726, 0 10px 20px rgba(36,23,38,0.55)",
        textTransform: "none",
      };
    }

    if (subtitleStyle === "clean_storytelling") {
      // Estilo exacto ejemplo/1 y ejemplo/2: mayúsculas blancas, activa amarillo dorado,
      // contorno negro grueso nítido sin caja opaca pesada.
      return {
        ...base,
        fontWeight: 900,
        padding: "2px 6px",
        color: isActive ? "#FACC15" : "#FFFFFF",
        WebkitTextStroke: "4px #0F172A",
        paintOrder: "stroke fill",
        textShadow: "0 8px 18px rgba(0,0,0,0.85)",
      };
    }

    // viral_yellow (default)
    return {
      ...base,
      padding: isActive ? "6px 20px" : "6px 5px",
      borderRadius: 18,
      backgroundColor: isActive ? "#FACC15" : "transparent",
      color: isActive ? "#111827" : "#FFFFFF",
      border: isActive ? "4px solid #111827" : "4px solid transparent",
      textShadow: isActive
        ? "none"
        : "-5px -5px 0 #0F172A, 5px -5px 0 #0F172A, -5px 5px 0 #0F172A, 5px 5px 0 #0F172A, 0 8px 18px rgba(0,0,0,0.65)",
      boxShadow: isActive ? "0 6px 0 #111827" : "none",
    };
  };

  const pageEntryProgress = Math.min(1, Math.max(0, (currentMs - activePage.startMs) / 75));
  const pageEntryEase = 1 - Math.pow(1 - pageEntryProgress, 3);
  const pageEntryY = (1 - pageEntryEase) * 12;
  const pageEntryScale = 0.94 + pageEntryEase * 0.06;
  const pageEntryOpacity = 0.8 + pageEntryEase * 0.2;
  const isVerticalMobile = !metrics.isLandscape && !metrics.isSquare;

  return (
    <div
      style={{
        position: "absolute",
        bottom: subtitleStyle === "cards_viral_white" ? Math.round(height * 0.27) : metrics.captionBottom,
        left: 0,
        right: 0,
        display: "flex",
        justifyContent: "center",
        paddingLeft: subtitleStyle === "cards_viral_white" ? 48 : isVerticalMobile ? 52 : 44,
        paddingRight: subtitleStyle === "cards_viral_white" ? 48 : isVerticalMobile ? 114 : 44,
        pointerEvents: "none",
        transform: `translateY(${pageEntryY}px) scale(${pageEntryScale})`,
        opacity: pageEntryOpacity,
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          alignItems: "center",
          gap: "12px 22px",
          maxWidth: metrics.captionMaxWidth,
        }}
      >
        {(() => {
          let activeWordIdx = -1;
          for (let i = 0; i < activePage.words.length; i += 1) {
            const w = activePage.words[i];
            if (currentMs >= w.startMs - 15 && currentMs <= w.endMs + 40) {
              activeWordIdx = i;
            }
          }
          if (activeWordIdx === -1) {
            for (let i = activePage.words.length - 1; i >= 0; i -= 1) {
              if (currentMs >= activePage.words[i].startMs - 15) {
                activeWordIdx = i;
                break;
              }
            }
          }
          return activePage.words.map((item, idx) => {
            const isActive = idx === activeWordIdx;
            const isEmphasis = isRetentionEmphasisWord(item.word);
            const elapsed = Math.max(0, currentMs - item.startMs);
            const popScale = isActive
              ? 1.0 + Math.min(0.08, (elapsed / 100) * 0.08)
              : 1;

            return (
              <span
                key={`${item.startMs}-${idx}`}
                style={{
                  ...getWordStyle(isActive, isEmphasis, item.word.length),
                  transform: `scale(${popScale})`,
                }}
              >
                {item.word}
              </span>
            );
          });
        })()}
      </div>
    </div>
  );
};
