/**
 * Creative Evolution Engine — 4. Scene Novelty Engine.
 * Varía distribución espacial, perspectiva, horizonte, iluminación, paleta y
 * movimiento ambiental para que ninguna escena parezca un molde reciclado.
 */

import { createSeededRandom } from "../animation/physics.mjs";

export const NOVELTY_PALETTES = [
  { id: "solar_amber", bgTop: "#1C1917", bgBottom: "#451A03", primary: "#F59E0B", secondary: "#FDE68A", accent: "#38BDF8", lighting: "warm", colorGrade: "warm_story" },
  { id: "arctic_cyan", bgTop: "#020617", bgBottom: "#083344", primary: "#06B6D4", secondary: "#A5F3FC", accent: "#FACC15", lighting: "cold", colorGrade: "science_cool" },
  { id: "emerald_wild", bgTop: "#052E16", bgBottom: "#064E3B", primary: "#10B981", secondary: "#6EE7B7", accent: "#FBBF24", lighting: "neutral", colorGrade: "documentary_clean" },
  { id: "volcanic_crimson", bgTop: "#180509", bgBottom: "#450A0A", primary: "#EF4444", secondary: "#FCA5A5", accent: "#FDE047", lighting: "dramatic", colorGrade: "noir_suspense" },
  { id: "indigo_cosmos", bgTop: "#0F0728", bgBottom: "#1E1B4B", primary: "#818CF8", secondary: "#C4B5FD", accent: "#34D399", lighting: "cold", colorGrade: "cinematic_teal_orange" },
  { id: "sandstone_gold", bgTop: "#271B10", bgBottom: "#573D1E", primary: "#D97706", secondary: "#FDE68A", accent: "#22D3EE", lighting: "warm", colorGrade: "warm_story" },
  { id: "bioluminescent_teal", bgTop: "#042F2E", bgBottom: "#115E59", primary: "#14B8A6", secondary: "#99F6E4", accent: "#F472B6", lighting: "dramatic", colorGrade: "science_cool" },
  { id: "editorial_cobalt", bgTop: "#0B1120", bgBottom: "#172554", primary: "#3B82F6", secondary: "#93C5FD", accent: "#FACC15", lighting: "neutral", colorGrade: "cinematic_teal_orange" },
];

export const LAYOUT_PATTERNS = [
  { id: "rule_of_thirds_left", charX: 30, charY: 80, scale: 0.96, shot: "medium", horizonPct: 68 },
  { id: "rule_of_thirds_right", charX: 70, charY: 80, scale: 0.96, shot: "medium", horizonPct: 66 },
  { id: "low_horizon_hero", charX: 48, charY: 83, scale: 1.04, shot: "closeup", horizonPct: 76 },
  { id: "diagonal_dynamic", charX: 26, charY: 79, scale: 0.92, shot: "medium", horizonPct: 60 },
  { id: "foreground_frame", charX: 52, charY: 80, scale: 1.0, shot: "closeup", horizonPct: 64 },
  { id: "high_vantage", charX: 42, charY: 76, scale: 0.88, shot: "wide", horizonPct: 52 },
  { id: "centered_monument", charX: 50, charY: 82, scale: 1.02, shot: "medium", horizonPct: 70 },
  { id: "split_depth", charX: 66, charY: 78, scale: 0.94, shot: "closeup", horizonPct: 62 },
];

const GENRE_PALETTE_AFFINITY = {
  science: ["arctic_cyan", "indigo_cosmos", "bioluminescent_teal", "editorial_cobalt"],
  adventure: ["solar_amber", "emerald_wild", "sandstone_gold", "volcanic_crimson"],
  educational: ["editorial_cobalt", "sandstone_gold", "emerald_wild", "solar_amber"],
};

/**
 * Diseña una composición espacial y cromática novedosa respetando continuidad si aplica.
 * @param {{
 *   genre?: string,
 *   sceneIndex?: number,
 *   seed?: string | number,
 *   memory?: import("./storyMemory.mjs").StoryMemory | null,
 *   continueFromPrev?: boolean,
 *   prevComposition?: { layout?: string, palette?: string } | null,
 *   avoidLayouts?: string[],
 * }} params
 */
export function designNovelComposition({
  genre = "science",
  sceneIndex = 0,
  seed = "scene",
  memory = null,
  continueFromPrev = false,
  prevComposition = null,
  avoidLayouts = [],
}) {
  const rng = createSeededRandom(`${seed}:novelty:${genre}:${sceneIndex}`);
  const avoidSet = new Set(avoidLayouts);

  // Elegir layout menos repetido
  let bestLayout = LAYOUT_PATTERNS[sceneIndex % LAYOUT_PATTERNS.length];
  let bestLayoutScore = -Infinity;
  for (const lay of LAYOUT_PATTERNS) {
    const memPen = memory ? memory.getRecencyPenalty("compositions", lay.id, 6) : 0;
    const prevPen = !continueFromPrev && prevComposition?.layout === lay.id ? 12 : 0;
    const avoidPen = avoidSet.has(lay.id) ? 16 : 0;
    const score = rng() * 2.2 - memPen - prevPen - avoidPen;
    if (score > bestLayoutScore) {
      bestLayoutScore = score;
      bestLayout = lay;
    }
  }

  // Elegir paleta con afinidad de género y baja repetición
  const favored = new Set(GENRE_PALETTE_AFFINITY[genre] || []);
  let bestPalette = NOVELTY_PALETTES[sceneIndex % NOVELTY_PALETTES.length];
  let bestPalScore = -Infinity;
  for (const pal of NOVELTY_PALETTES) {
    if (continueFromPrev && prevComposition?.palette === pal.id) {
      bestPalette = pal;
      break;
    }
    const memPen = memory ? memory.getRecencyPenalty("palettes", pal.id, 6) : 0;
    const prevPen = prevComposition?.palette === pal.id ? 10 : 0;
    const affBonus = favored.has(pal.id) ? 1.8 : 0;
    const score = affBonus + rng() * 2.0 - memPen - prevPen;
    if (score > bestPalScore) {
      bestPalScore = score;
      bestPalette = pal;
    }
  }

  return {
    layout: bestLayout,
    palette: bestPalette,
    compositionSpec: {
      layout: bestLayout.id,
      palette: bestPalette.id,
      horizonPct: bestLayout.horizonPct,
    },
    environmentAnimation: {
      clouds: genre === "adventure" || sceneIndex % 2 === 0,
      vegetation: genre === "adventure" || bestPalette.id === "emerald_wild",
      water: bestPalette.id === "bioluminescent_teal" || bestPalette.id === "arctic_cyan",
      dynamic_lights: true,
      wind_strength: Number((0.65 + rng() * 1.1).toFixed(2)),
    },
  };
}
