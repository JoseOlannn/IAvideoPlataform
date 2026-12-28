#!/usr/bin/env node
/**
 * P3 — Local Production Worker Daemon ($0).
 * Hace polling seguro a `public.render_jobs` (`status='queued'`) en Supabase,
 * reclama atómicamente 1 trabajo, ejecuta `scripts/factory_pipeline.mjs --sync-cloud`
 * en esta máquina local y reporta progreso/resultado de vuelta a la consola web en Vercel.
 *
 * Uso:
 *   node scripts/local_worker.mjs [--once] [--interval-ms 15000] [--dry-run] [--gl swiftshader|angle]
 */

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, "..");

function parseFlags(argv) {
  /** @type {Record<string, any>} */
  const flags = {};
  for (let i = 0; i < argv.length; i += 1) {
    const t = argv[i];
    if (!t.startsWith("--")) continue;
    const k = t.slice(2);
    const n = argv[i + 1];
    if (n === undefined || n.startsWith("--")) flags[k] = true;
    else {
      flags[k] = n;
      i += 1;
    }
  }
  return flags;
}

function loadEnvLocal() {
  const envPath = path.join(PROJECT_ROOT, ".env.local");
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    const k = line.slice(0, eq).trim();
    let v = line.slice(eq + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    if (!(k in process.env)) process.env[k] = v;
  }
}

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function processOneJob(supabase, glMode) {
  const { data: queued, error } = await supabase
    .from("render_jobs")
    .select("id, project_id, format, created_at")
    .eq("status", "queued")
    .order("created_at", { ascending: true })
    .limit(1);

  if (error) {
    console.error("Error consultando render_jobs:", error.message);
    return false;
  }
  if (!queued || queued.length === 0) {
    return false;
  }

  const job = queued[0];
  // Reclamo optimista
  const { data: claimed, error: claimErr } = await supabase
    .from("render_jobs")
    .update({ status: "rendering", progress: 10 })
    .eq("id", job.id)
    .eq("status", "queued")
    .select("id, project_id")
    .maybeSingle();

  if (claimErr || !claimed) return false;

  const { data: project } = await supabase
    .from("projects")
    .select("id, slug, title")
    .eq("id", job.project_id)
    .maybeSingle();

  if (!project?.slug) {
    await supabase
      .from("render_jobs")
      .update({ status: "failed", progress: 0, error_log: "Proyecto o slug no encontrado." })
      .eq("id", job.id);
    return true;
  }

  console.log(`\n🎬 Procesando job ${job.id} (${project.slug})`);
  const res = spawnSync(
    process.execPath,
    [
      "scripts/factory_pipeline.mjs",
      "--slug",
      project.slug,
      "--gl",
      glMode,
      "--sync-cloud",
    ],
    {
      cwd: PROJECT_ROOT,
      encoding: "utf8",
      windowsHide: true,
    }
  );

  if (res.status === 0) {
    await supabase
      .from("render_jobs")
      .update({
        status: "done",
        progress: 100,
        output_path: `/proyectos/${project.slug}/final.mp4`,
        error_log: null,
      })
      .eq("id", job.id);
    console.log(`✅ Job ${job.id} completado (${project.slug}).`);
  } else {
    const errTail = String(res.stderr || res.stdout || "Error desconocido").slice(-1500);
    await supabase
      .from("render_jobs")
      .update({ status: "failed", error_log: errTail })
      .eq("id", job.id);
    console.error(`❌ Job ${job.id} falló.`);
  }
  return true;
}

async function main() {
  const flags = parseFlags(process.argv.slice(2));
  const once = Boolean(flags.once);
  const dryRun = Boolean(flags["dry-run"]);
  const intervalMs = Math.max(3000, Number(flags["interval-ms"] || 15000));
  const glMode = typeof flags.gl === "string" ? flags.gl : "swiftshader";

  if (dryRun) {
    console.log(
      JSON.stringify(
        {
          mode: "dry_run",
          once,
          intervalMs,
          glMode,
          status: "worker_ready",
        },
        null,
        2
      )
    );
    return;
  }

  loadEnvLocal();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error("Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY.");
  }

  const supabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  console.log(`🚀 Local Worker activo (interval=${intervalMs}ms, gl=${glMode}, once=${once})`);
  do {
    await processOneJob(supabase, glMode);
    if (!once) await sleep(intervalMs);
  } while (!once);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
