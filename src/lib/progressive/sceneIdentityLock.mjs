/**
 * IAvideoPlataform — Progressive Visual Transformation Engine
 * Scene Identity Lock: congela geometría, cámara, dimensiones, posiciones,
 * rotaciones, personajes e instante narrativo durante toda la transformación (etapas 0..6).
 *
 * Costo: $0.00 · 100% local y determinista (compatible con Node y Webpack/browser).
 */

/**
 * SHA-256 determinista en JS puro (sin `node:crypto`, funciona en Node y Remotion/Webpack).
 */
function sha256Hex(ascii) {
  const bytes = new TextEncoder().encode(ascii);
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);
  const rrot = (n, x) => (x >>> n) | (x << (32 - n));
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 4, (bytes.length * 8) >>> 0, false);
  view.setUint32(paddedLen - 8, Math.floor((bytes.length * 8) / 2 ** 32), false);

  let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
  let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
  const w = new Uint32Array(64);
  for (let i = 0; i < paddedLen; i += 64) {
    for (let j = 0; j < 16; j += 1) w[j] = view.getUint32(i + j * 4, false);
    for (let j = 16; j < 64; j += 1) {
      const s0 = rrot(7, w[j - 15]) ^ rrot(18, w[j - 15]) ^ (w[j - 15] >>> 3);
      const s1 = rrot(17, w[j - 2]) ^ rrot(19, w[j - 2]) ^ (w[j - 2] >>> 10);
      w[j] = (w[j - 16] + s0 + w[j - 7] + s1) >>> 0;
    }
    let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
    for (let j = 0; j < 64; j += 1) {
      const S1 = rrot(6, e) ^ rrot(11, e) ^ rrot(25, e);
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + S1 + ch + K[j] + w[j]) >>> 0;
      const S0 = rrot(2, a) ^ rrot(13, a) ^ rrot(22, a);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + t1) >>> 0;
      d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
  }
  return [h0, h1, h2, h3, h4, h5, h6, h7].map((x) => x.toString(16).padStart(8, "0")).join("");
}

const ROUND_DECIMALS = 4;

function roundValue(val) {
  if (typeof val === "number") {
    if (!Number.isFinite(val)) return 0;
    const f = 10 ** ROUND_DECIMALS;
    return Math.round(val * f) / f;
  }
  if (Array.isArray(val)) return val.map(roundValue);
  if (val && typeof val === "object") {
    const out = {};
    for (const k of Object.keys(val).sort()) {
      out[k] = roundValue(val[k]);
    }
    return out;
  }
  return val;
}

/**
 * Construye 14 casas deterministas en las colinas costeras para el puerto nocturno.
 */
/** Altura analítica compartida entre la malla de colinas y las casas del pueblo (cero casas flotando o enterradas) */
function sampleHillHeight(x, z) {
  const localX = x + 1.4;
  const localZ = z + 11.4;
  const ridge =
    Math.exp(-((localZ + 1.5) ** 2) / 14.0) * (2.6 + Math.sin(localX * 0.42 + 0.5) * 1.15 + Math.cos(localX * 0.9) * 0.42);
  const rightBump = Math.exp(-(((localX - 4.4) ** 2) / 10 + ((localZ - 2.6) ** 2) / 9)) * 1.55;
  const shoreDrop = Math.max(0, (localZ - 2.8) * 0.5);
  return Math.max(-0.2, ridge + rightBump - shoreDrop - 0.15);
}

