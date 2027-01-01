import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { buildAssetManifest, verifyAssetManifest } from "../../scripts/assetManifest.mjs";
import { evaluateRenderResourceSafety } from "../../scripts/resourceGuard.mjs";
import { checkMotion3DEnvironment } from "../../scripts/motion3dBridge.mjs";
import { runDoctor } from "../../scripts/doctor.mjs";

test("V5 assetManifest: detects tampered SHA-256 hashes and missing files honestly", () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "iav-v5-man-"));
  const tmpKit = path.join(tmpRoot, "fake_kit");
  try {
    fs.mkdirSync(path.join(tmpRoot, "assets", "library"), { recursive: true });
    fs.mkdirSync(path.join(tmpRoot, "src", "remotion", "sets"), { recursive: true });
    fs.writeFileSync(path.join(tmpRoot, "package.json"), '{"name":"t"}', "utf8");
    fs.writeFileSync(path.join(tmpRoot, "requirements.txt"), "numpy>=1.26.0\n", "utf8");
    fs.writeFileSync(path.join(tmpRoot, "assets", "library", "catalog.json"), '{"assets":[]}', "utf8");
    fs.writeFileSync(path.join(tmpRoot, "src", "remotion", "sets", "stageColliders.json"), "{}", "utf8");

    const man = buildAssetManifest({ rootDir: tmpRoot, kitRoot: tmpKit });
    const manPath = path.join(tmpRoot, "assets", "asset-manifest.json");
    fs.writeFileSync(manPath, JSON.stringify(man, null, 2), "utf8");

    // Without optional kit: tracked OK, kit missing -> READY WITH WARNINGS
    const v1 = verifyAssetManifest({ manifestPath: manPath, rootDir: tmpRoot, kitRoot: tmpKit });
    assert.equal(v1.status, "READY WITH WARNINGS");
    assert.equal(v1.trackedMissing.length, 0);
    assert.equal(v1.trackedMismatches.length, 0);
    assert.equal(v1.kitVerified, false);

    // Tamper tracked file -> BLOCKED with hashMismatch
    fs.writeFileSync(path.join(tmpRoot, "requirements.txt"), "numpy>=2.0.0\n", "utf8");
    const v2 = verifyAssetManifest({ manifestPath: manPath, rootDir: tmpRoot, kitRoot: tmpKit });
    assert.equal(v2.status, "BLOCKED");
    assert.ok(v2.trackedMismatches.some((m) => m.path === "requirements.txt"));

    // Delete tracked file -> BLOCKED with missing
    fs.unlinkSync(path.join(tmpRoot, "requirements.txt"));
    const v3 = verifyAssetManifest({ manifestPath: manPath, rootDir: tmpRoot, kitRoot: tmpKit });
    assert.equal(v3.status, "BLOCKED");
    assert.ok(v3.trackedMissing.includes("requirements.txt"));
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test("V5 resourceGuard: blocks critical RAM/disk and clamps 8 GB hosts to concurrency=1", () => {
  const oom = evaluateRenderResourceSafety({ totalRamGb: 8, freeRamMb: 600, freeDiskGb: 10, requestedConcurrency: 2 });
  assert.equal(oom.status, "BLOCKED");
  assert.equal(oom.canRender, false);

  const lowDisk = evaluateRenderResourceSafety({ totalRamGb: 16, freeRamMb: 8000, freeDiskGb: 0.3 });
  assert.equal(lowDisk.status, "BLOCKED");
  assert.equal(lowDisk.canRender, false);

  const fedora8 = evaluateRenderResourceSafety({ totalRamGb: 7.7, freeRamMb: 4200, freeDiskGb: 25, requestedConcurrency: 3 });
  assert.equal(fedora8.status, "READY WITH WARNINGS");
  assert.equal(fedora8.canRender, true);
  assert.equal(fedora8.safeConcurrency, 1);
  assert.equal(fedora8.safePestanas, 1);

  const roomy = evaluateRenderResourceSafety({ totalRamGb: 32, freeRamMb: 20000, freeDiskGb: 80, requestedConcurrency: 2 });
  assert.equal(roomy.status, "READY");
  assert.equal(roomy.canRender, true);
  assert.equal(roomy.safeConcurrency, 2);
});

test("V5 motion3dBridge: missing taller-3d kit reports BLOCKED honestly with no degraded fallback", () => {
  const emptyKit = fs.mkdtempSync(path.join(os.tmpdir(), "iav-v5-nokit-"));
  try {
    const res = checkMotion3DEnvironment({ kitRoot: path.join(emptyKit, "nonexistent") });
    assert.equal(res.ready, false);
    assert.equal(res.status, "BLOCKED");
    assert.equal(res.degradedFallback, false);
    assert.equal(res.kitPresent, false);
    assert.ok(res.remediation.length >= 1);
  } finally {
    fs.rmSync(emptyKit, { recursive: true, force: true });
  }
});

test("V5 doctor: classifies BLOCKED on missing runtime/RAM and READY WITH WARNINGS when only taller-3d is missing", () => {
  const blockedPy = runDoctor({
    pythonAvailable: false,
    ffmpegAvailable: true,
    ffprobeAvailable: true,
    skipWriteProbe: true,
    hostResources: { platform: "linux", cpus: 12, totalRamGb: 7.7, freeRamMb: 4200, swapTotalGb: 8, swapFreeMb: 7900, freeDiskGb: 40 },
    manifestReport: { status: "READY", trackedChecked: 4, trackedMissing: [], trackedMismatches: [], kitPresent: true, kitVerified: true },
    motion3dEnv: { ready: true, status: "READY", pythonVersion: "3.12", manifestVerified: true, remediation: [] },
  });
  assert.equal(blockedPy.overallStatus, "BLOCKED");
  assert.equal(blockedPy.engines.clean_3d, "BLOCKED");

  const missingKitOnly = runDoctor({
    pythonAvailable: true,
    pythonVersion: "Python 3.13",
    pythonModulesOk: true,
    ffmpegAvailable: true,
    ffprobeAvailable: true,
    skipWriteProbe: true,
    hostResources: { platform: "linux", cpus: 12, totalRamGb: 7.7, freeRamMb: 4200, swapTotalGb: 8, swapFreeMb: 7900, freeDiskGb: 40 },
    manifestReport: { status: "READY WITH WARNINGS", trackedChecked: 4, trackedMissing: [], trackedMismatches: [], kitPresent: false, kitVerified: false },
    motion3dEnv: { ready: false, status: "BLOCKED", remediation: ["Coloca taller-3d"] },
  });
  assert.equal(missingKitOnly.overallStatus, "READY WITH WARNINGS");
  assert.equal(missingKitOnly.engines.illustrated_25d, "READY");
  assert.equal(missingKitOnly.engines.motion_3d_studio, "BLOCKED");
});
