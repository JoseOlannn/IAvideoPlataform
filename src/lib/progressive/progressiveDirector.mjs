/**
 * IAvideoPlataform — Progressive Transformation Director
 * Planifica las 6 mejoras visuales acumulativas (0..6) adaptadas contextualmente
 * al arquetipo de escena, congelando la geometría con `sceneIdentityHash`.
 *
 * Modos soportados:
 *   - "PROGRESSIVE_TRANSFORMATION": formato educativo (con contador, barra y barrido luminoso)
 *   - "AUTONOMOUS_CINEMATIC": mejora interna silenciosa para videos normales (sin HUD educativo)
 *
 * Costo: $0.00 · 100% local · sin simular capacidades inexistentes.
 */

import {
  computeSceneIdentityHash,
  createLockedSceneDescriptor,
} from "./sceneIdentityLock.mjs";

export const PROGRESSIVE_STAGES = [
  { index: 0, id: "stage_00_baseline", label: "Baseline 3D", shortDelta: "Geometría base plana" },
  { index: 1, id: "stage_01_motion", label: "Movimiento Procedural", shortDelta: "+ Olas · Balanceo · Partículas" },
  { index: 2, id: "stage_02_pbr", label: "Materiales PBR", shortDelta: "+ Albedo · Roughness · Óxido" },
  { index: 3, id: "stage_03_reflections", label: "Reflejos y Fresnel", shortDelta: "+ Reflejos · Fresnel · Humedad" },
  { index: 4, id: "stage_04_lighting", label: "Iluminación Contextual", shortDelta: "+ Luna · Faro · Ventanas · Sombras" },
  { index: 5, id: "stage_05_volumetrics", label: "Atmósfera Volumétrica", shortDelta: "+ Niebla · Haz del faro · Bruma" },
  { index: 6, id: "stage_06_color_grading", label: "Color Grading Cinematográfico", shortDelta: "+ ACES · Contraste · Bloom sutil" },
];

const ARCHETYPE_PROFILES = {
  harbor_fishing_boat: {
    waterEnabled: true,
    wavesEnabled: true,
    foliageWind: false,
    wetSurfaces: true,
    fogEnabled: true,
    beaconBeam: true,
    canopyRays: false,
    dustParticles: false,
    seaSprayParticles: true,
    starryNight: true,
    fogColor: "#0E1A2B",
    fogDensity: 0.036,
    exposure: 1.12,
    motionMethod: "gerstner_procedural_math",
    reflectionMethod: "planar_mirror_fresnel_shader_approximation",
    volumetricMethod: "shader_volumetric_approximation",
    stageShortDeltas: {
      1: "+ Olas Gerstner · Balanceo · Radar",
      2: "+ Pintura · Óxido · Piedra · Madera",
      3: "+ Reflejos agua · Fresnel · Casco húmedo",
      4: "+ Luna · Faro · Cabina · Pueblo",
      5: "+ Niebla costera · Haz faro · Bruma",
      6: "+ ACES · Curvas · Bloom moderado",
    },
  },
  forest_clearing: {
    waterEnabled: false,
    wavesEnabled: false,
    foliageWind: true,
    wetSurfaces: false,
    fogEnabled: true,
    beaconBeam: false,
    canopyRays: true,
    dustParticles: true,
    seaSprayParticles: false,
    starryNight: false,
    fogColor: "#263829",
    fogDensity: 0.028,
    exposure: 1.05,
    motionMethod: "sine_wind_procedural_math",
    reflectionMethod: "pmrem_roughness_approximation",
    volumetricMethod: "shader_volumetric_approximation",
    stageShortDeltas: {
      1: "+ Viento en hojas · Polvo suspendido",
      2: "+ Corteza · Musgo · Roca · Roughness",
      3: "+ Humedad matinal · Brillo de hojas",
      4: "+ Sol filtrado · Sombras suaves",
      5: "+ Rayos entre ramas · Bruma baja",
      6: "+ Balance cálido-verde · Viñeta sutil",
    },
  },
  night_city_street: {
    waterEnabled: false,
    wavesEnabled: false,
    foliageWind: false,
    wetSurfaces: true,
    fogEnabled: true,
    beaconBeam: false,
    canopyRays: false,
    dustParticles: true,
    seaSprayParticles: false,
    starryNight: true,
    fogColor: "#141D2E",
    fogDensity: 0.032,
    exposure: 1.14,
    motionMethod: "procedural_urban_motion",
    reflectionMethod: "wet_asphalt_fresnel_approximation",
    volumetricMethod: "shader_volumetric_approximation",
    stageShortDeltas: {
      1: "+ Tráfico lejano · Vapor · Partículas",
      2: "+ Asfalto · Ladrillo · Metal · Desgaste",
      3: "+ Charcos · Reflejos Fresnel · Vidrios",
      4: "+ Farolas · Ventanas · Contraste nocturno",
      5: "+ Bruma urbana · Halos de farolas",
      6: "+ Teal-Amber urbano · Bloom moderado",
    },
  },
  orbital_station: {
    waterEnabled: false,
    wavesEnabled: false,
    foliageWind: false,
    wetSurfaces: false,
    fogEnabled: false, // Sin niebla atmosférica en el vacío del espacio
    beaconBeam: false,
    canopyRays: false,
    dustParticles: true,
    seaSprayParticles: false,
    starryNight: true,
    fogColor: "#020617",
    fogDensity: 0.0,
    exposure: 1.1,
    motionMethod: "orbital_rotation_math",
    reflectionMethod: "pmrem_metallic_approximation",
    volumetricMethod: "subtle_dust_scatter_only",
    stageShortDeltas: {
      1: "+ Rotación solar · Deriva de partículas",
      2: "+ Paneles · Aleaciones · Micro-desgaste",
      3: "+ Reflejos metálicos · Visores",
      4: "+ Sol duro · Rebote azul terrestre",
      5: "+ Resplandor atmosférico del planeta",
      6: "+ Alto contraste espacial · ACES",
    },
  },
  cozy_interior: {
    waterEnabled: false,
    wavesEnabled: false,
    foliageWind: false,
    wetSurfaces: false,
    fogEnabled: false,
    beaconBeam: false,
    canopyRays: true,
    dustParticles: true,
    seaSprayParticles: false,
    starryNight: false,
    fogColor: "#291E16",
    fogDensity: 0.0,
    exposure: 1.06,
    motionMethod: "dust_mote_procedural_math",
    reflectionMethod: "pmrem_varnish_approximation",
    volumetricMethod: "soft_lamp_cone_approximation",
    stageShortDeltas: {
      1: "+ Motas de polvo · Brisa en cortina",
      2: "+ Veta de madera · Yeso · Latón",
      3: "+ Barniz satinado · Reflejos en lámpara",
      4: "+ Lámpara práctica · Sombras cálidas",
      5: "+ Haz suave de lámpara · Profundidad",
      6: "+ Grading cálido · Grano fino",
    },
  },
};

