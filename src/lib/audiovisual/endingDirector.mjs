/**
 * Fase 8 — Ending Director (Costo $0).
 * 6 cierres contextuales que eliminan el CTA genérico idéntico al final de cada video.
 */

/**
 * @typedef {Object} EndingArchetype
 * @property {string} id
 * @property {string} label
 * @property {string[]} bestGenres
 * @property {string} musicResolution
 * @property {string} finalSfx
 * @property {string} closingEmotion
 * @property {number} visualHoldMs
 * @property {string} narrativeDirective
 */

/** @type {Record<string, EndingArchetype>} */
export const ENDING_ARCHETYPES = {
  final_revelation: {
    id: "final_revelation",
    label: "Revelación final",
    bestGenres: ["ciencia", "documental", "misterio", "historia"],
    musicResolution: "resolve_swell",
    finalSfx: "resonant_swell",
    closingEmotion: "sorpresa",
    visualHoldMs: 1400,
    narrativeDirective: "Cierra con el dato o giro que reinterpreta la apertura sin pedir likes genéricos.",
  },
  cinematic_conclusion: {
    id: "cinematic_conclusion",
    label: "Conclusión cinematográfica",
    bestGenres: ["aventura", "documental", "historia", "motivacion"],
    musicResolution: "warm_fade",
    finalSfx: "horizon_chord",
    closingEmotion: "tranquilidad",
    visualHoldMs: 1800,
    narrativeDirective: "Aleja la cámara lentamente hacia el horizonte mientras la música resuelve.",
  },
  reflective_question: {
    id: "reflective_question",
    label: "Pregunta reflexiva",
    bestGenres: ["educacion", "ciencia", "tecnologia", "motivacion"],
    musicResolution: "open_tail",
    finalSfx: "crystal_ping",
    closingEmotion: "curiosidad",
    visualHoldMs: 1200,
    narrativeDirective: "Deja una pregunta específica nacida del tema, nunca un '¿tú qué opinas?' vacío.",
  },
  cliffhanger_suspense: {
    id: "cliffhanger_suspense",
    label: "Cliffhanger de suspenso",
    bestGenres: ["terror", "misterio"],
    musicResolution: "abrupt_cut",
    finalSfx: "sub_drop",
    closingEmotion: "suspenso",
    visualHoldMs: 1100,
    narrativeDirective: "Corta la música de golpe sobre un último sonido inquietante o frase sin cerrar.",
  },
  visual_summary: {
    id: "visual_summary",
    label: "Resumen visual rápido",
    bestGenres: ["educacion", "tecnologia", "ciencia"],
    musicResolution: "clean_cadence",
    finalSfx: "chime_complete",
    closingEmotion: "autoridad",
    visualHoldMs: 1500,
    narrativeDirective: "Muestra en un solo golpe visual la idea central antes del fundido.",
  },
  emotional_closure: {
    id: "emotional_closure",
    label: "Cierre emocional",
    bestGenres: ["historia", "motivacion", "aventura"],
    musicResolution: "warm_fade",
    finalSfx: "soft_breath_pad",
    closingEmotion: "tristeza",
    visualHoldMs: 1900,
    narrativeDirective: "Prioriza el silencio y la respiración del personaje para dejar huella.",
  },
};

export const ENDING_IDS = Object.keys(ENDING_ARCHETYPES);

/**
 * Selecciona un cierre contextual coherente con el género, la apertura y la memoria sonora.
 * @param {{
 *   genre?: string,
 *   topic?: string,
 *   openingType?: string,
 *   emotion?: string,
 *   preferredEnding?: string,
 *   memory?: import("./audioMemory.mjs").AudioMemory | null,
 * }} [params]
 */
export function planEnding(params = {}) {
  const genre = String(params.genre || "ciencia").toLowerCase();
  const candidates = Object.values(ENDING_ARCHETYPES)
    .filter((e) => e.bestGenres.includes(genre))
    .map((e) => e.id);
  const pool = candidates.length > 0 ? candidates : ENDING_IDS;
  const preferred =
    params.preferredEnding && ENDING_ARCHETYPES[params.preferredEnding]
      ? params.preferredEnding
      : pool[0];

  const chosenId = params.memory
    ? params.memory.pickLeastUsed("endingType", pool, preferred, {
        seed: `${params.topic || ""}:${params.openingType || ""}:${genre}`,
      })
    : preferred;

  const archetype = ENDING_ARCHETYPES[chosenId] || OPENING_FALLBACK;

  return {
    type: archetype.id,
    label: archetype.label,
    musicResolution: archetype.musicResolution,
    finalSfx: archetype.finalSfx,
    closingEmotion: params.emotion || archetype.closingEmotion,
    visualHoldMs: archetype.visualHoldMs,
    narrativeDirective: archetype.narrativeDirective,
    scriptSuffixCue: `[EMOCION: ${params.emotion || archetype.closingEmotion}] [SFX: ${archetype.finalSfx}]`,
  };
}

const OPENING_FALLBACK = ENDING_ARCHETYPES.final_revelation;
