/**
 * IAvideoPlataform v11.0 — Universal 6-Layer Cinematic Profile Resolver.
 * Pure ESM (Node + Webpack/Remotion safe, cero dependencias externas, $0.00 local).
 * Activa las 6 capas cinematográficas por defecto en cualquier género/época/escena.
 */

export const DEFAULT_CINEMATIC_LAYERS = Object.freeze({
  proceduralMotion: true,   // Capa 1: agua, viento, nubes, pantallas
  pbrTextures: true,        // Capa 2: albedo + roughnessMap + bumpMap LRU 512×512
  fresnelReflections: true, // Capa 3: Fresnel + PMREM por atmósfera
  emissiveBloom: true,      // Capa 4: materiales emisivos HDR + Bloom selectivo
  volumetricLight: true,    // Capa 5: haces de luz ligeros + niebla exponencial
  colorGrading: true,       // Capa 6: ACES Filmic + split-tone + viñeta + grano determinista
});

export const CINEMATIC_PRESETS = Object.freeze({
  golden_historical: {
    preset: "golden_historical",
    exposure: 0.94,
    envMapIntensity: 0.28,
    fogColor: "#D9B98C",
    fogDensity: 0.011,
    skyTop: "#1E4B7A",
    skyHorizon: "#F3C685",
    waterColorDeep: "#0D354F",
    waterColorShallow: "#1E6F8C",
    volumetricRayColor: "#FDE68A",
    volumetricRayOpacity: 0.12,
    bloomColor: "#FCD34D",
    bloomOpacity: 0.14,
    splitToneShadow: "#14213D",
    splitToneHighlight: "#F59E0B",
    contrast: 1.08,
    saturation: 1.08,
    vignetteStrength: 0.26,
    grainOpacity: 0.032,
    windStrength: 1.0,
  },
  noir_suspense: {
    preset: "noir_suspense",
    exposure: 0.92,
    envMapIntensity: 0.24,
    fogColor: "#0E1726",
    fogDensity: 0.024,
    skyTop: "#050A14",
    skyHorizon: "#1E293B",
    waterColorDeep: "#050B16",
    waterColorShallow: "#12263D",
    volumetricRayColor: "#7DD3FC",
    volumetricRayOpacity: 0.16,
    bloomColor: "#38BDF8",
    bloomOpacity: 0.16,
    splitToneShadow: "#06101F",
    splitToneHighlight: "#38BDF8",
    contrast: 1.14,
    saturation: 0.92,
    vignetteStrength: 0.36,
    grainOpacity: 0.045,
    windStrength: 1.35,
  },
  scifi_cool: {
    preset: "scifi_cool",
    exposure: 0.96,
    envMapIntensity: 0.32,
    fogColor: "#0B1E38",
    fogDensity: 0.012,
    skyTop: "#020617",
    skyHorizon: "#0EA5E9",
    waterColorDeep: "#041428",
    waterColorShallow: "#0C4A6E",
    volumetricRayColor: "#38BDF8",
    volumetricRayOpacity: 0.13,
    bloomColor: "#38BDF8",
    bloomOpacity: 0.18,
    splitToneShadow: "#030B1A",
    splitToneHighlight: "#22D3EE",
    contrast: 1.1,
    saturation: 1.09,
    vignetteStrength: 0.28,
    grainOpacity: 0.028,
    windStrength: 0.7,
  },
  nature_organic: {
    preset: "nature_organic",
    exposure: 0.95,
    envMapIntensity: 0.26,
    fogColor: "#8DB0A4",
    fogDensity: 0.013,
    skyTop: "#1D4E89",
    skyHorizon: "#C9E4CA",
    waterColorDeep: "#0B3D3E",
    waterColorShallow: "#1E6F6B",
    volumetricRayColor: "#FEF08A",
    volumetricRayOpacity: 0.11,
    bloomColor: "#FDE68A",
    bloomOpacity: 0.11,
    splitToneShadow: "#0F2A26",
    splitToneHighlight: "#FDE68A",
    contrast: 1.06,
    saturation: 1.07,
    vignetteStrength: 0.22,
    grainOpacity: 0.028,
    windStrength: 1.15,
  },
  comedy_warm: {
    preset: "comedy_warm",
    exposure: 0.98,
    envMapIntensity: 0.25,
    fogColor: "#F8E3C6",
    fogDensity: 0.004,
    skyTop: "#2563EB",
    skyHorizon: "#FDE68A",
    waterColorDeep: "#0E7490",
    waterColorShallow: "#22D3EE",
    volumetricRayColor: "#FFF7ED",
    volumetricRayOpacity: 0.06,
    bloomColor: "#FDE047",
    bloomOpacity: 0.1,
    splitToneShadow: "#1E293B",
    splitToneHighlight: "#FBBF24",
    contrast: 1.05,
    saturation: 1.11,
    vignetteStrength: 0.18,
    grainOpacity: 0.022,
    windStrength: 0.85,
  },
  emotional_dusk: {
    preset: "emotional_dusk",
    exposure: 0.93,
    envMapIntensity: 0.28,
    fogColor: "#6B3E52",
    fogDensity: 0.016,
    skyTop: "#1A1633",
    skyHorizon: "#F59E0B",
    waterColorDeep: "#14112E",
    waterColorShallow: "#4C2A4D",
    volumetricRayColor: "#FDBA74",
    volumetricRayOpacity: 0.14,
    bloomColor: "#F59E0B",
    bloomOpacity: 0.15,
    splitToneShadow: "#17112B",
    splitToneHighlight: "#F59E0B",
    contrast: 1.09,
    saturation: 1.05,
    vignetteStrength: 0.3,
    grainOpacity: 0.036,
    windStrength: 0.9,
  },
  editorial_clean: {
    preset: "editorial_clean",
    exposure: 0.94,
    envMapIntensity: 0.24,
    fogColor: "#CBD5E1",
    fogDensity: 0.004,
    skyTop: "#0F172A",
    skyHorizon: "#38BDF8",
    waterColorDeep: "#0F3D5E",
    waterColorShallow: "#1E6F9F",
    volumetricRayColor: "#E0F2FE",
    volumetricRayOpacity: 0.05,
    bloomColor: "#38BDF8",
    bloomOpacity: 0.1,
    splitToneShadow: "#0F172A",
    splitToneHighlight: "#E0F2FE",
    contrast: 1.06,
    saturation: 1.04,
    vignetteStrength: 0.2,
    grainOpacity: 0.024,
    windStrength: 0.65,
  },
});

