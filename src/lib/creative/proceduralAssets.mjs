/**
 * Creative Evolution Engine — 3. Procedural Asset Generation.
 * Genera especificaciones paramétricas únicas y deterministas en 8 familias
 * (landscape, structure, vehicle, scientific, object, environmental, decoration, particle_spec)
 * evitando repetir arquetipos recientes registrados en StoryMemory.
 */

import { createSeededRandom } from "../animation/physics.mjs";

const ARCHETYPE_CATALOG = {
  landscape: [
    "fbm_mountain_ridge",
    "floating_islands",
    "canyon_layers",
    "crater_horizon",
    "coastal_dunes",
  ],
  structure: [
    "suspension_bridge",
    "crystal_tower",
    "cloud_temple",
    "observatory_dome",
    "monolith_gate",
    "gear_workshop",
  ],
  vehicle: [
    "airship_glider",
    "research_rover",
    "orbital_pod",
    "micro_rocket",
    "wind_skiff",
  ],
  scientific: [
    "quantum_prism",
    "orbital_atom",
    "magnetic_coil",
    "lever_fulcrum",
    "interlocking_gears",
    "harmonic_pendulum",
  ],
  object: [
    "energy_crystal",
    "ancient_compass",
    "mechanical_cube",
    "light_lens",
    "signal_beacon",
  ],
  environmental: [
    "wind_trees",
    "aurora_ribbons",
    "lightning_arcs",
    "energy_geyser",
    "floating_lanterns",
  ],
  decoration: [
    "blueprint_arcs",
    "constellation_net",
    "hud_rings",
    "geometric_banner",
  ],
};

const GENRE_PREFS = {
  science: {
    landscape: ["crater_horizon", "fbm_mountain_ridge"],
    structure: ["observatory_dome", "crystal_tower", "monolith_gate"],
    vehicle: ["research_rover", "orbital_pod", "micro_rocket"],
    scientific: ["quantum_prism", "orbital_atom", "magnetic_coil"],
    object: ["energy_crystal", "light_lens", "signal_beacon"],
    environmental: ["aurora_ribbons", "lightning_arcs", "energy_geyser"],
    decoration: ["constellation_net", "hud_rings"],
  },
  adventure: {
    landscape: ["floating_islands", "canyon_layers", "fbm_mountain_ridge"],
    structure: ["cloud_temple", "suspension_bridge", "monolith_gate"],
    vehicle: ["airship_glider", "wind_skiff"],
    scientific: ["magnetic_coil", "interlocking_gears"],
    object: ["ancient_compass", "energy_crystal", "signal_beacon"],
    environmental: ["wind_trees", "floating_lanterns", "lightning_arcs"],
    decoration: ["constellation_net", "geometric_banner"],
  },
  educational: {
    landscape: ["coastal_dunes", "fbm_mountain_ridge"],
    structure: ["gear_workshop", "suspension_bridge", "observatory_dome"],
    vehicle: ["research_rover", "wind_skiff"],
    scientific: ["lever_fulcrum", "interlocking_gears", "harmonic_pendulum", "quantum_prism"],
    object: ["mechanical_cube", "light_lens", "ancient_compass"],
    environmental: ["wind_trees", "floating_lanterns"],
    decoration: ["blueprint_arcs", "hud_rings"],
  },
};

function pickUniqueArchetype(category, genre, memory, rng, avoidSet) {
  const pool = ARCHETYPE_CATALOG[category] || [];
  const preferred = new Set(GENRE_PREFS[genre]?.[category] || []);
  let best = pool[0];
  let bestScore = -Infinity;
  for (const arch of pool) {
    const key = `${category}:${arch}`;
    const memPenalty = memory ? memory.getRecencyPenalty("proceduralAssets", key, 10) : 0;
    const avoidPenalty = avoidSet.has(key) ? 20 : 0;
    const prefBonus = preferred.has(arch) ? 2.6 : 0;
    const score = prefBonus + rng() * 1.9 - memPenalty - avoidPenalty;
    if (score > bestScore) {
      bestScore = score;
      best = arch;
    }
  }
  avoidSet.add(`${category}:${best}`);
  return best;
}

/**
 * Construye una lista determinista de 4 a 5 assets procedurales únicos para la escena.
 * @param {{
 *   genre?: string,
 *   eventText?: string,
 *   palette: { primary: string, secondary: string, accent: string, bgTop: string, bgBottom: string },
 *   seed?: string | number,
 *   sceneIndex?: number,
 *   memory?: import("./storyMemory.mjs").StoryMemory | null,
 *   layoutPattern?: string,
 * }} params
 */
