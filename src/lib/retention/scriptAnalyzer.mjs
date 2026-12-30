/**
 * IAvideoPlataform 9.0 — AI Script Analyzer (Costo $0.00, 100% local y determinista).
 * Analiza el guion completo antes de renderizar y extrae:
 *   - Hook principal y alternativo (7 estrategias).
 *   - Conflicto central y promesa narrativa verificada (anti-clickbait).
 *   - Momentos de tensión, revelaciones, clímax y resolución.
 *   - Puntos donde puede caer la retención.
 *   - Reconstrucción automática de aperturas débiles sin alterar hechos ni cifras.
 *   - Guion dirigido con marcas de voz [EMOCION], [PAUSA], [ENFASIS] para edge-tts.
 */

import {
  buildComplementaryHookBanner,
  detectForbiddenOpening,
  planFirst5Seconds,
  selectViralHookStrategy,
  VIRAL_HOOK_STRATEGIES,
} from "./viralHookEngine.mjs";

const STOPWORDS_ES = new Set([
  "el", "la", "los", "las", "un", "una", "unos", "unas", "de", "del", "al", "a",
  "en", "con", "por", "para", "que", "qué", "y", "o", "pero", "si", "no", "es",
  "son", "fue", "era", "se", "su", "sus", "este", "esta", "estos", "estas",
  "como", "cómo", "cuando", "cuándo", "donde", "dónde", "todo", "toda", "mas",
  "más", "muy", "ya", "sin", "sobre", "entre", "hasta", "desde", "porque",
  "cada", "todos", "todas", "hay", "han", "había", "habia", "era", "eran",
]);

const SPANISH_NUM_WORDS = [
  "cero", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve",
  "diez", "veinte", "treinta", "cuarenta", "cincuenta", "cien", "ciento", "mil", "millones",
];

