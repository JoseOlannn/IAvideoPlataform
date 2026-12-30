/**
 * IAvideoPlataform 10.0 — Persistent Creative Universe Memory.
 * Biblioteca persistente local (`public/creative_universe/`) que conserva archivos
 * originales (`blueprint.json`, `world_spec.json`, `object_spec.json` + `.glb` reales)
 * con UUID, hash SHA-256, versión, dependencias, historial de uso y etiquetas semánticas.
 *
 * Compatible con `src/lib/assets/registry.mjs`. Costo: $0.00.
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { computeBufferSha256, registerAsset } from "../assets/registry.mjs";

export const DEFAULT_UNIVERSE_ROOT = path.resolve(process.cwd(), "public", "creative_universe");

function deterministicUuid(seed) {
  const hash = crypto.createHash("sha256").update(String(seed)).digest("hex");
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-4${hash.slice(13, 16)}-a${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
}

function emptyMemory() {
  return {
    version: "creative-universe-10.0",
    updatedAt: new Date().toISOString(),
    characters: {},
    worlds: {},
    objects: {},
    diversityIndex: {
      faceSignatures: [],
      silhouetteTags: [],
      worldArchetypes: [],
      palettes: [],
    },
  };
}

export function loadUniverseMemory(rootDir = DEFAULT_UNIVERSE_ROOT) {
  const regFile = path.join(rootDir, "universe_registry.json");
  if (!fs.existsSync(regFile)) return emptyMemory();
  try {
    const parsed = JSON.parse(fs.readFileSync(regFile, "utf8"));
    return {
      version: parsed.version || "creative-universe-10.0",
      updatedAt: parsed.updatedAt || new Date().toISOString(),
      characters: parsed.characters && typeof parsed.characters === "object" ? parsed.characters : {},
      worlds: parsed.worlds && typeof parsed.worlds === "object" ? parsed.worlds : {},
      objects: parsed.objects && typeof parsed.objects === "object" ? parsed.objects : {},
      diversityIndex: parsed.diversityIndex || emptyMemory().diversityIndex,
    };
  } catch {
    return emptyMemory();
  }
}

export function saveUniverseMemory(rootDir = DEFAULT_UNIVERSE_ROOT, memory) {
  fs.mkdirSync(rootDir, { recursive: true });
  memory.updatedAt = new Date().toISOString();
  const regFile = path.join(rootDir, "universe_registry.json");
  fs.writeFileSync(regFile, JSON.stringify(memory, null, 2), "utf8");
  return regFile;
}

function mirrorToAssetRegistry(rootDir, record) {
  const assetRegPath = path.join(rootDir, "asset_registry_compat.json");
  registerAsset(assetRegPath, {
    id: `universe:${record.kind}:${record.uuid}`,
    kind: `${record.kind}_${record.generationMethod}`,
    source: "IAvideoPlataform Creative Universe 10.0",
    license: "Procedural-Original",
    sha256: record.contentHash,
    categories: [record.kind, ...(record.semanticTags || [])],
    local_path: record.originalFiles?.glb || record.originalFiles?.spec || null,
    used_in_projects: (record.usageHistory || []).map((u) => u.projectSlug).filter(Boolean),
  });
}

function upsertRecord(rootDir, memory, bucket, payload, files, meta) {
  const specJson = JSON.stringify(payload, null, 2);
  const contentHash = computeBufferSha256(specJson);
  const uuid = payload.uuid || deterministicUuid(`${bucket}|${payload.name || payload.id}|${contentHash.slice(0, 12)}`);
  payload.uuid = uuid;

  const assetDir = path.join(rootDir, bucket, uuid);
  fs.mkdirSync(assetDir, { recursive: true });
  const specName = bucket === "characters" ? "blueprint.json" : bucket === "worlds" ? "world_spec.json" : "object_spec.json";
  const specPath = path.join(assetDir, specName);
  fs.writeFileSync(specPath, specJson, "utf8");

  let glbRel = null;
  if (files?.glbBuffer) {
    const glbAbs = path.join(assetDir, "model.glb");
    fs.writeFileSync(glbAbs, files.glbBuffer);
    glbRel = path.relative(rootDir, glbAbs).replace(/\\/g, "/");
  } else if (files?.glbPath && fs.existsSync(files.glbPath)) {
    glbRel = path.relative(rootDir, files.glbPath).replace(/\\/g, "/");
  }

  const prev = memory[bucket][uuid];
  const usageHistory = Array.isArray(prev?.usageHistory) ? [...prev.usageHistory] : [];
  if (meta.projectSlug) {
    usageHistory.push({
      projectSlug: meta.projectSlug,
      usedAt: new Date().toISOString(),
      role: meta.role || "primary",
      variantNote: meta.variantNote || "original_creation",
    });
  }

  const record = {
    uuid,
    kind: bucket.slice(0, -1), // character | world | object
    name: meta.name || payload.displayName || payload.worldName || payload.name || uuid,
    description: meta.description || payload.backstory || payload.description || "",
    createdAt: prev?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    version: prev ? Number(prev.version || 1) + 1 : 1,
    contentHash,
    dependencies: Array.isArray(meta.dependencies) ? meta.dependencies : [],
    originalFiles: {
      spec: path.relative(rootDir, specPath).replace(/\\/g, "/"),
      glb: glbRel || prev?.originalFiles?.glb || null,
    },
    usageHistory,
    semanticTags: [...new Set((meta.semanticTags || []).map((t) => String(t).toLowerCase()))],
    generationMethod: meta.generationMethod || payload.generationMethod || "procedural_3d_synthesis",
    relations: Array.isArray(meta.relations) ? meta.relations : prev?.relations || [],
    data: payload,
  };

  memory[bucket][uuid] = record;
  // Actualizar índice de diversidad
  if (bucket === "characters") {
    if (payload.faceSignature && !memory.diversityIndex.faceSignatures.includes(payload.faceSignature)) {
      memory.diversityIndex.faceSignatures.push(payload.faceSignature);
    }
    if (payload.silhouetteTag && !memory.diversityIndex.silhouetteTags.includes(payload.silhouetteTag)) {
      memory.diversityIndex.silhouetteTags.push(payload.silhouetteTag);
    }
  } else if (bucket === "worlds" && payload.archetype) {
    if (!memory.diversityIndex.worldArchetypes.includes(payload.archetype)) {
      memory.diversityIndex.worldArchetypes.push(payload.archetype);
    }
  }
  saveUniverseMemory(rootDir, memory);
  mirrorToAssetRegistry(rootDir, record);
  return record;
}

export function registerCharacterAsset(rootDir, memory, blueprint, opts = {}) {
  return upsertRecord(rootDir, memory, "characters", blueprint, opts.files, {
    name: blueprint.displayName || blueprint.id,
    description: blueprint.backstory || `${blueprint.species} ${blueprint.role || ""}`.trim(),
    semanticTags: [blueprint.species, blueprint.era, blueprint.role, ...(opts.semanticTags || [])].filter(Boolean),
    projectSlug: opts.projectSlug,
    role: opts.role || "cast",
    variantNote: opts.variantNote || "original_creation",
    generationMethod: opts.generationMethod || blueprint.generationMethod || "procedural_3d_synthesis",
    relations: opts.relations || [],
  });
}

export function registerWorldAsset(rootDir, memory, worldSpec, opts = {}) {
  return upsertRecord(rootDir, memory, "worlds", worldSpec, opts.files, {
    name: worldSpec.worldName || worldSpec.archetype,
    description: worldSpec.description || `Mundo procedural ${worldSpec.archetype} (${worldSpec.weather || "clear"})`,
    semanticTags: [worldSpec.archetype, worldSpec.era, worldSpec.weather, ...(opts.semanticTags || [])].filter(Boolean),
    projectSlug: opts.projectSlug,
    role: opts.role || "setting",
    variantNote: opts.variantNote || "original_creation",
    generationMethod: opts.generationMethod || worldSpec.generationMethod || "procedural_3d_synthesis",
    relations: opts.relations || [],
  });
}

export function registerObjectAsset(rootDir, memory, objectSpec, opts = {}) {
  return upsertRecord(rootDir, memory, "objects", objectSpec, opts.files, {
    name: objectSpec.name || objectSpec.category,
    description: objectSpec.description || `${objectSpec.category} procedural`,
    semanticTags: [objectSpec.category, objectSpec.materialType, ...(opts.semanticTags || [])].filter(Boolean),
    projectSlug: opts.projectSlug,
    role: opts.role || "prop",
    variantNote: opts.variantNote || "original_creation",
    generationMethod: opts.generationMethod || objectSpec.generationMethod || "procedural_3d_synthesis",
    relations: opts.relations || [],
  });
}

/**
 * Busca un recurso reutilizable por UUID, etiqueta semántica, especie o arquetipo.
 */
