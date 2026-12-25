/**
 * Núcleo determinista de Thumbnail & Cover Studio 4.0 (Costo $0).
 * 11 estilos visuales, 3 formatos con zonas seguras, generador de 3 variantes
 * distintas vinculadas a escenas reales y protección contra sobrescritura.
 */

export const THUMBNAIL_STYLE_IDS = [
  "cinematic",
  "mystery",
  "science",
  "documentary",
  "educational",
  "history",
  "viral",
  "minimalist",
  "realistic",
  "3d_illustration",
  "editorial",
];

export const STYLE_PRESETS = {
  cinematic: {
    id: "cinematic",
    label: "Cinemática",
    accentColor: "#F59E0B",
    textColor: "#FFFFFF",
    bgOverlay: "linear-gradient(180deg, rgba(2,6,23,0.18) 0%, rgba(2,6,23,0.82) 100%)",
    kickerBg: "rgba(245,158,11,0.92)",
    kickerText: "#0F172A",
    fontFamily: '"Inter", "Segoe UI", system-ui, sans-serif',
    shadow: "0 12px 36px rgba(0,0,0,0.88)",
    layout: "center_hero",
  },
  mystery: {
    id: "mystery",
    label: "Misterio y suspenso",
    accentColor: "#EF4444",
    textColor: "#F8FAFC",
    bgOverlay: "radial-gradient(circle at 55% 42%, rgba(239,68,68,0.12) 0%, rgba(2,6,23,0.92) 85%)",
    kickerBg: "#B91C1C",
    kickerText: "#FFFFFF",
    fontFamily: '"Inter", "Segoe UI", system-ui, sans-serif',
    shadow: "0 0 28px rgba(239,68,68,0.55), 0 12px 30px rgba(0,0,0,0.95)",
    layout: "bold_left",
  },
  science: {
    id: "science",
    label: "Ciencia y tecnología",
    accentColor: "#22D3EE",
    textColor: "#ECFEFF",
    bgOverlay: "linear-gradient(155deg, rgba(8,47,73,0.45) 0%, rgba(2,6,23,0.88) 100%)",
    kickerBg: "#06B6D4",
    kickerText: "#020617",
    fontFamily: '"Inter", "Segoe UI", system-ui, sans-serif',
    shadow: "0 0 24px rgba(34,211,238,0.5), 0 10px 30px rgba(0,0,0,0.9)",
    layout: "split_dramatic",
  },
  documentary: {
    id: "documentary",
    label: "Documental",
    accentColor: "#E2E8F0",
    textColor: "#FFFFFF",
    bgOverlay: "linear-gradient(180deg, rgba(15,23,42,0.1) 0%, rgba(2,6,23,0.86) 100%)",
    kickerBg: "rgba(15,23,42,0.92)",
    kickerText: "#FACC15",
    fontFamily: '"Georgia", "Inter", serif',
    shadow: "0 8px 26px rgba(0,0,0,0.9)",
    layout: "center_hero",
  },
  educational: {
    id: "educational",
    label: "Educativa",
    accentColor: "#3B82F6",
    textColor: "#FFFFFF",
    bgOverlay: "linear-gradient(160deg, rgba(29,78,216,0.22) 0%, rgba(15,23,42,0.84) 100%)",
    kickerBg: "#2563EB",
    kickerText: "#FFFFFF",
    fontFamily: '"Inter", "Segoe UI", system-ui, sans-serif',
    shadow: "0 10px 26px rgba(0,0,0,0.82)",
    layout: "bold_left",
  },
  history: {
    id: "history",
    label: "Historia",
    accentColor: "#D97706",
    textColor: "#FEF3C7",
    bgOverlay: "linear-gradient(180deg, rgba(120,53,15,0.22) 0%, rgba(28,25,23,0.9) 100%)",
    kickerBg: "#B45309",
    kickerText: "#FFFBEB",
    fontFamily: '"Georgia", "Times New Roman", serif',
    shadow: "0 10px 28px rgba(0,0,0,0.92)",
    layout: "center_hero",
  },
  viral: {
    id: "viral",
    label: "Viral / alto impacto",
    accentColor: "#FACC15",
    textColor: "#FFFFFF",
    bgOverlay: "linear-gradient(180deg, rgba(2,6,23,0.12) 0%, rgba(2,6,23,0.72) 100%)",
    kickerBg: "#FACC15",
    kickerText: "#0F172A",
    fontFamily: '"Inter", "Segoe UI", system-ui, sans-serif',
    shadow: "-6px -6px 0 #020617, 6px -6px 0 #020617, -6px 6px 0 #020617, 6px 6px 0 #020617, 0 12px 30px rgba(0,0,0,0.9)",
    layout: "center_hero",
  },
  minimalist: {
    id: "minimalist",
    label: "Minimalista",
    accentColor: "#F8FAFC",
    textColor: "#F8FAFC",
    bgOverlay: "linear-gradient(180deg, rgba(2,6,23,0.38) 0%, rgba(2,6,23,0.72) 100%)",
    kickerBg: "rgba(255,255,255,0.18)",
    kickerText: "#FFFFFF",
    fontFamily: '"Inter", "Segoe UI", system-ui, sans-serif',
    shadow: "0 6px 18px rgba(0,0,0,0.75)",
    layout: "bold_left",
  },
  realistic: {
    id: "realistic",
    label: "Realista",
    accentColor: "#38BDF8",
    textColor: "#FFFFFF",
    bgOverlay: "linear-gradient(180deg, rgba(0,0,0,0.08) 0%, rgba(0,0,0,0.78) 100%)",
    kickerBg: "rgba(15,23,42,0.88)",
    kickerText: "#38BDF8",
    fontFamily: '"Inter", "Segoe UI", system-ui, sans-serif',
    shadow: "0 10px 30px rgba(0,0,0,0.92)",
    layout: "split_dramatic",
  },
  "3d_illustration": {
    id: "3d_illustration",
    label: "Ilustración 3D",
    accentColor: "#A855F7",
    textColor: "#FFFFFF",
    bgOverlay: "radial-gradient(circle at 50% 40%, rgba(168,85,247,0.18) 0%, rgba(2,6,23,0.84) 90%)",
    kickerBg: "#9333EA",
    kickerText: "#FFFFFF",
    fontFamily: '"Inter", "Segoe UI", system-ui, sans-serif',
    shadow: "0 0 28px rgba(168,85,247,0.52), 0 10px 26px rgba(0,0,0,0.9)",
    layout: "center_hero",
  },
  editorial: {
    id: "editorial",
    label: "Fotografía editorial",
    accentColor: "#FB923C",
    textColor: "#FFF7ED",
    bgOverlay: "linear-gradient(180deg, rgba(15,23,42,0.18) 0%, rgba(15,23,42,0.88) 100%)",
    kickerBg: "#EA580C",
    kickerText: "#FFFFFF",
    fontFamily: '"Georgia", "Inter", serif',
    shadow: "0 10px 24px rgba(0,0,0,0.88)",
    layout: "bold_left",
  },
};

