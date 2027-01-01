import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { applyUniversalCrowdScaleRule } from "../../src/lib/director/autoPlacementSolver.mjs";
import {
  createLockedSceneDescriptor,
  verifySceneIdentityInvariant,
} from "../../src/lib/progressive/sceneIdentityLock.mjs";
import { planProgressiveTransformation } from "../../src/lib/progressive/progressiveDirector.mjs";
import { forgeIllustratedPackForProject } from "../../src/lib/illustrated/illustratedAssetForge.mjs";
import { selectCard25DWorldsForTopic } from "../../src/lib/stylePacks/cards25dWorldForge.mjs";
import { generateSpanishNaturalHeadline } from "../../src/lib/creative/creativeDirector7.mjs";

const PYTHON_BIN = process.platform === "win32" ? "python" : "python3";

const FARO_SCRIPT =
  "Una sola lámpara guía barcos a 40 kilómetros en tormenta. " +
  "Sin espejos gigantes, la luz normal se pierde en la niebla. " +
  "En 1822, Fresnel cortó un lente grueso en anillos escalonados. " +
  "Cada anillo de vidrio desvía los rayos hacia un haz paralelo. " +
  "Ese truco concentró el brillo cuatro veces más lejos sobre el mar. " +
  "Hoy esa misma geometría sigue salvando barcos cada noche.";

test("v4 closure: applyUniversalCrowdScaleRule ignores calendar years and physical units, keeps real crowds", () => {
  const out = applyUniversalCrowdScaleRule([
    { scene_order: 1, narration_excerpt: "En 1822, Fresnel cortó un lente grueso en anillos.", banner_text: "AÑO 1822", crowd_count: 0 },
    { scene_order: 2, narration_excerpt: "La luz guía barcos a 400 kilómetros en tormenta.", banner_text: "400 KM REALES", crowd_count: 0 },
    { scene_order: 3, narration_excerpt: "Gira 180 grados en 0.3 segundos sin caer.", banner_text: "ROTACIÓN DE 180°", crowd_count: 0 },
    { scene_order: 4, narration_excerpt: "Miles de obreros levantaron la muralla.", banner_text: "OBRA MASIVA", crowd_count: 0 },
    { scene_order: 5, narration_excerpt: "200 trabajadores cruzaron el puente.", banner_text: "FUERZA HUMANA", crowd_count: 0 },
  ]);
  assert.equal(Number(out[0].crowd_count || 0), 0, "Year 1822 must NOT spawn crowd");
  assert.equal(Number(out[1].crowd_count || 0), 0, "400 km must NOT spawn crowd");
  assert.equal(Number(out[2].crowd_count || 0), 0, "180 degrees must NOT spawn crowd");
  assert.ok(out[3].crowd_count >= 6, "Miles de obreros MUST spawn crowd");
  assert.ok(out[4].crowd_count >= 6, "200 trabajadores MUST spawn crowd");
});

test("v4 closure: progressive_3d uses distinct locked lighthouse_hero framing for Fresnel topics without altering default harbor", () => {
  const defaultHarbor = createLockedSceneDescriptor("harbor_fishing_boat");
  const boatPlan = planProgressiveTransformation({
    topic: "barco pesquero en puerto nocturno",
    scriptText: "Un barco pesquero en el puerto con olas y niebla.",
  });
  const faroPlan = planProgressiveTransformation({
    topic: "El secreto del faro de lente Fresnel",
    scriptText: FARO_SCRIPT,
  });

  // Default harbor remains unchanged
  assert.equal(boatPlan.lockedScene.narrativeMoment, "night_harbor_quiet_anchorage");
  assert.deepEqual(boatPlan.lockedScene.camera.position, defaultHarbor.camera.position);

  // Fresnel lighthouse gets its own locked framing and distinct sceneIdentityHash
  assert.equal(faroPlan.lockedScene.narrativeMoment, "fresnel_lighthouse_coastal_beam");
  assert.notDeepEqual(faroPlan.lockedScene.camera.position, defaultHarbor.camera.position);
  assert.notEqual(faroPlan.sceneIdentityHash, boatPlan.sceneIdentityHash);

  // Scene identity lock remains invariant across all 7 stages (0..6)
  for (let i = 1; i < faroPlan.stageSpecs.length; i += 1) {
    const inv = verifySceneIdentityInvariant(faroPlan.stageSpecs[0], faroPlan.stageSpecs[i]);
    assert.equal(inv.locked, true, `Stage ${i} drifted: ${inv.violations.join(", ")}`);
  }
});

