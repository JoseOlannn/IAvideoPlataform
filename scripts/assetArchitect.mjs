#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { architectAssetsForProject } from "../src/lib/assets/assetArchitect.mjs";

const args = process.argv.slice(2);
const getArg = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : null;
};

const slug = getArg("--slug");
const topic = getArg("--topic") || "";
const scriptFile = getArg("--script-file");
const scriptText = scriptFile && fs.existsSync(scriptFile) ? fs.readFileSync(scriptFile, "utf8") : "";
const genre = getArg("--genre") || "historia";
if (!slug) {
  console.error("Uso: node scripts/assetArchitect.mjs --slug <slug> --topic <topic> [--script-file <path>]");
  process.exit(1);
}
const projectDir = path.resolve(process.cwd(), "public", "proyectos", slug);
const rep = architectAssetsForProject({ slug, topic, scriptText, genre, projectDir });
console.log(JSON.stringify({ ...rep, worldBlueprint: undefined, characterBlueprint: undefined, propBlueprint: undefined }, null, 2));
