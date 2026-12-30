/**
 * IAvideoPlataform 10.0 — Autonomous World Forge.
 * Extiende `worldGenerator.mjs` (21 arquetipos) con:
 *   - Zonas navegables con nombre (`entry`, `central_plaza`, `sanctum_vista`, `elevated_overlook`).
 *   - Anclas de cámara (`cameraAnchors`) y puntos de navegación (`navPoints`).
 *   - Variaciones climáticas (`clear`, `rain`, `snow`, `fog`, `storm`, `dust`, `aurora`, `zero_g_dust`).
 *   - Objetos interactivos, `architectureHash`, exportación real `.glb` y registro persistente.
 */

import crypto from "node:crypto";
import path from "node:path";
import { generateWorldSpec, inferWorldPoolForTopic, WORLD_ARCHETYPES } from "../world/worldGenerator.mjs";
import {
  DEFAULT_UNIVERSE_ROOT,
  registerWorldAsset,
  reuseWorldWithVariation,
} from "./creativeUniverseMemory.mjs";
import { traceGenerativeAssetRun } from "./generativePipeline.mjs";
import { buildWorldGlb, validateGlbBinary } from "./glbBuilder.mjs";

export const WEATHER_VARIATIONS_10 = [
  "clear",
  "rain",
  "snow",
  "fog",
  "storm",
  "dust",
  "aurora",
  "zero_g_dust",
];

const WORLD_NAMES = {
  city: "Metrópolis del Horizonte",
  village: "Aldea del Valle",
  house: "Residencia del Artesano",
  room: "Estudio Privado",
  castle: "Fortaleza de Hierro",
  temple: "Santuario Solar",
  hospital: "Clínica del Silencio",
  school: "Aula Central",
  factory: "Fundición de Silicio",
  forest: "Bosque Susurrante",
  mountain: "Cumbre de Cristal",
  desert: "Dunas de Ámbar",
  street: "Avenida Nocturna",
  laboratory: "Laboratorio Omega",
  futuristic_world: "Ciudadela Neón",
  planet: "Exomundo Thalassa",
  space_station: "Estación Orbital Aegis",
  ocean: "Atolón del Faro",
  ruins: "Ruinas del Eco",
  ancient_civilization: "Ciudad Perdida de Solari",
  fantasy_realm: "Reino Flotante de Aether",
};

function buildZones(archetype) {
  return {
    entry: { id: "entry", label: "Acceso principal", center: [0, 0, 1.4], cameraOffset: [0, 2.3, 7.6], lightingBias: "establishing" },
    central_plaza: { id: "central_plaza", label: "Plaza central", center: [0, 0, 0.2], cameraOffset: [0.6, 2.1, 6.4], lightingBias: "neutral" },
    sanctum_vista: { id: "sanctum_vista", label: "Vista del monumento", center: [0, 0, -1.6], cameraOffset: [-1.2, 1.65, 5.8], lightingBias: "dramatic" },
    elevated_overlook: { id: "elevated_overlook", label: "Mirador elevado", center: [1.4, 0, 0.6], cameraOffset: [-1.6, 3.8, 7.2], lightingBias: "wide" },
  };
}

/**
 * Forja un mundo completo original o reutiliza un mundo persistente cambiando zona/clima/iluminación.
 */
