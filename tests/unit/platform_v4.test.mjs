import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { buildCreativeBrief } from "../../src/lib/creative/brief.mjs";
import { analyzeProjectRetention } from "../../src/lib/retention/analyzer.mjs";
import {
  applyThumbnailSelection,
  proposeThumbnailVariants,
  STYLE_PRESETS,
  THUMBNAIL_STYLE_IDS,
} from "../../src/lib/thumbnails/core.mjs";
import { checkSpanishOrthography } from "../../src/lib/validation/orthography.mjs";
import {
  VALID_BACKGROUNDS,
  VALID_CAMERA_MOTIONS,
  VALID_EFFECTS,
} from "../../src/lib/validation/scenes.mjs";

test("Thumbnail Studio propone 3 variantes distintas y protege la favorita sin confirmación", () => {
  assert.equal(THUMBNAIL_STYLE_IDS.length, 11);
  assert.ok(STYLE_PRESETS.mystery && STYLE_PRESETS.editorial);

  const state = proposeThumbnailVariants({
    slug: "demo-test",
    title: "¿Qué pasaría si la Tierra dejara de girar?",
    topic: "Física de la rotación terrestre",
    scenes: [
      { background_id: "sim_earth_3d_orbit", banner_text: "1,670 KM/H", characters_json: [{ id: "n" }] },
      { background_id: "sim_earth_brake_shockwave", characters_json: [] },
      { background_id: "sim_ocean_poles_3d", characters_json: [{ id: "n" }] },
    ],
    category: "science",
    format: "1080x1920",
  });

  assert.equal(state.variants.length, 3);
  const styles = new Set(state.variants.map((v) => v.style));
  assert.equal(styles.size, 3);

  const pick1 = applyThumbnailSelection(state, "var-1");
  assert.equal(pick1.ok, true);
  assert.equal(pick1.state.lockedFavoriteId, "var-1");

  const blocked = applyThumbnailSelection(pick1.state, "var-2");
  assert.equal(blocked.ok, false);
  assert.equal(blocked.requiresConfirmation, true);

  const forced = applyThumbnailSelection(pick1.state, "var-2", { confirmOverwrite: true });
  assert.equal(forced.ok, true);
  assert.equal(forced.state.lockedFavoriteId, "var-2");
});

test("Creative Brief adapta estilo, grado de color y subtítulos por categoría", () => {
  const mystery = buildCreativeBrief({
    slug: "misterio-1",
    title: "El faro que se apagó",
    format: "long",
    category: "mystery",
  });
  const doc = buildCreativeBrief({
    slug: "doc-1",
    title: "Los agujeros negros",
    format: "long",
    category: "documentary",
  });
  assert.equal(mystery.recommendedColorGrade, "noir_suspense");
  assert.equal(doc.recommendedColorGrade, "documentary_clean");
  assert.notEqual(mystery.recommendedSubtitleStyle, doc.recommendedSubtitleStyle);
});

test("Retention Analyzer entrega score heurístico honesto y observaciones MM:SS", () => {
  const rep = analyzeProjectRetention({
    scenes: [
      { scene_order: 0, start_ms: 0, end_ms: 5200, background_id: "espacio", camera_motion: "static" },
      { scene_order: 1, start_ms: 5200, end_ms: 8200, background_id: "espacio", camera_motion: "zoom_in" },
    ],
    captions: [],
    scriptText: "Hola bienvenidos a este video.",
    format: "short",
  });
  assert.equal(rep.isEstimate, true);
  assert.equal(rep.provenance, "heuristic_model_estimate");
  assert.ok(rep.observations.length >= 3);
  assert.match(rep.observations[0].timestamp, /^\d{2}:\d{2}$/);
});

test("Orthography checker detecta signos faltantes y guiones largos", () => {
  assert.equal(checkSpanishOrthography("¿Cómo funciona esto?").valid, true);
  assert.equal(checkSpanishOrthography("Como funciona?").valid, false);
  assert.equal(checkSpanishOrthography("Dato — impacto").valid, false);
});

test("Catálogo 4.0 incluye cámaras, FX y mundo faro de misterio", () => {
  for (const cam of ["handheld", "whip_pan", "rack_focus", "dolly_out"]) {
    assert.ok(VALID_CAMERA_MOTIONS.has(cam), `Falta cámara ${cam}`);
  }
  for (const fx of ["film_grain", "bloom", "rain", "electricity", "snowfall", "snow_sparks"]) {
    assert.ok(VALID_EFFECTS.has(fx), `Falta efecto ${fx}`);
  }
  assert.ok(VALID_BACKGROUNDS.has("sim_mystery_lighthouse_3d"));
});

test("APIs de Thumbnail Studio exigen requireOwnerApiSession", () => {
  const root = process.cwd();
  for (const rel of [
    "src/app/api/projects/[id]/thumbnails/route.ts",
    "src/app/api/projects/[id]/thumbnails/sync/route.ts",
  ]) {
    const code = fs.readFileSync(path.join(root, rel), "utf8");
    assert.ok(code.includes("requireOwnerApiSession"), `Falta auth en ${rel}`);
  }
});
