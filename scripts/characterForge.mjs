#!/usr/bin/env node
/**
 * CLI local de AI Character Forge ($0.00):
 * Genera public/proyectos/<slug>/character_blueprints.json a partir de scenes.json o project_config.json.
 *
 * Uso:
 *   node scripts/characterForge.mjs --slug <slug> [--genre historia] [--topic "..."]
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { forgeCharacterBlueprints } from "../src/lib/character/characterForge.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, "..");
const PROJECTS_ROOT = path.join(PROJECT_ROOT, "public", "proyectos");

function parseFlags(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i += 1) {
    const t = argv[i];
    if (!t.startsWith("--")) continue;
    const k = t.slice(2);
    const nxt = argv[i + 1];
    if (nxt === undefined || nxt.startsWith("--")) out[k] = true;
    else {
      out[k] = nxt;
      i += 1;
    }
  }
  return out;
}

function readJson(p, fallback = null) {
  if (!fs.existsSync(p)) return fallback;
  try {
    return JSON.parse(fs.readFileSync(p, "utf8"));
  } catch {
    return fallback;
  }
}

function main() {
  const flags = parseFlags(process.argv.slice(2));
  const slug = String(flags.slug || "").trim();
  if (!slug) {
    console.error("Uso: node scripts/characterForge.mjs --slug <slug> [--genre <g>] [--topic <t>]");
    process.exit(1);
  }
  const dir = path.join(PROJECTS_ROOT, slug);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const cfg = readJson(path.join(dir, "project_config.json"), {});
  const scenes = readJson(path.join(dir, "scenes.json"), []);
  const bible = readJson(path.join(dir, "character_bible.json"), {});

  const genre = String(flags.genre || cfg.genre || cfg.musicMood || "ciencia");
  const topic = String(flags.topic || cfg.topic || cfg.title || slug);
  const cast = Array.isArray(bible.cast) ? bible.cast : [];

  const manifest = forgeCharacterBlueprints({ slug, genre, topic, cast, scenes });
  const outPath = path.join(dir, "character_blueprints.json");
  fs.writeFileSync(outPath, JSON.stringify(manifest, null, 2), "utf8");
  console.log(
    JSON.stringify(
      {
        ok: true,
        slug,
        era: manifest.era,
        characterCount: Object.keys(manifest.characters).length,
        output: outPath,
      },
      null,
      2
    )
  );
}

main();