export function forgeAutonomousWorld({
  idea = "",
  archetype = null,
  genre = "ciencia",
  era = "contemporary",
  weather = null,
  timeOfDay = null,
  seed = null,
  memory = null,
  rootDir = DEFAULT_UNIVERSE_ROOT,
  projectSlug = "",
  reuseWorldUuid = null,
  reuseOptions = {},
  persist = true,
} = {}) {
  if (reuseWorldUuid && memory) {
    const reused = reuseWorldWithVariation(rootDir, memory, reuseWorldUuid, {
      projectSlug,
      ...reuseOptions,
    });
    return {
      worldSpec: reused,
      glbValidation: persist
        ? validateGlbBinary(path.join(rootDir, "worlds", reused.uuid, "model.glb"))
        : null,
      pipelineTrace: traceGenerativeAssetRun({
        assetKind: "world",
        assetName: reused.worldName,
        generationMethod: "asset_reuse_variation",
      }),
    };
  }

  const inferredPool = inferWorldPoolForTopic(genre, idea, era);
  const chosenArch = archetype && WORLD_ARCHETYPES.includes(archetype) ? archetype : inferredPool[0];
  const base = generateWorldSpec({
    archetype: chosenArch,
    mood: genre,
    seed: seed ?? `${chosenArch}|${idea}|${projectSlug}`,
    timeOfDay: timeOfDay || undefined,
    topic: idea,
  });

  const chosenWeather =
    weather && WEATHER_VARIATIONS_10.includes(weather)
      ? weather
      : chosenArch === "ruins" || chosenArch === "street"
        ? "rain"
        : chosenArch === "space_station" || chosenArch === "planet"
          ? "zero_g_dust"
          : chosenArch === "fantasy_realm"
            ? "aurora"
            : chosenArch === "mountain"
              ? "snow"
              : base.atmosphere === "dust"
                ? "dust"
                : "clear";

  const zones = buildZones(chosenArch);
  const navPoints = [
    { id: "nav_entry", pos: [0, 0, 1.5] },
    { id: "nav_left", pos: [-1.35, 0, 0.35] },
    { id: "nav_center", pos: [0, 0, 0.15] },
    { id: "nav_right", pos: [1.35, 0, 0.35] },
  ];
  const cameraAnchors = [
    { id: "cam_hero", pos: [0, 2.35, 7.6], lookAt: [0, 1.65, -0.8] },
    { id: "cam_low_monument", pos: [-0.8, 1.35, 6.8], lookAt: [0, 2.1, -2.5] },
    { id: "cam_overlook", pos: [1.6, 3.9, 7.8], lookAt: [0, 1.3, -1.2] },
  ];

  const architectureHash = crypto
    .createHash("sha256")
    .update(`${chosenArch}|${JSON.stringify(base.structures.map((s) => [s.kind, s.pos, s.size]))}`)
    .digest("hex")
    .slice(0, 24);

  const worldSpec = {
    ...base,
    version: "world-forge-10.0",
    worldName: WORLD_NAMES[chosenArch] || `Mundo ${chosenArch}`,
    description: `Entorno 3D ${chosenArch} generado proceduralmente para '${idea || genre}' con clima '${chosenWeather}'.`,
    era,
    weather: chosenWeather,
    activeZone: "entry",
    zones,
    navPoints,
    cameraAnchors,
    architectureHash,
    generationMethod: "procedural_3d_synthesis",
    versionNum: 1,
  };

  const glbBuffer = buildWorldGlb(worldSpec);
  let glbValidation = null;
  let record = null;
  if (persist && memory) {
    record = registerWorldAsset(rootDir, memory, worldSpec, {
      files: { glbBuffer },
      projectSlug,
      semanticTags: [chosenArch, chosenWeather, era, genre],
    });
    glbValidation = validateGlbBinary(path.join(rootDir, record.originalFiles.glb));
    if (!glbValidation.valid) {
      throw new Error(`GLB de mundo inválido (${chosenArch}): ${glbValidation.errors.join("; ")}`);
    }
  }

  return {
    worldSpec: record ? record.data : worldSpec,
    record,
    glbBuffer,
    glbValidation,
    pipelineTrace: traceGenerativeAssetRun({
      assetKind: "world",
      assetName: worldSpec.worldName,
      generationMethod: "procedural_3d_synthesis",
      steps: {
        idea: { status: "completed", detail: idea || genre },
        conceptual_design: { status: "completed", detail: `archetype=${chosenArch}, weather=${chosenWeather}` },
        construction: { status: "completed", detail: `${worldSpec.structures.length} structures, GLB (${glbBuffer.length} bytes)` },
        materials: { status: "completed", detail: `ground=${worldSpec.ground.pattern}` },
        rigging: { status: "completed", detail: `${navPoints.length} navPoints, ${cameraAnchors.length} cameraAnchors` },
        animation: { status: "completed", detail: `atmosphere=${worldSpec.atmosphere}` },
        validation: { status: glbValidation?.valid !== false ? "completed" : "failed", detail: glbValidation ? `vertices=${glbValidation.vertexCount}` : "deferred" },
        registry: { status: record ? "completed" : "skipped", detail: record?.uuid || "not_persisted" },
        render: { status: "pending", detail: "scheduled in ProceduralWorld3D" },
      },
    }),
  };
}