export function inferProgressiveArchetype(topic = "", scriptText = "") {
  const txt = `${topic} ${scriptText}`
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  if (/\b(?:barco|pesquero|puerto|faro|boya|mar|muelle|harbor|boat)\b/.test(txt)) {
    return "harbor_fishing_boat";
  }
  if (/\b(?:estacion espacial|orbital|satelite|espacio|nave|planeta)\b/.test(txt)) {
    return "orbital_station";
  }
  if (/\b(?:bosque|selva|arbol|hojas|claro|forest)\b/.test(txt)) {
    return "forest_clearing";
  }
  if (/\b(?:ciudad|calle|asfalto|lluvia urbana|farola|city)\b/.test(txt)) {
    return "night_city_street";
  }
  if (/\b(?:interior|escritorio|habitacion|lampara|sala|cuarto)\b/.test(txt)) {
    return "cozy_interior";
  }
  return "harbor_fishing_boat";
}

function buildStageParams(stageIndex, profile) {
  return {
    motion: {
      enabled: stageIndex >= 1,
      waves: stageIndex >= 1 && profile.wavesEnabled,
      waveAmplitude: stageIndex >= 1 && profile.wavesEnabled ? 0.12 : 0,
      boatBuoyancy: stageIndex >= 1 && profile.waterEnabled,
      radarAndBeaconSpin: stageIndex >= 1,
      foliageWind: stageIndex >= 1 && profile.foliageWind,
      particles: stageIndex >= 1 && (profile.seaSprayParticles || profile.dustParticles),
    },
    pbr: {
      enabled: stageIndex >= 2,
      proceduralTextures: stageIndex >= 2,
      roughnessMaps: stageIndex >= 2,
      bumpMaps: stageIndex >= 2,
      weatheringRustAndSalt: stageIndex >= 2,
      textureSize: stageIndex >= 2 ? 512 : 0,
    },
    reflections: {
      enabled: stageIndex >= 3,
      fresnelWaterShader: stageIndex >= 3 && profile.waterEnabled,
      planarReflectionApprox: stageIndex >= 3 && profile.waterEnabled,
      wetSurfaceRoughness: stageIndex >= 3 && profile.wetSurfaces ? 0.16 : 0.85,
      pmremEnvMap: stageIndex >= 3,
      envMapIntensity: stageIndex >= 3 ? 1.15 : 0.0,
    },
    lighting: {
      enabled: stageIndex >= 4,
      nocturnalSky: stageIndex >= 4 && profile.starryNight,
      shadows: stageIndex >= 4,
      moonKeyIntensity: stageIndex >= 4 ? 1.55 : 0.0,
      practicalCabinLights: stageIndex >= 4,
      lighthouseBeacon: stageIndex >= 4 && profile.beaconBeam,
      villageWindowsLit: stageIndex >= 4,
      buoyNavLights: stageIndex >= 4 && profile.waterEnabled,
    },
    volumetrics: {
      enabled: stageIndex >= 5,
      fogEnabled: stageIndex >= 5 && profile.fogEnabled,
      fogColor: profile.fogColor,
      fogDensity: stageIndex >= 5 && profile.fogEnabled ? profile.fogDensity : 0,
      volumetricBeaconCone: stageIndex >= 5 && profile.beaconBeam,
      layeredCoastalMist: stageIndex >= 5 && profile.fogEnabled && profile.waterEnabled,
      lightScatterHalos: stageIndex >= 5,
      canopyRays: stageIndex >= 5 && profile.canopyRays,
    },
    colorGrading: {
      enabled: stageIndex >= 6,
      acesFilmicToneMapping: stageIndex >= 6,
      exposure: stageIndex >= 6 ? profile.exposure : 1.0,
      contrast: stageIndex >= 6 ? 1.12 : 1.0,
      saturation: stageIndex >= 6 ? 1.14 : 1.0,
      bloomIntensity: stageIndex >= 6 ? 0.28 : 0.0,
      vignetteStrength: stageIndex >= 6 ? 0.34 : 0.0,
      filmGrainOpacity: stageIndex >= 6 ? 0.04 : 0.0,
      splitToneCoolShadow: stageIndex >= 6 ? "#0B1E38" : "none",
      splitToneWarmHighlight: stageIndex >= 6 ? "#F59E0B" : "none",
    },
  };
}

