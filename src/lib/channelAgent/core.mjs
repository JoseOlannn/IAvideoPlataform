/**
 * IAvideoPlataform — Módulo "Agente Canal" (Flujo propio en 5 pasos, $0.00).
 * Sin APIs pagadas, sin scraping automático, sin Keyframes externo.
 * Animación: Remotion local. Publicación: manual/autorizada por video.
 */

export const CHANNEL_AGENT_NICHES = [
  { id: "stickman", label: "Stickman" },
  { id: "que_pasaria_si", label: "¿Qué pasaría si...?" },
  { id: "misterio", label: "Misterio" },
  { id: "dato_animal", label: "Dato animal" },
];

export const STEP_KEYS = {
  1: "winning_ideas",
  2: "script_5_hooks",
  3: "title_thumbnail",
  4: "where_to_cut",
  5: "retention_csv",
};

export const MAX_SCRIPT_DURATION_SEC = 179; // 2:59 estricto

const SPANISH_ORPHAN_WORDS = new Set([
  "de", "del", "la", "el", "los", "las", "un", "una", "unos", "unas",
  "en", "por", "para", "con", "sin", "sobre", "entre", "a", "al", "y", "o", "que", "qué",
]);

const BANNED_THUMB_PHRASES = new Set([
  "DATO CLAVE",
  "NO LO CREERAS",
  "MIRA ESTO",
  "INFO",
  "HECHO",
]);

const NICHE_PALETTES = {
  stickman: { bg60: "#0f172a", mid30: "#1e293b", accent10: "#facc15", text: "#f8fafc" },
  que_pasaria_si: { bg60: "#0b132b", mid30: "#1c2541", accent10: "#ff6b35", text: "#f8fafc" },
  misterio: { bg60: "#090b12", mid30: "#1b2236", accent10: "#38bdf8", text: "#f1f5f9" },
  dato_animal: { bg60: "#0d1f18", mid30: "#163a2c", accent10: "#fbbf24", text: "#f8fafc" },
};

function normText(raw) {
  return String(raw || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

export function formatTimecode(sec) {
  const s = Math.max(0, Number(sec) || 0);
  const mins = Math.floor(s / 60);
  const rem = s - mins * 60;
  const whole = Math.floor(rem);
  const tenths = Math.floor((rem - whole) * 10);
  return `${String(mins).padStart(2, "0")}:${String(whole).padStart(2, "0")}.${tenths}`;
}

export function parseReportedViews(raw) {
  if (raw === null || raw === undefined) return null;
  const str = String(raw).trim();
  if (!str) return null;
  const clean = str
    .toLowerCase()
    .replace(/vistas?|views?|visualizaciones?/g, "")
    .replace(/\s+/g, "")
    .trim();
  const suffixMatch = clean.match(/^([0-9]+(?:[.,][0-9]+)?)([kmb]|mil|millon|millones)?$/i);
  if (!suffixMatch) return null;
  let numStr = suffixMatch[1];
  const suffix = (suffixMatch[2] || "").toLowerCase();
  if (suffix) {
    numStr = numStr.replace(",", ".");
  } else if (/^\d{1,3}([.,]\d{3})+$/.test(numStr)) {
    numStr = numStr.replace(/[.,]/g, "");
  } else {
    numStr = numStr.replace(",", ".");
  }
  const n = Number(numStr);
  if (!Number.isFinite(n) || n < 0) return null;
  let mult = 1;
  if (suffix === "k" || suffix === "mil") mult = 1_000;
  else if (suffix === "m" || suffix === "millon" || suffix === "millones") mult = 1_000_000;
  else if (suffix === "b") mult = 1_000_000_000;
  return Math.round(n * mult);
}

function isUrlLike(str) {
  return /^https?:\/\//i.test(String(str || "").trim());
}

function deriveTitleFromUrl(urlStr) {
  try {
    const u = new URL(urlStr);
    const tail = u.pathname
      .split("/")
      .filter(Boolean)
      .pop() || u.hostname;
    const decoded = decodeURIComponent(tail)
      .replace(/[-_]+/g, " ")
      .replace(/\b(watch|shorts|reel|video)\b/gi, "")
      .trim();
    return decoded || urlStr;
  } catch {
    return urlStr;
  }
}

function extractWhyItWorked(text, niche, views) {
  const t = normText(text);
  const reasons = [];
  if (/\by si\b|que pasaria|dejara de|sin /.test(t)) {
    reasons.push("premisa contraintuitiva '¿Y si...?' con consecuencia inmediata");
  }
  if (/\d+/.test(text)) {
    reasons.push("cifra concreta que ancla credibilidad y escala visual");
  }
  if (/misterio|desaparec|secreto|nunca|silencio|faro|puerta cerrada|nadie sabe/.test(t)) {
    reasons.push("bucle abierto de misterio que obliga a esperar el desenlace");
  }
  if (/animal|gato|tiburon|hormiga|pulpo|perro|ballena|pajaro|abeja/.test(t)) {
    reasons.push("sujeto animal visualizable al instante en los primeros 2 s");
  }
  if (/stickman|explica|animad|dibuja/.test(t) || niche === "stickman") {
    reasons.push("claridad visual tipo stickman fácil de entender en móvil sin audio");
  }
  if (/peor|error|imposible|prohibid|fatal|peligro|salva/.test(t)) {
    reasons.push("tensión directa / apuesta alta desde la primera frase");
  }
  if (views !== null && views >= 100_000) {
    reasons.push("validado por alto volumen de vistas reportadas manualmente");
  }
  if (reasons.length === 0) {
    reasons.push("título directo con conflicto claro y promesa rápida para Shorts");
  }
  return reasons.slice(0, 2).join(" + ") + ".";
}

function extractCompactHook(title) {
  const clean = String(title || "")
    .replace(/\s+/g, " ")
    .replace(/^[•\-*\d.)]+\s*/, "")
    .trim();
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length <= 10) return clean;
  return `${words.slice(0, 9).join(" ")}...`;
}