export const FORMAT_PRESETS = {
  "1280x720": {
    id: "1280x720",
    label: "YouTube (1280×720)",
    compositionId: "ThumbnailYouTube",
    width: 1280,
    height: 720,
    safeMarginX: 64,
    safeMarginY: 48,
    headlineSize: 82,
    kickerSize: 28,
  },
  "1080x1920": {
    id: "1080x1920",
    label: "Shorts / Reels / TikTok (1080×1920)",
    compositionId: "ThumbnailVertical",
    width: 1080,
    height: 1920,
    safeMarginX: 72,
    safeMarginY: 220,
    headlineSize: 104,
    kickerSize: 36,
  },
  "1080x1080": {
    id: "1080x1080",
    label: "Instagram Cuadrado (1080×1080)",
    compositionId: "ThumbnailSquare",
    width: 1080,
    height: 1080,
    safeMarginX: 72,
    safeMarginY: 72,
    headlineSize: 88,
    kickerSize: 30,
  },
};

const DANGLING_WORDS = new Set([
  "de", "del", "la", "las", "el", "los", "un", "una", "y", "o", "en", "a", "al",
  "por", "para", "con", "sin", "sobre", "si", "que", "qué", "como", "más", "tu",
]);

export function shortenHeadline(rawTitle, maxWords = 5) {
  const cleaned = String(rawTitle || "")
    .replace(/[—–]/g, " ")
    .replace(/\([^)]*\)/g, "")
    .replace(/\s+/g, " ")
    .trim();
  const hasQuestion = cleaned.includes("¿") || cleaned.includes("?");
  const words = cleaned.split(" ").filter(Boolean);
  if (words.length === 0) return "DESCUBRE LA VERDAD";
  let sliced = words.slice(0, maxWords);
  while (sliced.length > 2 && DANGLING_WORDS.has(sliced[sliced.length - 1].toLowerCase().replace(/[¿?¡!,.:;]/g, ""))) {
    sliced = sliced.slice(0, -1);
  }
  let result = sliced.join(" ").replace(/[,:;]+$/, "").toUpperCase();
  if (hasQuestion && result.includes("¿") && !result.includes("?")) {
    result = `${result}?`;
  }
  return result;
}

