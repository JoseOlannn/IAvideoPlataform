#!/usr/bin/env node
/**
 * IAvideoPlataform — Conector oficial `motion_3d_studio` (`taller-3d`).
 * Ejecuta `hacer.py` y `medir.py` del kit local sin modificar `motor.js`,
 * registra `escena.js` + `ficha.json` + `preview.png` en `assets/library/`,
 * y permite reutilizar/derivar assets existentes (`--reuse-asset`).
 * Costo externo: $0.00 · 100% local.
 */

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  DEFAULT_ASSET_LIBRARY_ROOT,
  incrementAssetUsage,
  saveAssetToLibrary,
} from "../src/lib/assets/assetLibrary.mjs";
import { resolveMotion3DKitRoot } from "../src/lib/motion3d/motion3dDirector.mjs";
import { verifyAssetManifest } from "./assetManifest.mjs";

export function resolvePythonBin() {
  if (process.platform !== "win32") {
    const check = spawnSync("python3", ["--version"], { stdio: "ignore" });
    if (check.status === 0) return "python3";
  }
  return "python";
}

export function resolveMotion3DPythonBin(kitRoot = resolveMotion3DKitRoot()) {
  if (kitRoot) {
    const venvCandidates = [
      path.join(kitRoot, ".venv", "Scripts", "python.exe"),
      path.join(kitRoot, ".venv", "bin", "python"),
      path.join(kitRoot, ".venv", "bin", "python3"),
    ];
    for (const cand of venvCandidates) {
      if (fs.existsSync(cand)) return cand;
    }
  }
  return resolvePythonBin();
}

export function findFfmpegBinary() {
  const base = path.resolve(process.cwd(), "node_modules", "@remotion");
  if (fs.existsSync(base)) {
    for (const entry of fs.readdirSync(base)) {
      if (!entry.startsWith("compositor-")) continue;
      for (const name of ["ffmpeg", "ffmpeg.exe"]) {
        const candidate = path.join(base, entry, name);
        if (fs.existsSync(candidate)) return candidate;
      }
    }
  }
  return "ffmpeg";
}

function readJsonSafe(p, fallback = null) {
  try {
    return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, "utf8")) : fallback;
  } catch {
    return fallback;
  }
}

export function runMotion3DRender({
  escenaPath,
  outputMp4,
  calidad = "final",
  formato = "9:16",
  fps = 30,
  pestanas = os.totalmem() <= 10 * 1024 ** 3 ? 1 : 2,
  kitRoot = resolveMotion3DKitRoot(),
} = {}) {
  if (!kitRoot) {
    throw new Error("No se encontró taller-3d local en assets/kits/taller-3d/.");
  }
  const hacerPy = path.join(kitRoot, "motor", "hacer.py");
  const absEscena = path.resolve(escenaPath);
  const absOut = path.resolve(outputMp4);
  fs.mkdirSync(path.dirname(absOut), { recursive: true });

  const args = [
    hacerPy,
    absEscena,
    "--formato",
    String(formato),
    "--fps",
    String(fps),
    "--calidad",
    String(calidad),
    "--pestanas",
    String(pestanas),
    "--salida",
    absOut,
  ];
  const pythonBin = resolveMotion3DPythonBin(kitRoot);
  const t0 = Date.now();
  const proc = spawnSync(pythonBin, args, {
    cwd: process.cwd(),
    stdio: "inherit",
    windowsHide: true,
  });
  const wallSec = Number(((Date.now() - t0) / 1000).toFixed(2));
  if (proc.status !== 0 || !fs.existsSync(absOut)) {
    throw new Error(`hacer.py falló (exit=${proc.status}) para ${absEscena}`);
  }

  const baseName = path.basename(absEscena, path.extname(absEscena));
  const reportCandidates = [
    path.join(path.dirname(absEscena), ".trabajo", `${baseName}-informe.json`),
    path.join(path.dirname(absOut), ".trabajo", `${path.basename(absOut, ".mp4")}-informe.json`),
  ];
  let informe = null;
  for (const r of reportCandidates) {
    if (fs.existsSync(r)) {
      informe = readJsonSafe(r);
      break;
    }
  }
  return { outputMp4: absOut, wallSec, informe };
}

export function runMotion3DMeasure({
  videoPath,
  outDir,
  kitRoot = resolveMotion3DKitRoot(),
} = {}) {
  if (!kitRoot) {
    throw new Error("No se encontró taller-3d local en assets/kits/taller-3d/.");
  }
  const medirPy = path.join(kitRoot, "motor", "medir.py");
  const absVideo = path.resolve(videoPath);
  const absOut = path.resolve(outDir);
  fs.mkdirSync(absOut, { recursive: true });
  const proc = spawnSync(resolveMotion3DPythonBin(kitRoot), [medirPy, absVideo, "--salida", absOut], {
    cwd: process.cwd(),
    stdio: "inherit",
    windowsHide: true,
  });
  if (proc.status !== 0) {
    throw new Error(`medir.py falló (exit=${proc.status}) para ${absVideo}`);
  }
  const medidasPath = path.join(absOut, "medidas.json");
  return { medidasPath, medidas: readJsonSafe(medidasPath) };
}

