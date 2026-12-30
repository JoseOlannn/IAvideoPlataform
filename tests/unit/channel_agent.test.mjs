import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  analyzeRetentionCsv,
  analyzeWhereToCut,
  analyzeWinningIdeas,
  generateScriptWithFiveHooks,
  generateTitlesAndVerticalCover,
  parseReportedViews,
} from "../../src/lib/channelAgent/core.mjs";
import { inferCharacterEra } from "../../src/lib/character/characterForge.mjs";
import { generateSpanishNaturalHeadline } from "../../src/lib/creative/creativeDirector7.mjs";
import { evaluateRetentionQc } from "../../src/lib/retention/retentionQc.mjs";

test("Agente Canal Paso 1: analiza 5-10 links/títulos manuales sin inventar vistas ni hacer scraping", () => {
  const res = analyzeWinningIdeas({
    niche: "que_pasaria_si",
    rawInput: [
      "¿Y si la fricción desapareciera hoy? | https://www.youtube.com/shorts/a | 1.2M",
      "Los 3 fareros que desaparecieron sin dejar rastro | 450K",
      "¿Por qué los gatos caen de pie en 0.3 segundos?",
      "Stickman explica: 72 horas sin dormir | 85.000",
      "El animal que sobrevive al vacío del espacio | https://youtu.be/xyz",
    ].join("\n"),
  });
  assert.equal(res.scrapingUsed, false);
  assert.equal(res.totalEntries, 5);
  assert.equal(res.rows[0].views_reported, 1_200_000);
  assert.equal(res.rows[1].views_reported, 450_000);
  assert.equal(res.rows[2].views_reported, null);
  assert.equal(res.rows[3].views_reported, 85_000);
  assert.equal(res.rows[4].views_reported, null);
  assert.equal(parseReportedViews("sin dato"), null);
  for (const r of res.rows) {
    assert.ok(r.topic.length > 0);
    assert.ok(r.extracted_hook.length > 0);
    assert.ok(r.why_it_worked.length > 10);
  }
});

test("Agente Canal Paso 2: 5 ganchos de ~2s, clamp duro <= 2:59 y cierre follow + mañana", () => {
  const res = generateScriptWithFiveHooks({
    topic: "Qué pasaría si no hubiera fricción",
    niche: "que_pasaria_si",
    selectedHookIndex: 1,
    targetDurationSec: 300, // debe clamp a 179
    tomorrowTopic: "qué pasaría si la Tierra deja de girar 1 segundo",
  });
  assert.equal(res.hooks.length, 5);
  for (const h of res.hooks) {
    assert.ok(h.estSeconds >= 1.7 && h.estSeconds <= 2.4);
  }
  assert.equal(res.maxDurationSec, 179);
  assert.ok(res.targetDurationSec <= 179);
  assert.ok(res.estimatedDurationSec <= 179);
  assert.match(res.scriptText, /Sígueme/i);
  assert.match(res.scriptText, /mañana/i);
});

test("Agente Canal Paso 3: 3 títulos con número grande y texto de miniatura <= 3 palabras", () => {
  const res = generateTitlesAndVerticalCover({
    topic: "¿Y si no hubiera fricción?",
    niche: "que_pasaria_si",
    customThumbnailText: "TODO SE DESLIZA SIN PARAR JAMÁS",
    existingThumbnailPath: "/proyectos/sin-friccion-25d/thumbnail.png",
  });
  assert.equal(res.titles.length, 3);
  for (const t of res.titles) {
    assert.ok(t.bigNumber.length >= 1);
    assert.ok(t.title.includes(t.bigNumber));
  }
  assert.ok(res.verticalCover.wordCount <= 3);
  assert.equal(res.verticalCover.width, 1080);
  assert.equal(res.verticalCover.height, 1920);
  assert.equal(res.verticalCover.engine, "remotion_local");
});

test("Agente Canal Paso 4: detecta pausas >0.4s, frases largas y escenas estáticas reales", () => {
  const projDir = path.resolve(process.cwd(), "public", "proyectos", "sin-friccion-25d");
  const faroDir = path.resolve(process.cwd(), "public", "proyectos", "v4-misterio-faro-silencio");
  if (fs.existsSync(path.join(projDir, "timestamps.json"))) {
    const ts = JSON.parse(fs.readFileSync(path.join(projDir, "timestamps.json"), "utf8"));
    const sc = JSON.parse(fs.readFileSync(path.join(projDir, "scenes.json"), "utf8"));
    const scriptText = fs.readFileSync(path.join(projDir, "script.txt"), "utf8");
    const res = analyzeWhereToCut({ words: ts.words, scenes: sc, scriptText });
    assert.ok(res.counts.pauses >= 1);
    assert.ok(res.markers.every((m) => m.atSec >= 0 && m.timecode.includes(":")));
  }
  if (fs.existsSync(path.join(faroDir, "timestamps.json"))) {
    const ts = JSON.parse(fs.readFileSync(path.join(faroDir, "timestamps.json"), "utf8"));
    const sc = JSON.parse(fs.readFileSync(path.join(faroDir, "scenes.json"), "utf8"));
    const scriptText = fs.readFileSync(path.join(faroDir, "script.txt"), "utf8");
    const res = analyzeWhereToCut({ words: ts.words, scenes: sc, scriptText });
    assert.ok(res.counts.staticScenes >= 1);
    assert.ok(res.counts.pauses >= 1);
  }
});