function pickDistinctScenes(scenes) {
  const list = Array.isArray(scenes) ? scenes : [];
  if (list.length === 0) {
    return [
      { idx: 0, backgroundId: "sim_earth_3d_orbit", showCharacter: true },
      { idx: 0, backgroundId: "sim_earth_brake_shockwave", showCharacter: false },
      { idx: 0, backgroundId: "sim_black_hole_3d", showCharacter: true },
    ];
  }
  const scored = list.map((s, i) => ({
    idx: i,
    backgroundId: s.background_id || "sim_earth_3d_orbit",
    showCharacter: Array.isArray(s.characters_json) && s.characters_json.length > 0,
    isSim: String(s.background_id || "").startsWith("sim_"),
    hasBanner: Boolean(s.banner_text),
  }));
  const first = scored.find((s) => s.isSim && s.hasBanner) ?? scored[0];
  const second =
    scored.find((s) => s.backgroundId !== first.backgroundId && s.isSim) ??
    scored[Math.min(scored.length - 1, Math.floor(scored.length / 2))];
  const third =
    scored.find(
      (s) =>
        s.backgroundId !== first.backgroundId &&
        s.backgroundId !== second.backgroundId
    ) ?? scored[scored.length - 1];
  return [first, second, third];
}

function stylesForCategory(category) {
  const c = String(category || "").toLowerCase();
  if (c.includes("mister") || c.includes("suspens")) {
    return ["mystery", "cinematic", "editorial"];
  }
  if (c.includes("doc")) {
    return ["documentary", "science", "viral"];
  }
  if (c.includes("hist")) {
    return ["history", "editorial", "viral"];
  }
  if (c.includes("educ")) {
    return ["educational", "viral", "minimalist"];
  }
  return ["viral", "science", "cinematic"];
}

