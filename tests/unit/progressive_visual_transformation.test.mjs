import assert from "node:assert/strict";
import test from "node:test";
import {
  SUPPORTED_PROGRESSIVE_ARCHETYPES,
  computeSceneIdentityHash,
  createLockedSceneDescriptor,
  verifySceneIdentityInvariant,
} from "../../src/lib/progressive/sceneIdentityLock.mjs";
import {
  PROGRESSIVE_STAGES,
  buildAutonomousCinematicSpec,
  inferProgressiveArchetype,
  planProgressiveTransformation,
} from "../../src/lib/progressive/progressiveDirector.mjs";
import {
  HARBOR_EDUCATIONAL_SCRIPT,
  buildProgressiveEducationalScenes,
} from "../../src/lib/progressive/progressiveTimelineBuilder.mjs";
import { resolveVisualLane } from "../../src/lib/visualStyleRouter.mjs";
import {
  deserializeSceneRowFromDb,
  serializeSceneRowForDb,
} from "../../src/lib/supabase/sceneSyncCodec.mjs";

test("Progressive Engine: SceneIdentityLock keeps hash invariant across stages 0..6 and flags drift", () => {
  const plan = planProgressiveTransformation({
    archetype: "harbor_fishing_boat",
    mode: "PROGRESSIVE_TRANSFORMATION",
  });
  assert.equal(plan.stageSpecs.length, 7);
  assert.equal(plan.lockedScene.characters.length, 0);

  for (let i = 1; i < plan.stageSpecs.length; i += 1) {
    const check = verifySceneIdentityInvariant(plan.stageSpecs[0], plan.stageSpecs[i]);
    assert.equal(check.locked, true, `Stage ${i} violated lock: ${check.violations.join(", ")}`);
    assert.equal(check.hashA, check.hashB);
  }

  // Mutating the boat position MUST break the invariant
  const tampered = structuredClone(plan.stageSpecs[6]);
  tampered.lockedScene.objects[0].position[0] += 0.5;
  const tamperedCheck = verifySceneIdentityInvariant(plan.stageSpecs[0], tampered);
  assert.equal(tamperedCheck.locked, false);
  assert.ok(tamperedCheck.violations.some((v) => v.includes("position")));
});

test("Progressive Engine: Director adapts contextually to all 5 archetypes with honest disclosures", () => {
  assert.equal(SUPPORTED_PROGRESSIVE_ARCHETYPES.length, 5);
  assert.equal(inferProgressiveArchetype("barco pesquero en puerto nocturno"), "harbor_fishing_boat");
  assert.equal(inferProgressiveArchetype("estación orbital en silencio"), "orbital_station");
  assert.equal(inferProgressiveArchetype("claro en bosque antiguo"), "forest_clearing");

  const harbor = planProgressiveTransformation({ archetype: "harbor_fishing_boat" });
  const space = planProgressiveTransformation({ archetype: "orbital_station" });
  const forest = planProgressiveTransformation({ archetype: "forest_clearing" });

  assert.equal(harbor.stageSpecs[1].params.motion.waves, true);
  assert.equal(harbor.stageSpecs[5].params.volumetrics.fogEnabled, true);
  assert.equal(space.stageSpecs[1].params.motion.waves, false);
  assert.equal(space.stageSpecs[5].params.volumetrics.fogEnabled, false); // Sin niebla en el vacío
  assert.equal(forest.stageSpecs[1].params.motion.foliageWind, true);
  assert.equal(forest.stageSpecs[5].params.volumetrics.canopyRays, true);

  assert.equal(harbor.honestyDisclosure.isFullCfdSimulation, false);
  assert.equal(harbor.honestyDisclosure.isTrueRaymarchedVolumetrics, false);
  assert.equal(harbor.honestyDisclosure.isNeuralAiGeneration, false);
  assert.equal(harbor.externalCostUsd, 0.0);
});

test("Progressive Engine: PROGRESSIVE_TRANSFORMATION shows HUD; AUTONOMOUS_CINEMATIC hides HUD", () => {
  const edu = planProgressiveTransformation({
    archetype: "harbor_fishing_boat",
    mode: "PROGRESSIVE_TRANSFORMATION",
  });
  const auto = buildAutonomousCinematicSpec({ archetype: "harbor_fishing_boat" });

  assert.equal(edu.showEducationalHud, true);
  assert.equal(edu.stageSpecs[0].showEducationalHud, true);
  assert.equal(auto.stageIndex, 6);
  assert.equal(auto.showEducationalHud, false);
  assert.equal(auto.params.colorGrading.enabled, true);
  assert.equal(PROGRESSIVE_STAGES.length, 7);
});

test("Progressive Engine: Timeline builder, router, and sceneSyncCodec round-trip cleanly", () => {
  assert.equal(resolveVisualLane({ formatMode: "PROGRESSIVE_TRANSFORMATION" }), "progressive_3d");
  const plan = planProgressiveTransformation({ archetype: "harbor_fishing_boat" });
  const words = HARBOR_EDUCATIONAL_SCRIPT.split(/\s+/).map((word, idx) => ({
    word,
    startMs: idx * 300,
    endMs: idx * 300 + 260,
  }));
  const durationMs = words.length * 300 + 200;
  const scenes = buildProgressiveEducationalScenes({ plan, words, durationMs });

  assert.equal(scenes.length, 10);
  assert.equal(scenes[0].progressive_spec.stageIndex, 6); // Hook beat A shows final result
  assert.equal(scenes[1].progressive_spec.stageIndex, 6); // Hook beat B keeps final preview in [0, 3s]
  assert.equal(scenes[2].progressive_spec.stageIndex, 0); // Cuts to baseline
  assert.equal(scenes[9].progressive_spec.splitCompareBaseline, true);
  assert.equal(new Set(scenes.map((s) => s.progressive_spec.sceneIdentityHash)).size, 1);

  const row = serializeSceneRowForDb(scenes[4], "proj-test", 4, { legacyFallback: true, hasMetadataColumn: false });
  const restored = deserializeSceneRowFromDb(row);
  assert.equal(restored.render_lane, "progressive_3d");
  assert.equal(restored.progressive_spec.sceneIdentityHash, plan.sceneIdentityHash);
  assert.equal(restored.progressive_spec.stageIndex, scenes[4].progressive_spec.stageIndex);

  const locked = createLockedSceneDescriptor("harbor_fishing_boat");
  assert.equal(computeSceneIdentityHash(locked), plan.sceneIdentityHash);
});
