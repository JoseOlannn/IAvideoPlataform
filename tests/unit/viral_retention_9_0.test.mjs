import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import path from "node:path";
import test from "node:test";

import {
  ACTION_CATALOG_3D,
  ACTION_SFX_MAP,
  evaluateAction3D,
  extractActionKeyframeEvents,
} from "../../src/lib/animation/actionEngine3d.mjs";
import { buildAudioTimeline } from "../../src/lib/audiovisual/audioStorytelling.mjs";
import { HOOK_TO_OPENING_MAP, planOpening } from "../../src/lib/audiovisual/openingDirector.mjs";
import { generateScenesFromScriptAndTimestamps } from "../../src/lib/director/visualSceneDirector.mjs";
import { optimizeRetentionPacing } from "../../src/lib/retention/pacingEngine.mjs";
import { evaluateRetentionQc } from "../../src/lib/retention/retentionQc.mjs";
import { analyzeScriptNarrative } from "../../src/lib/retention/scriptAnalyzer.mjs";
import {
  buildStorytellingArc,
  enrichScenesWithStorytelling,
} from "../../src/lib/retention/storytellingEngine.mjs";
import {
  detectForbiddenOpening,
  planFirst5Seconds,
  selectViralHookStrategy,
  VIRAL_HOOK_IDS,
  VIRAL_HOOK_STRATEGIES,
} from "../../src/lib/retention/viralHookEngine.mjs";
import {
  deserializeSceneRowFromDb,
  serializeSceneRowForDb,
} from "../../src/lib/supabase/sceneSyncCodec.mjs";

const ROOT = path.resolve(import.meta.dirname, "../..");

test("v9.0: Viral Hook Engine defines all 7 strategies and plans 0-1s / 1-3s / 3-5s", () => {
  assert.equal(VIRAL_HOOK_IDS.length, 7);
  for (const id of [
    "curiosity_hook",
    "shock_hook",
    "mystery_hook",
    "action_hook",
    "emotional_hook",
    "contradiction_hook",
    "outcome_hook",
  ]) {
    assert.ok(VIRAL_HOOK_STRATEGIES[id], `Missing strategy ${id}`);
    assert.ok(HOOK_TO_OPENING_MAP[id], `Missing opening map for ${id}`);
  }

  const sel = selectViralHookStrategy({
    scriptText: "No estás a oscuras: tu cuerpo brilla de verdad cada noche, pero tus ojos son incapaces de verlo.",
    genre: "curiosidades",
  });
  assert.equal(sel.strategyId, "contradiction_hook");

  const plan = planFirst5Seconds({
    scriptText: "El piso cuatro del hospital abandonado no existe en los planos.",
    topic: "El piso cuatro del hospital abandonado",
    genre: "misterio",
    strategy: VIRAL_HOOK_STRATEGIES.mystery_hook,
  });
  assert.equal(plan.windows.length, 3);
  assert.deepEqual(plan.windows[0].rangeMs, [0, 1100]);
  assert.deepEqual(plan.windows[1].rangeMs, [1100, 3100]);
  assert.deepEqual(plan.windows[2].rangeMs, [3100, 5000]);
  assert.equal(plan.windows[0].transition, "hard_cut");
  assert.equal(plan.windows[0].sfxAtMs, 20);
});

test("v9.0: detectForbiddenOpening blocks generic intros/black fades/idle and reconstructs preserving facts", () => {
  const weakScript =
    "Hola, hoy vamos a hablar de los acueductos romanos. Hace 2000 años construyeron 11 canales de agua sin bombas eléctricas. ¿Cómo lograban llevar el agua tantos kilómetros?";
  const det = detectForbiddenOpening(weakScript, [
    { transition: "fade", camera_motion: "static", characters_json: [{ id: "a", action_name: "idle" }] },
  ]);
  assert.equal(det.hasForbiddenOpening, true);
  assert.equal(det.hasCriticalViolation, true);
  assert.ok(det.violations.some((v) => v.code === "generic_greeting_intro"));
  assert.ok(det.violations.some((v) => v.code === "black_or_fade_opening"));
  assert.ok(det.violations.some((v) => v.code === "static_opening_camera"));
  assert.ok(det.violations.some((v) => v.code === "idle_opening_character"));

  const analysis = analyzeScriptNarrative({
    scriptText: weakScript,
    topic: "Acueductos romanos",
    genre: "historia",
  });
  assert.equal(analysis.weakOpeningDetected, true);
  assert.equal(analysis.reconstructionMeta.applied, true);
  assert.equal(analysis.reconstructionMeta.factPreservationCheck.preserved, true);
  assert.ok(!/^hola/i.test(analysis.recommendedScriptForProduction));
  assert.ok(analysis.recommendedScriptForProduction.includes("2000"));
  assert.ok(analysis.recommendedScriptForProduction.includes("11"));
  assert.ok(analysis.alternativeHook.strategyId !== analysis.primaryHook.strategyId);
  assert.ok(analysis.directedScriptWithVoiceCues.includes("[EMOCION:"));
});

