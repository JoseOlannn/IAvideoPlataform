/**
 * IAvideoPlataform 7.0 — AI World Generator (15 arquetipos modulares, 100% procedural, $0.00).
 * Genera especificaciones deterministas (`WorldSpec`) con arquitectura, mobiliario,
 * iluminación, atmósfera y obstáculos/safeZones compatibles con `stageColliders.json`.
 */

export const WORLD_ARCHETYPES = [
  "city",
  "village",
  "house",
  "room",
  "castle",
  "temple",
  "hospital",
  "school",
  "factory",
  "forest",
  "mountain",
  "desert",
  "street",
  "laboratory",
  "futuristic_world",
  "planet",
  "space_station",
  "ocean",
  "ruins",
  "ancient_civilization",
  "fantasy_realm",
];

function seededRng(seed) {
  let s = (Number(seed) || 1) >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function hashSeed(input) {
  const str = String(input || "world");
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h || 42;
}

const ARCHETYPE_PRESETS = {
  city: {
    timeOfDay: "dusk",
    sky: { top: "#0F172A", mid: "#1E3A8A", horizon: "#F97316", stars: true, clouds: true },
    fog: { color: "#1E293B", near: 14, far: 36 },
    lighting: { hemiSky: "#93C5FD", hemiGround: "#1E293B", hemiIntensity: 0.72, keyColor: "#FDE68A", keyIntensity: 1.7, keyPos: [6, 10, 6], rimColor: "#38BDF8", rimIntensity: 0.85 },
    ground: { pattern: "asphalt", primary: "#1E293B", secondary: "#334155", accent: "#FACC15", roughness: 0.82 },
    palette: { primary: "#334155", secondary: "#475569", accent: "#FACC15", trim: "#38BDF8" },
    atmosphere: "dust",
    childrenOffsetZ: 0.45,
    obstacles: [
      { id: "city_skyline", minX: -8.5, maxX: 8.5, minY: 0, maxY: 12.0, minZ: -7.5, maxZ: -3.5, blocksSightline: true },
    ],
  },
  village: {
    timeOfDay: "golden",
    sky: { top: "#0369A1", mid: "#60A5FA", horizon: "#FDE68A", stars: false, clouds: true },
    fog: { color: "#FEF3C7", near: 15, far: 40 },
    lighting: { hemiSky: "#FEF3C7", hemiGround: "#4D7C0F", hemiIntensity: 0.82, keyColor: "#FFFBEB", keyIntensity: 1.95, keyPos: [7, 9, 5], rimColor: "#F59E0B", rimIntensity: 0.5 },
    ground: { pattern: "cobble", primary: "#9E8D72", secondary: "#84CC16", accent: "#6B5B45", roughness: 0.92 },
    palette: { primary: "#E7D5B8", secondary: "#9A3412", accent: "#4D7C0F", trim: "#78350F" },
    atmosphere: "dust",
    childrenOffsetZ: 0.45,
    obstacles: [
      { id: "village_cottages", minX: -8.0, maxX: 8.0, minY: 0, maxY: 4.5, minZ: -7.0, maxZ: -3.4, blocksSightline: true },
    ],
  },
  house: {
    timeOfDay: "indoor",
    sky: { top: "#38BDF8", mid: "#7DD3FC", horizon: "#FEF3C7", stars: false, clouds: true },
    fog: { color: "#3B2F2F", near: 12, far: 28 },
    lighting: { hemiSky: "#FEF3C7", hemiGround: "#78350F", hemiIntensity: 0.88, keyColor: "#FFFBEB", keyIntensity: 1.85, keyPos: [4, 7, 6], rimColor: "#FDBA74", rimIntensity: 0.55 },
    ground: { pattern: "wood", primary: "#8B5A2B", secondary: "#6F4518", accent: "#D4A373", roughness: 0.68 },
    palette: { primary: "#F5EBE0", secondary: "#D5BDAF", accent: "#EF4444", trim: "#78350F" },
    atmosphere: "none",
    childrenOffsetZ: 0.45,
    obstacles: [
      { id: "house_back_wall", minX: -7.0, maxX: 7.0, minY: 0, maxY: 6.0, minZ: -4.4, maxZ: -3.4, blocksSightline: true },
      { id: "kitchen_counter", minX: -3.2, maxX: 3.2, minY: 0, maxY: 1.15, minZ: -3.35, maxZ: -2.55, blocksSightline: false },
    ],
  },
  room: {
    timeOfDay: "indoor",
    sky: { top: "#1E293B", mid: "#334155", horizon: "#64748B", stars: true, clouds: false },
    fog: { color: "#1E293B", near: 11, far: 24 },
    lighting: { hemiSky: "#E0F2FE", hemiGround: "#334155", hemiIntensity: 0.78, keyColor: "#FEF3C7", keyIntensity: 1.75, keyPos: [4, 6, 6], rimColor: "#38BDF8", rimIntensity: 0.6 },
    ground: { pattern: "wood", primary: "#7C5132", secondary: "#5E3A22", accent: "#A87C56", roughness: 0.72 },
    palette: { primary: "#334155", secondary: "#1E293B", accent: "#F59E0B", trim: "#94A3B8" },
    atmosphere: "dust",
    childrenOffsetZ: 0.45,
    obstacles: [
      { id: "room_back_wall", minX: -6.5, maxX: 6.5, minY: 0, maxY: 5.5, minZ: -4.2, maxZ: -3.3, blocksSightline: true },
    ],
  },
  castle: {
    timeOfDay: "golden",
    sky: { top: "#1E3A8A", mid: "#64748B", horizon: "#FDBA74", stars: false, clouds: true },
    fog: { color: "#CBD5E1", near: 14, far: 38 },
    lighting: { hemiSky: "#E2E8F0", hemiGround: "#57534E", hemiIntensity: 0.78, keyColor: "#FFEDD5", keyIntensity: 2.0, keyPos: [7, 11, 6], rimColor: "#F97316", rimIntensity: 0.65 },
    ground: { pattern: "stone", primary: "#78716C", secondary: "#57534E", accent: "#A8A29E", roughness: 0.9 },
    palette: { primary: "#A8A29E", secondary: "#57534E", accent: "#991B1B", trim: "#F59E0B" },
    atmosphere: "dust",
    childrenOffsetZ: 0.45,
    obstacles: [
      { id: "castle_wall", minX: -8.5, maxX: 8.5, minY: 0, maxY: 8.5, minZ: -7.5, maxZ: -3.5, blocksSightline: true },
    ],
  },
  temple: {
    timeOfDay: "golden",
    sky: { top: "#0284C7", mid: "#7DD3FC", horizon: "#FEF08A", stars: false, clouds: true },
    fog: { color: "#FEF3C7", near: 15, far: 38 },
    lighting: { hemiSky: "#FEF3C7", hemiGround: "#92400E", hemiIntensity: 0.82, keyColor: "#FFFBEB", keyIntensity: 2.05, keyPos: [6, 10, 5], rimColor: "#FACC15", rimIntensity: 0.6 },
    ground: { pattern: "marble", primary: "#E5DEC9", secondary: "#C8BBA0", accent: "#D97706", roughness: 0.45 },
    palette: { primary: "#F5F0E1", secondary: "#D6C6A8", accent: "#D97706", trim: "#1D4ED8" },
    atmosphere: "dust",
    childrenOffsetZ: 0.45,
    obstacles: [
      { id: "temple_sanctuary", minX: -7.8, maxX: 7.8, minY: 0, maxY: 7.2, minZ: -7.0, maxZ: -3.4, blocksSightline: true },
    ],
  },
  hospital: {
    timeOfDay: "indoor",
    sky: { top: "#0F172A", mid: "#1E293B", horizon: "#334155", stars: true, clouds: false },
    fog: { color: "#0F172A", near: 10, far: 24 },
    lighting: { hemiSky: "#CCFBF1", hemiGround: "#1E293B", hemiIntensity: 0.72, keyColor: "#E0F2FE", keyIntensity: 1.55, keyPos: [2, 8, 5], rimColor: "#EF4444", rimIntensity: 0.75 },
    ground: { pattern: "tile", primary: "#CBD5E1", secondary: "#94A3B8", accent: "#0D9488", roughness: 0.34 },
    palette: { primary: "#E2E8F0", secondary: "#0F766E", accent: "#EF4444", trim: "#334155" },
    atmosphere: "dust",
    childrenOffsetZ: 0.45,
    obstacles: [
      { id: "hospital_back_wall", minX: -7.0, maxX: 7.0, minY: 0, maxY: 5.5, minZ: -4.4, maxZ: -3.4, blocksSightline: true },
    ],
  },
  school: {
    timeOfDay: "indoor",
    sky: { top: "#0284C7", mid: "#38BDF8", horizon: "#E0F2FE", stars: false, clouds: true },
    fog: { color: "#E2E8F0", near: 14, far: 30 },
    lighting: { hemiSky: "#F8FAFC", hemiGround: "#78350F", hemiIntensity: 0.88, keyColor: "#FFFBEB", keyIntensity: 1.8, keyPos: [5, 8, 6], rimColor: "#38BDF8", rimIntensity: 0.45 },
    ground: { pattern: "tile", primary: "#D6C6A8", secondary: "#B8A586", accent: "#166534", roughness: 0.62 },
    palette: { primary: "#FEF3C7", secondary: "#166534", accent: "#F59E0B", trim: "#78350F" },
    atmosphere: "none",
    childrenOffsetZ: 0.45,
    obstacles: [
      { id: "classroom_wall", minX: -7.0, maxX: 7.0, minY: 0, maxY: 5.5, minZ: -4.4, maxZ: -3.3, blocksSightline: true },
    ],
  },
  factory: {
    timeOfDay: "indoor",
    sky: { top: "#0F172A", mid: "#1E293B", horizon: "#475569", stars: false, clouds: false },
    fog: { color: "#0F172A", near: 12, far: 28 },
    lighting: { hemiSky: "#BAE6FD", hemiGround: "#334155", hemiIntensity: 0.72, keyColor: "#E0F2FE", keyIntensity: 1.75, keyPos: [5, 9, 5], rimColor: "#F59E0B", rimIntensity: 0.85 },
    ground: { pattern: "metal_grid", primary: "#1E293B", secondary: "#334155", accent: "#0EA5E9", roughness: 0.48, metalness: 0.45 },
    palette: { primary: "#334155", secondary: "#0284C7", accent: "#F59E0B", trim: "#22D3EE" },
    atmosphere: "sparks",
    childrenOffsetZ: 0.45,
    obstacles: [
      { id: "factory_machinery", minX: -7.8, maxX: 7.8, minY: 0, maxY: 6.5, minZ: -6.2, maxZ: -3.35, blocksSightline: true },
    ],
  },
  forest: {
    timeOfDay: "day",
    sky: { top: "#065F46", mid: "#0EA5E9", horizon: "#BBF7D0", stars: false, clouds: true },
    fog: { color: "#14532D", near: 11, far: 30 },
    lighting: { hemiSky: "#BBF7D0", hemiGround: "#365314", hemiIntensity: 0.78, keyColor: "#FEF9C3", keyIntensity: 1.85, keyPos: [5, 10, 5], rimColor: "#4ADE80", rimIntensity: 0.6 },
    ground: { pattern: "grass", primary: "#365314", secondary: "#4D7C0F", accent: "#713F12", roughness: 0.94 },
    palette: { primary: "#166534", secondary: "#14532D", accent: "#FACC15", trim: "#78350F" },
    atmosphere: "fireflies",
    childrenOffsetZ: 0.45,
    obstacles: [
      { id: "forest_treeline", minX: -8.0, maxX: 8.0, minY: 0, maxY: 7.0, minZ: -7.5, maxZ: -3.4, blocksSightline: true },
    ],
  },
  mountain: {
    timeOfDay: "day",
    sky: { top: "#1D4ED8", mid: "#60A5FA", horizon: "#E2E8F0", stars: false, clouds: true },
    fog: { color: "#CBD5E1", near: 16, far: 44 },
    lighting: { hemiSky: "#E0F2FE", hemiGround: "#475569", hemiIntensity: 0.82, keyColor: "#FFFFFF", keyIntensity: 2.0, keyPos: [7, 12, 6], rimColor: "#7DD3FC", rimIntensity: 0.55 },
    ground: { pattern: "stone", primary: "#64748B", secondary: "#94A3B8", accent: "#F8FAFC", roughness: 0.88 },
    palette: { primary: "#475569", secondary: "#F1F5F9", accent: "#38BDF8", trim: "#1E293B" },
    atmosphere: "snow",
    childrenOffsetZ: 0.45,
    obstacles: [
      { id: "mountain_ridge", minX: -9.0, maxX: 9.0, minY: 0, maxY: 11.0, minZ: -8.5, maxZ: -3.6, blocksSightline: true },
    ],
  },
  desert: {
    timeOfDay: "golden",
    sky: { top: "#0284C7", mid: "#F59E0B", horizon: "#FEF08A", stars: false, clouds: true },
    fog: { color: "#FDE68A", near: 14, far: 38 },
    lighting: { hemiSky: "#FEF3C7", hemiGround: "#B45309", hemiIntensity: 0.84, keyColor: "#FFFBEB", keyIntensity: 2.15, keyPos: [7, 10, 5], rimColor: "#F97316", rimIntensity: 0.6 },
    ground: { pattern: "sand", primary: "#E2B86B", secondary: "#C89643", accent: "#F5D799", roughness: 0.96 },
    palette: { primary: "#D97706", secondary: "#F59E0B", accent: "#16A34A", trim: "#78350F" },
    atmosphere: "dust",
    childrenOffsetZ: 0.45,
    obstacles: [
      { id: "desert_dunes", minX: -8.5, maxX: 8.5, minY: 0, maxY: 4.0, minZ: -7.5, maxZ: -3.6, blocksSightline: true },
    ],
  },
  street: {
    timeOfDay: "night",
    sky: { top: "#020617", mid: "#0F172A", horizon: "#1E293B", stars: true, clouds: false },
    fog: { color: "#090D16", near: 10, far: 26 },
    lighting: { hemiSky: "#64748B", hemiGround: "#0F172A", hemiIntensity: 0.6, keyColor: "#FDE68A", keyIntensity: 1.55, keyPos: [4, 8, 6], rimColor: "#38BDF8", rimIntensity: 0.9 },
    ground: { pattern: "asphalt", primary: "#18181B", secondary: "#27272A", accent: "#FACC15", roughness: 0.72 },
    palette: { primary: "#27272A", secondary: "#3F3F46", accent: "#FACC15", trim: "#EF4444" },
    atmosphere: "rain",
    childrenOffsetZ: 0.45,
    obstacles: [
      { id: "street_buildings", minX: -8.0, maxX: 8.0, minY: 0, maxY: 8.5, minZ: -6.8, maxZ: -3.4, blocksSightline: true },
    ],
  },
  laboratory: {
    timeOfDay: "indoor",
    sky: { top: "#020617", mid: "#0F172A", horizon: "#1E3A8A", stars: true, clouds: false },
    fog: { color: "#0F172A", near: 12, far: 28 },
    lighting: { hemiSky: "#BAE6FD", hemiGround: "#0F172A", hemiIntensity: 0.78, keyColor: "#E0F2FE", keyIntensity: 1.85, keyPos: [5, 9, 6], rimColor: "#22D3EE", rimIntensity: 0.85 },
    ground: { pattern: "metal_grid", primary: "#0F172A", secondary: "#1E293B", accent: "#22D3EE", roughness: 0.36, metalness: 0.42 },
    palette: { primary: "#1E293B", secondary: "#0284C7", accent: "#22D3EE", trim: "#38BDF8" },
    atmosphere: "holo_data",
    childrenOffsetZ: 0.45,
    obstacles: [
      { id: "lab_consoles", minX: -7.5, maxX: 7.5, minY: 0, maxY: 5.5, minZ: -5.8, maxZ: -3.35, blocksSightline: true },
    ],
  },
  futuristic_world: {
    timeOfDay: "night",
    sky: { top: "#020617", mid: "#1E1B4B", horizon: "#0284C7", stars: true, clouds: false },
    fog: { color: "#0B1120", near: 13, far: 36 },
    lighting: { hemiSky: "#7DD3FC", hemiGround: "#1E1B4B", hemiIntensity: 0.75, keyColor: "#E0F2FE", keyIntensity: 1.85, keyPos: [5, 10, 6], rimColor: "#A855F7", rimIntensity: 1.0 },
    ground: { pattern: "metal_grid", primary: "#0B1120", secondary: "#1E293B", accent: "#38BDF8", roughness: 0.28, metalness: 0.65 },
    palette: { primary: "#0F172A", secondary: "#312E81", accent: "#22D3EE", trim: "#A855F7" },
    atmosphere: "holo_data",
    childrenOffsetZ: 0.45,
    obstacles: [
      { id: "futuristic_spires", minX: -8.5, maxX: 8.5, minY: 0, maxY: 10.5, minZ: -7.5, maxZ: -3.5, blocksSightline: true },
    ],
  },
  planet: {
    timeOfDay: "dusk",
    sky: { top: "#020617", mid: "#311B92", horizon: "#EC4899", stars: true, clouds: true },
    fog: { color: "#1E1B4B", near: 14, far: 40 },
    lighting: { hemiSky: "#FBCFE8", hemiGround: "#1E1B4B", hemiIntensity: 0.72, keyColor: "#FDE68A", keyIntensity: 1.85, keyPos: [7, 10, 5], rimColor: "#22D3EE", rimIntensity: 1.0 },
    ground: { pattern: "alien_regolith", primary: "#312E81", secondary: "#4C1D95", accent: "#38BDF8", roughness: 0.92 },
    palette: { primary: "#4338CA", secondary: "#6D28D9", accent: "#22D3EE", trim: "#F472B6" },
    atmosphere: "zero_g_dust",
    childrenOffsetZ: 0.45,
    obstacles: [
      { id: "planet_crater_ridge", minX: -9.0, maxX: 9.0, minY: 0, maxY: 8.5, minZ: -8.0, maxZ: -3.6, blocksSightline: true },
    ],
  },
  space_station: {
    timeOfDay: "night",
    sky: { top: "#000814", mid: "#020617", horizon: "#0C4A6E", stars: true, clouds: false },
    fog: { color: "#020617", near: 15, far: 42 },
    lighting: { hemiSky: "#BAE6FD", hemiGround: "#0F172A", hemiIntensity: 0.72, keyColor: "#F8FAFC", keyIntensity: 1.9, keyPos: [5, 9, 6], rimColor: "#38BDF8", rimIntensity: 1.1 },
    ground: { pattern: "hull_plating", primary: "#1E293B", secondary: "#334155", accent: "#38BDF8", roughness: 0.34, metalness: 0.65 },
    palette: { primary: "#334155", secondary: "#0F172A", accent: "#38BDF8", trim: "#FACC15" },
    atmosphere: "zero_g_dust",
    childrenOffsetZ: 0.45,
    obstacles: [
      { id: "station_bulkhead", minX: -8.5, maxX: 8.5, minY: 0, maxY: 7.5, minZ: -7.0, maxZ: -3.5, blocksSightline: true },
    ],
  },
  ocean: {
    timeOfDay: "day",
    sky: { top: "#0369A1", mid: "#38BDF8", horizon: "#E0F2FE", stars: false, clouds: true },
    fog: { color: "#7DD3FC", near: 14, far: 40 },
    lighting: { hemiSky: "#E0F2FE", hemiGround: "#0C4A6E", hemiIntensity: 0.85, keyColor: "#FFFBEB", keyIntensity: 2.0, keyPos: [7, 11, 5], rimColor: "#22D3EE", rimIntensity: 0.65 },
    ground: { pattern: "water_waves", primary: "#0369A1", secondary: "#0284C7", accent: "#BAE6FD", roughness: 0.22, metalness: 0.2 },
    palette: { primary: "#E2E8F0", secondary: "#991B1B", accent: "#38BDF8", trim: "#FACC15" },
    atmosphere: "dust",
    childrenOffsetZ: 0.45,
    obstacles: [
      { id: "ocean_pier_rail", minX: -8.5, maxX: 8.5, minY: 0, maxY: 6.5, minZ: -7.2, maxZ: -3.6, blocksSightline: true },
    ],
  },
  ruins: {
    timeOfDay: "dusk",
    sky: { top: "#0F172A", mid: "#334155", horizon: "#64748B", stars: true, clouds: true },
    fog: { color: "#1E293B", near: 10, far: 28 },
    lighting: { hemiSky: "#94A3B8", hemiGround: "#1C1917", hemiIntensity: 0.6, keyColor: "#E2E8F0", keyIntensity: 1.5, keyPos: [4, 9, 6], rimColor: "#38BDF8", rimIntensity: 0.85 },
    ground: { pattern: "ancient_moss", primary: "#44403C", secondary: "#365314", accent: "#78716C", roughness: 0.94 },
    palette: { primary: "#57534E", secondary: "#365314", accent: "#FACC15", trim: "#22D3EE" },
    atmosphere: "rain",
    childrenOffsetZ: 0.45,
    obstacles: [
      { id: "ruins_arches", minX: -8.0, maxX: 8.0, minY: 0, maxY: 7.0, minZ: -6.8, maxZ: -3.5, blocksSightline: true },
    ],
  },
  ancient_civilization: {
    timeOfDay: "golden",
    sky: { top: "#0E7490", mid: "#38BDF8", horizon: "#FDE68A", stars: false, clouds: true },
    fog: { color: "#FDE68A", near: 14, far: 40 },
    lighting: { hemiSky: "#FEF3C7", hemiGround: "#78350F", hemiIntensity: 0.84, keyColor: "#FFFBEB", keyIntensity: 2.05, keyPos: [7, 11, 6], rimColor: "#F59E0B", rimIntensity: 0.72 },
    ground: { pattern: "ancient_moss", primary: "#A89370", secondary: "#5B6B38", accent: "#D97706", roughness: 0.86 },
    palette: { primary: "#D6C6A8", secondary: "#92400E", accent: "#2DD4BF", trim: "#FACC15" },
    atmosphere: "dust",
    childrenOffsetZ: 0.45,
    obstacles: [
      { id: "ancient_temple_gate", minX: -8.5, maxX: 8.5, minY: 0, maxY: 9.0, minZ: -8.0, maxZ: -3.6, blocksSightline: true },
    ],
  },
  fantasy_realm: {
    timeOfDay: "aurora",
    sky: { top: "#0F172A", mid: "#0E7490", horizon: "#6D28D9", stars: true, clouds: true },
    fog: { color: "#1E1B4B", near: 13, far: 38 },
    lighting: { hemiSky: "#67E8F9", hemiGround: "#1E1B4B", hemiIntensity: 0.78, keyColor: "#FEF08A", keyIntensity: 1.85, keyPos: [6, 10, 6], rimColor: "#A855F7", rimIntensity: 1.05 },
    ground: { pattern: "crystal_stone", primary: "#1E293B", secondary: "#0F766E", accent: "#67E8F9", roughness: 0.45, metalness: 0.28 },
    palette: { primary: "#0E7490", secondary: "#4C1D95", accent: "#FACC15", trim: "#67E8F9" },
    atmosphere: "fireflies",
    childrenOffsetZ: 0.45,
    obstacles: [
      { id: "fantasy_citadel", minX: -8.5, maxX: 8.5, minY: 0, maxY: 10.0, minZ: -8.0, maxZ: -3.6, blocksSightline: true },
    ],
  },
};

function buildStructures(archetype, rng, pal) {
  const out = [];
  if (archetype === "city" || archetype === "street") {
    for (let i = -3; i <= 3; i += 1) {
      const h = (archetype === "city" ? 4.8 : 3.8) + rng() * (archetype === "city" ? 5.2 : 2.8);
      out.push({
        kind: "tower",
        pos: [i * 1.9 + (rng() - 0.5) * 0.3, h * 0.5, -4.8 - rng() * 1.8],
        size: [1.45 + rng() * 0.35, h, 1.5],
        color: i % 2 === 0 ? pal.primary : pal.secondary,
        accent: i % 3 === 0 ? pal.accent : pal.trim,
      });
    }
  } else if (archetype === "castle") {
    out.push({ kind: "keep_wall", pos: [0, 2.3, -4.8], size: [9.5, 4.6, 1.4], color: pal.primary, accent: pal.accent });
    out.push({ kind: "tower_round", pos: [-4.2, 3.6, -4.5], size: [1.35, 7.2, 1.35], color: pal.secondary, accent: pal.accent });
    out.push({ kind: "tower_round", pos: [4.2, 3.6, -4.5], size: [1.35, 7.2, 1.35], color: pal.secondary, accent: pal.accent });
    out.push({ kind: "gate_arch", pos: [0, 1.5, -4.0], size: [2.2, 3.0, 0.4], color: "#451A03", accent: pal.trim });
  } else if (archetype === "village") {
    for (const cx of [-3.6, 0, 3.6]) {
      const w = 2.1 + rng() * 0.4;
      out.push({ kind: "cottage", pos: [cx, 1.2, -4.8 - rng() * 0.8], size: [w, 2.4, 2.0], color: pal.primary, accent: pal.secondary });
    }
  } else if (archetype === "temple") {
    out.push({ kind: "temple_base", pos: [0, 0.5, -5.0], size: [9.2, 1.0, 3.2], color: pal.secondary, accent: pal.accent });
    for (const cx of [-3.6, -1.8, 0, 1.8, 3.6]) {
      out.push({ kind: "column", pos: [cx, 2.8, -4.2], size: [0.55, 4.4, 0.55], color: pal.primary, accent: pal.accent });
    }
    out.push({ kind: "pediment", pos: [0, 5.4, -4.4], size: [8.8, 1.4, 2.2], color: pal.secondary, accent: pal.accent });
  } else if (archetype === "hospital") {
    out.push({ kind: "back_wall", pos: [0, 2.8, -3.9], size: [13, 5.6, 0.4], color: pal.primary, accent: pal.secondary });
    out.push({ kind: "door_double", pos: [0, 1.45, -3.65], size: [2.1, 2.9, 0.16], color: pal.secondary, accent: pal.accent });
    out.push({ kind: "ecg_panel", pos: [-2.6, 2.1, -3.62], size: [1.5, 1.0, 0.12], color: "#0F172A", accent: "#22C55E" });
    out.push({ kind: "ecg_panel", pos: [2.6, 2.1, -3.62], size: [1.5, 1.0, 0.12], color: "#0F172A", accent: "#EF4444" });
  } else if (archetype === "school") {
    out.push({ kind: "back_wall", pos: [0, 2.7, -3.8], size: [13, 5.4, 0.4], color: pal.primary, accent: pal.trim });
    out.push({ kind: "chalkboard", pos: [0, 2.4, -3.55], size: [5.4, 2.2, 0.12], color: pal.secondary, accent: pal.accent });
  } else if (archetype === "factory") {
    out.push({ kind: "back_wall", pos: [0, 3.0, -4.3], size: [14, 6.0, 0.4], color: pal.primary, accent: pal.secondary });
    for (const px of [-3.5, 0, 3.5]) {
      out.push({ kind: "machine_bay", pos: [px, 1.45, -3.7], size: [1.9, 2.9, 0.9], color: "#1E293B", accent: px === 0 ? pal.trim : pal.accent });
    }
    out.push({ kind: "conveyor", pos: [0, 0.72, -3.15], size: [8.4, 0.35, 0.7], color: "#0F172A", accent: pal.accent });
  } else if (archetype === "forest") {
    for (let i = -4; i <= 4; i += 1) {
      out.push({
        kind: "pine",
        pos: [i * 1.45 + (rng() - 0.5) * 0.4, 0, -4.2 - rng() * 2.5],
        size: [1.0 + rng() * 0.4, 3.2 + rng() * 2.2, 1.0],
        color: i % 2 === 0 ? pal.primary : pal.secondary,
        accent: pal.trim,
      });
    }
  } else if (archetype === "mountain") {
    for (const [px, h, z] of [[-4.2, 7.6, -7.2], [-0.4, 9.8, -8.0], [3.9, 7.2, -7.0], [1.9, 5.4, -5.8]]) {
      out.push({ kind: "peak", pos: [px, h * 0.5, z], size: [4.8, h, 4.8], color: pal.primary, accent: pal.secondary });
    }
  } else if (archetype === "desert") {
    for (const [px, w, h, z] of [[-3.8, 5.5, 2.2, -6.2], [0.5, 6.8, 3.0, -7.2], [4.2, 5.2, 2.0, -5.8]]) {
      out.push({ kind: "dune", pos: [px, h * 0.3, z], size: [w, h, 3.4], color: pal.primary, accent: pal.secondary });
    }
    for (const cx of [-3.2, 2.9]) {
      out.push({ kind: "cactus", pos: [cx, 0, -3.7], size: [0.45, 2.2 + rng() * 0.6, 0.45], color: pal.accent, accent: pal.trim });
    }
  } else if (archetype === "house" || archetype === "room") {
    out.push({ kind: "back_wall", pos: [0, 2.8, -3.8], size: [12.5, 5.6, 0.4], color: pal.primary, accent: pal.secondary });
    out.push({ kind: "window_frame", pos: [-2.4, 2.6, -3.56], size: [2.2, 1.8, 0.14], color: pal.trim, accent: "#38BDF8" });
    out.push({ kind: "shelf", pos: [2.4, 2.1, -3.52], size: [2.2, 2.4, 0.42], color: pal.trim, accent: pal.accent });
    if (archetype === "house") {
      out.push({ kind: "counter", pos: [0, 0.55, -2.95], size: [5.6, 1.1, 0.8], color: pal.secondary, accent: pal.accent });
    }
  } else if (archetype === "laboratory") {
    out.push({ kind: "back_wall", pos: [0, 2.9, -4.0], size: [13, 5.8, 0.4], color: pal.primary, accent: pal.secondary });
    out.push({ kind: "holo_screen", pos: [0, 2.55, -3.62], size: [4.6, 2.1, 0.12], color: "#0B1120", accent: pal.accent });
    for (const sx of [-3.4, 3.4]) {
      out.push({ kind: "cryo_tube", pos: [sx, 1.5, -3.2], size: [0.72, 3.0, 0.72], color: pal.accent, accent: pal.trim });
    }
  } else if (archetype === "futuristic_world") {
    for (let i = -3; i <= 3; i += 1) {
      const h = 4.2 + (i === 0 ? 5.0 : rng() * 3.8);
      out.push({ kind: "spire", pos: [i * 2.1, h * 0.5, -5.6 - (Math.abs(i) % 2) * 1.1], size: [1.1, h, 1.1], color: i % 2 === 0 ? pal.primary : pal.secondary, accent: i % 2 === 0 ? pal.accent : pal.trim });
    }
    out.push({ kind: "energy_ring", pos: [0, 3.4, -4.8], size: [3.6, 3.6, 0.28], color: pal.accent, accent: pal.trim });
  } else if (archetype === "planet") {
    for (const [px, h, z] of [[-4.0, 5.2, -5.8], [-1.4, 3.6, -4.8], [2.4, 6.2, -6.2], [4.5, 4.1, -5.2]]) {
      out.push({ kind: "alien_crater_spire", pos: [px, h * 0.5, z], size: [1.6, h, 1.6], color: pal.primary, accent: pal.accent });
    }
    out.push({ kind: "energy_ring", pos: [0, 4.4, -7.8], size: [5.2, 5.2, 0.24], color: pal.trim, accent: pal.accent });
  } else if (archetype === "space_station") {
    out.push({ kind: "observation_viewport", pos: [0, 3.0, -5.0], size: [11.5, 5.4, 0.45], color: pal.primary, accent: pal.accent });
    out.push({ kind: "space_ring_dock", pos: [0, 2.8, -6.4], size: [5.4, 5.4, 0.35], color: pal.accent, accent: pal.trim });
    for (const px of [-3.6, 3.6]) {
      out.push({ kind: "machine_bay", pos: [px, 1.6, -3.9], size: [1.4, 3.2, 0.9], color: pal.secondary, accent: pal.accent });
    }
  } else if (archetype === "ocean") {
    out.push({ kind: "ocean_lighthouse_pier", pos: [1.55, 3.0, -6.2], size: [1.35, 6.0, 1.35], color: pal.primary, accent: pal.secondary });
    out.push({ kind: "peak", pos: [-2.2, 1.8, -7.2], size: [4.2, 3.6, 3.8], color: "#334155", accent: "#1E293B" });
  } else if (archetype === "ruins") {
    for (const px of [-3.2, 0, 3.2]) {
      out.push({ kind: "ruined_arch", pos: [px, 2.2, -4.6 - (px === 0 ? 0.8 : 0)], size: [2.2, 4.4, 0.75], color: pal.primary, accent: pal.secondary });
    }
  } else if (archetype === "ancient_civilization") {
    out.push({ kind: "ancient_step_pyramid", pos: [-2.6, 2.8, -6.8], size: [6.4, 5.6, 5.4], color: pal.primary, accent: pal.secondary });
    out.push({ kind: "monumental_gate", pos: [1.6, 2.1, -4.5], size: [3.2, 4.2, 0.9], color: pal.primary, accent: pal.trim });
    for (const px of [-4.2, 4.2]) {
      out.push({ kind: "column", pos: [px, 2.2, -4.0], size: [0.55, 4.4, 0.55], color: pal.primary, accent: pal.accent });
    }
  } else if (archetype === "fantasy_realm") {
    out.push({ kind: "floating_crystal_island", pos: [0, 3.8, -6.2], size: [3.6, 2.6, 3.2], color: pal.secondary, accent: pal.trim });
    for (const px of [-3.6, 3.6]) {
      out.push({ kind: "bioluminescent_tree", pos: [px, 0, -4.3], size: [1.3, 4.0, 1.3], color: pal.primary, accent: pal.trim });
    }
    out.push({ kind: "monumental_gate", pos: [0, 2.0, -4.6], size: [2.8, 4.0, 0.8], color: pal.secondary, accent: pal.accent });
  }
  return out;
}

/**
 * Genera una especificación determinista completa para cualquiera de los 15 arquetipos de mundos.
 * @param {{
 *   archetype: string,
 *   mood?: string,
 *   seed?: number | string,
 *   timeOfDay?: string,
 *   topic?: string,
 *   crowdCount?: number,
 * }} params
 */
export function generateWorldSpec({
  archetype = "city",
  mood = "neutral",
  seed = 1,
  timeOfDay,
  topic = "",
  crowdCount = 0,
}) {
  const safeArch = WORLD_ARCHETYPES.includes(archetype) ? archetype : "city";
  const base = ARCHETYPE_PRESETS[safeArch];
  const numericSeed = typeof seed === "number" ? seed : hashSeed(`${safeArch}|${topic}|${seed}`);
  const rng = seededRng(numericSeed);

  const palette = { ...base.palette };
  const structures = buildStructures(safeArch, rng, palette);

  const lighting = { ...base.lighting };
  if (mood === "misterio" || mood === "terror") {
    lighting.hemiIntensity = Math.min(lighting.hemiIntensity, 0.58);
    lighting.rimColor = "#EF4444";
    lighting.rimIntensity = 0.95;
  } else if (mood === "comedia") {
    lighting.hemiIntensity = Math.max(lighting.hemiIntensity, 0.9);
    lighting.keyColor = "#FFFBEB";
    lighting.keyIntensity = 2.05;
  } else if (mood === "scifi" || mood === "ciencia_ficcion") {
    lighting.rimColor = "#22D3EE";
    lighting.rimIntensity = 1.05;
  }

  return {
    version: "world-gen-7.0",
    archetype: safeArch,
    backgroundId: `stage3d_world_${safeArch}`,
    seed: numericSeed,
    mood,
    timeOfDay: timeOfDay || base.timeOfDay,
    sky: { ...base.sky },
    fog: { ...base.fog },
    lighting,
    ground: { ...base.ground },
    palette,
    atmosphere: base.atmosphere,
    structures,
    props: [],
    crowdCount: Number(crowdCount || 0),
    childrenOffsetZ: base.childrenOffsetZ,
    safeZones: [{ minX: -2.25, maxX: 2.25, minZ: -0.35, maxZ: 2.0 }],
    obstacles: base.obstacles.map((o) => ({ ...o })),
  };
}

/**
 * Selecciona 3–4 arquetipos de mundo coherentes para cualquier tema/género/época.
 */
export function inferWorldPoolForTopic(genre = "ciencia", topic = "", era = "") {
  const g = String(genre || "").toLowerCase();
  const t = String(topic || "").toLowerCase();
  const e = String(era || "").toLowerCase();

  if (/(oc[eé]ano|sumergid|bajo el agua|bajo el mar|atl[aá]ntida)/.test(t)) {
    return ["ocean", "ruins", "temple"];
  }
  if (e === "medieval_castle" || /(castillo|medieval|asedio|fortaleza)/.test(t)) {
    return ["castle", "village", "ruins"];
  }
  if (/(ciudad perdida|civilizaci[oó]n antigua|explorador|reliquia|templo oculto)/.test(t)) {
    return ["ancient_civilization", "ruins", "temple"];
  }
  if (/(fantas[ií]a|drag[oó]n|m[aá]gic|cristal|reino|elfo)/.test(t) || g === "fantasia" || g === "fantasy") {
    return ["fantasy_realm", "ancient_civilization", "mountain"];
  }
  if (/(estaci[oó]n espacial|orbita|nave espacial)/.test(t)) {
    return ["space_station", "planet", "laboratory"];
  }
  if (/(planeta|alien|extraterrestre|marte|europa)/.test(t)) {
    return ["planet", "space_station", "futuristic_world"];
  }
  if (/(ruinas|abandonad|escalofri)/.test(t)) {
    return ["ruins", "hospital", "street"];
  }
  if (/(svalbard|artico|ártico|permafrost|boveda|bóveda|hielo|glaciar|semillas)/.test(t)) {
    return ["mountain", "laboratory", "ocean"];
  }
  if (/(oc[eé]ano|\bmar\b|submarino|abismo|faro|\bisla\b)/.test(t)) {
    return ["ocean", "laboratory", "mountain"];
  }
  if (e === "sci_fi_future" || g === "scifi" || g === "ciencia_ficcion" || /(futur|nave|estacion|alien)/.test(t)) {
    return ["space_station", "planet", "futuristic_world"];
  }
  if (e === "comedy_suburban" || g === "comedia" || g === "comedy" || /(chef|cocina|levadura|restaurante|pastel)/.test(t)) {
    return ["house", "room", "city"];
  }
  if (/(hospital|piso cuatro|urgencias|clinica|medico|médico)/.test(t)) {
    return ["hospital", "street", "room"];
  }
  if (/(chip|microchip|silicio|arena|fabrica|fábrica)/.test(t)) {
    return ["desert", "factory", "laboratory"];
  }
  if (/(escuela|aula|universidad|clase|profesor)/.test(t)) {
    return ["school", "laboratory", "city"];
  }
  if (/(bosque|selva|naturaleza|animal|ecosistema)/.test(t)) {
    return ["forest", "mountain", "village"];
  }
  if (/(templo|santuario|griego|oraculo|oráculo|piramide)/.test(t)) {
    return ["temple", "desert", "village"];
  }
  if (g === "misterio" || g === "terror") {
    return ["street", "hospital", "room"];
  }
  if (g === "historia") {
    return ["castle", "temple", "village"];
  }
  return ["laboratory", "city", "factory"];
}
