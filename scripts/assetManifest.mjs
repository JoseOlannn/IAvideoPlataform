#!/usr/bin/env node
/**
 * IAvideoPlataform V5 — Asset Manifest & SHA-256 Integrity Checker.
 * Verifica los recursos versionados en el repositorio y los archivos núcleo
 * locales de `taller-3d` (clasificados como local-only, NO redistribuibles).
 * Costo: $0.00 · 100% local.
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { resolveMotion3DKitRoot } from "../src/lib/motion3d/motion3dDirector.mjs";

export const DEFAULT_MANIFEST_PATH = path.resolve(process.cwd(), "assets", "asset-manifest.json");

export const TRACKED_CORE_FILES = [
  { path: "package.json", role: "node_manifest", distribution: "repo_versioned", license: "private" },
  { path: "requirements.txt", role: "python_manifest", distribution: "repo_versioned", license: "private" },
  { path: "assets/library/catalog.json", role: "asset_library_catalog", distribution: "repo_versioned", license: "project_internal" },
  { path: "src/remotion/sets/stageColliders.json", role: "stage_colliders_registry", distribution: "repo_versioned", license: "project_internal" },
];

export const TALLER3D_CORE_FILES = [
  "LICENCIAS.md",
  "SKILL.md",
  "REFERENCIA.md",
  "motor/hacer.py",
  "motor/medir.py",
  "motor/preparar.py",
  "motor/pagina/motor.js",
  "motor/pagina/index.html",
];

export function computeFileSha256(absPath) {
  const hash = crypto.createHash("sha256");
  hash.update(fs.readFileSync(absPath));
  return hash.digest("hex");
}

export function buildAssetManifest({
  rootDir = process.cwd(),
  kitRoot = resolveMotion3DKitRoot(),
} = {}) {
  const trackedFiles = [];
  for (const spec of TRACKED_CORE_FILES) {
    const abs = path.resolve(rootDir, spec.path);
    if (!fs.existsSync(abs)) {
      trackedFiles.push({ ...spec, exists: false, sizeBytes: 0, sha256: null });
      continue;
    }
    const st = fs.statSync(abs);
    trackedFiles.push({
      ...spec,
      exists: true,
      sizeBytes: st.size,
      sha256: computeFileSha256(abs),
    });
  }

  const kitFiles = [];
  const kitPresent = Boolean(kitRoot && fs.existsSync(kitRoot));
  for (const rel of TALLER3D_CORE_FILES) {
    const abs = kitPresent ? path.join(kitRoot, rel) : null;
    if (!abs || !fs.existsSync(abs)) {
      kitFiles.push({
        path: rel,
        role: "motion_3d_runtime_core",
        distribution: "local_only_not_redistributable",
        license: "no_osi_license_do_not_commit",
        exists: false,
        sizeBytes: 0,
        sha256: null,
      });
      continue;
    }
    const st = fs.statSync(abs);
    kitFiles.push({
      path: rel,
      role: "motion_3d_runtime_core",
      distribution: "local_only_not_redistributable",
      license: "no_osi_license_do_not_commit",
      exists: true,
      sizeBytes: st.size,
      sha256: computeFileSha256(abs),
    });
  }

  return {
    version: "asset-manifest-v5",
    generatedAt: new Date().toISOString(),
    externalCostUsd: 0.0,
    redistributionNote:
      "Los archivos de taller-3d listados abajo son local_only_not_redistributable según LICENCIAS.md; este manifiesto solo registra sus hashes para verificación de integridad en instalaciones locales.",
    trackedFiles,
    localKits: {
      taller3d: {
        expectedLocation: "assets/kits/taller-3d/",
        gitIgnored: true,
        requiredForLanes: ["motion_3d_studio"],
        optionalForLanes: ["illustrated_25d", "illustrated_25d_cards", "progressive_3d", "clean_3d"],
        coreFiles: kitFiles,
      },
    },
  };
}

export function verifyAssetManifest({
  manifestPath = DEFAULT_MANIFEST_PATH,
  rootDir = process.cwd(),
  kitRoot = resolveMotion3DKitRoot(),
} = {}) {
  if (!fs.existsSync(manifestPath)) {
    return {
      status: "BLOCKED",
      manifestFound: false,
      trackedChecked: 0,
      trackedMissing: ["assets/asset-manifest.json"],
      trackedMismatches: [],
      kitPresent: Boolean(kitRoot && fs.existsSync(kitRoot)),
      kitVerified: false,
      kitMissing: [],
      kitMismatches: [],
    };
  }
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  const trackedMissing = [];
  const trackedMismatches = [];
  let trackedChecked = 0;

  for (const rec of manifest.trackedFiles || []) {
    if (!rec.sha256) continue;
    trackedChecked += 1;
    const abs = path.resolve(rootDir, rec.path);
    if (!fs.existsSync(abs)) {
      trackedMissing.push(rec.path);
      continue;
    }
    const actual = computeFileSha256(abs);
    if (actual !== rec.sha256) {
      trackedMismatches.push({ path: rec.path, expected: rec.sha256.slice(0, 16), actual: actual.slice(0, 16) });
    }
  }

  const kitPresent = Boolean(kitRoot && fs.existsSync(kitRoot));
  const kitMissing = [];
  const kitMismatches = [];
  const kitCore = manifest.localKits?.taller3d?.coreFiles || [];
  if (kitPresent) {
    for (const rec of kitCore) {
      const abs = path.join(kitRoot, rec.path);
      if (!fs.existsSync(abs)) {
        kitMissing.push(rec.path);
        continue;
      }
      if (rec.sha256) {
        const actual = computeFileSha256(abs);
        if (actual !== rec.sha256) {
          kitMismatches.push({ path: rec.path, expected: rec.sha256.slice(0, 16), actual: actual.slice(0, 16) });
        }
      }
    }
  } else {
    for (const rec of kitCore) kitMissing.push(rec.path);
  }

  const kitVerified = kitPresent && kitMissing.length === 0 && kitMismatches.length === 0;
  let status = "READY";
  if (trackedMissing.length > 0 || trackedMismatches.length > 0) {
    status = "BLOCKED";
  } else if (!kitVerified) {
    status = "READY WITH WARNINGS";
  }

  return {
    status,
    manifestFound: true,
    manifestPath,
    trackedChecked,
    trackedMissing,
    trackedMismatches,
    kitPresent,
    kitVerified,
    kitMissing,
    kitMismatches,
  };
}

if (import.meta.url === `file:///${process.argv[1]?.replace(/\\/g, "/")}`) {
  const args = process.argv.slice(2);
  if (args.includes("--write")) {
    const manifest = buildAssetManifest();
    fs.mkdirSync(path.dirname(DEFAULT_MANIFEST_PATH), { recursive: true });
    fs.writeFileSync(DEFAULT_MANIFEST_PATH, JSON.stringify(manifest, null, 2), "utf8");
    console.log(
      JSON.stringify(
        {
          action: "manifest_written",
          path: DEFAULT_MANIFEST_PATH,
          trackedCount: manifest.trackedFiles.filter((f) => f.exists).length,
          taller3dVerifiedCount: manifest.localKits.taller3d.coreFiles.filter((f) => f.exists).length,
        },
        null,
        2
      )
    );
  } else {
    const report = verifyAssetManifest();
    console.log(JSON.stringify(report, null, 2));
    if (report.status === "BLOCKED") process.exitCode = 1;
  }
}
