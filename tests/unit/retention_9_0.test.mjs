import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

import {
  clampArmAnglesSafe,
  evaluateAction3D,
  verifyArmAndSocketClearance,
} from "../../src/lib/animation/actionEngine3d.mjs";
import {
  generateSpanishNaturalHeadline,
  validateSpanishBannerGrammar,
} from "../../src/lib/creative/creativeDirector7.mjs";
import {
  buildVisualSubjectSpec,
  classifySceneMode,
  extractPrimarySubject,
} from "../../src/lib/director/subjectDirector.mjs";
import { generateScenesFromScriptAndTimestamps } from "../../src/lib/director/visualSceneDirector.mjs";
import { planFourActRetentionStructure } from "../../src/lib/retention/retentionDirector.mjs";
import { evaluateRetentionQc } from "../../src/lib/retention/retentionQc.mjs";
import { analyzeScriptNarrative } from "../../src/lib/retention/scriptAnalyzer.mjs";
import { buildStorytellingArc } from "../../src/lib/retention/storytellingEngine.mjs";
import {
  deserializeSceneRowFromDb,
  serializeSceneRowForDb,
} from "../../src/lib/supabase/sceneSyncCodec.mjs";

const ROOT = path.resolve(import.meta.dirname, "../..");

test("v9.0 visual-first: subjectDirector extracts cat, airplane, microchip, planet and human stories", () => {
  const cat = extractPrimarySubject(
    "¿Por qué los gatos casi siempre caen de pie? Su columna actúa como dos cilindros girando 180 grados.",
    "¿Por qué los gatos siempre caen de pie?"
  );
  assert.equal(cat.subjectId, "cat_righting_3d");
  assert.equal(cat.prefersVisualFirst, true);
  assert.ok(cat.forbiddenStages.includes("stage3d_world_house"));

  const mode0 = classifySceneMode({ beatText: "¿Por qué caen de pie?", beatIndex: 0, totalBeats: 6, actIndex: 1, subjectProfile: cat });
  assert.equal(mode0, "subject_demo_3d");
  const modeDiag = classifySceneMode({ beatText: "Rotan 180 grados conservando el momento angular.", beatIndex: 4, totalBeats: 6, actIndex: 3, subjectProfile: cat });
  assert.equal(modeDiag, "diagram_3d");
  const catSpec = buildVisualSubjectSpec({ subjectProfile: cat, sceneMode: modeDiag, beatText: "Rotan 180 grados", beatIndex: 4, totalBeats: 6, actIndex: 3 });
  assert.equal(catSpec.kind, "cat_righting_3d");
  assert.equal(catSpec.angleDeg, 180);

  const plane = extractPrimarySubject("Por qué los aviones nunca vuelan en línea recta sobre el mapa.");
  assert.equal(plane.subjectId, "airplane_globe_3d");
  assert.equal(plane.prefersVisualFirst, true);

  const chip = extractPrimarySubject("Cómo un grano de arena se transforma en un microchip.");
  assert.equal(chip.subjectId, "microchip_wafer_3d");

  const planet = extractPrimarySubject("Por qué la Luna se aleja de la Tierra y cambia su órbita.");
  assert.equal(planet.subjectId, "planet_orbit_3d");

  const chef = extractPrimarySubject("El chef confundió la sal con levadura en plena final de cocina.");
  assert.equal(chef.subjectId, "human_story");
  assert.equal(chef.prefersVisualFirst, false);
});

test("v9.0 headlines: rejects broken stopword cuts and emits grammatical Spanish headlines", () => {
  for (const broken of [
    "QUÉ GATOS CASI",
    "LUEGO HACEN EXACTAMENTE",
    "GATO ALGUNA VEZ",
    "CUÉNTAMELO COMENTARIOS",
    "ANTES TOCAR SUELO",
  ]) {
    assert.equal(validateSpanishBannerGrammar(broken).valid, false, `Expected invalid: ${broken}`);
  }

  for (const [beat, isHook] of [
    ["¿Por qué los gatos casi siempre caen de pie?", true],
    ["El reflejo de enderezamiento felino actúa en menos de 0.3 segundos.", false],
    ["Su columna es tan flexible que funciona como dos cilindros independientes.", false],
    ["Así rotan 180 grados sin violar el momento angular.", false],
    ["Por qué los aviones nunca vuelan en línea recta sobre el mapa.", true],
    ["En el globo terráqueo la ruta geodésica pasa cerca del polo norte.", false],
    ["Porque la proyección plana Mercator engaña a tus ojos y estira las zonas polares.", false],
    ["Lo que parece un desvío enorme en papel plano es en realidad el camino más directo en 3D.", false],
    ["Esa curva es la verdadera línea recta.", false],
    ["¿Lo sabías?", false],
  ]) {
    const h = generateSpanishNaturalHeadline(beat, { isHook });
    assert.equal(validateSpanishBannerGrammar(h).valid, true, `Generated invalid headline '${h}' for '${beat}'`);
    assert.notEqual(h, "DATO CLAVE", `Headline fell back to generic 'DATO CLAVE' for '${beat}'`);
  }
});

