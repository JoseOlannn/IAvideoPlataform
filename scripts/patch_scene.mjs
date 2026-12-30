#!/usr/bin/env node
/**
 * IAvideoPlataform v11.1 — Director / Retoque Puntual por Segundo (`V1 → V2`).
 * Permite corregir 1 o varias escenas exactas por timestamp sin regenerar el resto del video.
 *
 * Uso:
 *   node scripts/patch_scene.mjs --slug <slug> --at 8.5 --note "bajar camara" --set-cam-y 1.45 --set-look-y 1.15
 *   node scripts/patch_scene.mjs --slug <slug> --patches-file patches.json
 */

import fs from "node:fs";
import path from "node:path";

const PROJECT_ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..");
const PROJECTS_ROOT = path.join(PROJECT_ROOT, "public", "proyectos");

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (!a.startsWith("--")) continue;
    const eq = a.indexOf("=");
    if (eq > 0) {
      out[a.slice(2, eq)] = a.slice(eq + 1);
    } else if (i + 1 < argv.length && !argv[i + 1].startsWith("--")) {
      out[a.slice(2)] = argv[i + 1];
      i += 1;
    } else {
      out[a.slice(2)] = true;
    }
  }
  return out;
}

function applyOnePatch(scenes, patch, nextVersion) {
  const atMs = Math.round(Number(patch.atSec) * 1000);
  const targetIdx = scenes.findIndex((s) => atMs >= Number(s.start_ms) && atMs < Number(s.end_ms));
  const idx = targetIdx >= 0 ? targetIdx : Math.max(0, scenes.length - 1);
  const scene = structuredClone(scenes[idx]);
  const changes = [];

  if (scene.cards_25d_spec) {
    const spec = scene.cards_25d_spec;
    if (patch.camY !== undefined) {
      const y = Number(patch.camY);
      spec.camera.fromPos[1] = y;
      spec.camera.toPos[1] = y;
      changes.push(`camera.y -> ${y}`);
    }
    if (patch.camZ !== undefined) {
      const z = Number(patch.camZ);
      spec.camera.fromPos[2] = z;
      spec.camera.toPos[2] = z - 0.35;
      changes.push(`camera.z -> ${z}`);
    }
    if (patch.lookY !== undefined) {
      const ly = Number(patch.lookY);
      spec.camera.fromLook[1] = ly;
      spec.camera.toLook[1] = ly;
      changes.push(`lookAt.y -> ${ly}`);
    }
    if (patch.fov !== undefined) {
      spec.camera.fov = Number(patch.fov);
      changes.push(`camera.fov -> ${spec.camera.fov}`);
    }
    if (patch.expr && Array.isArray(spec.characters) && spec.characters.length > 0) {
      spec.characters[0].expression = String(patch.expr);
      if (scene.characters_json?.[0]) scene.characters_json[0].expression = String(patch.expr);
      changes.push(`characters[0].expression -> ${patch.expr}`);
    }
    if (patch.prop && spec.heroProp) {
      spec.heroProp.kind = String(patch.prop);
      changes.push(`heroProp.kind -> ${patch.prop}`);
    }
    if (patch.propScale !== undefined && spec.heroProp) {
      spec.heroProp.scale = Number(patch.propScale);
      changes.push(`heroProp.scale -> ${patch.propScale}`);
    }
    if (patch.propY !== undefined && spec.heroProp) {
      spec.heroProp.y = Number(patch.propY);
      changes.push(`heroProp.y -> ${patch.propY}`);
    }
    if (patch.world) {
      spec.worldKind = String(patch.world);
      changes.push(`worldKind -> ${patch.world}`);
    }
    if (patch.charX !== undefined && Array.isArray(spec.characters) && spec.characters[0]) {
      spec.characters[0].x = Number(patch.charX);
      changes.push(`characters[0].x -> ${patch.charX}`);
    }
    if (!Array.isArray(spec.patchHistory)) spec.patchHistory = [];
    spec.patchHistory.push({
      at: `${Number(patch.atSec).toFixed(2)}s`,
      note: String(patch.note || changes.join(", ")),
      version: nextVersion,
    });
  }

  if (patch.banner) {
    scene.banner_text = String(patch.banner);
    changes.push(`banner_text -> ${patch.banner}`);
  }

  scenes[idx] = scene;
  return { sceneOrder: scene.scene_order, atSec: Number(patch.atSec), note: String(patch.note || ""), changes };
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const slug = String(args.slug || "").trim();
  if (!slug) {
    console.error("Uso: node scripts/patch_scene.mjs --slug <slug> --at <sec> --note <texto> [--set-cam-y ...]");
    process.exit(2);
  }
  const dir = path.join(PROJECTS_ROOT, slug);
  const scenesPath = path.join(dir, "scenes.json");
  if (!fs.existsSync(scenesPath)) {
    console.error(`No existe ${scenesPath}`);
    process.exit(2);
  }

  const histPath = path.join(dir, "patch_history.json");
  const history = fs.existsSync(histPath) ? JSON.parse(fs.readFileSync(histPath, "utf8")) : [];
  const nextVersion = history.length + 2; // V1 -> V2 -> V3...

  // Respaldar V1 antes de la primera edición
  const v1ScenesPath = path.join(dir, "scenes.v1.json");
  const mp4Path = path.join(dir, "final.mp4");
  const v1Mp4Path = path.join(dir, "final.v1.mp4");
  if (!fs.existsSync(v1ScenesPath)) {
    fs.copyFileSync(scenesPath, v1ScenesPath);
  }
  if (fs.existsSync(mp4Path) && !fs.existsSync(v1Mp4Path)) {
    fs.copyFileSync(mp4Path, v1Mp4Path);
  }

  const patches = args["patches-file"]
    ? JSON.parse(fs.readFileSync(path.resolve(String(args["patches-file"])), "utf8"))
    : [
        {
          atSec: Number(args.at ?? 0),
          note: String(args.note || "retoque puntual"),
          camY: args["set-cam-y"],
          camZ: args["set-cam-z"],
          lookY: args["set-look-y"],
          fov: args["set-fov"],
          expr: args["set-expr"],
          prop: args["set-prop"],
          propScale: args["set-prop-scale"],
          propY: args["set-prop-y"],
          world: args["set-world"],
          charX: args["set-char-x"],
          banner: args["set-banner"],
        },
      ];

  const scenes = JSON.parse(fs.readFileSync(scenesPath, "utf8"));
  const applied = patches.map((p) => applyOnePatch(scenes, p, nextVersion));
  fs.writeFileSync(scenesPath, JSON.stringify(scenes, null, 2), "utf8");
  fs.writeFileSync(path.join(dir, `scenes.v${nextVersion}.json`), JSON.stringify(scenes, null, 2), "utf8");

  const entry = {
    version: `v${nextVersion}`,
    appliedAt: new Date().toISOString(),
    patches: applied,
  };
  history.push(entry);
  fs.writeFileSync(histPath, JSON.stringify(history, null, 2), "utf8");
  console.log(JSON.stringify(entry, null, 2));
}

main();
