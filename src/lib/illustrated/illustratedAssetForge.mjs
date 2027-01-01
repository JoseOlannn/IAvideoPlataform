/**
 * IAvideoPlataform v10.1 — Carril A: 2.5D Illustrated Asset Forge ($0.00 local).
 * Genera y reutiliza paquetes 2.5D de alta calidad (SVG por capas + blueprint.json + preview.png)
 * en `assets/library/{characters,worlds,props}/<id>/` con política:
 *   Reuse-First (score >= 0.78) → Variant (0.50..0.77) → Forge-on-Miss (< 0.50)
 */

import fs from "node:fs";
import path from "node:path";
import {
  DEFAULT_ASSET_LIBRARY_ROOT,
  incrementAssetUsage,
  loadAssetBlueprint,
  saveAssetToLibrary,
  searchAssetLibrary,
} from "../assets/assetLibrary.mjs";

function norm(str) {
  return String(str || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function buildWorldSvgPreview(spec) {
  const pal = spec.palette || {};
  const skyTop = pal.skyTop || "#1E1B4B";
  const skyMid = pal.bg60 || "#312E81";
  const hor = pal.skyHorizon || "#F59E0B";
  const acc = pal.accent10 || "#2DD4BF";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 320">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${skyTop}"/>
      <stop offset="55%" stop-color="${skyMid}"/>
      <stop offset="100%" stop-color="${hor}"/>
    </linearGradient>
  </defs>
  <rect width="480" height="320" fill="url(#g)"/>
  <circle cx="340" cy="115" r="46" fill="${hor}" opacity="0.65"/>
  <path d="M0 240 L120 140 L230 220 L345 128 L480 235 L480 320 L0 320 Z" fill="${pal.mid30 || "#1E293B"}"/>
  <rect x="0" y="252" width="480" height="68" fill="#0F172A" opacity="0.72"/>
  <circle cx="240" cy="215" r="24" fill="none" stroke="${acc}" stroke-width="5"/>
</svg>`;
}

function buildCharacterSvgPreview(spec) {
  const pal = spec.palette || {};
  const skin = spec.skinTone || "#E0B38A";
  const coat = pal.mid30 || "#0E7490";
  const acc = pal.accent10 || "#F59E0B";
  const hasGlasses = Array.isArray(spec.accessories) && spec.accessories.includes("glasses");
  const isCreature = spec.species === "creature";
  if (isCreature) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 320">
  <rect width="480" height="320" fill="${pal.bg60 || "#0F172A"}"/>
  <path d="M120 190 Q180 60 250 165 Q330 55 375 185 Q300 205 245 200 Z" fill="${acc}" opacity="0.72"/>
  <ellipse cx="240" cy="195" rx="46" ry="30" fill="${coat}"/>
  <circle cx="282" cy="162" r="20" fill="${coat}"/>
  <circle cx="289" cy="158" r="4" fill="#FDE047"/>
</svg>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 320">
  <rect width="480" height="320" fill="${pal.bg60 || "#1E1B4B"}"/>
  <path d="M175 300 Q185 185 240 185 Q295 185 305 300 Z" fill="${coat}" stroke="${acc}" stroke-width="3"/>
  <circle cx="240" cy="128" r="44" fill="${skin}"/>
  <path d="M196 122 Q240 62 284 122 Q265 92 240 94 Q215 92 196 122 Z" fill="${spec.hairColor || "#334155"}"/>
  ${hasGlasses ? `<circle cx="222" cy="130" r="12" fill="none" stroke="${acc}" stroke-width="3"/><circle cx="258" cy="130" r="12" fill="none" stroke="${acc}" stroke-width="3"/><line x1="234" y1="130" x2="246" y2="130" stroke="${acc}" stroke-width="3"/>` : ""}
</svg>`;
}

function buildPropSvgPreview(spec) {
  const pal = spec.palette || {};
  const acc = pal.accent10 || "#F59E0B";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 320">
  <rect width="480" height="320" fill="${pal.bg60 || "#0F172A"}"/>
  <circle cx="240" cy="160" r="82" fill="none" stroke="${acc}" stroke-width="10"/>
  <circle cx="240" cy="160" r="54" fill="none" stroke="${pal.mid30 || "#38BDF8"}" stroke-width="5" stroke-dasharray="14 8"/>
  <circle cx="240" cy="160" r="16" fill="${acc}"/>
</svg>`;
}

function inferIllustratedTheme(topic, scriptText, genre) {
  const txt = norm(`${topic} ${scriptText}`);
  if (/faro|fresnel|barco|mar|costa|oceano|niebla|tormenta|navegacion/.test(txt)) {
    return "coastal_lighthouse";
  }
  if (/relojero|reloj|engranaje|bronce|cumbre|promesa/.test(txt) || genre === "emocional") {
    return "watchmaker_emotional";
  }
  if (/ciudad perdida|templo|sello|turquesa|criatura alada|santuario|explorador|biblioteca flotante/.test(txt) || /fantasia|fantasy/.test(genre)) {
    return "lost_city_fantasy";
  }
  if (/abandonad/.test(txt) || /misterio|suspenso/.test(genre)) {
    return "coastal_mystery";
  }
  return "dramatic_story";
}

function saveIllustratedEntry({ entry, blueprint, svgMarkup, libraryRoot }) {
  const saved = saveAssetToLibrary(entry, blueprint, libraryRoot);
  const absDir = path.dirname(path.resolve(process.cwd(), saved.blueprintPath));
  const svgPath = path.join(absDir, "layers.svg");
  fs.writeFileSync(svgPath, svgMarkup, "utf8");
  saved.svgPath = path.relative(process.cwd(), svgPath).replace(/\\/g, "/");
  return saved;
}

function resolveIllustratedSlot({ type, id, name, tags, era, style, topic, blueprint, svgMarkup, projectSlug, libraryRoot, explicitReuseId, requiredSpecies = null, requiredKind = null, requiredTheme = null, requiredArchetype = null }) {
  const hits = searchAssetLibrary({ type, tags, era, style, topic }, libraryRoot).filter((h) => {
    if (explicitReuseId) return true;
    if (requiredSpecies || requiredKind || requiredTheme || requiredArchetype) {
      const bp = loadAssetBlueprint(h.entry);
      if (requiredSpecies && (bp?.species || "human") !== requiredSpecies) return false;
      if (requiredKind && (bp?.kind || "") !== requiredKind) return false;
      if (requiredTheme && (bp?.theme || "") !== requiredTheme) return false;
      if (requiredArchetype && (bp?.archetype || "") !== requiredArchetype) return false;
    }
    return true;
  });
  const top = explicitReuseId ? hits.find((h) => h.entry.id === explicitReuseId) : hits[0];
  if (top && (explicitReuseId || top.score >= 0.78)) {
    const updated = incrementAssetUsage(top.entry.id, projectSlug, libraryRoot);
    return {
      action: "reused",
      reused: true,
      score: explicitReuseId ? 1 : top.score,
      entry: updated,
      blueprint: loadAssetBlueprint(updated) || blueprint,
    };
  }
  const saved = saveIllustratedEntry({
    entry: {
      id,
      type,
      name,
      tags,
      era,
      style,
      palette: blueprint.palette,
      createdFromTopic: topic,
      parentAssetId: top && top.score >= 0.5 ? top.entry.id : null,
      usageCount: 1,
      colliders: blueprint.colliders || [],
    },
    blueprint,
    svgMarkup,
    libraryRoot,
  });
  return {
    action: top && top.score >= 0.5 ? "variant_created" : "created",
    reused: false,
    score: top?.score || 0,
    entry: saved,
    blueprint,
  };
}

/**
 * Forja o reutiliza el paquete completo 2.5D Illustrated Cinema para un proyecto
 * y escribe `asset_usage_report.json`.
 */
export function forgeIllustratedPackForProject({
  slug,
  topic = "",
  scriptText = "",
  genre = "emocional",
  reuseAssets = {},
  projectDir = null,
  libraryRoot = DEFAULT_ASSET_LIBRARY_ROOT,
} = {}) {
  const theme = inferIllustratedTheme(topic, scriptText, genre);
  const isCoastal = theme === "coastal_lighthouse";
  const isWatchmaker = theme === "watchmaker_emotional";
  const isFantasy = theme === "lost_city_fantasy";
  const isNightContinuation = /noche|vela|continuaci|regres|tormenta/i.test(`${slug} ${topic} ${scriptText}`);

  const worldBlueprint = isCoastal
    ? {
        id: "world_25d_faro_costero",
        type: "world",
        lane: "illustrated_25d",
        theme: "coastal_lighthouse_cliff",
        altTheme: "stormy_sea_horizon",
        macroTheme: "fresnel_lens_macro",
        name: "Faro costero nocturno y horizonte marítimo",
        tags: ["faro", "fresnel", "costa", "mar", "niebla", "barco", "tormenta"],
        era: "maritime_1822",
        style: "illustrated_25d",
        hasSeat: false,
        lightingMood: "storm_night",
        palette: { bg60: "#0B1E38", mid30: "#1E3A5F", accent10: "#FBBF24", skyTop: "#050E1E", skyHorizon: "#1D4E89", fog: "#13315C" },
        colliders: [{ id: "cliff_edge", minX: 0.9, maxX: 2.2, minY: 0, maxY: 3.0, minZ: -1.8, maxZ: -0.4 }],
      }
    : isWatchmaker
    ? {
        id: "world_25d_taller_relojero_cumbre",
        type: "world",
        lane: "illustrated_25d",
        theme: "watchmaker_workshop",
        altTheme: "mountain_sunset_summit",
        name: "Taller de relojería y cumbre al atardecer",
        tags: ["relojero", "taller", "montana", "atardecer", "bronce", "emocional"],
        era: "timeless_craft",
        style: "illustrated_25d",
        hasSeat: true,
        lightingMood: isNightContinuation ? "candlelight_night" : "warm_sunset",
        palette: isNightContinuation
          ? { bg60: "#171429", mid30: "#3B2820", accent10: "#FBBF24", skyTop: "#0B0E1E", skyHorizon: "#7C2D12", fog: "#1E1B33" }
          : { bg60: "#2D1E3E", mid30: "#4A2E22", accent10: "#F59E0B", skyTop: "#1F1638", skyHorizon: "#F97316", fog: "#6D3B47" },
        colliders: [{ id: "workbench", minX: -1.4, maxX: 1.4, minY: 0, maxY: 0.9, minZ: -0.6, maxZ: 0.6 }],
      }
    : isFantasy
      ? {
          id: "world_25d_templo_ciudad_perdida",
          type: "world",
          lane: "illustrated_25d",
          theme: "lost_city_temple",
          altTheme: "mystical_sanctum",
          name: "Templo de Ciudad Perdida y santuario turquesa",
          tags: ["fantasia", "ciudad perdida", "templo", "escaleras", "sello", "turquesa"],
          era: "mythic_ancient",
          style: "illustrated_25d",
          hasSeat: false,
          lightingMood: isNightContinuation ? "storm_night" : "golden_mystic",
          palette: { bg60: "#0F2938", mid30: "#3B372F", accent10: "#2DD4BF", skyTop: "#081C2E", skyHorizon: "#F59E0B", fog: "#155E75" },
          colliders: [{ id: "temple_stairs", minX: -2.0, maxX: 2.0, minY: 0, maxY: 2.0, minZ: -2.0, maxZ: -0.5 }],
        }
      : {
          id: `world_25d_${theme}`,
          type: "world",
          lane: "illustrated_25d",
          theme,
          altTheme: theme,
          name: "Escenario ilustrado cinematográfico",
          tags: [theme, genre, "ilustrado"],
          era: "contemporary",
          style: "illustrated_25d",
          hasSeat: false,
          lightingMood: isNightContinuation ? "candlelight_night" : "dramatic",
          palette: { bg60: "#0F172A", mid30: "#334155", accent10: "#38BDF8", skyTop: "#020617", skyHorizon: "#0EA5E9", fog: "#1E293B" },
          colliders: [],
        };

  const charBlueprint = isCoastal
    ? {
        id: "char_25d_ingeniero_faro",
        type: "character",
        lane: "illustrated_25d",
        species: "human",
        archetype: "coastal_engineer",
        name: "Ingeniero óptico Fresnel",
        tags: ["faro", "fresnel", "ingeniero", "mar", "lentes", "optica"],
        era: "maritime_1822",
        style: "illustrated_25d",
        skinTone: "#E6BC98",
        hairColor: "#2C1D14",
        accessories: ["glasses", "maritime_coat"],
        palette: { bg60: "#0B1E38", mid30: "#1E3A5F", accent10: "#FBBF24" },
        colliders: [{ id: "char_box", minX: -0.4, maxX: 0.4, minY: 0, maxY: 1.8, minZ: -0.4, maxZ: 0.4 }],
      }
    : isWatchmaker
    ? {
        id: "char_25d_maestro_relojero",
        type: "character",
        lane: "illustrated_25d",
        species: "human",
        archetype: "elder_watchmaker",
        name: "Maestro relojero Mateo",
        tags: ["relojero", "artesano", "emocional", "lentes", "montana"],
        era: "timeless_craft",
        style: "illustrated_25d",
        skinTone: "#E0B38A",
        hairColor: "#E2E8F0",
        accessories: ["glasses", "leather_apron"],
        palette: { bg60: "#2D1E3E", mid30: "#78350F", accent10: "#F59E0B" },
        colliders: [{ id: "char_box", minX: -0.4, maxX: 0.4, minY: 0, maxY: 1.8, minZ: -0.4, maxZ: 0.4 }],
      }
    : isFantasy
      ? {
          id: "char_25d_explorador_santuario",
          type: "character",
          lane: "illustrated_25d",
          species: "human",
          archetype: "fantasy_explorer",
          name: "Explorador del Santuario",
          tags: ["fantasia", "explorador", "ciudad perdida", "templo"],
          era: "mythic_ancient",
          style: "illustrated_25d",
          skinTone: "#DEB089",
          hairColor: "#1E293B",
          accessories: ["leather_satchel", "teal_cloak"],
          palette: { bg60: "#0F2938", mid30: "#0E7490", accent10: "#2DD4BF" },
          colliders: [{ id: "char_box", minX: -0.4, maxX: 0.4, minY: 0, maxY: 1.8, minZ: -0.4, maxZ: 0.4 }],
        }
      : {
          id: `char_25d_${theme}`,
          type: "character",
          lane: "illustrated_25d",
          species: "human",
          archetype: "universal_illustrated_character",
          name: "Protagonista ilustrado",
          tags: [theme, genre],
          era: "contemporary",
          style: "illustrated_25d",
          skinTone: "#DEB089",
          hairColor: "#1F2937",
          accessories: ["coat"],
          palette: worldBlueprint.palette,
          colliders: [{ id: "char_box", minX: -0.4, maxX: 0.4, minY: 0, maxY: 1.8, minZ: -0.4, maxZ: 0.4 }],
        };

  const propBlueprint = isCoastal
    ? {
        id: "prop_25d_lente_fresnel",
        type: "prop_subject",
        lane: "illustrated_25d",
        kind: "fresnel_lens_optics",
        name: "Lente escalonada de Fresnel",
        tags: ["fresnel", "lente", "faro", "anillos", "haz", "optica"],
        era: "maritime_1822",
        style: "illustrated_25d",
        palette: worldBlueprint.palette,
        colliders: [{ id: "lens_box", minX: -0.6, maxX: 0.6, minY: 0, maxY: 1.4, minZ: -0.4, maxZ: 0.4 }],
      }
    : isWatchmaker
    ? {
        id: isNightContinuation ? "prop_25d_lampara_vela_calida" : "prop_25d_reloj_bronce_engranajes",
        type: "prop_subject",
        lane: "illustrated_25d",
        kind: isNightContinuation ? "warm_candle_lamp" : "antique_pocket_watch",
        name: isNightContinuation ? "Lámpara de vela y carta" : "Reloj antiguo de bronce con engranajes",
        tags: isNightContinuation ? ["relojero", "vela", "noche", "emocional"] : ["reloj", "bronce", "engranajes", "relojero", "emocional"],
        era: "timeless_craft",
        style: "illustrated_25d",
        palette: worldBlueprint.palette,
        colliders: [{ id: "prop_box", minX: -0.5, maxX: 0.5, minY: 0, maxY: 0.8, minZ: -0.5, maxZ: 0.5 }],
      }
    : isFantasy
      ? {
          id: "prop_25d_sello_piedra_turquesa",
          type: "prop_subject",
          lane: "illustrated_25d",
          kind: "turquoise_stone_seal",
          name: "Sello circular de piedra turquesa",
          tags: ["sello", "turquesa", "templo", "ciudad perdida", "fantasia"],
          era: "mythic_ancient",
          style: "illustrated_25d",
          palette: worldBlueprint.palette,
          colliders: [{ id: "seal_box", minX: -0.8, maxX: 0.8, minY: 0, maxY: 1.6, minZ: -0.3, maxZ: 0.3 }],
        }
      : {
          id: `prop_25d_${theme}`,
          type: "prop_subject",
          lane: "illustrated_25d",
          kind: "ancient_relic",
          name: "Reliquia principal",
          tags: [theme, genre],
          era: "contemporary",
          style: "illustrated_25d",
          palette: worldBlueprint.palette,
          colliders: [],
        };

  const companionBlueprint = isFantasy
    ? {
        id: "char_25d_criatura_alada_santuario",
        type: "character",
        lane: "illustrated_25d",
        species: "creature",
        archetype: "winged_mystic_creature",
        name: "Espíritu alado del santuario",
        tags: ["criatura alada", "fantasia", "ciudad perdida", "turquesa"],
        era: "mythic_ancient",
        style: "illustrated_25d",
        accessories: ["luminous_wings"],
        palette: { bg60: "#0F2938", mid30: "#155E75", accent10: "#5EEAD4" },
        colliders: [],
      }
    : null;

  const worldRes = resolveIllustratedSlot({
    type: "world",
    id: worldBlueprint.id,
    name: worldBlueprint.name,
    tags: worldBlueprint.tags,
    era: worldBlueprint.era,
    style: "illustrated_25d",
    topic,
    blueprint: worldBlueprint,
    svgMarkup: buildWorldSvgPreview(worldBlueprint),
    projectSlug: slug,
    libraryRoot,
    explicitReuseId: reuseAssets.world || null,
    requiredTheme: worldBlueprint.theme || null,
  });

  const charRes = resolveIllustratedSlot({
    type: "character",
    id: charBlueprint.id,
    name: charBlueprint.name,
    tags: charBlueprint.tags,
    era: charBlueprint.era,
    style: "illustrated_25d",
    topic,
    blueprint: charBlueprint,
    svgMarkup: buildCharacterSvgPreview(charBlueprint),
    projectSlug: slug,
    libraryRoot,
    explicitReuseId: reuseAssets.character || null,
    requiredSpecies: charBlueprint.species || "human",
    requiredArchetype: charBlueprint.archetype || null,
  });

  const propRes = resolveIllustratedSlot({
    type: "prop_subject",
    id: propBlueprint.id,
    name: propBlueprint.name,
    tags: propBlueprint.tags,
    era: propBlueprint.era,
    style: "illustrated_25d",
    topic,
    blueprint: propBlueprint,
    svgMarkup: buildPropSvgPreview(propBlueprint),
    projectSlug: slug,
    libraryRoot,
    explicitReuseId: reuseAssets.prop || null,
    requiredKind: propBlueprint.kind || null,
  });

  const items = [
    { role: "world", assetId: worldRes.entry.id, type: "world", action: worldRes.action, reused: worldRes.reused, usageCount: worldRes.entry.usageCount, score: worldRes.score, blueprintPath: worldRes.entry.blueprintPath, thumbnailPath: worldRes.entry.thumbnailPath, svgPath: worldRes.entry.svgPath },
    { role: "character", assetId: charRes.entry.id, type: "character", action: charRes.action, reused: charRes.reused, usageCount: charRes.entry.usageCount, score: charRes.score, blueprintPath: charRes.entry.blueprintPath, thumbnailPath: charRes.entry.thumbnailPath, svgPath: charRes.entry.svgPath },
    { role: "prop_subject", assetId: propRes.entry.id, type: "prop_subject", action: propRes.action, reused: propRes.reused, usageCount: propRes.entry.usageCount, score: propRes.score, blueprintPath: propRes.entry.blueprintPath, thumbnailPath: propRes.entry.thumbnailPath, svgPath: propRes.entry.svgPath },
  ];

  let companionOut = null;
  if (companionBlueprint) {
    const compRes = resolveIllustratedSlot({
      type: "character",
      id: companionBlueprint.id,
      name: companionBlueprint.name,
      tags: companionBlueprint.tags,
      era: companionBlueprint.era,
      style: "illustrated_25d",
      topic,
      blueprint: companionBlueprint,
      svgMarkup: buildCharacterSvgPreview(companionBlueprint),
      projectSlug: slug,
      libraryRoot,
      requiredSpecies: companionBlueprint.species || "creature",
      requiredArchetype: companionBlueprint.archetype || null,
    });
    items.push({ role: "companion", assetId: compRes.entry.id, type: "character", action: compRes.action, reused: compRes.reused, usageCount: compRes.entry.usageCount, score: compRes.score, blueprintPath: compRes.entry.blueprintPath, thumbnailPath: compRes.entry.thumbnailPath, svgPath: compRes.entry.svgPath });
    companionOut = compRes.blueprint;
  }

  const report = {
    version: "illustrated-asset-report-10.1",
    lane: "illustrated_25d",
    slug,
    theme,
    isNightContinuation,
    reusedCount: items.filter((i) => i.reused).length,
    createdCount: items.filter((i) => !i.reused).length,
    assets: items,
    worldBlueprint: worldRes.blueprint,
    characterBlueprint: charRes.blueprint,
    companionBlueprint: companionOut,
    propBlueprint: propRes.blueprint,
    recordedAt: new Date().toISOString(),
  };

  if (projectDir) {
    fs.mkdirSync(projectDir, { recursive: true });
    fs.writeFileSync(path.join(projectDir, "asset_usage_report.json"), JSON.stringify(report, null, 2), "utf8");
  }
  return report;
}
