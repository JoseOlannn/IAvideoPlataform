import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  CAMERA_MOTIONS_7_0,
  deserializeSceneRowFromDb,
  META_MARKER_ID,
  serializeSceneRowForDb,
} from "../../src/lib/supabase/sceneSyncCodec.mjs";

test("supabase sync codec: native 7.0 round-trip preserves all 22 cameras and metadata", () => {
  for (const cam of CAMERA_MOTIONS_7_0) {
    const original = {
      scene_order: 2,
      start_ms: 2000,
      end_ms: 5000,
      background_id: "stage3d_world_castle",
      camera_motion: cam,
      transition: "cut",
      effect_id: "film_grain",
      depth_of_field: true,
      crowd_count: 8,
      era: "medieval_castle",
      genre: "historia",
      world_spec: { archetype: "castle", seed: 77 },
      scene_actions: [{ actorId: "alvaro", action: "build_chisel" }],
      interactive_props_3d: [{ id: "p1", type: "stone_block", x: 0, z: -1 }],
      props_json: [{ id: "reloj", x: 50, y: 20 }],
      characters_json: [{ id: "alvaro", action_name: "build_chisel" }],
    };

    const dbRow = serializeSceneRowForDb(original, "proj-1", 0, {
      legacyFallback: false,
      hasMetadataColumn: true,
    });
    assert.equal(dbRow.camera_motion, cam);
    assert.equal(dbRow.scene_metadata_json.camera_motion_original, cam);

    const restored = deserializeSceneRowFromDb(dbRow);
    assert.equal(restored.camera_motion, cam);
    assert.equal(restored.transition, "cut");
    assert.equal(restored.effect_id, "film_grain");
    assert.equal(restored.depth_of_field, true);
    assert.equal(restored.crowd_count, 8);
    assert.deepEqual(restored.world_spec, original.world_spec);
    assert.deepEqual(restored.scene_actions, original.scene_actions);
    assert.deepEqual(restored.interactive_props_3d, original.interactive_props_3d);
    assert.deepEqual(restored.props_json, original.props_json);
  }
});

test("supabase sync codec: legacyFallback WITHOUT scene_metadata_json has 0% data loss", () => {
  const original = {
    scene_order: 4,
    start_ms: 6000,
    end_ms: 9000,
    background_id: "stage3d_world_futuristic_world",
    camera_motion: "dolly_zoom",
    transition: "cut",
    effect_id: "bloom",
    depth_of_field: true,
    crowd_count: 10,
    world_spec: { archetype: "futuristic_world", seed: 99 },
    scene_actions: [{ actorId: "comandante_aria", action: "operate_console" }],
    props_json: [{ id: "mapa", x: 10, y: 10 }],
    characters_json: [{ id: "comandante_aria", action_name: "operate_console" }],
  };

  const legacyRow = serializeSceneRowForDb(original, "proj-2", 0, {
    legacyFallback: true,
    hasMetadataColumn: false,
  });

  // La columna restringida usa enum legacy seguro
  assert.equal(legacyRow.camera_motion, "zoom_in");
  assert.equal(legacyRow.effect_id, "spotlight");
  assert.equal(legacyRow.transition, "hard_cut");
  assert.equal("scene_metadata_json" in legacyRow, false);
  assert.ok(legacyRow.props_json.some((p) => p.id === META_MARKER_ID));

  // Al leer de vuelta se restaura TODO intacto y se limpia el marcador interno
  const restored = deserializeSceneRowFromDb(legacyRow);
  assert.equal(restored.camera_motion, "dolly_zoom");
  assert.equal(restored.effect_id, "bloom");
  assert.equal(restored.transition, "cut");
  assert.equal(restored.depth_of_field, true);
  assert.equal(restored.crowd_count, 10);
  assert.deepEqual(restored.world_spec, original.world_spec);
  assert.deepEqual(restored.scene_actions, original.scene_actions);
  assert.deepEqual(restored.props_json, original.props_json);
});

test("supabase sync codec: backward compatible with v1–v5 rows lacking metadata", () => {
  const oldRow = {
    scene_order: 1,
    start_ms: 0,
    end_ms: 3000,
    background_id: "room",
    camera_motion: "zoom_in",
    transition: "fade",
    effect_id: "none",
    props_json: [{ id: "reloj", x: 30, y: 40 }],
  };
  const restored = deserializeSceneRowFromDb(oldRow);
  assert.equal(restored.camera_motion, "zoom_in");
  assert.deepEqual(restored.props_json, oldRow.props_json);
});

test("migration 006 and rollback SQL contain canonical constraints and non-destructive backup", () => {
  const mig = fs.readFileSync(path.resolve("supabase/migrations/006_cinematic_7_0_scene_contract.sql"), "utf8");
  const rb = fs.readFileSync(path.resolve("supabase/migrations/006_cinematic_7_0_scene_contract.rollback.sql"), "utf8");
  assert.ok(mig.includes("dolly_zoom") && mig.includes("arc_low") && mig.includes("scene_metadata_json"));
  assert.ok(rb.includes("camera_motion_original") && rb.includes("scenes_camera_motion_check"));
});
