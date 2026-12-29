#!/usr/bin/env node
/**
 * Optimiza final.mp4 para streaming web (CRF 25 + faststart, ~4-7 MB),
 * sube los medios a Supabase Free Storage (bucket público 'iavideo-media')
 * y actualiza public.projects con las URLs HTTPS públicas para que
 * Vercel (https://iavideo-plataform.vercel.app) reproduzca todo sin archivos locales.
 *
 * Costo: $0 (Supabase Free Storage 1 GB + FFmpeg local empaquetado).
 */

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
import { resolveExportProfile } from "../src/lib/video/exportProfiles.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, "..");
const PROJECTS_ROOT = path.join(PROJECT_ROOT, "public", "proyectos");

function loadEnvLocal() {
  const envPath = path.join(PROJECT_ROOT, ".env.local");
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = value;
    }
  }
}

function getSupabase() {
  loadEnvLocal();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error("Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en .env.local");
  }
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function findFfmpeg() {
  const remotionDir = path.join(PROJECT_ROOT, "node_modules", "@remotion");
  if (fs.existsSync(remotionDir)) {
    for (const entry of fs.readdirSync(remotionDir)) {
      if (!entry.startsWith("compositor-")) continue;
      for (const name of ["ffmpeg.exe", "ffmpeg"]) {
        const candidate = path.join(remotionDir, entry, name);
        if (fs.existsSync(candidate)) return candidate;
      }
    }
  }
  return "ffmpeg";
}

function parseFlags(argv) {
  const flags = {};
  for (let i = 0; i < argv.length; i += 1) {
    const tok = argv[i];
    if (!tok.startsWith("--")) continue;
    const key = tok.slice(2);
    const next = argv[i + 1];
    if (next === undefined || next.startsWith("--")) {
      flags[key] = true;
    } else {
      flags[key] = next;
      i += 1;
    }
  }
  return flags;
}

function readJsonIfExists(filePath) {
  if (!fs.existsSync(filePath)) return null;
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    return null;
  }
}

async function ensurePublicBucket(supabase, bucket) {
  const { data: existing, error: getErr } = await supabase.storage.getBucket(bucket);
  if (existing && !getErr) return bucket;
  const { error: createErr } = await supabase.storage.createBucket(bucket, {
    public: true,
    fileSizeLimit: 52428800, // 50 MB (plan free)
  });
  if (createErr && !String(createErr.message).toLowerCase().includes("already exists")) {
    throw new Error(`No se pudo crear bucket '${bucket}': ${createErr.message}`);
  }
  return bucket;
}

function findFfprobe() {
  const remotionDir = path.join(PROJECT_ROOT, "node_modules", "@remotion");
  if (fs.existsSync(remotionDir)) {
    for (const entry of fs.readdirSync(remotionDir)) {
      if (!entry.startsWith("compositor-")) continue;
      for (const name of ["ffprobe.exe", "ffprobe"]) {
        const candidate = path.join(remotionDir, entry, name);
        if (fs.existsSync(candidate)) return candidate;
      }
    }
  }
  return "ffprobe";
}

function probeVideoDimensions(mp4Path) {
  const ffprobe = findFfprobe();
  const res = spawnSync(
    ffprobe,
    ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height,r_frame_rate,codec_name", "-of", "json", mp4Path],
    { encoding: "utf8", windowsHide: true }
  );
  if (res.status !== 0) return null;
  try {
    const parsed = JSON.parse(res.stdout);
    const st = parsed?.streams?.[0];
    if (!st) return null;
    return {
      width: Number(st.width || 0),
      height: Number(st.height || 0),
      codec: String(st.codec_name || ""),
      frameRate: String(st.r_frame_rate || ""),
    };
  } catch {
    return null;
  }
}

function compressForWeb(srcMp4, dstMp4, crf, maxWidth = 1080, audioBitrate = "128k") {
  const ffmpeg = findFfmpeg();
  const args = [
    "-y",
    "-v",
    "error",
    "-i",
    srcMp4,
    "-vf",
    `scale='min(${maxWidth},iw)':-2`,
    "-c:v",
    "libx264",
    "-crf",
    String(crf),
    "-preset",
    "medium",
    "-pix_fmt",
    "yuv420p",
    "-movflags",
    "+faststart",
    "-c:a",
    "aac",
    "-b:a",
    audioBitrate,
    dstMp4,
  ];
  const res = spawnSync(ffmpeg, args, { encoding: "utf8", windowsHide: true });
  if (res.returncode !== 0 && res.status !== 0) {
    throw new Error(`ffmpeg compress falló: ${res.stderr || res.stdout}`);
  }
}

async function uploadFile(supabase, bucket, localPath, objectPath, contentType) {
  const buffer = fs.readFileSync(localPath);
  const { error } = await supabase.storage
    .from(bucket)
    .upload(objectPath, buffer, {
      contentType,
      upsert: true,
      cacheControl: "3600",
    });
  if (error) {
    throw new Error(`Upload falló para ${objectPath}: ${error.message}`);
  }
  const { data } = supabase.storage.from(bucket).getPublicUrl(objectPath);
  return { url: data.publicUrl, bytes: buffer.byteLength };
}

