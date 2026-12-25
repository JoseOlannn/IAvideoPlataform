#!/usr/bin/env node
/**
 * Thumbnail & Cover Studio 4.0 — Generador local con Remotion Still ($0).
 *
 * Uso:
 *   node scripts/generate_thumbnails.mjs --slug <slug> [--format 1080x1920|1280x720|1080x1080]
 *     [--category science|mystery|documentary|history|educational|viral]
 *     [--only-id var-1] [--force]
 */

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  FORMAT_PRESETS,
  proposeThumbnailVariants,
} from "../src/lib/thumbnails/core.mjs";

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

function readJson(p, fallback = null) {
  if (!fs.existsSync(p)) return fallback;
  try {
    return JSON.parse(fs.readFileSync(p, "utf8"));
  } catch {
    return fallback;
  }
}

function renderVariantStill(variant, character, outPath, propsTmpPath) {
  const fmt = FORMAT_PRESETS[variant.format] || FORMAT_PRESETS["1080x1920"];
  const props = {
    variant,
    character: character || null,
    sceneFrame: 28,
  };
  fs.writeFileSync(propsTmpPath, JSON.stringify(props, null, 2), "utf8");
  const args = [
    "remotion",
    "still",
    "src/remotion/index.ts",
    fmt.compositionId,
    outPath,
    `--props=${propsTmpPath}`,
  ];
  const res = spawnSync("npx", args, {
    cwd: PROJECT_ROOT,
    shell: process.platform === "win32",
    encoding: "utf8",
    windowsHide: true,
    timeout: 180_000,
  });
  if (res.status !== 0) {
    throw new Error(
      `Remotion still falló para ${variant.id}: ${(res.stderr || res.stdout || "").slice(-400)}`
    );
  }
}

function main() {
  const flags = parseFlags(process.argv.slice(2));
  const slug = String(flags.slug || "").trim();
  if (!slug) {
    console.error("Uso: node scripts/generate_thumbnails.mjs --slug <slug> [--format ...] [--only-id ...] [--force]");
    process.exit(1);
  }

  const projectDir = path.resolve(PROJECTS_ROOT, slug);
  if (!fs.existsSync(projectDir)) {
    throw new Error(`No existe carpeta de proyecto: ${projectDir}`);
  }

  const thumbsDir = path.join(projectDir, "thumbnails");
  fs.mkdirSync(thumbsDir, { recursive: true });
  const manifestPath = path.join(thumbsDir, "thumbnails.json");

  const scenes = readJson(path.join(projectDir, "scenes.json"), []) || [];
  const compact = readJson(path.join(projectDir, "storyboard.compact.json"), {}) || {};
  const projectJson = readJson(path.join(projectDir, "_project.json"), {}) || {};

  const defaultFormat =
    (typeof flags.format === "string" && FORMAT_PRESETS[flags.format]
      ? flags.format
      : null) ||
    (compact.aspect_ratio === "16:9"
      ? "1280x720"
      : compact.aspect_ratio === "1:1"
        ? "1080x1080"
        : "1080x1920");

  const category =
    (typeof flags.category === "string" ? flags.category : null) ||
    compact.category ||
    projectJson.category ||
    "science";

  let state = readJson(manifestPath, null);
  const onlyId = typeof flags["only-id"] === "string" ? flags["only-id"] : null;
  const force = Boolean(flags.force);

  if (!state || (!onlyId && force && !state.lockedFavoriteId)) {
    state = proposeThumbnailVariants({
      slug,
      title: compact.title || projectJson.title || slug,
      topic: compact.topic || projectJson.topic || "",
      scenes,
      category,
      format: defaultFormat,
    });
  } else if (!onlyId && !state.variants?.length) {
    state = proposeThumbnailVariants({
      slug,
      title: compact.title || projectJson.title || slug,
      topic: compact.topic || projectJson.topic || "",
      scenes,
      category,
      format: defaultFormat,
    });
  }

  const propsTmpPath = path.join(thumbsDir, "_still_props.json");
  const targets = onlyId
    ? state.variants.filter((v) => v.id === onlyId)
    : state.variants;

  if (targets.length === 0) {
    throw new Error(`No se encontraron variantes para renderizar (only-id=${onlyId}).`);
  }

  const rendered = [];
  for (const variant of targets) {
    const outFile = path.join(thumbsDir, `${variant.id}.png`);
    const scene = scenes[variant.sceneIndex] ?? scenes[0] ?? null;
    const char =
      Array.isArray(scene?.characters_json) && scene.characters_json.length > 0
        ? scene.characters_json[0]
        : null;
    renderVariantStill(variant, char, outFile, propsTmpPath);
    variant.imagePath = `/proyectos/${slug}/thumbnails/${variant.id}.png`;
    variant.status = "rendered";
    rendered.push(variant.id);
  }

  if (fs.existsSync(propsTmpPath)) {
    fs.unlinkSync(propsTmpPath);
  }

  const mainId = state.lockedFavoriteId || state.activeVariantId || state.variants[0]?.id;
  const mainVar = state.variants.find((v) => v.id === mainId) ?? state.variants[0];
  const mainSrc = mainVar ? path.join(thumbsDir, `${mainVar.id}.png`) : null;
  const rootThumb = path.join(projectDir, "thumbnail.png");

  if (mainSrc && fs.existsSync(mainSrc)) {
    // Nunca sobrescribir favorita existente si el archivo principal ya existe y no hay --force
    if (!state.lockedFavoriteId || force || !fs.existsSync(rootThumb)) {
      fs.copyFileSync(mainSrc, rootThumb);
    }
  }

  state.updatedAt = new Date().toISOString();
  fs.writeFileSync(manifestPath, JSON.stringify(state, null, 2), "utf8");

  console.log(
    JSON.stringify(
      {
        slug,
        renderedCount: rendered.length,
        rendered,
        activeVariantId: state.activeVariantId,
        lockedFavoriteId: state.lockedFavoriteId,
        manifestPath: `/proyectos/${slug}/thumbnails/thumbnails.json`,
        thumbnailPath: `/proyectos/${slug}/thumbnail.png`,
      },
      null,
      2
    )
  );
}

try {
  main();
} catch (err) {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
}
