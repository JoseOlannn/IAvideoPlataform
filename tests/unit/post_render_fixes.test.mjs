import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { writeViral5StepStory } from "../../src/lib/retention/viralScriptWriter.mjs";
import { forgeIllustratedPackForProject } from "../../src/lib/illustrated/illustratedAssetForge.mjs";
import { generateSpanishNaturalHeadline } from "../../src/lib/creative/creativeDirector7.mjs";
import { chooseCinematicFraming7 } from "../../src/lib/director/cinematicDirector.mjs";
import { buildProgressiveEducationalScenes } from "../../src/lib/progressive/progressiveTimelineBuilder.mjs";
import { planProgressiveTransformation } from "../../src/lib/progressive/progressiveDirector.mjs";
import { buildCards25DTimeline } from "../../src/lib/stylePacks/cards25dTimelineBuilder.mjs";

const ROOT = process.cwd();
const PYTHON_BIN = process.platform === "win32" ? "python" : "python3";

const FARO_SCRIPT =
  "Una sola lámpara guía barcos a 40 kilómetros en tormenta. " +
  "Sin espejos gigantes, la luz normal se pierde en la niebla. " +
  "En 1822, Fresnel cortó un lente grueso en anillos escalonados. " +
  "Cada anillo de vidrio desvía los rayos hacia un haz paralelo. " +
  "Ese truco concentró el brillo cuatro veces más lejos sobre el mar. " +
  "Hoy esa misma geometría sigue salvando barcos cada noche.";

test("post-render P0: writeViral5StepStory preserves factual 62-word script verbatim", () => {
  const res = writeViral5StepStory({
    topic: "El faro de lente Fresnel",
    rawScript: FARO_SCRIPT,
  });
  assert.equal(res.rewritten, false);
  assert.equal(res.script, FARO_SCRIPT);
  assert.equal(/tres socios|cerraron dos puertas/i.test(res.script), false);
});

test("post-render P0: illustratedAssetForge creates coastal lighthouse world/engineer/Fresnel prop", () => {
  const tmpLib = fs.mkdtempSync(path.join(os.tmpdir(), "iav-faro-ill-"));
  try {
    const pack = forgeIllustratedPackForProject({
      slug: "test-faro-ill",
      topic: "El faro de lente Fresnel en la niebla",
      scriptText: FARO_SCRIPT,
      genre: "misterio",
      libraryRoot: tmpLib,
    });
    assert.equal(pack.worldBlueprint.theme, "coastal_lighthouse_cliff");
    assert.equal(pack.worldBlueprint.altTheme, "stormy_sea_horizon");
    assert.equal(pack.worldBlueprint.macroTheme, "fresnel_lens_macro");
    assert.equal(pack.characterBlueprint.archetype, "coastal_engineer");
    assert.equal(pack.propBlueprint.kind, "fresnel_lens_optics");
  } finally {
    fs.rmSync(tmpLib, { recursive: true, force: true });
  }
});

test("post-render P0: cards25dTimelineBuilder uses fresnel_lens, safe z>=4.45/5.25 and no slide_left", () => {
  const words = FARO_SCRIPT.split(/\s+/).map((w, i) => ({
    word: w,
    startMs: i * 320,
    endMs: i * 320 + 280,
  }));
  const scenes = buildCards25DTimeline({
    words,
    durationMs: words.length * 320 + 200,
    topic: "El faro de lente Fresnel",
    scriptText: FARO_SCRIPT,
  });
  assert.ok(scenes.length >= 6);
  for (const sc of scenes) {
    assert.equal(sc.cards_25d_spec.heroProp.kind, "fresnel_lens");
    assert.notEqual(sc.transition, "slide_left");
    const minZ = sc.cards_25d_spec.characters.length >= 2 ? 5.2 : 4.4;
    assert.ok(sc.cards_25d_spec.camera.toPos[2] >= minZ, `Unsafe camera z=${sc.cards_25d_spec.camera.toPos[2]}`);
  }
});

test("post-render P1: banners avoid '40 KM MENOS' and year counter emits 'AÑO 1822'", () => {
  assert.equal(
    generateSpanishNaturalHeadline("Una sola lámpara guía barcos a 40 kilómetros en tormenta.", { isHook: true }),
    "LUZ A 40 KM"
  );
  assert.equal(
    generateSpanishNaturalHeadline("El puente mide 12 kilómetros sobre la bahía."),
    "12 KM REALES"
  );
  assert.equal(
    generateSpanishNaturalHeadline("Esta ruta ahorra 12 kilómetros en cada vuelo."),
    "12 KM MENOS"
  );
  const framing = chooseCinematicFraming7({
    beatText: "En 1822, Fresnel cortó un lente grueso en anillos escalonados.",
    beatIndex: 2,
    totalBeats: 6,
    genre: "ciencia",
  });
  assert.equal(framing.kinetic_overlay?.counter?.value, "AÑO 1822");
});

