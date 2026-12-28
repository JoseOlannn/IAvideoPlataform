import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { FACTORY_STAGES } from "../../scripts/factory_pipeline.mjs";

const ROOT = path.resolve(process.cwd());

test("P0: requirements.txt incluye numpy y Pillow", () => {
  const req = fs.readFileSync(path.join(ROOT, "requirements.txt"), "utf8");
  assert.match(req, /edge-tts/i);
  assert.match(req, /mutagen/i);
  assert.match(req, /numpy/i);
  assert.match(req, /Pillow/i);
});

test("P0: storage.ts y sync_media.mjs usan el mismo bucket por defecto (iavideo-media)", () => {
  const storageTs = fs.readFileSync(path.join(ROOT, "src/lib/supabase/storage.ts"), "utf8");
  const syncMjs = fs.readFileSync(path.join(ROOT, "scripts/sync_media.mjs"), "utf8");
  assert.match(storageTs, /"iavideo-media"/);
  assert.doesNotMatch(storageTs, /"iavideo-assets"/);
  assert.match(syncMjs, /SUPABASE_STORAGE_BUCKET/);
  assert.match(syncMjs, /"iavideo-media"/);
});

test("P0: migración 005 amplía camera_motion, transition y crea production_costs + creative_memory con RLS", () => {
  const sql = fs.readFileSync(
    path.join(ROOT, "supabase/migrations/005_storytelling_engine_p0.sql"),
    "utf8"
  );
  for (const tok of ["tracking", "dolly_in", "tilt_up", "tilt_down", "cross_dissolve", "hard_cut", "flash_white"]) {
    assert.ok(sql.includes(`'${tok}'`), `Falta '${tok}' en migración 005`);
  }
  assert.match(sql, /create table if not exists public\.production_costs/i);
  assert.match(sql, /create table if not exists public\.creative_memory/i);
  assert.match(sql, /enable row level security/i);
  assert.match(sql, /to service_role/i);
});

test("P0: factory_pipeline.mjs define 11 etapas y recupera desde checkpoint tras fallo simulado", () => {
  assert.equal(FACTORY_STAGES.length, 11);
  const slug = `test-p0-ckpt-${Date.now()}`;
  const dir = path.join(ROOT, "public/proyectos", slug);
  try {
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "script.txt"), "Prueba corta de checkpoint local.", "utf8");
    fs.writeFileSync(
      path.join(dir, "scenes.json"),
      JSON.stringify([{ scene_order: 1, start_ms: 0, end_ms: 3000, background_id: "stage3d_studio", camera_motion: "dolly_in", characters_json: [] }]),
      "utf8"
    );
    // Simular fallo en 'voice' para validar que 'brief' y 'creative_plan' quedan done
    const r1 = spawnSync(
      process.execPath,
      ["scripts/factory_pipeline.mjs", "--slug", slug, "--simulate-fail", "voice", "--skip-render"],
      { cwd: ROOT, encoding: "utf8" }
    );
    assert.notEqual(r1.status, 0);
    const st = JSON.parse(fs.readFileSync(path.join(dir, "pipeline_state.json"), "utf8"));
    assert.equal(st.stages.brief.status, "done");
    assert.equal(st.stages.creative_plan.status, "done");
    assert.equal(st.stages.voice.status, "failed");
    assert.equal(st.lastFailedStage, "voice");
    assert.equal(st.totalCostUsd, 0);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("P1: Stage3D registra 8 escenarios 3D reales y UI storytelling incluye clean_storytelling + ribbon_*", () => {
  const diorama = fs.readFileSync(path.join(ROOT, "src/remotion/three/DioramaSets3D.tsx"), "utf8");
  const expectedSets = [
    "stage3d_studio",
    "stage3d_hospital_night",
    "stage3d_rural_clinic",
    "stage3d_boardroom",
    "stage3d_egypt_village",
    "stage3d_lab_tech",
    "stage3d_dark_street",
    "stage3d_office_desk",
  ];
  for (const id of expectedSets) {
    assert.ok(diorama.includes(`"${id}"`), `Falta escenario 3D ${id}`);
  }
  const captions = fs.readFileSync(path.join(ROOT, "src/remotion/components/AnimatedCaptions.tsx"), "utf8");
  assert.match(captions, /clean_storytelling/);
  const banner = fs.readFileSync(path.join(ROOT, "src/remotion/components/TopBanner.tsx"), "utf8");
  assert.match(banner, /ribbon_yellow/);
  assert.match(banner, /ribbon_blue/);
  assert.match(banner, /ribbon_orange/);
  const bubble = fs.readFileSync(path.join(ROOT, "src/remotion/components/SpeechBubble.tsx"), "utf8");
  assert.match(bubble, /comic_rect/);
});

test("P1: qc_video.py calcula dHash perceptual y distingue movimiento central vs borde", () => {
  const py = `
import json, sys
import numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, "scripts")
import qc_video as qv

img1 = Image.new("RGB", (180, 320), (30, 40, 60))
d1 = ImageDraw.Draw(img1)
d1.rectangle([60, 100, 120, 200], fill=(240, 200, 40))

img2 = img1.copy()
img3 = Image.new("RGB", (180, 320), (20, 25, 35))
d3 = ImageDraw.Draw(img3)
d3.ellipse([70, 95, 135, 210], fill=(250, 90, 60))

h1, h2, h3 = qv.compute_dhash64(img1), qv.compute_dhash64(img2), qv.compute_dhash64(img3)
assert qv.hamming_distance_hex(h1, h2) == 0
assert qv.hamming_distance_hex(h1, h3) > 0

c, b = qv.detect_zoom_only_pair(np.asarray(img1, dtype=np.float32), np.asarray(img3, dtype=np.float32))
assert c > b, (c, b)
print(json.dumps({"dhash1": h1, "dist13": qv.hamming_distance_hex(h1, h3), "centerMot": round(c, 2), "borderMot": round(b, 2)}))
`;
  const res = spawnSync("python", ["-c", py], { encoding: "utf8", cwd: ROOT });
  assert.equal(res.status, 0, res.stderr || res.stdout);
  const out = JSON.parse(res.stdout.trim());
  assert.ok(out.centerMot > out.borderMot);
});
