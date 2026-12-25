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
