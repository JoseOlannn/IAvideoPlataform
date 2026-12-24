#!/usr/bin/env node
/**
 * Renderizador por segmentos para videos largos (3–12 min) sin saturar RAM.
 * Divide en bloques de 60s (1800 frames @ 30fps) y concatena con ffmpeg -c copy.
 */

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");

function findFfmpeg() {
  const dir = path.join(ROOT, "node_modules", "@remotion");
  for (const entry of fs.readdirSync(dir)) {
    if (!entry.startsWith("compositor-")) continue;
    for (const name of ["ffmpeg.exe", "ffmpeg"]) {
      const p = path.join(dir, entry, name);
      if (fs.existsSync(p)) return p;
    }
  }
  return "ffmpeg";
}

function parseFlags(argv) {
  const f = {};
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i].startsWith("--")) {
      f[argv[i].slice(2)] = argv[i + 1];
      i += 1;
    }
  }
  return f;
}

const flags = parseFlags(process.argv.slice(2));
const slug = flags.slug;
const compId = flags.composition || "MainVideo";
const chunkFrames = Number(flags["chunk-frames"] || 1800);

if (!slug) {
  console.error("Uso: node scripts/render_long.mjs --slug <slug> [--composition MainVideo] [--chunk-frames 1800]");
  process.exit(1);
}

const projectDir = path.join(ROOT, "public", "proyectos", slug);
const propsPath = path.join(projectDir, "_render_props.json");
const outPath = path.join(projectDir, "final.mp4");
const segDir = path.join(projectDir, "_segments");
fs.mkdirSync(segDir, { recursive: true });

const props = JSON.parse(fs.readFileSync(propsPath, "utf8"));
const totalFrames = Math.max(1, Math.round(props.durationInFrames));
const remotionCli = path.join(ROOT, "node_modules", "@remotion", "cli", "remotion-cli.js");

const segFiles = [];
for (let start = 0; start < totalFrames; start += chunkFrames) {
  const end = Math.min(totalFrames - 1, start + chunkFrames - 1);
  const segFile = path.join(segDir, `seg_${String(start).padStart(6, "0")}.mp4`);
  const res = spawnSync(
    process.execPath,
    [
      remotionCli,
      "render",
      "src/remotion/index.ts",
      compId,
      segFile,
      `--props=${propsPath}`,
      `--frames=${start}-${end}`,
      "--overwrite",
    ],
    { cwd: ROOT, shell: false, stdio: "inherit", windowsHide: true }
  );
  if (res.status !== 0) {
    throw new Error(`Segmento ${start}-${end} falló.`);
  }
  segFiles.push(segFile);
}

const listFile = path.join(segDir, "concat.txt");
fs.writeFileSync(listFile, segFiles.map((s) => `file '${s.replace(/\\/g, "/")}'`).join("\n"), "utf8");
const ffmpeg = findFfmpeg();
const concatRes = spawnSync(
  ffmpeg,
  ["-y", "-f", "concat", "-safe", "0", "-i", listFile, "-c", "copy", outPath],
  { cwd: ROOT, shell: false, stdio: "inherit", windowsHide: true }
);
if (concatRes.status !== 0) {
  throw new Error("Concatenación ffmpeg falló.");
}
fs.rmSync(segDir, { recursive: true, force: true });
console.log(JSON.stringify({ slug, output: `/proyectos/${slug}/final.mp4`, segments: segFiles.length }));
