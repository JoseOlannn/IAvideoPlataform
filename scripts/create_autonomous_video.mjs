#!/usr/bin/env node
/**
 * IAvideoPlataform — Autonomous 1-Prompt Production CLI ($0.00, 100% local).
 * Convierte un único tema/prompt en una producción audiovisual completa:
 *   género → dirección artística → guion viral 0–3 s → personajes/mundos/objetos
 *   (SEARCH → REUSE → ADAPT → GENERATE → REGISTER → VALIDATE) → voz → escenas →
 *   música/SFX → render MP4 → QC bloqueante → autonomous_production_summary.json.
 *
 * Uso:
 *   node scripts/create_autonomous_video.mjs --prompt "<tema>" --slug <slug>
 *     [--reuse-from <prev_slug>] [--genre <genre>] [--art-style <style>]
 *     [--gl angle] [--crf 24] [--concurrency 2] [--skip-render]
 */

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { writeOrRewriteViralShortScript } from "../src/lib/retention/viralScriptWriter.mjs";
import { getUnifiedMemorySummary } from "../src/lib/universe/unifiedCreativeMemory.mjs";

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
    const n = argv[i + 1];
    if (n === undefined || n.startsWith("--")) out[k] = true;
    else {
      out[k] = n;
      i += 1;
    }
  }
  return out;
}

function inferGenreFromPrompt(prompt) {
  const p = String(prompt || "").toLowerCase();
  if (/(faro|abandonado|misterio|suspenso|terror|desaparici[oó]n|sombra)/.test(p)) return "misterio";
  if (/(drag[oó]n|biblioteca flotante|fantas|c[aá]mara secreta|m[aá]gic|criatura)/.test(p)) return "fantasia";
  if (/(cartero|carta|jubilado|emocional|relojero|hija|promesa|cuarenta a[ñn]os)/.test(p)) return "emocional";
  if (/(sol artificial|fusi[oó]n|plasma|laboratorio|chip|f[ií]sica|ciencia|tecnolog)/.test(p)) return "educacion";
  if (/(estaci[oó]n espacial|robot|alien|planeta|futur)/.test(p)) return "scifi";
  if (/(civilizaci[oó]n|oc[eé]ano|historia|medieval|tenochtitl|castillo|imperio)/.test(p)) return "historia";
  return "ciencia";
}

function pickVoiceForGenre(genre) {
  if (genre === "misterio") return "es-ES-ElviraNeural";
  if (genre === "educacion") return "es-ES-AlvaroNeural";
  if (genre === "fantasia") return "es-CO-GonzaloNeural";
  if (genre === "emocional") return "es-MX-JorgeNeural";
  if (genre === "historia") return "es-US-AlonsoNeural";
  return "es-MX-JorgeNeural";
}

function pickArtStyleForGenre(genre) {
  if (genre === "misterio") return "realistic";
  if (genre === "educacion") return "documentary";
  if (genre === "fantasia") return "stylized";
  if (genre === "scifi") return "anime";
  return "cinematic";
}

function main() {
  const flags = parseFlags(process.argv.slice(2));
  const prompt = String(flags.prompt || "").trim();
  const slug = String(flags.slug || "").trim();
  if (!prompt || !slug || !/^[a-z0-9][a-z0-9_-]*$/.test(slug)) {
    console.error('Uso: node scripts/create_autonomous_video.mjs --prompt "<tema>" --slug <slug>');
    process.exit(1);
  }

  const genre = String(flags.genre || inferGenreFromPrompt(prompt));
  const artStyle = String(flags["art-style"] || pickArtStyleForGenre(genre));
  const voiceId = String(flags.voice || pickVoiceForGenre(genre));
  const format = String(flags.format || "short");
  const dir = path.join(PROJECTS_ROOT, slug);
  fs.mkdirSync(dir, { recursive: true });

  // Si hay --reuse-from, leer UUIDs reales persistidos en el proyecto origen
  let reuseConfig = null;
  if (flags["reuse-from"]) {
    const srcSlug = String(flags["reuse-from"]).trim();
    const srcManifestPath = path.join(PROJECTS_ROOT, srcSlug, "universe_manifest.json");
    if (!fs.existsSync(srcManifestPath)) {
      throw new Error(`No existe universe_manifest.json en proyecto origen '${srcSlug}'.`);
    }
    const srcManifest = JSON.parse(fs.readFileSync(srcManifestPath, "utf8"));
    reuseConfig = {
      sourceSlug: srcSlug,
      characterUuids: (srcManifest.characters || []).map((c) => c.uuid).filter(Boolean),
      worldUuid: srcManifest.worlds?.[0]?.uuid || null,
      zoneId: "sanctum_vista",
      weather: "rain",
      timeOfDay: "night",
      outfitReason: `Regreso nocturno bajo tormenta para secuela '${slug}'`,
      alternateOutfit: {
        top: "expedition_night_cloak",
        palette: { primary: "#1E1B4B", secondary: "#312E81", accent: "#38BDF8" },
      },
      newActions: ["climb_stairs", "open_door", "manipulate_object", "discover_eureka"],
    };
  }

  const viral = writeOrRewriteViralShortScript({ topic: prompt, rawScript: "", genre });
  const cfg = {
    slug,
    title: prompt.replace(/^crea un video cinematogr[aá]fico sobre\s+/i, "").slice(0, 72),
    topic: prompt,
    format,
    aspectRatio: "9:16",
    genre,
    musicMood: genre === "educacion" ? "ciencia" : genre,
    visualStyle: "3d-cinematic",
    subtitleStyle: genre === "fantasia" || genre === "historia" ? "viral_yellow" : "clean_storytelling",
    editProfile: format === "long" ? "story" : "short",
    voiceId,
    voiceRate: "+12%",
    maxSilenceMs: 120,
    autoWriteViralScript: true,
    universeMode: true,
    artStyle,
    reuseConfig,
    tags: [genre, "ia", "shorts"],
  };

  fs.writeFileSync(path.join(dir, "video_config.json"), JSON.stringify(cfg, null, 2), "utf8");
  fs.writeFileSync(path.join(dir, "script.txt"), viral.script + "\n", "utf8");

  const pipeArgs = [
    "scripts/factory_pipeline.mjs",
    "--slug",
    slug,
    "--gl",
    String(flags.gl || "angle"),
    "--crf",
    String(flags.crf || 24),
    "--concurrency",
    String(flags.concurrency || 2),
    "--clean",
    "--force",
  ];
  if (flags["skip-render"]) pipeArgs.push("--skip-render");

  const res = spawnSync("node", pipeArgs, { cwd: PROJECT_ROOT, stdio: "inherit", windowsHide: true });
  if (res.status !== 0) {
    process.exit(res.status ?? 1);
  }

  const summary = {
    version: "autonomous-production-summary-1.0",
    slug,
    prompt,
    genre,
    artStyle,
    voiceId,
    reusedFrom: reuseConfig?.sourceSlug || null,
    viralHook: viral.audit?.firstSentence || null,
    memorySummary: getUnifiedMemorySummary(),
    totalCostUsd: 0,
    createdAt: new Date().toISOString(),
  };
  fs.writeFileSync(path.join(dir, "autonomous_production_summary.json"), JSON.stringify(summary, null, 2), "utf8");
  console.log(`\n🎬 Producción autónoma completa: ${slug} ($0.00)`);
}

main();
