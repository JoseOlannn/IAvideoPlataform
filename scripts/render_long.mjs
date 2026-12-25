#!/usr/bin/env node
/**
 * Render Performance Engine — Renderizador por segmentos con checkpoints,
 * caché por hash SHA-256, regeneración selectiva, paralelismo limitado y telemetría (Sección H).
 *
 * Uso:
 *   node scripts/render_long.mjs --slug <slug> [--composition MainVideo]
 *     [--chunk-frames 1800] [--concurrency 4] [--crf 24]
 *     [--parallel-segments 1] [--only-segments 0,2] [--force] [--keep-segments]
 */

import { spawn } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");

function findFfmpeg() {
  const dir = path.join(ROOT, "node_modules", "@remotion");
  if (fs.existsSync(dir)) {
    for (const entry of fs.readdirSync(dir)) {
      if (!entry.startsWith("compositor-")) continue;
      for (const name of ["ffmpeg.exe", "ffmpeg"]) {
        const p = path.join(dir, entry, name);
        if (fs.existsSync(p)) return p;
      }
    }
  }
  return "ffmpeg";
}

function parseFlags(argv) {
  const f = {};
  for (let i = 0; i < argv.length; i += 1) {
    const tok = argv[i];
    if (!tok.startsWith("--")) continue;
    const key = tok.slice(2);
    const next = argv[i + 1];
    if (next === undefined || next.startsWith("--")) {
      f[key] = true;
    } else {
      f[key] = next;
      i += 1;
    }
  }
  return f;
}

function sha256File(filePath) {
  return crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");
}

function runProcess(cmd, args, cwd, inheritStdio = false) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, {
      cwd,
      shell: false,
      stdio: inheritStdio ? "inherit" : ["ignore", "pipe", "pipe"],
      windowsHide: true,
    });
    let stderr = "";
    let stdout = "";
    if (!inheritStdio) {
      child.stdout?.on("data", (chunk) => {
        stdout = (stdout + String(chunk)).slice(-4000);
      });
      child.stderr?.on("data", (chunk) => {
        stderr = (stderr + String(chunk)).slice(-4000);
      });
    }
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolve({ code, stderr, stdout });
      else reject(new Error(stderr.slice(-800) || stdout.slice(-800) || `Exit code ${code}`));
    });
  });
}

