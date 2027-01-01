import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { generateSpanishNaturalHeadline } from "../../src/lib/creative/creativeDirector7.mjs";
import { forgeIllustratedPackForProject } from "../../src/lib/illustrated/illustratedAssetForge.mjs";
import { saveAssetToLibrary } from "../../src/lib/assets/assetLibrary.mjs";
import { selectCard25DWorldsForTopic } from "../../src/lib/stylePacks/cards25dWorldForge.mjs";
import { buildCards25DTimeline } from "../../src/lib/stylePacks/cards25dTimelineBuilder.mjs";
import { planProgressiveTransformation } from "../../src/lib/progressive/progressiveDirector.mjs";
import { buildProgressiveEducationalScenes } from "../../src/lib/progressive/progressiveTimelineBuilder.mjs";
import { evaluateRetentionQc } from "../../src/lib/retention/retentionQc.mjs";
import { generateWorldSpec } from "../../src/lib/world/worldGenerator.mjs";

const PYTHON_BIN = process.platform === "win32" ? "python" : "python3";

const FARO_SCRIPT =
  "Una sola lámpara guía barcos a 40 kilómetros en tormenta. " +
  "Sin espejos gigantes, la luz normal se pierde en la niebla. " +
  "En 1822, Fresnel cortó un lente grueso en anillos escalonados. " +
  "Cada anillo de vidrio desvía los rayos hacia un haz paralelo. " +
  "Ese truco concentró el brillo cuatro veces más lejos sobre el mar. " +
  "Hoy esa misma geometría sigue salvando barcos cada noche.";

test("v2-polish regression: illustrated_25d never falls back to temple or coastal_mystery even when stale entries exist", () => {
  const tmpLib = fs.mkdtempSync(path.join(os.tmpdir(), "iav-ill-reg-"));
  try {
    // Sembrar activos obsoletos con etiquetas solapadas (faro, costa, mar, niebla)
    saveAssetToLibrary(
      {
        id: "world_25d_coastal_mystery",
        type: "world",
        name: "Coastal Mystery Old",
        tags: ["faro", "fresnel", "costa", "mar", "niebla"],
        era: "maritime_1822",
        style: "illustrated_25d",
      },
      { id: "world_25d_coastal_mystery", theme: "coastal_mystery", style: "illustrated_25d" },
      tmpLib
    );
    saveAssetToLibrary(
      {
        id: "world_25d_templo_ciudad_perdida",
        type: "world",
        name: "Templo Old",
        tags: ["faro", "niebla", "misterio", "mar"],
        era: "maritime_1822",
        style: "illustrated_25d",
      },
      { id: "world_25d_templo_ciudad_perdida", theme: "lost_city_temple", style: "illustrated_25d" },
      tmpLib
    );

    const pack = forgeIllustratedPackForProject({
      slug: "reg-faro-ill25d",
      topic: "El faro de lente Fresnel en tormenta",
      scriptText: FARO_SCRIPT,
      genre: "misterio",
      libraryRoot: tmpLib,
    });
    assert.equal(pack.worldBlueprint.theme, "coastal_lighthouse_cliff");
    assert.notEqual(pack.worldBlueprint.id, "world_25d_coastal_mystery");
    assert.notEqual(pack.worldBlueprint.id, "world_25d_templo_ciudad_perdida");
    assert.equal(pack.characterBlueprint.archetype, "coastal_engineer");
  } finally {
    fs.rmSync(tmpLib, { recursive: true, force: true });
  }
});

test("v2-polish: banners never cross sentence boundaries (no 'LEJOS MISMA')", () => {
  const b1 = generateSpanishNaturalHeadline(
    "veces más lejos sobre el mar. Hoy esa misma geometría sigue"
  );
  assert.equal(b1, "MISMA GEOMETRÍA");
  assert.notEqual(b1, "LEJOS MISMA");

  const b2 = generateSpanishNaturalHeadline(
    "El tren cruza el puente. Mantiene velocidad constante."
  );
  assert.equal(/PUENTE\s+MANTIENE/i.test(b2), false);
});

