#!/usr/bin/env node
/**
 * IAvideoPlataform V5 — Environment & Reproducibility Doctor (`npm run doctor`).
 * Verifica Node, paquetes críticos, Python + módulos, FFmpeg/FFprobe, Chromium/Remotion,
 * catálogo de assets, hashes SHA-256 (asset-manifest.json), kit `taller-3d`, RAM/Swap/disco,
 * permisos de escritura y presencia de `.env.example`/`.env.local` (NUNCA imprime secretos).
 *
 * Salida estricta: READY | READY WITH WARNINGS | BLOCKED (exit 1 solo en BLOCKED).
 * Costo: $0.00 · 100% local.
 */

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { verifyAssetManifest } from "./assetManifest.mjs";
import { checkMotion3DEnvironment, findFfmpegBinary, resolvePythonBin } from "./motion3dBridge.mjs";
import { evaluateRenderResourceSafety, getHostResources } from "./resourceGuard.mjs";

const REQUIRED_NODE_PACKAGES = ["next", "remotion", "three", "@remotion/three", "@react-three/fiber"];
const REQUIRED_PY_MODULES = [
  { mod: "edge_tts", pkg: "edge-tts" },
  { mod: "numpy", pkg: "numpy" },
  { mod: "PIL", pkg: "Pillow" },
  { mod: "mutagen", pkg: "mutagen" },
];

function findFfprobeBinary() {
  const base = path.resolve(process.cwd(), "node_modules", "@remotion");
  if (fs.existsSync(base)) {
    for (const entry of fs.readdirSync(base)) {
      if (!entry.startsWith("compositor-")) continue;
      for (const name of ["ffprobe", "ffprobe.exe"]) {
        const candidate = path.join(base, entry, name);
        if (fs.existsSync(candidate)) return candidate;
      }
    }
  }
  return "ffprobe";
}

function checkWritableDir(absDir) {
  try {
    fs.mkdirSync(absDir, { recursive: true });
    const probe = path.join(absDir, `.doctor_probe_${process.pid}`);
    fs.writeFileSync(probe, "ok", "utf8");
    fs.unlinkSync(probe);
    return true;
  } catch {
    return false;
  }
}

