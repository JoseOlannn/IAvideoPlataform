/**
 * Intelligent Visual Asset Engine (Sección A).
 * Registro de procedencia, licencia, atribución, hash SHA-256, resolución,
 * categorías y caché local reutilizable. Costo $0; rechaza licencias no autorizadas.
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

export const ALLOWED_LICENSES = new Set([
  "CC0",
  "NASA-PD",
  "ESA-CC-BY",
  "Wikimedia-CC0",
  "Wikimedia-CC-BY-4.0",
  "Procedural-Original",
  "Microsoft-Edge-TTS",
]);

export const ATTRIBUTION_REQUIRED_LICENSES = new Set([
  "ESA-CC-BY",
  "Wikimedia-CC-BY-4.0",
]);

export function validateAssetLicense(license) {
  const clean = String(license || "").trim();
  if (!clean) {
    return { valid: false, error: "La licencia es obligatoria." };
  }
  if (!ALLOWED_LICENSES.has(clean)) {
    return {
      valid: false,
      error: `Licencia no autorizada '${clean}'. Permitidas: ${[...ALLOWED_LICENSES].join(", ")}.`,
    };
  }
  return {
    valid: true,
    license: clean,
    attributionRequired: ATTRIBUTION_REQUIRED_LICENSES.has(clean),
  };
}

export function computeBufferSha256(input) {
  const buf = Buffer.isBuffer(input) ? input : Buffer.from(String(input), "utf8");
  return crypto.createHash("sha256").update(buf).digest("hex");
}

export function readAssetRegistry(registryPath) {
  if (!fs.existsSync(registryPath)) {
    return { version: 1, updatedAt: new Date().toISOString(), assets: [] };
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(registryPath, "utf8"));
    return {
      version: Number(parsed.version) || 1,
      updatedAt: parsed.updatedAt || new Date().toISOString(),
      assets: Array.isArray(parsed.assets) ? parsed.assets : [],
    };
  } catch {
    return { version: 1, updatedAt: new Date().toISOString(), assets: [] };
  }
}

export function writeAssetRegistry(registryPath, registry) {
  fs.mkdirSync(path.dirname(registryPath), { recursive: true });
  const payload = {
    version: 1,
    updatedAt: new Date().toISOString(),
    assets: registry.assets ?? [],
  };
  fs.writeFileSync(registryPath, JSON.stringify(payload, null, 2), "utf8");
  return payload;
}

export function registerAsset(registryPath, entry) {
  if (!entry || typeof entry !== "object") {
    throw new Error("Entrada de asset inválida.");
  }
  const lic = validateAssetLicense(entry.license);
  if (!lic.valid) {
    throw new Error(lic.error);
  }
  if (!entry.id || !entry.source) {
    throw new Error("El asset requiere 'id' y 'source'.");
  }
  if (lic.attributionRequired && !String(entry.attribution_text || "").trim()) {
    throw new Error(`La licencia '${lic.license}' requiere 'attribution_text'.`);
  }

  const registry = readAssetRegistry(registryPath);
  const sha256 =
    entry.sha256 ||
    computeBufferSha256(`${entry.id}|${entry.source}|${entry.license}`);

  const existingIdx = registry.assets.findIndex(
    (a) => a.id === entry.id || (entry.sha256 && a.sha256 === entry.sha256)
  );

  const usedIn = new Set(
    existingIdx >= 0 ? registry.assets[existingIdx].used_in_projects ?? [] : []
  );
  if (Array.isArray(entry.used_in_projects)) {
    for (const p of entry.used_in_projects) usedIn.add(String(p));
  }

  const normalized = {
    id: String(entry.id),
    kind: String(entry.kind || "procedural"),
    source: String(entry.source),
    license: lic.license,
    attribution_required: lic.attributionRequired,
    attribution_text: String(entry.attribution_text || ""),
    sha256,
    resolution: String(entry.resolution || "1080x1920"),
    categories: Array.isArray(entry.categories)
      ? entry.categories.map((c) => String(c))
      : ["general"],
    local_path: entry.local_path ? String(entry.local_path) : null,
    used_in_projects: [...usedIn],
    registered_at:
      existingIdx >= 0
        ? registry.assets[existingIdx].registered_at
        : new Date().toISOString(),
  };

  if (existingIdx >= 0) {
    registry.assets[existingIdx] = normalized;
  } else {
    registry.assets.push(normalized);
  }
  writeAssetRegistry(registryPath, registry);
  return normalized;
}

export function buildProjectAssetManifest({
  slug,
  scenes = [],
  audioReport = null,
  extraAssets = [],
  resolution = "1080x1920",
}) {
  const byId = new Map();

  const add = (item) => {
    const lic = validateAssetLicense(item.license);
    if (!lic.valid) throw new Error(lic.error);
    if (byId.has(item.id)) {
      byId.get(item.id).usage_count += 1;
      return;
    }
    byId.set(item.id, {
      id: item.id,
      kind: item.kind,
      source: item.source,
      license: lic.license,
      attribution_required: lic.attributionRequired,
      attribution_text: item.attribution_text || "",
      sha256:
        item.sha256 || computeBufferSha256(`${item.id}|${item.source}|${lic.license}`),
      resolution: item.resolution || resolution,
      categories: item.categories || ["visual"],
      local_path: item.local_path || null,
      used_in_projects: [slug],
      usage_count: 1,
    });
  };

  for (const sc of scenes) {
    const bg = String(sc.background_id || "room");
    add({
      id: `world:${bg}`,
      kind: bg.startsWith("sim_") ? "procedural_3d_canvas" : "procedural_svg_scene",
      source: "IAvideoPlataform internal renderer",
      license: "Procedural-Original",
      categories: bg.startsWith("sim_") ? ["3d", "simulation"] : ["2.5d", "scene"],
      resolution,
    });

    if (sc.media_asset && sc.media_asset.id) {
      add({
        id: sc.media_asset.id,
        kind: sc.media_asset.kind || "photo",
        source: sc.media_asset.source || "local-cache",
        license: sc.media_asset.license || "CC0",
        attribution_text: sc.media_asset.attribution_text || "",
        sha256: sc.media_asset.sha256 || "",
        resolution: sc.media_asset.resolution || resolution,
        categories: sc.media_asset.categories || ["media"],
        local_path: sc.media_asset.src || null,
      });
    }

    const chars = Array.isArray(sc.characters_json) ? sc.characters_json : [];
    for (const ch of chars) {
      add({
        id: `char:${ch.id}:${ch.outfit || "casual"}`,
        kind: "animated_character_rig",
        source: "src/remotion/components/StickCharacter.tsx",
        license: "Procedural-Original",
        categories: ["character", "storytelling"],
      });
    }

    if (sc.motion_graphic && sc.motion_graphic.type) {
      add({
        id: `mg:${sc.motion_graphic.type}`,
        kind: "motion_graphic",
        source: "src/remotion/components/MotionGraphics.tsx",
        license: "Procedural-Original",
        categories: ["motion_graphics", "data"],
      });
    }
  }

  // Capas de audio
  add({
    id: `audio:tts:${slug}`,
    kind: "narration_tts",
    source: "Microsoft Edge TTS (local edge-tts Python)",
    license: "Microsoft-Edge-TTS",
    resolution: "44100Hz-stereo",
    categories: ["audio", "narration"],
    local_path: `/proyectos/${slug}/audio.mp3`,
  });

  if (audioReport?.musicMood && audioReport.musicMood !== "none") {
    add({
      id: `audio:music:${audioReport.musicMood}`,
      kind: "procedural_music_bed",
      source: "scripts/audio_engine.py",
      license: "Procedural-Original",
      resolution: "44100Hz-stereo",
      categories: ["audio", "music"],
      local_path: audioReport.outputPath || `/proyectos/${slug}/audio_mix.mp3`,
    });
  }

  if (audioReport?.ambientBed && audioReport.ambientBed !== "none") {
    add({
      id: `audio:ambient:${audioReport.ambientBed}`,
      kind: "procedural_ambient_bed",
      source: "scripts/audio_engine.py",
      license: "Procedural-Original",
      resolution: "44100Hz-stereo",
      categories: ["audio", "ambient"],
    });
  }

  if (audioReport?.sfxCount > 0) {
    add({
      id: `audio:sfx_bundle:${slug}`,
      kind: "procedural_sfx_foley",
      source: "scripts/audio_engine.py",
      license: "Procedural-Original",
      resolution: "44100Hz-stereo",
      categories: ["audio", "sfx", "foley"],
    });
  }

  for (const extra of extraAssets) {
    add(extra);
  }

  const assets = [...byId.values()];
  return {
    slug,
    generatedAt: new Date().toISOString(),
    totalAssets: assets.length,
    attributionRequiredCount: assets.filter((a) => a.attribution_required).length,
    allLicensesAuthorized: true,
    assets,
  };
}