async function main() {
  const flags = parseFlags(process.argv.slice(2));
  const slug = typeof flags.slug === "string" ? flags.slug : "";
  const compId = typeof flags.composition === "string" ? flags.composition : "MainVideo";
  const chunkFrames = Math.max(300, Number(flags["chunk-frames"] || 1800));
  const concurrency = Math.max(1, Math.min(6, Number(flags.concurrency || 4)));
  const crf = Math.max(18, Math.min(30, Number(flags.crf || 24)));
  const parallelSegments = Math.max(1, Math.min(2, Number(flags["parallel-segments"] || 1)));
  const force = Boolean(flags.force);
  const keepSegments = Boolean(flags["keep-segments"]);
  const onlySet =
    typeof flags["only-segments"] === "string"
      ? new Set(
          flags["only-segments"]
            .split(",")
            .map((v) => Number(v.trim()))
            .filter((n) => Number.isFinite(n))
        )
      : null;

  if (!slug) {
    console.error("Uso: node scripts/render_long.mjs --slug <slug> [opciones]");
    process.exit(1);
  }

  const projectDir = path.join(ROOT, "public", "proyectos", slug);
  const propsPath = path.join(projectDir, "_render_props.json");
  const outPath = path.join(projectDir, "final.mp4");
  const segDir = path.join(projectDir, "_segments");
  const ckptPath = path.join(segDir, "render_checkpoint.json");
  const metricsPath = path.join(projectDir, "render_metrics.json");

  if (!fs.existsSync(propsPath)) {
    throw new Error(`No existe ${propsPath}`);
  }

  fs.mkdirSync(segDir, { recursive: true });
  const props = JSON.parse(fs.readFileSync(propsPath, "utf8"));
  const propsHash = sha256File(propsPath);
  const totalFrames = Math.max(1, Math.round(Number(props.durationInFrames) || 90));
  const remotionCli = path.join(ROOT, "node_modules", "@remotion", "cli", "remotion-cli.js");

  const segments = [];
  let idx = 0;
  for (let start = 0; start < totalFrames; start += chunkFrames) {
    const end = Math.min(totalFrames - 1, start + chunkFrames - 1);
    const file = path.join(segDir, `seg_${String(idx).padStart(3, "0")}_${start}-${end}.mp4`);
    segments.push({ index: idx, start, end, frames: end - start + 1, file });
    idx += 1;
  }

  // Cargar checkpoint si coincide el hash de props
  let checkpoint = {
    slug,
    propsHash,
    chunkFrames,
    composition: compId,
    updatedAt: new Date().toISOString(),
    segments: {},
  };
  if (!force && fs.existsSync(ckptPath)) {
    try {
      const existing = JSON.parse(fs.readFileSync(ckptPath, "utf8"));
      if (existing.propsHash === propsHash && existing.chunkFrames === chunkFrames) {
        checkpoint = existing;
      }
    } catch {
      // ignore corrupted checkpoint
    }
  }

  const saveCheckpoint = () => {
    checkpoint.updatedAt = new Date().toISOString();
    fs.writeFileSync(ckptPath, JSON.stringify(checkpoint, null, 2), "utf8");
  };

  const t0 = Date.now();
  let cacheHits = 0;
  let peakRssMb = Math.round(process.memoryUsage().rss / 1048576);
  const segMetrics = [];

  const toRun = [];
  for (const seg of segments) {
    const prev = checkpoint.segments[String(seg.index)];
    const mustRun =
      force ||
      (onlySet ? onlySet.has(seg.index) : false) ||
      !(prev?.status === "done" && fs.existsSync(seg.file) && fs.statSync(seg.file).size > 1024);

    if (!mustRun) {
      cacheHits += 1;
      segMetrics.push({
        index: seg.index,
        start: seg.start,
        end: seg.end,
        frames: seg.frames,
        status: "cached",
        elapsedMs: 0,
        bytes: fs.statSync(seg.file).size,
      });
      console.log(`↷ Segmento ${seg.index} (${seg.start}-${seg.end}) reutilizado desde checkpoint.`);
    } else {
      toRun.push(seg);
    }
  }

  // Ejecución controlada en lotes (parallelSegments = 1 o 2)
  for (let i = 0; i < toRun.length; i += parallelSegments) {
    const batch = toRun.slice(i, i + parallelSegments);
    await Promise.all(
      batch.map(async (seg) => {
        const sStart = Date.now();
        checkpoint.segments[String(seg.index)] = {
          status: "running",
          start: seg.start,
          end: seg.end,
          file: path.basename(seg.file),
        };
        saveCheckpoint();
        console.log(`▶ Renderizando segmento ${seg.index + 1}/${segments.length} (${seg.start}-${seg.end}, crf=${crf}, c=${concurrency})...`);
        try {
          await runProcess(
            process.execPath,
            [
              remotionCli,
              "render",
              "src/remotion/index.ts",
              compId,
              seg.file,
              `--props=${propsPath}`,
              `--frames=${seg.start}-${seg.end}`,
              "--codec=h264",
              `--crf=${crf}`,
              "--pixel-format=yuv420p",
              `--concurrency=${concurrency}`,
              "--overwrite",
            ],
            ROOT
          );
          const elapsedMs = Date.now() - sStart;
          const bytes = fs.statSync(seg.file).size;
          peakRssMb = Math.max(peakRssMb, Math.round(process.memoryUsage().rss / 1048576));
          checkpoint.segments[String(seg.index)] = {
            status: "done",
            start: seg.start,
            end: seg.end,
            file: path.basename(seg.file),
            bytes,
            elapsedMs,
          };
          saveCheckpoint();
          segMetrics.push({
            index: seg.index,
            start: seg.start,
            end: seg.end,
            frames: seg.frames,
            status: "rendered",
            elapsedMs,
            bytes,
          });
          console.log(`✓ Segmento ${seg.index + 1}/${segments.length} listo en ${(elapsedMs / 1000).toFixed(1)}s (${(bytes / 1048576).toFixed(1)} MB)`);
        } catch (err) {
          checkpoint.segments[String(seg.index)] = {
            status: "failed",
            start: seg.start,
            end: seg.end,
            error: err instanceof Error ? err.message : String(err),
          };
          saveCheckpoint();
          throw new Error(`Segmento ${seg.index} (${seg.start}-${seg.end}) falló: ${err instanceof Error ? err.message : String(err)}`);
        }
      })
    );
  }

  // Verificar que todos los segmentos existen antes de concatenar
  for (const seg of segments) {
    if (!fs.existsSync(seg.file) || fs.statSync(seg.file).size === 0) {
      throw new Error(`Falta archivo de segmento válido: ${seg.file}`);
    }
  }

  const listFile = path.join(segDir, "concat.txt");
  fs.writeFileSync(
    listFile,
    segments.map((s) => `file '${s.file.replace(/\\/g, "/")}'`).join("\n"),
    "utf8"
  );
  const ffmpeg = findFfmpeg();
  await runProcess(
    ffmpeg,
    ["-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", listFile, "-c", "copy", "-movflags", "+faststart", outPath],
    ROOT
  );

  if (!fs.existsSync(outPath) || fs.statSync(outPath).size === 0) {
    throw new Error("Concatenación ffmpeg no produjo final.mp4 válido.");
  }

  const totalDurationMs = Date.now() - t0;
  const outputBytes = fs.statSync(outPath).size;
  const metrics = {
    slug,
    composition: compId,
    generatedAt: new Date().toISOString(),
    propsHash: propsHash.slice(0, 16),
    totalFrames,
    segmentCount: segments.length,
    chunkFrames,
    parallelSegments,
    concurrency,
    crf,
    cacheHits,
    resumed: cacheHits > 0,
    totalDurationMs,
    effectiveFps: Number((totalFrames / Math.max(0.1, totalDurationMs / 1000)).toFixed(2)),
    outputBytes,
    outputMb: Number((outputBytes / 1048576).toFixed(2)),
    peakRssMb,
    segments: segMetrics.sort((a, b) => a.index - b.index),
  };
  fs.writeFileSync(metricsPath, JSON.stringify(metrics, null, 2), "utf8");

  if (!keepSegments) {
    fs.rmSync(segDir, { recursive: true, force: true });
  }

  console.log(JSON.stringify(metrics, null, 2));
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
