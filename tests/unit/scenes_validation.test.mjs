import assert from "node:assert/strict";
import test from "node:test";
import { validateScenesAgainstStyle } from "../../src/lib/validation/scenes.mjs";

test("validateScenesAgainstStyle acepta escenas contiguas válidas 4.0", () => {
  const result = validateScenesAgainstStyle(
    [
      {
        scene_order: 0,
        start_ms: 0,
        end_ms: 2800,
        background_id: "space_lab",
        camera_motion: "zoom_in",
        shot_type: "closeup",
        transition: "fade",
        effect_id: "floating_particles",
        banner_text: "GIRO DE 1,670 KM/H",
        banner_style: "info",
        sfx_cue: "frenazo",
        props_json: [{ id: "tierra", x: 70, y: 46, scale: 1.05, animate: "pulse" }],
        characters_json: [
          {
            id: "prota",
            scale: 1.15,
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
        start_ms: 2800,
        end_ms: 5800,
        background_id: "chalk_physics",
        camera_motion: "push_in_lento",
        shot_type: "medium",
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
            scale: 1.08,
            expression: "proud",
            pose: "arms_crossed",
            outfit: "casual",
            accessory: "glasses",
            speaking: true,
          },
        ],
      },
    ],
    5800,
    { strictRhythm: true }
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

test("validateScenesAgainstStyle 4.0 rechaza escala pequeña, >3 elementos, prop pequeño y plano general >2s", () => {
  const result = validateScenesAgainstStyle(
    [
      {
        scene_order: 0,
        start_ms: 0,
        end_ms: 3500,
        background_id: "ciudad",
        camera_motion: "static",
        shot_type: "wide",
        banner_text: "Este banner tiene demasiadas palabras para pantalla vertical",
        sfx_cue: "explosion_inventada",
        props_json: [
          { id: "prop_inexistente", x: 50, y: 50, scale: 1.0 },
          { id: "autos", x: 50, y: 95, scale: 0.5 },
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
    ],
    null,
    { strictRhythm: true }
  );

  assert.equal(result.valid, false);
  assert.ok(result.errors.some((e) => e.includes("banner_text excede")));
  assert.ok(result.errors.some((e) => e.includes("sfx_cue inválido")));
  assert.ok(result.errors.some((e) => e.includes("prop inválido")));
  assert.ok(result.errors.some((e) => e.includes("fuera de zona segura")));
  assert.ok(result.errors.some((e) => e.includes("prop clave debe medir >=60%")));
  assert.ok(result.errors.some((e) => e.includes("elementos visuales")));
  assert.ok(result.errors.some((e) => e.includes("plano 'wide'")));
  assert.ok(result.errors.some((e) => e.includes("bar_chart tiene 3 datos")));
  assert.ok(result.errors.some((e) => e.includes(">=50% del alto")));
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

test("validateScenesAgainstStyle acepta escenas 3D sim_* puras sin personaje y nuevos outfits/poses/efectos", () => {
  const result = validateScenesAgainstStyle(
    [
      {
        scene_order: 0,
        start_ms: 0,
        end_ms: 3100,
        background_id: "sim_earth_3d_orbit",
        camera_motion: "static",
        effect_id: "volumetric_rays",
        sfx_cue: "sub_drop",
        banner_text: "ORBITA 3D",
        characters_json: [],
      },
      {
        scene_order: 1,
        start_ms: 3100,
        end_ms: 5800,
        background_id: "sim_supersonic_wind",
        camera_motion: "shake_suave",
        effect_id: "wind_debris",
        sfx_cue: "rumble",
        characters_json: [
          {
            id: "astro",
            scale: 1.08,
            expression: "scared",
            pose: "bracing",
            outfit: "astronaut",
            accessory: "none",
            speaking: true,
          },
        ],
      },
    ],
    5800,
    { strictRhythm: true }
  );
  assert.equal(result.valid, true, result.errors.join("; "));
});
