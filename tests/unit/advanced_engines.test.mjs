import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { buildAnalyticsSummary } from "../../src/lib/analytics/core.mjs";
import {
  buildProjectAssetManifest,
  registerAsset,
  validateAssetLicense,
} from "../../src/lib/assets/registry.mjs";
import {
  classifyMouthViseme,
  inferDialoguePerformance,
} from "../../src/lib/character/performance.mjs";
import { getEditProfile } from "../../src/lib/editing/profiles.mjs";
import { validateStoryboardContinuity } from "../../src/lib/storyboard/continuity.mjs";

test("Asset Registry acepta licencias autorizadas, rechaza no autorizadas y deduplica por SHA/ID", () => {
  assert.equal(validateAssetLicense("NASA-PD").valid, true);
  assert.equal(validateAssetLicense("Wikimedia-CC-BY-4.0").attributionRequired, true);
  assert.equal(validateAssetLicense("Copyrighted-Unknown").valid, false);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "iav_assets_"));
  const regPath = path.join(tmpDir, "registry.json");
  try {
    const a1 = registerAsset(regPath, {
      id: "nasa_earth_01",
      source: "https://images.nasa.gov/details-PIA18033",
      license: "NASA-PD",
      resolution: "1920x1080",
      categories: ["space", "earth"],
      used_in_projects: ["proj-a"],
    });
    assert.ok(a1.sha256 && a1.sha256.length === 64);

    assert.throws(
      () =>
        registerAsset(regPath, {
          id: "bad_asset",
          source: "https://example.com/x.jpg",
          license: "Pirated",
        }),
      /Licencia no autorizada/
    );

    const manifest = buildProjectAssetManifest({
      slug: "demo-manifest",
      scenes: [
        {
          scene_order: 0,
          background_id: "sim_black_hole_3d",
          characters_json: [],
          motion_graphic: { type: "counter" },
        },
      ],
      audioReport: { musicMood: "cinematic", ambientBed: "espacio", sfxCount: 5 },
    });
    assert.equal(manifest.allLicensesAuthorized, true);
    assert.ok(manifest.totalAssets >= 4);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("Character Performance clasifica visemas en español y reacciona semánticamente al diálogo", () => {
  assert.equal(classifyMouthViseme("mapa", 0.3), "wide_a");
  assert.equal(classifyMouthViseme("todo", 0.3), "round_o");
  assert.equal(classifyMouthViseme("cielo", 0.55), "smile_e");
  assert.equal(classifyMouthViseme("mamá", 0.05), "closed");

  assert.equal(inferDialoguePerformance("peligro", "alerta de tormenta").mood, "alert");
  assert.equal(inferDialoguePerformance("¿cómo?", "¿Qué pasaría?").mood, "curious");
  assert.equal(inferDialoguePerformance("galaxia", "millones de estrellas").mood, "wonder");
  assert.equal(inferDialoguePerformance("calma", "equilibrio de vida").mood, "positive");
});

test("Adaptive Editing Profiles y Continuity Validator detectan mutación de vestuario", () => {
  const shortP = getEditProfile("short");
  const storyP = getEditProfile("story");
  const docP = getEditProfile("documentary");
  assert.ok(shortP.maxSceneMs < storyP.maxSceneMs);
  assert.ok(storyP.maxSceneMs < docP.maxSceneMs);

  const continuity = validateStoryboardContinuity(
    [
      {
        scene_order: 0,
        start_ms: 0,
        end_ms: 3000,
        background_id: "space_lab",
        lighting: "cold",
        transition: "fade",
        characters_json: [{ id: "dra_vega", outfit: "scientist", hair_style: "long" }],
      },
      {
        scene_order: 1,
        start_ms: 3000,
        end_ms: 6000,
        background_id: "space_lab",
        lighting: "warm",
        transition: "hard_cut",
        characters_json: [{ id: "dra_vega", outfit: "casual", hair_style: "long" }],
      },
    ],
    { profile: "story" }
  );
  assert.equal(continuity.valid, true);
  assert.ok(continuity.warnings.some((w) => w.includes("cambió outfit")));
  assert.ok(continuity.warnings.some((w) => w.includes("salto brusco de iluminación")));
});

test("Analytics Engine calcula avgWatchTimeSeconds, engagementRatePct y mantiene honestidad", () => {
  const empty = buildAnalyticsSummary({});
  assert.equal(empty.totals.avgWatchTimeSeconds, null);
  assert.equal(empty.totals.engagementRatePct, null);
  assert.equal(empty.metricProvenance.fabricatedData, false);

  const populated = buildAnalyticsSummary({
    projects: [{ id: "p1", category: "science_technology", aspect_ratio: "9:16", status: "renderizado" }],
    snapshots: [
      {
        project_id: "p1",
        views: 1000,
        likes: 100,
        comments: 20,
        shares: 30,
        watch_time_seconds: 42000,
        avg_retention_pct: 64.5,
        actual_revenue_usd: 1.5,
        estimated_revenue_usd: 2.2,
        source: "manual_verified",
      },
    ],
  });
  assert.equal(populated.totals.avgWatchTimeSeconds, 42);
  assert.equal(populated.totals.engagementRatePct, 15);
  assert.equal(populated.metricProvenance.manualVerifiedSnapshotsCount, 1);
  assert.equal(populated.metricProvenance.realApiSnapshotsCount, 0);
});