export function findReusableAsset(memory, { kind = "characters", uuid = null, tag = null, species = null, archetype = null } = {}) {
  const pool = Object.values(memory?.[kind] || {});
  if (uuid) return pool.find((r) => r.uuid === uuid) || null;
  return (
    pool.find((r) => {
      if (species && r.data?.species !== species) return false;
      if (archetype && r.data?.archetype !== archetype) return false;
      if (tag && !(r.semanticTags || []).includes(String(tag).toLowerCase())) return false;
      return true;
    }) || null
  );
}

/**
 * Reutilización inteligente de personaje: CONSERVA identidad facial, proporciones,
 * especie, voz, UUID e `identityHash`, permitiendo nuevas emociones, acciones y vestuario justificado.
 */
export function reuseCharacterWithVariation(
  rootDir,
  memory,
  uuid,
  { projectSlug, emotionSet = [], newActions = [], alternateOutfit = null, outfitReason = "" } = {}
) {
  const rec = memory?.characters?.[uuid];
  if (!rec) throw new Error(`No existe personaje con UUID '${uuid}' en la memoria creativa.`);
  const base = structuredClone(rec.data);
  const variant = {
    ...base,
    // Identidad estrictamente preservada:
    uuid: base.uuid,
    identityHash: base.identityHash,
    species: base.species,
    facialStructure: structuredClone(base.facialStructure),
    bodyProportions: structuredClone(base.bodyProportions),
    voiceId: base.voiceId,
    // Variaciones permitidas:
    generationMethod: "asset_reuse_variation",
    reusedFromUuid: base.uuid,
    reuseReason: outfitReason || `Reutilización narrativa en ${projectSlug || "nuevo proyecto"}`,
    activeEmotions: emotionSet.length > 0 ? emotionSet : base.expressions,
    movementRepertoire: [...new Set([...(base.movementRepertoire || []), ...newActions])],
    ...(alternateOutfit && outfitReason
      ? {
          outfitVariant: alternateOutfit,
          outfitReason,
          palette: alternateOutfit.palette ? { ...base.palette, ...alternateOutfit.palette } : base.palette,
        }
      : {}),
  };

  rec.usageHistory.push({
    projectSlug: projectSlug || "unknown",
    usedAt: new Date().toISOString(),
    role: "reused_protagonist",
    variantNote: outfitReason || "preserved_identity_new_actions",
  });
  saveUniverseMemory(rootDir, memory);
  mirrorToAssetRegistry(rootDir, rec);
  return variant;
}