test("post-render P1: progressiveTimelineBuilder creates 2 hook cuts in [0,3s] and snaps to stage start markers", () => {
  const script =
    "Una sola lámpara de faro guía barcos a 40 kilómetros en 6 capas. " +
    "Primero mira la base gris: barco rojo, faro y boyas planos. " +
    "Uno, olas matemáticas mueven casco y boyas. " +
    "Dos, materiales PBR añaden óxido, madera y piedra. " +
    "Tres, reflejos Fresnel iluminan el agua oscura. " +
    "Cuatro, la lente del faro cobra luz nocturna. " +
    "Cinco, niebla costera atraviesa el haz de luz. " +
    "Seis, color grading ACES convierte el bloque en cine. " +
    "Misma geometría: cine real.";
  const words = script.split(/\s+/).map((w, i) => ({ word: w, startMs: i * 310, endMs: i * 310 + 270 }));
  const plan = planProgressiveTransformation({ topic: "Faro Fresnel", scriptText: script });
  const scenes = buildProgressiveEducationalScenes({
    plan,
    words,
    durationMs: words.length * 310 + 200,
    scriptText: script,
    topic: "Faro Fresnel",
  });
  const hookScenes = scenes.filter((s) => s.start_ms < 3000);
  assert.ok(hookScenes.length >= 2, `Expected >=2 hook beats in [0,3s], got ${hookScenes.length}`);
  assert.ok(scenes[0].end_ms <= 2200, `Expected scene 1 <= 2200ms, got ${scenes[0].end_ms}`);
  const unoWord = words.find((w) => w.word.toLowerCase().startsWith("uno"));
  const stage1 = scenes.find((s) => s.progressive_spec?.stageIndex === 1);
  assert.ok(stage1 && unoWord && Math.abs(stage1.start_ms - unoWord.startMs) <= 10);
});

test("post-render P1: qc_narrative_visual.py blocks '40 KM MENOS' and comma year '1,822' (exit 2)", () => {
  const slug = "_tmp_qc_unit_year_guard";
  const dir = path.join(ROOT, "public", "proyectos", slug);
  fs.mkdirSync(dir, { recursive: true });
  try {
    fs.writeFileSync(path.join(dir, "project_config.json"), JSON.stringify({ genre: "ciencia", topic: "Faro Fresnel" }), "utf8");
    fs.writeFileSync(path.join(dir, "script.txt"), "Una sola lámpara guía barcos a 40 kilómetros. En 1822 Fresnel cortó el lente.", "utf8");
    fs.writeFileSync(
      path.join(dir, "scenes.json"),
      JSON.stringify([
        {
          scene_order: 1,
          start_ms: 0,
          end_ms: 1500,
          render_lane: "clean_3d",
          background_id: "stage3d_world_ocean",
          shot_type: "wide",
          camera_motion: "dolly_in",
          banner_text: "40 KM MENOS",
          narration_excerpt: "Una sola lámpara guía barcos a 40 kilómetros.",
          characters_json: [{ id: "curioso_alex", x: 50, rig_type: "modular_forge_3d", action_name: "point_explain", hand_contact_verified: true }],
        },
        {
          scene_order: 2,
          start_ms: 1500,
          end_ms: 3500,
          render_lane: "clean_3d",
          background_id: "stage3d_world_laboratory",
          shot_type: "medium",
          camera_motion: "pan_right",
          banner_text: "LENTE EN ANILLOS",
          kinetic_overlay: { counter: { value: "1,822" } },
          narration_excerpt: "En 1822 Fresnel cortó el lente.",
          characters_json: [{ id: "dra_iris", x: 50, rig_type: "modular_forge_3d", action_name: "converse", hand_contact_verified: true }],
        },
      ]),
      "utf8"
    );
    const res = spawnSync(PYTHON_BIN, ["scripts/qc_narrative_visual.py", "--slug", slug, "--skip-mp4", "--enforce-v10"], {
      cwd: ROOT,
      encoding: "utf8",
      windowsHide: true,
    });
    assert.equal(res.status, 2);
    const rep = JSON.parse(fs.readFileSync(path.join(dir, "narrative_visual_qc.json"), "utf8"));
    assert.equal(rep.v10BlockingQc.checks.banner_unit_and_year_integrity_check.passed, false);
    const details = rep.v10BlockingQc.checks.banner_unit_and_year_integrity_check.details;
    assert.ok(details.includes("40 KM MENOS"));
    assert.ok(details.includes("1,822"));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
