import * as THREE from "three";

/**
 * IAvideoPlataform v11.0 — Librería PBR Procedural Universal (Capa 2).
 * - Mapas 512×512 (`albedo`, `roughnessMap`, `bumpMap`) en caché LRU (`<= 36` entradas).
 * - 100% determinista (sin reloj del sistema ni aleatoriedad no determinista).
 * - Costo: $0.00 · Seguro para CPU sin VRAM dedicada.
 */

export type PbrMaterialKind =
  | "stone_masonry"
  | "weathered_wood"
  | "brushed_metal"
  | "fabric_weave"
  | "skin_micro"
  | "wet_asphalt"
  | "earth_terrain"
  | "ceramic_plaster";

export type PbrMapTriplet = {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
};

const MAX_CACHE_ENTRIES = 36;
const TEX_SIZE = 512;
const lruCache = new Map<string, PbrMapTriplet>();

function hashSeed(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h || 1337;
}

function makeDeterministicRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeCanvas(
  size: number,
  paint: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  isColor: boolean,
  repeat: [number, number] = [2, 2]
): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  if (ctx) paint(ctx, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function disposeTriplet(t: PbrMapTriplet) {
  t.map.dispose();
  t.roughnessMap.dispose();
  t.bumpMap.dispose();
}

export function getPbrCacheSize(): number {
  return lruCache.size;
}

export function clearPbrCache(): void {
  for (const entry of lruCache.values()) disposeTriplet(entry);
  lruCache.clear();
}

function buildTriplet(kind: PbrMaterialKind, baseHex: string, accentHex: string): PbrMapTriplet {
  const rng = makeDeterministicRng(hashSeed(`${kind}|${baseHex}|${accentHex}`));
  const sz = kind === "skin_micro" || kind === "fabric_weave" ? 256 : TEX_SIZE;
  const repeat: [number, number] =
    kind === "skin_micro" ? [1, 1] : kind === "fabric_weave" ? [2, 2] : [2, 2];

  const map = makeCanvas(
    sz,
    (ctx, w, h) => {
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, w, h);

      if (kind === "stone_masonry") {
        const rows = 8;
        const rh = h / rows;
        for (let r = 0; r < rows; r += 1) {
          const y = r * rh;
          const off = (r % 2) * (w / 8);
          for (let c = -1; c < 5; c += 1) {
            const x = c * (w / 4) + off;
            const shade = 0.84 + rng() * 0.28;
            ctx.fillStyle = shade > 1 ? "rgba(255,248,236,0.14)" : "rgba(20,16,12,0.16)";
            ctx.fillRect(x + 3, y + 3, w / 4 - 6, rh - 6);
          }
          ctx.fillStyle = "rgba(18,14,10,0.34)";
          ctx.fillRect(0, y, w, 3);
        }
        for (let i = 0; i < 900; i += 1) {
          ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.06)" : "rgba(10,10,12,0.09)";
          ctx.fillRect(rng() * w, rng() * h, 2 + rng() * 5, 2 + rng() * 4);
        }
      } else if (kind === "weathered_wood") {
        const planks = 8;
        const pw = w / planks;
        for (let p = 0; p < planks; p += 1) {
          ctx.fillStyle = p % 2 === 0 ? "rgba(255,235,205,0.07)" : "rgba(20,10,4,0.12)";
          ctx.fillRect(p * pw, 0, pw - 2, h);
          ctx.fillStyle = "rgba(15,8,2,0.42)";
          ctx.fillRect((p + 1) * pw - 2, 0, 2, h);
        }
        for (let i = 0; i < 240; i += 1) {
          ctx.fillStyle = i % 2 === 0 ? "rgba(40,18,6,0.14)" : "rgba(255,220,180,0.06)";
          ctx.fillRect(rng() * w, 0, 1 + rng() * 2, h);
        }
      } else if (kind === "brushed_metal") {
        for (let y = 0; y < h; y += 2) {
          const v = 0.04 + rng() * 0.08;
          ctx.fillStyle = y % 4 === 0 ? `rgba(255,255,255,${v})` : `rgba(10,15,28,${v})`;
          ctx.fillRect(0, y, w, 1);
        }
        ctx.strokeStyle = "rgba(15,23,42,0.28)";
        ctx.lineWidth = 2;
        ctx.strokeRect(4, 4, w - 8, h - 8);
        ctx.fillStyle = accentHex;
        ctx.globalAlpha = 0.16;
        ctx.fillRect(0, h - 14, w, 6);
        ctx.globalAlpha = 1;
      } else if (kind === "fabric_weave") {
        for (let y = 0; y < h; y += 4) {
          ctx.fillStyle = y % 8 === 0 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.07)";
          ctx.fillRect(0, y, w, 2);
        }
        for (let x = 0; x < w; x += 6) {
          ctx.fillStyle = x % 12 === 0 ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.04)";
          ctx.fillRect(x, 0, 2, h);
        }
        // Micro-pliegues suaves de tela
        for (let i = 0; i < 6; i += 1) {
          const y0 = (i / 6) * h;
          const g = ctx.createLinearGradient(0, y0, 0, y0 + 28);
          g.addColorStop(0, "rgba(0,0,0,0)");
          g.addColorStop(0.5, "rgba(0,0,0,0.08)");
          g.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = g;
          ctx.fillRect(0, y0, w, 28);
        }
      } else if (kind === "wet_asphalt") {
        for (let i = 0; i < 1600; i += 1) {
          const bright = rng() > 0.55;
          ctx.fillStyle = bright ? "rgba(226,232,240,0.07)" : "rgba(2,6,23,0.16)";
          ctx.fillRect(rng() * w, rng() * h, 2 + rng() * 4, 2 + rng() * 4);
        }
        for (let i = 0; i < 5; i += 1) {
          const px = rng() * w;
          const py = rng() * h;
          const pr = 40 + rng() * 70;
          const g = ctx.createRadialGradient(px, py, 6, px, py, pr);
          g.addColorStop(0, "rgba(15,23,42,0.34)");
          g.addColorStop(1, "rgba(15,23,42,0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(px, py, pr, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (kind === "earth_terrain") {
        for (let i = 0; i < 1100; i += 1) {
          ctx.fillStyle = i % 3 === 0 ? "rgba(255,245,220,0.06)" : "rgba(20,16,12,0.12)";
          ctx.fillRect(rng() * w, rng() * h, 4 + rng() * 14, 3 + rng() * 10);
        }
      } else if (kind === "skin_micro") {
        for (let i = 0; i < 360; i += 1) {
          ctx.fillStyle = i % 2 === 0 ? "rgba(255,238,224,0.05)" : "rgba(120,62,40,0.05)";
          ctx.fillRect(rng() * w, rng() * h, 3, 3);
        }
      } else {
        // ceramic_plaster
        for (let i = 0; i < 650; i += 1) {
          ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.05)" : "rgba(30,24,20,0.06)";
          ctx.fillRect(rng() * w, rng() * h, 6 + rng() * 16, 6 + rng() * 12);
        }
      }
    },
    true,
    repeat
  );

  const roughnessMap = makeCanvas(
    sz,
    (ctx, w, h) => {
      const baseGray =
        kind === "brushed_metal"
          ? "#585858"
          : kind === "wet_asphalt"
            ? "#8E8E8E"
            : kind === "skin_micro"
              ? "#BEBEBE"
              : kind === "fabric_weave"
                ? "#D6D6D6"
                : "#B4B4B4";
      ctx.fillStyle = baseGray;
      ctx.fillRect(0, 0, w, h);
      const count = kind === "wet_asphalt" ? 18 : 420;
      for (let i = 0; i < count; i += 1) {
        if (kind === "wet_asphalt") {
          const px = rng() * w;
          const py = rng() * h;
          const pr = 28 + rng() * 68;
          const g = ctx.createRadialGradient(px, py, 4, px, py, pr);
          g.addColorStop(0, "rgba(28,28,28,0.88)"); // charco brillante
          g.addColorStop(1, "rgba(140,140,140,0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(px, py, pr, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const v = 90 + Math.floor(rng() * 120);
          ctx.fillStyle = `rgba(${v},${v},${v},0.18)`;
          ctx.fillRect(rng() * w, rng() * h, 6 + rng() * 20, 4 + rng() * 16);
        }
      }
    },
    false,
    repeat
  );

  const bumpMap = makeCanvas(
    sz,
    (ctx, w, h) => {
      ctx.fillStyle = "#808080";
      ctx.fillRect(0, 0, w, h);
      if (kind === "stone_masonry") {
        const rows = 8;
        const rh = h / rows;
        ctx.fillStyle = "#2E2E2E";
        for (let r = 0; r < rows; r += 1) {
          ctx.fillRect(0, r * rh, w, 4);
          const off = (r % 2) * (w / 8);
          for (let c = 0; c < 4; c += 1) ctx.fillRect(c * (w / 4) + off, r * rh, 4, rh);
        }
      } else if (kind === "weathered_wood") {
        for (let i = 0; i < 320; i += 1) {
          const v = 70 + Math.floor(rng() * 110);
          ctx.fillStyle = `rgb(${v},${v},${v})`;
          ctx.fillRect(rng() * w, 0, 2, h);
        }
      } else if (kind === "fabric_weave") {
        for (let y = 0; y < h; y += 4) {
          ctx.fillStyle = y % 8 === 0 ? "#A8A8A8" : "#585858";
          ctx.fillRect(0, y, w, 2);
        }
      } else {
        for (let i = 0; i < 550; i += 1) {
          const v = 80 + Math.floor(rng() * 96);
          ctx.fillStyle = `rgba(${v},${v},${v},0.28)`;
          ctx.fillRect(rng() * w, rng() * h, 3 + rng() * 6, 3 + rng() * 6);
        }
      }
    },
    false,
    repeat
  );

  return { map, roughnessMap, bumpMap };
}

/**
 * Obtiene mapas PBR (`map`, `roughnessMap`, `bumpMap`) cacheados en LRU.
 * Retorna `null` de forma segura en SSR sin `document`.
 */
export function getUniversalPbrMaps(
  kind: PbrMaterialKind,
  baseHex: string,
  accentHex = "#94A3B8"
): PbrMapTriplet | null {
  if (typeof document === "undefined") return null;
  const key = `${kind}|${baseHex.toLowerCase()}|${accentHex.toLowerCase()}`;
  const hit = lruCache.get(key);
  if (hit) {
    lruCache.delete(key);
    lruCache.set(key, hit);
    return hit;
  }
  const built = buildTriplet(kind, baseHex, accentHex);
  lruCache.set(key, built);
  if (lruCache.size > MAX_CACHE_ENTRIES) {
    const oldestKey = lruCache.keys().next().value;
    if (oldestKey) {
      const oldest = lruCache.get(oldestKey);
      if (oldest) disposeTriplet(oldest);
      lruCache.delete(oldestKey);
    }
  }
  return built;
}
