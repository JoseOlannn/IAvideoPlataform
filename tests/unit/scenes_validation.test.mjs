import assert from "node:assert/strict";
import test from "node:test";
import { validateScenesAgainstStyle } from "../../src/lib/validation/scenes.mjs";

test("validateScenesAgainstStyle acepta escenas contiguas válidas", () => {
  const result = validateScenesAgainstStyle(
    [
      {
        scene_order: 0,
        start_ms: 0,
        end_ms: 3000,
        background_id: "space_lab",
        camera_motion: "zoom_in",
        transition: "fade",
        effect_id: "floating_particles",
        banner_text: "GIRO DE 1,670 KM/H",
        banner_style: "info",
        sfx_cue: "frenazo",
        props_json: [{ id: "reloj", x: 20, y: 30, animate: "pulse" }],
        motion_graphic: {
          type: "bar_chart",
          title: "Velocidad",
          items: [
            { label: "Ecuador", value: 1670 },
            { label: "Polos", value: 0 },
          ],
        },
        characters_json: [
          {
            id: "prota",
            scale: 1.1,
            expression: "shocked",
            pose: "pointing",
            outfit: "casual",
            accessory: "glasses",
            speaking: true,
          },
        ],
      },
      {
        scene_order: 1,
        start_ms: 3000,
        end_ms: 6000,
        background_id: "chalk_physics",
        camera_motion: "pan_left",
        characters_json: [],
      },
    ],
    6000
  );
  assert.equal(result.valid, true, result.errors.join("; "));
});

test("validateScenesAgainstStyle detecta huecos de tiempo y enums inválidos", () => {
  const result = validateScenesAgainstStyle([
    {
      scene_order: 0,
      start_ms: 0,
      end_ms: 2500,
      background_id: "volcano_invalid",
      camera_motion: "zoom_in",
      characters_json: [
        {
          id: "prota",
          expression: "sleepy",
          pose: "flying",
          outfit: "pirate",
          accessory: "cape",
        },
      ],
    },
    {
      scene_order: 1,
      start_ms: 3200,
      end_ms: 6000,
      background_id: "room",
      camera_motion: "static",
      characters_json: [],
    },
  ]);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((e) => e.includes("discontinuidad temporal")));
  assert.ok(result.errors.some((e) => e.includes("background_id inválido")));
  assert.ok(result.errors.some((e) => e.includes("expression inválida")));
});

test("validateScenesAgainstStyle rechaza banner >6 palabras, prop fuera de zona segura y personaje <35%", () => {
  const result = validateScenesAgainstStyle([
    {
      scene_order: 0,
      start_ms: 0,
      end_ms: 3500,
      background_id: "ciudad",
      camera_motion: "static",
      banner_text: "Este banner tiene demasiadas palabras para pantalla vertical",
      sfx_cue: "explosion_inventada",
      props_json: [
        { id: "prop_inexistente", x: 50, y: 50 },
        { id: "autos", x: 2, y: 95 },
      ],
      motion_graphic: {
        type: "bar_chart",
        title: "Demasiados datos",
        items: [
          { label: "A", value: 1 },
          { label: "B", value: 2 },
          { label: "C", value: 3 },
        ],
      },
      characters_json: [
        {
          id: "prota",
          scale: 0.7,
          expression: "shocked",
          pose: "idle",
          outfit: "casual",
          accessory: "none",
          speaking: true,
        },
      ],
    },
  ]);

  assert.equal(result.valid, false);
  assert.ok(result.errors.some((e) => e.includes("banner_text excede")));
  assert.ok(result.errors.some((e) => e.includes("sfx_cue inválido")));
  assert.ok(result.errors.some((e) => e.includes("prop inválido")));
  assert.ok(result.errors.some((e) => e.includes("fuera de zona segura")));
  assert.ok(result.errors.some((e) => e.includes("bar_chart tiene 3 datos")));
  assert.ok(result.errors.some((e) => e.includes("scale=0.7")));
});

test("validateScenesAgainstStyle rechaza escena estática >3 s", () => {
  const result = validateScenesAgainstStyle([
    {
      scene_order: 0,
      start_ms: 0,
      end_ms: 3500,
      background_id: "recamara",
      camera_motion: "static",
      characters_json: [
        {
          id: "prota",
          scale: 1.0,
          expression: "neutral",
          pose: "idle",
          outfit: "casual",
          accessory: "none",
        },
      ],
    },
  ]);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((e) => e.includes("escena estática")));
});
