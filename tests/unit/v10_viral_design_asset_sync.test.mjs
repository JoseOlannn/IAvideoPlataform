import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { architectAssetsForProject } from "../../src/lib/assets/assetArchitect.mjs";
import { loadAssetCatalog } from "../../src/lib/assets/assetLibrary.mjs";
import {
  BANNED_PLACEHOLDER_BANNERS,
  generateSpanishNaturalHeadline,
  validateSpanishBannerGrammar,
} from "../../src/lib/creative/creativeDirector7.mjs";
import {
  auditViralShortScript,
  writeOrRewriteViralShortScript,
} from "../../src/lib/retention/viralScriptWriter.mjs";
import {
  deserializeSceneRowFromDb,
  serializeSceneRowForDb,
} from "../../src/lib/supabase/sceneSyncCodec.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..", "..");

test("v10.0 viralScriptWriter: reescribe intros cliché y cumple gancho 0–3 s", () => {
  const weak =
    "Hola, hoy te voy a contar cómo construyeron Tenochtitlán sobre un lago. En este video vamos a ver muchos datos históricos interesantes.";
  const auditWeak = auditViralShortScript(weak);
  assert.equal(auditWeak.passed, false);

  const res = writeOrRewriteViralShortScript({
    topic: "Cómo construyeron Tenochtitlán sobre un lago sin que se hundiera",
    rawScript: weak,
    genre: "historia",
  });
  assert.equal(res.rewritten, true);
  assert.equal(res.audit.passed, true, `Issues: ${res.audit.issues.join("; ")}`);
  assert.ok(res.audit.firstSentenceWords >= 5 && res.audit.firstSentenceWords <= 14);
  assert.ok(res.audit.hasTensionHook);

  const generic = writeOrRewriteViralShortScript({
    topic: "Por qué el cielo se vuelve naranja al atardecer",
    rawScript: "",
    genre: "ciencia",
  });
  assert.equal(generic.audit.passed, true);
});

test("v10.0 creativeDirector7: prohíbe placeholders DATO CLAVE / INFO / HECHO", () => {
  for (const banned of BANNED_PLACEHOLDER_BANNERS) {
    const res = validateSpanishBannerGrammar(banned);
    assert.equal(res.valid, false, `'${banned}' debe ser rechazado`);
  }
  const h = generateSpanishNaturalHeadline("Levantaron un doble acueducto de arcilla sobre la laguna.", {
    genre: "historia",
  });
  assert.equal(validateSpanishBannerGrammar(h).valid, true, `Titular inválido: ${h}`);
  assert.equal(BANNED_PLACEHOLDER_BANNERS.has(h.toUpperCase()), false);
});

test("v10.0 assetLibrary + assetArchitect: Reuse-First → Variant → Forge-on-Miss con usageCount >= 2", () => {
  const tmpLib = fs.mkdtempSync(path.join(os.tmpdir(), "iavideo-lib-"));
  const tmpProj1 = fs.mkdtempSync(path.join(os.tmpdir(), "iavideo-p1-"));
  const tmpProj2 = fs.mkdtempSync(path.join(os.tmpdir(), "iavideo-p2-"));
  try {
    const r1 = architectAssetsForProject({
      slug: "test-teno-1",
      topic: "Cómo construyeron Tenochtitlán sobre un lago sin que se hundiera",
      scriptText: "Construyeron Tenochtitlán sobre el lago con chinampas y pirámides.",
      genre: "historia",
      projectDir: tmpProj1,
      libraryRoot: tmpLib,
    });
    assert.equal(r1.createdCount, 3);
    assert.equal(r1.reusedCount, 0);
    assert.ok(fs.existsSync(path.join(tmpProj1, "asset_usage_report.json")));

    const r2 = architectAssetsForProject({
      slug: "test-teno-2",
      topic: "Por qué el agua dulce de Tenochtitlán nunca se mezclaba con el lago salado",
      scriptText: "Un doble acueducto llevaba agua dulce a Tenochtitlán sobre el lago.",
      genre: "historia",
      projectDir: tmpProj2,
      libraryRoot: tmpLib,
    });
    assert.ok(r2.reusedCount >= 2, `Esperado >= 2 reutilizados, obtuvo ${r2.reusedCount}`);
    const world2 = r2.assets.find((a) => a.role === "world");
    const char2 = r2.assets.find((a) => a.role === "character");
    const prop2 = r2.assets.find((a) => a.role === "prop_subject");
    assert.equal(world2?.reused, true);
    assert.ok((world2?.usageCount || 0) >= 2);
    assert.equal(char2?.reused, true);
    assert.ok((char2?.usageCount || 0) >= 2);
    assert.ok(prop2?.action === "created" || prop2?.action === "variant_created");

    const catalog = loadAssetCatalog(tmpLib);
    assert.ok(catalog.assets.length >= 4);
    for (const entry of catalog.assets) {
      assert.ok(entry.blueprintPath);
      assert.ok(fs.existsSync(path.resolve(ROOT, entry.blueprintPath)));
    }
  } finally {
    fs.rmSync(tmpLib, { recursive: true, force: true });
    fs.rmSync(tmpProj1, { recursive: true, force: true });
    fs.rmSync(tmpProj2, { recursive: true, force: true });
  }
});