function sanitizeTopic(title) {
  return String(title || "")
    .replace(/[¿?¡!]+/g, "")
    .replace(/^[•\-*\d.)]+\s*/, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 110);
}

/**
 * Paso 1: Ideas ganadoras (entrada manual de 5-10 links/títulos; cero scraping).
 * @param {{ rawInput?: string, items?: Array<Record<string, any>> | null, niche?: string }} [params]
 */
export function analyzeWinningIdeas({ rawInput = "", items = null, niche = "que_pasaria_si" } = {}) {
  const validNiche = CHANNEL_AGENT_NICHES.some((n) => n.id === niche) ? niche : "que_pasaria_si";
  const parsedEntries = [];

  if (Array.isArray(items) && items.length > 0) {
    for (const it of items) {
      if (!it || typeof it !== "object") continue;
      const rawTitle = String(it.raw_title || it.title || "").trim();
      const sourceUrl = it.source_url ? String(it.source_url).trim() : null;
      const views = parseReportedViews(it.views_reported ?? it.views);
      if (rawTitle || sourceUrl) {
        parsedEntries.push({
          rawTitle: rawTitle || deriveTitleFromUrl(sourceUrl),
          sourceUrl: sourceUrl && isUrlLike(sourceUrl) ? sourceUrl : null,
          views,
        });
      }
    }
  } else {
    const lines = String(rawInput || "")
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    for (const line of lines) {
      const cleaned = line.replace(/^[•\-*\d.)]+\s+/, "").trim();
      const parts = cleaned.split(/\s*[|;\t]\s*/).map((p) => p.trim()).filter(Boolean);
      let sourceUrl = null;
      let rawTitle = "";
      let views = null;
      for (const p of parts) {
        if (!sourceUrl && isUrlLike(p)) {
          sourceUrl = p;
        } else if (views === null && /^\d[\d.,]*\s*([kmb]|mil|millon(?:es)?|vistas?|views?)?$/i.test(p)) {
          views = parseReportedViews(p);
        } else if (!rawTitle) {
          rawTitle = p;
        } else if (views === null) {
          const maybeViews = parseReportedViews(p);
          if (maybeViews !== null) views = maybeViews;
          else rawTitle = `${rawTitle} — ${p}`;
        }
      }
      if (!rawTitle && sourceUrl) rawTitle = deriveTitleFromUrl(sourceUrl);
      if (!rawTitle) continue;
      parsedEntries.push({ rawTitle, sourceUrl, views });
    }
  }

  const capped = parsedEntries.slice(0, 12);
  const rows = capped.map((entry, idx) => ({
    index: idx + 1,
    niche: validNiche,
    source_url: entry.sourceUrl,
    raw_title: entry.rawTitle,
    topic: sanitizeTopic(entry.rawTitle),
    extracted_hook: extractCompactHook(entry.rawTitle),
    views_reported: entry.views,
    why_it_worked: extractWhyItWorked(entry.rawTitle, validNiche, entry.views),
  }));

  return {
    niche: validNiche,
    totalEntries: rows.length,
    scrapingUsed: false,
    rows,
  };
}