function stripDirectives(raw) {
  return String(raw || "")
    .replace(/\[[^\]]+\]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function norm(raw) {
  return String(raw || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function contentKeywords(raw) {
  return norm(stripDirectives(raw))
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !STOPWORDS_ES.has(w));
}

function extractNumbersSnapshot(raw) {
  const clean = norm(stripDirectives(raw));
  const digits = [...clean.matchAll(/\b\d+(?:[.,]\d+)?\b/g)].map((m) => m[0]);
  const numWords = SPANISH_NUM_WORDS.filter((nw) => new RegExp(`\\b${nw}\\b`).test(clean));
  return [...new Set([...digits, ...numWords])].sort();
}

function splitBeats(scriptText) {
  const clean = stripDirectives(scriptText);
  if (!clean) return [];
  return clean
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 6);
}

function inferBeatEmotion(text, idx, total, genre) {
  const n = norm(text);
  if (idx === total - 1 && /[¿?]/.test(text)) return "curiosidad";
  if (/\b(?:explot|estall|corri|urgente|rapido|desastre|fuego|impacto)\b/.test(n)) return "entusiasmo";
  if (/\b(?:miedo|sombra|oscur|peligro|borrad|nadie|detenido|tembl|abandonad|alerta|grito)\b/.test(n)) return "suspenso";
  if (/\b(?:sorpresa|imposible|increible|en realidad|descubri|brilla|secreto|verdad|revel)\b/.test(n)) return "sorpresa";
  if (/\b(?:lagrima|corazon|relojero|hija|madre|padre|recuerdo|espero|solo|nunca volvio|triste|roto)\b/.test(n)) return "tristeza";
  if (genre === "comedia" || /\b(?:risa|carcajada|gracios|loco|globo)\b/.test(n)) return "entusiasmo";
  if (genre === "misterio" || genre === "terror") return "suspenso";
  if (genre === "historia" || genre === "educacion") return "autoridad";
  return idx === 0 ? "curiosidad" : "autoridad";
}

function extractEmphasisPhrase(text) {
  const num = text.match(/\b(\d[\d,.]*\s*(?:%|años|anos|meses|días|dias|horas|segundos|metros|km|grados|millones|mil|toneladas)?)\b/i);
  if (num) return num[1].trim();
  const strong = text.match(/\b(imposible|secreto|oculto|borrado|verdad|explotó|descubrió|nunca|nadie|invisible|brilla|roto|detenido|espuma)\b/i);
  return strong ? strong[1] : null;
}

/**
 * Reconstruye un inicio débil (saludos o intros lentas) adelantando el dato/conflicto
 * más fuerte sin eliminar ni alterar cifras o hechos originales.
 * @param {string[]} beats
 * @param {string} strategyId
 */
function reconstructWeakOpening(beats, strategyId) {
  if (beats.length === 0) return { script: "", changed: false, method: "empty" };
  const first = beats[0];
  const rest = beats.slice(1);

  // Limpiar saludos y muletillas de la primera oración
  const stripped = first
    .replace(/^(?:¡?\s*hola[^,.!?;:]*[,.!?;:]\s*)/i, "")
    .replace(/^(?:bienvenidos?[^,.!?;:]*[,.!?;:]\s*)/i, "")
    .replace(/^(?:en este v[ií]deo\s+(?:te voy a|vamos a|les voy a)?\s*(?:contar|hablar|explicar)?\s*(?:sobre|de|cómo|como)?\s*)/i, "")
    .replace(/^(?:hoy\s+(?:vamos a|te voy a|les voy a)\s+(?:hablar|contar|explicar)\s*(?:sobre|de)?\s*)/i, "")
    .replace(/^(?:alguna vez te has preguntado\s*)/i, "¿")
    .trim();

  let newFirst = stripped;
  if (newFirst.startsWith("¿") && !newFirst.endsWith("?")) {
    newFirst = `${newFirst.replace(/[.!]$/, "")}?`;
  }
  if (newFirst.length > 0) {
    newFirst = newFirst[0].toUpperCase() + newFirst.slice(1);
  }

  // Si la primera oración tras limpiar es muy pobre o sigue siendo débil, buscar la mejor oración con conflicto/cifra
  if (newFirst.length < 18 && rest.length > 0) {
    let bestIdx = 0;
    let bestScore = -1;
    for (let i = 0; i < rest.length; i += 1) {
      const b = rest[i];
      const sc =
        (/[¿?¡!]/.test(b) ? 3 : 0) +
        (/\d/.test(b) ? 3 : 0) +
        (/\b(?:pero|nunca|nadie|imposible|secreto|oculto|explot|descubr|misterio|no )\b/i.test(b) ? 4 : 0);
      if (sc > bestScore) {
        bestScore = sc;
        bestIdx = i;
      }
    }
    const promoted = rest[bestIdx];
    const remaining = rest.filter((_, i) => i !== bestIdx);
    const tail = newFirst.length >= 6 ? [newFirst] : [];
    const rebuilt = [promoted, ...tail, ...remaining].join(" ");
    return { script: rebuilt, changed: true, method: `promoted_conflict_beat_${strategyId}` };
  }

  const rebuilt = [newFirst, ...rest].join(" ");
  return {
    script: rebuilt,
    changed: rebuilt !== beats.join(" "),
    method: `stripped_generic_intro_${strategyId}`,
  };
}

/**
 * Construye una versión dirigida para edge-tts sin tocar el script.txt original.
 * @param {string[]} beats
 * @param {string} genre
 * @param {Set<number>} revealIndices
 * @param {string} hookStrategyId
 */
function buildDirectedVoiceScript(beats, genre, _revealIndices, hookStrategyId) {
  const hookMeta = VIRAL_HOOK_STRATEGIES[hookStrategyId] || VIRAL_HOOK_STRATEGIES.curiosity_hook;
  let lastEmotion = "";
  return beats
    .map((beat, idx) => {
      const emotion = idx === 0 ? hookMeta.hookEmotion : inferBeatEmotion(beat, idx, beats.length, genre);
      // 9.0 — Emitir [EMOCION] solo cuando cambia respecto al bloque previo y NO dividir
      // en mitad de oración con [ENFASIS] (Edge TTS agrega ~450 ms de silencio por segmento).
      const emotionCue = emotion !== lastEmotion ? `[EMOCION: ${emotion}] ` : "";
      lastEmotion = emotion;
      const sfxCue = idx === 0 ? `[SFX: ${hookMeta.frame0Sfx}] ` : "";
      return `${emotionCue}${sfxCue}${beat}`;
    })
    .join(" ");
}

/**
 * Analiza un guion completo y genera inteligencia narrativa + hook + reconstrucción + directivas de voz.
 * @param {{
 *   scriptText: string,
 *   topic?: string,
 *   genre?: string,
 *   audience?: string,
 *   preferredHookStrategy?: string,
 *   usedStrategies?: string[],
 *   autoReconstructWeakOpening?: boolean,
 * }} params
 */
export function analyzeScriptNarrative(params) {
  const rawScript = String(params.scriptText || "").trim();
  const topic = String(params.topic || "").trim();
  const genre = String(params.genre || "ciencia").toLowerCase();
  const audience = String(params.audience || "general-curious");
  const originalBeats = splitBeats(rawScript);
  const originalNumbers = extractNumbersSnapshot(rawScript);

  const forbidden = detectForbiddenOpening(rawScript);
  const hookSelection = selectViralHookStrategy({
    scriptText: rawScript,
    topic,
    genre,
    audience,
    preferredHookStrategy: params.preferredHookStrategy,
    usedStrategies: params.usedStrategies,
  });

  const weakOpeningDetected =
    forbidden.hasCriticalViolation ||
    (originalBeats[0] ? originalBeats[0].split(/\s+/).length > 26 : true);

  const reconstruction = weakOpeningDetected
    ? reconstructWeakOpening(originalBeats, hookSelection.strategyId)
    : { script: originalBeats.join(" "), changed: false, method: "original_already_strong" };

  const reconstructedNumbers = extractNumbersSnapshot(reconstruction.script);
  const numbersPreserved = originalNumbers.every((n) => reconstructedNumbers.includes(n));
  const useReconstructed =
    weakOpeningDetected &&
    reconstruction.changed &&
    numbersPreserved &&
    params.autoReconstructWeakOpening !== false;

  const workingScript = useReconstructed ? reconstruction.script : stripDirectives(rawScript);
  const beats = splitBeats(workingScript);
  const n = Math.max(1, beats.length);

  const hookBanner = buildComplementaryHookBanner(
    beats[0] || topic,
    topic,
    hookSelection.strategyId
  );
  const first5SecondsPlan = planFirst5Seconds({
    scriptText: workingScript,
    topic,
    genre,
    strategy: hookSelection.strategy,
    hookBanner,
  });

  // Alternativa de apertura (runner-up distinto)
  const altStrategy =
    VIRAL_HOOK_STRATEGIES[hookSelection.runnerUpId] ||
    VIRAL_HOOK_STRATEGIES.contradiction_hook;
  const altBanner = buildComplementaryHookBanner(beats[0] || topic, topic, altStrategy.id);
  const altOpeningSuggestion =
    altStrategy.id === "curiosity_hook"
      ? `¿Sabías qué ocurre realmente con ${topic || "este caso"}?`
      : altStrategy.id === "contradiction_hook"
        ? `Casi todos lo imaginan mal: ${beats[0] || topic}`
        : altStrategy.id === "outcome_hook"
          ? `Al final, ${beats[Math.max(0, n - 2)] || beats[0] || topic}`
          : beats[0] || topic;

  // Detectar conflicto central, momentos de tensión, revelaciones, clímax y resolución
  const conflictIdx =
    beats.findIndex(
      (b, idx) =>
        idx <= Math.max(1, Math.floor(n * 0.45)) &&
        /\b(?:pero|sin embargo|no existe|no era|problema|error|peligro|borrad|en lugar de|confund|riesgo|imposible|mota de polvo|hambre|nunca|roto)\b/i.test(
          b
        )
    ) >= 0
      ? beats.findIndex(
          (b, idx) =>
            idx <= Math.max(1, Math.floor(n * 0.45)) &&
            /\b(?:pero|sin embargo|no existe|no era|problema|error|peligro|borrad|en lugar de|confund|riesgo|imposible|mota de polvo|hambre|nunca|roto)\b/i.test(
              b
            )
        )
      : Math.min(1, n - 1);

  const tensionMoments = [];
  const reveals = [];
  const revealIndices = new Set();

  for (let i = 0; i < beats.length; i += 1) {
    const bn = norm(beats[i]);
    if (
      /\b(?:pero|sin embargo|peligro|miedo|oscur|sombra|explot|estall|corri|hambre|alerta|detenido|imposible|doble|arruinaria|riesgo|nadie|lucha|grit)\b/.test(
        bn
      )
    ) {
      tensionMoments.push({ beatIndex: i, text: beats[i], approxProgressPct: Math.round((i / n) * 100) });
    }
    if (
      /\b(?:descubr|revel|en realidad|verdad|clave|secreto|ilumina|por fin|asi |calculo|respuesta|brilla|giro|ocult|era de|resulto|resulta|explica|por eso|gracia)\b/.test(
        bn
      ) ||
      (i >= Math.floor(n * 0.55) && i < n - 1)
    ) {
      reveals.push({
        beatIndex: i,
        kind: i >= Math.floor(n * 0.65) ? "main_reveal" : "partial_reveal",
        text: beats[i],
      });
      revealIndices.add(i);
    }
  }

  const climaxIdx =
    reveals.length > 0
      ? reveals[reveals.length - 1].beatIndex
      : Math.max(0, Math.min(n - 1, Math.floor(n * 0.72)));
  const resolutionIdx = Math.max(0, n - 1);

  // Verificación de promesa narrativa (anti-clickbait)
  const hookKw = contentKeywords(`${beats[0] || ""} ${topic}`);
  const bodyKw = new Set(contentKeywords(beats.slice(1).join(" ")));
  const endingKw = new Set(contentKeywords(`${beats[climaxIdx] || ""} ${beats[resolutionIdx] || ""}`));
  const sharedBody = hookKw.filter((k) => bodyKw.has(k));
  const sharedEnding = hookKw.filter((k) => endingKw.has(k));
  const promiseFulfilled =
    n <= 1 ||
    sharedBody.length >= 1 ||
    reveals.length > 0 ||
    /\b(?:por eso|asi|cuando|quien|entonces|resulta|respuesta|verdad)\b/i.test(
      `${beats[climaxIdx] || ""} ${beats[resolutionIdx] || ""}`
    );

  // Detectar riesgos de caída de retención
  const retentionDropRisks = [];
  if (weakOpeningDetected) {
    retentionDropRisks.push({
      beatIndex: 0,
      approxProgressPct: 0,
      severity: "critical",
      reason: forbidden.violations[0]?.message || "Inicio potencialmente lento.",
      fix: "Usar apertura reconstruida con impacto visual y conflicto en los primeros 3 s.",
    });
  }
  for (let i = 0; i < beats.length; i += 1) {
    const wc = beats[i].split(/\s+/).filter(Boolean).length;
    if (wc > 24) {
      retentionDropRisks.push({
        beatIndex: i,
        approxProgressPct: Math.round((i / n) * 100),
        severity: "medium",
        reason: `Oración extensa (${wc} palabras): riesgo de fatiga si no hay corte visual.`,
        fix: "Dividir en dos planos distintos anclados a palabras clave.",
      });
    }
    if (i > 0) {
      const kPrev = new Set(contentKeywords(beats[i - 1]));
      const kCur = contentKeywords(beats[i]);
      if (kCur.length >= 3 && kPrev.size >= 3) {
        const inter = kCur.filter((k) => kPrev.has(k)).length;
        const jaccard = inter / new Set([...kPrev, ...kCur]).size;
        if (jaccard > 0.62) {
          retentionDropRisks.push({
            beatIndex: i,
            approxProgressPct: Math.round((i / n) * 100),
            severity: "medium",
            reason: `Posible repetición de información (similitud ${(jaccard * 100).toFixed(0)}% con frase anterior).`,
            fix: "Aportar un dato nuevo, reacción o cambio de escenario.",
          });
        }
      }
    }
  }
  if (!/[¿?]|\b(?:comenta|cu[eé]ntame|opinas|har[ií]as|atrev)\b/i.test(beats[resolutionIdx] || "")) {
    retentionDropRisks.push({
      beatIndex: resolutionIdx,
      approxProgressPct: 95,
      severity: "low",
      reason: "El cierre no deja pregunta o invitación natural.",
      fix: "Añadir una pregunta breve conectada al conflicto central.",
    });
  }

  const estimatedHookScore = Math.max(
    0,
    Math.min(
      100,
      Math.round(
        (forbidden.hasCriticalViolation && !useReconstructed ? 35 : 88) +
          (hookSelection.confidence * 10) -
          (beats[0] && beats[0].split(/\s+/).length > 22 ? 12 : 0)
      )
    )
  );

  const directedScriptWithVoiceCues = buildDirectedVoiceScript(
    beats,
    genre,
    revealIndices,
    hookSelection.strategyId
  );

  return {
    version: "script-analyzer-9.0",
    genre,
    audience,
    beatCount: beats.length,
    beats,
    factsSnapshot: {
      originalNumbers,
      reconstructedNumbers,
    },
    forbiddenOpeningCheck: forbidden,
    weakOpeningDetected,
    primaryHook: {
      strategyId: hookSelection.strategyId,
      label: hookSelection.strategy.label,
      confidence: hookSelection.confidence,
      rationale: hookSelection.rationale,
      openingSentence: beats[0] || "",
      hookBanner,
      first5SecondsPlan,
      estimatedHookScore,
      isEstimate: true,
    },
    alternativeHook: {
      strategyId: altStrategy.id,
      label: altStrategy.label,
      hookBanner: altBanner,
      suggestedOpeningSentence: altOpeningSuggestion,
    },
    centralConflict: {
      beatIndex: conflictIdx,
      statement: beats[conflictIdx] || beats[0] || topic,
    },
    narrativePromise: {
      statement: beats[0] || topic,
      keywords: hookKw.slice(0, 6),
      establishedInFirst5s: beats.length > 0 && !forbidden.hasCriticalViolation || useReconstructed,
      fulfilledInEnding: promiseFulfilled,
      bodyKeywordMatches: sharedBody.slice(0, 5),
      endingKeywordMatches: sharedEnding.slice(0, 5),
      fulfillmentEvidence:
        sharedEnding.length > 0
          ? `Keywords compartidas con clímax/cierre: ${sharedEnding.slice(0, 4).join(", ")}.`
          : beats[climaxIdx] || "",
    },
    tensionMoments,
    reveals,
    climax: {
      beatIndex: climaxIdx,
      statement: beats[climaxIdx] || "",
    },
    resolution: {
      beatIndex: resolutionIdx,
      statement: beats[resolutionIdx] || "",
    },
    retentionDropRisks,
    reconstructedScript: reconstruction.script,
    reconstructionMeta: {
      applied: useReconstructed,
      changed: reconstruction.changed,
      method: reconstruction.method,
      factPreservationCheck: {
        preserved: numbersPreserved,
        originalNumbers,
        reconstructedNumbers,
      },
    },
    recommendedScriptForProduction: workingScript,
    directedScriptWithVoiceCues,
    metricsDisclaimer:
      "estimatedHookScore es una estimación heurística local (isEstimate: true), NO retención real de TikTok/YouTube/Instagram.",
  };
}