export function extractMotion3DPreviewFrame({ videoPath, outPngPath, atSec = 1.6 } = {}) {
  const ffmpeg = findFfmpegBinary();
  fs.mkdirSync(path.dirname(path.resolve(outPngPath)), { recursive: true });
  const proc = spawnSync(
    ffmpeg,
    ["-y", "-v", "error", "-ss", String(atSec), "-i", path.resolve(videoPath), "-frames:v", "1", path.resolve(outPngPath)],
    { cwd: process.cwd(), windowsHide: true }
  );
  return proc.status === 0 && fs.existsSync(outPngPath) ? path.resolve(outPngPath) : null;
}

export function registerMotion3DSceneInLibrary({
  slug,
  styleId,
  topic = "",
  title = "",
  escenaPath,
  fichaPath,
  previewPngPath = null,
  palette = { bg60: "#181c28", mid30: "#28262b", accent10: "#ff6a2b" },
  parentAssetId = null,
  libraryRoot = DEFAULT_ASSET_LIBRARY_ROOT,
} = {}) {
  const safeSlug = String(slug || "scene").replace(/[^a-z0-9_-]/gi, "_");
  const assetId = `motion3d_${safeSlug}`;
  const assetDir = path.join(libraryRoot, "worlds", assetId);
  fs.mkdirSync(assetDir, { recursive: true });

  const destEscena = path.join(assetDir, "escena.js");
  const destFicha = path.join(assetDir, "ficha.json");
  const destPreview = path.join(assetDir, "preview.png");
  fs.copyFileSync(path.resolve(escenaPath), destEscena);
  fs.copyFileSync(path.resolve(fichaPath), destFicha);
  if (previewPngPath && fs.existsSync(previewPngPath)) {
    fs.copyFileSync(path.resolve(previewPngPath), destPreview);
  }

  const ficha = readJsonSafe(fichaPath, {});
  const blueprint = {
    kind: "motion_3d_studio_world",
    id: assetId,
    name: title || slug,
    styleId,
    palette,
    escenaFile: "escena.js",
    fichaFile: "ficha.json",
    durationSec: ficha?.durationSec || null,
    colliders: [],
  };

  const entry = saveAssetToLibrary(
    {
      id: assetId,
      type: "world",
      name: `${title || slug} (Motion 3D · ${styleId})`,
      tags: ["motion_3d_studio", "taller_3d", styleId, ...(String(topic).toLowerCase().split(/\s+/).filter((w) => w.length >= 4).slice(0, 6))],
      era: "universal",
      style: "motion_3d_studio",
      palette,
      createdFromTopic: topic || title || slug,
      parentAssetId,
    },
    blueprint,
    libraryRoot
  );

  // Si ya teníamos captura real del render 3D, restaurarla (saveAssetToLibrary invoca render_asset_preview.py)
  if (previewPngPath && fs.existsSync(previewPngPath)) {
    fs.copyFileSync(path.resolve(previewPngPath), destPreview);
  }

  return { assetId, entry, assetDir, escenaPath: destEscena, fichaPath: destFicha, previewPath: fs.existsSync(destPreview) ? destPreview : null };
}