/**
 * Reutilización inteligente de mundo: CONSERVA arquitectura, UUID y `architectureHash`,
 * permitiendo nuevas zonas, iluminación, clima y puntos de cámara.
 */
export function reuseWorldWithVariation(
  rootDir,
  memory,
  uuid,
  { projectSlug, zoneId = "sanctum_vista", lightingMood = "noir_rim", weather = "fog", timeOfDay = "night", newProps = [], reason = "" } = {}
) {
  const rec = memory?.worlds?.[uuid];
  if (!rec) throw new Error(`No existe mundo con UUID '${uuid}' en la memoria creativa.`);
  const base = structuredClone(rec.data);
  const variant = {
    ...base,
    uuid: base.uuid,
    architectureHash: base.architectureHash,
    archetype: base.archetype,
    generationMethod: "asset_reuse_variation",
    reusedFromUuid: base.uuid,
    reuseReason: reason || `Nueva zona (${zoneId}) y clima (${weather}) en ${projectSlug || "nuevo proyecto"}`,
    activeZone: zoneId,
    weather,
    timeOfDay,
    lightingMood,
    atmosphere: weather === "rain" ? "rain" : weather === "snow" ? "snow" : weather === "dust" ? "dust" : weather === "zero_g_dust" ? "holo_data" : base.atmosphere,
    lighting: {
      ...base.lighting,
      ...(timeOfDay === "night"
        ? { hemiIntensity: 0.48, keyColor: "#93C5FD", keyIntensity: 1.15, rimColor: "#FACC15", rimIntensity: 1.05 }
        : timeOfDay === "golden"
          ? { hemiIntensity: 0.85, keyColor: "#FDE68A", keyIntensity: 2.0, rimColor: "#F97316", rimIntensity: 0.72 }
          : {}),
    },
    sky: timeOfDay === "night"
      ? { top: "#020617", mid: "#0F172A", horizon: "#1E3A8A", stars: true, clouds: false }
      : base.sky,
    props: [...(base.props || []), ...newProps],
  };

  rec.usageHistory.push({
    projectSlug: projectSlug || "unknown",
    usedAt: new Date().toISOString(),
    role: "reused_world",
    variantNote: `zone=${zoneId}, weather=${weather}, time=${timeOfDay}`,
  });
  saveUniverseMemory(rootDir, memory);
  mirrorToAssetRegistry(rootDir, rec);
  return variant;
}

export function getUniverseSummary(memory) {
  return {
    version: memory?.version || "creative-universe-10.0",
    charactersCount: Object.keys(memory?.characters || {}).length,
    worldsCount: Object.keys(memory?.worlds || {}).length,
    objectsCount: Object.keys(memory?.objects || {}).length,
    uniqueFaceSignatures: (memory?.diversityIndex?.faceSignatures || []).length,
    uniqueSilhouettes: (memory?.diversityIndex?.silhouetteTags || []).length,
    uniqueWorldArchetypes: (memory?.diversityIndex?.worldArchetypes || []).length,
  };
}
