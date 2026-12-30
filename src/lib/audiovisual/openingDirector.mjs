/**
 * Fase 2 — Opening Director (Costo $0).
 * Diseña 8 arquetipos de apertura distintos sincronizando primer impacto visual,
 * voz y sonido desde el frame 0, evitando intros institucionales repetitivas.
 */

/**
 * @typedef {Object} OpeningArchetype
 * @property {string} id
 * @property {string} label
 * @property {string[]} bestGenres
 * @property {boolean} skipTitleCard
 * @property {string} hookEmotion
 * @property {string} defaultSfx
 * @property {string} cameraMotion
 * @property {string} shotType
 * @property {number} musicEntryDelayMs
 * @property {string} musicOpeningMode
 * @property {string} visualDirective
 * @property {string} voiceDirective
 */

/** @type {Record<string, OpeningArchetype>} */
export const OPENING_ARCHETYPES = {
  cold_open: {
    id: "cold_open",
    label: "Cold open directo",
    bestGenres: ["historia", "documental", "aventura", "misterio"],
    skipTitleCard: true,
    hookEmotion: "urgencia",
    defaultSfx: "sub_drop",
    cameraMotion: "push_in_lento",
    shotType: "close_up",
    musicEntryDelayMs: 650,
    musicOpeningMode: "drop_after_voice",
    visualDirective: "Entra en mitad del momento crítico sin título previo; sujeto ocupa >55% del cuadro.",
    voiceDirective: "Primera frase corta (<9 palabras) en presente, sin saludos.",
  },
  provocative_question: {
    id: "provocative_question",
    label: "Pregunta provocadora",
    bestGenres: ["ciencia", "educacion", "tecnologia", "motivacion"],
    skipTitleCard: true,
    hookEmotion: "curiosidad",
    defaultSfx: "crystal_ping",
    cameraMotion: "zoom_in",
    shotType: "medium_close",
    musicEntryDelayMs: 0,
    musicOpeningMode: "soft_pulse_immediate",
    visualDirective: "Contraste visual entre lo cotidiano y la anomalía que plantea la pregunta.",
    voiceDirective: "Entonación interrogativa directa y pausa breve (320 ms) tras la pregunta.",
  },
  immediate_action: {
    id: "immediate_action",
    label: "Escena de acción inmediata",
    bestGenres: ["aventura", "tecnologia", "ciencia"],
    skipTitleCard: true,
    hookEmotion: "entusiasmo",
    defaultSfx: "jet_flyby",
    cameraMotion: "whip_pan",
    shotType: "tracking",
    musicEntryDelayMs: 0,
    musicOpeningMode: "percussive_hit",
    visualDirective: "Personaje u objeto ya en desplazamiento rápido desde el frame 0 con parallax activo.",
    voiceDirective: "Ritmo ágil, verbos de movimiento y energía desde la primera sílaba.",
  },
  mystery_tease: {
    id: "mystery_tease",
    label: "Misterio y señal extraña",
    bestGenres: ["misterio", "terror", "historia"],
    skipTitleCard: true,
    hookEmotion: "suspenso",
    defaultSfx: "metal_creak",
    cameraMotion: "dolly_out",
    shotType: "close_up",
    musicEntryDelayMs: 900,
    musicOpeningMode: "ambient_drone_first",
    visualDirective: "Detalle inquietante iluminado parcialmente; revelar entorno lentamente al alejar cámara.",
    voiceDirective: "Frase pausada con [PAUSA] estratégica de 450 ms antes del dato clave.",
  },
  visual_reveal: {
    id: "visual_reveal",
    label: "Revelación visual progresiva",
    bestGenres: ["documental", "ciencia", "historia", "aventura"],
    skipTitleCard: true,
    hookEmotion: "sorpresa",
    defaultSfx: "resonant_swell",
    cameraMotion: "rack_focus",
    shotType: "detail",
    musicEntryDelayMs: 250,
    musicOpeningMode: "harmonic_swell",
    visualDirective: "Arranca desenfocado o en silueta y revela el sujeto principal en menos de 1.2 s.",
    voiceDirective: "Nombra lo que aparece justo cuando se aclara el enfoque.",
  },
  visual_experiment: {
    id: "visual_experiment",
    label: "Experimento visual en vivo",
    bestGenres: ["ciencia", "educacion", "tecnologia"],
    skipTitleCard: true,
    hookEmotion: "autoridad",
    defaultSfx: "lab_hum_pulse",
    cameraMotion: "push_in_lento",
    shotType: "detail",
    musicEntryDelayMs: 300,
    musicOpeningMode: "clean_arpeggio",
    visualDirective: "Muestra el fenómeno físico o mecanismo en acción desde el primer segundo con diagrama vivo.",
    voiceDirective: "Promete lo que el espectador está viendo ocurrir frente a sus ojos.",
  },
  impact_narration: {
    id: "impact_narration",
    label: "Narración de alto impacto",
    bestGenres: ["documental", "motivacion", "historia", "terror"],
    skipTitleCard: true,
    hookEmotion: "autoridad",
    defaultSfx: "deep_boom",
    cameraMotion: "zoom_in",
    shotType: "close_up",
    musicEntryDelayMs: 800,
    musicOpeningMode: "silent_then_strings",
    visualDirective: "Plano sobrio de alto contraste; primer impacto sonoro cae sobre el verbo principal.",
    voiceDirective: "Afirmación concreta y verificable; cero relleno institucional.",
  },
  unexpected_situation: {
    id: "unexpected_situation",
    label: "Situación inesperada",
    bestGenres: ["misterio", "aventura", "educacion", "historia"],
    skipTitleCard: true,
    hookEmotion: "sorpresa",
    defaultSfx: "glass_tap",
    cameraMotion: "handheld",
    shotType: "medium_close",
    musicEntryDelayMs: 400,
    musicOpeningMode: "quirky_or_tense_cue",
    visualDirective: "Un elemento fuera de lugar aparece en primer plano y dispara la reacción inmediata.",
    voiceDirective: "Describe la contradicción al instante para activar curiosidad abierta.",
  },
};

