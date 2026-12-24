import assert from "node:assert/strict";
import test from "node:test";
import {
  applyStageUpdate,
  buildPublishingPackage,
  buildSrtFromWords,
  createInitialPipelineState,
  getNextPendingStage,
  PIPELINE_STAGES,
} from "../../src/lib/pipeline/core.mjs";

test("pipeline tiene 12 etapas y reanuda exactamente en la etapa fallida", () => {
  assert.equal(PIPELINE_STAGES.length, 12);
  let state = createInitialPipelineState({
    slug: "test-video",
    topic: "¿Qué pasaría si la Tierra dejara de girar?",
    aspectRatio: "9:16",
  });
  assert.equal(getNextPendingStage(state), "research");

  state = applyStageUpdate(state, "research", { status: "completed" });
  state = applyStageUpdate(state, "script_generation", { status: "failed", error: "Timeout" });
  assert.equal(state.status, "failed");
  assert.equal(state.currentStage, "script_generation");
  assert.equal(getNextPendingStage(state), "script_generation");

  state = applyStageUpdate(state, "script_generation", { status: "completed", artifact: "guion.txt" });
  assert.equal(state.status, "running");
  assert.equal(getNextPendingStage(state), "storyboard");
});

test("buildSrtFromWords genera cues SRT válidos", () => {
  const srt = buildSrtFromWords([
    { word: "Hola", startMs: 100, endMs: 400 },
    { word: "mundo", startMs: 420, endMs: 850 },
    { word: "desde", startMs: 1600, endMs: 1950 },
    { word: "IAvideo", startMs: 1980, endMs: 2500 },
  ]);
  assert.match(srt, /00:00:00,100 --> 00:00:00,850/);
  assert.match(srt, /Hola mundo/);
  assert.match(srt, /00:00:01,600 --> 00:00:02,500/);
  assert.match(srt, /desde IAvideo/);
});

test("buildPublishingPackage arma metadatos para las 4 plataformas", () => {
  const pkg = buildPublishingPackage({
    slug: "tierra-frena",
    title: "¿Y si la Tierra se detiene?",
    description: "Explicación física rápida.",
    hashtags: ["ciencia", "#fisica"],
    aspectRatio: "9:16",
    videoPath: "/proyectos/tierra-frena/final.mp4",
    thumbnailPath: "/proyectos/tierra-frena/thumbnail.png",
    subtitlesSrtPath: "/proyectos/tierra-frena/subtitles.srt",
  });
  assert.ok(pkg.platforms.youtube);
  assert.ok(pkg.platforms.tiktok);
  assert.ok(pkg.platforms.instagram);
  assert.ok(pkg.platforms.facebook);
  assert.deepEqual(pkg.platforms.tiktok.hashtags, ["#ciencia", "#fisica"]);
});
