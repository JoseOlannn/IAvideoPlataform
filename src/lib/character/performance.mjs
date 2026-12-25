/**
 * Character Performance Engine (Sección B).
 * Sincronización labial (visemas en español) y actuación semántica según el diálogo.
 */

const ALERT_WORDS = /(peligro|alerta|apag|fren|golpe|colapso|destru|muert|riesgo|tormenta|oscur|emergencia|fuego|impacto|radiaci|caíd|error|explot)/i;
const WONDER_WORDS = /(increíble|universo|galaxia|estrella|neurona|cerebro|adn|genoma|millones|billones|kilómetros|segundos|misterio|secreto|código|tiempo|futuro|infinito)/i;
const POSITIVE_WORDS = /(vida|vivo|suerte|descubr|logr|soluci|esperanza|brilla|calma|equilibrio|gracias|maravilla)/i;
const QUESTION_WORDS = /[?¿]|(por qué|cómo|qué pasaría|cuál|cuándo|quién)/i;

/**
 * Clasifica el visema labial actual leyendo la vocal/consonante correspondiente
 * al progreso (0..1) dentro de la palabra hablada en español.
 */
export function classifyMouthViseme(word, progress = 0.5) {
  const clean = String(word || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z]/g, "");

  if (!clean) return "closed";

  const clamped = Math.max(0, Math.min(0.999, Number(progress) || 0));
  const idx = Math.min(clean.length - 1, Math.floor(clamped * clean.length));
  const ch = clean[idx];

  if (ch === "a") return "wide_a";
  if (ch === "o" || ch === "u") return "round_o";
  if (ch === "e" || ch === "i") return "smile_e";
  if (ch === "m" || ch === "b" || ch === "p") return "closed";
  if (ch === "f" || ch === "v" || ch === "s" || ch === "z") return "narrow_f";

  // Buscar vocal cercana si cae en consonante neutra
  const next = clean[idx + 1] || clean[idx - 1];
  if (next === "a") return "wide_a";
  if (next === "o" || next === "u") return "round_o";
  if (next === "e" || next === "i") return "smile_e";
  return "narrow_f";
}

/**
 * Deriva ajustes sutiles de actuación (mirada, inclinación, cejas, intensidad gestual)
 * según el significado real del diálogo, no solo temporizadores aleatorios.
 */
export function inferDialoguePerformance(activeWord, contextText = "") {
  const sample = `${activeWord || ""} ${contextText || ""}`.trim();
  if (!sample) {
    return {
      mood: "calm",
      headTiltBoost: 0,
      gazeBiasX: 0,
      gazeBiasY: 0,
      gestureIntensity: 1.0,
      browLift: 0,
    };
  }

  if (ALERT_WORDS.test(sample)) {
    return {
      mood: "alert",
      headTiltBoost: -3.5,
      gazeBiasX: 1.6,
      gazeBiasY: -0.8,
      gestureIntensity: 1.45,
      browLift: -2,
    };
  }
  if (QUESTION_WORDS.test(sample)) {
    return {
      mood: "curious",
      headTiltBoost: 5.5,
      gazeBiasX: 1.2,
      gazeBiasY: -1.4,
      gestureIntensity: 1.2,
      browLift: 3,
    };
  }
  if (WONDER_WORDS.test(sample)) {
    return {
      mood: "wonder",
      headTiltBoost: -2.0,
      gazeBiasX: 0,
      gazeBiasY: -1.8,
      gestureIntensity: 1.3,
      browLift: 2.5,
    };
  }
  if (POSITIVE_WORDS.test(sample)) {
    return {
      mood: "positive",
      headTiltBoost: 2.5,
      gazeBiasX: 0,
      gazeBiasY: -0.4,
      gestureIntensity: 1.15,
      browLift: 1.2,
    };
  }
  return {
    mood: "neutral",
    headTiltBoost: 0,
    gazeBiasX: 0,
    gazeBiasY: 0,
    gestureIntensity: 1.0,
    browLift: 0,
  };
}

