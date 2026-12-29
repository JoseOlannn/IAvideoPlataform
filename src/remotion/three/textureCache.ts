import * as THREE from "three";

const MAX_CACHE_ENTRIES = 64;

type CacheEntry = {
  tex: THREE.CanvasTexture;
  lastUsed: number;
};

const textureCache = new Map<string, CacheEntry>();
let cacheHits = 0;
let cacheMisses = 0;
let tick = 0;

/**
 * Caché LRU determinista para `THREE.CanvasTexture`.
 * Evita recrear y descartar texturas procedurales idénticas entre cortes de escena.
 */
export function getCachedCanvasTexture(
  key: string,
  w: number,
  h: number,
  paint: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  repeat = false
): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  tick += 1;

  const existing = textureCache.get(key);
  if (existing) {
    existing.lastUsed = tick;
    cacheHits += 1;
    return existing.tex;
  }

  cacheMisses += 1;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (ctx) paint(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  tex.needsUpdate = true;

  if (textureCache.size >= MAX_CACHE_ENTRIES) {
    let oldestKey = "";
    let oldestTick = Infinity;
    for (const [k, entry] of textureCache.entries()) {
      if (entry.lastUsed < oldestTick) {
        oldestTick = entry.lastUsed;
        oldestKey = k;
      }
    }
    if (oldestKey) {
      textureCache.get(oldestKey)?.tex.dispose();
      textureCache.delete(oldestKey);
    }
  }

  textureCache.set(key, { tex, lastUsed: tick });
  return tex;
}

export function getTextureCacheStats() {
  return {
    size: textureCache.size,
    maxEntries: MAX_CACHE_ENTRIES,
    hits: cacheHits,
    misses: cacheMisses,
  };
}
