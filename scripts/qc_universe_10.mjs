#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { evaluateUniverseQc } from "../src/lib/universe/universeQc.mjs";

const args = process.argv.slice(2);
const getArg = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : null;
};

const slug = getArg("--slug");
const sourceSlug = getArg("--source-slug");
if (!slug) {
  console.error("Uso: node scripts/qc_universe_10.mjs --slug <slug> [--source-slug <src>]");
  process.exit(1);
}

const projectDir = path.resolve(process.cwd(), "public", "proyectos", slug);
let sourceManifest = null;
if (sourceSlug) {
  const srcPath = path.resolve(process.cwd(), "public", "proyectos", sourceSlug, "universe_manifest.json");
  if (fs.existsSync(srcPath)) sourceManifest = JSON.parse(fs.readFileSync(srcPath, "utf8"));
}

const report = evaluateUniverseQc({ slug, projectDir, sourceManifest });
console.log(JSON.stringify(report, null, 2));
process.exit(report.passed ? 0 : 2);