export function checkMotion3DEnvironment({ kitRoot = resolveMotion3DKitRoot() } = {}) {
  const pythonBin = resolveMotion3DPythonBin(kitRoot);
  const pyCheck = spawnSync(pythonBin, ["--version"], { encoding: "utf8", windowsHide: true });
  const pythonAvailable = pyCheck.status === 0;
  const pythonVersion = ((pyCheck.stdout || pyCheck.stderr || "").trim()) || null;

  const ffmpegBin = findFfmpegBinary();
  const ffCheck = spawnSync(ffmpegBin, ["-version"], { encoding: "utf8", windowsHide: true });
  const ffmpegAvailable = ffCheck.status === 0;

  let playwrightAvailable = false;
  if (pythonAvailable) {
    const pwCheck = spawnSync(pythonBin, ["-c", "import playwright"], {
      encoding: "utf8",
      windowsHide: true,
    });
    playwrightAvailable = pwCheck.status === 0;
  }

  const hacerPyPath = kitRoot ? path.join(kitRoot, "motor", "hacer.py") : null;
  const medirPyPath = kitRoot ? path.join(kitRoot, "motor", "medir.py") : null;
  const entornoPath = kitRoot ? path.join(kitRoot, "motor", "entorno.json") : null;
  const kitPresent = Boolean(kitRoot && fs.existsSync(kitRoot));
  const hacerPyExists = Boolean(hacerPyPath && fs.existsSync(hacerPyPath));
  const medirPyExists = Boolean(medirPyPath && fs.existsSync(medirPyPath));
  const manifestReport = verifyAssetManifest({ kitRoot });

  let entornoMeta = null;
  if (entornoPath && fs.existsSync(entornoPath)) {
    entornoMeta = readJsonSafe(entornoPath, null);
  }
  const hasEntornoWarning = kitPresent && (!entornoMeta || !entornoMeta.webgl);

  const totalRamGb = Number((os.totalmem() / 1024 ** 3).toFixed(2));
  const lowRam = os.totalmem() <= 10 * 1024 ** 3;
  const remediation = [];
  if (!kitPresent) {
    remediation.push("Coloca el kit local `taller-3d` en `assets/kits/taller-3d/` (está ignorado por Git y no es redistribuible según LICENCIAS.md).");
  } else {
    if (!hacerPyExists) remediation.push("Falta `motor/hacer.py` dentro de `assets/kits/taller-3d/`.");
    if (!medirPyExists) remediation.push("Falta `motor/medir.py` dentro de `assets/kits/taller-3d/`.");
    if (manifestReport.kitMismatches.length > 0) {
      remediation.push(`Hash SHA-256 distinto en archivos de taller-3d: ${manifestReport.kitMismatches.map((m) => m.path).join(", ")}. Re-verifica el kit original.`);
    }
    if (hasEntornoWarning) {
      remediation.push(`Ejecuta \`${pythonBin} "${path.join(kitRoot, "motor", "preparar.py")}"\` para generar \`motor/entorno.json\` en este SO.`);
    }
  }
  if (!pythonAvailable) {
    remediation.push("Instala Python 3 (`python3` en Fedora/Linux o `python` en Windows).");
  }
  if (!playwrightAvailable) {
    remediation.push(`Instala Playwright y Chromium: \`${pythonBin} -m pip install playwright && ${pythonBin} -m playwright install chromium\`.`);
  }
  if (!ffmpegAvailable) {
    remediation.push("Instala FFmpeg o asegúrate de ejecutar `npm install` para usar el binario de `@remotion/compositor-*`.");
  }

  const ready =
    kitPresent &&
    hacerPyExists &&
    medirPyExists &&
    pythonAvailable &&
    playwrightAvailable &&
    ffmpegAvailable &&
    manifestReport.kitMismatches.length === 0;
  const status = !ready ? "BLOCKED" : hasEntornoWarning || lowRam ? "READY WITH WARNINGS" : "READY";

  return {
    ready,
    status,
    degradedFallback: false,
    manifestVerified: Boolean(manifestReport.kitVerified),
    missingCoreFiles: manifestReport.kitMissing || [],
    hashMismatches: manifestReport.kitMismatches || [],
    entornoPresent: Boolean(entornoMeta),
    kitRoot: kitRoot || null,
    kitPresent,
    hacerPyExists,
    medirPyExists,
    pythonBin,
    pythonAvailable,
    pythonVersion,
    ffmpegBin,
    ffmpegAvailable,
    playwrightAvailable,
    totalRamGb,
    recommendedPestanas: lowRam ? 1 : 2,
    recommendedConcurrency: lowRam ? 1 : 2,
    platform: process.platform,
    remediation,
  };
}

export function reuseMotion3DAsset(assetId, projectSlug = "", libraryRoot = DEFAULT_ASSET_LIBRARY_ROOT) {
  return incrementAssetUsage(assetId, projectSlug, libraryRoot);
}

// CLI directo para uso puntual o depuración
if (import.meta.url === `file:///${process.argv[1]?.replace(/\\/g, "/")}`) {
  const args = process.argv.slice(2);
  const getFlag = (name, def = "") => {
    const i = args.indexOf(`--${name}`);
    return i >= 0 && i + 1 < args.length ? args[i + 1] : def;
  };
  const cmd = args[0] || "help";
  if (cmd === "--check" || cmd === "check") {
    const status = checkMotion3DEnvironment();
    console.log(JSON.stringify(status, null, 2));
    if (!status.ready) process.exitCode = 1;
  } else if (cmd === "render") {
    const res = runMotion3DRender({
      escenaPath: getFlag("escena"),
      outputMp4: getFlag("out"),
      calidad: getFlag("calidad", "final"),
      formato: getFlag("formato", "9:16"),
      fps: Number(getFlag("fps", "30")),
      pestanas: Number(getFlag("pestanas", "2")),
    });
    console.log(JSON.stringify(res, null, 2));
  } else if (cmd === "measure") {
    const res = runMotion3DMeasure({ videoPath: getFlag("video"), outDir: getFlag("out") });
    console.log(JSON.stringify(res, null, 2));
  } else if (cmd === "reuse-asset") {
    const res = reuseMotion3DAsset(getFlag("id"), getFlag("slug"));
    console.log(JSON.stringify(res, null, 2));
  } else {
    console.log("Uso: node scripts/motion3dBridge.mjs <--check|render|measure|reuse-asset> [flags]");
  }
}
