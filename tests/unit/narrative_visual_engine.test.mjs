import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

import {
  ACTION_CATALOG_3D,
  HAND_SOCKET_CONFIG,
  clampArmAnglesSafe,
  evaluateAction3D,
} from "../../src/lib/animation/actionEngine3d.mjs";
import { formatCaptionNumbers } from "../../src/lib/captions/numberFormatter.mjs";
import {
  validateActorEdgeMarginAndCollisions,
  validateBannerNumberConsistency,
  validateSceneContract,
  validateSemanticSceneAlignment,
} from "../../src/lib/director/sceneContract.mjs";
import {
  alignScenesToTimestamps,
  buildCastBible,
  directNarrativeScenes,
} from "../../src/lib/director/visualSceneDirector.mjs";
import { directVideoProduction } from "../../src/lib/director/creativeDirector.mjs";

const ROOT = process.cwd();

test("ActionEngine3D expone 17 acciones deterministas, handSocket y límites anti-clipping", () => {
  assert.equal(ACTION_CATALOG_3D.length, 17);
  const a1 = evaluateAction3D({ action: "build_chisel", progress: 0.45, t: 1.2 });
  const a2 = evaluateAction3D({ action: "build_chisel", progress: 0.45, t: 1.2 });
  assert.deepEqual(a1, a2);

  // handSocket validado para mazo/cincel/linterna/cuerda
  assert.ok(HAND_SOCKET_CONFIG.mallet.headClearanceMin >= 0.4);
  assert.ok(HAND_SOCKET_CONFIG.flashlight.headClearanceMin >= 0.4);
  assert.ok(HAND_SOCKET_CONFIG.rope.side === "both");

  // Límites anti-clipping
  const safeL = clampArmAnglesSafe({ shoulderX: -3.5, shoulderZ: 0.01, elbowX: 0.5, side: "left" });
  assert.ok(safeL.shoulderZ >= 0.24 && safeL.elbowX <= -0.1 && safeL.shoulderX >= -2.05);
  const safeR = clampArmAnglesSafe({ shoulderX: -3.5, shoulderZ: -0.01, elbowX: 0.5, side: "right" });
  assert.ok(safeR.shoulderZ <= -0.24);

  // build_chisel ya no golpea hacia atrás/cabeza
  const chiselPeak = evaluateAction3D({ action: "build_chisel", progress: 0.5, t: 0.0 });
  assert.ok(chiselPeak.rightShoulderX >= -1.25 && chiselPeak.rightShoulderZ <= -0.3);

  const haul = evaluateAction3D({ action: "haul_rope", progress: 0.5, t: 0.4 });
  const jump = evaluateAction3D({ action: "jump", progress: 0.5, t: 0.5 });
  const sit = evaluateAction3D({ action: "sit", progress: 0.5, t: 0.5 });
  assert.ok(haul.torsoLeanX < -0.2, "haul_rope debe inclinar hacia atrás");
  assert.ok(jump.hipY > 0.3, "jump debe elevar cadera en el aire");
  assert.ok(sit.hipY < -0.3 && sit.leftKneeX > 1.0, "sit debe flexionar rodillas");
});

test("SceneContract v2 detecta contradicciones numéricas, desalineación semántica y borde/colisión", () => {
  const numBad = validateBannerNumberConsistency([
    {
      scene_order: 1,
      banner_text: "BLOQUES DE 2.5 TONELADAS",
      narration_excerpt: "Otros equipos arrastraban bloques de dos toneladas por rampas.",
    },
  ]);
  assert.equal(numBad.passed, false);

  const numOk = validateBannerNumberConsistency([
    {
      scene_order: 1,
      banner_text: "BLOQUES DE 2 TONELADAS",
      narration_excerpt: "Otros equipos arrastraban bloques de dos toneladas por rampas.",
    },
  ]);
  assert.equal(numOk.passed, true);

  const semBad = validateSemanticSceneAlignment([
    {
      scene_order: 1,
      background_id: "stage3d_egypt_village",
      narration_excerpt: "La Gran Pirámide se mantuvo en pie cuatro mil años.",
      interactive_props_3d: [],
      scene_actions: [],
    },
    {
      scene_order: 2,
      background_id: "stage3d_egypt_quarry_workshop",
      narration_excerpt: "Lograron alinear la base con el norte verdadero.",
      interactive_props_3d: [],
      scene_actions: [],
    },
  ]);
  assert.equal(semBad.passed, false);
  assert.equal(semBad.errors.length, 2);

  const marginBad = validateActorEdgeMarginAndCollisions([
    {
      scene_order: 1,
      characters_json: [
        { id: "a", x: 12, z_depth: 0 },
        { id: "b", x: 20, z_depth: 0 },
      ],
    },
  ]);
  assert.equal(marginBad.passed, false);
});

