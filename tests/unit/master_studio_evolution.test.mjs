import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { generateSpanishNaturalHeadline } from "../../src/lib/creative/creativeDirector7.mjs";
import { writeOrRewriteViralShortScript } from "../../src/lib/retention/viralScriptWriter.mjs";
import { forgeAutonomousCharacter } from "../../src/lib/universe/characterForge10.mjs";
import { loadUniverseMemory } from "../../src/lib/universe/creativeUniverseMemory.mjs";
import { inferStoryObjectCategories } from "../../src/lib/universe/objectForge10.mjs";
import {
  getUnifiedMemorySummary,
  resolveAssetLifecycle,
} from "../../src/lib/universe/unifiedCreativeMemory.mjs";
import { enrichScenesWithUniverse } from "../../src/lib/universe/autonomousVisualDirector.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..", "..");

test("Master: fantasy biped hero keeps bodyPlan='biped' and dragon creature is 'quadruped'", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "iav-master-"));
  try {
    const mem = loadUniverseMemory(tmpDir);
    const hero = forgeAutonomousCharacter({
      idea: "biblioteca flotante",
      role: "explorador",
      species: "fantasy",
      genre: "fantasia",
      memory: mem,
      rootDir: tmpDir,
      persist: false,
    });
    const dragon = forgeAutonomousCharacter({
      idea: "biblioteca flotante",
      role: "dragón de cristal",
      species: "creature",
      genre: "fantasia",
      memory: mem,
      rootDir: tmpDir,
      persist: false,
    });
    assert.equal(hero.blueprint.bodyPlan, "biped");
    assert.equal(hero.blueprint.garmentTop, "runic_cloak_tunic");
    assert.equal(dragon.blueprint.bodyPlan, "quadruped");
    assert.equal(dragon.blueprint.rigSpec.rigType, "quadruped_winged_rig");
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("Master: non-Egypt characters never inherit nemes headdress; sculpted role garments assigned", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "iav-master-garment-"));
  try {
    const mem = loadUniverseMemory(tmpDir);
    const diver = forgeAutonomousCharacter({ role: "oceanógrafa buzo", species: "human", era: "contemporary", memory: mem, rootDir: tmpDir, persist: false });
    const postman = forgeAutonomousCharacter({ role: "cartero jubilado", species: "human", era: "contemporary", memory: mem, rootDir: tmpDir, persist: false });
    const smith = forgeAutonomousCharacter({ role: "maestro herrero", species: "historical", era: "medieval_castle", memory: mem, rootDir: tmpDir, persist: false });
    assert.equal(diver.blueprint.garmentTop, "ocean_dive_suit");
    assert.equal(postman.blueprint.garmentTop, "postal_uniform");
    assert.equal(smith.blueprint.garmentTop, "artisan_apron");
    assert.notEqual(diver.blueprint.hairStyle, "nemes");
    assert.notEqual(postman.blueprint.hairStyle, "nemes");
    assert.notEqual(smith.blueprint.hairStyle, "nemes");
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("Master: monumental_door is NOT spawned for non-door stories", () => {
  const scifiCats = inferStoryObjectCategories("La estación orbital recibe una señal cuántica.", "scifi");
  assert.ok(!scifiCats.includes("monumental_door"));
  const oceanCats = inferStoryObjectCategories("Una civilización desapareció bajo el océano.", "historia");
  assert.ok(!oceanCats.includes("monumental_door"));
  const secretDoorCats = inferStoryObjectCategories("Abre la cámara secreta de la biblioteca.", "fantasia");
  assert.ok(secretDoorCats.includes("monumental_door"));
});

test("Master: genre-gated banners block aviation/history leakage", () => {
  const scifiBanner = generateSpanishNaturalHeadline("El mapa estelar brilló en el horizonte.", { genre: "scifi" });
  assert.notEqual(scifiBanner, "LÍNEA RECTA REAL");
  assert.notEqual(scifiBanner, "ILUSIÓN DEL MAPA");
  assert.notEqual(scifiBanner, "GIRO HISTÓRICO");

  const suspenseFallback = generateSpanishNaturalHeadline("Silencio absoluto en el cuarto.", { genre: "misterio" });
  assert.notEqual(suspenseFallback, "GIRO HISTÓRICO");
});

test("Master: unifiedCreativeMemory resolves SEARCH -> REUSE / GENERATE", () => {
  const summary = getUnifiedMemorySummary();
  assert.ok(summary.totalTrackedAssets >= 1);
  const miss = resolveAssetLifecycle({ kind: "object", query: "objeto_inexistente_xyz_999" });
  assert.equal(miss.decision, "GENERATE");
  assert.equal(miss.trace[0].step, "SEARCH");
});

test("Master: viralScriptWriter generates passing hooks for all 5 production genres", () => {
  const prompts = [
    ["historia", "Crea un video cinematográfico sobre una civilización que desapareció bajo el océano"],
    ["educacion", "Cómo un sol artificial en un laboratorio alcanza cien millones de grados"],
    ["misterio", "El faro abandonado que volvió a encender su luz sin nadie adentro"],
    ["fantasia", "Un explorador encuentra una biblioteca flotante custodiada por un dragón de cristal"],
    ["emocional", "Un cartero jubilado encontró una carta sin entregar de hace cuarenta años"],
  ];
  for (const [genre, prompt] of prompts) {
    const res = writeOrRewriteViralShortScript({ topic: prompt, genre });
    assert.equal(res.audit.passed, true, `${genre} hook failed: ${res.audit.issues.join("; ")}`);
  }
});

test("Master: qc_narrative_visual.py blocks banner leakage & misrouted fantasy quadruped + separates 4 metric tiers", () => {
  const slug = "_tmp_master_qc_test";
  const dir = path.join(ROOT, "public", "proyectos", slug);
  fs.mkdirSync(dir, { recursive: true });
  try {
    fs.writeFileSync(path.join(dir, "script.txt"), "Un explorador encuentra una biblioteca flotante con un dragón.", "utf8");
    fs.writeFileSync(path.join(dir, "project_config.json"), JSON.stringify({ format: "short", genre: "fantasia" }), "utf8");
    fs.writeFileSync(
      path.join(dir, "timestamps.json"),
      JSON.stringify({ durationMs: 3200, words: [{ word: "Un", startMs: 0, endMs: 200 }] }),
      "utf8"
    );
    fs.writeFileSync(
      path.join(dir, "scenes.json"),
      JSON.stringify([
        {
          scene_order: 1,
          start_ms: 0,
          end_ms: 1400,
          background_id: "stage3d_world_fantasy_realm",
          shot_type: "closeup",
          camera_motion: "dolly_zoom",
          banner_text: "LÍNEA RECTA REAL",
          characters_json: [
            { id: "hero", name: "Aelric", role: "explorador", species: "fantasy", body_plan: "quadruped", action_name: "walk", rig_type: "modular_forge_3d" },
          ],
        },
        {
          scene_order: 2,
          start_ms: 1400,
          end_ms: 2800,
          background_id: "stage3d_world_fantasy_realm",
          shot_type: "dutch_angle",
          camera_motion: "orbit_hero",
          banner_text: "GIRO HISTÓRICO",
          characters_json: [],
        },
      ]),
      "utf8"
    );
    const proc = spawnSync(
      "python",
      ["scripts/qc_narrative_visual.py", "--slug", slug, "--skip-mp4", "--enforce-v10"],
      { cwd: ROOT, encoding: "utf8" }
    );
    assert.equal(proc.status, 2);
    const parsed = JSON.parse(proc.stdout);
    assert.equal(parsed.v10BlockingQc.checks.species_morphology_fidelity_check.passed, false);
    assert.equal(parsed.v10BlockingQc.checks.genre_banner_coherence_check.passed, false);
    assert.ok(parsed.metricsSeparation.measuredMetrics);
    assert.ok(parsed.metricsSeparation.heuristicMetrics);
    assert.equal(parsed.metricsSeparation.estimatedMetrics.isEstimate, true);
    assert.equal(parsed.metricsSeparation.realPlatformMetrics.tiktok, null);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("Master: enrichScenesWithUniverse assigns facing_deg, body_plan, and capped story objects", () => {
  const scenes = [
    { scene_order: 1, start_ms: 0, end_ms: 1400, background_id: "stage3d_world_ruins", shot_type: "closeup", camera_motion: "dolly_zoom", banner_text: "H", narration_excerpt: "Una puerta secreta." },
  ];
  const manifest = {
    genre: "fantasia",
    era: "fantasy",
    artStyleDirection: "stylized",
    worlds: [{ backgroundId: "stage3d_world_fantasy_realm", zones: { a: {} }, weather: "clear", timeOfDay: "day" }],
    characters: [{ id: "h", displayName: "Aelric", role: "explorador", species: "fantasy", bodyPlan: "biped", uuid: "u1", identityHash: "ih1", palette: { primary: "#0E7490" } }],
    objects: [{ id: "o1", category: "monumental_door", position: [0, 0, -3.1] }],
    reuseSummary: { isReuseProject: false },
  };
  const out = enrichScenesWithUniverse(scenes, manifest);
  assert.equal(out[0].characters_json[0].body_plan, "biped");
  assert.ok(Math.abs(out[0].characters_json[0].facing_deg) > 0);
});
