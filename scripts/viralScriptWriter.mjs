#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { auditViralShortScript, writeOrRewriteViralShortScript } from "../src/lib/retention/viralScriptWriter.mjs";

const args = process.argv.slice(2);
const getArg = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : null;
};

const topic = getArg("--topic") || "";
const scriptFile = getArg("--script-file");
const rawScript = scriptFile && fs.existsSync(scriptFile) ? fs.readFileSync(scriptFile, "utf8") : getArg("--script") || "";
const genre = getArg("--genre") || "ciencia";
const auditOnly = args.includes("--audit");

if (auditOnly) {
  const rep = auditViralShortScript(rawScript || topic);
  console.log(JSON.stringify(rep, null, 2));
  process.exit(rep.passed ? 0 : 2);
}

const out = writeOrRewriteViralShortScript({ topic, rawScript, genre });
const outFile = getArg("--out");
if (outFile) {
  fs.mkdirSync(path.dirname(path.resolve(outFile)), { recursive: true });
  fs.writeFileSync(outFile, out.script, "utf8");
}
console.log(JSON.stringify(out, null, 2));
