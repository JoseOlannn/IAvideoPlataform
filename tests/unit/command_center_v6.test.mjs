import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  appendConfigVersion,
  calculateProductionPlan,
  CONTENT_TYPES,
  DISTRIBUTION_PRESETS,
  parseDurationToSeconds,
  parseNaturalRequest,
  resolveVideoCommand,
  VISUAL_STYLES,
} from "../../src/lib/command-center/core.mjs";

test("Command Center 6.0 expone 13 tipos, 24 estilos (14 base + 10 en código) y 7 presets de distribución", () => {
  assert.equal(Object.keys(CONTENT_TYPES).length, 13);
  assert.equal(Object.keys(VISUAL_STYLES).length, 24);
  assert.equal(Object.keys(DISTRIBUTION_PRESETS).length, 7);
});

test("parseDurationToSeconds entiende formatos humanos", () => {
  assert.equal(parseDurationToSeconds("90s"), 90);
  assert.equal(parseDurationToSeconds("8m"), 480);
  assert.equal(parseDurationToSeconds("12m"), 720);
  assert.equal(parseDurationToSeconds("1m30s"), 90);
  assert.equal(parseDurationToSeconds("20m"), 1200);
});

test("dimensiones ortogonales se combinan sin limitarse entre sí", () => {
  const story = resolveVideoCommand({
    topic: "Una familia descubre un secreto",
    contentType: "story",
    duration: "10m",
    visualStyle: "storytime-cartoon",
    aspectRatio: "9:16",
  });
  assert.equal(story.contentType, "story");
  assert.equal(story.plan.targetDurationSec, 600);
  assert.equal(story.visualStyle, "storytime-cartoon");
  assert.equal(story.aspectRatio, "9:16");
  assert.equal(story.plan.usesSegmentedRender, true);

  const doc = resolveVideoCommand({
    topic: "El origen del universo",
    contentType: "documentary",
    duration: "15m",
    visualStyle: "cinematic-3d",
    aspectRatio: "16:9",
  });
  assert.equal(doc.visualStyle, "3d-animation");
  assert.equal(doc.thumbnailFormat, "1280x720");
  assert.equal(doc.requiresSourceVerification, true);

  const pod = resolveVideoCommand({
    topic: "Charla sobre IA",
    contentType: "podcast",
    duration: "5m",
  });
  assert.equal(pod.showPodcastVisualizer, true);
});

test("parseNaturalRequest convierte solicitud en español a configuración estructurada", () => {
  const parsed = parseNaturalRequest(
    "Quiero una historia animada de 10 minutos sobre un misterio en un hospital, con personajes caricaturescos, narrador y subtítulos amarillos"
  );
  assert.equal(parsed.durationSec, 600);
  assert.equal(parsed.visualStyle, "storytime-cartoon");
  assert.equal(parsed.subtitleStyle, "viral_yellow");
});

test("appendConfigVersion preserva historial sin sobrescribir versiones previas", () => {
  const cfg1 = resolveVideoCommand({ topic: "Tema A", contentType: "short" });
  const m1 = appendConfigVersion({}, cfg1, "create");
  const cfg2 = resolveVideoCommand({ topic: "Tema A", contentType: "story", duration: "5m" });
  const m2 = appendConfigVersion(m1, cfg2, "upgrade_to_story");
  assert.equal(m2.config_history.length, 2);
  assert.equal(m2.video_config.config_version, 2);
});

test("calculateProductionPlan produce cálculos deterministas sin relleno artificial", () => {
  const plan = calculateProductionPlan({ contentType: "explainer", durationSec: 120, aspectRatio: "9:16" });
  assert.equal(plan.targetDurationSec, 120);
  assert.equal(plan.noArtificialFiller, true);
  assert.ok(plan.targetWords >= 250 && plan.sceneCount >= 20);
});

test("API /api/projects/create-command exige requireOwnerApiSession", () => {
  const code = fs.readFileSync(
    path.join(process.cwd(), "src/app/api/projects/create-command/route.ts"),
    "utf8"
  );
  assert.ok(code.includes("requireOwnerApiSession"));
});
