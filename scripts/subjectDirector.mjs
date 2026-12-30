#!/usr/bin/env node
/**
 * CLI & re-export de `src/lib/director/subjectDirector.mjs` (IAvideoPlataform v9.0).
 * Uso: node scripts/subjectDirector.mjs --text "..." [--title "..."]
 */
export * from "../src/lib/director/subjectDirector.mjs";

import { fileURLToPath } from "node:url";
import path from "node:path";
import { extractPrimarySubject, classifySceneMode, buildVisualSubjectSpec } from "../src/lib/director/subjectDirector.mjs";

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const tIdx = process.argv.indexOf("--text");
  const titleIdx = process.argv.indexOf("--title");
  const text = tIdx >= 0 ? String(process.argv[tIdx + 1] || "") : "";
  const title = titleIdx >= 0 ? String(process.argv[titleIdx + 1] || "") : "";
  const profile = extractPrimarySubject(text, title);
  const mode = classifySceneMode({ beatText: text, beatIndex: 0, totalBeats: 6, actIndex: 1, subjectProfile: profile });
  const spec = buildVisualSubjectSpec({ subjectProfile: profile, sceneMode: mode, beatText: text, beatIndex: 0, totalBeats: 6, actIndex: 1 });
  console.log(JSON.stringify({ profile, sceneMode: mode, visualSubjectSpec: spec }, null, 2));
}
