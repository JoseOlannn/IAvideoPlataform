/**
 * IAvideoPlataform V5 — Resource Safety Guard & Low-RAM Policy.
 * Protege equipos con 8 GB de RAM (ej. Fedora 44 / Intel i7-1255U / Intel UHD)
 * contra OOM, saturación de disco y temporales huérfanos sin sacrificar calidad.
 * Costo: $0.00 · 100% local.
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";

function readLinuxMeminfo() {
  if (process.platform !== "linux" || !fs.existsSync("/proc/meminfo")) return null;
  try {
    const raw = fs.readFileSync("/proc/meminfo", "utf8");
    const parseKb = (key) => {
      const m = raw.match(new RegExp(`^${key}:\\s+(\\d+)\\s+kB`, "m"));
      return m ? Number(m[1]) : 0;
    };
    const memTotalKb = parseKb("MemTotal");
    const memAvailKb = parseKb("MemAvailable") || parseKb("MemFree");
    const swapTotalKb = parseKb("SwapTotal");
    const swapFreeKb = parseKb("SwapFree");
    return {
      totalRamGb: Number((memTotalKb / (1024 * 1024)).toFixed(2)),
      freeRamMb: Math.round(memAvailKb / 1024),
      swapTotalGb: Number((swapTotalKb / (1024 * 1024)).toFixed(2)),
      swapFreeMb: Math.round(swapFreeKb / 1024),
    };
  } catch {
    return null;
  }
}

export function getHostResources(targetDir = process.cwd()) {
  const linux = readLinuxMeminfo();
  const totalRamGb = linux ? linux.totalRamGb : Number((os.totalmem() / 1024 ** 3).toFixed(2));
  const freeRamMb = linux ? linux.freeRamMb : Math.round(os.freemem() / 1024 ** 2);
  let freeDiskGb = null;
  try {
    if (typeof fs.statfsSync === "function") {
      const st = fs.statfsSync(targetDir);
      freeDiskGb = Number(((Number(st.bavail) * Number(st.bsize)) / 1024 ** 3).toFixed(2));
    }
  } catch {
    freeDiskGb = null;
  }

  return {
    platform: process.platform,
    arch: process.arch,
    cpus: os.cpus()?.length || 1,
    totalRamGb,
    freeRamMb,
    swapTotalGb: linux ? linux.swapTotalGb : null,
    swapFreeMb: linux ? linux.swapFreeMb : null,
    freeDiskGb,
  };
}

export function evaluateRenderResourceSafety({
  totalRamGb = 8,
  freeRamMb = 4096,
  freeDiskGb = 10,
  requestedConcurrency = 1,
} = {}) {
  const warnings = [];
  const blockers = [];
  const lowRamHost = Number(totalRamGb) <= 10;

  if (Number(freeRamMb) < 900) {
    blockers.push(`RAM disponible crítica (${freeRamMb} MB < 900 MB mínimos para Chromium/SwiftShader).`);
  } else if (lowRamHost || Number(freeRamMb) < 2500) {
    warnings.push(
      `Perfil bajo consumo activo (total=${totalRamGb} GB, libre=${freeRamMb} MB): concurrencia limitada a 1 y pestanas=1.`
    );
  }

  if (freeDiskGb !== null && Number.isFinite(Number(freeDiskGb))) {
    if (Number(freeDiskGb) < 0.5) {
      blockers.push(`Espacio libre en disco crítico (${freeDiskGb} GB < 0.5 GB).`);
    } else if (Number(freeDiskGb) < 2.0) {
      warnings.push(`Espacio libre en disco ajustado (${freeDiskGb} GB < 2.0 GB recomendados).`);
    }
  }

  const safeConcurrency =
    lowRamHost || Number(freeRamMb) < 3500 ? 1 : Math.max(1, Math.min(2, Number(requestedConcurrency) || 1));
  const safePestanas = lowRamHost || Number(freeRamMb) < 3500 ? 1 : 2;
  const status = blockers.length > 0 ? "BLOCKED" : warnings.length > 0 ? "READY WITH WARNINGS" : "READY";

  return {
    status,
    canRender: blockers.length === 0,
    lowRamHost,
    safeConcurrency,
    safePestanas,
    recommendedGl: "swiftshader",
    warnings,
    blockers,
  };
}

/**
 * Limpia únicamente carpetas temporales antiguas de Remotion/Chromium en `os.tmpdir()`.
 * Nunca toca `public/proyectos/`, `assets/` ni renders históricos.
 */
export function cleanupStaleRemotionTemp({ maxAgeHours = 6 } = {}) {
  const tmp = os.tmpdir();
  const cutoff = Date.now() - Math.max(1, maxAgeHours) * 3600 * 1000;
  let removed = 0;
  try {
    for (const name of fs.readdirSync(tmp)) {
      if (!/^(remotion-|puppeteer_dev_chrome_profile-|motion3d-)/i.test(name)) continue;
      const full = path.join(tmp, name);
      try {
        const st = fs.statSync(full);
        if (st.mtimeMs < cutoff) {
          fs.rmSync(full, { recursive: true, force: true });
          removed += 1;
        }
      } catch {
        // Ignorar archivos bloqueados por procesos activos
      }
    }
  } catch {
    // Ignorar error de lectura de tmpdir
  }
  return { tmpDir: tmp, removedEntries: removed };
}