function buildHarborVillageCottages() {
  const layout = [
    [-4.8, -9.2, 0.85, 0.72, 0.78, 0.14, "#CBD5E1", "#64748B"],
    [-3.7, -9.6, 0.92, 0.82, 0.82, -0.08, "#D6D3D1", "#7C2D12"],
    [-2.5, -9.3, 0.78, 0.68, 0.72, 0.06, "#E2E8F0", "#475569"],
    [-1.4, -9.8, 0.95, 0.86, 0.84, -0.12, "#F1F5F9", "#7F1D1D"],
    [-0.2, -9.4, 0.82, 0.74, 0.76, 0.05, "#E7E5E4", "#57534E"],
    [0.95, -9.2, 0.86, 0.76, 0.74, -0.18, "#CBD5E1", "#57534E"],
    [-4.3, -11.5, 0.88, 0.78, 0.78, 0.09, "#E2E8F0", "#7C2D12"],
    [-3.1, -11.8, 1.02, 0.88, 0.86, -0.05, "#F1F5F9", "#475569"],
    [-1.9, -11.6, 0.84, 0.72, 0.76, 0.11, "#D6D3D1", "#64748B"],
    [-0.75, -12.0, 0.94, 0.82, 0.82, -0.1, "#E2E8F0", "#7F1D1D"],
    [0.45, -11.7, 0.86, 0.76, 0.78, 0.04, "#CBD5E1", "#57534E"],
    [1.65, -11.2, 0.8, 0.72, 0.74, -0.14, "#E7E5E4", "#475569"],
    [-2.6, -13.4, 0.9, 0.78, 0.82, 0.08, "#F1F5F9", "#7C2D12"],
    [-0.9, -13.6, 0.96, 0.84, 0.84, -0.06, "#D6D3D1", "#64748B"],
  ];
  return layout.map(([x, z, w, h, d, ry, wallColor, roofColor], i) => {
    const y = sampleHillHeight(x, z) - 0.18;
    return {
      id: `village_house_${String(i + 1).padStart(2, "0")}`,
      kind: "cottage",
      position: [x, y, z],
      rotation: [0, ry, 0],
      scale: [1, 1, 1],
      dimensions: [w, h, d],
      baseColor: wallColor,
      roofColor,
      windowSeed: (i + 1) * 17,
    };
  });
}

