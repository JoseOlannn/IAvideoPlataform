import assert from "node:assert/strict";
import test from "node:test";
import { interpretReviewNote } from "../../src/lib/notes/interpreter.mjs";

test("interpretReviewNote aplica cambios directos de fondo, emoción y cámara", () => {
  const res = interpretReviewNote(
    { note: "En la escena cambia el fondo a hospital y pon al personaje sorprendido con zoom in" },
    {
      scene_order: 1,
      background_id: "room",
      characters_json: [{ id: "prota", expression: "neutral", pose: "idle" }],
    }
  );
  assert.equal(res.applied, true);
  assert.equal(res.requiresAgent, false);
  assert.equal(res.scenePatch.background_id, "hospital");
  assert.equal(res.scenePatch.camera_motion, "zoom_in");
  assert.equal(res.scenePatch.characters_json[0].expression, "shocked");
});

test("interpretReviewNote aplica cambios de música y subtítulos", () => {
  const res = interpretReviewNote({
    note: "Cambia la música a suspenso y los subtítulos a neón cian",
  });
  assert.equal(res.applied, true);
  assert.equal(res.projectMetaPatch.music_mood, "suspense");
  assert.equal(res.projectMetaPatch.subtitle_style, "neon_cyan");
});

test("interpretReviewNote escala al agente si pide reescribir el guion", () => {
  const res = interpretReviewNote({
    note: "Reescribe el guion con un final más dramático",
  });
  assert.equal(res.applied, false);
  assert.equal(res.requiresAgent, true);
});