test("v2-polish: cards25d selects 3 maritime/optical rooms and populates action_name + retention_meta", () => {
  const worlds = selectCard25DWorldsForTopic("El faro de lente Fresnel", FARO_SCRIPT);
  assert.deepEqual(worlds, [
    "lighthouse_lantern_room",
    "optical_workshop_1822",
    "harbor_chartroom",
  ]);
  assert.deepEqual(selectCard25DWorldsForTopic("Historia del Post-it", "Un pegamento débil en 1974"), [
    "lab_office_1974",
    "boardroom_1977",
    "church_choir_hall",
  ]);

  const words = FARO_SCRIPT.split(/\s+/).map((w, i) => ({ word: w, startMs: i * 310, endMs: i * 310 + 260 }));
  const scenes = buildCards25DTimeline({
    words,
    durationMs: words.length * 310 + 100,
    topic: "El faro de lente Fresnel",
    scriptText: FARO_SCRIPT,
  });
  const uniqueKinds = new Set(scenes.map((s) => s.cards_25d_spec.worldKind));
  assert.equal(uniqueKinds.size, 3);
  for (const sc of scenes) {
    assert.ok(sc.retention_meta?.narrativeRole);
    assert.ok(sc.characters_json.every((c) => Boolean(c.action_name && c.action_name !== "idle")));
  }
});

test("v2-polish: progressive_3d emits retention_meta, varied transitions, and passes multi-lane Retention QC checks", () => {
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
  assert.equal(scenes.length, 10);
  assert.ok(new Set(scenes.map((s) => s.transition)).size >= 3);
  assert.ok(scenes.every((s) => Boolean(s.retention_meta?.narrativeRole)));

  const ret = evaluateRetentionQc({
    slug: "test-prog-v3",
    scenes,
    captions: words,
    scriptText: script,
    format: "short",
  });
  assert.equal(ret.checks.first_3s_action_check.passed, true);
  assert.equal(ret.checks.repetitive_scenes_check.passed, true);
  assert.equal(ret.checks.narration_visual_representation_check.passed, true);
  assert.equal(ret.checks.narrative_progression_check.passed, true);
});

test("v2-polish: qc_video.py canonical_project_family distinguishes revisions vs distinct projects", () => {
  const pyCode = `
import sys
sys.path.insert(0, "scripts")
import qc_video
assert qc_video.canonical_project_family("stab-faro-motion3d") == qc_video.canonical_project_family("stab-faro-v2-motion3d")
assert qc_video.canonical_project_family("stab-faro-v3-motion3d") == qc_video.canonical_project_family("stab-faro-motion3d")
assert qc_video.canonical_project_family("stab-faro-v3-motion3d") != qc_video.canonical_project_family("otro-tema-motion3d")
print("OK")
`;
  const res = spawnSync(PYTHON_BIN, ["-c", pyCode], { encoding: "utf8" });
  assert.equal(res.status, 0, res.stderr || res.stdout);
  assert.ok(res.stdout.includes("OK"));
});

test("v2-polish: worldGenerator ocean places lighthouse inside 9:16 frame with dark cliff rock", () => {
  const ocean = generateWorldSpec({ archetype: "ocean", topic: "Faro Fresnel" });
  const lh = ocean.structures.find((s) => s.kind === "ocean_lighthouse_pier");
  const cliff = ocean.structures.find((s) => s.kind === "peak");
  assert.ok(lh, "ocean lighthouse missing");
  assert.ok(Math.abs(lh.pos[0]) <= 2.0, `lighthouse x=${lh.pos[0]} outside 9:16 safe frame`);
  assert.ok(cliff && cliff.accent !== "#F8FAFC", "ocean cliff should not use alpine snow cap");
});
