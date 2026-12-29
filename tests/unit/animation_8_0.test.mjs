import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { spawnSync } from "node:child_process";

import {
  easeAnticipate,
  easeOvershoot,
  evaluateAction3D,
  evaluateFourPhaseCycle,
  extractActionKeyframeEvents,
  springSettle,
} from "../../src/lib/animation/actionEngine3d.mjs";
import {
  evaluateSpeechBeatAtTime,
  extractSpeechBeats,
} from "../../src/lib/animation/speechBeatDirector.mjs";
import { buildAudioTimeline } from "../../src/lib/audiovisual/audioStorytelling.mjs";
import { chooseCinematicFraming7 } from "../../src/lib/director/cinematicDirector.mjs";
import {
  deserializeSceneRowFromDb,
  serializeSceneRowForDb,
} from "../../src/lib/supabase/sceneSyncCodec.mjs";
import {
  isZeroGhostTransition,
} from "../../src/lib/video/bannerContinuity.mjs";

const ROOT = path.resolve(import.meta.dirname, "../..");

test("v8.0: speechBeatDirector detects pauses, numbers, punctuation and saccades deterministically", () => {
  const words = [
    { word: "Mira", startMs: 0, endMs: 250 },
    { word: "2,500", startMs: 600, endMs: 950 },
    { word: "toneladas!", startMs: 980, endMs: 1400 },
    { word: "Enorme", startMs: 1800, endMs: 2150 },
  ];
  const tl1 = extractSpeechBeats(words, 0, 2500, "2,500 TONELADAS");
  const tl2 = extractSpeechBeats(words, 0, 2500, "2,500 TONELADAS");
  assert.deepEqual(tl1, tl2);
  assert.ok(tl1.beats.some((b) => b.kind === "hand_chop"));
  assert.ok(tl1.beats.some((b) => b.kind === "brow_lift"));
  assert.ok(tl1.saccades.length >= 2);
  const sample = evaluateSpeechBeatAtTime(tl1, 0.72);
  assert.ok(Math.abs(sample.handChop) > 0);
});

test("v8.0: actionEngine3d provides 4-phase easing, handPoseR/L and exact keyframe events", () => {
  assert.ok(evaluateFourPhaseCycle(0.08) < 0, "anticipation phase should counter-move");
  assert.ok(evaluateFourPhaseCycle(0.62) > 1.0, "overshoot phase should exceed 1.0");
  assert.ok(Number.isFinite(easeAnticipate(0.3)));
  assert.ok(Number.isFinite(easeOvershoot(0.5)));
  assert.ok(Number.isFinite(springSettle(0.8)));

  const pose = evaluateAction3D({ action: "build_chisel", t: 1.2, progress: 0.4, isSpeaking: false });
  assert.equal(pose.handPoseR, "grip");
  assert.equal(pose.handPoseL, "grip");
  assert.ok(pose.anticipationSquash >= 0.94 && pose.anticipationSquash <= 1.08);

  const kfs = extractActionKeyframeEvents({
    start_ms: 0,
    end_ms: 2600,
    characters_json: [{ id: "khepri", action_name: "build_chisel" }],
  });
  assert.ok(kfs.length >= 4);
  assert.ok(kfs.every((e) => e.type === "impact" && e.sfx === "chisel_strike"));
});

test("v8.0: cinematicDirector routes comic_3d by genre and assigns zero-ghost transitions", () => {
  const c1 = chooseCinematicFraming7({
    beatText: "¡El gato cayó de pie otra vez!",
    beatIndex: 0,
    totalBeats: 6,
    genre: "comedia",
  });
  assert.equal(c1.render_mode, "comic_3d");
  assert.equal(c1.transition, "hard_cut");

  const c2 = chooseCinematicFraming7({
    beatText: "En realidad gira 180 grados en 0.3 segundos",
    beatIndex: 1,
    totalBeats: 6,
    genre: "comedia",
    prevScene: { shot_type: c1.shot_type, camera_motion: c1.camera_motion, background_id: "kitchen" },
  });
  assert.ok(isZeroGhostTransition(c2.transition));
  assert.ok(c2.kinetic_overlay?.counter?.value);

  const h = chooseCinematicFraming7({
    beatText: "La pirámide se alzó hacia el sol",
    beatIndex: 4,
    totalBeats: 6,
    genre: "historia",
  });
  assert.equal(h.render_mode, "historical_3d");
  assert.equal(h.transition, "zoom_punch");
});