const CANONICAL_SCENES = {
  harbor_fishing_boat: () => ({
    archetype: "harbor_fishing_boat",
    title: "Barco pesquero en puerto nocturno",
    narrativeMoment: "night_harbor_quiet_anchorage",
    camera: {
      position: [1.0, 3.85, 15.6],
      target: [0.15, 1.55, -2.2],
      fov: 42,
      near: 0.1,
      far: 120,
    },
    characters: [], // Sin personajes humanos por especificación
    objects: [
      {
        id: "fishing_boat",
        kind: "fishing_boat",
        position: [-0.35, 0.0, 1.9],
        rotation: [0, 0.42, 0],
        scale: [1, 1, 1],
        dimensions: [1.55, 2.75, 4.15],
        baseColor: "#B91C1C",
        secondaryColor: "#F1F5F9",
        keelColor: "#3B0A0A",
      },
      {
        id: "harbor_lighthouse",
        kind: "lighthouse",
        position: [2.65, 0.0, -4.6],
        rotation: [0, -0.3, 0],
        scale: [1, 1, 1],
        dimensions: [1.55, 5.4, 1.55],
        baseColor: "#F1F5F9",
        secondaryColor: "#B91C1C",
      },
      {
        id: "coastal_hills",
        kind: "coastal_hills",
        position: [-1.4, 0.0, -11.4],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
        dimensions: [22.0, 4.6, 9.5],
        baseColor: "#334155",
      },
      {
        id: "hillside_village",
        kind: "hillside_village",
        position: [0, 0, 0],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
        dimensions: [7.6, 3.8, 5.6],
        baseColor: "#CBD5E1",
        houses: buildHarborVillageCottages(),
      },
      {
        id: "buoy_port_near",
        kind: "buoy_port",
        position: [-1.95, 0.0, 4.35],
        rotation: [0, 0.15, 0],
        scale: [1, 1, 1],
        dimensions: [0.46, 0.92, 0.46],
        baseColor: "#DC2626",
      },
      {
        id: "buoy_starboard_near",
        kind: "buoy_starboard",
        position: [2.15, 0.0, 3.6],
        rotation: [0, -0.25, 0],
        scale: [1, 1, 1],
        dimensions: [0.46, 0.92, 0.46],
        baseColor: "#16A34A",
      },
      {
        id: "buoy_channel_mid",
        kind: "buoy_port",
        position: [1.55, 0.0, -1.6],
        rotation: [0, 0.5, 0],
        scale: [0.9, 0.9, 0.9],
        dimensions: [0.46, 0.92, 0.46],
        baseColor: "#DC2626",
      },
      {
        id: "stone_pier",
        kind: "stone_pier",
        position: [-3.25, 0.0, 0.95],
        rotation: [0, 0.18, 0],
        scale: [1, 1, 1],
        dimensions: [2.2, 0.85, 6.2],
        baseColor: "#64748B",
      },
      {
        id: "sea_surface",
        kind: "sea_surface",
        position: [0, 0, -4.0],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
        dimensions: [42.0, 0.0, 42.0],
        segments: 72,
        baseColor: "#475569",
      },
      {
        id: "night_moon",
        kind: "celestial_moon",
        position: [-1.6, 8.2, -22.0],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
        dimensions: [2.1, 2.1, 2.1],
        baseColor: "#E2E8F0",
      },
    ],
  }),

  forest_clearing: () => ({
    archetype: "forest_clearing",
    title: "Claro en bosque antiguo",
    narrativeMoment: "morning_forest_wind",
    camera: { position: [0.0, 2.1, 9.6], target: [0.0, 1.5, -2.0], fov: 42, near: 0.1, far: 110 },
    characters: [],
    objects: [
      { id: "hero_oak_tree", kind: "tree", position: [-0.8, 0, -1.2], rotation: [0, 0.3, 0], scale: [1, 1, 1], dimensions: [3.2, 5.5, 3.2], baseColor: "#5C4033" },
      { id: "mossy_boulder", kind: "rock", position: [1.4, 0, 1.1], rotation: [0, 0.6, 0], scale: [1, 1, 1], dimensions: [1.8, 0.9, 1.5], baseColor: "#64748B" },
      { id: "forest_floor", kind: "terrain", position: [0, 0, -4], rotation: [0, 0, 0], scale: [1, 1, 1], dimensions: [36, 0, 36], baseColor: "#4B6043" },
    ],
  }),

  night_city_street: () => ({
    archetype: "night_city_street",
    title: "Calle urbana tras la lluvia",
    narrativeMoment: "wet_urban_twilight",
    camera: { position: [0.0, 2.0, 10.2], target: [0.0, 1.6, -4.0], fov: 40, near: 0.1, far: 120 },
    characters: [],
    objects: [
      { id: "street_road", kind: "road", position: [0, 0, -4], rotation: [0, 0, 0], scale: [1, 1, 1], dimensions: [10, 0, 42], baseColor: "#334155" },
      { id: "corner_building_l", kind: "building", position: [-4.6, 0, -5], rotation: [0, 0, 0], scale: [1, 1, 1], dimensions: [3.8, 9.5, 8.0], baseColor: "#475569" },
      { id: "corner_building_r", kind: "building", position: [4.6, 0, -5], rotation: [0, 0, 0], scale: [1, 1, 1], dimensions: [3.8, 8.6, 8.0], baseColor: "#3F3F46" },
    ],
  }),

  orbital_station: () => ({
    archetype: "orbital_station",
    title: "Estación orbital en silencio",
    narrativeMoment: "orbital_drift_sunbreak",
    camera: { position: [1.8, 1.6, 10.8], target: [0.0, 0.2, 0.0], fov: 38, near: 0.1, far: 160 },
    characters: [],
    objects: [
      { id: "station_core", kind: "orbital_module", position: [0, 0, 0], rotation: [0.08, -0.35, 0.05], scale: [1, 1, 1], dimensions: [5.4, 2.2, 2.2], baseColor: "#CBD5E1" },
      { id: "solar_wing_l", kind: "solar_array", position: [-4.2, 0, 0], rotation: [0.1, 0, 0], scale: [1, 1, 1], dimensions: [4.6, 0.1, 2.0], baseColor: "#1E3A8A" },
      { id: "planet_limb", kind: "planet", position: [0, -14.5, -18], rotation: [0, 0, 0], scale: [1, 1, 1], dimensions: [28, 28, 28], baseColor: "#1D4ED8" },
    ],
  }),

  cozy_interior: () => ({
    archetype: "cozy_interior",
    title: "Estudio interior con lámpara cálida",
    narrativeMoment: "quiet_evening_desk",
    camera: { position: [0.3, 1.9, 6.8], target: [0.0, 1.15, -1.0], fov: 40, near: 0.1, far: 60 },
    characters: [],
    objects: [
      { id: "wood_desk", kind: "desk", position: [0, 0, -0.8], rotation: [0, 0, 0], scale: [1, 1, 1], dimensions: [2.8, 0.8, 1.2], baseColor: "#78350F" },
      { id: "desk_lamp", kind: "lamp", position: [0.85, 0.8, -0.9], rotation: [0, -0.4, 0], scale: [1, 1, 1], dimensions: [0.35, 0.65, 0.35], baseColor: "#D97706" },
      { id: "room_floor", kind: "floor", position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1], dimensions: [10, 0, 10], baseColor: "#57534E" },
    ],
  }),
};

export const SUPPORTED_PROGRESSIVE_ARCHETYPES = Object.keys(CANONICAL_SCENES);

/**
 * Crea la definición congelada e inmutable de la escena para un arquetipo dado.
 * Soporta variante de encuadre determinista (`lighthouse_hero`) cuando el guion enfoca el faro Fresnel.
 */
