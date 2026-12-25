#!/usr/bin/env node
/**
 * Validador pre-render obligatorio contra STYLE.md v3.0.
 * Uso: node scripts/validate_scenes.mjs --slug <slug> [--scenes-file ruta] [--strict-rhythm]
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { validateScenesAgainstStyle } from "../src/lib/validation/scenes.mjs";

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
  console.error("Uso: node scripts/validate_scenes.mjs --slug <slug> [--scenes-file ruta] [--strict-rhythm]");
  process.exit(1);
}

const projectDir = path.resolve(PROJECTS_ROOT, slug);
if (!projectDir.startsWith(PROJECTS_ROOT + path.sep)) {
  console.error(`Slug inválido: ${slug}`);
  process.exit(1);
}

const candidates = flags["scenes-file"]
  ? [path.resolve(flags["scenes-file"])]
  : [path.join(projectDir, "scenes.json"), path.join(projectDir, "_scenes.json")];

const scenesPath = candidates.find((p) => fs.existsSync(p));
if (!scenesPath) {
  console.log(
    JSON.stringify(
      {
        valid: false,
        slug,
        sceneCount: 0,
        errors: [`No se encontró scenes.json ni _scenes.json en ${projectDir}`],
      },
      null,
      2
    )
  );
  process.exit(2);
}

const scenes = JSON.parse(fs.readFileSync(scenesPath, "utf8"));
const timestampsPath = path.join(projectDir, "timestamps.json");
let expectedDurationMs = null;
if (fs.existsSync(timestampsPath)) {
  const ts = JSON.parse(fs.readFileSync(timestampsPath, "utf8"));
  if (typeof ts.durationMs === "number") {
    expectedDurationMs = ts.durationMs;
  }
}

const result = validateScenesAgainstStyle(scenes, expectedDurationMs, {
  strictRhythm: Boolean(flags["strict-rhythm"]),
  profile: typeof flags.profile === "string" ? flags.profile : undefined,
});

const report = {
  slug,
  profile: typeof flags.profile === "string" ? flags.profile : "short",
  scenesFile: path.relative(PROJECT_ROOT, scenesPath).replace(/\\/g, "/"),
  strictRhythm: Boolean(flags["strict-rhythm"]),
  sceneCount: Array.isArray(scenes) ? scenes.length : 0,
  expectedDurationMs,
  valid: result.valid,
  errors: result.errors,
};

console.log(JSON.stringify(report, null, 2));
process.exit(result.valid ? 0 : 2);
