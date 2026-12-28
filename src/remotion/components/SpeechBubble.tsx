import React from "react";
import { spring, useVideoConfig } from "remotion";
import { getLayoutMetrics } from "../formats";
import { resolveCanvasCoord } from "./StickCharacter";

type SpeechBubbleProps = {
  text: string | null;
  anchorX?: number;
  anchorY?: number;
  sceneFrame: number;
  bubbleStyle?: "rounded" | "comic_rect";
};

export const SpeechBubble: React.FC<SpeechBubbleProps> = ({
  text,
  anchorX = 50,
  anchorY = 72,
  sceneFrame,
  bubbleStyle = "rounded",
}) => {
  const { fps, width, height } = useVideoConfig();

  if (!text || !text.trim()) {
    return null;
  }

  const metrics = getLayoutMetrics(width, height);
  const enter = spring({
    frame: Math.max(0, sceneFrame - 3),
    fps,
    config: { damping: 11, stiffness: 210, mass: 0.65 },
  });

  const charPxX = resolveCanvasCoord(anchorX, width);
  const charPxY = resolveCanvasCoord(anchorY, height);

  const bubbleWidth = Math.min(
    metrics.bubbleMaxWidth,
    Math.max(280, text.length * 15 + 110)
  );
  const halfW = bubbleWidth / 2;
  const clampedCenterX = Math.max(
    halfW + 40,
    Math.min(width - halfW - 40, charPxX)
  );
  const minBubbleBottomY = Math.max(
    metrics.bubbleMinTop,
    Math.round(height * 0.24)
  );
  const bubbleBottomY = Math.max(
    minBubbleBottomY,
    charPxY - metrics.bubbleOffsetY
  );
  const tailOffset = Math.max(
    -halfW + 52,
    Math.min(halfW - 52, charPxX - clampedCenterX)
  );

  return (
    <div
      style={{
        position: "absolute",
        left: clampedCenterX,
        top: bubbleBottomY,
        width: bubbleWidth,
        transform: `translate(-50%, -100%) scale(${0.7 + enter * 0.3})`,
        transformOrigin: `${50 + (tailOffset / bubbleWidth) * 100}% 100%`,
        opacity: Math.min(1, enter * 1.4),
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          position: "relative",
          backgroundColor: bubbleStyle === "comic_rect" ? "#F8FAFC" : "#FFFFFF",
          border: bubbleStyle === "comic_rect" ? "6px solid #111827" : "5px solid #111827",
          borderRadius: bubbleStyle === "comic_rect" ? 6 : 28,
          padding: bubbleStyle === "comic_rect" ? "16px 24px" : "18px 26px",
          boxShadow: bubbleStyle === "comic_rect" ? "6px 6px 0 rgba(17, 24, 39, 0.35)" : "0 8px 0 rgba(17, 24, 39, 0.22)",
          textAlign: "center",
          fontFamily: '"Inter", "Segoe UI", system-ui, sans-serif',
          fontWeight: 800,
          fontSize: text.length > 52 ? 26 : metrics.isLandscape ? 28 : 34,
          lineHeight: 1.18,
          color: "#111827",
        }}
      >
        {text}
        <svg
          width="44"
          height="32"
          viewBox="0 0 44 32"
          style={{
            position: "absolute",
            bottom: -29,
            left: `calc(50% + ${tailOffset}px - 22px)`,
          }}
        >
          <path
            d="M4,0 L22,28 L40,0 Z"
            fill="#FFFFFF"
            stroke="#111827"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <rect x="0" y="-4" width="44" height="10" fill="#FFFFFF" />
        </svg>
      </div>
    </div>
  );
};
