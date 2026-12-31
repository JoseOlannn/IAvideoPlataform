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
import {
  assertNoRpgModelsInNonFantasy,
  buildCharacterBlueprint,
  forgeCharacterBlueprints,
  inferCharacterEra,
} from "../../src/lib/character/characterForge.mjs";
import { ContinuityMemory, buildCinematicPackage5 } from "../../src/lib/director/cinematicDirector.mjs";
import { resolveExportProfile } from "../../src/lib/video/exportProfiles.mjs";

const ROOT = process.cwd();

test("ActionEngine3D expone 17 acciones deterministas, handSocket y límites anti-clipping", () => {
  assert.ok(ACTION_CATALOG_3D.length >= 17);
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

test("AI Character Forge genera blueprints auténticos por época y bloquea RPG fuera de fantasy", () => {
  assert.equal(inferCharacterEra("historia", "Gran Pirámide de Guiza"), "historical_egypt");
  assert.equal(inferCharacterEra("misterio", "El reloj de medianoche"), "noir_1940s");
  assert.equal(inferCharacterEra("educacion", "Palanca de Arquímedes"), "historical_greece");
  assert.equal(inferCharacterEra("fantasy", "Mago del bosque"), "fantasy");

  const hemiunu = buildCharacterBlueprint({ id: "hemiunu" }, { genre: "historia" });
  assert.equal(hemiunu.headwear, "nemes_cloth");
  assert.equal(hemiunu.garmentBottom, "shendyt");
  assert.equal(hemiunu.collarType, "usekh_collar");
  assert.equal(hemiunu.rigType, "modular_forge_3d");
  assert.equal(hemiunu.usesRpgModel, false);

  const clara = buildCharacterBlueprint({ id: "clara" }, { genre: "misterio" });
  assert.equal(clara.headwear, "fedora");
  assert.equal(clara.garmentTop, "trench_coat");

  const sofia = buildCharacterBlueprint({ id: "sofia" }, { genre: "educacion" });
  assert.equal(sofia.garmentTop, "lab_coat");
  assert.ok(sofia.accessories.includes("id_badge"));

  const arq = buildCharacterBlueprint({ id: "arquimedes" }, { genre: "educacion", topic: "Arquímedes" });
  assert.equal(arq.facialHair, "greek_beard_below_mouth");
  assert.equal(arq.garmentTop, "greek_himation");

  const badScenes = [
    {
      scene_order: 1,
      characters_json: [{ id: "khepri", rig_type: "gltf_cc0", gltf_model: "Barbarian" }],
    },
  ];
  assert.equal(assertNoRpgModelsInNonFantasy("historia", badScenes).passed, false);
  assert.equal(assertNoRpgModelsInNonFantasy("fantasy", badScenes).passed, true);

  const cast = buildCastBible("historia", "Gran Pirámide").members;
  assert.equal(cast.some((m) => m.id === "merit"), false, "El personaje ficticio Merit debe haberse eliminado");
  const bp = forgeCharacterBlueprints({ slug: "test-egypt", genre: "historia", topic: "Pirámide", cast });
  assert.equal(bp.blenderRequired, false);
  assert.equal(bp.costUsd, 0);
  assert.ok(bp.characters.hemiunu && bp.characters.nefer && bp.characters.khepri);
});

test("ContinuityMemory y ExportProfiles cumplen contrato 5.0", () => {
  const mem = new ContinuityMemory();
  const s1 = {
    scene_order: 1,
    background_id: "stage3d_egypt_pyramid_site",
    shot_type: "wide",
    camera_motion: "dolly_in",
    lighting: "golden_hour",
    characters_json: [{ id: "khepri", x: 50, action_name: "haul_rope", outfit: "egyptian_worker", held_prop: "rope" }],
  };
  assert.equal(mem.checkAntiRepetition(s1).repeated, false);
  mem.recordScene(s1);
  assert.equal(mem.checkAntiRepetition(s1).repeated, true);
  assert.ok(mem.snapshot().sledAdvance > 0);

  const pkg = buildCinematicPackage5({ slug: "pkg-test", topic: "Pirámide", genre: "historia", scenes: [s1] });
  assert.ok(["cinematic-director-5.0", "cinematic-director-7.0"].includes(pkg.version));
  assert.equal(pkg.rpgGuard.passed, true);

  const pDefault = resolveExportProfile();
  assert.equal(pDefault.id, "social_1080p");
  assert.equal(pDefault.width, 1080);
  assert.equal(pDefault.height, 1920);
  const pPrev = resolveExportProfile("preview_720p");
  assert.equal(pPrev.width, 720);
});

test("qc_narrative_visual.py v4 bloquea Barbarian/gltf_cc0 en género historia", () => {
  const tmpSlug = `_tmp_qc4_rpg_block_${Date.now()}`;
  const tmpDir = path.join(ROOT, "public", "proyectos", tmpSlug);
  fs.mkdirSync(tmpDir, { recursive: true });
  try {
    fs.writeFileSync(
      path.join(tmpDir, "project_config.json"),
      JSON.stringify({ genre: "historia", topic: "Gran Pirámide" }),
      "utf8"
    );
    fs.writeFileSync(
      path.join(tmpDir, "character_blueprints.json"),
      JSON.stringify(
        forgeCharacterBlueprints({ slug: tmpSlug, genre: "historia", topic: "Gran Pirámide", cast: [{ id: "khepri" }] })
      ),
      "utf8"
    );
    fs.writeFileSync(
      path.join(tmpDir, "scenes.json"),
      JSON.stringify([
        {
          scene_order: 1,
          start_ms: 0,
          end_ms: 2800,
          background_id: "stage3d_egypt_pyramid_site",
          shot_type: "wide",
          camera_motion: "dolly_in",
          render_mode: "historical_3d",
          genre: "historia",
          narration_excerpt: "Obreros arrastrando piedra.",
          banner_text: "2.5 TONELADAS",
          characters_json: [
            {
              id: "khepri",
              x: 50,
              y: 0,
              facing_deg: 28,
              outfit: "egyptian_worker",
              action_name: "haul_rope",
              held_prop: "rope",
              rig_type: "gltf_cc0",
              gltf_model: "Barbarian",
              hand_contact_verified: true,
            },
          ],
          scene_actions: [{ actorId: "khepri", action: "haul_rope" }],
        },
      ]),
      "utf8"
    );
    const proc = spawnSync(
      "python",
      ["scripts/qc_narrative_visual.py", "--slug", tmpSlug, "--skip-mp4"],
      { cwd: ROOT, encoding: "utf8" }
    );
    assert.equal(proc.status, 2, `Esperaba FAIL (2), obtuve ${proc.status}`);
    const parsed = JSON.parse(proc.stdout);
    assert.ok(["narrative-visual-qc-v6", "narrative-visual-qc-v7", "narrative-visual-qc-v9", "narrative-visual-qc-v10", "narrative-visual-qc-v11-multilane"].includes(parsed.version));
    assert.equal(parsed.layers.visualQc.passed, false);
    assert.equal(parsed.metrics.noRpgModelsInNonFantasyPassed, false);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("buildCastBible y directNarrativeScenes eliminan fallback egipcio fuera de temas de Egipto", () => {
  const egyptIds = new Set(["hemiunu", "nefer", "khepri"]);
  for (const topic of ["La imprenta de Gutenberg", "Banco Mundial de Semillas de Svalbard"]) {
    const bible = buildCastBible("historia", topic);
    for (const m of bible.members) {
      assert.equal(egyptIds.has(m.id), false, `Actor egipcio '${m.id}' fugado en '${topic}'`);
      assert.notEqual(m.hair_style, "nemes", `Tocado nemes fugado en '${topic}'`);
      assert.equal(String(m.outfit || "").startsWith("egyptian_"), false, `Vestuario egipcio '${m.outfit}' fugado en '${topic}'`);
      assert.notEqual(m.held_prop, "rope", `Prop rope fugado en '${topic}'`);
    }
    const beats = [0, 1, 2, 3].map((idx) => ({
      text: `Bloque ${idx + 1} sobre ${topic}.`,
      start_ms: idx * 2500,
      end_ms: (idx + 1) * 2500,
    }));
    const scenes = directNarrativeScenes({ slug: `non-egypt`, topic, genre: "historia", beats, castBible: bible });
    for (const sc of scenes) {
      assert.equal(String(sc.background_id || "").includes("stage3d_egypt"), false, `Set egipcio '${sc.background_id}' fugado en '${topic}'`);
      for (const p of sc.interactive_props_3d || []) {
        assert.notEqual(p.type, "pyramid_model", `Prop pyramid_model fugado en '${topic}'`);
      }
      for (const ch of sc.characters_json || []) {
        assert.notEqual(ch.action_name, "haul_rope", `Acción haul_rope fugada en '${topic}'`);
        assert.notEqual(ch.action_name, "build_chisel", `Acción build_chisel fugada en '${topic}'`);
        assert.equal(egyptIds.has(ch.id), false, `Actor egipcio '${ch.id}' en escena de '${topic}'`);
      }
    }
  }

  // Verificar que temas reales de Egipto conservan elenco y sets auténticos
  const gizaBible = buildCastBible("historia", "Gran Pirámide de Guiza");
  assert.ok(gizaBible.members.some((m) => egyptIds.has(m.id)));
  const gizaScenes = directNarrativeScenes({
    slug: "giza-ok",
    topic: "Gran Pirámide de Guiza",
    genre: "historia",
    beats: [
      { text: "La Gran Pirámide de Guiza fue construida en Egipto.", start_ms: 0, end_ms: 2500 },
      { text: "Los obreros arrastraban bloques por rampas.", start_ms: 2500, end_ms: 5000 },
    ],
    castBible: gizaBible,
  });
  assert.ok(gizaScenes.some((sc) => String(sc.background_id || "").startsWith("stage3d_egypt_")));
});