export function createLockedSceneDescriptor(archetype = "harbor_fishing_boat", overrides = {}) {
  const key = CANONICAL_SCENES[archetype] ? archetype : "harbor_fishing_boat";
  const base = CANONICAL_SCENES[key]();
  const contextText = `${overrides.topic || ""} ${overrides.scriptText || ""}`
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  const isLighthouseHero =
    key === "harbor_fishing_boat" &&
    !overrides.camera &&
    (overrides.framingVariant === "lighthouse_hero" ||
      /\b(?:fresnel|lente|haz de luz|40\s*(?:km|kilometros))\b/.test(contextText) ||
      (/^\s*(?:el\s+)?faro\b/.test(String(overrides.topic || "").toLowerCase()) && !/barco\s+pesquero/.test(contextText)));

  const defaultCamera = isLighthouseHero
    ? { position: [-4.2, 3.1, 13.4], target: [1.1, 2.25, -2.8], fov: 40, near: 0.1, far: 120 }
    : base.camera;
  const defaultMoment = isLighthouseHero ? "fresnel_lighthouse_coastal_beam" : base.narrativeMoment;
  const defaultTitle = isLighthouseHero ? "Faro Fresnel en puerto nocturno" : base.title;

  const locked = {
    archetype: base.archetype,
    title: overrides.title || defaultTitle,
    narrativeMoment: overrides.narrativeMoment || defaultMoment,
    camera: overrides.camera ? roundValue(overrides.camera) : roundValue(defaultCamera),
    characters: Array.isArray(overrides.characters) ? roundValue(overrides.characters) : roundValue(base.characters),
    objects: Array.isArray(overrides.objects) ? roundValue(overrides.objects) : roundValue(base.objects),
  };
  return locked;
}

/**
 * Calcula un SHA-256 determinista ÚNICAMENTE sobre la identidad geométrica/compositiva.
 * Cualquier cambio de etapa (materiales, reflejos, luz, niebla, grading) NO altera el hash.
 */
export function computeSceneIdentityHash(lockedScene) {
  const canonicalPayload = roundValue({
    archetype: lockedScene?.archetype || "harbor_fishing_boat",
    narrativeMoment: lockedScene?.narrativeMoment || "",
    camera: lockedScene?.camera || {},
    characters: lockedScene?.characters || [],
    objects: lockedScene?.objects || [],
  });
  return sha256Hex(JSON.stringify(canonicalPayload));
}

/**
 * Comprueba que dos especificaciones de etapa preserven exactamente la misma escena,
 * cámara, dimensiones, posiciones, rotaciones y personajes.
 */
export function verifySceneIdentityInvariant(specA, specB) {
  const sceneA = specA?.lockedScene || specA;
  const sceneB = specB?.lockedScene || specB;
  const hashA = computeSceneIdentityHash(sceneA);
  const hashB = computeSceneIdentityHash(sceneB);
  const violations = [];

  if (hashA !== hashB) {
    violations.push(`sceneIdentityHash mismatch: ${hashA.slice(0, 12)} !== ${hashB.slice(0, 12)}`);
  }
  if (JSON.stringify(roundValue(sceneA?.camera)) !== JSON.stringify(roundValue(sceneB?.camera))) {
    violations.push("camera changed between stages");
  }
  if (JSON.stringify(roundValue(sceneA?.characters)) !== JSON.stringify(roundValue(sceneB?.characters))) {
    violations.push("characters changed between stages");
  }
  const objsA = Array.isArray(sceneA?.objects) ? sceneA.objects : [];
  const objsB = Array.isArray(sceneB?.objects) ? sceneB.objects : [];
  if (objsA.length !== objsB.length) {
    violations.push(`object count changed: ${objsA.length} !== ${objsB.length}`);
  } else {
    for (let i = 0; i < objsA.length; i += 1) {
      const a = objsA[i];
      const b = objsB[i];
      if (a.id !== b.id || a.kind !== b.kind) {
        violations.push(`object identity changed at index ${i}: ${a.id} vs ${b.id}`);
        continue;
      }
      for (const field of ["position", "rotation", "scale", "dimensions"]) {
        if (JSON.stringify(roundValue(a[field])) !== JSON.stringify(roundValue(b[field]))) {
          violations.push(`object '${a.id}' ${field} drifted between stages`);
        }
      }
    }
  }

  return {
    locked: violations.length === 0,
    hashA,
    hashB,
    violations,
  };
}