test("alignScenesToTimestamps alinea a palabra clave y divide escenas > maxSceneMs", () => {
  const words = [
    { word: "Veinte", startMs: 0, endMs: 400 },
    { word: "mil", startMs: 400, endMs: 800 },
    { word: "obreros", startMs: 800, endMs: 1300 },
    { word: "Hemiunu", startMs: 6200, endMs: 6800 },
    { word: "coordinaba", startMs: 6800, endMs: 7400 },
  ];
  const raw = [
    {
      background_id: "stage3d_egypt_pyramid_site",
      shot_type: "establishing",
      camera_motion: "dolly_in",
      anchor_phrase: "Veinte mil",
      narration_excerpt: "Veinte mil obreros",
      characters_json: [],
    },
    {
      background_id: "stage3d_egypt_palace_hall",
      shot_type: "over_the_shoulder",
      camera_motion: "pan_left",
      anchor_phrase: "Hemiunu",
      narration_excerpt: "Hemiunu coordinaba",
      characters_json: [],
    },
  ];
  const aligned = alignScenesToTimestamps(raw, words, 9000, { maxSceneMs: 4050 });
  assert.ok(aligned.every((s) => s.end_ms - s.start_ms <= 4050));
  assert.ok(aligned.some((s) => s.start_ms === 6200), "Debe cortar exactamente en 'Hemiunu' (6200ms)");
});

test("formatCaptionNumbers convierte palabras numéricas españolas a dígitos preservando timestamps", () => {
  const caps = [
    { word: "Veinte", startMs: 0, endMs: 300 },
    { word: "mil", startMs: 300, endMs: 600 },
    { word: "obreros", startMs: 600, endMs: 1000 },
    { word: "durante", startMs: 1000, endMs: 1300 },
    { word: "cuatro", startMs: 1300, endMs: 1600 },
    { word: "mil", startMs: 1600, endMs: 1900 },
    { word: "años.", startMs: 1900, endMs: 2200 },
  ];
  const out = formatCaptionNumbers(caps);
  assert.equal(out[0].word, "20,000");
  assert.equal(out[0].startMs, 0);
  assert.equal(out[0].endMs, 600);
  assert.equal(out[3].word, "4,000");
});

test("SceneContract rechaza clones frontales, props flotantes y mutación de vestuario", () => {
  const cloneScenes = Array.from({ length: 6 }, (_, i) => ({
    scene_order: i + 1,
    start_ms: i * 3000,
    end_ms: (i + 1) * 3000,
    background_id: "stage3d_giza_pyramids",
    shot_type: "wide",
    camera_motion: "dolly_in",
    lighting: "warm",
    render_mode: "historical_3d",
    narrative_goal: "test",
    narration_excerpt: "frase",
    visual_description: "mismo muñeco",
    interactive_props_3d: i === 0 ? [{ id: "bad", type: "stone_block", x: 0, y: 1.8, z: 0 }] : [],
    characters_json: [
      {
        id: "hero",
        x: 50,
        y: 0,
        facing_deg: 0,
        outfit: i === 3 ? "doctor" : "casual",
        hair_style: "short",
        skin_tone: "#F2C6A0",
        gender: "male",
      },
    ],
  }));
  const res = validateSceneContract(cloneScenes);
  assert.equal(res.valid, false);
  assert.ok(res.metrics.frontFacingCloneRatio > 0.9);
  assert.equal(res.metrics.floatingPropViolations, 1);
  assert.equal(res.metrics.costumeMutations, 1);
});

test("VisualSceneDirector genera 3 géneros distintos con elencos distintos y contrato válido", () => {
  const genres = ["historia", "misterio", "educacion"];
  const castIdsByGenre = [];
  for (const genre of genres) {
    const bible = buildCastBible(genre, `Tema ${genre}`);
    assert.ok(bible.members.length >= 3);
    castIdsByGenre.push(bible.members.map((m) => m.id).join(","));

    const beats = Array.from({ length: 8 }, (_, i) => ({
      text: `Beat ${i + 1} de ${genre}`,
      start_ms: i * 3000,
      end_ms: (i + 1) * 3000,
    }));
    const scenes = directNarrativeScenes({
      slug: `test-${genre}`,
      topic: `Historia de ${genre}`,
      genre,
      beats,
      castBible: bible,
    });
    const check = validateSceneContract(scenes);
    assert.equal(check.valid, true, `Falló contrato ${genre}: ${check.errors.join(" | ")}`);
    assert.ok(check.metrics.distinctVisualCharacters >= 3);
    assert.ok(check.metrics.uniqueShotTypes >= 4);
  }
  assert.equal(new Set(castIdsByGenre).size, 3);
});

test("CreativeDirector v6 incluye cast multi-arquetipo y renderMode manteniendo protagonist", () => {
  const plan = directVideoProduction({
    slug: "test-cd-v6",
    topic: "Los secretos del antiguo Egipto",
    durationSec: 36,
  });
  assert.equal(plan.axes.characterBible.protagonist.id, "protagonista");
  assert.ok(Array.isArray(plan.axes.characterBible.cast));
  assert.ok(plan.axes.characterBible.cast.length >= 3);
  assert.equal(plan.axes.characterBible.renderMode, "historical_3d");
});

test("qc_narrative_visual.py rechaza mamuts-despues-de-guiza (clon frontal repetido)", () => {
  const mamutsDir = path.join(ROOT, "public", "proyectos", "mamuts-despues-de-guiza");
  if (!fs.existsSync(path.join(mamutsDir, "scenes.json"))) {
    return;
  }
  const proc = spawnSync(
    "python",
    ["scripts/qc_narrative_visual.py", "--slug", "mamuts-despues-de-guiza", "--skip-mp4"],
    { cwd: ROOT, encoding: "utf8" }
  );
  assert.equal(proc.status, 2, `Esperaba FAIL (2), obtuve ${proc.status}: ${proc.stdout}`);
  const parsed = JSON.parse(proc.stdout);
  assert.equal(parsed.passed, false);
  assert.ok(parsed.blockingDefects.length > 0);
});
