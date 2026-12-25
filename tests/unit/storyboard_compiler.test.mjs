import assert from "node:assert/strict";
import test from "node:test";
import { compileCompactStoryboard } from "../../src/lib/storyboard/compiler.mjs";

test("compileCompactStoryboard genera scenes.json válido en Sistema 4.0 (strictRhythm) y ahorra tokens", () => {
  const compact = {
    slug: "demo-eco-v4",
    title: "Demo Eco v4",
    mood: "tension",
    protagonist: {
      id: "alex",
      outfit: "casual",
      accessory: "glasses",
      age_stage: "adult",
      hair_style: "short",
    },
    beats: [
      { bg: "espacio", expr: "shocked", pose: "hands_up", banner: "DATO CLAVE", bStyle: "alert", sfx: "frenazo", props: ["tierra@70,46:pulse"] },
      { bg: "ciudad", expr: "scared", props: ["autos@99,99:enter_left", "avion@2,4:float"], weight: 2 },
      { bg: "oceano", expr: "happy", banner: "FIN", bStyle: "info", bubble: "¡Listo!" },
    ],
  };

  const { scenes, validation } = compileCompactStoryboard(compact, 14000);
  assert.equal(validation.valid, true, validation.errors.join("; "));
  assert.ok(scenes.length >= 5, "Debe auto-dividir beats > 3.1 s para cumplir strictRhythm 4.0");
  assert.equal(scenes[0].start_ms, 0);
  assert.equal(scenes[scenes.length - 1].end_ms, 14000);

  for (const s of scenes) {
    assert.equal(s.characters_json[0].id, "alex");
    assert.ok(s.characters_json[0].scale >= 1.0, "Personaje parlante >= 50% alto");
    assert.notEqual(s.camera_motion, "static");
    const elementCount =
      s.characters_json.length +
      s.props_json.length +
      (s.banner_text ? 1 : 0) +
      (s.motion_graphic ? 1 : 0);
    assert.ok(elementCount <= 3, `Máximo 3 elementos visuales (obtenido ${elementCount})`);
    for (const pr of s.props_json) {
      assert.ok(pr.scale >= 0.94, "Prop héroe >= 60% ancho");
      assert.ok(pr.x >= 0 && pr.x <= 100);
      assert.ok(pr.y >= 14 && pr.y <= 86);
    }
  }

  const compactSize = JSON.stringify(compact).length;
  const fullSize = JSON.stringify(scenes).length;
  assert.ok(compactSize < fullSize * 0.4, `Esperado ahorro >60% (${compactSize} vs ${fullSize})`);
});

test("compileCompactStoryboard soporta multi-estilo 3D sin stickman forzado y overrides de personaje", () => {
  const compact = {
    slug: "demo-multistyle-3d",
    title: "Demo Multi-Estilo",
    mood: "epica",
    beats: [
      { bg: "sim_earth_3d_orbit", noChar: true, visual_style: "documentary_3d", fx: "volumetric_rays", banner: "1,670 KM/H", bStyle: "time", sfx: "sub_drop" },
      { bg: "sim_supersonic_wind", visual_style: "animated_storytelling", pose: "bracing", expr: "scared", fx: "wind_debris", char: { id: "dra_vega", outfit: "scientist", accessory: "glasses", hair_style: "long" } },
      { bg: "sim_magnetic_field_3d", visual_style: "science_simulation", pose: "reacting", expr: "shocked", char: { id: "astro", outfit: "astronaut", accessory: "none" } },
    ],
  };

  const { scenes, validation } = compileCompactStoryboard(compact, 7800);
  assert.equal(validation.valid, true, validation.errors.join("; "));
  assert.equal(scenes[0].characters_json.length, 0, "Escena 3D documental no debe forzar stickman");
  assert.equal(scenes[0].visual_style, "documentary_3d");
  assert.equal(scenes[1].characters_json[0].outfit, "scientist");
  assert.equal(scenes[1].characters_json[0].pose, "bracing");
  assert.equal(scenes[2].characters_json[0].outfit, "astronaut");
  assert.equal(scenes[2].characters_json[0].pose, "reacting");
});
