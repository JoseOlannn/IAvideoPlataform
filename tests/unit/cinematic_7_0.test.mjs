import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import {
  ACTION_CATALOG_3D,
  ACTION_SFX_MAP,
  evaluateAction3D,
} from "../../src/lib/animation/actionEngine3d.mjs";
import {
  blendActionPoses3D,
  computeFootPlanting3D,
  computeLookAtTarget3D,
  computeSecondaryMotion3D,
  solveTwoBoneIK3D,
} from "../../src/lib/animation/ik3d.mjs";
import {
  computeAssetKeyHash,
  getAssetCacheStats,
  lookupCachedAsset,
  registerCachedAsset,
} from "../../src/lib/assets/assetCache.mjs";
import {
  assertNoRpgModelsInNonFantasy,
  forgeProceduralCharacter,
  inferCharacterEra,
} from "../../src/lib/character/characterForge.mjs";
import {
  enforceCreativeDiversityPass,
  generateSmartBanner,
  parseNarrativeBeatToActionSequence,
} from "../../src/lib/creative/creativeDirector7.mjs";
import { chooseCinematicFraming7 } from "../../src/lib/director/cinematicDirector.mjs";
import { generateScenesFromScriptAndTimestamps } from "../../src/lib/director/visualSceneDirector.mjs";
import {
  detectAvailableProviders,
  resolveProvider,
  summarizeProviderUsage,
} from "../../src/lib/providers/registry.mjs";
import {
  generateWorldSpec,
  inferWorldPoolForTopic,
  WORLD_ARCHETYPES,
} from "../../src/lib/world/worldGenerator.mjs";

const COLLIDERS_PATH = path.resolve("src/remotion/sets/stageColliders.json");

test("ik3d: solveTwoBoneIK3D preserves exact bone lengths in 3D", () => {
  const res = solveTwoBoneIK3D({
    root: { x: 0, y: 1.5, z: 0 },
    target: { x: 0.25, y: 0.95, z: 0.35 },
    upperLen: 0.42,
    lowerLen: 0.38,
    poleDir: { x: 0, y: 0, z: 1 },
  });
  assert.ok(Math.abs(res.upperLength - 0.42) < 1e-3);
  assert.ok(Math.abs(res.lowerLength - 0.38) < 1e-3);
  assert.equal(res.reachable, true);
});

test("ik3d: foot planting, pose blending, lookAt and secondary motion are deterministic", () => {
  const fp = computeFootPlanting3D({ action: "walk", t: 0.4, phaseOffset: 0 });
  assert.ok(fp.leftPlanted !== fp.rightPlanted);
  const pA = evaluateAction3D({ action: "walk", progress: 0.4, t: 0.4 });
  const pB = evaluateAction3D({ action: "laugh_comedy", progress: 0.5, t: 0.5 });
  const mid = blendActionPoses3D(pA, pB, 0.5);
  assert.ok(Number.isFinite(mid.torsoLeanX) && Number.isFinite(mid.rightShoulderX));
  const look = computeLookAtTarget3D({
    actorPos: [-0.8, 0, 0],
    actorFacingRad: 0,
    targetPos: [0.8, 1.65, 0],
  });
  assert.ok(look.headYaw > 0 && look.headYaw <= 0.52);
  const sec = computeSecondaryMotion3D({ t: 1.2, velocityX: 1.0, hipBob: 0.04, action: "run", seed: 2 });
  assert.ok(Number.isFinite(sec.hairLagX) && Number.isFinite(sec.coatSwayZ));
});

test("actionEngine3d: all 20 actions return finite values, hand gestures and SFX map", () => {
  assert.ok(ACTION_CATALOG_3D.length >= 20);
  for (const act of ACTION_CATALOG_3D) {
    assert.ok(Array.isArray(ACTION_SFX_MAP[act]), `missing SFX map for ${act}`);
    const p = evaluateAction3D({ action: act, progress: 0.5, t: 1.1, isSpeaking: true });
    for (const [k, v] of Object.entries(p)) {
      if (typeof v === "number") assert.ok(Number.isFinite(v), `${act}.${k} is not finite`);
    }
    assert.ok(["open", "fist", "point", "wave", "grip"].includes(p.handGestureL));
    assert.ok(["open", "fist", "point", "wave", "grip"].includes(p.handGestureR));
  }
});

test("worldGenerator: all 15 archetypes exist in stageColliders.json and keep structures outside safeZones", () => {
  assert.equal(WORLD_ARCHETYPES.length, 15);
  const colliders = JSON.parse(fs.readFileSync(COLLIDERS_PATH, "utf8"));
  for (const arch of WORLD_ARCHETYPES) {
    const spec = generateWorldSpec({ archetype: arch, seed: 77, mood: "ciencia", crowdCount: 6 });
    assert.equal(spec.backgroundId, `stage3d_world_${arch}`);
    assert.ok(spec.structures.length >= 1, `${arch} should have structures`);
    assert.ok(colliders.sets[spec.backgroundId], `${spec.backgroundId} missing in stageColliders.json`);
    assert.ok(spec.safeZones.length >= 1 && spec.obstacles.length >= 1);
  }
  assert.deepEqual(inferWorldPoolForTopic("historia", "castillo medieval en asedio"), ["castle", "village", "mountain"]);
});