async function main() {
  const flags = parseFlags(process.argv.slice(2));
  const slug = flags.slug;
  if (!slug || typeof slug !== "string") {
    console.error("Uso: node scripts/sync_media.mjs --slug <slug> [--bucket iavideo-media] [--crf 25] [--skip-compress]");
    process.exit(1);
  }

  const profile = resolveExportProfile(flags.profile);
  const bucket = String(
    flags.bucket || process.env.SUPABASE_STORAGE_BUCKET?.trim() || "iavideo-media"
  );
  const crf = Number(flags.crf || profile.crf);
  const maxWidth = Number(flags["max-width"] || profile.maxWidth);
  const audioBitrate = String(flags["audio-bitrate"] || profile.audioBitrate);
  const dir = path.resolve(PROJECTS_ROOT, slug);
  if (!dir.startsWith(PROJECTS_ROOT + path.sep) || !fs.existsSync(dir)) {
    throw new Error(`No existe carpeta de proyecto: ${dir}`);
  }

  const finalMp4 = path.join(dir, "final.mp4");
  const webMp4 = path.join(dir, "final_web.mp4");
  if (!fs.existsSync(finalMp4)) {
    throw new Error(`No existe ${finalMp4}. Renderiza el video primero.`);
  }

  const originalBytes = fs.statSync(finalMp4).size;
  let videoToUpload = finalMp4;
  if (!flags["skip-compress"]) {
    compressForWeb(finalMp4, webMp4, crf, maxWidth, audioBitrate);
    const webBytes = fs.statSync(webMp4).size;
    videoToUpload = webBytes < originalBytes ? webMp4 : finalMp4;
  }
  const uploadBytes = fs.statSync(videoToUpload).size;
  const outputDims = probeVideoDimensions(videoToUpload);

  const supabase = getSupabase();
  await ensurePublicBucket(supabase, bucket);

  const prefix = `proyectos/${slug}`;
  const uploads = {};

  uploads.video = await uploadFile(
    supabase,
    bucket,
    videoToUpload,
    `${prefix}/final.mp4`,
    "video/mp4"
  );

  const hasAudioMix = fs.existsSync(path.join(dir, "audio_mix.mp3"));
  const optionalAssets = [
    { key: "audioMix", file: "audio_mix.mp3", remote: "audio_mix.mp3", type: "audio/mpeg" },
    ...(!hasAudioMix
      ? [{ key: "audio", file: "audio.mp3", remote: "audio.mp3", type: "audio/mpeg" }]
      : []),
    { key: "captions", file: "timestamps.json", remote: "timestamps.json", type: "application/json; charset=utf-8" },
    { key: "thumbnail", file: "thumbnail.png", remote: "thumbnail.png", type: "image/png" },
    { key: "contactSheet", file: "contact_sheet.png", remote: "contact_sheet.png", type: "image/png" },
    { key: "srt", file: "subtitles.srt", remote: "subtitles.srt", type: "text/plain; charset=utf-8" },
  ];

  for (const asset of optionalAssets) {
    const localPath = path.join(dir, asset.file);
    if (fs.existsSync(localPath)) {
      uploads[asset.key] = await uploadFile(
        supabase,
        bucket,
        localPath,
        `${prefix}/${asset.remote}`,
        asset.type
      );
    }
  }

  const qcReport = readJsonIfExists(path.join(dir, "qc_report.json"));
  const publishingPkg = readJsonIfExists(path.join(dir, "publishing_package.json"));
  const audioReport = readJsonIfExists(path.join(dir, "audio_report.json"));
  const ts = readJsonIfExists(path.join(dir, "timestamps.json"));

  const { data: existingProject, error: fetchErr } = await supabase
    .from("projects")
    .select("id, metadata_json")
    .eq("slug", slug)
    .maybeSingle();

  if (fetchErr) throw new Error(fetchErr.message);
  if (!existingProject) {
    throw new Error(`No existe proyecto '${slug}' en Supabase.`);
  }

  const prevMeta = (existingProject.metadata_json && typeof existingProject.metadata_json === "object")
    ? existingProject.metadata_json
    : {};

  const mergedMeta = {
    ...prevMeta,
    storage_bucket: bucket,
    export_profile: profile.id,
    ...(outputDims ? { output_dimensions: outputDims } : {}),
    original_size_bytes: originalBytes,
    web_size_bytes: uploadBytes,
    ...(uploads.audioMix ? { audio_mix_path: uploads.audioMix.url } : {}),
    ...(uploads.thumbnail ? { thumbnail_url: uploads.thumbnail.url } : {}),
    ...(uploads.contactSheet ? { contact_sheet_url: uploads.contactSheet.url } : {}),
    ...(audioReport ? { audio_report: audioReport } : {}),
    ...(ts?.durationMs ? { duration_ms: ts.durationMs } : {}),
  };

  const updatePayload = {
    video_path: uploads.video.url,
    audio_path: uploads.audioMix?.url ?? uploads.audio?.url ?? undefined,
    captions_path: uploads.captions?.url ?? undefined,
    thumbnail_path: uploads.thumbnail?.url ?? undefined,
    subtitles_srt_path: uploads.srt?.url ?? undefined,
    qc_status: qcReport ? (qcReport.passed ? "passed" : "failed") : undefined,
    qc_report_json: qcReport ?? undefined,
    publishing_package_json: publishingPkg ?? undefined,
    metadata_json: mergedMeta,
  };

  const { error: updErr } = await supabase
    .from("projects")
    .update(updatePayload)
    .eq("id", existingProject.id);

  if (updErr) throw new Error(`Error actualizando proyecto en Supabase: ${updErr.message}`);

  console.log(
    JSON.stringify(
      {
        slug,
        projectId: existingProject.id,
        bucket,
        originalMb: Number((originalBytes / 1048576).toFixed(2)),
        webMb: Number((uploadBytes / 1048576).toFixed(2)),
        compressionPct: Math.round((1 - uploadBytes / Math.max(1, originalBytes)) * 100),
        videoUrl: uploads.video.url,
        thumbnailUrl: uploads.thumbnail?.url ?? null,
        audioMixUrl: uploads.audioMix?.url ?? null,
        captionsUrl: uploads.captions?.url ?? null,
        contactSheetUrl: uploads.contactSheet?.url ?? null,
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
