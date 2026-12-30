#!/usr/bin/env node
/**
 * CLI wrapper — Carril A 2.5D Illustrated Asset Forge ($0.00 local).
 */
import fs from "node:fs";
import path from "node:path";
import { forgeIllustratedPackForProject } from "../src/lib/illustrated/illustratedAssetForge.mjs";

const idx = process.argv.indexOf("--slug");
const slug = idx >= 0 ? String(process.argv[idx + 1] || "").trim() : "";
if (!slug) {
  console.error("Uso: node scripts/illustratedAssetForge.mjs --slug <slug>");
  process.exit(1);
}
const dir = path.resolve(process.cwd(), "public", "proyectos", slug);
const cfg = fs.existsSync(path.join(dir, "video_config.json")) ? JSON.parse(fs.readFileSync(path.join(dir, "video_config.json"), "utf8")) : {};
const scriptPath = fs.existsSync(path.join(dir, "script_viral.txt")) ? path.join(dir, "script_viral.txt") : path.join(dir, "script.txt");
const scriptText = fs.existsSync(scriptPath) ? fs.readFileSync(scriptPath, "utf8") : "";
const report = forgeIllustratedPackForProject({
  slug,
  topic: cfg.topic || cfg.title || slug,
  scriptText,
  genre: cfg.genre || "emocional",
  reuseAssets: cfg.reuseAssets || {},
  projectDir: dir,
});
console.log(JSON.stringify({ slug, theme: report.theme, reusedCount: report.reusedCount, createdCount: report.createdCount }, null, 2));
