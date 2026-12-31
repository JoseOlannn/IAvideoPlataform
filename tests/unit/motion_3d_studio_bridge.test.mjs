import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import {
  buildMotion3DStoryboardAndScene,
  loadRealStoriesBank,
  resolveMotion3DKitRoot,
  selectMotion3DStyle,
} from "../../src/lib/motion3d/motion3dDirector.mjs";
import { resolveVisualLane } from "../../src/lib/visualStyleRouter.mjs";
import {
  deserializeSceneRowFromDb,
  serializeSceneRowForDb,
} from "../../src/lib/supabase/sceneSyncCodec.mjs";
import {
  checkMotion3DEnvironment,
  findFfmpegBinary,
  registerMotion3DSceneInLibrary,
  resolvePythonBin,
  reuseMotion3DAsset,
} from "../../scripts/motion3dBridge.mjs";

test("motion_3d_studio: resolveVisualLane routes renderEngine & motion3dStyle without breaking other lanes", () => {
  assert.equal(resolveVisualLane({ renderEngine: "motion_3d_studio", genre: "ciencia" }), "motion_3d_studio");
  assert.equal(resolveVisualLane({ motion3dStyle: "04-vista-explotada", genre: "historia" }), "motion_3d_studio");
  assert.equal(
    resolveVisualLane({ allowMotion3dAuto: true, topic: "Cómo funciona un reloj mecánico por dentro" }),
    "motion_3d_studio"
  );
  // Lanes existentes intactos
  assert.equal(resolveVisualLane({ genre: "ciencia", topic: "aviones ruta" }), "clean_3d");
  assert.equal(resolveVisualLane({ genre: "fantasia" }), "illustrated_25d");
  assert.equal(resolveVisualLane({ stylePack: "illustrated_25d_cards" }), "illustrated_25d_cards");
  assert.equal(resolveVisualLane({ formatMode: "PROGRESSIVE_TRANSFORMATION" }), "progressive_3d");
});

test("motion_3d_studio: selectMotion3DStyle chooses 01..10 archetypes accurately", () => {
  assert.equal(selectMotion3DStyle({ topic: "despiece de reloj mecánico por dentro" }).styleId, "04-vista-explotada");
  assert.equal(selectMotion3DStyle({ topic: "crecimiento en millones de usuarios en rascacielos" }).styleId, "05-datos-en-rascacielos");
  assert.equal(selectMotion3DStyle({ topic: "chip de computadora en circuito" }).styleId, "08-circuito-nocturno");
  assert.equal(selectMotion3DStyle({ explicitStyle: "07" }).styleId, "07-maqueta-nocturna");
});

test("motion_3d_studio: loadRealStoriesBank reads 790 stories / 21 categories (CC BY-SA 4.0) when kit is present", () => {
  const kitRoot = resolveMotion3DKitRoot();
  if (!kitRoot) return; // Entorno CI sin kit local ignorado en git
  const bank = loadRealStoriesBank(kitRoot);
  assert.equal(bank.license, "CC BY-SA 4.0");
  assert.equal(bank.categories.length, 21);
  assert.equal(bank.stories.length, 790);
});

