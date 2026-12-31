import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

import {
  applyUniversalCrowdScaleRule,
  findActorCollision,
  loadStageColliders,
  solveScenePlacements,
  verifyHeroPropSightline,
} from "../../src/lib/director/autoPlacementSolver.mjs";
import { computeBannerContinuityFlags } from "../../src/lib/video/bannerContinuity.mjs";
import { generateScenesFromScriptAndTimestamps } from "../../src/lib/director/visualSceneDirector.mjs";
import { forgeCharacterBlueprints, inferCharacterEra } from "../../src/lib/character/characterForge.mjs";
import { getProviderCatalog } from "../../src/lib/providers/registry.mjs";

const ROOT = process.cwd();

test("stageColliders.json es fuente única válida y Auto-Placement Solver evita obstáculos", () => {
  const reg = loadStageColliders();
  assert.ok(reg.sets.stage3d_egypt_pyramid_site);
  assert.ok(reg.sets.stage3d_modular_ancient_roman);
  assert.ok(reg.sets.stage3d_modular_space_cosmos);

  // Colocar a propósito un actor DENTRO de la Gran Pirámide (z=-5.0)
  const hit = findActorCollision("stage3d_egypt_pyramid_site", 0, -5.0);
  assert.ok(hit && hit.id === "great_pyramid");

  const dirty = [
    {
      scene_order: 1,
      background_id: "stage3d_egypt_pyramid_site",
      characters_json: [
        { id: "hemiunu", x: 50, z_depth: -6.0 },
        { id: "khepri", x: 52, z_depth: -6.0 },
      ],
    },
  ];
  const { scenes, totalAdjustments } = solveScenePlacements(dirty);
  assert.ok(totalAdjustments >= 2);
  const offsetZ = reg.sets.stage3d_egypt_pyramid_site.childrenOffsetZ;
  for (const c of scenes[0].characters_json) {
    const wx = (c.x - 50) * 0.048;
    const wz = c.z_depth + offsetZ;
    assert.equal(findActorCollision("stage3d_egypt_pyramid_site", wx, wz), null);
  }
});

test("Crowd Scale Rule y Sightline Check funcionan genéricamente", () => {
  const res = applyUniversalCrowdScaleRule([
    { scene_order: 1, narration_excerpt: "Miles de obreros levantaron la obra.", crowd_count: 0 },
    { scene_order: 2, narration_excerpt: "Una charla privada.", crowd_count: 0 },
  ]);
  assert.ok(res[0].crowd_count >= 6);
  assert.equal(res[1].crowd_count, 0);

  const blocked = verifyHeroPropSightline({
    background_id: "stage3d_egypt_quarry_workshop",
    shot_type: "prop_focus",
    characters_json: [{ id: "nefer", x: 50, z_depth: 0.4 }],
  });
  assert.equal(blocked.clear, false);
  const clear = verifyHeroPropSightline({
    background_id: "stage3d_egypt_quarry_workshop",
    shot_type: "prop_focus",
    characters_json: [],
  });
  assert.equal(clear.clear, true);
});

test("computeBannerContinuityFlags elimina parpadeo en banners consecutivos idénticos", () => {
  const flags = computeBannerContinuityFlags([
    { banner_text: "BLOQUES DE 2.5 TONELADAS" },
    { banner_text: "bloques  de 2.5 toneladas" },
    { banner_text: "VISIR HEMIUNU" },
    { banner_text: null },
  ]);
  assert.deepEqual(flags[0], { continuesFromPrev: false, continuesToNext: true });
  assert.deepEqual(flags[1], { continuesFromPrev: true, continuesToNext: false });
  assert.deepEqual(flags[2], { continuesFromPrev: false, continuesToNext: false });
  assert.deepEqual(flags[3], { continuesFromPrev: false, continuesToNext: false });
});

