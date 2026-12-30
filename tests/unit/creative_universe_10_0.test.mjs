import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";

import { ACTION_CATALOG_3D, ACTION_SFX_MAP, evaluateAction3D } from "../../src/lib/animation/actionEngine3d.mjs";
import { analyzeScriptNarrative } from "../../src/lib/retention/scriptAnalyzer.mjs";
import { buildStorytellingArc } from "../../src/lib/retention/storytellingEngine.mjs";
import { deserializeSceneRowFromDb, serializeSceneRowForDb } from "../../src/lib/supabase/sceneSyncCodec.mjs";
import { buildAnimationStateMachine } from "../../src/lib/universe/animationDirector10.mjs";
import {
  ART_STYLES_10,
  enrichScenesWithUniverse,
  runAutonomousVisualDirector,
  selectArtStyleDirection,
} from "../../src/lib/universe/autonomousVisualDirector.mjs";
import { CHARACTER_SPECIES_10, forgeAutonomousCharacter } from "../../src/lib/universe/characterForge10.mjs";
import { auditUniverseDiversity } from "../../src/lib/universe/creativeDiversityEngine.mjs";
import { loadUniverseMemory } from "../../src/lib/universe/creativeUniverseMemory.mjs";
import { checkLocalGenerativeCapabilities } from "../../src/lib/universe/generativePipeline.mjs";
import { validateGlbBinary } from "../../src/lib/universe/glbBuilder.mjs";
import { forgeAutonomousObject, OBJECT_CATEGORIES_10 } from "../../src/lib/universe/objectForge10.mjs";
import { evaluateUniverseQc } from "../../src/lib/universe/universeQc.mjs";
import { forgeAutonomousWorld } from "../../src/lib/universe/worldForge10.mjs";
import { WORLD_ARCHETYPES } from "../../src/lib/world/worldGenerator.mjs";