function stripScriptTags(text) {
  return String(text || "")
    .replace(/\[[A-ZÁÉÍÓÚÑ_]+(?::[^\]]*)?\]/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function countWords(text) {
  return stripScriptTags(text).split(/\s+/).filter(Boolean).length;
}

function estimateSeconds(words, wps = 2.65) {
  return Number((Math.max(0, words) / wps).toFixed(1));
}

function defaultTomorrowTopic(topic, niche) {
  if (niche === "misterio") return "el segundo caso que los archivos nunca pudieron cerrar";
  if (niche === "dato_animal") return "el animal que rompe las leyes de la gravedad al caer";
  if (niche === "stickman") return "qué le pasa a tu cuerpo en 24 horas sin dormir";
  return `qué pasaría si ${normText(topic).slice(0, 42) || "esto"} ocurriera al doble de escala`;
}

/**
 * Paso 2: 5 ganchos de ~2 segundos + guion 45-90s (máx 2:59 = 179s) + cierre follow + mañana.
 */
export function generateScriptWithFiveHooks({
  topic = "",
  niche = "que_pasaria_si",
  selectedHookIndex = 0,
  targetDurationSec = 60,
  tomorrowTopic = "",
  existingScript = "",
} = {}) {
  const validNiche = CHANNEL_AGENT_NICHES.some((n) => n.id === niche) ? niche : "que_pasaria_si";
  const cleanTopic = sanitizeTopic(topic || "un fenómeno imposible") || "un fenómeno imposible";
  const clampedDur = Math.max(45, Math.min(MAX_SCRIPT_DURATION_SEC, Math.round(Number(targetDurationSec) || 60)));
  const shortTopic = cleanTopic.split(/\s+/).slice(0, 6).join(" ");
  const subjectCore = cleanTopic
    .replace(/^(?:y si|que pasaria si|qué pasaría si|si)\s+/i, "")
    .replace(/^(?:no hubiera|desapareciera|no existiera)\s+/i, "la ")
    .split(/\s+/)
    .slice(0, 4)
    .join(" ")
    .trim() || "esto";

  const rawHooks = [
    {
      angle: "choque",
      angleLabel: "Choque",
      text: `${shortTopic}: fallaría en 3 segundos.`,
    },
    {
      angle: "contradiccion",
      angleLabel: "Contradicción",
      text: `Lo que crees de ${subjectCore} está al revés.`,
    },
    {
      angle: "misterio",
      angleLabel: "Misterio",
      text: `Nadie vio venir esto con ${subjectCore}.`,
    },
    {
      angle: "consecuencia",
      angleLabel: "Consecuencia",
      text: `Sin este detalle, todo se detiene al instante.`,
    },
    {
      angle: "pregunta_directa",
      angleLabel: "Pregunta",
      text: `¿Y si ${subjectCore.toLowerCase()} fallara hoy mismo?`,
    },
  ];

  const hooks = rawHooks.map((h, index) => {
    const words = countWords(h.text);
    const estSeconds = Number(Math.max(1.7, Math.min(2.4, words / 3.4)).toFixed(1));
    return { index, ...h, wordCount: words, estSeconds };
  });

  const safeIdx = Math.max(0, Math.min(hooks.length - 1, Number(selectedHookIndex) || 0));
  const chosenHook = hooks[safeIdx].text;
  const tomorrow = String(tomorrowTopic || "").trim() || defaultTomorrowTopic(cleanTopic, validNiche);
  const tomorrowPromise = `Sígueme ahora porque mañana te muestro ${tomorrow}.`;

  let bodyParagraphs;
  if (String(existingScript || "").trim().length >= 120) {
    const cleaned = stripScriptTags(existingScript);
    const sentences = cleaned.split(/(?<=[.!?])\s+/).filter(Boolean);
    const bodyCore = sentences.slice(1).filter((s) => !/cuéntame en los comentarios|te leo en los comentarios/i.test(s));
    bodyParagraphs = [
      chosenHook,
      ...bodyCore.slice(0, Math.max(bodyCore.length, Math.floor((clampedDur / 60) * 10))),
      tomorrowPromise,
    ];
  } else {
    bodyParagraphs = [
      chosenHook,
      `Durante los primeros 10 segundos parece algo normal, pero en realidad cambia las reglas de todo a tu alrededor.`,
      `Piensa en el primer efecto: lo que antes funcionaba en automático pierde estabilidad de golpe.`,
      `Y se pone peor: cuando escalas ese cambio a una ciudad entera, el problema se multiplica en cadena.`,
      `Lo que casi nadie nota es la causa oculta detrás de este fenómeno: un ajuste mínimo sostiene el equilibrio completo.`,
      `Si lo entiendes en 60 segundos, ya ves el mundo distinto a como lo mirabas hace un minuto.`,
      tomorrowPromise,
    ];
    if (clampedDur >= 75) {
      bodyParagraphs.splice(
        4,
        0,
        `En pruebas reales el contraste sorprende: el mismo sistema responde tres veces más rápido cuando eliminas ese freno invisible.`,
        `Por eso los expertos lo observan cuadro por cuadro antes de dar una explicación definitiva.`
      );
    }
    if (clampedDur >= 110) {
      bodyParagraphs.splice(
        6,
        0,
        `El segundo giro llega cuando miras la historia completa: no fue un accidente aislado, sino una reacción perfectamente predecible.`,
        `Cada pieza encaja como engranajes bajo presión hasta que una sola variable rompe el ciclo.`
      );
    }
  }

  let scriptText = bodyParagraphs.join(" ").replace(/\s+/g, " ").trim();
  // Clamp duro para respetar máximo 2:59 (179 s * ~2.65 wps ≈ 474 palabras)
  const maxWords = Math.floor(MAX_SCRIPT_DURATION_SEC * 2.65);
  const allWords = scriptText.split(/\s+/).filter(Boolean);
  if (allWords.length > maxWords) {
    const keepBody = allWords.slice(0, Math.max(20, maxWords - countWords(tomorrowPromise)));
    scriptText = `${keepBody.join(" ").replace(/[.,;:]+$/, "")}. ${tomorrowPromise}`;
  }

  const finalWords = countWords(scriptText);
  const estimatedDurationSec = Math.min(MAX_SCRIPT_DURATION_SEC, estimateSeconds(finalWords));

  const segCount = Math.min(6, bodyParagraphs.length);
  const segDur = estimatedDurationSec / Math.max(1, segCount);
  const labels = ["Gancho (2s)", "Contexto", "Escalada", "Giro clave", "Evidencia", "Cierre + Follow"];
  const segments = bodyParagraphs.slice(0, segCount).map((text, idx) => ({
    order: idx + 1,
    label: idx === segCount - 1 ? "Cierre + Follow" : labels[idx] || `Bloque ${idx + 1}`,
    startSec: Number((idx * segDur).toFixed(1)),
    endSec: Number((idx === segCount - 1 ? estimatedDurationSec : (idx + 1) * segDur).toFixed(1)),
    text,
  }));

  return {
    topic: cleanTopic,
    niche: validNiche,
    hooks,
    selectedHookIndex: safeIdx,
    targetDurationSec: clampedDur,
    estimatedDurationSec,
    maxDurationSec: MAX_SCRIPT_DURATION_SEC,
    wordCount: finalWords,
    tomorrowPromise,
    scriptText,
    segments,
  };
}

function extractBigNumber(topic, scriptText, niche) {
  const combined = `${topic} ${stripScriptTags(scriptText)}`;
  const match = combined.match(/\b(\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d+)?\s*(?:%|h|s|m|km|mil|millones)?)\b/i);
  if (match) {
    const token = match[1].replace(/\s+/g, "").toUpperCase();
    if (token !== "1" && token !== "2") return token;
  }
  if (niche === "misterio") return "3";
  if (niche === "dato_animal") return "180°";
  if (niche === "stickman") return "60s";
  return "10X";
}

