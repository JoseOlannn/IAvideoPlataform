import assert from "node:assert/strict";
import test from "node:test";
import { createStoryMemory } from "../../src/lib/creative/storyMemory.mjs";
import {
  generateCreativeChoreography,
  generateMotionProfile,
} from "../../src/lib/creative/actionGenerator.mjs";
import { generateProceduralAssetsForScene } from "../../src/lib/creative/proceduralAssets.mjs";
import {
  designNovelComposition,
  NOVELTY_PALETTES,
} from "../../src/lib/creative/noveltyEngine.mjs";
import {
  auditVideoDiversity,
  compareVideosDiversity,
  computeScenePairSimilarity,
} from "../../src/lib/creative/antiRepetition.mjs";
import { buildCreativePlan } from "../../src/lib/creative/planner.mjs";

test("StoryMemory penaliza repeticiones recientes y respeta continuidad justificada", () => {
  const mem = createStoryMemory();
  const s0 = {
    background_id: "space_lab",
    camera_motion: "tracking",
    effect_id: "grid_pulse",
    transition: "hard_cut",
    composition_spec: { layout: "rule_of_thirds_left", palette: "arctic_cyan" },
    characters_json: [{ pose: "discovering", action_sequence: [{ pose: "discovering" }, { pose: "pointing" }] }],
    procedural_assets_json: [{ category: "scientific", archetype: "quantum_prism", signature: "scientific:quantum_prism:abc" }],
  };
  mem.recordScene(s0);
  assert.ok(mem.getRecencyPenalty("cameras", "tracking") > 0);
  assert.equal(mem.hasSignature("scientific:quantum_prism:abc"), true);

  const countBefore = mem.getUsageCount("backgrounds", "space_lab");
  mem.recordScene(s0, { justifiedContinuity: true });
  assert.equal(mem.getUsageCount("backgrounds", "space_lab"), countBefore);
});

test("ActionGenerator produce coreografías distintas y motion_profile reproducible", () => {
  const mem = createStoryMemory();
  const c1 = generateCreativeChoreography({
    eventText: "el explorador descubre el prisma cuantico",
    genre: "science",
    durationMs: 3200,
    startX: 30,
    seed: "t1",
    sceneIndex: 0,
    memory: mem,
  });
  mem.recordScene({ characters_json: [{ action_sequence: c1.actionSequence }] });
  const c2 = generateCreativeChoreography({
    eventText: "el explorador descubre el prisma cuantico",
    genre: "science",
    durationMs: 3200,
    startX: 30,
    seed: "t1",
    sceneIndex: 1,
    memory: mem,
    avoidChoreo: c1.choreographyKey,
  });
  assert.notEqual(c1.choreographyKey, c2.choreographyKey);
  assert.deepEqual(generateMotionProfile("t1", 0), generateMotionProfile("t1", 0));
});

test("ProceduralAssets y NoveltyEngine generan combinaciones variadas con firmas únicas", () => {
  const mem = createStoryMemory();
  const compA = designNovelComposition({ genre: "science", sceneIndex: 0, seed: "p", memory: mem });
  const assetsA = generateProceduralAssetsForScene({
    genre: "science",
    eventText: "prisma de luz",
    palette: compA.palette,
    seed: "p",
    sceneIndex: 0,
    memory: mem,
    layoutPattern: compA.layout.id,
  });
  assert.ok(assetsA.length >= 4);
  const sigsA = new Set(assetsA.map((a) => a.signature));
  assert.equal(sigsA.size, assetsA.length);

  mem.recordScene({
    composition_spec: compA.compositionSpec,
    procedural_assets_json: assetsA,
  });

  const compB = designNovelComposition({
    genre: "adventure",
    sceneIndex: 1,
    seed: "p",
    memory: mem,
    prevComposition: compA.compositionSpec,
  });
  assert.notEqual(compA.layout.id, compB.layout.id);
  assert.notEqual(compA.palette.id, compB.palette.id);
  assert.ok(NOVELTY_PALETTES.length >= 8);
});

test("AntiRepetition detecta repetición sintética y exonera continuidad narrativa", () => {
  const cloned = [
    {
      scene_order: 0,
      background_id: "room",
      camera_motion: "zoom_in",
      effect_id: "floating_particles",
      composition_spec: { layout: "centered_monument" },
      characters_json: [{ pose: "idle" }],
    },
    {
      scene_order: 1,
      background_id: "room",
      camera_motion: "zoom_in",
      effect_id: "floating_particles",
      composition_spec: { layout: "centered_monument" },
      characters_json: [{ pose: "idle" }],
    },
  ];
  const sim = computeScenePairSimilarity(cloned[0], cloned[1]);
  assert.equal(sim.total, 0.88);
  const bad = auditVideoDiversity(cloned);
  assert.equal(bad.passed, false);
  assert.ok(bad.violations.length >= 4);

  const justified = [cloned[0], { ...cloned[1], continue_from_prev: true, action_arc_id: "arc1" }];
  const good = auditVideoDiversity(justified);
  assert.equal(good.metrics.justifiedContinuityLinks, 1);
  assert.equal(good.metrics.repeatedConsecutive, 0);
});

test("CreativePlanner es determinista (planHash idéntico) y mantiene alta diversidad inter-video", () => {
  const makeEvents = (words) => words.map((text, i) => ({ text, banner: `ESCENA ${i + 1}` }));

  const run1 = buildCreativePlan({
    slug: "det-a",
    title: "Ciencia",
    genre: "science",
    events: makeEvents(["descubre prisma luz", "mide atomo energia", "lanza pulso", "celebra"]),
    durationMs: 12000,
    seed: "fixed_seed",
  });
  const run2 = buildCreativePlan({
    slug: "det-a",
    title: "Ciencia",
    genre: "science",
    events: makeEvents(["descubre prisma luz", "mide atomo energia", "lanza pulso", "celebra"]),
    durationMs: 12000,
    seed: "fixed_seed",
  });
  assert.equal(run1.planHash, run2.planHash);
  assert.equal(run1.diversity.passed, true, JSON.stringify(run1.diversity));

  const shared = createStoryMemory();
  const sci = buildCreativePlan({
    slug: "v-sci",
    title: "Ciencia",
    genre: "science",
    events: makeEvents(["descubre prisma", "examina atomo", "lanza energia", "observa luz"]),
    durationMs: 16000,
    sharedMemory: shared,
    seed: "s1",
  });
  const adv = buildCreativePlan({
    slug: "v-adv",
    title: "Aventura",
    genre: "adventure",
    events: makeEvents(["trepa templo nubes", "esquiva trampa viento", "escapa dirigible", "salta puente"]),
    durationMs: 16000,
    sharedMemory: shared,
    seed: "s2",
  });
  const edu = buildCreativePlan({
    slug: "v-edu",
    title: "Educativa",
    genre: "educational",
    events: makeEvents(["construye palanca", "equilibra peso", "engranajes maquina", "explica mundo"]),
    durationMs: 16000,
    sharedMemory: shared,
    seed: "s3",
  });
  const cross = compareVideosDiversity([sci, adv, edu]);
  assert.ok(cross.averageInterVideoUniquenessPct >= 65, JSON.stringify(cross));
});
