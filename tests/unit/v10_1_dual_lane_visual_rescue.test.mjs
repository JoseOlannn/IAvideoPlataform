import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { enforceSeatSupportRule } from "../../src/lib/director/autoPlacementSolver.mjs";
import { forgeIllustratedPackForProject } from "../../src/lib/illustrated/illustratedAssetForge.mjs";
import { resolveVisualLane } from "../../src/lib/visualStyleRouter.mjs";
import {
  deserializeSceneRowFromDb,
  serializeSceneRowForDb,
} from "../../src/lib/supabase/sceneSyncCodec.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..", "..");

test("v10.1 Dual-Lane router routes fantasy/emotional/suspense -> illustrated_25d and science/aviation/diorama -> clean_3d", () => {
  assert.equal(resolveVisualLane({ genre: "fantasia", topic: "La puerta de Ciudad Perdida" }), "illustrated_25d");
  assert.equal(resolveVisualLane({ genre: "emocional", topic: "El último reloj de la cumbre" }), "illustrated_25d");
  assert.equal(resolveVisualLane({ genre: "misterio", topic: "El faro abandonado" }), "illustrated_25d");
  assert.equal(resolveVisualLane({ genre: "ciencia", topic: "Por qué los aviones nunca vuelan en línea recta sobre el mapa" }), "clean_3d");
  assert.equal(resolveVisualLane({ genre: "historia", topic: "Tenochtitlán", assetLibraryMode: true }), "clean_3d");
  assert.equal(resolveVisualLane({ genre: "ciencia", renderLane: "illustrated_25d" }), "illustrated_25d");
});

test("v10.1 illustratedAssetForge: creates 2.5D SVG/blueprint/preview pack and reuses on continuation (usageCount >= 2)", () => {
  const tmpLib = fs.mkdtempSync(path.join(os.tmpdir(), "iav-25d-lib-"));
  const tmpP1 = fs.mkdtempSync(path.join(os.tmpdir(), "iav-25d-p1-"));
  const tmpP2 = fs.mkdtempSync(path.join(os.tmpdir(), "iav-25d-p2-"));
  try {
    const r1 = forgeIllustratedPackForProject({
      slug: "test-watchmaker-1",
      topic: "El último reloj de la cumbre",
      scriptText: "El relojero limpió cada pieza de bronce en la cumbre.",
      genre: "emocional",
      projectDir: tmpP1,
      libraryRoot: tmpLib,
    });
    assert.equal(r1.createdCount, 3);
    assert.equal(r1.reusedCount, 0);
    assert.ok(fs.existsSync(path.join(tmpP1, "asset_usage_report.json")));
    for (const a of r1.assets) {
      assert.ok(a.svgPath && fs.existsSync(path.resolve(ROOT, a.svgPath)), `missing svg: ${a.svgPath}`);
    }

    const r2 = forgeIllustratedPackForProject({
      slug: "test-watchmaker-noche-continuacion",
      topic: "Regreso nocturno con vela al taller del relojero",
      scriptText: "Esa noche volvió a encender la vela junto al reloj antiguo.",
      genre: "emocional",
      projectDir: tmpP2,
      libraryRoot: tmpLib,
    });
    assert.ok(r2.reusedCount >= 2, `Expected >=2 reused, got ${r2.reusedCount}`);
    const char2 = r2.assets.find((a) => a.role === "character");
    const world2 = r2.assets.find((a) => a.role === "world");
    assert.equal(char2?.reused, true);
    assert.ok((char2?.usageCount || 0) >= 2);
    assert.equal(world2?.reused, true);
    assert.ok((world2?.usageCount || 0) >= 2);
  } finally {
    fs.rmSync(tmpLib, { recursive: true, force: true });
    fs.rmSync(tmpP1, { recursive: true, force: true });
    fs.rmSync(tmpP2, { recursive: true, force: true });
  }
});

