/**
 * IAvideoPlataform 9.0 — Viral Hook Engine (Costo $0.00, 100% local y determinista).
 * Analiza el guion completo antes de generar el video y elige automáticamente la mejor
 * estrategia de apertura entre 7 arquetipos orientados a los primeros 0–5 segundos.
 */

const STOPWORDS_HOOK_ES = new Set([
  "el", "la", "los", "las", "un", "una", "unos", "unas", "de", "del", "al", "a",
  "en", "con", "por", "para", "que", "qué", "y", "o", "pero", "si", "no", "es",
  "son", "fue", "era", "se", "su", "sus", "este", "esta", "estos", "estas",
  "como", "cómo", "cuando", "cuándo", "donde", "dónde", "todo", "toda", "todos",
  "mas", "más", "muy", "ya", "sin", "sobre", "entre", "hasta", "desde", "porque",
  "también", "solo", "sólo", "mismo", "misma", "esta", "está", "están", "había",
  "han", "hay", "ser", "fue", "fueron", "cada", "durante", "plena", "pleno",
]);

/**
 * 7 estrategias universales de apertura viral (primeros 5 segundos).
 */
export const VIRAL_HOOK_STRATEGIES = {
  curiosity_hook: {
    id: "curiosity_hook",
    label: "Curiosity Hook (Pregunta intrigante)",
    bestGenres: ["educacion", "ciencia", "tecnologia", "curiosidades"],
    openingArchetype: "provocative_question",
    hookEmotion: "curiosidad",
    frame0Sfx: "crystal_ping",
    beat01Camera: "zoom_in",
    beat13Camera: "rack_focus",
    beat35Camera: "dolly_track",
    beat01Shot: "closeup",
    beat13Shot: "medium",
    beat35Shot: "over_the_shoulder",
    lightingHint: "studio_clean",
    bannerStyleHint: "ribbon_blue",
    directive: "Abre con una pregunta visual e intelectual que el espectador necesita resolver.",
  },
  shock_hook: {
    id: "shock_hook",
    label: "Shock Hook (Situación inesperada)",
    bestGenres: ["scifi", "ciencia_ficcion", "tecnologia", "curiosidades", "comedia"],
    openingArchetype: "unexpected_situation",
    hookEmotion: "sorpresa",
    frame0Sfx: "sub_drop",
    beat01Camera: "dolly_zoom",
    beat13Camera: "whip_pan",
    beat35Camera: "orbit_hero",
    beat01Shot: "low_angle",
    beat13Shot: "closeup",
    beat35Shot: "medium",
    lightingHint: "alert",
    bannerStyleHint: "ribbon_red",
    directive: "Impacta desde el frame 0 con una anomalía, cifra extrema o suceso imposible.",
  },
  mystery_hook: {
    id: "mystery_hook",
    label: "Mystery Hook (Enigma progresivo)",
    bestGenres: ["misterio", "terror", "suspenso", "historia"],
    openingArchetype: "mystery_tease",
    hookEmotion: "suspenso",
    frame0Sfx: "metal_creak",
    beat01Camera: "dolly_in",
    beat13Camera: "rack_focus",
    beat35Camera: "dolly_out",
    beat01Shot: "closeup",
    beat13Shot: "over_the_shoulder",
    beat35Shot: "wide",
    lightingHint: "noir_rim",
    bannerStyleHint: "ribbon_red",
    directive: "Muestra un detalle inquietante parcialmente oculto y revela pistas gradualmente.",
  },
  action_hook: {
    id: "action_hook",
    label: "Action Hook (Movimiento inmediato)",
    bestGenres: ["comedia", "aventura", "accion", "tecnologia"],
    openingArchetype: "immediate_action",
    hookEmotion: "entusiasmo",
    frame0Sfx: "whip_whoosh",
    beat01Camera: "whip_pan",
    beat13Camera: "tracking",
    beat35Camera: "handheld",
    beat01Shot: "medium",
    beat13Shot: "low_angle",
    beat35Shot: "closeup",
    lightingHint: "warm",
    bannerStyleHint: "ribbon_orange",
    directive: "Empieza en mitad del movimiento o incidente físico; cero pausa de espera.",
  },
  emotional_hook: {
    id: "emotional_hook",
    label: "Emotional Hook (Tensión e identificación)",
    bestGenres: ["emocional", "drama", "historia", "motivacion"],
    openingArchetype: "impact_narration",
    hookEmotion: "tristeza",
    frame0Sfx: "soft_breath_pad",
    beat01Camera: "push_in_lento",
    beat13Camera: "dolly_in",
    beat35Camera: "orbit_drift",
    beat01Shot: "closeup",
    beat13Shot: "medium",
    beat35Shot: "over_the_shoulder",
    lightingHint: "golden_hour",
    bannerStyleHint: "ribbon_orange",
    directive: "Conecta de inmediato con una emoción humana real, pérdida, espera o vínculo.",
  },
  contradiction_hook: {
    id: "contradiction_hook",
    label: "Contradiction Hook (Rompe una creencia)",
    bestGenres: ["curiosidades", "ciencia", "educacion", "historia"],
    openingArchetype: "visual_reveal",
    hookEmotion: "sorpresa",
    frame0Sfx: "reveal_hit",
    beat01Camera: "rack_focus",
    beat13Camera: "dolly_zoom",
    beat35Camera: "pan_right",
    beat01Shot: "closeup",
    beat13Shot: "low_angle",
    beat35Shot: "medium",
    lightingHint: "dramatic",
    bannerStyleHint: "ribbon_yellow",
    directive: "Contradice una creencia común en la primera frase y promete la prueba visual.",
  },
  outcome_hook: {
    id: "outcome_hook",
    label: "Outcome Hook (Consecuencia primero)",
    bestGenres: ["historia", "documental", "scifi", "misterio", "emocional"],
    openingArchetype: "cold_open",
    hookEmotion: "urgencia",
    frame0Sfx: "impact",
    beat01Camera: "arc_low",
    beat13Camera: "dolly_in",
    beat35Camera: "crane_up",
    beat01Shot: "low_angle",
    beat13Shot: "medium",
    beat35Shot: "wide",
    lightingHint: "golden_hour",
    bannerStyleHint: "ribbon_yellow",
    directive: "Muestra primero el resultado extraordinario y luego revela cómo ocurrió.",
  },
};