test("v10.0 Character Forge: generates all 7 distinct species with real GLB v2 binaries", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "iav-univ-chars-"));
  try {
    const memory = loadUniverseMemory(tmp);
    const created = [];
    for (const species of CHARACTER_SPECIES_10) {
      const res = forgeAutonomousCharacter({
        idea: `Historia para ${species}`,
        role: `rol_${species}`,
        species,
        memory,
        rootDir: tmp,
        projectSlug: `test-${species}`,
        persist: true,
      });
      assert.equal(res.blueprint.species, species);
      assert.ok(res.blueprint.uuid && res.blueprint.identityHash);
      assert.ok(res.blueprint.facialStructure && res.blueprint.bodyProportions);
      assert.ok(res.blueprint.rigSpec.bones.length >= 12);
      assert.ok(res.blueprint.voiceId.startsWith("es-"));
      assert.equal(res.glbValidation.valid, true, `Invalid GLB for ${species}: ${res.glbValidation.errors}`);
      assert.equal(res.glbValidation.version, 2);
      assert.ok(res.glbValidation.vertexCount > 50);
      assert.equal(res.blueprint.generationMethod, "procedural_3d_synthesis");
      created.push(res.blueprint);
    }
    assert.equal(new Set(created.map((c) => c.faceSignature)).size, 7);
    assert.equal(new Set(created.map((c) => c.silhouetteTag)).size, 7);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("v10.0 World Forge: all 21 archetypes (incl. 6 new) export valid GLB, zones, navPoints & anchors", () => {
  assert.equal(WORLD_ARCHETYPES.length, 21);
  for (const arch of ["planet", "space_station", "ocean", "ruins", "ancient_civilization", "fantasy_realm"]) {
    assert.ok(WORLD_ARCHETYPES.includes(arch), `Missing archetype: ${arch}`);
  }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "iav-univ-worlds-"));
  try {
    const memory = loadUniverseMemory(tmp);
    for (const arch of ["planet", "space_station", "ocean", "ruins", "ancient_civilization", "fantasy_realm"]) {
      const res = forgeAutonomousWorld({
        idea: `Exploración en ${arch}`,
        archetype: arch,
        memory,
        rootDir: tmp,
        projectSlug: `w-${arch}`,
        persist: true,
      });
      assert.equal(res.worldSpec.archetype, arch);
      assert.ok(Object.keys(res.worldSpec.zones).length >= 4);
      assert.ok(res.worldSpec.navPoints.length >= 3);
      assert.ok(res.worldSpec.cameraAnchors.length >= 3);
      assert.equal(res.glbValidation.valid, true);
      assert.ok(res.glbValidation.vertexCount > 24);
    }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("v10.0 Object Forge: all 13 categories export valid GLB with collision AABB & behavior", () => {
  assert.equal(OBJECT_CATEGORIES_10.length, 13);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "iav-univ-objs-"));
  try {
    const memory = loadUniverseMemory(tmp);
    for (const cat of OBJECT_CATEGORIES_10) {
      const res = forgeAutonomousObject({
        category: cat,
        idea: `Prueba ${cat}`,
        memory,
        rootDir: tmp,
        projectSlug: `o-${cat}`,
        persist: true,
      });
      assert.equal(res.objectSpec.category, cat);
      assert.ok(res.objectSpec.collisionAabb && Number.isFinite(res.objectSpec.collisionAabb.maxX));
      assert.equal(res.glbValidation.valid, true);
      assert.ok(res.glbValidation.vertexCount > 12);
    }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("v10.0 Animation Director & actionEngine3d: all 8 new states evaluate cleanly with Foley map", () => {
  const required = [
    "walk_slow", "walk_fast", "get_up", "climb_stairs",
    "manipulate_object", "look_at_object", "express_emotion", "interact_character",
  ];
  for (const act of required) {
    assert.ok(ACTION_CATALOG_3D.includes(act), `Missing action: ${act}`);
    assert.ok(Array.isArray(ACTION_SFX_MAP[act]), `Missing SFX map: ${act}`);
    const p = evaluateAction3D({ action: act, t: 0.7, progress: 0.5, isSpeaking: true });
    assert.ok(Number.isFinite(p.hipY) && Number.isFinite(p.leftShoulderX) && Number.isFinite(p.rightElbowX));
  }
  const sm = buildAnimationStateMachine({
    beatText: "El explorador sube las escaleras y abre la puerta monumental.",
    characters: [{ id: "exp_1" }],
    objects: [{ id: "door_1", category: "monumental_door", position: [0, 0, -3] }],
  });
  assert.equal(sm.verifiedPoseFinite, true);
  assert.equal(sm.ikEnabled, true);
  assert.equal(sm.lipSyncEnabled, true);
  assert.equal(sm.primaryState, "climb_stairs");
});

test("v10.0 Autonomous Visual Director, Deliberate Reuse, Diversity Engine & Universe QC 10.0", () => {
  assert.equal(ART_STYLES_10.length, 7);
  assert.equal(selectArtStyleDirection("scifi"), "anime");
  assert.equal(selectArtStyleDirection("comedia"), "stop_motion");
  assert.equal(selectArtStyleDirection("misterio"), "realistic");
  assert.equal(selectArtStyleDirection("educacion"), "documentary");

  const caps = checkLocalGenerativeCapabilities();
  assert.equal(caps.externalApiCostUsd, 0.0);
  assert.equal(caps.pureNodeGlbBuilderAvailable, true);
  assert.equal(caps.activeGenerationMethod, "procedural_3d_synthesis");

  const tmpUniv = fs.mkdtempSync(path.join(os.tmpdir(), "iav-univ-mem-"));
  const tmpProj1 = fs.mkdtempSync(path.join(os.tmpdir(), "iav-proj1-"));
  const tmpProj2 = fs.mkdtempSync(path.join(os.tmpdir(), "iav-proj2-"));
  try {
    const script1 = "Un explorador encuentra una ciudad perdida con un templo oculto y una puerta monumental iluminada por una reliquia antigua.";
    const analysis1 = analyzeScriptNarrative({ scriptText: script1, topic: "Ciudad perdida", genre: "fantasia" });
    const arc1 = buildStorytellingArc({ scriptAnalysis: analysis1, genre: "fantasia", topic: "Ciudad perdida" });
    const m1 = runAutonomousVisualDirector({
      slug: "p-orig",
      title: "La ciudad perdida",
      topic: "Explorador en ciudad perdida",
      scriptText: script1,
      genre: "fantasia",
      scriptAnalysis: analysis1,
      storytellingArc: arc1,
      projectDir: tmpProj1,
      universeRoot: tmpUniv,
      persist: true,
    });
    const baseScenes = [
      { scene_order: 1, start_ms: 0, end_ms: 1500, background_id: "room", camera_motion: "dolly_in", transition: "hard_cut", shot_type: "closeup", narration_excerpt: "Un explorador encuentra una ciudad perdida." },
      { scene_order: 2, start_ms: 1500, end_ms: 3500, background_id: "room", camera_motion: "orbit_drift", transition: "whip_pan", shot_type: "medium", narration_excerpt: "Abre la puerta monumental y observa la reliquia." },
    ];
    const enriched = enrichScenesWithUniverse(baseScenes, m1);
    fs.writeFileSync(path.join(tmpProj1, "scenes.json"), JSON.stringify(enriched, null, 2), "utf8");
    const row = serializeSceneRowForDb(enriched[0], "pid-1", 1, { legacyFallback: true, hasMetadataColumn: false });
    const back = deserializeSceneRowFromDb(row);
    assert.equal(back.art_style_direction, m1.artStyleDirection);
    assert.equal(back.universe_objects_3d.length, m1.objects.length);

    const qc1 = evaluateUniverseQc({ slug: "p-orig", projectDir: tmpProj1, universeRoot: tmpUniv });
    assert.equal(qc1.passed, true, `Expected QC1 PASS, got ${qc1.blockingDefects.join(" | ")}`);

    // Proyecto 2: REUSO DELIBERADO del explorador y la ciudad perdida por UUID
    const m2 = runAutonomousVisualDirector({
      slug: "p-reuse",
      title: "Regreso nocturno a Solari",
      topic: "El explorador regresa bajo la lluvia",
      scriptText: "Bajo tormenta nocturna el explorador sube las escaleras del templo y activa el portal.",
      genre: "fantasia",
      projectDir: tmpProj2,
      universeRoot: tmpUniv,
      reuseConfig: {
        sourceSlug: "p-orig",
        characterUuids: [m1.characters[0].uuid],
        worldUuid: m1.worlds[0].uuid,
        zoneId: "sanctum_vista",
        weather: "rain",
        timeOfDay: "night",
        outfitReason: "Capa nocturna impermeable para la tormenta en las ruinas.",
      },
      persist: true,
    });
    assert.equal(m2.characters[0].uuid, m1.characters[0].uuid);
    assert.equal(m2.characters[0].identityHash, m1.characters[0].identityHash);
    assert.equal(m2.worlds[0].uuid, m1.worlds[0].uuid);
    assert.equal(m2.worlds[0].activeZone, "sanctum_vista");
    assert.equal(m2.worlds[0].weather, "rain");

    const div = auditUniverseDiversity(loadUniverseMemory(tmpUniv), m2, enrichScenesWithUniverse(baseScenes, m2));
    assert.equal(div.passed, true);

    const qc2 = evaluateUniverseQc({ slug: "p-reuse", projectDir: tmpProj2, universeRoot: tmpUniv, sourceManifest: m1 });
    assert.equal(qc2.passed, true, `Expected QC2 PASS, got ${qc2.blockingDefects.join(" | ")}`);
    assert.equal(qc2.checks.reuse_fidelity_check.passed, true);

    // Prueba negativa: afirmar IA neuronal sin GPU/PyTorch debe fallar honest_provenance_check
    const fakeNeural = { ...m1, generationMethod: "neural_ai_local", localCapabilities: { localNeural3D: { available: false } } };
    fs.writeFileSync(path.join(tmpProj1, "universe_manifest.json"), JSON.stringify(fakeNeural, null, 2), "utf8");
    const qcBad = evaluateUniverseQc({ slug: "p-orig", projectDir: tmpProj1, universeRoot: tmpUniv });
    assert.equal(qcBad.passed, false);
    assert.equal(qcBad.checks.honest_provenance_check.passed, false);
  } finally {
    fs.rmSync(tmpUniv, { recursive: true, force: true });
    fs.rmSync(tmpProj1, { recursive: true, force: true });
    fs.rmSync(tmpProj2, { recursive: true, force: true });
  }
});
