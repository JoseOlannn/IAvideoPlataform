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
        characters_json: [
          {
            id: "prota",
            expression: "shocked",
            pose: "pointing",
            outfit: "casual",
            accessory: "glasses",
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