test("v8.0: sceneSyncCodec lossless round-trips new v8.0 transitions and kinetic_overlay", () => {
  const scene = {
    scene_order: 2,
    start_ms: 2500,
    end_ms: 5200,
    background_id: "stage3d_egypt_pyramid_site",
    camera_motion: "orbit_hero",
    transition: "zoom_punch",
    kinetic_overlay: {
      counter: { value: "2.5 TONELADAS", label: "Bloque caliza", accent: "#FACC15" },
      speed_lines: true,
    },
    characters_json: [],
  };
  const row = serializeSceneRowForDb(scene, "proj-1", 2, { hasMetadataColumn: true });
  // Safe DB column value while preserving exact v8.0 transition in metadata
  assert.equal(row.transition, "zoom_in");
  const restored = deserializeSceneRowFromDb(row);
  assert.equal(restored.transition, "zoom_punch");
  assert.equal(restored.kinetic_overlay.counter.value, "2.5 TONELADAS");
});

test("v8.0: audioStorytelling places exact keyframe Foley (<=60ms) and audio_engine synthesizes new SFX", () => {
  const tl = buildAudioTimeline({
    slug: "test-v8-foley",
    genre: "historia",
    scenes: [
      {
        scene_order: 1,
        start_ms: 0,
        end_ms: 2600,
        transition: "hard_cut",
        characters_json: [{ id: "khepri", action_name: "build_chisel", x: 50 }],
      },
      {
        scene_order: 2,
        start_ms: 2600,
        end_ms: 5200,
        transition: "whip_pan",
        characters_json: [{ id: "hemiunu", action_name: "point_explain", x: 50 }],
      },
      {
        scene_order: 3,
        start_ms: 5200,
        end_ms: 7800,
        transition: "zoom_punch",
        characters_json: [{ id: "hemiunu", action_name: "react_shock", x: 50 }],
      },
    ],
  });
  assert.ok(tl.actionKeyframes.length >= 2);
  for (const kf of tl.actionKeyframes.filter((k) => k.type === "impact")) {
    const matched = tl.sfxEvents.some((ev) => ev.sfx === kf.sfx && Math.abs(ev.atMs - kf.atMs) <= 60);
    assert.ok(matched, `Missing exact SFX for keyframe ${kf.sfx}@${kf.atMs}`);
  }
  assert.ok(tl.sfxEvents.some((e) => e.sfx === "whip_whoosh"));
  assert.ok(tl.sfxEvents.some((e) => e.sfx === "twist_riser"));
  assert.ok(tl.sfxEvents.some((e) => e.sfx === "reveal_hit"));

  const pyRes = spawnSync(
    "python",
    [
      "-c",
      "import sys; sys.path.insert(0, 'scripts'); import audio_engine as ae; [ae.synth_sfx(k) for k in ('whip_whoosh','twist_riser','reveal_hit')]; print('OK')",
    ],
    { cwd: ROOT, encoding: "utf8", windowsHide: true }
  );
  assert.equal(pyRes.status, 0, pyRes.stderr);
  assert.match(pyRes.stdout, /OK/);
});

test("v8.0: model registry blocks KayKit RPG outside fantasy and SkinnedActor3D fallback exists", () => {
  const reg = JSON.parse(
    fs.readFileSync(path.join(ROOT, "public/assets/models/registry.json"), "utf8")
  );
  assert.ok(reg.models.length >= 5);
  assert.ok(reg.models.every((m) => m.blockedOutsideFantasy === true && m.license === "CC0"));
  assert.ok(fs.existsSync(path.join(ROOT, "src/remotion/three/SkinnedActor3D.tsx")));
});