export function generateProceduralAssetsForScene({
  genre = "science",
  eventText = "",
  palette,
  seed = "scene",
  sceneIndex = 0,
  memory = null,
  layoutPattern = "centered_monument",
}) {
  const rng = createSeededRandom(`${seed}:assets:${genre}:${sceneIndex}`);
  const avoidSet = new Set();
  const txt = `${genre} ${eventText}`.toLowerCase();

  // Decidir si la escena lleva vehículo o elemento científico protagonista
  const heroCategory =
    /palanca|atom|prisma|engran|pendul|cuantic|magn|fisic|fuerza|luz/.test(txt)
      ? "scientific"
      : /dirigib|rover|cohet|nave|barco|submar|viaj|volar/.test(txt)
        ? "vehicle"
        : genre === "adventure"
          ? sceneIndex % 2 === 0
            ? "structure"
            : "vehicle"
          : genre === "educational"
            ? "scientific"
            : sceneIndex % 2 === 0
              ? "scientific"
              : "vehicle";

  const secondaryCategory = heroCategory === "scientific" ? "object" : "structure";
  const rightSide = layoutPattern.includes("left") || layoutPattern === "diagonal_dynamic";
  const heroX = rightSide ? 70 : 30;
  const secX = rightSide ? 24 : 78;

  const landscapeArch = pickUniqueArchetype("landscape", genre, memory, rng, avoidSet);
  const envArch = pickUniqueArchetype("environmental", genre, memory, rng, avoidSet);
  const heroArch = pickUniqueArchetype(heroCategory, genre, memory, rng, avoidSet);
  const secArch = pickUniqueArchetype(secondaryCategory, genre, memory, rng, avoidSet);
  const decoArch = pickUniqueArchetype("decoration", genre, memory, rng, avoidSet);

  const mkSig = (cat, arch, s) => `${cat}:${arch}:${Math.floor(s).toString(16)}`;
  const mkSeed = () => Math.floor(rng() * 0xfffff);

  const sLand = mkSeed();
  const sEnv = mkSeed();
  const sHero = mkSeed();
  const sSec = mkSeed();
  const sDeco = mkSeed();

  const assets = [
    {
      id: `pa-${sceneIndex}-land`,
      category: "landscape",
      archetype: landscapeArch,
      layer: "back",
      seed: sLand,
      signature: mkSig("landscape", landscapeArch, sLand),
      x: 50,
      y: 74,
      scale: Number((0.95 + rng() * 0.22).toFixed(2)),
      primaryColor: palette.bgBottom,
      secondaryColor: palette.primary,
      accentColor: palette.accent,
      complexity: 5 + Math.floor(rng() * 4),
    },
    {
      id: `pa-${sceneIndex}-deco`,
      category: "decoration",
      archetype: decoArch,
      layer: "back",
      seed: sDeco,
      signature: mkSig("decoration", decoArch, sDeco),
      x: 50,
      y: 34,
      scale: Number((0.9 + rng() * 0.25).toFixed(2)),
      primaryColor: palette.secondary,
      secondaryColor: palette.accent,
      accentColor: palette.primary,
      complexity: 4 + Math.floor(rng() * 4),
    },
    {
      id: `pa-${sceneIndex}-sec`,
      category: secondaryCategory,
      archetype: secArch,
      layer: "mid",
      seed: sSec,
      signature: mkSig(secondaryCategory, secArch, sSec),
      x: secX,
      y: Number((42 + rng() * 16).toFixed(1)),
      scale: Number((0.88 + rng() * 0.26).toFixed(2)),
      primaryColor: palette.primary,
      secondaryColor: palette.secondary,
      accentColor: palette.accent,
      complexity: 3 + Math.floor(rng() * 4),
    },
    {
      id: `pa-${sceneIndex}-hero`,
      category: heroCategory,
      archetype: heroArch,
      layer: "mid",
      seed: sHero,
      signature: mkSig(heroCategory, heroArch, sHero),
      x: heroX,
      y: Number((44 + rng() * 12).toFixed(1)),
      scale: Number((1.05 + rng() * 0.28).toFixed(2)),
      primaryColor: palette.accent,
      secondaryColor: palette.secondary,
      accentColor: palette.primary,
      complexity: 4 + Math.floor(rng() * 5),
    },
    {
      id: `pa-${sceneIndex}-env`,
      category: "environmental",
      archetype: envArch,
      layer: "front",
      seed: sEnv,
      signature: mkSig("environmental", envArch, sEnv),
      x: rightSide ? 18 : 82,
      y: 80,
      scale: Number((0.92 + rng() * 0.25).toFixed(2)),
      primaryColor: palette.primary,
      secondaryColor: palette.secondary,
      accentColor: palette.accent,
      complexity: 4 + Math.floor(rng() * 4),
    },
  ];

  return assets;
}