test("Story-to-Action Engine y Character Forge 6.0 sintetizan temas romanos sin hardcoding", () => {
  assert.equal(inferCharacterEra("historia", "Acueductos romanos"), "ancient_roman");
  const script = "Miles de romanos construyeron acueductos de piedra con arcos perfectos. Vitruvio midió la pendiente exacta para llevar agua a la ciudad.";
  const words = script.split(/\s+/).map((w, i) => ({ word: w, startMs: i * 420, endMs: (i + 1) * 420 }));
  const scenes = generateScenesFromScriptAndTimestamps({
    slug: "test-romanos",
    topic: "Acueductos romanos",
    genre: "historia",
    scriptText: script,
    words,
    durationMs: words.length * 420,
    maxSceneMs: 3350,
  });
  assert.ok(scenes.length >= 2);
  assert.ok(scenes.every((s) => s.end_ms - s.start_ms <= 3500));
  assert.ok(scenes.some((s) => s.background_id === "stage3d_modular_ancient_roman"));
  assert.ok(scenes[0].crowd_count >= 6);
  assert.ok(scenes.every((s) => ["hard_cut", "whip_pan", "zoom_punch", "wipe_band", "flash_impact"].includes(s.transition)));

  const catalog = getProviderCatalog();
  for (const dom of ["image", "video", "animation", "models_3d", "voice", "music", "sfx"]) {
    assert.ok(Array.isArray(catalog[dom]) && catalog[dom].length >= 1, `Falta dominio ${dom}`);
  }
});

test("Normalización fonética Python acentúa nombres para TTS sin alterar subtítulos visibles", () => {
  const proc = spawnSync(
    "python",
    [
      "-c",
      "import sys, json; sys.path.insert(0, 'scripts'); from audio.pronunciation import normalize_for_tts, restore_display_word; t, a = normalize_for_tts('Hemiunu y Vitruvio en Guiza'); print(json.dumps({'tts': t, 'restored': restore_display_word('Hemiúnu', a)}, ensure_ascii=False))",
    ],
    { cwd: ROOT, encoding: "utf8" }
  );
  assert.equal(proc.status, 0, proc.stderr);
  const parsed = JSON.parse(proc.stdout);
  assert.ok(parsed.tts.includes("Hemiúnu") && parsed.tts.includes("Vitrúvio") && parsed.tts.includes("Guíza"));
  assert.equal(parsed.restored, "Hemiunu");
});

test("qc_narrative_visual.py v6 bloquea colisión actor-obstáculo intencional", () => {
  const tmpSlug = `_tmp_qc6_col_${Date.now()}`;
  const tmpDir = path.join(ROOT, "public", "proyectos", tmpSlug);
  fs.mkdirSync(tmpDir, { recursive: true });
  try {
    fs.writeFileSync(path.join(tmpDir, "project_config.json"), JSON.stringify({ genre: "historia" }), "utf8");
    fs.writeFileSync(
      path.join(tmpDir, "character_blueprints.json"),
      JSON.stringify(forgeCharacterBlueprints({ slug: tmpSlug, genre: "historia", topic: "Pirámide", cast: [{ id: "khepri" }] })),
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
          genre: "historia",
          crowd_count: 8,
          narration_excerpt: "Miles de obreros.",
          characters_json: [
            { id: "khepri", x: 50, z_depth: -5.5, facing_deg: 28, outfit: "egyptian_worker", action_name: "haul_rope", held_prop: "rope", rig_type: "modular_forge_3d", hand_contact_verified: true },
          ],
          scene_actions: [{ actorId: "khepri", action: "haul_rope" }],
        },
      ]),
      "utf8"
    );
    const proc = spawnSync("python", ["scripts/qc_narrative_visual.py", "--slug", tmpSlug, "--skip-mp4"], {
      cwd: ROOT,
      encoding: "utf8",
    });
    assert.equal(proc.status, 2, `Esperaba FAIL (2) por colisión, obtuve ${proc.status}`);
    const parsed = JSON.parse(proc.stdout);
    assert.ok(["narrative-visual-qc-v6", "narrative-visual-qc-v7", "narrative-visual-qc-v9", "narrative-visual-qc-v10", "narrative-visual-qc-v11-multilane"].includes(parsed.version));
    assert.equal(parsed.metrics.actorObstacleCollisionPassed, false);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
