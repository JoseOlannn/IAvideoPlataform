/**
 * IAvideoPlataform v10.0 — AI Asset Architect (Reuse-First → Variant → Forge-on-Miss).
 * Analiza cualquier guion/tema, busca primero en `assets/library/`, reutiliza coincidencias
 * fuertes (score >= 0.78), deriva variantes (0.50..0.77, con parentAssetId) o forja un
 * nuevo blueprint 3D completo (personaje, escenario arquitectónico/natural con paleta 60-30-10
 * y colliders AABB, y prop/sujeto articulado) y lo guarda automáticamente para videos futuros.
 */

import fs from "node:fs";
import path from "node:path";
import {
  DEFAULT_ASSET_LIBRARY_ROOT,
  incrementAssetUsage,
  loadAssetBlueprint,
  saveAssetToLibrary,
  searchAssetLibrary,
} from "./assetLibrary.mjs";

function slugifyId(str) {
  return String(str || "asset")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 36);
}

function inferSemanticTags(text, fallbackGenre = "ciencia") {
  const norm = String(text || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  const tags = [];
  const rules = [
    ["tenochtitlan", /tenochtitl|mexica|azteca|texcoco/],
    ["lago", /\blago\b|laguna|agua|pantano/],
    ["chinampa", /chinampa|balsa|isla|raiz|raices/],
    ["acueducto", /acueducto|canal|agua dulce|arcilla/],
    ["piramide", /piramide|templo|escalonad/],
    ["titanic", /titanic|transatlantico|iceberg|barco/],
    ["oceano", /oceano|\bmar\b|abismo|submarino|faro/],
    ["avion", /avion|aviones|vuelo|aerolinea|ruta|mapa/],
    ["espacio", /orbita|espacio|estacion|planeta|globo/],
    ["castillo", /castillo|fortaleza|medieval|asedio/],
    ["ruinas", /ruinas|abandonad|oscuro/],
    ["laboratorio", /laboratorio|chip|silicio|experimento/],
    ["mesoamerica", /tenochtitl|mexica|azteca|maya|texcoco/],
  ];
  for (const [tag, rx] of rules) {
    if (rx.test(norm)) tags.push(tag);
  }
  if (tags.length === 0) tags.push(slugifyId(fallbackGenre || "general"));
  return [...new Set(tags)];
}

function inferEraFromTags(tags) {
  if (tags.includes("mesoamerica") || tags.includes("tenochtitlan")) return "mesoamerica_1400s";
  if (tags.includes("castillo")) return "medieval_europe";
  if (tags.includes("titanic")) return "early_1900s";
  if (tags.includes("espacio") || tags.includes("avion")) return "modern_aerospace";
  return "contemporary";
}

function buildCuratedPalette603010(tags) {
  if (tags.includes("tenochtitlan") || tags.includes("mesoamerica")) {
    return { bg60: "#1B4965", mid30: "#C8A97E", accent10: "#F4A261", skyTop: "#0D3B66", skyHorizon: "#F4D35E", fog: "#84A9AC" };
  }
  if (tags.includes("titanic") || tags.includes("oceano")) {
    return { bg60: "#0B2545", mid30: "#1D4E89", accent10: "#E9C46A", skyTop: "#04152D", skyHorizon: "#2A6F97", fog: "#133C55" };
  }
  if (tags.includes("avion") || tags.includes("espacio")) {
    return { bg60: "#061A33", mid30: "#1D4E89", accent10: "#FACC15", skyTop: "#020617", skyHorizon: "#38BDF8", fog: "#0B2545" };
  }
  if (tags.includes("castillo")) {
    return { bg60: "#1E293B", mid30: "#78716C", accent10: "#F59E0B", skyTop: "#0F172A", skyHorizon: "#FDBA74", fog: "#334155" };
  }
  return { bg60: "#14213D", mid30: "#4A5759", accent10: "#FCA311", skyTop: "#0B132B", skyHorizon: "#5BC0BE", fog: "#1C2541" };
}

function forgeWorldBlueprint({ topic, tags, era, style, palette }) {
  const isLakeCity = tags.includes("tenochtitlan") || (tags.includes("lago") && tags.includes("piramide"));
  const primitives = [];
  if (isLakeCity) {
    // Escenario real Lago de Texcoco + chinampas + calzada + pirámides escalonadas + volcanes
    primitives.push({ id: "lake_water", kind: "water_plane", pos: [0, -0.02, -1.5], size: [20, 0.12, 18], color: "#0E7490", roughness: 0.22, metalness: 0.18 });
    primitives.push({ id: "stone_causeway", kind: "box", pos: [0, 0.08, 0.3], size: [5.4, 0.22, 3.6], color: "#B89B72", roughness: 0.88, isWalkable: true });
    primitives.push({ id: "chinampa_left", kind: "box", pos: [-3.4, 0.1, -1.4], size: [2.6, 0.26, 2.8], color: "#3F6212", roughness: 0.9 });
    primitives.push({ id: "chinampa_right", kind: "box", pos: [3.4, 0.1, -1.4], size: [2.6, 0.26, 2.8], color: "#4D7C0F", roughness: 0.9 });
    primitives.push({ id: "templo_mayor", kind: "stepped_pyramid", pos: [0, 2.2, -5.8], size: [6.2, 4.4, 4.8], color: "#C8A97E", accent: "#B45309", roughness: 0.86 });
    primitives.push({ id: "pyramid_side_l", kind: "stepped_pyramid", pos: [-4.6, 1.4, -5.4], size: [3.2, 2.8, 3.0], color: "#B08D57", accent: "#92400E", roughness: 0.88 });
    primitives.push({ id: "volcano_popocatepetl", kind: "cone", pos: [4.8, 3.6, -10.5], size: [7.8, 7.2, 7.8], color: "#475569", accent: "#F8FAFC", roughness: 0.92 });
    primitives.push({ id: "volcano_izta", kind: "cone", pos: [-5.2, 2.9, -11.2], size: [8.4, 5.8, 7.2], color: "#334155", accent: "#E2E8F0", roughness: 0.92 });
    primitives.push({ id: "ahuehuete_l", kind: "cylinder", pos: [-3.2, 0.9, -1.2], size: [0.38, 1.8, 0.38], color: "#78350F", roughness: 0.92 });
    primitives.push({ id: "canopy_l", kind: "sphere", pos: [-3.2, 2.0, -1.2], size: [1.5, 1.2, 1.5], color: "#365314", roughness: 0.82 });
    primitives.push({ id: "ahuehuete_r", kind: "cylinder", pos: [3.2, 0.9, -1.2], size: [0.38, 1.8, 0.38], color: "#78350F", roughness: 0.92 });
    primitives.push({ id: "canopy_r", kind: "sphere", pos: [3.2, 2.0, -1.2], size: [1.5, 1.2, 1.5], color: "#3F6212", roughness: 0.82 });
  } else if (tags.includes("avion") || tags.includes("espacio")) {
    primitives.push({ id: "earth_horizon", kind: "dome", pos: [0, -5.8, -4.6], size: [12.0, 12.0, 12.0], color: "#0C4A6E", accent: "#7DD3FC", roughness: 0.55 });
  } else {
    primitives.push({ id: "ground_base", kind: "box", pos: [0, -0.06, -1.5], size: [18, 0.16, 16], color: palette.mid30, roughness: 0.86 });
    primitives.push({ id: "hero_arch", kind: "arch", pos: [0, 2.2, -5.2], size: [4.8, 4.4, 0.9], color: palette.mid30, accent: palette.accent10, roughness: 0.82 });
    primitives.push({ id: "ridge_l", kind: "cone", pos: [-4.6, 2.6, -8.5], size: [5.4, 5.2, 5.0], color: palette.bg60, roughness: 0.9 });
    primitives.push({ id: "ridge_r", kind: "cone", pos: [4.8, 3.0, -9.0], size: [6.0, 6.0, 5.4], color: palette.bg60, roughness: 0.9 });
  }

  const colliders = primitives
    .filter((p) => p.kind !== "water_plane" && p.kind !== "dome" && !p.isWalkable && p.pos[2] < -2.2)
    .map((p) => ({
      id: p.id,
      minX: Number((p.pos[0] - p.size[0] * 0.5).toFixed(2)),
      maxX: Number((p.pos[0] + p.size[0] * 0.5).toFixed(2)),
      minY: 0,
      maxY: Number(p.size[1].toFixed(2)),
      minZ: Number((p.pos[2] - p.size[2] * 0.5).toFixed(2)),
      maxZ: Number((p.pos[2] + p.size[2] * 0.5).toFixed(2)),
    }));

  const name = isLakeCity ? "Lago de Texcoco y Tenochtitlán" : `Escenario ${tags[0] || "principal"}`;
  const id = `world_${slugifyId(name)}`;
  return {
    id,
    type: "world",
    name,
    tags,
    era,
    style,
    palette,
    createdFromTopic: topic,
    primitives,
    colliders,
  };
}

function forgePropBlueprint({ topic, tags, era, style, palette }) {
  const isAqueduct = tags.includes("acueducto");
  const isChinampa = tags.includes("chinampa") || tags.includes("tenochtitlan");
  const primitives = [];
  let name = `Prop ${tags[0] || "clave"}`;
  let behavior = "pulse_energy";
  if (isAqueduct) {
    name = "Acueducto doble de arcilla mexica";
    behavior = "water_flow";
    primitives.push({ id: "pillar_l", kind: "box", pos: [-1.4, 0.85, 0], size: [0.45, 1.7, 0.52], color: "#9A3412", roughness: 0.85 });
    primitives.push({ id: "pillar_c", kind: "box", pos: [0, 0.85, 0], size: [0.45, 1.7, 0.52], color: "#9A3412", roughness: 0.85 });
    primitives.push({ id: "pillar_r", kind: "box", pos: [1.4, 0.85, 0], size: [0.45, 1.7, 0.52], color: "#9A3412", roughness: 0.85 });
    primitives.push({ id: "channel_a", kind: "box", pos: [0, 1.78, -0.14], size: [3.4, 0.28, 0.3], color: "#B45309", roughness: 0.78 });
    primitives.push({ id: "channel_b", kind: "box", pos: [0, 1.78, 0.14], size: [3.4, 0.28, 0.3], color: "#7C2D12", roughness: 0.78 });
    primitives.push({ id: "fresh_water", kind: "box", pos: [0, 1.94, -0.14], size: [3.2, 0.08, 0.18], color: "#38BDF8", roughness: 0.15 });
  } else if (isChinampa) {
    name = "Balsa Chinampa con pilotes";
    behavior = "float_bob";
    primitives.push({ id: "soil_bed", kind: "box", pos: [0, 0.28, 0], size: [1.85, 0.36, 1.15], color: "#713F12", roughness: 0.94 });
    primitives.push({ id: "crop_layer", kind: "box", pos: [0, 0.49, 0], size: [1.72, 0.1, 1.02], color: "#4D7C0F", roughness: 0.88 });
    for (const px of [-0.72, 0, 0.72]) {
      primitives.push({ id: `piling_${px}`, kind: "cylinder", pos: [px, 0.02, 0.45], size: [0.14, 0.85, 0.14], color: "#78350F", roughness: 0.92 });
    }
  } else {
    primitives.push({ id: "core", kind: "sphere", pos: [0, 0.9, 0], size: [0.7, 0.7, 0.7], color: palette.accent10, roughness: 0.3 });
    primitives.push({ id: "base", kind: "cylinder", pos: [0, 0.25, 0], size: [0.85, 0.5, 0.85], color: palette.mid30, roughness: 0.55 });
  }
  const id = `prop_${slugifyId(name)}`;
  return {
    id,
    type: "prop_subject",
    name,
    tags: isAqueduct ? [...new Set([...tags, "acueducto", "doble_canal"])] : tags,
    era,
    style,
    palette,
    behavior,
    createdFromTopic: topic,
    position: [1.45, 0, -1.6],
    primitives,
    colliders: [
      { id, minX: -1.1, maxX: 1.1, minY: 0, maxY: 1.9, minZ: -0.6, maxZ: 0.6 },
    ],
  };
}

function forgeCharacterBlueprint({ topic, tags, era, style, palette }) {
  const isMexica = tags.includes("tenochtitlan") || tags.includes("mesoamerica");
  const name = isMexica ? "Ingeniero Mexica Itzcoatl" : `Especialista ${tags[0] || "principal"}`;
  const id = `char_${slugifyId(name)}`;
  return {
    id,
    displayName: name,
    role: isMexica ? "ingeniero hidráulico mexica" : "especialista",
    type: "character",
    name,
    tags: isMexica ? ["mexica", "tenochtitlan", "mesoamerica", "ingeniero", "historia"] : tags,
    era: isMexica ? "historical_egypt" : era,
    style,
    gender: "male",
    ageStage: "adult",
    bodyType: "muscular",
    skinTone: isMexica ? "#B87A4B" : "#D4A373",
    hairColor: "#1A120D",
    hairStyle: "headband",
    headwear: isMexica ? "linen_headband" : "none",
    facialHair: "none",
    garmentTop: isMexica ? "pleated_tunic" : "explorer_jacket",
    garmentBottom: isMexica ? "shendyt" : "tailored_trousers",
    collarType: isMexica ? "usekh_collar" : "none",
    footwear: isMexica ? "sandals" : "boots",
    fabricTexture: "linen",
    accessories: isMexica ? ["usekh_collar"] : [],
    defaultProp: "none",
    palette: {
      primary: isMexica ? "#E7D3B3" : palette.mid30 || "#334155",
      secondary: isMexica ? "#0E7490" : palette.bg60 || "#1E293B",
      accent: palette.accent10 || "#F4A261",
      trim: "#FACC15",
      leather: "#78350F",
      bg60: palette.bg60,
      mid30: palette.mid30,
      accent10: palette.accent10,
    },
    createdFromTopic: topic,
    colliders: [{ id: `${id}_body`, minX: -0.35, maxX: 0.35, minY: 0, maxY: 1.85, minZ: -0.35, maxZ: 0.35 }],
  };
}

function resolveOneAsset({ type, tags, era, style, topic, palette, forgeFn, libraryRoot, projectSlug, explicitReuseId }) {
  if (explicitReuseId) {
    const match = searchAssetLibrary({ type, tags, era, topic }, libraryRoot).find((r) => r.entry.id === explicitReuseId);
    if (match) {
      const updated = incrementAssetUsage(match.entry.id, projectSlug, libraryRoot);
      return { action: "reused", reused: true, score: 1.0, entry: updated, blueprint: loadAssetBlueprint(updated) };
    }
  }
  const hits = searchAssetLibrary({ type, tags, era, style, topic }, libraryRoot);
  const top = hits[0];
  // Para props/sujetos distintos dentro de la misma era (ej. acueducto vs chinampa), exigir coincidencia del sustantivo clave
  const distinctivePropMismatch =
    type === "prop_subject" &&
    top &&
    tags.some((t) => ["acueducto", "chinampa", "barco", "avion", "piramide"].includes(t)) &&
    !tags
      .filter((t) => ["acueducto", "chinampa", "barco", "avion", "piramide"].includes(t))
      .every((t) => (top.entry.tags || []).includes(t));
  if (top && top.score >= 0.78 && !distinctivePropMismatch) {
    const updated = incrementAssetUsage(top.entry.id, projectSlug, libraryRoot);
    return { action: "reused", reused: true, score: top.score, entry: updated, blueprint: loadAssetBlueprint(updated) };
  }
  if (top && top.score >= 0.5 && type === "prop_subject") {
    // Derivar variante solo si no es exactamente un objeto nuevo distinto (ej. acueducto vs chinampa)
    const bp = forgeFn({ topic, tags, era, style, palette });
    if (bp.id !== top.entry.id) {
      bp.parentAssetId = top.entry.id;
      const saved = saveAssetToLibrary({ ...bp, parentAssetId: top.entry.id, usageCount: 1 }, bp, libraryRoot);
      return { action: "variant_created", reused: false, parentAssetId: top.entry.id, score: top.score, entry: saved, blueprint: bp };
    }
  }
  const bp = forgeFn({ topic, tags, era, style, palette });
  const saved = saveAssetToLibrary({ ...bp, usageCount: 1 }, bp, libraryRoot);
  return { action: "created", reused: false, score: top?.score || 0, entry: saved, blueprint: bp };
}

/**
 * Orquesta Reuse-First → Variant → Forge-on-Miss para un proyecto y escribe `asset_usage_report.json`.
 * @param {{
 *   slug?: string,
 *   topic?: string,
 *   scriptText?: string,
 *   genre?: string,
 *   style?: string,
 *   reuseAssets?: Record<string, string>,
 *   projectDir?: string | null,
 *   libraryRoot?: string,
 * }} [options]
 */
export function architectAssetsForProject({
  slug,
  topic = "",
  scriptText = "",
  genre = "historia",
  style = "cinematic",
  reuseAssets = {},
  projectDir = null,
  libraryRoot = DEFAULT_ASSET_LIBRARY_ROOT,
} = {}) {
  const tags = inferSemanticTags(`${topic} ${scriptText}`, genre);
  const era = inferEraFromTags(tags);
  const palette = buildCuratedPalette603010(tags);

  const worldTags = tags.filter((t) => !["acueducto"].includes(t));
  const charTags = tags.filter((t) => ["tenochtitlan", "mesoamerica", "castillo", "titanic", "oceano"].includes(t));
  const propTags = tags.includes("acueducto") ? ["acueducto", "tenochtitlan", "mesoamerica"] : tags;

  const worldRes = resolveOneAsset({
    type: "world",
    tags: worldTags.length > 0 ? worldTags : tags,
    era,
    style,
    topic,
    palette,
    forgeFn: forgeWorldBlueprint,
    libraryRoot,
    projectSlug: slug,
    explicitReuseId: reuseAssets.world || null,
  });

  const charRes = resolveOneAsset({
    type: "character",
    tags: charTags.length > 0 ? charTags : tags,
    era,
    style,
    topic,
    palette,
    forgeFn: forgeCharacterBlueprint,
    libraryRoot,
    projectSlug: slug,
    explicitReuseId: reuseAssets.character || null,
  });

  const propRes = resolveOneAsset({
    type: "prop_subject",
    tags: propTags,
    era,
    style,
    topic,
    palette,
    forgeFn: forgePropBlueprint,
    libraryRoot,
    projectSlug: slug,
    explicitReuseId: reuseAssets.prop || null,
  });

  const items = [
    { role: "world", assetId: worldRes.entry.id, type: "world", action: worldRes.action, reused: worldRes.reused, parentAssetId: worldRes.entry.parentAssetId || null, usageCount: worldRes.entry.usageCount, score: worldRes.score, blueprintPath: worldRes.entry.blueprintPath, thumbnailPath: worldRes.entry.thumbnailPath },
    { role: "character", assetId: charRes.entry.id, type: "character", action: charRes.action, reused: charRes.reused, parentAssetId: charRes.entry.parentAssetId || null, usageCount: charRes.entry.usageCount, score: charRes.score, blueprintPath: charRes.entry.blueprintPath, thumbnailPath: charRes.entry.thumbnailPath },
    { role: "prop_subject", assetId: propRes.entry.id, type: "prop_subject", action: propRes.action, reused: propRes.reused, parentAssetId: propRes.entry.parentAssetId || null, usageCount: propRes.entry.usageCount, score: propRes.score, blueprintPath: propRes.entry.blueprintPath, thumbnailPath: propRes.entry.thumbnailPath },
  ];

  const report = {
    version: "asset-usage-report-10.0",
    slug,
    topic,
    era,
    style,
    palette,
    tags,
    reusedCount: items.filter((i) => i.reused).length,
    createdCount: items.filter((i) => i.action === "created" || i.action === "variant_created").length,
    assets: items,
    worldBlueprint: worldRes.blueprint,
    characterBlueprint: charRes.blueprint,
    propBlueprint: propRes.blueprint,
    recordedAt: new Date().toISOString(),
  };

  if (projectDir) {
    fs.mkdirSync(projectDir, { recursive: true });
    fs.writeFileSync(path.join(projectDir, "asset_usage_report.json"), JSON.stringify(report, null, 2), "utf8");
  }
  return report;
}
