import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { writeViral5StepStory, POSTIT_5_STEP_SCRIPT } from "../../src/lib/retention/viralScriptWriter.mjs";
import { forgeOrReuseCard25DWorld } from "../../src/lib/stylePacks/cards25dWorldForge.mjs";
import { buildCards25DTimeline } from "../../src/lib/stylePacks/cards25dTimelineBuilder.mjs";
import { resolveVisualLane } from "../../src/lib/visualStyleRouter.mjs";
import {
  deserializeSceneRowFromDb,
  serializeSceneRowForDb,
} from "../../src/lib/supabase/sceneSyncCodec.mjs";

test("v11.1 router & Illustrated25DPack source invariants (9 roles, 13 exprs, front-face clamp)", () => {
  assert.equal(resolveVisualLane({ renderLane: "illustrated_25d_cards" }), "illustrated_25d_cards");
  assert.equal(resolveVisualLane({ stylePack: "illustrated_25d_cards" }), "illustrated_25d_cards");

  const src = fs.readFileSync(
    path.resolve(process.cwd(), "src/remotion/stylePacks/Illustrated25DPack.tsx"),
    "utf8"
  );
  assert.equal(/requestAnimationFrame\s*\(/.test(src), false, "Must be deterministic without rAF");
  assert.equal(/performance\.now\s*\(/.test(src), false, "Must not use performance.now()");
  assert.ok(src.includes("clampFrontFacingCamera"));
  assert.ok(src.includes("#241726"));
  for (const role of ["inventor", "scientist", "executive", "woman", "man", "grandma", "youngman", "youngwoman", "kid"]) {
    assert.ok(src.includes(`${role}:`), `Missing role ${role}`);
  }
  for (const ex of ["neutral", "happy", "fake", "sad", "smirk", "worried", "surprised", "closed", "wink", "angry", "smug", "tired", "proud"]) {
    assert.ok(src.includes(`${ex}:`), `Missing expression ${ex}`);
  }
});

test("v11.1 story_5_acts_viral formula produces contradiction hook, exact numbers, and 5-step arc", () => {
  const res = writeViral5StepStory({ topic: "cómo un error de pegamento creó el Post-it" });
  assert.equal(res.mode, "story_5_acts_viral");
  assert.equal(res.steps, 5);
  assert.ok(res.wordCount >= 100 && res.wordCount <= 165, `Unexpected word count: ${res.wordCount}`);
  assert.equal(/había una vez|hoy te voy a contar|¿cómo es posible\?/i.test(res.script), false);
  assert.ok(/50 mil millones|49 páginas|200 bloques|cinco años|siete días/i.test(res.script));
  assert.ok(/resulta que/i.test(res.script));
});

test("v11.1 cards25dWorldForge creates and reuses world in assets/library/worlds (usageCount >= 2)", () => {
  const tmpLib = fs.mkdtempSync(path.join(os.tmpdir(), "iav-cards25d-"));
  try {
    const first = forgeOrReuseCard25DWorld({
      worldKind: "lab_office_1974",
      projectSlug: "test-a",
      topic: "post-it test",
      libraryRoot: tmpLib,
    });
    assert.equal(first.action, "created");
    assert.equal(first.reused, false);

    const second = forgeOrReuseCard25DWorld({
      worldKind: "lab_office_1974",
      projectSlug: "test-b",
      topic: "post-it sequel",
      libraryRoot: tmpLib,
    });
    assert.equal(second.action, "reused");
    assert.equal(second.reused, true);
    assert.ok(second.entry.usageCount >= 2);
  } finally {
    fs.rmSync(tmpLib, { recursive: true, force: true });
  }
});

test("v11.1 cards25dTimelineBuilder & sceneSyncCodec lossless round-trip", () => {
  const words = POSTIT_5_STEP_SCRIPT.split(/\s+/).map((word, idx) => ({
    word,
    startMs: idx * 320,
    endMs: idx * 320 + 280,
  }));
  const scenes = buildCards25DTimeline({ words, durationMs: words.length * 320 + 200 });
  assert.ok(scenes.length >= 10);
  for (const sc of scenes) {
    assert.equal(sc.render_lane, "illustrated_25d_cards");
    assert.ok(sc.end_ms - sc.start_ms >= 1500, `Scene ${sc.scene_order} shorter than 1.5s`);
  }
  const row = serializeSceneRowForDb(scenes[0], "proj-x", 0, { legacyFallback: true, hasMetadataColumn: false });
  const restored = deserializeSceneRowFromDb(row);
  assert.equal(restored.render_lane, "illustrated_25d_cards");
  assert.deepEqual(restored.cards_25d_spec, scenes[0].cards_25d_spec);
});

test("v11.1 patch_scene.mjs modifies only the targeted scene and versions v1 -> v2", () => {
  const slug = "_tmp_test_patch_scene_11_1";
  const dir = path.resolve(process.cwd(), "public/proyectos", slug);
  fs.mkdirSync(dir, { recursive: true });
  try {
    const words = POSTIT_5_STEP_SCRIPT.split(/\s+/).map((word, idx) => ({
      word,
      startMs: idx * 300,
      endMs: idx * 300 + 260,
    }));
    const scenes = buildCards25DTimeline({ words, durationMs: words.length * 300 + 200 });
    fs.writeFileSync(path.join(dir, "scenes.json"), JSON.stringify(scenes, null, 2));

    const targetAtSec = (scenes[2].start_ms + 500) / 1000;
    const res = spawnSync(
      "node",
      ["scripts/patch_scene.mjs", "--slug", slug, "--at", String(targetAtSec), "--note", "bajar camara", "--set-cam-y", "1.35", "--set-prop-scale", "1.22"],
      { cwd: process.cwd(), encoding: "utf8" }
    );
    assert.equal(res.status, 0, res.stderr);
    assert.ok(fs.existsSync(path.join(dir, "scenes.v1.json")));
    assert.ok(fs.existsSync(path.join(dir, "scenes.v2.json")));
    assert.ok(fs.existsSync(path.join(dir, "patch_history.json")));

    const v1 = JSON.parse(fs.readFileSync(path.join(dir, "scenes.v1.json"), "utf8"));
    const v2 = JSON.parse(fs.readFileSync(path.join(dir, "scenes.v2.json"), "utf8"));
    assert.equal(v2[2].cards_25d_spec.camera.fromPos[1], 1.35);
    assert.equal(v2[2].cards_25d_spec.heroProp.scale, 1.22);
    // All untouched scenes MUST remain byte-identical
    assert.equal(JSON.stringify(v1[0]), JSON.stringify(v2[0]));
    assert.equal(JSON.stringify(v1[1]), JSON.stringify(v2[1]));
    assert.equal(JSON.stringify(v1[3]), JSON.stringify(v2[3]));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("v11.1 qc_narrative_visual.py blocks backface camera and oversized props (exit 2)", () => {
  const slug = "_tmp_test_cards_qc_11_1";
  const dir = path.resolve(process.cwd(), "public/proyectos", slug);
  fs.mkdirSync(dir, { recursive: true });
  try {
    const badScenes = [
      {
        scene_order: 1,
        start_ms: 0,
        end_ms: 3000,
        render_lane: "illustrated_25d_cards",
        background_id: "world_cards25d_lab_office_1974",
        banner_text: "TEST",
        narration_excerpt: "Hola mundo",
        characters_json: [{ id: "spencer", x: 50, y: 72, z_depth: 0.2, speaking: true }],
        cards_25d_spec: {
          worldKind: "lab_office_1974",
          camera: { fromPos: [0, 1.5, -1.0], toPos: [0, 1.5, -1.2], fromLook: [0, 1.2, 0], toLook: [0, 1.2, 0] },
          characters: [{ id: "spencer", role: "inventor", x: 0, z: 0.2, expression: "neutral" }],
          heroProp: { kind: "sticky_note_pad", x: 0, z: -0.4, scale: 3.5 },
        },
      },
    ];
    fs.writeFileSync(path.join(dir, "scenes.json"), JSON.stringify(badScenes, null, 2));
    const res = spawnSync("python", ["scripts/qc_narrative_visual.py", "--slug", slug, "--skip-mp4"], {
      cwd: process.cwd(),
      encoding: "utf8",
    });
    assert.equal(res.status, 2, `Expected exit 2, got ${res.status}: ${res.stdout} ${res.stderr}`);
    const report = JSON.parse(fs.readFileSync(path.join(dir, "narrative_visual_qc.json"), "utf8"));
    const joined = JSON.stringify(report);
    assert.ok(joined.includes("card_backface_visibility_check"));
    assert.ok(joined.includes("prop_scale_and_chronology_check"));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