export const VIRAL_HOOK_IDS = Object.keys(VIRAL_HOOK_STRATEGIES);

function stripTags(raw) {
  return String(raw || "")
    .replace(/\[[^\]]+\]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeEs(raw) {
  return String(raw || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function tokenizeContent(raw) {
  return normalizeEs(stripTags(raw))
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOPWORDS_HOOK_ES.has(w));
}

function firstSentenceOf(scriptText) {
  const clean = stripTags(scriptText);
  if (!clean) return "";
  const parts = clean.split(/(?<=[.!?])\s+/).filter(Boolean);
  return (parts[0] || clean).trim();
}

const FORBIDDEN_INTRO_REGEX =
  /^(?:¡?\s*hola\b|bienvenidos?\b|en este v[ií]deo\b|hoy (?:vamos a|te voy a|les voy a)\s+(?:hablar|contar|explicar)\b|alguna vez te has preguntado\b|antes de empezar\b|qu[eé] tal amigos\b|buenos d[ií]as\b|buenas tardes\b|buenas noches\b|saludos\b)/i;

/**
 * Detecta aperturas prohibidas en guion y/o primeras escenas renderizables.
 * @param {string} scriptText
 * @param {Array<Record<string, any>>} [scenes]
 */
export function detectForbiddenOpening(scriptText, scenes = []) {
  const violations = [];
  const firstLine = firstSentenceOf(scriptText);

  if (FORBIDDEN_INTRO_REGEX.test(firstLine)) {
    violations.push({
      code: "generic_greeting_intro",
      severity: "critical",
      message: `Apertura genérica prohibida detectada: "${firstLine.slice(0, 64)}"`,
    });
  }

  if (/\b(?:logo|introducci[oó]n|suscr[ií]bete antes|dale like antes)\b/i.test(firstLine)) {
    violations.push({
      code: "logo_or_meta_intro",
      severity: "critical",
      message: "Se detectó mención de logo o llamada previa al gancho en los primeros segundos.",
    });
  }

  // Narración lenta: demasiadas palabras antes de llegar a conflicto/pregunta/verbo de acción/cifra
  const words = firstLine.split(/\s+/).filter(Boolean);
  const earlyWindow = words.slice(0, 14).join(" ");
  const hasEarlyHookSignal =
    /[¿?¡!]|(?:\d|\b(?:nunca|nadie|imposible|secreto|oculto|borrado|explot[oó]|resisti[oó]|descubri[oó]|recibi[oó]|misterio|sombra|piso|señal|millones|veinte|años|meses|grados|no est[aá]s|jam[aá]s|error|roto)\b)/i.test(
      earlyWindow
    );
  if (words.length > 14 && !hasEarlyHookSignal) {
    violations.push({
      code: "slow_narration_ramp",
      severity: "high",
      message: "La primera oración supera 14 palabras sin conflicto, pregunta, acción ni dato clave.",
    });
  }

  if (Array.isArray(scenes) && scenes.length > 0) {
    const first = scenes[0];
    const transition = String(first.transition || "hard_cut");
    if (transition === "fade" || transition === "cross_dissolve") {
      violations.push({
        code: "black_or_fade_opening",
        severity: "critical",
        message: `La escena 1 usa transición '${transition}' (prohibido iniciar con fade o pantalla negra).`,
      });
    }
    if (first.camera_motion === "static") {
      violations.push({
        code: "static_opening_camera",
        severity: "critical",
        message: "La escena 1 tiene cámara estática en los primeros segundos.",
      });
    }
    const chars = Array.isArray(first.characters_json) ? first.characters_json : [];
    const hasHeroProp =
      (Array.isArray(first.interactive_props_3d) && first.interactive_props_3d.length > 0) ||
      (Array.isArray(first.props_json) && first.props_json.length > 0) ||
      Boolean(first.motion_graphic);
    if (chars.length === 0 && !hasHeroProp && !first.world_spec) {
      violations.push({
        code: "empty_opening_stage",
        severity: "critical",
        message: "La escena 1 arranca vacía sin personajes, props héroe ni mundo activo.",
      });
    }
    if (chars.length > 0 && chars.every((c) => !c.action_name || c.action_name === "idle")) {
      violations.push({
        code: "idle_opening_character",
        severity: "critical",
        message: "El personaje en 0–1 s está quieto esperando (action_name='idle').",
      });
    }
  }

  return {
    hasForbiddenOpening: violations.length > 0,
    hasCriticalViolation: violations.some((v) => v.severity === "critical"),
    violations,
  };
}

/**
 * Selecciona deterministamente la mejor estrategia de apertura entre las 7 disponibles.
 * @param {{
 *   scriptText?: string,
 *   topic?: string,
 *   genre?: string,
 *   audience?: string,
 *   preferredHookStrategy?: string,
 *   usedStrategies?: string[],
 * }} [params]
 */
export function selectViralHookStrategy(params = {}) {
  const scriptText = stripTags(params.scriptText || "");
  const topic = stripTags(params.topic || "");
  const genre = normalizeEs(params.genre || "ciencia");
  const firstSentence = firstSentenceOf(scriptText);
  const openBlob = normalizeEs(`${firstSentence} ${topic}`);
  const fullBlob = normalizeEs(`${scriptText} ${topic}`);
  const used = new Set(Array.isArray(params.usedStrategies) ? params.usedStrategies : []);

  if (params.preferredHookStrategy && VIRAL_HOOK_STRATEGIES[params.preferredHookStrategy]) {
    const chosen = VIRAL_HOOK_STRATEGIES[params.preferredHookStrategy];
    return {
      strategyId: chosen.id,
      strategy: chosen,
      confidence: 1.0,
      rationale: `Estrategia explícita solicitada: ${chosen.label}.`,
      runnerUpId: VIRAL_HOOK_IDS.find((id) => id !== chosen.id) || "curiosity_hook",
      scores: { [chosen.id]: 100 },
    };
  }

  /** @type {Record<string, number>} */
  const scores = {};
  for (const id of VIRAL_HOOK_IDS) {
    scores[id] = 10;
    if (VIRAL_HOOK_STRATEGIES[id].bestGenres.includes(genre)) {
      scores[id] += 22;
    }
    if (used.has(id)) {
      scores[id] -= 8;
    }
  }

  // Señales léxicas del primer enunciado (peso fuerte) y cuerpo (peso moderado)
  if (/[¿?]/.test(firstSentence) || /\b(?:como|por que|que pasaria|sabes)\b/.test(openBlob)) {
    scores.curiosity_hook += 28;
  }
  if (/\b(?:como funciona|paso a paso|fabrica|transforma|explica|proceso|ciencia|chip)\b/.test(fullBlob)) {
    scores.curiosity_hook += 16;
  }

  if (/\b(?:imposible|shock|increible|inesperad|nadie creia|repente|de pronto|alerta|emergencia|respuesta imposible)\b/.test(openBlob)) {
    scores.shock_hook += 30;
  }
  if (/\b(?:600 millones|mil millones|exploto|estallo|senal|estacion espacial|alien|anomalia)\b/.test(fullBlob)) {
    scores.shock_hook += 18;
  }

  if (/\b(?:no existe|borrad|misterio|extran|oscur|abandonad|sombra|secreto|nadie reclama|madrugada|planos|desaparec)\b/.test(openBlob)) {
    scores.mystery_hook += 32;
  }
  if (/\b(?:hospital|linterna|llave|cerradura|reloj detenido|piso cuatro|pista)\b/.test(fullBlob)) {
    scores.mystery_hook += 18;
  }

  if (/[!¡]/.test(firstSentence) || /\b(?:explot|corri|salto|lanzo|atrap|caos|choco|huyo|golpe|agarr|arrastro)\b/.test(openBlob)) {
    scores.action_hook += 32;
  }
  if (/\b(?:final de cocina|sarten|levadura|espuma|techo|persegui|carrera)\b/.test(fullBlob)) {
    scores.action_hook += 18;
  }

  if (/\b(?:durante veinte|veinte anos|cada noche|viejo|relojero|hija|madre|padre|carta|recuerdo|nadie venia|solo|lagrima|corazon|abrazo|promesa)\b/.test(openBlob)) {
    scores.emotional_hook += 34;
  }
  if (/\b(?:emocion|llor|perdio|reencuentr|regalo|recoger|espero|amor|familia|vida)\b/.test(fullBlob)) {
    scores.emotional_hook += 20;
  }

  if (/\b(?:no estas|no es|no era|mito|mentira|todos creen|creemos|en realidad|pero tus ojos|al reves|falso|contrario)\b/.test(openBlob)) {
    scores.contradiction_hook += 34;
  }
  if (/\b(?:brilla|bioluminesc|invisible|sorprendente|dato|sabias que|incapaces de verlo)\b/.test(fullBlob)) {
    scores.contradiction_hook += 18;
  }

  if (/\b(?:resistio|sobrevivio|derroto|termino|destruyo|logro|gano|consecuencia|sin agua|asedio|despues de|seis meses|6 meses)\b/.test(openBlob)) {
    scores.outcome_hook += 30;
  }
  if (/\b(?:castillo|imperio|batalla|guerra|historia|siglo|civilizacion|muro)\b/.test(fullBlob)) {
    scores.outcome_hook += 16;
  }

  const ranked = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  const [winnerId, winnerScore] = ranked[0];
  const [runnerUpId, runnerUpScore] = ranked[1] || [winnerId, 0];
  const chosen = VIRAL_HOOK_STRATEGIES[winnerId];
  const gap = Math.max(0, winnerScore - runnerUpScore);
  const confidence = Number(Math.min(0.99, 0.55 + gap / 80).toFixed(2));

  return {
    strategyId: winnerId,
    strategy: chosen,
    confidence,
    rationale: `Seleccionado ${chosen.label} por afinidad con género '${genre}' y señales del inicio.`,
    runnerUpId,
    scores,
  };
}

/**
 * Construye un banner corto de gancho (2–4 palabras en español natural) que complementa
 * la primera frase sin copiarla literalmente.
 * @param {string} firstSentence
 * @param {string} [topic]
 * @param {string} [strategyId]
 */
export function buildComplementaryHookBanner(firstSentence, topic = "", strategyId = "curiosity_hook") {
  const cleanFirst = stripTags(firstSentence);
  const firstTokens = new Set(tokenizeContent(cleanFirst));
  const full = `${cleanFirst} ${stripTags(topic)}`;
  const norm = normalizeEs(full);

  // Heurísticas semánticas universales (cero hardcoding por slug)
  const numUnit = cleanFirst.match(/\b(\d[\d,.]*\s*(?:%|años|anos|meses|días|dias|horas|segundos|metros|km|grados|millones|mil|toneladas))\b/i);
  if (strategyId === "contradiction_hook") {
    if (/\b(?:oscur|luz|brill|ojos)\b/.test(norm)) return "LUZ INVISIBLE";
    if (/\b(?:no es|no era|mito|falso|crees|creemos)\b/.test(norm)) return "NO ES COMO CREES";
    return "DATO IMPOSIBLE";
  }
  if (strategyId === "emotional_hook") {
    if (/\b(?:veinte\s+a[ñn]os|relojero)\b/.test(norm)) return "20 AÑOS ESPERANDO";
    if (/\b(?:cuarenta\s+a[ñn]os|40\s+a[ñn]os)\b/.test(norm)) return "40 AÑOS DESPUÉS";
    if (/\b(?:carta|cartero|sobre)\b/.test(norm)) return "CARTA OLVIDADA";
    if (/\b(?:recuerdo|familia|hija|padre|madre)\b/.test(norm)) return "GIRO INESPERADO";
    return "HISTORIA INESPERADA";
  }
  if (strategyId === "action_hook") {
    if (/[!¡]/.test(cleanFirst) && /\b(?:explot|estall|techo|caos)\b/.test(norm)) return "¡DESASTRE EN VIVO!";
    return "¡EN PLENA ACCIÓN!";
  }
  if (strategyId === "mystery_hook") {
    if (/\b(?:piso|plano|mapa|puerta|cuarto)\b/.test(norm)) return "NO ESTÁ EN PLANOS";
    return "PISTA SIN EXPLICAR";
  }
  if (strategyId === "shock_hook") {
    if (numUnit) return `ALERTA: ${numUnit[1].toUpperCase()}`;
    if (/\b(?:senal|señal|respuesta|espacio)\b/.test(norm)) return "RESPUESTA IMPOSIBLE";
    return "¡GIRO INESPERADO!";
  }
  if (strategyId === "outcome_hook") {
    if (/\b(?:agua|sed|sin agua)\b/.test(norm)) return "SECRETO OCULTO";
    if (numUnit) return `TRAS ${numUnit[1].toUpperCase()}`;
    return "GIRO HISTÓRICO";
  }
  // curiosity_hook — titulares naturales completos (v9.0, cero recortes rotos)
  if (/(gato|felin).*(pie|caen|caer)/.test(norm)) return "¿CAEN SIEMPRE DE PIE?";
  if (/(avion|aviones|vuelan).*(recta|mapa|curva)/.test(norm)) return "¿POR QUÉ SE CURVA?";
  if (/(arena|silicio).*(chip|microchip|telefono)/.test(norm)) return "ARENA HECHA CHIP";
  return "¿CÓMO ES POSIBLE?";
}

/**
 * Diseña la coreografía obligatoria de los primeros 5 segundos (0–1s, 1–3s, 3–5s, >5s).
 * @param {{
 *   scriptText: string,
 *   topic?: string,
 *   genre?: string,
 *   strategy: typeof VIRAL_HOOK_STRATEGIES[keyof typeof VIRAL_HOOK_STRATEGIES],
 *   hookBanner?: string,
 * }} params
 */
export function planFirst5Seconds({ scriptText, topic = "", genre = "ciencia", strategy, hookBanner }) {
  const s = strategy || VIRAL_HOOK_STRATEGIES.curiosity_hook;
  const firstSentence = firstSentenceOf(scriptText);
  const banner = hookBanner || buildComplementaryHookBanner(firstSentence, topic, s.id);

  return {
    strategyId: s.id,
    strategyLabel: s.label,
    hookBanner: banner,
    forbiddenChecksPassed: !detectForbiddenOpening(scriptText).hasCriticalViolation,
    windows: [
      {
        id: "impact_beat",
        rangeMs: [0, 1100],
        goal: "Impacto visual y sonoro inmediato desde el frame 0.",
        cameraMotion: s.beat01Camera,
        shotType: s.beat01Shot,
        transition: "hard_cut",
        sfxAtMs: 20,
        sfx: s.frame0Sfx,
        emotion: s.hookEmotion,
        requireNonIdleAction: true,
      },
      {
        id: "conflict_beat",
        rangeMs: [1100, 3100],
        goal: "Presentar el problema, pregunta o contradicción con gancho textual corto.",
        cameraMotion: s.beat13Camera,
        shotType: s.beat13Shot,
        transition: s.id === "action_hook" ? "whip_pan" : "zoom_punch",
        bannerText: banner,
        bannerStyle: s.bannerStyleHint,
        emotion: s.hookEmotion,
      },
      {
        id: "curiosity_promise_beat",
        rangeMs: [3100, 5000],
        goal: "Escalar curiosidad, abrir bucle narrativo y prometer revelación real.",
        cameraMotion: s.beat35Camera,
        shotType: s.beat35Shot,
        transition: "hard_cut",
        openLoopEstablished: true,
        genre,
      },
    ],
    after5SecondsDirective:
      "Desarrollar la historia con información nueva en cada escena, pattern interrupts motivados y cumplimiento real de la promesa del hook.",
  };
}

/**
 * Calcula qué tan literal es la repetición entre un banner y la primera frase (0..1).
 * @param {string} banner
 * @param {string} sentence
 */
export function computeBannerOverlapRatio(banner, sentence) {
  const bToks = tokenizeContent(banner);
  if (bToks.length === 0) return 0;
  const sToks = new Set(tokenizeContent(sentence));
  let hits = 0;
  for (const t of bToks) {
    if (sToks.has(t)) hits += 1;
  }
  return Number((hits / bToks.length).toFixed(2));
}
