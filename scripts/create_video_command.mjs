#!/usr/bin/env node
/**
 * CLI del Multi-Format Video Command Center 6.0 ($0).
 *
 * Ejemplos:
 *   node scripts/create_video_command.mjs --topic "La historia de un astronauta" --type story --duration 8m --style storytime-cartoon --aspect 9:16
 *   node scripts/create_video_command.mjs --prompt "Quiero una historia animada de 10 minutos sobre un misterio en un hospital, con personajes caricaturescos, narrador y subtítulos amarillos"
 *   node scripts/create_video_command.mjs --topic "Los agujeros negros" --type documentary --duration 12m --style cinematic-3d --aspect 16:9
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  appendConfigVersion,
  resolveVideoCommand,
} from "../src/lib/command-center/core.mjs";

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
    if (next === undefined || next.startsWith("--")) flags[key] = true;
    else {
      flags[key] = next;
      i += 1;
    }
  }
  return flags;
}

function main() {
  const flags = parseFlags(process.argv.slice(2));
  const config = resolveVideoCommand({
    naturalPrompt: typeof flags.prompt === "string" ? flags.prompt : undefined,
    topic: typeof flags.topic === "string" ? flags.topic : undefined,
    slug: typeof flags.slug === "string" ? flags.slug : undefined,
    contentType: typeof flags.type === "string" ? flags.type : "auto",
    duration: typeof flags.duration === "string" ? flags.duration : undefined,
    visualStyle: typeof flags.style === "string" ? flags.style : undefined,
    aspectRatio: typeof flags.aspect === "string" ? flags.aspect : undefined,
    distribution: typeof flags.distribution === "string" ? flags.distribution : undefined,
    language: typeof flags.language === "string" ? flags.language : "es-MX",
    subtitleStyle: typeof flags["subtitle-style"] === "string" ? flags["subtitle-style"] : undefined,
    voices: typeof flags.voice === "string" ? String(flags.voice).split(",") : undefined,
    exportQualityCrf: flags.crf ? Number(flags.crf) : 24,
  });

  if (flags["dry-run"]) {
    console.log(JSON.stringify(config, null, 2));
    return;
  }

  const projectDir = path.join(PROJECTS_ROOT, config.slug);
  fs.mkdirSync(projectDir, { recursive: true });
  const cfgPath = path.join(projectDir, "video_config.json");
  const prevMeta = fs.existsSync(cfgPath)
    ? JSON.parse(fs.readFileSync(cfgPath, "utf8"))
    : {};
  const nextMeta = appendConfigVersion(prevMeta, config, "command_center_cli");
  fs.writeFileSync(cfgPath, JSON.stringify(nextMeta.video_config, null, 2), "utf8");
  fs.writeFileSync(
    path.join(projectDir, "config_history.json"),
    JSON.stringify(nextMeta.config_history, null, 2),
    "utf8"
  );

  console.log(
    JSON.stringify(
      {
        savedTo: `/proyectos/${config.slug}/video_config.json`,
        config: nextMeta.video_config,
        historyLength: nextMeta.config_history.length,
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
