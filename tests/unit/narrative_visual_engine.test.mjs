import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

import { ACTION_CATALOG_3D, evaluateAction3D } from "../../src/lib/animation/actionEngine3d.mjs";
import { validateSceneContract } from "../../src/lib/director/sceneContract.mjs";
import { buildCastBible, directNarrativeScenes } from "../../src/lib/director/visualSceneDirector.mjs";
import { directVideoProduction } from "../../src/lib/director/creativeDirector.mjs";

const ROOT = process.cwd();

test("ActionEngine3D expone 17 acciones deterministas con cinemática diferenciada", () => {
  assert.equal(ACTION_CATALOG_3D.length, 17);
  const a1 = evaluateAction3D({ action: "build_chisel", progress: 0.45, t: 1.2 });
  const a2 = evaluateAction3D({ action: "build_chisel", progress: 0.45, t: 1.2 });
  assert.deepEqual(a1, a2);

  const haul = evaluateAction3D({ action: "haul_rope", progress: 0.5, t: 0.4 });
  const jump = evaluateAction3D({ action: "jump", progress: 0.5, t: 0.5 });
  const sit = evaluateAction3D({ action: "sit", progress: 0.5, t: 0.5 });
  assert.ok(haul.torsoLeanX < -0.2, "haul_rope debe inclinar hacia atrás");
  assert.ok(jump.hipY > 0.3, "jump debe elevar cadera en el aire");
  assert.ok(sit.hipY < -0.3 && sit.leftKneeX > 1.0, "sit debe flexionar rodillas");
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