test("v10.0 sceneSyncCodec: preserva universal_world_blueprint y universal_prop_blueprints sin pérdida", () => {
  const worldBp = { id: "world_test", type: "world", primitives: [{ id: "g", kind: "box", pos: [0, 0, 0], size: [1, 1, 1], color: "#123456" }] };
  const propBp = [{ id: "prop_test", type: "prop_subject", behavior: "float_bob", primitives: [] }];
  const row = serializeSceneRowForDb(
    {
      scene_order: 0,
      start_ms: 0,
      end_ms: 1400,
      background_id: "stage3d_world_ruins",
      camera_motion: "dolly_zoom",
      universal_world_blueprint: worldBp,
      universal_prop_blueprints: propBp,
    },
    "proj-1",
    0,
    { legacyFallback: true, hasMetadataColumn: false }
  );
  const restored = deserializeSceneRowFromDb(row);
  assert.deepEqual(restored.universal_world_blueprint, worldBp);
  assert.deepEqual(restored.universal_prop_blueprints, propBp);
  assert.equal(restored.camera_motion, "dolly_zoom");
});

test("v10.0 generar_voz.py: remapeo PCM exacto por sample (< 50 ms deriva)", () => {
  const py = `
import sys, numpy as np
sys.path.insert(0, 'scripts')
import generar_voz as gv
sr = gv.SAMPLE_RATE
# 0.5s silencio + 1.0s tono voz + 0.5s silencio + 0.8s tono voz
s1 = np.zeros(int(0.5 * sr), dtype=np.int16)
t1 = (np.sin(np.linspace(0, 400, int(1.0 * sr))) * 12000).astype(np.int16)
s2 = np.zeros(int(0.5 * sr), dtype=np.int16)
t2 = (np.sin(np.linspace(0, 300, int(0.8 * sr))) * 12000).astype(np.int16)
pcm = np.concatenate([s1, t1, s2, t2])
stereo = np.repeat(pcm[:, None], 2, axis=1)
words = [
    {"word": "Hola", "startMs": 500, "endMs": 1480},
    {"word": "mundo", "startMs": 2000, "endMs": 2780},
]
parts, shifted, trimmed, intervals = gv.trim_pcm_and_shift_words([stereo.tobytes()], words, max_silence_ms=120, trim_leading=True)
assert len(shifted) == 2
assert abs(shifted[0]["startMs"] - 0) <= 50, f"start drift too large: {shifted[0]}"
assert shifted[1]["startMs"] < 1500, f"silence not trimmed: {shifted[1]}"
assert len(intervals) >= 2
print("PCM_SYNC_OK", shifted, trimmed)
`;
  const res = spawnSync("python", ["-c", py], { cwd: ROOT, encoding: "utf8" });
  assert.equal(res.status, 0, `stderr: ${res.stderr}\nstdout: ${res.stdout}`);
  assert.match(res.stdout, /PCM_SYNC_OK/);
});