const SPACE_RX = /(space_cosmos|orbital|planet|starfield|cosmos|globe_3d|airplane_globe)/i;
const CLEAN_INDOOR_RX =
  /(house|room|school|office_desk|boardroom|studio|hospital|rural_clinic|lab_tech|edu_physics_lab|edu_workshop_studio|edu_hologram_stage|laboratory|interior)/i;

/**
 * Resuelve automáticamente el perfil cinematográfico universal de 6 capas según
 * género, época, iluminación, renderMode y fondo (100% genérico, sin hardcoding por video).
 * @param {{
 *   genre?: string,
 *   era?: string,
 *   lighting?: string,
 *   renderMode?: string,
 *   backgroundId?: string,
 *   worldSpec?: { archetype?: string, fog?: { color?: string }, sky?: { top?: string, horizon?: string } } | null,
 *   overrides?: Record<string, any> | null,
 * }} [params]
 */
export function resolveCinematicProfile({
  genre = "",
  era = "",
  lighting = "neutral",
  renderMode = "",
  backgroundId = "",
  worldSpec = null,
  overrides = null,
} = {}) {
  const g = String(genre || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  const e = String(era || "").toLowerCase();
  const l = String(lighting || "neutral").toLowerCase();
  const bg = String(backgroundId || "").toLowerCase();
  const rm = String(renderMode || "").toLowerCase();

  let presetKey = "editorial_clean";
  if (l === "noir_rim" || /suspenso|misterio|terror|horror|noir/.test(g) || rm === "noir_cinematic") {
    presetKey = "noir_suspense";
  } else if (/scifi|ciencia|tecnologia|futur|space/.test(g) || SPACE_RX.test(bg) || /space_cosmos|sci_fi/.test(e)) {
    presetKey = "scifi_cool";
  } else if (/emocional|drama|poetic/.test(g) || l === "dusk") {
    presetKey = "emotional_dusk";
  } else if (/comedia|humor|comedy/.test(g)) {
    presetKey = "comedy_warm";
  } else if (/naturaleza|biologia|oceano|bosque|forest/.test(g) || /forest|ocean|mountain/.test(bg)) {
    presetKey = "nature_organic";
  } else if (/historia|documental|aventura|antiguo|epico/.test(g) || /egypt|roman|greece|medieval/.test(e) || l === "golden_hour" || l === "warm_torch") {
    presetKey = "golden_historical";
  }

  const base = CINEMATIC_PRESETS[presetKey] || CINEMATIC_PRESETS.editorial_clean;
  const isSpace = SPACE_RX.test(bg) || worldSpec?.archetype === "space_station" || worldSpec?.archetype === "planet";
  const isCleanIndoor = CLEAN_INDOOR_RX.test(bg) && !/ruins|temple|canal|plaza/.test(bg);

  // Calibración contextual segura: cero niebla lodosa en espacio o interiores limpios
  const fogDensity = isSpace ? 0 : isCleanIndoor ? Math.min(0.004, base.fogDensity) : base.fogDensity;
  const volumetricRayOpacity = isSpace ? 0.04 : isCleanIndoor ? 0 : base.volumetricRayOpacity;
  const fogColor = worldSpec?.fog?.color || base.fogColor;
  const skyTop = worldSpec?.sky?.top || base.skyTop;
  const skyHorizon = worldSpec?.sky?.horizon || base.skyHorizon;

  const mergedLayers = {
    ...DEFAULT_CINEMATIC_LAYERS,
    ...(overrides?.layers && typeof overrides.layers === "object" ? overrides.layers : {}),
  };

  return {
    version: "cinematic-6layer-11.0",
    ...base,
    fogColor,
    fogDensity,
    skyTop,
    skyHorizon,
    volumetricRayOpacity,
    ...(overrides && typeof overrides === "object" ? overrides : {}),
    layers: mergedLayers,
  };
}