export function runDoctor(options = {}) {
  const rootDir = options.rootDir || process.cwd();
  const checks = [];
  const add = (id, status, detail, remediation = null) => {
    checks.push({ id, status, detail, ...(remediation ? { remediation } : {}) });
  };

  // 1. Node.js
  const nodeMajor = Number(String(process.versions.node || "0").split(".")[0]);
  add(
    "node_version",
    nodeMajor >= 20 ? "READY" : "BLOCKED",
    `Node.js v${process.versions.node}`,
    nodeMajor >= 20 ? null : "Instala Node.js >= 20 LTS."
  );

  // 2. Dependencias Node críticas
  const missingPkgs = REQUIRED_NODE_PACKAGES.filter(
    (pkg) => !fs.existsSync(path.join(rootDir, "node_modules", ...pkg.split("/"), "package.json"))
  );
  add(
    "node_packages",
    missingPkgs.length === 0 ? "READY" : "BLOCKED",
    missingPkgs.length === 0 ? `${REQUIRED_NODE_PACKAGES.length}/${REQUIRED_NODE_PACKAGES.length} paquetes presentes` : `Faltan: ${missingPkgs.join(", ")}`,
    missingPkgs.length === 0 ? null : "Ejecuta `npm ci` (o `npm install`)."
  );

  // 3. Python + módulos requeridos
  const pyBin = options.pythonBin || resolvePythonBin();
  const pyAvailable = options.pythonAvailable !== undefined
    ? Boolean(options.pythonAvailable)
    : spawnSync(pyBin, ["--version"], { encoding: "utf8", windowsHide: true }).status === 0;
  if (!pyAvailable) {
    add("python_runtime", "BLOCKED", `No se encontró ${pyBin}`, "Instala Python 3 (`sudo dnf install python3 python3-pip` en Fedora).");
  } else {
    const pyVer = options.pythonVersion || (spawnSync(pyBin, ["--version"], { encoding: "utf8", windowsHide: true }).stdout || spawnSync(pyBin, ["--version"], { encoding: "utf8", windowsHide: true }).stderr || "").trim();
    add("python_runtime", "READY", `${pyBin} (${pyVer})`);
    const missingMods = [];
    if (options.pythonModulesOk === undefined) {
      for (const m of REQUIRED_PY_MODULES) {
        const res = spawnSync(pyBin, ["-c", `import ${m.mod}`], { stdio: "ignore", windowsHide: true });
        if (res.status !== 0) missingMods.push(m.pkg);
      }
    }
    add(
      "python_packages",
      missingMods.length === 0 ? "READY" : "BLOCKED",
      missingMods.length === 0 ? `${REQUIRED_PY_MODULES.length}/${REQUIRED_PY_MODULES.length} módulos instalados` : `Faltan: ${missingMods.join(", ")}`,
      missingMods.length === 0 ? null : `Ejecuta \`${pyBin} -m pip install -r requirements.txt\`.`
    );
  }

  // 4. FFmpeg & FFprobe
  const ffBin = options.ffmpegBin || findFfmpegBinary();
  const ffOk = options.ffmpegAvailable !== undefined
    ? Boolean(options.ffmpegAvailable)
    : spawnSync(ffBin, ["-version"], { stdio: "ignore", windowsHide: true }).status === 0;
  const ffpBin = options.ffprobeBin || findFfprobeBinary();
  const ffpOk = options.ffprobeAvailable !== undefined
    ? Boolean(options.ffprobeAvailable)
    : spawnSync(ffpBin, ["-version"], { stdio: "ignore", windowsHide: true }).status === 0;
  add(
    "ffmpeg_ffprobe",
    ffOk && ffpOk ? "READY" : "BLOCKED",
    `ffmpeg=${ffOk ? "ok" : "MISSING"} (${ffBin}), ffprobe=${ffpOk ? "ok" : "MISSING"}`,
    ffOk && ffpOk ? null : "Ejecuta `npm ci` para restaurar `@remotion/compositor-*` o instala FFmpeg del sistema."
  );

  // 5. Remotion / Chromium / SwiftShader
  const remotionCli = path.join(rootDir, "node_modules", "@remotion", "cli", "package.json");
  add(
    "remotion_render_config",
    fs.existsSync(remotionCli) ? "READY" : "BLOCKED",
    fs.existsSync(remotionCli) ? "Remotion CLI presente (render recomendado: --gl swiftshader --crf 24 --concurrency 1)" : "Falta @remotion/cli",
    fs.existsSync(remotionCli) ? null : "Ejecuta `npm ci`."
  );

  // 6. Recursos del host (RAM / Swap / Disco)
  const host = options.hostResources || getHostResources(rootDir);
  const resSafety = evaluateRenderResourceSafety({
    totalRamGb: host.totalRamGb,
    freeRamMb: host.freeRamMb,
    freeDiskGb: host.freeDiskGb,
  });
  add(
    "host_resources",
    resSafety.status,
    `platform=${host.platform}, cpus=${host.cpus}, ram=${host.totalRamGb}GB (libre=${host.freeRamMb}MB)` +
      (host.swapTotalGb !== null ? `, swap=${host.swapTotalGb}GB (libre=${host.swapFreeMb}MB)` : "") +
      (host.freeDiskGb !== null ? `, disco_libre=${host.freeDiskGb}GB` : ""),
    resSafety.blockers[0] || resSafety.warnings[0] || null
  );

  // 7. Permisos de escritura
  const projectsWritable = options.skipWriteProbe ? true : checkWritableDir(path.join(rootDir, "public", "proyectos"));
  const libraryWritable = options.skipWriteProbe ? true : checkWritableDir(path.join(rootDir, "assets", "library"));
  add(
    "write_permissions",
    projectsWritable && libraryWritable ? "READY" : "BLOCKED",
    `public/proyectos=${projectsWritable ? "rw" : "DENIED"}, assets/library=${libraryWritable ? "rw" : "DENIED"}`,
    projectsWritable && libraryWritable ? null : "Verifica permisos del usuario sobre public/proyectos y assets/library."
  );

  // 8. Asset Manifest SHA-256
  const manifest = options.manifestReport || verifyAssetManifest({ rootDir, kitRoot: options.kitRoot });
  add(
    "asset_manifest",
    manifest.status,
    `tracked=${manifest.trackedChecked - manifest.trackedMissing.length - manifest.trackedMismatches.length}/${manifest.trackedChecked}, kit_present=${manifest.kitPresent}, kit_verified=${manifest.kitVerified}`,
    manifest.trackedMissing.length > 0 || manifest.trackedMismatches.length > 0
      ? "Verifica archivos versionados faltantes o alterados (`node scripts/assetManifest.mjs`)."
      : !manifest.kitVerified
        ? "Kit local `taller-3d` ausente o alterado (solo requerido para `motion_3d_studio`)."
        : null
  );

  // 9. Kit taller-3d / motion_3d_studio (sin falso PASS)
  const m3d = options.motion3dEnv || checkMotion3DEnvironment({ kitRoot: options.kitRoot });
  add(
    "engine_motion_3d_studio",
    m3d.ready ? (m3d.status === "READY" ? "READY" : "READY WITH WARNINGS") : "READY WITH WARNINGS",
    m3d.ready
      ? `READY (py=${m3d.pythonVersion}, playwright=true, manifestVerified=${m3d.manifestVerified})`
      : `BLOCKED para motion_3d_studio (los otros 4 carriles siguen operativos; degradedFallback=false)`,
    m3d.remediation?.[0] || null
  );

  // 10. Archivos de entorno (NUNCA lee ni imprime valores)
  const hasEnvExample = fs.existsSync(path.join(rootDir, ".env.example"));
  const hasEnvLocal = fs.existsSync(path.join(rootDir, ".env.local"));
  add(
    "env_files",
    hasEnvExample ? (hasEnvLocal ? "READY" : "READY WITH WARNINGS") : "BLOCKED",
    `.env.example=${hasEnvExample ? "presente" : "MISSING"}, .env.local=${hasEnvLocal ? "presente (no inspeccionado)" : "ausente (solo modo local sin panel Supabase)"}`,
    !hasEnvExample ? "Restaura .env.example." : !hasEnvLocal ? "Para panel web/Supabase copia `.env.example` a `.env.local`." : null
  );

  const hasBlocked = checks.some((c) => c.status === "BLOCKED");
  const hasWarnings = checks.some((c) => c.status === "READY WITH WARNINGS");
  const overallStatus = hasBlocked ? "BLOCKED" : hasWarnings ? "READY WITH WARNINGS" : "READY";

  const engines = {
    illustrated_25d: hasBlocked ? "BLOCKED" : "READY",
    illustrated_25d_cards: hasBlocked ? "BLOCKED" : "READY",
    progressive_3d: hasBlocked ? "BLOCKED" : "READY",
    clean_3d: hasBlocked ? "BLOCKED" : "READY",
    motion_3d_studio: hasBlocked || !m3d.ready ? "BLOCKED" : m3d.status,
  };

  return {
    version: "doctor-v5",
    checkedAt: new Date().toISOString(),
    overallStatus,
    engines,
    recommendedRenderFlags: `--gl ${resSafety.recommendedGl} --crf 24 --concurrency ${resSafety.safeConcurrency}`,
    externalCostUsd: 0.0,
    checks,
  };
}

if (import.meta.url === `file:///${process.argv[1]?.replace(/\\/g, "/")}`) {
  const report = runDoctor();
  if (process.argv.includes("--json")) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`\n=== IAvideoPlataform Doctor V5: ${report.overallStatus} ===`);
    for (const c of report.checks) {
      const icon = c.status === "READY" ? "✅" : c.status === "READY WITH WARNINGS" ? "⚠️" : "❌";
      console.log(`${icon} [${c.status}] ${c.id}: ${c.detail}`);
      if (c.remediation) console.log(`   → ${c.remediation}`);
    }
    console.log("\nMotores:");
    for (const [k, v] of Object.entries(report.engines)) {
      console.log(`  - ${k}: ${v}`);
    }
    console.log(`\nFlags recomendados: ${report.recommendedRenderFlags} (costo externo: $0.00)\n`);
  }
  if (report.overallStatus === "BLOCKED") process.exitCode = 1;
}
