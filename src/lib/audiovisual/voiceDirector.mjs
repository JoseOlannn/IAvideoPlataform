/**
 * Fase 3 — Voice Performance Director (Costo $0 · Edge TTS).
 * Catálogo curado de voces reales en español verificadas con `edge-tts --list-voices`
 * y perfiles de ritmo/tono/pausas honestos sobre las capacidades reales de Edge TTS.
 */

export const HONEST_EDGE_TTS_LIMITATION =
  "Edge TTS gratuito NO soporta estilos emocionales SSML (mstts:express-as) para voces en español. " +
  "La interpretación contextual se construye de forma realista con: (1) selección de voz/timbre/acento, " +
  "(2) redacción y longitud de frases, (3) pausas estratégicas [PAUSA]/[ENFASIS], y (4) ajustes sutiles de rate y pitch.";

/**
 * @typedef {Object} VoiceEntry
 * @property {string} id
 * @property {"male" | "female"} gender
 * @property {string} locale
 * @property {string} label
 * @property {string} timbre
 * @property {string[]} bestGenres
 */

/** @type {VoiceEntry[]} */
export const SPANISH_VOICE_CATALOG = [
  { id: "es-MX-JorgeNeural", gender: "male", locale: "es-MX", label: "Jorge (México)", timbre: "claro_versatil", bestGenres: ["ciencia", "educacion", "tecnologia", "aventura"] },
  { id: "es-MX-DaliaNeural", gender: "female", locale: "es-MX", label: "Dalia (México)", timbre: "expresiva_cercana", bestGenres: ["misterio", "terror", "historia", "educacion", "motivacion"] },
  { id: "es-ES-AlvaroNeural", gender: "male", locale: "es-ES", label: "Álvaro (España)", timbre: "documental_sereno", bestGenres: ["documental", "ciencia", "historia", "misterio"] },
  { id: "es-ES-ElviraNeural", gender: "female", locale: "es-ES", label: "Elvira (España)", timbre: "sobria_narrativa", bestGenres: ["documental", "misterio", "historia", "ciencia"] },
  { id: "es-CO-GonzaloNeural", gender: "male", locale: "es-CO", label: "Gonzalo (Colombia)", timbre: "energetico_dinamico", bestGenres: ["aventura", "tecnologia", "motivacion", "educacion"] },
  { id: "es-CO-SalomeNeural", gender: "female", locale: "es-CO", label: "Salomé (Colombia)", timbre: "calida_agil", bestGenres: ["aventura", "educacion", "motivacion", "ciencia"] },
  { id: "es-AR-TomasNeural", gender: "male", locale: "es-AR", label: "Tomás (Argentina)", timbre: "grave_cinematografico", bestGenres: ["misterio", "terror", "documental", "historia"] },
  { id: "es-AR-ElenaNeural", gender: "female", locale: "es-AR", label: "Elena (Argentina)", timbre: "intima_calma", bestGenres: ["historia", "misterio", "terror", "documental"] },
  { id: "es-US-AlonsoNeural", gender: "male", locale: "es-US", label: "Alonso (Neutro US)", timbre: "noticioso_preciso", bestGenres: ["tecnologia", "documental", "ciencia"] },
  { id: "es-US-PalomaNeural", gender: "female", locale: "es-US", label: "Paloma (Neutro US)", timbre: "clara_profesional", bestGenres: ["educacion", "tecnologia", "documental"] },
  { id: "es-CL-LorenzoNeural", gender: "male", locale: "es-CL", label: "Lorenzo (Chile)", timbre: "firme_juvenil", bestGenres: ["aventura", "tecnologia", "ciencia"] },
  { id: "es-CL-CatalinaNeural", gender: "female", locale: "es-CL", label: "Catalina (Chile)", timbre: "suave_storytelling", bestGenres: ["historia", "educacion", "misterio"] },
  { id: "es-PE-AlexNeural", gender: "male", locale: "es-PE", label: "Alex (Perú)", timbre: "equilibrado_claro", bestGenres: ["educacion", "historia", "documental"] },
  { id: "es-PE-CamilaNeural", gender: "female", locale: "es-PE", label: "Camila (Perú)", timbre: "calida_didactica", bestGenres: ["educacion", "ciencia", "historia"] },
];

/**
 * @typedef {Object} EmotionProfile
 * @property {string} id
 * @property {string[]} aliases
 * @property {string} rate
 * @property {string} pitch
 * @property {number} prePauseMs
 * @property {number} postPauseMs
 * @property {string} writingGuidance
 */