function sanitizeThumbnailText(raw, fallback = "TODO RESBALA") {
  const words = String(raw || "")
    .replace(/[¿?¡!.,;:()"']+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  while (words.length > 0 && SPANISH_ORPHAN_WORDS.has(normText(words[0]))) words.shift();
  const sliced = words.slice(0, 3);
  while (sliced.length > 0 && SPANISH_ORPHAN_WORDS.has(normText(sliced[sliced.length - 1]))) sliced.pop();
  const text = sliced.join(" ").toUpperCase();
  if (!text || BANNED_THUMB_PHRASES.has(text)) return fallback;
  return text;
}

/**
 * Paso 3: 3 títulos con número grande + texto de miniatura (máx 3 palabras) + portada vertical.
 * @param {{
 *   topic?: string,
 *   niche?: string,
 *   scriptText?: string,
 *   selectedTitleIndex?: number,
 *   customThumbnailText?: string,
 *   existingThumbnailPath?: string | null,
 * }} [params]
 */
export function generateTitlesAndVerticalCover({
  topic = "",
  niche = "que_pasaria_si",
  scriptText = "",
  selectedTitleIndex = 0,
  customThumbnailText = "",
  existingThumbnailPath = null,
} = {}) {
  const validNiche = CHANNEL_AGENT_NICHES.some((n) => n.id === niche) ? niche : "que_pasaria_si";
  const cleanTopic = sanitizeTopic(topic || "la física oculta") || "la física oculta";
  const bigNumber = extractBigNumber(cleanTopic, scriptText, validNiche);
  const shortTopic = cleanTopic.split(/\s+/).slice(0, 6).join(" ");

  const titles = [
    {
      index: 0,
      bigNumber,
      title: /millon|mil|%|x$/i.test(bigNumber)
        ? `${bigNumber}: ${shortTopic}`
        : `${bigNumber} segundos para entender ${shortTopic}`,
      angle: "velocidad_impacto",
    },
    {
      index: 1,
      bigNumber: "0",
      title: `Con 0 frenos: ${cleanTopic}`,
      angle: "cero_extremo",
    },
    {
      index: 2,
      bigNumber: niche === "misterio" ? "1900" : "100%",
      title: `${niche === "misterio" ? "1900" : "100%"} real: lo que nadie nota en ${shortTopic}`,
      angle: "prueba_absoluta",
    },
  ];

  // Si el tema es sobre fricción, mantener títulos afilados pero derivados del mismo patrón
  const fallbackThumb =
    /friccion/.test(normText(cleanTopic))
      ? "CERO FRICCIÓN"
      : /faro|flannan/.test(normText(cleanTopic))
        ? "3 DESAPARECIDOS"
        : cleanTopic
            .split(/\s+/)
            .filter((w) => !SPANISH_ORPHAN_WORDS.has(normText(w)))
            .slice(0, 2)
            .join(" ");

  const thumbnailText = sanitizeThumbnailText(customThumbnailText || fallbackThumb, "CERO CONTROL");
  const thumbWords = thumbnailText.split(/\s+/).filter(Boolean).length;
  const palette = NICHE_PALETTES[validNiche] || NICHE_PALETTES.que_pasaria_si;

  return {
    topic: cleanTopic,
    niche: validNiche,
    titles,
    selectedTitleIndex: Math.max(0, Math.min(2, Number(selectedTitleIndex) || 0)),
    thumbnailText,
    verticalCover: {
      width: 1080,
      height: 1920,
      thumbnailText,
      wordCount: thumbWords,
      fontSizeMobilePx: thumbWords <= 2 ? 132 : 114,
      safeZoneMobile: true,
      palette,
      backgroundImageUrl: existingThumbnailPath || null,
      engine: "remotion_local",
    },
  };
}

/**
 * Paso 4: Dónde cortar — pausas > 0.4s, frases largas y escenas sin movimiento con segundo exacto.
 * @param {{
 *   words?: Array<Record<string, any>>,
 *   scenes?: Array<Record<string, any>>,
 *   scriptText?: string,
 *   qcReport?: Record<string, any> | null,
 * }} [params]
 */
export function analyzeWhereToCut({
  words = [],
  scenes = [],
  scriptText = "",
  qcReport = null,
} = {}) {
  const markers = [];
  const safeWords = Array.isArray(words) ? words : [];
  const safeScenes = Array.isArray(scenes) ? scenes : [];

  const durationFromWords = safeWords.length > 0 ? Number(safeWords[safeWords.length - 1].endMs || 0) / 1000 : 0;
  const durationFromScenes = safeScenes.length > 0 ? Number(safeScenes[safeScenes.length - 1].end_ms || 0) / 1000 : 0;
  const durationSec = Number(Math.max(durationFromWords, durationFromScenes, 0).toFixed(2));

  // 1) Pausas > 0.4 s entre palabras reales
  for (let i = 1; i < safeWords.length; i += 1) {
    const prev = safeWords[i - 1];
    const curr = safeWords[i];
    const gapSec = (Number(curr.startMs || 0) - Number(prev.endMs || 0)) / 1000;
    if (gapSec > 0.4) {
      const atSec = Number((Number(prev.endMs || 0) / 1000).toFixed(2));
      const endSec = Number((Number(curr.startMs || 0) / 1000).toFixed(2));
      markers.push({
        kind: "pause",
        atSec,
        endSec,
        timecode: formatTimecode(atSec),
        durationSec: Number(gapSec.toFixed(2)),
        severity: gapSec >= 0.9 ? "alta" : "media",
        detail: `Pausa de ${gapSec.toFixed(2)}s entre "${prev.word}" y "${curr.word}".`,
        recommendation: "Recortar silencio a <=0.18s o meter hit SFX/corte de plano en Remotion.",
      });
    }
  }

  // 2) Frases largas (>16 palabras o >5.5s)
  const cleanScript = stripScriptTags(scriptText);
  const sentences = cleanScript.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
  let wordCursor = 0;
  for (const sent of sentences) {
    const sWords = sent.split(/\s+/).filter(Boolean);
    const startObj = safeWords[wordCursor];
    const endObj = safeWords[Math.min(safeWords.length - 1, wordCursor + sWords.length - 1)];
    const startSec = startObj ? Number(startObj.startMs || 0) / 1000 : 0;
    const endSec = endObj ? Number(endObj.endMs || 0) / 1000 : startSec;
    const sentDur = startObj && endObj ? Math.max(0, endSec - startSec) : estimateSeconds(sWords.length);
    if (sWords.length > 16 || sentDur > 5.5) {
      markers.push({
        kind: "long_sentence",
        atSec: Number(startSec.toFixed(2)),
        endSec: Number(endSec.toFixed(2)),
        timecode: formatTimecode(startSec),
        durationSec: Number(sentDur.toFixed(2)),
        severity: sWords.length > 22 || sentDur > 7.5 ? "alta" : "media",
        detail: `Frase larga (${sWords.length} palabras, ${sentDur.toFixed(1)}s): "${sWords.slice(0, 8).join(" ")}..."`,
        recommendation: "Dividir en 2 frases cortas (<=12 palabras) con cambio de plano a la mitad.",
      });
    }
    wordCursor += sWords.length;
  }

  // 3) Escenas sin movimiento o excesivamente largas (>4.0s)
  for (const sc of safeScenes) {
    const sMs = Number(sc.start_ms || 0);
    const eMs = Number(sc.end_ms || sMs);
    const dur = (eMs - sMs) / 1000;
    const cam = String(sc.camera_motion || "static");
    if (cam === "static" || dur > 4.0) {
      const atSec = Number((sMs / 1000).toFixed(2));
      markers.push({
        kind: "static_scene",
        atSec,
        endSec: Number((eMs / 1000).toFixed(2)),
        timecode: formatTimecode(atSec),
        durationSec: Number(dur.toFixed(2)),
        severity: cam === "static" || dur >= 5.0 ? "alta" : "media",
        detail:
          cam === "static"
            ? `Escena ${sc.scene_order} estática (${dur.toFixed(1)}s, camera_motion=static).`
            : `Escena ${sc.scene_order} larga sin corte (${dur.toFixed(1)}s, ${cam}).`,
        recommendation: "Dividir en 2 planos (~2.2s) o activar push_in/orbit_drift + micro-corte.",
      });
    }
  }

  if (qcReport?.visual?.frozenPairsCount > 0) {
    markers.push({
      kind: "static_scene",
      atSec: 0,
      endSec: durationSec,
      timecode: "00:00.0",
      durationSec,
      severity: "alta",
      detail: `QC visual reportó ${qcReport.visual.frozenPairsCount} par(es) de frames congelados.`,
      recommendation: "Revisar animación secundaria y movimiento de cámara en Remotion.",
    });
  }

  markers.sort((a, b) => a.atSec - b.atSec);
  const pauses = markers.filter((m) => m.kind === "pause").length;
  const longSentences = markers.filter((m) => m.kind === "long_sentence").length;
  const staticScenes = markers.filter((m) => m.kind === "static_scene").length;

  return {
    durationSec,
    counts: {
      pauses,
      longSentences,
      staticScenes,
      total: markers.length,
    },
    markers,
  };
}

function parseTimeCell(raw, durationSec) {
  const s = String(raw || "").replace(/"/g, "").trim();
  if (!s) return null;
  if (/^\d{1,2}:\d{2}(?:\.\d+)?$/.test(s)) {
    const [m, sec] = s.split(":").map(Number);
    return m * 60 + sec;
  }
  const num = Number(s.replace("%", "").replace(",", "."));
  if (!Number.isFinite(num)) return null;
  return { num, hasPct: s.includes("%") };
}

function findSpokenAtSec(atSec, words, scriptText, durationSec) {
  const safeWords = Array.isArray(words) ? words : [];
  if (safeWords.length > 0) {
    const lo = (atSec - 1.5) * 1000;
    const hi = (atSec + 2.0) * 1000;
    const snippet = safeWords
      .filter((w) => Number(w.endMs || 0) >= lo && Number(w.startMs || 0) <= hi)
      .map((w) => w.word)
      .join(" ");
    if (snippet) return snippet;
  }
  const tokens = stripScriptTags(scriptText).split(/\s+/).filter(Boolean);
  if (tokens.length === 0 || durationSec <= 0) return "";
  const center = Math.floor(Math.max(0, Math.min(1, atSec / durationSec)) * tokens.length);
  return tokens.slice(Math.max(0, center - 4), Math.min(tokens.length, center + 6)).join(" ");
}

/**
 * Paso 5: Retención — cruza CSV de YouTube Studio con el guion por segundo y entrega 3 arreglos concretos.
 * @param {{
 *   csvText?: string,
 *   words?: Array<Record<string, any>>,
 *   scriptText?: string,
 *   durationSec?: number,
 * }} [params]
 */
export function analyzeRetentionCsv({
  csvText = "",
  words = [],
  scriptText = "",
  durationSec = 0,
} = {}) {
  const lines = String(csvText || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) {
    throw new Error("El CSV de retención necesita al menos un encabezado y 2 filas de datos.");
  }

  const delim = lines[0].includes(";") && !lines[0].includes(",") ? ";" : ",";
  const parseLine = (line) =>
    line
      .split(delim)
      .map((cell) => cell.replace(/^"|"$/g, "").trim());

  const header = parseLine(lines[0]).map(normText);
  const timeIdx = header.findIndex((h) =>
    /posicion|position|tiempo|time|segundo|second|progreso|duration|duracion/.test(h)
  );
  const retIdx = header.findIndex((h) =>
    /retencion|retention|audiencia|audience|porcentaje|percent|viewed/.test(h)
  );

  const effTimeIdx = timeIdx >= 0 ? timeIdx : 0;
  const effRetIdx = retIdx >= 0 ? retIdx : 1;
  const headerSuggestsPct =
    /porcentaje|percent|posicion|position/.test(header[effTimeIdx] || "");

  const effDuration =
    Number(durationSec) > 0
      ? Number(durationSec)
      : Array.isArray(words) && words.length > 0
        ? Number(words[words.length - 1].endMs || 0) / 1000
        : 60;

  const rawRows = [];
  for (let i = 1; i < lines.length; i += 1) {
    const cols = parseLine(lines[i]);
    if (cols.length < 2) continue;
    const tParsed = parseTimeCell(cols[effTimeIdx], effDuration);
    const rStr = String(cols[effRetIdx] || "").replace("%", "").replace(",", ".").trim();
    const rNum = Number(rStr);
    if (tParsed === null || !Number.isFinite(rNum)) continue;
    const retPct = rNum <= 1.0 && !String(cols[effRetIdx]).includes("%") ? rNum * 100 : rNum;
    rawRows.push({ tParsed, retPct: Math.max(0, Math.min(120, retPct)) });
  }

  if (rawRows.length < 2) {
    throw new Error("No se pudieron leer filas válidas de tiempo y retención en el CSV.");
  }

  const maxRawT = Math.max(
    ...rawRows.map((r) => (typeof r.tParsed === "number" ? r.tParsed : r.tParsed.num))
  );
  const treatAsPct =
    headerSuggestsPct ||
    rawRows.some((r) => typeof r.tParsed === "object" && r.tParsed.hasPct) ||
    (maxRawT <= 100 && effDuration > 0 && effDuration !== 100 && rawRows.every((r) => typeof r.tParsed === "object"));

  const points = rawRows
    .map((r) => {
      const atSec =
        typeof r.tParsed === "number"
          ? r.tParsed
          : treatAsPct
            ? (r.tParsed.num / 100) * effDuration
            : r.tParsed.num;
      const clampedSec = Number(Math.max(0, Math.min(effDuration * 1.1, atSec)).toFixed(2));
      return {
        atSec: clampedSec,
        timecode: formatTimecode(clampedSec),
        retentionPct: Number(r.retPct.toFixed(1)),
        spokenText: findSpokenAtSec(clampedSec, words, scriptText, effDuration),
      };
    })
    .sort((a, b) => a.atSec - b.atSec);

  const dropPoints = [];
  let worstDrop = null;
  for (let i = 1; i < points.length; i += 1) {
    const prev = points[i - 1];
    const curr = points[i];
    const dropPct = Number((prev.retentionPct - curr.retentionPct).toFixed(1));
    if (dropPct >= 4.0) {
      const dp = {
        atSec: curr.atSec,
        timecode: curr.timecode,
        fromPct: prev.retentionPct,
        toPct: curr.retentionPct,
        dropPct,
        spokenText: curr.spokenText || prev.spokenText,
      };
      dropPoints.push(dp);
      if (!worstDrop || dp.dropPct > worstDrop.dropPct) worstDrop = dp;
    }
  }
  if (!worstDrop && points.length >= 2) {
    let best = { idx: 1, drop: -999 };
    for (let i = 1; i < points.length; i += 1) {
      const d = points[i - 1].retentionPct - points[i].retentionPct;
      if (d > best.drop) best = { idx: i, drop: d };
    }
    const prev = points[best.idx - 1];
    const curr = points[best.idx];
    worstDrop = {
      atSec: curr.atSec,
      timecode: curr.timecode,
      fromPct: prev.retentionPct,
      toPct: curr.retentionPct,
      dropPct: Number((prev.retentionPct - curr.retentionPct).toFixed(1)),
      spokenText: curr.spokenText || prev.spokenText,
    };
  }

  const startRetentionPct = points[0].retentionPct;
  const endRetentionPct = points[points.length - 1].retentionPct;
  const avgRetentionPct = Number(
    (points.reduce((acc, p) => acc + p.retentionPct, 0) / points.length).toFixed(1)
  );

  // 3 arreglos concretos y accionables ligados al segundo real de la caída
  const secondDrop = dropPoints.find((d) => d.atSec !== worstDrop?.atSec) || points[Math.floor(points.length / 2)];
  const tailPoint = points[Math.max(0, points.length - 2)];
  const fixes = [
    {
      order: 1,
      atSec: worstDrop ? worstDrop.atSec : 0,
      timecode: worstDrop ? worstDrop.timecode : "00:00.0",
      problem: worstDrop
        ? `Mayor caída (-${worstDrop.dropPct}%) en ${worstDrop.timecode} mientras suena "${(worstDrop.spokenText || "").slice(0, 65)}".`
        : "Caída en apertura sin impacto visual inmediato.",
      fixForNextVideo:
        worstDrop && worstDrop.atSec <= 5
          ? "Abrir en el frame 0 con el gancho de 2s y 2 micro-cortes de cámara en los primeros 3s (cero pausas >0.15s)."
          : "Partir ese tramo en 2 frases cortas, eliminar pausas >0.4s y meter un giro visual + SFX antes de ese segundo.",
    },
    {
      order: 2,
      atSec: secondDrop ? secondDrop.atSec : Number((effDuration * 0.5).toFixed(1)),
      timecode: secondDrop ? secondDrop.timecode : formatTimecode(effDuration * 0.5),
      problem:
        secondDrop && "dropPct" in secondDrop
          ? `Segunda fuga (-${secondDrop.dropPct}%) en ${secondDrop.timecode} ("${(secondDrop.spokenText || "").slice(0, 60)}").`
          : `Desgaste medio alrededor de ${formatTimecode(effDuration * 0.5)}.`,
      fixForNextVideo:
        "Introducir un re-enganche verbal ('Pero aquí se pone peor...') acompañado de cambio de plano y dato en banner de 2-3 palabras.",
    },
    {
      order: 3,
      atSec: tailPoint ? tailPoint.atSec : Number((effDuration * 0.85).toFixed(1)),
      timecode: tailPoint ? tailPoint.timecode : formatTimecode(effDuration * 0.85),
      problem: `Retención final en ${endRetentionPct}% (salida temprana antes del cierre).`,
      fixForNextVideo:
        "Cambiar despedidas genéricas por un cierre seco de 1 frase que pida follow prometiendo el video de mañana.",
    },
  ];

  return {
    dataSource: "user_csv",
    rowCount: points.length,
    durationSec: Number(effDuration.toFixed(2)),
    startRetentionPct,
    endRetentionPct,
    avgRetentionPct,
    points,
    worstDrop,
    dropPoints: dropPoints.slice(0, 12),
    fixes,
  };
}
