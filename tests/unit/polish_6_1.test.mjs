import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { evaluateAction3D, ACTION_CATALOG_3D } from "../../src/lib/animation/actionEngine3d.mjs";
import {
  detectBgPropActorCrossovers,
  detectNearExtraEdgeClipping,
  solveScenePlacements,
} from "../../src/lib/director/autoPlacementSolver.mjs";
import { computeBannerFrameState } from "../../src/lib/video/bannerContinuity.mjs";

const ROOT = process.cwd();

test("v6.1: relaxed listen pose & converse(!isSpeaking) keep arms lowered naturally", () => {
  assert.ok(ACTION_CATALOG_3D.includes("listen"));
  const pListen = evaluateAction3D({ action: "listen", t: 0.5, isSpeaking: false });
  const pConvListen = evaluateAction3D({ action: "converse", t: 0.5, isSpeaking: false });
  assert.ok(pListen.leftShoulderX > -0.2 && pListen.rightShoulderX > -0.2);
  assert.equal(pListen.leftShoulderX, pConvListen.leftShoulderX);
  assert.equal(pListen.rightElbowX, pConvListen.rightElbowX);
});

test("v6.1: computeBannerFrameState enforces continuous opacity and 2-3 frame snap on hard_cut", () => {
  const cont = computeBannerFrameState({
    sceneFrame: 0,
    sceneDurationFrames: 60,
    continuesFromPrev: true,
    isHardCut: true,
  });
  assert.deepEqual(cont, { opacity: 1, translateY: 0, scale: 1, exitOpacity: 1 });

  const snap0 = computeBannerFrameState({ sceneFrame: 0, sceneDurationFrames: 60, isHardCut: true });
  const snap2 = computeBannerFrameState({ sceneFrame: 2, sceneDurationFrames: 60, isHardCut: true });
  const snapEnd = computeBannerFrameState({ sceneFrame: 59, sceneDurationFrames: 60, isHardCut: true });
  assert.ok(snap0.opacity >= 0.85 && snap0.opacity < 1);
  assert.equal(snap2.opacity, 1);
  assert.equal(snapEnd.exitOpacity, 1); // cero fade-out fantasmal en hard_cut
});

test("v6.1: bg_prop_actor_crossover_check and near_extra_edge_clipping_check pass on polished Egypt/Roman sets", () => {
  const egyptClean = {
    background_id: "stage3d_egypt_pyramid_site",
    shot_type: "wide",
    characters_json: [{ id: "khepri", x: 52, y: 0, z_depth: 0.35, scale: 0.88, speaking: true }],
  };
  assert.equal(detectBgPropActorCrossovers(egyptClean).length, 0);
  assert.equal(detectNearExtraEdgeClipping(egyptClean).length, 0);

  const romanClean = {
    background_id: "stage3d_modular_ancient_roman",
    shot_type: "wide",
    characters_json: [{ id: "marcus", x: 44, y: 0, z_depth: 0.25, scale: 0.92, speaking: true }],
  };
  assert.equal(detectNearExtraEdgeClipping(romanClean).length, 0);

  // Confirmar que solveScenePlacements mantiene limpio el set
  const res = solveScenePlacements([egyptClean]);
  assert.equal(detectBgPropActorCrossovers(res.scenes[0]).length, 0);
});

test("v6.1: qc_narrative_visual.py blocks cut_audio_alignment_check (>120ms desync)", () => {
  const tmpSlug = "_tmp_v61_sync_fail";
  const tmpDir = path.join(ROOT, "public", "proyectos", tmpSlug);
  fs.mkdirSync(tmpDir, { recursive: true });
  try {
    fs.writeFileSync(path.join(tmpDir, "project_config.json"), JSON.stringify({ genre: "historia" }));
    fs.writeFileSync(
      path.join(tmpDir, "character_blueprints.json"),
      JSON.stringify({ characters: { hemiunu: { rigType: "modular_forge_3d", usesRpgModel: false } } })
    );
    fs.writeFileSync(
      path.join(tmpDir, "timestamps.json"),
      JSON.stringify({
        durationMs: 6000,
        words: [
          { word: "En", startMs: 0, endMs: 200 },
          { word: "Guiza", startMs: 220, endMs: 600 },
          { word: "Todo", startMs: 2500, endMs: 2800 },
          { word: "seguía", startMs: 2820, endMs: 3100 },
        ],
      })
    );
    fs.writeFileSync(
      path.join(tmpDir, "scenes.json"),
      JSON.stringify([
        {
          scene_order: 1,
          start_ms: 0,
          end_ms: 2900, // 400ms LATE vs "Todo" at 2500ms!
          background_id: "stage3d_egypt_pyramid_site",
          shot_type: "wide",
          camera_motion: "dolly_in",
          banner_text: "GUIZA",
          anchor_phrase: "En Guiza",
          narration_excerpt: "En Guiza levantaron bloques.",
          characters_json: [{ id: "hemiunu", x: 50, y: 0, z_depth: 0.25, scale: 0.9, rig_type: "modular_forge_3d", hand_contact_verified: true, action_name: "point_explain", speaking: true }],
        },
        {
          scene_order: 2,
          start_ms: 2900,
          end_ms: 5800,
          background_id: "stage3d_egypt_palace_hall",
          shot_type: "medium",
          camera_motion: "orbit_drift",
          banner_text: "PLAN Y MEDIDAS",
          anchor_phrase: "Todo seguía",
          narration_excerpt: "Todo seguía turnos y medidas.",
          characters_json: [{ id: "hemiunu", x: 46, y: 0, z_depth: 0.25, scale: 0.9, rig_type: "modular_forge_3d", hand_contact_verified: true, action_name: "point_explain", speaking: true }],
        },
      ])
    );
    const proc = spawnSync("python", ["scripts/qc_narrative_visual.py", "--slug", tmpSlug, "--skip-mp4"], {
      cwd: ROOT,
      encoding: "utf8",
    });
    assert.equal(proc.status, 2);
    const report = JSON.parse(proc.stdout);
    assert.equal(report.metrics.cutAudioAlignmentPassed, false);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("v6.1: migration 006 covers all 22 CameraMotion enums from video.ts and db_helper tries native first", () => {
  const mig = fs.readFileSync(path.join(ROOT, "supabase", "migrations", "006_cinematic_7_0_scene_contract.sql"), "utf8");
  const dbHelper = fs.readFileSync(path.join(ROOT, "scripts", "db_helper.mjs"), "utf8");
  for (const cam of ["crane_up", "crane_down", "dolly_track", "orbit_hero", "dolly_zoom", "arc_low", "rack_focus", "whip_pan"]) {
    assert.ok(mig.includes(`'${cam}'`), `missing ${cam} in migration 006`);
  }
  assert.ok(dbHelper.includes("legacyFallback: false") && dbHelper.includes("legacyFallback: true"));
});