export function proposeThumbnailVariants({
  slug,
  title,
  topic = "",
  scenes = [],
  category = "science",
  format = "1080x1920",
}) {
  const safeFormat = FORMAT_PRESETS[format] ? format : "1080x1920";
  const [styleA, styleB, styleC] = stylesForCategory(category);
  const picked = pickDistinctScenes(scenes);
  const shortMain = shortenHeadline(title, 5);
  const bannerList = scenes.map((s) => s?.banner_text).filter(Boolean);
  const bannerHint = bannerList[0] ?? null;
  const secondBanner = bannerList.find((b) => b !== bannerHint && !/stickman/i.test(b)) ?? null;
  const altSource = secondBanner || (!/^short\b|^historia\b|^documental\b|^explainer\b/i.test(String(topic || "").trim()) ? topic : title);
  const shortAlt = shortenHeadline(altSource, 4);
  const now = new Date().toISOString();

  const specs = [
    {
      id: "var-1",
      label: `Propuesta A · ${STYLE_PRESETS[styleA].label}`,
      style: styleA,
      layout: "center_hero",
      headline: shortMain,
      kicker: bannerHint ? shortenHeadline(bannerHint, 3) : "NO TE LO ESPERAS",
      textX: 50,
      textY: safeFormat === "1280x720" ? 54 : 24,
      scene: picked[0],
      showChar: picked[0].showCharacter,
      brief: "Gancho visual directo de alto contraste con foco en la escena más fuerte.",
    },
    {
      id: "var-2",
      label: `Propuesta B · ${STYLE_PRESETS[styleB].label}`,
      style: styleB,
      layout: "bold_left",
      headline: bannerHint ? shortenHeadline(bannerHint, 4) : shortAlt,
      kicker: "ANÁLISIS VISUAL",
      textX: safeFormat === "1280x720" ? 30 : 50,
      textY: safeFormat === "1280x720" ? 50 : 28,
      scene: picked[1],
      showChar: false,
      brief: "Enfoque limpio en el mundo 3D/fenómeno central sin competir con texto excesivo.",
    },
    {
      id: "var-3",
      label: `Propuesta C · ${STYLE_PRESETS[styleC].label}`,
      style: styleC,
      layout: "split_dramatic",
      headline: shortAlt,
      kicker: "STICKMAN EXPLICA",
      textX: 50,
      textY: safeFormat === "1280x720" ? 66 : 72,
      scene: picked[2],
      showChar: true,
      brief: "Contraste editorial con identidad de canal y composición diferenciada para A/B.",
    },
  ];

  const variants = specs.map((sp, i) => {
    const preset = STYLE_PRESETS[sp.style];
    return {
      id: sp.id,
      label: sp.label,
      style: sp.style,
      format: safeFormat,
      layout: sp.layout,
      headline: sp.headline,
      kicker: sp.kicker,
      accentColor: preset.accentColor,
      textColor: preset.textColor,
      shadowStrength: 1,
      textX: sp.textX,
      textY: sp.textY,
      textScale: 1,
      sceneIndex: sp.scene.idx,
      backgroundId: sp.scene.backgroundId,
      showCharacter: sp.showChar,
      showLogo: true,
      customImageUrl: null,
      brief: sp.brief,
      imagePath: `/proyectos/${slug}/thumbnails/${sp.id}.png`,
      cloudUrl: null,
      isFavorite: i === 0,
      createdAt: now,
      status: "draft",
    };
  });

  return {
    activeVariantId: "var-1",
    lockedFavoriteId: null,
    variants,
    history: [
      { at: now, action: "generated", variantId: "var-1", note: "3 propuestas iniciales 4.0" },
    ],
    updatedAt: now,
  };
}

export function applyThumbnailSelection(state, variantId, { confirmOverwrite = false } = {}) {
  if (!state || !Array.isArray(state.variants)) {
    throw new Error("Estado de Thumbnail Studio inválido.");
  }
  const target = state.variants.find((v) => v.id === variantId);
  if (!target) {
    throw new Error(`No existe la variante '${variantId}'.`);
  }
  if (
    state.lockedFavoriteId &&
    state.lockedFavoriteId !== variantId &&
    !confirmOverwrite
  ) {
    return {
      ok: false,
      requiresConfirmation: true,
      message: `La portada '${state.lockedFavoriteId}' está fijada como favorita. Confirma para reemplazarla.`,
    };
  }
  const now = new Date().toISOString();
  return {
    ok: true,
    requiresConfirmation: false,
    state: {
      ...state,
      activeVariantId: variantId,
      lockedFavoriteId: variantId,
      variants: state.variants.map((v) => ({ ...v, isFavorite: v.id === variantId })),
      history: [
        ...(state.history || []).slice(-19),
        { at: now, action: "selected", variantId, note: "Portada principal fijada" },
      ],
      updatedAt: now,
    },
  };
}
