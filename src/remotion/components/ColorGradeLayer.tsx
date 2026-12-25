import React from "react";

export type ColorGrade =
  | "neutral"
  | "cinematic_teal_orange"
  | "science_cool"
  | "warm_story"
  | "noir_suspense"
  | "documentary_clean";

type ColorGradeLayerProps = {
  grade?: ColorGrade;
};

/**
 * Capa sutil e intencional de gradación de color y consistencia entre escenas (Sección G).
 * Evita filtros agresivos o pérdida de nitidez.
 */
export const ColorGradeLayer: React.FC<ColorGradeLayerProps> = ({
  grade = "neutral",
}) => {
  if (grade === "neutral") return null;

  const overlays: Record<Exclude<ColorGrade, "neutral">, string> = {
    cinematic_teal_orange:
      "linear-gradient(155deg, rgba(249,115,22,0.09) 0%, rgba(0,0,0,0) 48%, rgba(14,165,233,0.12) 100%)",
    science_cool:
      "linear-gradient(180deg, rgba(56,189,248,0.09) 0%, rgba(0,0,0,0) 55%, rgba(15,23,42,0.18) 100%)",
    warm_story:
      "linear-gradient(160deg, rgba(251,191,36,0.11) 0%, rgba(0,0,0,0) 55%, rgba(120,53,15,0.14) 100%)",
    noir_suspense:
      "radial-gradient(ellipse at center, rgba(15,23,42,0) 45%, rgba(2,6,23,0.42) 100%)",
    documentary_clean:
      "radial-gradient(ellipse at center, rgba(255,255,255,0.03) 0%, rgba(2,6,23,0.22) 100%)",
  };

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        background: overlays[grade],
      }}
    />
  );
};