/** @type {Record<string, EmotionProfile>} */
export const EMOTION_PROFILES = {
  curiosidad: {
    id: "curiosidad",
    aliases: ["curiosity", "curioso"],
    rate: "+3%",
    pitch: "+2Hz",
    prePauseMs: 90,
    postPauseMs: 180,
    writingGuidance: "Usa preguntas cortas y contrastes inmediatos.",
  },
  sorpresa: {
    id: "sorpresa",
    aliases: ["surprise", "asombro", "shock"],
    rate: "+6%",
    pitch: "+4Hz",
    prePauseMs: 140,
    postPauseMs: 220,
    writingGuidance: "Antecede el dato con una pausa breve y frase corta de impacto.",
  },
  suspenso: {
    id: "suspenso",
    aliases: ["suspense", "tension", "misterio", "terror"],
    rate: "-8%",
    pitch: "-5Hz",
    prePauseMs: 240,
    postPauseMs: 360,
    writingGuidance: "Fragmenta las oraciones en golpes de 3-6 palabras con silencios.",
  },
  entusiasmo: {
    id: "entusiasmo",
    aliases: ["enthusiasm", "energia", "aventura", "alegria"],
    rate: "+9%",
    pitch: "+3Hz",
    prePauseMs: 40,
    postPauseMs: 110,
    writingGuidance: "Verbos activos, cadencia ascendente y cierre energético.",
  },
  tranquilidad: {
    id: "tranquilidad",
    aliases: ["calm", "calma", "sereno", "paz"],
    rate: "-6%",
    pitch: "-1Hz",
    prePauseMs: 160,
    postPauseMs: 280,
    writingGuidance: "Oraciones fluidas, pausas amplias y tono contemplativo.",
  },
  tristeza: {
    id: "tristeza",
    aliases: ["sadness", "melancolia", "triste"],
    rate: "-10%",
    pitch: "-4Hz",
    prePauseMs: 220,
    postPauseMs: 380,
    writingGuidance: "Ritmo lento, vocabulario sobrio y silencio final.",
  },
  urgencia: {
    id: "urgencia",
    aliases: ["urgency", "urgente", "alerta"],
    rate: "+11%",
    pitch: "+2Hz",
    prePauseMs: 30,
    postPauseMs: 120,
    writingGuidance: "Frases directas en presente sin conectores innecesarios.",
  },
  autoridad: {
    id: "autoridad",
    aliases: ["documentary_authority", "documental", "serio", "autoridad_documental"],
    rate: "-2%",
    pitch: "-3Hz",
    prePauseMs: 120,
    postPauseMs: 220,
    writingGuidance: "Datos precisos, dicción pausada y afirmaciones firmes.",
  },
};

/**
 * @param {string} raw
 * @returns {EmotionProfile}
 */
export function resolveEmotionProfile(raw) {
  const key = String(raw || "").trim().toLowerCase();
  if (EMOTION_PROFILES[key]) return EMOTION_PROFILES[key];
  for (const profile of Object.values(EMOTION_PROFILES)) {
    if (profile.aliases.includes(key)) return profile;
  }
  return EMOTION_PROFILES.autoridad;
}

/**
 * Planifica una voz principal consistente para el proyecto (salvo `allowMultiVoice: true`).
 * @param {{
 *   genre?: string,
 *   genderPreference?: "male" | "female" | "any",
 *   localePreference?: string,
 *   preferredVoice?: string,
 *   emotionArc?: string[],
 *   allowMultiVoice?: boolean,
 *   seed?: string,
 *   memory?: import("./audioMemory.mjs").AudioMemory | null,
 * }} [params]
 */
export function planVoicePerformance(params = {}) {
  const genre = String(params.genre || "ciencia").toLowerCase();
  const genderPref = params.genderPreference || "any";
  const localePref = params.localePreference || "";

  let pool = SPANISH_VOICE_CATALOG.filter((v) => v.bestGenres.includes(genre));
  if (genderPref === "male" || genderPref === "female") {
    const gendered = pool.filter((v) => v.gender === genderPref);
    if (gendered.length > 0) pool = gendered;
    else pool = SPANISH_VOICE_CATALOG.filter((v) => v.gender === genderPref);
  }
  if (localePref) {
    const localized = pool.filter((v) => v.locale.toLowerCase() === localePref.toLowerCase());
    if (localized.length > 0) pool = localized;
  }
  if (pool.length === 0) pool = SPANISH_VOICE_CATALOG;

  const candidateIds = pool.map((v) => v.id);
  const preferredId =
    params.preferredVoice && SPANISH_VOICE_CATALOG.some((v) => v.id === params.preferredVoice)
      ? params.preferredVoice
      : candidateIds[0];

  const chosenVoiceId = params.memory
    ? params.memory.pickLeastUsed("voiceId", candidateIds, preferredId, {
        narrativeRequired: Boolean(params.preferredVoice),
        seed: params.seed || `${genre}:${genderPref}`,
      })
    : preferredId;

  const voiceEntry =
    SPANISH_VOICE_CATALOG.find((v) => v.id === chosenVoiceId) || SPANISH_VOICE_CATALOG[0];

  const rawArc =
    Array.isArray(params.emotionArc) && params.emotionArc.length > 0
      ? params.emotionArc
      : genre === "terror" || genre === "misterio"
        ? ["suspenso", "curiosidad", "suspenso", "sorpresa"]
        : genre === "aventura"
          ? ["entusiasmo", "urgencia", "sorpresa", "tranquilidad"]
          : ["curiosidad", "autoridad", "sorpresa", "autoridad"];

  const emotionProfiles = rawArc.map((e) => resolveEmotionProfile(e));
  const primaryEmotion = emotionProfiles[0];

  return {
    voiceId: voiceEntry.id,
    gender: voiceEntry.gender,
    locale: voiceEntry.locale,
    label: voiceEntry.label,
    timbre: voiceEntry.timbre,
    baseRate: primaryEmotion.rate,
    basePitch: primaryEmotion.pitch,
    voiceLocked: !params.allowMultiVoice,
    allowMultiVoice: Boolean(params.allowMultiVoice),
    emotionArc: emotionProfiles.map((p) => p.id),
    emotionProfiles,
    capabilities: {
      supportsNativeSsmlEmotion: false,
      supportsRateAndPitch: true,
      supportsWordBoundary: true,
      supportsPausesAndEmphasis: true,
      honestNote: HONEST_EDGE_TTS_LIMITATION,
    },
  };
}
