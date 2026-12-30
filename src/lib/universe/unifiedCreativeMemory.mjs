/**
 * IAvideoPlataform — Unified Creative Memory Facade.
 * Implementa el flujo único:
 *   SEARCH → REUSE → ADAPT → GENERATE → REGISTER → VALIDATE
 * Unifica `public/creative_universe/` (`creativeUniverseMemory.mjs`) y
 * `assets/library/` (`assetLibrary.mjs`) sin duplicar almacenamiento ni romper
 * compatibilidad con proyectos o pruebas existentes.
 *
 * Costo: $0.00 · 100% local · Sin IA neuronal fingida.
 */

import fs from "node:fs";
import path from "node:path";
import {
  DEFAULT_ASSET_LIBRARY_ROOT,
  loadAssetCatalog,
  searchAssetLibrary,
} from "../assets/assetLibrary.mjs";
import {
  DEFAULT_UNIVERSE_ROOT,
  loadUniverseMemory,
} from "./creativeUniverseMemory.mjs";
import { validateGlbBinary } from "./glbBuilder.mjs";

function normTokens(text) {
  return String(text || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s_]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3);
}

/**
 * 1. SEARCH: consulta ambos almacenes persistentes devolviendo coincidencias unificadas.
 */
export function searchUnifiedCreativeMemory({
  kind = "character",
  query = "",
  tags = [],
  era = "",
  universeRoot = DEFAULT_UNIVERSE_ROOT,
  libraryRoot = DEFAULT_ASSET_LIBRARY_ROOT,
} = {}) {
  const qTokens = new Set([...normTokens(query), ...tags.flatMap((t) => normTokens(t))]);
  const memory = loadUniverseMemory(universeRoot);
  const bucketName = kind === "world" ? "worlds" : kind === "object" || kind === "prop_subject" ? "objects" : "characters";
  const results = [];

  for (const [uuid, rec] of Object.entries(memory[bucketName] || {})) {
    const recTokens = new Set([
      ...normTokens(rec.name),
      ...normTokens(rec.description),
      ...(rec.semanticTags || []).flatMap((t) => normTokens(t)),
    ]);
    let hits = 0;
    for (const qt of qTokens) if (recTokens.has(qt)) hits += 1;
    const score = qTokens.size > 0 ? Math.min(1, hits / Math.max(1, Math.min(qTokens.size, 4))) : 0;
    if (score >= 0.25) {
      results.push({
        source: "creative_universe",
        id: uuid,
        uuid,
        kind,
        name: rec.name,
        score: Number(score.toFixed(3)),
        identityHash: rec.contentHash,
        glbPath: rec.originalFiles?.glb ? path.join(universeRoot, rec.originalFiles.glb) : null,
        specPath: rec.originalFiles?.spec ? path.join(universeRoot, rec.originalFiles.spec) : null,
        usageCount: Array.isArray(rec.usageHistory) ? rec.usageHistory.length : 1,
      });
    }
  }

  const libType = kind === "world" ? "world" : kind === "object" ? "prop_subject" : kind;
  const libMatches = searchAssetLibrary({ type: libType, tags, era, topic: query }, libraryRoot);
  for (const m of libMatches) {
    results.push({
      source: "asset_library",
      id: m.entry.id,
      uuid: m.entry.id,
      kind: libType,
      name: m.entry.name,
      score: m.score,
      identityHash: null,
      glbPath: null,
      specPath: m.entry.blueprintPath ? path.resolve(process.cwd(), m.entry.blueprintPath) : null,
      usageCount: Number(m.entry.usageCount || 1),
    });
  }

  return results.sort((a, b) => b.score - a.score);
}

/**
 * Ejecuta la decisión explícita de ciclo de vida:
 * `SEARCH → REUSE → ADAPT → GENERATE → REGISTER → VALIDATE`.
 */
export function resolveAssetLifecycle({
  kind = "character",
  query = "",
  tags = [],
  era = "",
  explicitReuseUuid = null,
  universeRoot = DEFAULT_UNIVERSE_ROOT,
  libraryRoot = DEFAULT_ASSET_LIBRARY_ROOT,
} = {}) {
  const hits = searchUnifiedCreativeMemory({ kind, query, tags, era, universeRoot, libraryRoot });
  const forced = explicitReuseUuid ? hits.find((h) => h.uuid === explicitReuseUuid || h.id === explicitReuseUuid) : null;
  const top = forced || hits[0] || null;

  let decision = "GENERATE";
  if (forced || (top && top.score >= 0.78)) decision = "REUSE";
  else if (top && top.score >= 0.5) decision = "ADAPT";

  const trace = [
    { step: "SEARCH", found: hits.length, topScore: top?.score ?? 0 },
    { step: decision, targetId: top?.id ?? null, source: top?.source ?? "none" },
  ];

  // 6. VALIDATE: si existe un GLB real, verificar su binario
  let validation = { valid: true, source: "deferred_until_generate" };
  if (decision === "REUSE" && top?.glbPath && fs.existsSync(top.glbPath)) {
    validation = validateGlbBinary(top.glbPath);
    trace.push({ step: "VALIDATE", valid: validation.valid, vertices: validation.vertexCount || 0 });
  }

  return {
    decision,
    match: top,
    hitsCount: hits.length,
    validation,
    trace,
  };
}

/**
 * Resumen consolidado de ambos almacenes persistentes.
 */
export function getUnifiedMemorySummary({
  universeRoot = DEFAULT_UNIVERSE_ROOT,
  libraryRoot = DEFAULT_ASSET_LIBRARY_ROOT,
} = {}) {
  const mem = loadUniverseMemory(universeRoot);
  const lib = loadAssetCatalog(libraryRoot);
  return {
    creativeUniverse: {
      characters: Object.keys(mem.characters || {}).length,
      worlds: Object.keys(mem.worlds || {}).length,
      objects: Object.keys(mem.objects || {}).length,
      registryPath: path.relative(process.cwd(), path.join(universeRoot, "universe_registry.json")).replace(/\\/g, "/"),
    },
    assetLibrary: {
      total: (lib.assets || []).length,
      catalogPath: path.relative(process.cwd(), path.join(libraryRoot, "catalog.json")).replace(/\\/g, "/"),
    },
    totalTrackedAssets:
      Object.keys(mem.characters || {}).length +
      Object.keys(mem.worlds || {}).length +
      Object.keys(mem.objects || {}).length +
      (lib.assets || []).length,
  };
}
