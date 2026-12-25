/**
 * Creative Intelligence Engine — IAVideo Platform 4.0 (Costo $0).
 * Genera creative_brief.json antes de guionizar/producir, definiendo dirección artística
 * diferenciada por categoría (sin aplicar el mismo estilo visual a todos los videos).
 */

const CATEGORY_DIRECTION = {
  science: {
    visualStyle: "science_simulation",
    colorGrade: "science_cool",
    subtitleStyle: "neon_cyan",
    musicMood: "science_doc",
    ambient: "espacio",
    emotion: "asombro y curiosidad",
    mix: { worlds3d: 50, motionGraphics: 25, character: 20, broll: 5 },
    visualThesis: "Alternar simulaciones 3D limpias con cifras enormes comparables y pausas de revelación.",
  },
  mystery: {
    visualStyle: "documentary_3d",
    colorGrade: "noir_suspense",
    subtitleStyle: "cinematic_glow",
    musicMood: "suspense",
    ambient: "tormenta",
    emotion: "tensión y misterio",
    mix: { worlds3d: 45, character: 30, broll: 15, motionGraphics: 10 },
    visualThesis: "Atmósfera nocturna con haces de luz, niebla, grano sutil y silencios antes de cada pista.",
  },
  documentary: {
    visualStyle: "documentary_3d",
    colorGrade: "documentary_clean",
    subtitleStyle: "editorial_clean",
    musicMood: "cinematic",
    ambient: "espacio",
    emotion: "intriga intelectual",
    mix: { worlds3d: 40, broll: 25, motionGraphics: 25, character: 10 },
    visualThesis: "Ritmo pausado con contexto claro, comparaciones numéricas y transiciones suaves entre actos.",
  },
  history: {
    visualStyle: "animated_storytelling",
    colorGrade: "warm_story",
    subtitleStyle: "editorial_clean",
    musicMood: "emotional",
    ambient: "ciudad",
    emotion: "empatía e intriga",
    mix: { character: 40, worlds3d: 30, broll: 20, motionGraphics: 10 },
    visualThesis: "Protagonista consistente guiando el relato con líneas de tiempo y cambios de luz por época.",
  },
  educational: {
    visualStyle: "animated_storytelling",
    colorGrade: "warm_story",
    subtitleStyle: "minimalist",
    musicMood: "science_doc",
    ambient: "none",
    emotion: "claridad y sorpresa",
    mix: { character: 35, motionGraphics: 35, worlds3d: 25, broll: 5 },
    visualThesis: "Una idea visual por frase, sin ruido de fondo, cerrando con pregunta abierta.",
  },
  viral: {
    visualStyle: "motion_graphics",
    colorGrade: "cinematic_teal_orange",
    subtitleStyle: "viral_yellow",
    musicMood: "energetic",
    ambient: "none",
    emotion: "impacto inmediato",
    mix: { character: 35, worlds3d: 35, motionGraphics: 25, broll: 5 },
    visualThesis: "Gancho visual en frame 0, cortes enérgicos cada 2–3 s y datos en pantalla con máximo contraste.",
  },
};

export function normalizeCategory(rawCategory, topic = "") {
  const txt = `${rawCategory || ""} ${topic || ""}`.toLowerCase();
  if (/mister|suspens|faro|desapar|enigma|terror|flannan/.test(txt)) return "mystery";
  if (/documental|agujero|universo|origen|historia del|código/.test(txt) && String(rawCategory || "").toLowerCase().includes("doc")) {
    return "documentary";
  }
  if (/histori|1900|siglo|imperio|guerra|antiguo/.test(txt)) return "history";
  if (/educ|explic|aprende|cómo funciona/.test(txt)) return "educational";
  if (/viral|navidad|curios|retos|top/.test(txt)) return "viral";
  return "science";
}

export function buildCreativeBrief({
  slug,
  title,
  topic = "",
  format = "short",
  category = "",
  targetDurationSec = null,
  scriptText = "",
}) {
  const cat = normalizeCategory(category, `${title} ${topic}`);
  const dir = CATEGORY_DIRECTION[cat] || CATEGORY_DIRECTION.science;
  const wordCount = String(scriptText || "")
    .replace(/\[[^\]]+\]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  const estimatedSec =
    targetDurationSec ?? Math.max(30, Math.round(wordCount / 2.35));

  const narrativeArc =
    format === "long" || estimatedSec >= 135
      ? cat === "documentary"
        ? ["Contexto y pregunta", "Evidencia científica", "Explicación visual", "Recreación", "Síntesis y CTA"]
        : ["Planteamiento", "Detonante", "Escalada de tensión", "Clímax / giro", "Desenlace y pregunta"]
      : ["Gancho < 3 s", "Premisa / dato choque", "Desarrollo escalonado", "Giro / contraste", "Cierre + pregunta"];

  return {
    version: "4.0",
    slug,
    title,
    topic: topic || title,
    category: cat,
    format,
    targetDurationSec: estimatedSec,
    audience:
      cat === "documentary"
        ? "Audiencia curiosa de ciencia y cultura general (YouTube / Reels)"
        : cat === "mystery"
          ? "Fans de historias reales de suspenso y enigmas sin resolver"
          : "Público general de formato vertical curioso (TikTok / Shorts / Reels)",
    objective:
      cat === "mystery"
        ? "Sostener la tensión narrativa hasta el desenlace"
        : "Explicar una idea compleja en lenguaje visual inmediato y memorable",
    emotion: dir.emotion,
    dominantVisualStyle: dir.visualStyle,
    recommendedColorGrade: dir.colorGrade,
    recommendedSubtitleStyle: dir.subtitleStyle,
    recommendedMusicMood: dir.musicMood,
    recommendedAmbient: dir.ambient,
    visualMixPct: dir.mix,
    visualThesis: dir.visualThesis,
    narrativeArc,
    pacingPolicy:
      format === "long"
        ? "Respiración narrativa con cambios visuales cada 3–6 s y pausas dramáticas marcadas"
        : "Alto dinamismo con cambio visual cada 2–3 s y hook inmediato en frame 0",
    continuityAnchors: [
      "Paleta y color_grade consistentes por acto",
      "Protagonista con outfit/peinado fijo salvo cambio justificado",
      "Subtítulos en zona segura sin partir palabras largas",
      "Mínimo 3 variantes distintas de portada antes de publicar",
    ],
    createdAt: new Date().toISOString(),
  };
}