test("motion_3d_studio: buildMotion3DStoryboardAndScene aligns to audio, >=2 hook cuts in 0-3s, no DATO CLAVE", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "iav-m3d-"));
  try {
    const words = [
      { word: "Este", startMs: 0, endMs: 280 },
      { word: "reloj", startMs: 280, endMs: 650 },
      { word: "late", startMs: 650, endMs: 980 },
      { word: "sin", startMs: 980, endMs: 1200 },
      { word: "pilas", startMs: 1200, endMs: 1580 },
      { word: "durante", startMs: 1580, endMs: 2100 },
      { word: "años", startMs: 2100, endMs: 2650 },
      { word: "gracias", startMs: 2650, endMs: 3200 },
    ];
    const res = buildMotion3DStoryboardAndScene({
      slug: "unit-test-watch",
      projectDir: tmpDir,
      styleId: "04-vista-explotada",
      topic: "Cómo funciona un reloj mecánico sin pilas",
      title: "Reloj Mecánico",
      words,
      durationMs: 26500,
    });
    assert.ok(fs.existsSync(res.escenaPath));
    assert.ok(fs.existsSync(res.fichaPath));
    const code = fs.readFileSync(res.escenaPath, "utf8");
    assert.match(code, /export const ajustes\s*=/);
    assert.match(code, /export function crear\s*\(/);
    assert.match(code, /duracion:\s*DURACION/);
    assert.ok(res.scenes.length >= 8);
    assert.equal(res.scenes[res.scenes.length - 1].end_ms, 26500);
    // >= 2 cortes en [0.0s, 3.0s]
    const hookCuts = res.scenes.filter((s) => s.start_ms < 3000);
    assert.ok(hookCuts.length >= 2, `Expected >=2 cuts in 0-3s, got ${hookCuts.length}`);
    for (const sc of res.scenes) {
      assert.equal(sc.render_lane, "motion_3d_studio");
      assert.equal(sc.render_engine, "motion_3d_studio");
      assert.ok(!/DATO CLAVE|^INFO$|^HECHO$/i.test(sc.banner_text));
    }

    // Round-trip sceneSyncCodec
    const dbRow = serializeSceneRowForDb(res.scenes[0], "proj-1", 0, { hasMetadataColumn: true });
    const back = deserializeSceneRowFromDb(dbRow);
    assert.equal(back.render_lane, "motion_3d_studio");
    assert.equal(back.render_engine, "motion_3d_studio");
    assert.equal(back.motion_3d_spec.styleId, "04-vista-explotada");
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("motion_3d_studio: registerMotion3DSceneInLibrary & reuseMotion3DAsset work in isolated temp library", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "iav-m3d-lib-"));
  try {
    const escena = path.join(tmpDir, "escena.js");
    const ficha = path.join(tmpDir, "ficha.json");
    const libRoot = path.join(tmpDir, "library");
    fs.writeFileSync(escena, "export const ajustes={duracion:10}; export function crear(){return {pintar(){}};}\n");
    fs.writeFileSync(ficha, JSON.stringify({ durationSec: 10, styleId: "04-vista-explotada" }));
    const reg = registerMotion3DSceneInLibrary({
      slug: "demo-watch",
      styleId: "04-vista-explotada",
      topic: "reloj mecanico",
      title: "Reloj Demo",
      escenaPath: escena,
      fichaPath: ficha,
      libraryRoot: libRoot,
    });
    assert.equal(reg.assetId, "motion3d_demo-watch");
    assert.ok(fs.existsSync(reg.escenaPath));
    assert.ok(fs.existsSync(reg.fichaPath));
    const reused = reuseMotion3DAsset(reg.assetId, "demo-watch-v2", libRoot);
    assert.equal(reused.usageCount, 2);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("motion_3d_studio: cross-platform bins, preflight check, CERO PILAS banner, thousands dot & night city generator", () => {
  assert.ok(typeof resolvePythonBin() === "string" && resolvePythonBin().length > 0);
  assert.ok(typeof findFfmpegBinary() === "string" && findFfmpegBinary().length > 0);
  const envStatus = checkMotion3DEnvironment({ kitRoot: "/nonexistent/taller-3d-missing" });
  assert.equal(envStatus.ready, false);
  assert.equal(envStatus.kitPresent, false);
  assert.ok(envStatus.remediation.some((r) => r.includes("assets/kits/taller-3d")));
  assert.ok(typeof envStatus.totalRamGb === "number" && envStatus.totalRamGb > 0);
  assert.ok([1, 2].includes(envStatus.recommendedPestanas));
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "iav-m3d-city-"));
  try {
    const watch = buildMotion3DStoryboardAndScene({
      slug: "watch-check",
      projectDir: tmpDir,
      styleId: "04-vista-explotada",
      topic: "reloj mecánico sin pilas",
      title: "Reloj",
      durationMs: 22000,
    });
    assert.ok(watch.scenes.some((s) => s.banner_text === "CERO PILAS DENTRO"));
    assert.ok(watch.scenes.some((s) => s.banner_text.includes("28.800")));
    assert.ok(watch.scenes.every((s) => !s.banner_text.includes("ZERO")));
    assert.ok(new Set(watch.scenes.map((s) => s.background_id)).size >= 3);
    assert.ok(watch.scenes.every((s) => typeof s.retention_meta?.tensionLevel === "number"));

    const city = buildMotion3DStoryboardAndScene({
      slug: "city-check",
      projectDir: tmpDir,
      styleId: "05-datos-en-rascacielos",
      topic: "crecimiento en millones",
      title: "Rascacielos",
      durationMs: 20000,
    });
    const cityCode = fs.readFileSync(city.escenaPath, "utf8");
    assert.match(cityCode, /ctx\.luces\.noche/);
    assert.match(cityCode, /towerHeights/);
    assert.match(cityCode, /ctx\.practica/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