test("stabilization: generar_voz.py trims 340ms hook pause even with mild breath noise at boundary", () => {
  const py = `
import sys, numpy as np
sys.path.insert(0, 'scripts')
import generar_voz as gv
sr = gv.SAMPLE_RATE
t1 = (np.sin(np.linspace(0, 300, int(0.8 * sr))) * 12000).astype(np.int16)
# 340ms gap with slight breath noise (~0.016 RMS) at the boundary + clean quiet center
breath = (np.sin(np.linspace(0, 120, int(0.05 * sr))) * 740).astype(np.int16)
gap_mid = np.zeros(int(0.24 * sr), dtype=np.int16)
t2 = (np.sin(np.linspace(0, 300, int(0.8 * sr))) * 12000).astype(np.int16)
pcm = np.concatenate([t1, breath, gap_mid, breath, t2])
stereo = np.repeat(pcm[:, None], 2, axis=1)
words = [
    {"word": "Una", "startMs": 0, "endMs": 800},
    {"word": "lampara", "startMs": 1140, "endMs": 1940},
]
_parts, shifted, trimmed, _intervals = gv.trim_pcm_and_shift_words([stereo.tobytes()], words, max_silence_ms=120, trim_leading=True)
gap_after = shifted[1]["startMs"] - shifted[0]["endMs"]
assert trimmed > 140, f"expected >140ms trimmed, got {trimmed}"
assert gap_after <= 150, f"expected gap <=150ms after trim, got {gap_after}"
print("BREATH_TRIM_OK", trimmed, gap_after)
`;
  const res = spawnSync("python", ["-c", py], { cwd: ROOT, encoding: "utf8" });
  assert.equal(res.status, 0, `stderr: ${res.stderr}\nstdout: ${res.stdout}`);
  assert.match(res.stdout, /BREATH_TRIM_OK/);
});

test("v10.0 qc_narrative_visual.py --enforce-v10: bloquea DATO CLAVE, CÁMARA LENTA falsa y cámaras repetidas (exit 2)", () => {
  const slug = "_tmp_v10_qc_block_test";
  const dir = path.join(ROOT, "public", "proyectos", slug);
  fs.mkdirSync(dir, { recursive: true });
  try {
    fs.writeFileSync(path.join(dir, "script.txt"), "Hola, hoy te voy a contar sobre un mapa raro.", "utf8");
    fs.writeFileSync(path.join(dir, "project_config.json"), JSON.stringify({ format: "short", genre: "ciencia" }), "utf8");
    fs.writeFileSync(
      path.join(dir, "timestamps.json"),
      JSON.stringify({ durationMs: 4000, words: [{ word: "Hola", startMs: 0, endMs: 400 }] }),
      "utf8"
    );
    fs.writeFileSync(
      path.join(dir, "scenes.json"),
      JSON.stringify([
        {
          scene_order: 0,
          start_ms: 0,
          end_ms: 1400,
          background_id: "stage3d_world_lab",
          shot_type: "wide",
          camera_motion: "zoom_in",
          banner_text: "DATO CLAVE",
          kinetic_overlay: { badge: "CÁMARA LENTA" },
          visual_subject_spec: { kind: "airplane_globe_3d", slowMotion: false, timeScale: 1.0 },
        },
        {
          scene_order: 1,
          start_ms: 1400,
          end_ms: 2800,
          background_id: "stage3d_world_lab",
          shot_type: "wide",
          camera_motion: "zoom_in",
          banner_text: "DATO CLAVE",
          visual_subject_spec: { kind: "airplane_globe_3d" },
        },
      ]),
      "utf8"
    );
    const res = spawnSync(
      "python",
      ["scripts/qc_narrative_visual.py", "--slug", slug, "--skip-mp4", "--enforce-v10"],
      { cwd: ROOT, encoding: "utf8" }
    );
    assert.equal(res.status, 2, `Esperado exit 2, obtuvo ${res.status}`);
    const out = JSON.parse(res.stdout);
    assert.equal(out.v10BlockingQc.checks.viral_hook_script_check.passed, false);
    assert.equal(out.v10BlockingQc.checks.hook_camera_variety_check.passed, false);
    assert.equal(out.v10BlockingQc.checks.no_generic_placeholder_or_backdrop.passed, false);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("v10.0 API /api/assets: protegida con sesión de propietario (requireOwnerApiSession)", () => {
  const routePath = path.join(ROOT, "src", "app", "api", "assets", "route.ts");
  assert.ok(fs.existsSync(routePath));
  const content = fs.readFileSync(routePath, "utf8");
  assert.match(content, /requireOwnerApiSession/);
});
