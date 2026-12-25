#!/usr/bin/env node
/**
 * CLI: Compila public/proyectos/<slug>/storyboard.compact.json -> scenes.json
 * Reduce ~75-80% de tokens de IA manteniendo calidad STYLE.md v3.0.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { compileCompactStoryboard } from "../src/lib/storyboard/compiler.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, "..");
const PROJECTS_ROOT = path.join(PROJECT_ROOT, "public", "proyectos");

function parseFlags(argv) {
  const flags = {};
  for (let i = 0; i < argv.length; i += 1) {
    const tok = argv[i];
    if (!tok.startsWith("--")) continue;
    const key = tok.slice(2);
    const next = argv[i + 1];
    if (next === undefined || next.startsWith("--")) {
      flags[key] = true;
    } else {
      flags[key] = next;
      i += 1;
    }
  }
  return flags;
}

const flags = parseFlags(process.argv.slice(2));
const slug = flags.slug;
if (!slug || typeof slug !== "string") {
  console.error("Uso: node scripts/compile_storyboard.mjs --slug <slug> [--input ruta]");
  process.exit(1);
}

const projectDir = path.resolve(PROJECTS_ROOT, slug);
if (!projectDir.startsWith(PROJECTS_ROOT + path.sep)) {
  console.error(`Slug inválido: ${slug}`);
  process.exit(1);
}

const inputPath = flags.input
  ? path.resolve(flags.input)
  : path.join(projectDir, "storyboard.compact.json");
const tsPath = path.join(projectDir, "timestamps.json");
const outPath = path.join(projectDir, "scenes.json");

if (!fs.existsSync(inputPath)) {
  console.error(`No existe ${inputPath}`);
  process.exit(1);
}
if (!fs.existsSync(tsPath)) {
  console.error(`No existe ${tsPath}. Ejecuta generar_voz.py primero.`);
  process.exit(1);
}

const compactSpec = JSON.parse(fs.readFileSync(inputPath, "utf8"));
const ts = JSON.parse(fs.readFileSync(tsPath, "utf8"));
const durationMs = Number(ts.durationMs) || 3000;

const { scenes, validation, continuity, profile, reviewDocument } = compileCompactStoryboard(compactSpec, durationMs);
fs.writeFileSync(outPath, JSON.stringify(scenes, null, 2), "utf8");
fs.writeFileSync(
  path.join(projectDir, "storyboard_review.json"),
  JSON.stringify(reviewDocument, null, 2),
  "utf8"
);

const compactBytes = fs.statSync(inputPath).size;
const expandedBytes = fs.statSync(outPath).size;

console.log(
  JSON.stringify(
    {
      slug,
      profile,
      continuityScore: continuity?.score ?? 100,
      continuityWarnings: continuity?.warnings?.length ?? 0,
      inputBytes: compactBytes,
      outputBytes: expandedBytes,
      savingsPct: Math.round((1 - compactBytes / Math.max(1, expandedBytes)) * 100),
      sceneCount: scenes.length,
      durationMs,
      valid: validation.valid,
      errors: validation.errors,
    },
    null,
    2
  )
);

process.exit(validation.valid ? 0 : 2);