function computeDeltaKeys(prevParams, currParams) {
  if (!prevParams) return ["baseline_flat_geometry"];
  const changed = [];
  for (const group of Object.keys(currParams)) {
    for (const key of Object.keys(currParams[group])) {
      if (JSON.stringify(prevParams[group]?.[key]) !== JSON.stringify(currParams[group][key])) {
        changed.push(`${group}.${key}: ${JSON.stringify(prevParams[group]?.[key])} -> ${JSON.stringify(currParams[group][key])}`);
      }
    }
  }
  return changed;
}

/**
 * Genera el plan completo de transformación progresiva (etapas 0..6) con `sceneIdentityHash` congelado.
 */
export function planProgressiveTransformation({
  topic = "",
  scriptText = "",
  archetype = "",
  mode = "PROGRESSIVE_TRANSFORMATION",
  lockedOverrides = {},
} = {}) {
  const resolvedArchetype =
    archetype && ARCHETYPE_PROFILES[archetype]
      ? archetype
      : inferProgressiveArchetype(topic, scriptText);
  const profile = ARCHETYPE_PROFILES[resolvedArchetype];
  const mergedOverrides = {
    ...lockedOverrides,
    ...(topic ? { topic } : {}),
    ...(scriptText ? { scriptText } : {}),
  };
  const lockedScene = createLockedSceneDescriptor(resolvedArchetype, mergedOverrides);
  const sceneIdentityHash = computeSceneIdentityHash(lockedScene);
  const isEducational = mode === "PROGRESSIVE_TRANSFORMATION";

  const honestyDisclosure = {
    motionMethod: profile.motionMethod,
    reflectionMethod: profile.reflectionMethod,
    volumetricMethod: profile.volumetricMethod,
    isNeuralAiGeneration: false,
    isFullCfdSimulation: false,
    isTrueRaymarchedVolumetrics: false,
    note: "Animación matemática procedural (Gerstner), reflejos por shader Fresnel/planar aproximado y niebla/haz por shader volumétrico aproximado. Costo $0.00 local.",
  };

  let prevParams = null;
  const stageSpecs = PROGRESSIVE_STAGES.map((st) => {
    const params = buildStageParams(st.index, profile);
    const deltaFromPrevious = computeDeltaKeys(prevParams, params);
    prevParams = params;
    return {
      stageIndex: st.index,
      stageId: st.id,
      label: st.label,
      shortDelta: profile.stageShortDeltas?.[st.index] || st.shortDelta,
      progressPct: Math.round((st.index / 6) * 100),
      mode,
      showEducationalHud: isEducational,
      sceneIdentityHash,
      lockedScene,
      params,
      deltaFromPrevious,
      honestyDisclosure,
    };
  });

  return {
    version: "progressive-transformation-1.0",
    archetype: resolvedArchetype,
    mode,
    showEducationalHud: isEducational,
    sceneIdentityHash,
    lockedScene,
    honestyDisclosure,
    stageCount: 7,
    externalCostUsd: 0.0,
    stageSpecs,
  };
}

/**
 * Construye una especificación silenciosa (sin HUD educativo) para videos normales.
 */
export function buildAutonomousCinematicSpec({
  topic = "",
  scriptText = "",
  archetype = "",
  lockedOverrides = {},
} = {}) {
  const plan = planProgressiveTransformation({
    topic,
    scriptText,
    archetype,
    mode: "AUTONOMOUS_CINEMATIC",
    lockedOverrides,
  });
  return {
    ...plan.stageSpecs[6],
    showEducationalHud: false,
  };
}
