import React, { useMemo } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import type { WordTimestamp } from "../../types/video";
import { getLayoutMetrics } from "../formats";

type AnimatedCaptionsProps = {
  captions: WordTimestamp[];
};

type CaptionPage = {
  startMs: number;
  endMs: number;
  words: WordTimestamp[];
};

const MAX_WORDS_PER_PAGE = 4;
const MAX_CHARS_PER_PAGE = 26;
const MAX_PAUSE_GAP_MS = 550;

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

export const AnimatedCaptions: React.FC<AnimatedCaptionsProps> = ({ captions }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const currentMs = (frame / fps) * 1000;
  const metrics = getLayoutMetrics(width, height);

  const pages = useMemo(() => groupIntoPages(captions), [captions]);

  if (pages.length === 0) {
    return null;
  }

  const activePage = pages.find(
    (page) => currentMs >= page.startMs - 80 && currentMs <= page.endMs + 260
  );

  if (!activePage) {
    return null;
  }

  return (
    <div
      style={{
        position: "absolute",
        bottom: metrics.captionBottom,
        left: 0,
        right: 0,
        display: "flex",
        justifyContent: "center",
        paddingLeft: 48,
        paddingRight: 48,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          alignItems: "center",
          gap: "10px 16px",
          maxWidth: metrics.captionMaxWidth,
        }}
      >
        {activePage.words.map((item, idx) => {
          const isActive =
            currentMs >= item.startMs - 30 && currentMs <= item.endMs + 60;
          const elapsed = Math.max(0, currentMs - item.startMs);
          const popScale = isActive
            ? 1.0 + Math.min(0.12, (elapsed / 120) * 0.12)
            : 1;

          return (
            <span
              key={`${item.startMs}-${idx}`}
              style={{
                display: "inline-block",
                fontFamily: '"Inter", "Segoe UI", system-ui, sans-serif',
                fontWeight: 900,
                fontSize: metrics.captionFontSize,
                lineHeight: 1.08,
                textTransform: "uppercase",
                letterSpacing: "-0.02em",
                padding: isActive ? "6px 18px" : "6px 4px",
                borderRadius: 18,
                backgroundColor: isActive ? "#FACC15" : "transparent",
                color: isActive ? "#111827" : "#FFFFFF",
                border: isActive ? "4px solid #111827" : "4px solid transparent",
                transform: `scale(${popScale})`,
                textShadow: isActive
                  ? "none"
                  : "-4px -4px 0 #0F172A, 4px -4px 0 #0F172A, -4px 4px 0 #0F172A, 4px 4px 0 #0F172A, 0 6px 14px rgba(0,0,0,0.55)",
                boxShadow: isActive ? "0 6px 0 #111827" : "none",
              }}
            >
              {item.word}
            </span>
          );
        })}
      </div>
    </div>
  );
};