test("Agente Canal Paso 5: parsea CSV YouTube Studio (% y segundos, ES/EN) y da 3 arreglos concretos", () => {
  const words = [
    { word: "Si", startMs: 0, endMs: 250 },
    { word: "la", startMs: 250, endMs: 450 },
    { word: "fricción", startMs: 450, endMs: 950 },
    { word: "desapareciera", startMs: 950, endMs: 1800 },
    { word: "ahora", startMs: 1800, endMs: 2200 },
    { word: "saldrías", startMs: 2200, endMs: 2900 },
    { word: "resbalando", startMs: 2900, endMs: 3600 },
    { word: "en", startMs: 25000, endMs: 25300 },
    { word: "la", startMs: 25300, endMs: 25500 },
    { word: "avenida", startMs: 25500, endMs: 26200 },
  ];
  const csvEs = [
    "Posición del video (%);Retención de la audiencia (%)",
    "0;100",
    "10;88",
    "40;62",
    "70;56",
    "100;41",
  ].join("\n");
  const r1 = analyzeRetentionCsv({ csvText: csvEs, words, durationSec: 60 });
  assert.equal(r1.dataSource, "user_csv");
  assert.equal(r1.rowCount, 5);
  assert.ok(r1.worstDrop && r1.worstDrop.dropPct === 26);
  assert.equal(r1.fixes.length, 3);

  const csvEn = [
    "Video position,Audience retention",
    "0,0.98",
    "0:05,0.75",
    "0:25,0.58",
    "0:55,0.40",
  ].join("\n");
  const r2 = analyzeRetentionCsv({ csvText: csvEn, words, durationSec: 60 });
  assert.equal(r2.points[0].retentionPct, 98);
  assert.equal(r2.points[1].atSec, 5);
  assert.ok(r2.points[2].spokenText.includes("avenida"));
  assert.equal(r2.fixes.length, 3);
});

test("Agente Canal & factory_pipeline: endpoint exporta a producción y factory_pipeline soporta Linux/low-RAM/resume-from", () => {
  const routeSrc = fs.readFileSync(path.resolve(process.cwd(), "src/app/api/channel-agent/route.ts"), "utf8");
  assert.match(routeSrc, /requireOwnerApiSession/);
  assert.match(routeSrc, /export_to_production/);

  const fpSrc = fs.readFileSync(path.resolve(process.cwd(), "scripts/factory_pipeline.mjs"), "utf8");
  assert.match(fpSrc, /resolvePythonBin/);
  assert.match(fpSrc, /preserveCompletedForResume/);
  assert.match(fpSrc, /lowRamDefaultConcurrency/);
});

test("P0 consolidación: sin fallback egipcio en Svalbard, titulares numéricos naturales y guarda anti-Egipto en QC", () => {
  assert.equal(
    inferCharacterEra("historia", "Banco Mundial de Semillas de Svalbard bajo el Ártico"),
    "nature_adventure"
  );
  assert.equal(
    inferCharacterEra("historia", "Construcción de la Gran Pirámide de Guiza en Egipto"),
    "historical_egypt"
  );
  assert.equal(
    generateSpanishNaturalHeadline("bóveda con 1.3 millones de semillas"),
    "1.3M SEMILLAS"
  );
  assert.equal(
    generateSpanishNaturalHeadline("el permafrost la mantiene a menos 18 grados"),
    "-18 °C"
  );
  const badQc = evaluateRetentionQc({
    slug: "test-svalbard-egypt-leak",
    format: "short",
    scriptText: "Bajo el hielo ártico existe una bóveda congelada en Svalbard.",
    scenes: [
      {
        scene_order: 1,
        start_ms: 0,
        end_ms: 1500,
        background_id: "stage3d_egypt_pyramid_site",
        camera_motion: "dolly_in",
        transition: "hard_cut",
        narration_excerpt: "Bajo el hielo ártico",
        characters_json: [{ id: "hemiunu", outfit: "egyptian_architect", hair_style: "nemes", action_name: "point_explain" }],
      },
    ],
    captions: [{ word: "Bajo", startMs: 0, endMs: 250 }],
  });
  assert.equal(badQc.passed, false);
  assert.equal(badQc.checks.thematic_visual_coherence_check.passed, false);
});
