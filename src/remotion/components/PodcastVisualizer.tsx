import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import type { WordTimestamp } from "../../types/video";

type PodcastVisualizerProps = {
  captions: WordTimestamp[];
};

/**
 * Visualizador determinista de audio para el formato `podcast` (Command Center 6.0).
 */
export const PodcastVisualizer: React.FC<PodcastVisualizerProps> = ({ captions }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const currentMs = (frame / fps) * 1000;
  const activeWord = captions.find(
    (w) => currentMs >= w.startMs - 30 && currentMs <= w.endMs + 80
  );
  const speaking = Boolean(activeWord);
  const barCount = 24;
  const isLandscape = width > height;

  return (
    <div
      style={{
        position: "absolute",
        left: "50%",
        bottom: isLandscape ? 185 : 370,
        transform: "translateX(-50%)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        padding: "16px 28px",
        borderRadius: 24,
        backgroundColor: "rgba(2,6,23,0.78)",
        border: "2px solid rgba(56,189,248,0.45)",
        pointerEvents: "none",
      }}
    >
      {Array.from({ length: barCount }, (_, i) => {
        const wave = Math.abs(Math.sin(frame * 0.28 + i * 0.55));
        const pulse = speaking ? 18 + wave * 64 : 10 + wave * 12;
        return (
          <div
            key={i}
            style={{
              width: 8,
              height: Math.round(pulse),
              borderRadius: 99,
              backgroundColor: i % 3 === 0 ? "#FACC15" : "#38BDF8",
              opacity: speaking ? 0.95 : 0.45,
            }}
          />
        );
      })}
    </div>
  );
};
