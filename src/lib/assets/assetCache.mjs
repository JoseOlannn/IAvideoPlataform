/**
 * IAvideoPlataform 7.0 — Local Asset Cache with SHA-256 provenance & reuse counter.
 * Costo $0.00, 100% local en `public/proyectos/_asset_cache/manifest.json`.
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_CACHE_DIR = path.resolve(__dirname, "../../../public/proyectos/_asset_cache");

export function computeAssetKeyHash(payload) {
  const raw = typeof payload === "string" ? payload : JSON.stringify(payload);
  return crypto.createHash("sha256").update(raw).digest("hex");
}

function getManifestPath(cacheDir = DEFAULT_CACHE_DIR) {
  return path.join(cacheDir, "manifest.json");
}

function readManifest(cacheDir = DEFAULT_CACHE_DIR) {
  const mp = getManifestPath(cacheDir);
  if (!fs.existsSync(mp)) {
    return { version: "asset-cache-7.0", entries: {} };
  }
  try {
    return JSON.parse(fs.readFileSync(mp, "utf8"));
  } catch {
    return { version: "asset-cache-7.0", entries: {} };
  }
}

function writeManifest(manifest, cacheDir = DEFAULT_CACHE_DIR) {
  fs.mkdirSync(cacheDir, { recursive: true });
  fs.writeFileSync(getManifestPath(cacheDir), JSON.stringify(manifest, null, 2), "utf8");
}

export function lookupCachedAsset(keyHash, cacheDir = DEFAULT_CACHE_DIR) {
  const manifest = readManifest(cacheDir);
  const entry = manifest.entries?.[keyHash];
  if (!entry) return null;
  entry.hits = Number(entry.hits || 0) + 1;
  entry.lastUsedAt = new Date().toISOString();
  writeManifest(manifest, cacheDir);
  return entry;
}

export function registerCachedAsset({
  keyHash,
  domain,
  provider,
  generationType = "procedural",
  license = "Original-Local",
  localPath = "",
  attribution = "",
  costUsd = 0,
  cacheDir = DEFAULT_CACHE_DIR,
}) {
  const manifest = readManifest(cacheDir);
  const hash = keyHash || computeAssetKeyHash({ domain, provider, localPath });
  const entry = {
    hash,
    domain,
    provider,
    generationType,
    license,
    localPath,
    attribution,
    costUsd: Number(costUsd || 0),
    hits: 0,
    createdAt: new Date().toISOString(),
    lastUsedAt: new Date().toISOString(),
  };
  manifest.entries[hash] = entry;
  writeManifest(manifest, cacheDir);
  return entry;
}

export function getAssetCacheStats(cacheDir = DEFAULT_CACHE_DIR) {
  const manifest = readManifest(cacheDir);
  const list = Object.values(manifest.entries || {});
  return {
    totalAssets: list.length,
    totalHits: list.reduce((acc, e) => acc + Number(e.hits || 0), 0),
    totalCostUsd: Number(list.reduce((acc, e) => acc + Number(e.costUsd || 0), 0).toFixed(4)),
  };
}
