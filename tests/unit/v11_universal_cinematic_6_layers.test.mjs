import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  DEFAULT_CINEMATIC_LAYERS,
  resolveCinematicProfile,
} from "../../src/lib/cinematic/cinematicProfileResolver.mjs";
import {
  deserializeSceneRowFromDb,
  serializeSceneRowForDb,
} from "../../src/lib/supabase/sceneSyncCodec.mjs";

test("v11.0 resolveCinematicProfile activates all 6 layers by default and selects contextual presets", () => {
  const hist = resolveCinematicProfile({ genre: "historia", lighting: "golden_hour", backgroundId: "stage3d_world_ruins" });
  assert.equal(hist.version, "cinematic-6layer-11.0");
  assert.equal(hist.preset, "golden_historical");
  assert.deepEqual(hist.layers, DEFAULT_CINEMATIC_LAYERS);
  assert.ok(hist.fogDensity > 0);

  const noir = resolveCinematicProfile({ genre: "suspenso", lighting: "noir_rim", backgroundId: "stage3d_noir_rainy_alley" });
  assert.equal(noir.preset, "noir_suspense");
  assert.ok(noir.vignetteStrength > hist.vignetteStrength);

  const space = resolveCinematicProfile({ genre: "ciencia", backgroundId: "stage3d_modular_space_cosmos" });
  assert.equal(space.preset, "scifi_cool");
  assert.equal(space.fogDensity, 0); // Cero niebla lodosa en el vacío orbital

  const indoor = resolveCinematicProfile({ genre: "comedia", backgroundId: "stage3d_office_desk" });
  assert.equal(indoor.preset, "comedy_warm");
  assert.ok(indoor.fogDensity <= 0.004);
  assert.equal(indoor.volumetricRayOpacity, 0);

  const custom = resolveCinematicProfile({
    genre: "historia",
    overrides: { layers: { volumetricLight: false } },
  });
  assert.equal(custom.layers.volumetricLight, false);
  assert.equal(custom.layers.pbrTextures, true);
  assert.equal(custom.layers.colorGrading, true);
});

test("v11.0 cinematic stack files are 100% deterministic (zero Date.now / performance.now / Math.random)", () => {
  const dir = path.resolve(process.cwd(), "src", "remotion", "cinematic");
  const files = fs.readdirSync(dir).filter((f) => /\.(ts|tsx|mjs|js)$/.test(f));
  assert.ok(files.length >= 4);
  for (const file of files) {
    const content = fs.readFileSync(path.join(dir, file), "utf8");
    assert.equal(/Date\.now\s*\(/.test(content), false, `${file} uses non-deterministic Date.now()`);
    assert.equal(/performance\.now\s*\(/.test(content), false, `${file} uses non-deterministic performance.now()`);
    assert.equal(/Math\.random\s*\(/.test(content), false, `${file} uses non-deterministic Math.random()`);
  }
});

test("v11.0 sceneSyncCodec preserves cinematic_profile losslessly", () => {
  const profile = resolveCinematicProfile({ genre: "historia", lighting: "golden_hour" });
  const scene = {
    scene_order: 1,
    start_ms: 0,
    end_ms: 2000,
    background_id: "stage3d_world_ruins",
    camera_motion: "orbit_hero",
    cinematic_profile: profile,
  };
  const row = serializeSceneRowForDb(scene, "proj-1", 0, { legacyFallback: true, hasMetadataColumn: false });
  const restored = deserializeSceneRowFromDb(row);
  assert.deepEqual(restored.cinematic_profile, profile);
});