test("v9.0: storytellingEngine builds all 6 psychological mechanisms and closes open loops", () => {
  const script =
    "¿Por qué un castillo medieval resistió 6 meses sin agua visible? Los invasores creían que la torre caería en pocos días. Pero bajo la montaña los canteros cavaron un pozo oculto. Al llegar el invierno, el hambre derrotó primero al ejército enemigo. Así el agua secreta salvó la fortaleza durante todo el asedio. ¿Habrías aguantado medio año encerrado?";
  const analysis = analyzeScriptNarrative({ scriptText: script, topic: "Castillo medieval", genre: "historia" });
  const arc = buildStorytellingArc({ scriptAnalysis: analysis, genre: "historia", topic: "Castillo medieval" });

  assert.ok(arc.openLoops.length >= 1);
  assert.equal(arc.openLoops[0].isClickbait, false);
  assert.ok(arc.openLoops[0].closedAtBeat !== null);
  assert.ok(arc.patternInterrupts.length >= 1);
  assert.ok(arc.informationGaps.length >= 1);
  assert.ok(arc.visualPayoffs.length >= 1);
  assert.equal(arc.hasProgressiveTension, true);
  assert.ok(arc.delayedReveal.beatIndex >= 2);
});

test("v9.0: pacingEngine splits slow openings, fixes static cameras/idle actors and preserves determinism", () => {
  const rawScenes = [
    {
      scene_order: 1,
      start_ms: 0,
      end_ms: 3600,
      background_id: "stage3d_world_hospital",
      shot_type: "wide",
      camera_motion: "static",
      transition: "fade",
      characters_json: [{ id: "vera", action_name: "idle" }],
    },
    {
      scene_order: 2,
      start_ms: 3600,
      end_ms: 8200,
      background_id: "stage3d_world_hospital",
      shot_type: "wide",
      camera_motion: "dolly_in",
      transition: "hard_cut",
      characters_json: [{ id: "vera", action_name: "inspect_flashlight" }],
    },
  ];
  const words = [
    { word: "El", startMs: 0, endMs: 180 },
    { word: "piso", startMs: 200, endMs: 450 },
    { word: "cuatro", startMs: 470, endMs: 850 },
    { word: "no", startMs: 1180, endMs: 1380 },
    { word: "existe", startMs: 1400, endMs: 1820 },
    { word: "en", startMs: 2500, endMs: 2650 },
    { word: "planos", startMs: 2700, endMs: 3200 },
  ];
  const res1 = optimizeRetentionPacing({ scenes: rawScenes, words, durationMs: 8200, format: "short" });
  const res2 = optimizeRetentionPacing({ scenes: rawScenes, words, durationMs: 8200, format: "short" });
  assert.deepEqual(res1, res2);
  assert.ok(res1.scenes.length >= 4);
  assert.equal(res1.scenes[0].transition, "hard_cut");
  assert.notEqual(res1.scenes[0].camera_motion, "static");
  assert.notEqual(res1.scenes[0].characters_json[0].action_name, "idle");
  assert.ok(res1.report.first5sBeatCount >= 2);
});

test("v9.0: 4 new expressive 3D actions, Foley map, opening hook map and sceneSyncCodec round-trip", () => {
  for (const act of ["react_fear", "discover_eureka", "duck_explosion", "heartfelt_gesture"]) {
    assert.ok(ACTION_CATALOG_3D.includes(act), `Missing action ${act}`);
    assert.ok((ACTION_SFX_MAP[act] || []).length >= 1, `Missing SFX map for ${act}`);
    const pose = evaluateAction3D({ action: act, t: 1.0, progress: 0.45, isSpeaking: true });
    assert.equal(pose.action, act);
    assert.ok(Number.isFinite(pose.hipY));
    const kfs = extractActionKeyframeEvents({
      start_ms: 0,
      end_ms: 2500,
      characters_json: [{ id: "a", action_name: act }],
    });
    assert.ok(kfs.length >= 1);
  }

  const opening = planOpening({ genre: "emocional", hookStrategy: "emotional_hook", topic: "El relojero" });
  assert.equal(opening.type, "impact_narration");

  const scene = {
    scene_order: 1,
    start_ms: 0,
    end_ms: 1800,
    background_id: "stage3d_world_house",
    camera_motion: "push_in_lento",
    transition: "hard_cut",
    retention_meta: {
      hookStrategy: "emotional_hook",
      isHookWindow: true,
      narrativeRole: "hook_impact",
      tensionLevel: 0.78,
      openLoopState: "opened",
    },
    characters_json: [],
  };
  const row = serializeSceneRowForDb(scene, "p-1", 1, { legacyFallback: true, hasMetadataColumn: false });
  const restored = deserializeSceneRowFromDb(row);
  assert.deepEqual(restored.retention_meta, scene.retention_meta);
});