test("v9.0 retentionDirector: enforces >=2 cuts in 0-3s, 4 acts and zero stage ping-pong", () => {
  const script =
    "¿Por qué los gatos caen de pie? El reflejo felino actúa en 0.3 segundos. Su columna gira en dos mitades opuestas. Encogen patas delanteras y extienden las traseras. Luego invierten el giro en el aire. Así rotan 180 grados y aterrizan suaves.";
  const analysis = analyzeScriptNarrative({ scriptText: script, topic: "Gatos caída libre", genre: "ciencia" });
  const arc = buildStorytellingArc({ scriptAnalysis: analysis, genre: "ciencia", topic: "Gatos caída libre" });
  const words = script.split(/\s+/).map((w, i) => ({ word: w, startMs: i * 280, endMs: i * 280 + 240 }));
  const totalMs = words.length * 280 + 200;

  const scenes = generateScenesFromScriptAndTimestamps({
    slug: "test-cat-v9",
    topic: "Gatos caída libre",
    genre: "ciencia",
    scriptText: script,
    words,
    durationMs: totalMs,
    scriptAnalysis: analysis,
    storytellingArc: arc,
    format: "short",
  });

  assert.ok(scenes[0].end_ms - scenes[0].start_ms <= 1900, `Scene 0 too long: ${scenes[0].end_ms}ms`);
  assert.ok(scenes.filter((s) => s.start_ms < 3000).length >= 2, "Must have >=2 cuts in [0, 3s]");
  assert.equal(scenes[0].visual_subject_spec.kind, "cat_righting_3d");
  assert.ok(scenes.every((s) => s.characters_json.length === 0));
  const acts = new Set(scenes.map((s) => s.act_label));
  assert.ok(acts.has("act1_hook") && acts.has("act2_demo") && acts.has("act3_twist") && acts.has("act4_payoff"));

  const row = serializeSceneRowForDb(scenes[0], "p-1", 1, { legacyFallback: true, hasMetadataColumn: false });
  const restored = deserializeSceneRowFromDb(row);
  assert.equal(restored.scene_mode, scenes[0].scene_mode);
  assert.deepEqual(restored.visual_subject_spec, scenes[0].visual_subject_spec);

  // Retention QC 9.0 must recognize visual_subject_spec as valid opening & active visual representation
  const retQc = evaluateRetentionQc({
    slug: "test-cat-v9",
    scenes,
    captions: words,
    scriptText: script,
    scriptAnalysis: analysis,
    storytellingArc: arc,
    format: "short",
  });
  assert.equal(retQc.passed, true, `Expected retention QC 9/9 PASS, got ${retQc.checksPassed}: ${retQc.blockingDefects.join(" | ")}`);
  assert.equal(retQc.checks.first_3s_action_check.passed, true);
  assert.equal(retQc.checks.narration_visual_representation_check.passed, true);
  assert.equal(retQc.checksPassed, "10/10");
});

test("v9.0 rigging: clampArmAnglesSafe & verifyArmAndSocketClearance lock handSocket and clear torso", () => {
  const clampedL = clampArmAnglesSafe({ shoulderX: -0.5, shoulderZ: 0.02, elbowX: -0.01, side: "left" });
  const clampedR = clampArmAnglesSafe({ shoulderX: -0.5, shoulderZ: -0.02, elbowX: -0.01, side: "right" });
  assert.ok(clampedL.shoulderZ >= 0.24);
  assert.ok(clampedR.shoulderZ <= -0.24);
  assert.ok(clampedL.elbowX <= -0.1);

  for (const act of ["idle", "walk", "run", "point_explain", "laugh_comedy", "throw_object", "duck_explosion"]) {
    const pose = evaluateAction3D({ action: act, t: 1.0, progress: 0.5, isSpeaking: true });
    const chk = verifyArmAndSocketClearance(pose, "stocky");
    assert.equal(chk.socketOffsetDistance, 0.0);
    assert.equal(chk.elbowOutOfBounds, false, `Elbow out of bounds in ${act}`);
  }
});

test("v9.0 music_composer: generates 4-act track with dramatic breath dip before Act 3", () => {
  const py = spawnSync(
    "python",
    [
      "-c",
      "import sys, math, numpy as np; sys.path.insert(0, 'scripts'); from audio.music_composer import compose_genre_bed; buf, fam = compose_genre_bed(44100*28, 'ciencia'); mid_s = int(min(16.5, 28*0.56)*44100); breath = np.sqrt(np.mean(buf[mid_s-int(0.12*44100):mid_s-int(0.02*44100)]**2)); drop = np.sqrt(np.mean(buf[mid_s+int(0.2*44100):mid_s+int(1.2*44100)]**2)); half = len(buf)//2; r1 = 20*math.log10(max(1e-7, float(np.sqrt(np.mean(buf[:half]**2))))); r2 = 20*math.log10(max(1e-7, float(np.sqrt(np.mean(buf[half:]**2))))); delta = abs(r2 - r1); assert drop > breath * 2.0, f'breath={breath} drop={drop}'; assert delta >= 2.0, f'delta={delta:.2f}dB (<2.0)'; print('OK', round(float(breath),4), round(float(drop),4), f'delta={delta:.2f}dB')",
    ],
    { cwd: ROOT, encoding: "utf8", windowsHide: true }
  );
  assert.equal(py.status, 0, py.stderr);
  assert.match(py.stdout, /OK/);
});

