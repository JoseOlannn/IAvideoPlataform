import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { directVideoProduction } from "../../src/lib/director/creativeDirector.mjs";
import { BudgetGuard, computeProviderCacheKey } from "../../src/lib/providers/budgetGuard.mjs";
import {
  estimateVideoCost,
  getProviderCatalog,
  resolveProvider,
} from "../../src/lib/providers/registry.mjs";

const ROOT = path.resolve(process.cwd());

test("P2: BudgetGuard bloquea gasto sobre tope $0, cachea por SHA-256 y registra costos reales", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "iav_budget_"));
  try {
    const guard = new BudgetGuard({
      slug: "test-budget",
      maxBudgetUsd: 0,
      costsPath: path.join(tmpDir, "production_costs.json"),
      cacheDir: path.join(tmpDir, "cache"),
    });
    const deny = guard.checkSpend({ provider: "wan-2.1", estimatedCostUsd: 0.45 });
    assert.equal(deny.allowed, false);
    assert.equal(deny.fallbackToLocal, true);

    const key = computeProviderCacheKey("flux-schnell", { prompt: "hospital noche" });
    guard.saveCached(key, { localPath: "/assets-cache/demo.png" });
    const hit = guard.checkSpend({ provider: "flux-schnell", estimatedCostUsd: 0.003, cacheKey: key });
    assert.equal(hit.allowed, true);
    assert.equal(hit.cacheHit, true);
    assert.equal(hit.estimatedCostUsd, 0);

    guard.record({ stage: "image", provider: "flux-schnell", units: 1, unitCostUsd: 0.003, cacheHit: true, cacheKey: key });
    const summary = guard.getSummary();
    assert.equal(summary.spentUsd, 0);
    assert.equal(summary.cacheHitRatePct, 100);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("P2: ProviderRegistry expone 4 dominios y hace fallback honesto a $0 sin API key", () => {
  const cat = getProviderCatalog();
  for (const d of ["image", "video", "voice", "sound"]) {
    assert.ok(Array.isArray(cat[d]) && cat[d].length >= 2, `Dominio ${d} incompleto`);
  }
  const noKey = resolveProvider("voice", "elevenlabs", { maxBudgetUsd: 5, env: {} });
  assert.equal(noKey.usedFallback, true);
  assert.equal(noKey.provider.isLocalFree, true);
  assert.equal(noKey.estimatedCostUsd, 0);

  const auth = resolveProvider("image", "flux-schnell", {
    maxBudgetUsd: 0.5,
    estimatedUnits: 4,
    env: { FAL_KEY: "test_key_placeholder" },
  });
  assert.equal(auth.usedFallback, false);
  assert.equal(auth.provider.id, "flux-schnell");
  const est = estimateVideoCost({ image: { provider: auth.provider, units: 4 } });
  assert.equal(est.totalEstimatedUsd, 0.012);
});

test("P2: CreativeDirector v6 produce los 10 ejes, characterBible consistente y prohíbe solo-zoom", () => {
  const d1 = directVideoProduction({ slug: "d-terror", topic: "El hospital fantasma a medianoche", durationSec: 40, maxBudgetUsd: 0 });
  const d2 = directVideoProduction({ slug: "d-ciencia", topic: "Cómo funciona la gravedad cuántica", durationSec: 40, maxBudgetUsd: 0 });
  const d3 = directVideoProduction({ slug: "d-historia", topic: "El reloj antiguo de Cleopatra", durationSec: 40, maxBudgetUsd: 0 });

  assert.equal(d1.axes.genre, "terror");
  assert.equal(d2.axes.genre, "ciencia");
  assert.equal(d3.axes.genre, "historia");
  assert.equal(d1.axes.animationStrategy.zoomOnlyAllowed, false);
  assert.equal(d1.axes.characterBible.allowCostumeMutation, false);
  assert.ok(d1.axes.animationStrategy.perScene.every((s) => s.animationTier >= 1));
  assert.equal(d1.budget.totalEstimatedUsd, 0);
});

test("P2: audio_engine.py incluye soporte opcional CC0 con fallback procedural", () => {
  const py = `
import sys
sys.path.insert(0, "scripts")
import audio_engine as ae
res = ae.load_optional_cc0_sfx("crystal_ping", ae.find_ffmpeg_binary())
assert res is None or len(res) == 2
print("OK")
`;
  const r = spawnSync("python", ["-c", py], { cwd: ROOT, encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr || r.stdout);
});

test("P3: local_worker.mjs soporta --dry-run y /api/costs exige requireOwnerApiSession", () => {
  const r = spawnSync(process.execPath, ["scripts/local_worker.mjs", "--dry-run", "--once"], {
    cwd: ROOT,
    encoding: "utf8",
  });
  assert.equal(r.status, 0, r.stderr || r.stdout);
  const parsed = JSON.parse(r.stdout.trim());
  assert.equal(parsed.status, "worker_ready");

  const apiCode = fs.readFileSync(path.join(ROOT, "src/app/api/costs/route.ts"), "utf8");
  assert.match(apiCode, /requireOwnerApiSession/);
  assert.match(apiCode, /production_costs/);
});