export const OPENING_IDS = Object.keys(OPENING_ARCHETYPES);

/**
 * Mapeo directo de las 7 estrategias del Viral Hook Engine (9.0) a arquetipos de apertura.
 */
export const HOOK_TO_OPENING_MAP = {
  curiosity_hook: "provocative_question",
  shock_hook: "unexpected_situation",
  mystery_hook: "mystery_tease",
  action_hook: "immediate_action",
  emotional_hook: "impact_narration",
  contradiction_hook: "visual_reveal",
  outcome_hook: "cold_open",
};

/**
 * Selecciona una apertura única adecuada al tema, género y memoria sonora previa.
 * @param {{
 *   genre?: string,
 *   topic?: string,
 *   emotion?: string,
 *   audience?: string,
 *   storyType?: string,
 *   retentionGoal?: string,
 *   preferredOpening?: string,
 *   hookStrategy?: string,
 *   memory?: import("./audioMemory.mjs").AudioMemory | null,
 * }} [params]
 */
export function planOpening(params = {}) {
  const genre = String(params.genre || "ciencia").toLowerCase();
  const candidates = Object.values(OPENING_ARCHETYPES)
    .filter((a) => a.bestGenres.includes(genre))
    .map((a) => a.id);
  const pool = candidates.length > 0 ? candidates : OPENING_IDS;
  const hookMapped =
    params.hookStrategy && HOOK_TO_OPENING_MAP[params.hookStrategy]
      ? HOOK_TO_OPENING_MAP[params.hookStrategy]
      : null;
  const preferred =
    params.preferredOpening && OPENING_ARCHETYPES[params.preferredOpening]
      ? params.preferredOpening
      : hookMapped && OPENING_ARCHETYPES[hookMapped]
        ? hookMapped
        : pool[0];

  const chosenId = hookMapped
    ? preferred
    : params.memory
      ? params.memory.pickLeastUsed("openingType", pool, preferred, {
          seed: `${params.topic || ""}:${genre}:${params.storyType || ""}`,
        })
      : preferred;

  const archetype = OPENING_ARCHETYPES[chosenId] || OPENING_ARCHETYPES.cold_open;

  return {
    type: archetype.id,
    label: archetype.label,
    skipTitleCard: archetype.skipTitleCard,
    avoidInstitutionalIntro: true,
    hookEmotion: params.emotion || archetype.hookEmotion,
    audience: params.audience || "general-curious",
    retentionGoal: params.retentionGoal || "hold_first_3s",
    frame0Impact: {
      atMs: 0,
      sfx: archetype.defaultSfx,
      cameraMotion: archetype.cameraMotion,
      shotType: archetype.shotType,
      voiceCue: `[EMOCION: ${params.emotion || archetype.hookEmotion}]`,
      musicEntryDelayMs: archetype.musicEntryDelayMs,
      musicOpeningMode: archetype.musicOpeningMode,
      visualDirective: archetype.visualDirective,
      voiceDirective: archetype.voiceDirective,
    },
    scriptPrefixCue: `[EMOCION: ${params.emotion || archetype.hookEmotion}] [SFX: ${archetype.defaultSfx}]`,
  };
}