test("v9.0 QC enforces all 5 blocking checks: rejects v8 cat baseline (exit 2) and approves v9 valid fixture (exit 0)", () => {
  // 1. Verificar que el QC v9.0 RECHAZA el baseline real val-v8-comic-gato-gravedad
  if (fs.existsSync(path.join(ROOT, "public/proyectos/val-v8-comic-gato-gravedad/scenes.json"))) {
    const tmpOldReport = path.join(ROOT, "public/proyectos/val-v8-comic-gato-gravedad/narrative_visual_qc.json");
    const backup = fs.existsSync(tmpOldReport) ? fs.readFileSync(tmpOldReport, "utf8") : null;
    try {
      const bad = spawnSync(
        "python",
        ["scripts/qc_narrative_visual.py", "--slug", "val-v8-comic-gato-gravedad", "--skip-mp4", "--enforce-v9"],
        { cwd: ROOT, encoding: "utf8", windowsHide: true }
      );
      assert.equal(bad.status, 2, `Expected exit 2 on v8 cat baseline, got ${bad.status}: ${bad.stdout}`);
      const rep = JSON.parse(bad.stdout);
      assert.equal(rep.passed, false);
      assert.equal(rep.retentionAndFidelityQc.checks.hook_3s_velocity_check.passed, false);
      assert.equal(rep.retentionAndFidelityQc.checks.primary_subject_presence_check.passed, false);
      assert.equal(rep.retentionAndFidelityQc.checks.banner_spanish_integrity_and_dedup.passed, false);
      assert.equal(rep.retentionAndFidelityQc.checks.short_pacing_and_duration_check.passed, false);
    } finally {
      if (backup !== null) fs.writeFileSync(tmpOldReport, backup, "utf8");
    }
  }

  // 2. Fixture sintético v9.0 válido (exit 0)
  const slug = "_tmp_qc_v9_valid_test";
  const dir = path.join(ROOT, "public/proyectos", slug);
  fs.mkdirSync(dir, { recursive: true });
  try {
    const script =
      "¿Por qué los gatos caen de pie? El reflejo felino actúa en 0.3 segundos. Su columna gira en dos cilindros. Encogen patas delanteras rápido. Así rotan 180 grados y aterrizan suaves.";
    const words = script.split(/\s+/).map((w, i) => ({ word: w, startMs: i * 320, endMs: i * 320 + 280 }));
    const totalMs = words.length * 320 + 100;
    const analysis = analyzeScriptNarrative({ scriptText: script, topic: "Gatos caída libre", genre: "ciencia" });
    const arc = buildStorytellingArc({ scriptAnalysis: analysis, genre: "ciencia", topic: "Gatos caída libre" });
    const scenes = generateScenesFromScriptAndTimestamps({
      slug,
      topic: "Gatos caída libre",
      genre: "ciencia",
      scriptText: script,
      words,
      durationMs: totalMs,
      scriptAnalysis: analysis,
      storytellingArc: arc,
      format: "short",
    });
    fs.writeFileSync(path.join(dir, "script.txt"), script, "utf8");
    fs.writeFileSync(path.join(dir, "video_config.json"), JSON.stringify({ slug, title: "¿Por qué los gatos caen de pie?", topic: "Gatos caída libre", format: "short", genre: "ciencia" }), "utf8");
    fs.writeFileSync(path.join(dir, "timestamps.json"), JSON.stringify({ slug, durationMs: totalMs, wordCount: words.length, words }), "utf8");
    fs.writeFileSync(path.join(dir, "character_blueprints.json"), JSON.stringify({ subjectOnlyMode: true, characters: {} }), "utf8");
    fs.writeFileSync(path.join(dir, "scenes.json"), JSON.stringify(scenes, null, 2), "utf8");

    const ok = spawnSync(
      "python",
      ["scripts/qc_narrative_visual.py", "--slug", slug, "--skip-mp4", "--enforce-v9"],
      { cwd: ROOT, encoding: "utf8", windowsHide: true }
    );
    assert.equal(ok.status, 0, `Expected exit 0 on valid v9 fixture, got ${ok.status}: ${ok.stdout} ${ok.stderr}`);
    const rep = JSON.parse(ok.stdout);
    assert.equal(rep.passed, true);
    assert.equal(rep.retentionAndFidelityQc.passed, true);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