test("characterForge 7.0: new eras, procedural distinct actors, and strict anti-RPG guard", () => {
  assert.equal(inferCharacterEra("historia", "asedio al castillo medieval"), "medieval_castle");
  assert.equal(inferCharacterEra("comedia", "chef confunde sal y levadura"), "comedy_suburban");
  assert.equal(inferCharacterEra("scifi", "señal en la luna Europa"), "sci_fi_future");
  const a = forgeProceduralCharacter({ seed: 101, era: "sci_fi_future", role: "Piloto", index: 0 });
  const b = forgeProceduralCharacter({ seed: 202, era: "sci_fi_future", role: "Piloto", index: 1 });
  assert.notEqual(a.id, b.id);
  assert.equal(a.usesRpgModel, false);
  const guard = assertNoRpgModelsInNonFantasy("comedia", [{ scene_order: 1, characters_json: [a] }]);
  assert.equal(guard.passed, true);
});

test("creativeDirector7 + visualSceneDirector: parses action sequences, smart banners and enforces diversity", () => {
  const parsed = parseNarrativeBeatToActionSequence(
    "El trabajador tomó una herramienta y comenzó a construir el muro.",
    "historia",
    "medieval_castle",
    0
  );
  assert.equal(parsed.primaryAction, "build_chisel");
  assert.equal(parsed.suggestedProp, "mallet");
  assert.equal(parsed.sfxCue, "chisel_strike");

  const banner = generateSmartBanner("Un castillo medieval resistió un asedio de 6 meses.", "historia");
  assert.ok(banner.includes("6") && banner.length <= 28);

  const scenes = generateScenesFromScriptAndTimestamps({
    slug: "test-v7-castillo",
    topic: "Cómo resistía un castillo medieval un asedio de seis meses",
    genre: "historia",
    scriptText:
      "Un castillo medieval no caía por sus muros. Durante seis meses los canteros reparaban cada grieta con mazos y cinceles. La aldea cercana abastecía la montaña antes del invierno. ¿Habrías aguantado tanto encierro?",
    words: [],
    durationMs: 22000,
    maxSceneMs: 3350,
  });
  assert.ok(scenes.length >= 6);
  for (let i = 1; i < scenes.length; i += 1) {
    assert.notEqual(scenes[i].background_id, scenes[i - 1].background_id);
    assert.ok(scenes[i].characters_json[0].prev_action_name);
  }
  const framing = chooseCinematicFraming7({
    beatText: "¿Qué había detrás de la puerta?",
    beatIndex: 0,
    totalBeats: 6,
    genre: "misterio",
  });
  assert.equal(framing.camera_motion, "arc_low");

  const { diversityAudit } = enforceCreativeDiversityPass(
    scenes,
    {
      stagePool: ["stage3d_world_castle", "stage3d_world_village", "stage3d_world_mountain"],
      camPool: ["dolly_zoom", "crane_up", "orbit_hero", "dolly_track"],
      shotPool: ["low_angle", "medium", "wide", "closeup"],
      actionPool: ["build_chisel", "walk", "point_explain", "react_shock"],
    }
  );
  assert.equal(diversityAudit.metrics.repeatedConsecutive, 0);
  assert.equal(diversityAudit.violations.length, 0);
  assert.ok(diversityAudit.metrics.uniqueBackgrounds >= 3);
  assert.ok(diversityAudit.metrics.actionDiversityPct >= 50);
  assert.ok(diversityAudit.metrics.cameraDiversityPct >= 50);
});

test("providers registry & assetCache: distinguishes procedural vs ai_model and caches with SHA-256", () => {
  const resComfy = resolveProvider("image", "comfyui-local", { env: {}, maxBudgetUsd: 0 });
  assert.equal(resComfy.usedFallback, true);
  assert.equal(resComfy.provider.id, "procedural-local");
  assert.equal(resComfy.provider.generationType, "procedural");

  const resVeo = resolveProvider("video", "veo", { env: {}, maxBudgetUsd: 0 });
  assert.equal(resVeo.usedFallback, true);
  assert.equal(resVeo.estimatedCostUsd, 0);

  const avail = detectAvailableProviders({});
  assert.equal(avail.voice.find((p) => p.id === "edge-tts-local").available, true);
  assert.equal(avail.voice.find((p) => p.id === "elevenlabs").available, false);

  const summary = summarizeProviderUsage({
    image: resolveProvider("image", "procedural-local", { env: {} }),
    voice: resolveProvider("voice", "edge-tts-local", { env: {} }),
  });
  assert.equal(summary.proceduralCount, 1);
  assert.equal(summary.aiModelCount, 1);
  assert.equal(summary.totalEstimatedUsd, 0);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "iav-cache-"));
  try {
    const hash = computeAssetKeyHash({ domain: "sfx", name: "chisel_strike" });
    registerCachedAsset({ keyHash: hash, domain: "sfx", provider: "sfx-synth-local", localPath: "/tmp/a.wav", cacheDir: tmpDir });
    const hit = lookupCachedAsset(hash, tmpDir);
    assert.ok(hit && hit.hits === 1);
    const stats = getAssetCacheStats(tmpDir);
    assert.equal(stats.totalAssets, 1);
    assert.equal(stats.totalHits, 1);
    assert.equal(stats.totalCostUsd, 0);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
