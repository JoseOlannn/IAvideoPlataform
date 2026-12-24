import assert from "node:assert/strict";
import test from "node:test";
import { compileCompactStoryboard } from "../../src/lib/storyboard/compiler.mjs";

test("compileCompactStoryboard genera scenes.json válido en strictRhythm y ahorra tokens", () => {
  const compact = {
    slug: "demo-eco",
    title: "Demo Eco",
    mood: "tension",
    protagonist: {
      id: "alex",
      outfit: "casual",
      accessory: "glasses",
      age_stage: "adult",
      hair_style: "short",
    },
    beats: [
      { bg: "espacio", expr: "shocked", pose: "hands_up", banner: "DATO CLAVE", bStyle: "alert", sfx: "frenazo", props: ["reloj@85,30:pulse"] },
      { bg: "ciudad", expr: "scared", props: ["autos@99,99:enter_left", "avion@2,4:float"], weight: 2 },
      { bg: "oceano", expr: "happy", banner: "FIN", bStyle: "info", bubble: "¡Listo!" },
    ],
  };

  const { scenes, validation } = compileCompactStoryboard(compact, 14000);
  assert.equal(validation.valid, true, validation.errors.join("; "));
  assert.ok(scenes.length >= 4, "Debe auto-dividir beats > 4.3 s para cumplir strictRhythm");
  assert.equal(scenes[0].start_ms, 0);
  assert.equal(scenes[scenes.length - 1].end_ms, 14000);

  // Protagonista consistente y >= 35%
  for (const s of scenes) {
    assert.equal(s.characters_json[0].id, "alex");
    assert.ok(s.characters_json[0].scale >= 1.0);
    assert.notEqual(s.camera_motion, "static");
  }

  // Props fuera de zona segura fueron clampeados automáticamente
  const cityScene = scenes.find((s) => s.background_id === "ciudad");
  assert.ok(cityScene);
  for (const pr of cityScene.props_json) {
    assert.ok(pr.x >= 8 && pr.x <= 92);
    assert.ok(pr.y >= 16 && pr.y <= 84);
  }

  // Compresión de tamaño real (ahorro > 60% mínimo incluso con solo 3 beats)
  const compactSize = JSON.stringify(compact).length;
  const fullSize = JSON.stringify(scenes).length;
  assert.ok(compactSize < fullSize * 0.4, `Esperado ahorro >60% (${compactSize} vs ${fullSize})`);
});