test("v10.1 enforceSeatSupportRule: converts unsupported 'sit' to grounded gesture and grounds floating actor", () => {
  const scenes = [
    {
      scene_order: 1,
      interactive_props_3d: [],
      characters_json: [{ id: "m", action_name: "sit", world_y: 0.35 }],
    },
    {
      scene_order: 2,
      illustrated_spec: { hasSeat: true },
      characters_json: [{ id: "m", action_name: "sit", world_y: 0 }],
    },
  ];
  const { scenes: out, fixes } = enforceSeatSupportRule(scenes);
  assert.ok(fixes >= 2);
  assert.notEqual(out[0].characters_json[0].action_name, "sit");
  assert.equal(out[0].characters_json[0].world_y, 0);
  assert.equal(out[1].characters_json[0].action_name, "sit");
});

test("v10.1 sceneSyncCodec preserves render_lane and illustrated_spec losslessly", () => {
  const ill = { theme: "watchmaker_workshop", propKind: "antique_pocket_watch", hasGlasses: true, hasSeat: true };
  const row = serializeSceneRowForDb(
    {
      scene_order: 0,
      start_ms: 0,
      end_ms: 1500,
      background_id: "illustrated_25d_watchmaker_workshop",
      camera_motion: "push_in_lento",
      render_lane: "illustrated_25d",
      illustrated_spec: ill,
    },
    "p-1",
    0,
    { legacyFallback: true, hasMetadataColumn: false }
  );
  const restored = deserializeSceneRowFromDb(row);
  assert.equal(restored.render_lane, "illustrated_25d");
  assert.deepEqual(restored.illustrated_spec, ill);
});

test("v10.1 qc_narrative_visual.py blocks primitive fallback, blinking glasses, non-Egypt nemes and airborne sit (exit 2)", () => {
  const slug = "_tmp_v10_1_qc_block";
  const dir = path.join(ROOT, "public", "proyectos", slug);
  fs.mkdirSync(dir, { recursive: true });
  try {
    fs.writeFileSync(path.join(dir, "script.txt"), "Nadie había despertado este sello turquesa en tres siglos.", "utf8");
    fs.writeFileSync(path.join(dir, "project_config.json"), JSON.stringify({ format: "short", genre: "fantasia" }), "utf8");
    fs.writeFileSync(
      path.join(dir, "timestamps.json"),
      JSON.stringify({ durationMs: 3200, words: [{ word: "Nadie", startMs: 0, endMs: 250 }] }),
      "utf8"
    );
    fs.writeFileSync(
      path.join(dir, "scenes.json"),
      JSON.stringify([
        {
          scene_order: 1,
          start_ms: 0,
          end_ms: 1400,
          background_id: "stage3d_checkerboard",
          shot_type: "closeup",
          camera_motion: "dolly_zoom",
          banner_text: "SELLO DE PIEDRA",
          characters_json: [
            { id: "mateo", species: "human", body_plan: "quadruped", accessory: "glasses", hair_style: "nemes", action_name: "sit", world_y: 0.4, rig_type: "modular_forge_3d" },
          ],
        },
        {
          scene_order: 2,
          start_ms: 1400,
          end_ms: 2800,
          background_id: "illustrated_25d_lost_city_temple",
          shot_type: "medium",
          camera_motion: "orbit_hero",
          banner_text: "LUZ TURQUESA",
          characters_json: [
            { id: "mateo", species: "human", body_plan: "biped", accessory: "none", hair_style: "short", action_name: "walk", world_y: 0, rig_type: "modular_forge_3d" },
          ],
        },
      ]),
      "utf8"
    );
    const res = spawnSync(
      "python",
      ["scripts/qc_narrative_visual.py", "--slug", slug, "--skip-mp4", "--enforce-v10"],
      { cwd: ROOT, encoding: "utf8" }
    );
    assert.equal(res.status, 2);
    const parsed = JSON.parse(res.stdout);
    assert.equal(parsed.v10BlockingQc.checks.no_primitive_fallback_check.passed, false);
    assert.equal(parsed.v10BlockingQc.checks.accessory_temporal_consistency_check.passed, false);
    assert.equal(parsed.v10BlockingQc.checks.pose_ground_support_check.passed, false);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