test("v9.0: audioStorytelling + Python emotional_cinematic family + Retention QC honest separation", () => {
  const script =
    "Durante veinte años, el viejo relojero reparó cada noche el mismo reloj roto que nadie venía a recoger. En la calle fría, el recuerdo de su hija seguía latiendo en cada engranaje. Una noche, Clara tocó la puerta con la llave antigua y una carta guardada. El reloj volvió a sonar justo cuando ambos se abrazaron en silencio. ¿Qué objeto guarda tu recuerdo más fuerte?";
  const analysis = analyzeScriptNarrative({ scriptText: script, topic: "El relojero", genre: "emocional" });
  const arc = buildStorytellingArc({ scriptAnalysis: analysis, genre: "emocional", topic: "El relojero" });
  const words = script.split(/\s+/).map((w, i) => ({ word: w, startMs: i * 320, endMs: i * 320 + 270 }));
  const totalMs = words.length * 320 + 400;
  const scenes = enrichScenesWithStorytelling(
    generateScenesFromScriptAndTimestamps({
      slug: "test-emocional-v9",
      topic: "El relojero",
      genre: "emocional",
      scriptText: script,
      words,
      durationMs: totalMs,
      scriptAnalysis: analysis,
      storytellingArc: arc,
    }),
    arc,
    analysis
  );
  const timeline = buildAudioTimeline({
    slug: "test-emocional-v9",
    genre: "emocional",
    scenes,
    storytellingArc: arc,
    scriptAnalysis: analysis,
    durationMs: totalMs,
  });
  assert.ok(timeline.sfxEvents.some((e) => e.atMs <= 1000), "Missing first-second sonic identity");

  const passQc = evaluateRetentionQc({
    slug: "test-emocional-v9",
    scenes,
    captions: words,
    scriptText: script,
    scriptAnalysis: analysis,
    storytellingArc: arc,
    audioTimeline: timeline,
    audioReport: { passed: true, hasMusic: true, duckingApplied: true, integratedLufs: -16.4 },
  });
  assert.equal(passQc.passed, true, `Expected PASS, got defects: ${passQc.blockingDefects.join("; ")}`);
  assert.equal(passQc.estimatedMetrics.isEstimate, true);
  assert.equal(passQc.realPlatformMetrics.isEstimate, false);
  assert.equal(passQc.realPlatformMetrics.tiktok, null);
  assert.equal(passQc.realPlatformMetrics.youtubeShorts, null);
  assert.equal(passQc.realPlatformMetrics.instagramReels, null);

  // Critical blocker: clickbait / slow greeting / empty captions
  const failQc = evaluateRetentionQc({
    slug: "bad-video",
    scenes: [
      {
        scene_order: 1,
        start_ms: 0,
        end_ms: 4200,
        background_id: "room",
        shot_type: "wide",
        camera_motion: "static",
        transition: "fade",
        characters_json: [{ id: "x", action_name: "idle" }],
      },
    ],
    captions: [],
    scriptText: "Hola, hoy vamos a hablar de gatos.",
    storytellingArc: { openLoops: [{ id: "l1", closedAtBeat: null, isClickbait: true }], hasProgressiveTension: false },
  });
  assert.equal(failQc.passed, false);
  assert.ok(failQc.blockingDefects.length >= 4);

  const pyRes = spawnSync(
    "python",
    [
      "-c",
      "import sys; sys.path.insert(0, 'scripts'); from audio.music_composer import compose_genre_bed; buf, fam = compose_genre_bed(44100*4, 'emocional'); assert fam=='emotional_cinematic' and buf.shape==(44100*4, 2); print('OK', fam)",
    ],
    { cwd: ROOT, encoding: "utf8", windowsHide: true }
  );
  assert.equal(pyRes.status, 0, pyRes.stderr);
  assert.match(pyRes.stdout, /emotional_cinematic/);
});
