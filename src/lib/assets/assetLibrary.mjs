/**
 * IAvideoPlataform v10.0 — AI Reusable Asset Library (`assets/library/`).
 * Almacena y consulta personajes, escenarios y props/sujetos 3D reutilizables
 * con búsqueda semántica determinista, linaje (`parentAssetId`), conteo de uso,
 * paleta 60-30-10, `blueprint.json`, `preview.png` y colliders AABB.
 * Costo: $0.00 · 100% local.
 */

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

export const DEFAULT_ASSET_LIBRARY_ROOT = path.resolve(process.cwd(), "assets", "library");

const TYPE_TO_DIR = {
  character: "characters",
  world: "worlds",
  prop_subject: "props",
};

function tokenize(text) {
  return String(text || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s_]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3);
}

export function loadAssetCatalog(libraryRoot = DEFAULT_ASSET_LIBRARY_ROOT) {
  const catalogPath = path.join(libraryRoot, "catalog.json");
  if (!fs.existsSync(catalogPath)) {
    return {
      version: "asset-library-10.0",
      updatedAt: new Date().toISOString(),
      assets: [],
    };
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(catalogPath, "utf8"));
    return {
      version: parsed.version || "asset-library-10.0",
      updatedAt: parsed.updatedAt || new Date().toISOString(),
      assets: Array.isArray(parsed.assets) ? parsed.assets : [],
    };
  } catch {
    return { version: "asset-library-10.0", updatedAt: new Date().toISOString(), assets: [] };
  }
}

export function saveAssetCatalog(catalog, libraryRoot = DEFAULT_ASSET_LIBRARY_ROOT) {
  fs.mkdirSync(libraryRoot, { recursive: true });
  catalog.updatedAt = new Date().toISOString();
  const catalogPath = path.join(libraryRoot, "catalog.json");
  fs.writeFileSync(catalogPath, JSON.stringify(catalog, null, 2), "utf8");
  return catalogPath;
}

/**
 * Calcula similitud semántica determinista [0..1] entre una consulta y un asset catalogado.
 */
export function scoreAssetSimilarity(entry, query = {}) {
  if (!entry || (query.type && entry.type !== query.type)) return 0;
  const qTags = new Set((query.tags || []).flatMap((t) => tokenize(t)));
  for (const t of tokenize(query.topic || "")) qTags.add(t);
  const eTags = new Set((entry.tags || []).flatMap((t) => tokenize(t)));
  for (const t of tokenize(entry.name || "")) eTags.add(t);
  for (const t of tokenize(entry.createdFromTopic || "")) eTags.add(t);

  if (qTags.size === 0 || eTags.size === 0) return 0;
  let hits = 0;
  for (const qt of qTags) {
    if (eTags.has(qt)) hits += 1;
  }
  const tagOverlap = hits / Math.max(1, Math.min(qTags.size, 4));
  const eraBonus = query.era && entry.era && query.era === entry.era ? 0.22 : 0;
  const styleBonus = query.style && entry.style && query.style === entry.style ? 0.08 : 0;
  return Number(Math.min(1, tagOverlap * 0.78 + eraBonus + styleBonus).toFixed(3));
}

export function searchAssetLibrary(query = {}, libraryRoot = DEFAULT_ASSET_LIBRARY_ROOT) {
  const catalog = loadAssetCatalog(libraryRoot);
  return catalog.assets
    .map((entry) => ({ entry, score: scoreAssetSimilarity(entry, query) }))
    .filter((r) => r.score > 0.15)
    .sort((a, b) => b.score - a.score);
}

/**
 * Guarda un asset (`character` | `world` | `prop_subject`) con `blueprint.json` + `preview.png`
 * en `assets/library/` y actualiza `catalog.json`.
 */
export function saveAssetToLibrary(entry, blueprint, libraryRoot = DEFAULT_ASSET_LIBRARY_ROOT) {
  const folder = TYPE_TO_DIR[entry.type] || "props";
  const safeId = String(entry.id || `asset_${Date.now()}`).replace(/[^a-z0-9_-]/gi, "_");
  const assetDir = path.join(libraryRoot, folder, safeId);
  fs.mkdirSync(assetDir, { recursive: true });

  const bpAbs = path.join(assetDir, "blueprint.json");
  const prevAbs = path.join(assetDir, "preview.png");
  fs.writeFileSync(bpAbs, JSON.stringify(blueprint, null, 2), "utf8");

  // Generar miniatura preview.png real via Python/Pillow ($0.00)
  const pyScript = path.resolve(process.cwd(), "scripts", "render_asset_preview.py");
  if (fs.existsSync(pyScript)) {
    spawnSync("python", [pyScript, "--blueprint", bpAbs, "--out", prevAbs], {
      cwd: process.cwd(),
      stdio: "ignore",
      windowsHide: true,
    });
  }

  const bpRel = path.relative(process.cwd(), bpAbs).replace(/\\/g, "/");
  const prevRel = fs.existsSync(prevAbs)
    ? path.relative(process.cwd(), prevAbs).replace(/\\/g, "/")
    : null;

  const catalog = loadAssetCatalog(libraryRoot);
  const existingIdx = catalog.assets.findIndex((a) => a.id === safeId);
  const record = {
    id: safeId,
    type: entry.type,
    name: entry.name || safeId,
    tags: [...new Set((entry.tags || []).map((t) => String(t).toLowerCase()))],
    era: entry.era || "universal",
    style: entry.style || "editorial_3d",
    palette: entry.palette || { bg60: "#0F172A", mid30: "#334155", accent10: "#F59E0B" },
    usageCount: existingIdx >= 0 ? Number(catalog.assets[existingIdx].usageCount || 1) : Number(entry.usageCount || 1),
    createdFromTopic: entry.createdFromTopic || "",
    parentAssetId: entry.parentAssetId || null,
    thumbnailPath: prevRel,
    blueprintPath: bpRel,
    colliders: Array.isArray(entry.colliders) ? entry.colliders : Array.isArray(blueprint?.colliders) ? blueprint.colliders : [],
    updatedAt: new Date().toISOString(),
  };

  if (existingIdx >= 0) catalog.assets[existingIdx] = record;
  else catalog.assets.push(record);
  saveAssetCatalog(catalog, libraryRoot);
  return record;
}

export function incrementAssetUsage(assetId, projectSlug = "", libraryRoot = DEFAULT_ASSET_LIBRARY_ROOT) {
  const catalog = loadAssetCatalog(libraryRoot);
  const entry = catalog.assets.find((a) => a.id === assetId);
  if (!entry) return null;
  entry.usageCount = Number(entry.usageCount || 0) + 1;
  if (!Array.isArray(entry.usedInProjects)) entry.usedInProjects = [];
  if (projectSlug && !entry.usedInProjects.includes(projectSlug)) {
    entry.usedInProjects.push(projectSlug);
  }
  entry.updatedAt = new Date().toISOString();
  saveAssetCatalog(catalog, libraryRoot);
  return entry;
}

export function loadAssetBlueprint(entry) {
  if (!entry?.blueprintPath) return null;
  const abs = path.resolve(process.cwd(), entry.blueprintPath);
  if (!fs.existsSync(abs)) return null;
  return JSON.parse(fs.readFileSync(abs, "utf8"));
}
