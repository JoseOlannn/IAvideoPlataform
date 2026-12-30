#!/usr/bin/env node
/**
 * IAvideoPlataform 9.0 — CLI de Retention Quality Control (`retention_qc_report.json`).
 * Uso: node scripts/qc_retention.mjs --slug <slug>
 * Exit 0 = PASS | Exit 2 = FAIL (defectos críticos bloqueantes).
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { evaluateRetentionQc } from "../src/lib/retention/retentionQc.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, "..");
const PROJECTS_ROOT = path.join(PROJECT_ROOT, "public", "proyectos");

function readJson(filePath, fallback = null) {
  if (!fs.existsSync(filePath)) return fallback;
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    return fallback;
  }
}

function main() {
  const idx = process.argv.indexOf("--slug");
  const slug = idx >= 0 ? String(process.argv[idx + 1] || "").trim() : "";
  if (!slug || !/^[a-z0-9][a-z0-9_-]*$/.test(slug)) {
    console.error("Uso: node scripts/qc_retention.mjs --slug <slug>");
    process.exit(1);
  }
  const dir = path.resolve(PROJECTS_ROOT, slug);
  if (!dir.startsWith(PROJECTS_ROOT + path.sep) || !fs.existsSync(dir)) {
    console.error(`No existe el proyecto: ${dir}`);
    process.exit(1);
  }

  const cfg = readJson(path.join(dir, "video_config.json"), {}) || {};
  const ts = readJson(path.join(dir, "timestamps.json"), { words: [] }) || {};
  const scriptPath = path.join(dir, "script.txt");
  const scriptText = fs.existsSync(scriptPath) ? fs.readFileSync(scriptPath, "utf8") : "";

  const report = evaluateRetentionQc({
    slug,
    format: cfg.format || "short",
    scenes: readJson(path.join(dir, "scenes.json"), []),
    captions: ts.words || [],
    scriptText,
    scriptAnalysis: readJson(path.join(dir, "script_analysis.json"), null),
    storytellingArc: readJson(path.join(dir, "storytelling_arc.json"), null),
    pacingReport: readJson(path.join(dir, "retention_pacing_report.json"), null),
    audioTimeline: readJson(path.join(dir, "audio_timeline.json"), null),
    audioReport: readJson(path.join(dir, "audio_report.json"), null),
    qcVideoReport: readJson(path.join(dir, "qc_report.json"), null),
    qcNarrativeReport: readJson(path.join(dir, "narrative_visual_qc.json"), null),
  });

  const outPath = path.join(dir, "retention_qc_report.json");
  fs.writeFileSync(outPath, JSON.stringify(report, null, 2), "utf8");
  console.log(JSON.stringify(report, null, 2));
  process.exit(report.passed ? 0 : 2);
}

main();