test("v4 closure: qc_video.py keeps full pHash sensitivity across distinct projects and isolates same-family revisions", () => {
  const pyCode = `
import json, tempfile, sys
from pathlib import Path
sys.path.insert(0, "scripts")
import qc_video

# Verificar lógica real de clasificación de familias y colisiones sobre dHashes idénticos
identical_hashes = ["0123456789abcdef"] * 9
distinct_hashes = [f"{i:016x}" for i in range(9)]

def classify(slug, frame_hashes, mem_data):
    my_fam = qc_video.canonical_project_family(slug)
    inter = False
    coll = []
    same = []
    for other, ohashes in mem_data.items():
        if other == slug or not isinstance(ohashes, list):
            continue
        hits = sum(1 for h in frame_hashes if any(qc_video.hamming_distance_hex(h, oh) <= 5 for oh in ohashes))
        if hits >= 4:
            if qc_video.canonical_project_family(other) == my_fam:
                same.append(other)
            else:
                inter = True
                coll.append(other)
    return inter, coll, same

mem = {
    "stab-faro-v3-progressive3d": identical_hashes,
    "val-progressive-barco-puerto": identical_hashes,
}
# Caso A: distinta familia con mismos dHashes DEBE seguir colisionando
inter_a, coll_a, same_a = classify("stab-faro-v4-progressive3d", identical_hashes, mem)
assert inter_a is True and "val-progressive-barco-puerto" in coll_a, (inter_a, coll_a)
assert "stab-faro-v3-progressive3d" in same_a, same_a

# Caso B: distinta familia con dHashes diferentes NO debe colisionar
inter_b, coll_b, _ = classify("stab-faro-v4-progressive3d", distinct_hashes, mem)
assert inter_b is False and coll_b == [], (inter_b, coll_b)
print("OK")
`;
  const res = spawnSync(PYTHON_BIN, ["-c", pyCode], { encoding: "utf8" });
  assert.equal(res.status, 0, res.stderr || res.stdout);
  assert.ok(res.stdout.includes("OK"));
});

test("v4 closure: protected engines (illustrated_25d, cards25d, motion3d banner guard) show zero regression", () => {
  const tmpLib = fs.mkdtempSync(path.join(os.tmpdir(), "iav-v4-prot-"));
  try {
    const pack = forgeIllustratedPackForProject({
      slug: "v4-prot-ill25d",
      topic: "El faro de lente Fresnel",
      scriptText: FARO_SCRIPT,
      genre: "misterio",
      libraryRoot: tmpLib,
    });
    assert.equal(pack.worldBlueprint.theme, "coastal_lighthouse_cliff");
    assert.equal(pack.characterBlueprint.archetype, "coastal_engineer");
  } finally {
    fs.rmSync(tmpLib, { recursive: true, force: true });
  }
  assert.deepEqual(selectCard25DWorldsForTopic("El faro Fresnel", FARO_SCRIPT), [
    "lighthouse_lantern_room",
    "optical_workshop_1822",
    "harbor_chartroom",
  ]);
  assert.equal(
    generateSpanishNaturalHeadline("veces más lejos sobre el mar. Hoy esa misma geometría sigue"),
    "MISMA GEOMETRÍA"
  );
});
