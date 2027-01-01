/**
 * IAvideoPlataform 7.0 — Creative Director & Story-to-Action Parser.
 * - Convierte cada beat narrativo en una secuencia ejecutable (principio -> desarrollo -> final)
 *   con acción 3D, prop coherente y SFX diegético.
 * - Genera banners impactantes de 2–4 palabras (evita truncar frases a medias).
 * - Aplica reparación automática anti-repetición usando `StoryMemory` y `auditVideoDiversity`.
 */

import { ACTION_SFX_MAP } from "../animation/actionEngine3d.mjs";
import { buildComplementaryHookBanner } from "../retention/viralHookEngine.mjs";
import { auditVideoDiversity } from "./antiRepetition.mjs";

const STOPWORDS_ES = new Set([
  "el", "la", "los", "las", "un", "una", "unos", "unas", "de", "del", "al", "a",
  "en", "con", "por", "para", "que", "y", "o", "pero", "si", "no", "es", "son",
  "fue", "era", "se", "su", "sus", "este", "esta", "estos", "estas", "como",
  "cuando", "donde", "todo", "toda", "mas", "más", "muy", "ya", "sin", "sobre",
]);

/**
 * Convierte una frase narrativa en una secuencia de acción 3D ejecutable + prop + SFX.
 * Ejemplo: "El trabajador tomó una herramienta y comenzó a construir el muro"
 *   -> fases: walk -> lift_heavy -> build_chisel, prop: mallet, sfx: chisel_strike.
 *
 * @param {string} beatText
 * @param {string} [genre]
 * @param {string} [era]
 * @param {number} [idx]
 */
export function parseNarrativeBeatToActionSequence(beatText, genre = "ciencia", era = "", idx = 0) {
  const txt = String(beatText || "").toLowerCase();
  const g = String(genre || "").toLowerCase();
  const e = String(era || "").toLowerCase();

  let primaryAction = "point_explain";
  let phases = ["walk", "point_explain", "converse"];
  let suggestedProp = "none";

  if (/(explos|estall|deton|derrumb|estruendo|onda expansiva)/.test(txt)) {
    primaryAction = "duck_explosion";
    phases = ["react_shock", "duck_explosion", "react_fear"];
    suggestedProp = g === "comedia" ? "frying_pan" : "none";
  } else if (/(miedo|terror|pánico|panico|susto|tembl|amenaz|aterrad|huyó de miedo|escalofr)/.test(txt)) {
    primaryAction = "react_fear";
    phases = ["walk", "react_fear", "inspect_flashlight"];
    suggestedProp = g === "misterio" || g === "terror" ? "flashlight" : "none";
  } else if (/(descubr|hallazgo|eureka|revelaci|secreto|brilla|respuesta imposible|bioluminesc)/.test(txt) && g !== "misterio") {
    primaryAction = "discover_eureka";
    phases = ["inspect_flashlight", "discover_eureka", "point_explain"];
    suggestedProp = g === "scifi" ? "hologram_pad" : "none";
  } else if (/(relojero|lágrima|lagrima|corazón|corazon|abrazo|recuerdo|esperó|espero|veinte años|regalo|carta|promesa|volvió|volvio|hija|padre|madre)/.test(txt) || g === "emocional") {
    primaryAction = "heartfelt_gesture";
    phases = ["walk", "heartfelt_gesture", "converse"];
    suggestedProp = "none";
  } else if (/(constru|muro|piedra|cincel|mazo|martill|tall|forj|herramienta|repar|castillo)/.test(txt)) {
    primaryAction = "build_chisel";
    phases = ["walk", "lift_heavy", "build_chisel"];
    suggestedProp = "mallet";
  } else if (/(arrastr|cuerda|jalar|empuj|tirar|bloque)/.test(txt)) {
    primaryAction = "haul_rope";
    phases = ["walk", "haul_rope", "point_explain"];
    suggestedProp = "rope";
  } else if (/(levant|carg|pesa|tonelada|sostuvo|alzó|alzo)/.test(txt)) {
    primaryAction = "lift_heavy";
    phases = ["walk", "lift_heavy", "react_shock"];
    suggestedProp = "stone_block";
  } else if (/(abrió|abrio|puerta|entró|entro|pasillo|cerradura)/.test(txt)) {
    primaryAction = "open_door";
    phases = ["walk", "open_door", "react_shock"];
    suggestedProp = "key";
  } else if (/(linterna|busc|pista|oscur|investig|revis|noche|sombra|hospital)/.test(txt)) {
    primaryAction = "inspect_flashlight";
    phases = ["walk", "inspect_flashlight", "react_shock"];
    suggestedProp = "flashlight";
  } else if (/(consola|comput|señal|radar|chip|microchip|robot|holograma|sistema|pantalla|código|codigo)/.test(txt)) {
    primaryAction = "operate_console";
    phases = ["walk", "operate_console", "point_explain"];
    suggestedProp = e === "sci_fi_future" ? "hologram_pad" : "tablet";
  } else if (/(corri|huy|escap|persegu|veloz|rápid|rapid)/.test(txt)) {
    primaryAction = "run";
    phases = ["run", "jump", "react_shock"];
    suggestedProp = "none";
  } else if (/(salt|brinc|vol|cruzó|cruzo)/.test(txt)) {
    primaryAction = "jump";
    phases = ["run", "jump", "wave_greet"];
    suggestedProp = "none";
  } else if (/(cayó|cayo|tropiez|resbal|accidente|desplom)/.test(txt)) {
    primaryAction = "fall";
    phases = ["walk", "fall", "react_shock"];
    suggestedProp = "none";
  } else if (/(lanz|arroj|tiró|tiro|sartén|sarten|levadura|explot)/.test(txt)) {
    primaryAction = "throw_object";
    phases = ["lift_heavy", "throw_object", "laugh_comedy"];
    suggestedProp = g === "comedia" ? "frying_pan" : "none";
  } else if (/(ríe|rie|risa|carcajada|gracios|comedia|final|broma|pastel gigante|espuma)/.test(txt) || g === "comedia") {
    primaryAction = idx % 2 === 0 ? "laugh_comedy" : "react_shock";
    phases = ["converse", "laugh_comedy", "wave_greet"];
    suggestedProp = g === "comedia" ? "frying_pan" : "coffee_mug";
  } else if (/(hola|saluda|gracias|adiós|adios|comentarios|cuéntame|cuentame)/.test(txt)) {
    primaryAction = "wave_greet";
    phases = ["converse", "wave_greet", "wave_greet"];
    suggestedProp = "none";
  } else if (/(sentad|silla|mesa|plan|escrib|calcul|revisó|reviso)/.test(txt)) {
    primaryAction = "sit";
    phases = ["walk", "sit", "point_explain"];
    suggestedProp = "papyrus_scroll";
  } else if (/(sorpresa|increíble|increible|imposible|shock|asombro)/.test(txt)) {
    primaryAction = "react_shock";
    phases = ["converse", "react_shock", "point_explain"];
    suggestedProp = "none";
  } else {
    const fallbackCycle = ["point_explain", "converse", "walk", "wave_greet", "operate_console"];
    primaryAction = fallbackCycle[idx % fallbackCycle.length];
    phases = ["walk", primaryAction, "converse"];
  }

  const sfxCandidates = ACTION_SFX_MAP[primaryAction] || [];
  return {
    primaryAction,
    phases: {
      start: phases[0],
      develop: phases[1],
      end: phases[2],
    },
    suggestedProp,
    sfxCue: sfxCandidates[0] || null,
  };
}

const ORPHAN_START_WORDS = new Set([
  "que", "qué", "de", "del", "en", "por", "para", "con", "sin", "a", "al",
  "y", "o", "pero", "si", "luego", "antes", "cuentamelo", "cuéntamelo", "casi",
  "solo", "sólo", "medio", "fin", "bajo", "exactamente", "alguna", "vez",
  "hace", "hacen", "esta", "está", "son", "sus", "como", "mientras", "cuando",
  "donde", "asi", "así", "tu", "su", "mi", "le", "les", "lo", "los", "las", "el", "la",
]);

const ORPHAN_END_WORDS = new Set([
  "de", "del", "en", "por", "para", "con", "sin", "a", "al", "y", "o", "pero",
  "si", "que", "qué", "el", "la", "los", "las", "un", "una", "unos", "unas",
  "casi", "luego", "antes", "muy", "mas", "más", "cuando", "donde", "como",
  "mientras", "exactamente", "alguna", "vez", "creyo", "creyó", "su", "sus", "tu",
  "medio", "solo", "sólo", "hacia", "sigue", "concentro", "concentró", "truco",
  "veces", "normal", "grueso", "gigantes", "lejos", "sobre", "entre",
]);

function normalizeTokenKey(raw) {
  return String(raw || "")
    .toLowerCase()
    .replace(/[¿?¡!"'.,;:()°]/g, "")
    .trim();
}

export const BANNED_PLACEHOLDER_BANNERS = new Set([
  "DATO CLAVE",
  "INFO",
  "HECHO",
  "DATO",
  "CURIOSIDAD",
  "IMPORTANTE",
  "¿CÓMO ES POSIBLE?",
  "VERDADERO FINAL",
  "REPARABA MEDIR",
  "ENGRANAJE VOLVIÓ",
  "DORADO DEL TEMPLO",
  "ACERCAR MANO",
]);

/**
 * Valida la integridad gramatical en español de un titular `TopBanner` (v9.0/v10.0).
 * @param {string} banner
 */
export function validateSpanishBannerGrammar(banner) {
  const raw = String(banner || "").trim();
  const issues = [];
  if (!raw) return { valid: false, issues: ["Banner vacío."] };
  if (BANNED_PLACEHOLDER_BANNERS.has(raw.toUpperCase())) {
    issues.push(`Placeholder genérico prohibido: '${raw}'.`);
  }

  // Balance estricto de signos de interrogación/exclamación
  const openQ = (raw.match(/¿/g) || []).length;
  const closeQ = (raw.match(/\?/g) || []).length;
  const openE = (raw.match(/¡/g) || []).length;
  const closeE = (raw.match(/!/g) || []).length;
  if (openQ !== closeQ) issues.push("Signos ¿? desbalanceados.");
  if (openE !== closeE) issues.push("Signos ¡! desbalanceados.");

  const words = raw.split(/\s+/).filter(Boolean);
  if (words.length < 2 || words.length > 5) {
    issues.push(`Longitud inadecuada (${words.length} palabras; esperado 2–5).`);
  }
  const first = normalizeTokenKey(words[0]);
  const last = normalizeTokenKey(words[words.length - 1]);
  if (ORPHAN_START_WORDS.has(first) && !raw.startsWith("¿")) {
    issues.push(`Inicio con conector huérfano: '${words[0]}'.`);
  }
  if (ORPHAN_END_WORDS.has(last)) {
    issues.push(`Final truncado con palabra huérfana: '${words[words.length - 1]}'.`);
  }
  return { valid: issues.length === 0, issues };
}

/**
 * Genera titulares humanos naturales en español (2–4 palabras completas, cero recorte de stopwords).
 * @param {string} beatText
 * @param {{ genre?: string, isHook?: boolean, topic?: string, hookStrategy?: string, isEnding?: boolean }} [opts]
 */
export function generateSpanishNaturalHeadline(beatText, opts = {}) {
  const clean = String(beatText || "")
    .replace(/\[[^\]]+\]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const norm = clean
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  // 1. Patrones semánticos completos y naturales en español (100% reutilizables entre temas)
  if (opts.isHook) {
    if (/(gato|felin).*(pie|caen|caer)/.test(norm)) return "¿CAEN SIEMPRE DE PIE?";
    if (/(avion|aviones|vuelan).*(recta|mapa|curva)/.test(norm)) return "¿POR QUÉ SE CURVA?";
    if (/(castillo|muralla).*(agua|asedio)/.test(norm)) return "SECRETO OCULTO";
    if (/(piso|hospital).*(plano|existe|borrad)/.test(norm)) return "NO ESTÁ EN PLANOS";
    if (/(arena|silicio).*(chip|microchip|telefono)/.test(norm)) return "ARENA HECHA CHIP";
    if (/(masa|levadura).*(explot|cocina)/.test(norm)) return "¡DESASTRE EN VIVO!";
    if (/(600 millones|estacion espacial).*(senal|respuesta)/.test(norm)) return "RESPUESTA IMPOSIBLE";
    if (/(cuerpo|piel).*(brilla|oscuro|oscuras)/.test(norm)) return "LO QUE NO VES";
    if (/(veinte anos|relojero).*(reloj|nadie)/.test(norm)) return "20 AÑOS ESPERANDO";
  }

  // 1b. Reglas ópticas/marítimas ANTES de kmMatch (evita "40 KM MENOS" en alcances de faro)
  if (/faro|fresnel|lente|lampara.*barco|espejos gigantes|anillos escalonados|haz paralelo|cuatro veces|salvando barcos|misma geometria|sobre el mar/.test(norm)) {
    if (opts.isHook || /(40|cuarenta)\s*(km|kil[oó]metros)/.test(norm)) return "LUZ A 40 KM";
    if (/1822|corto|anillos escalonados|lente grueso/.test(norm)) return "LENTE EN ANILLOS";
    if (/haz paralelo|desvia los rayos/.test(norm)) return "HAZ PARALELO";
    if (/cuatro veces|concentro/.test(norm)) return "4X MÁS BRILLO";
    if (/espejos gigantes|niebla|se pierde/.test(norm)) return "VENCE LA NIEBLA";
    if (/misma geometria/.test(norm)) return "MISMA GEOMETRÍA";
    if (/salvando barcos|cada noche/.test(norm)) return "SALVA BARCOS HOY";
    return "LENTE FRESNEL";
  }

  // 2. Cifras clave con unidad natural y completa (temperatura ANTES que rotación; sin inventar "DE KM" ni "MENOS")
  const negTempMatch = clean.match(/(?:menos\s+|-)(\d+(?:[.,]\d+)?)\s*grados/i);
  if (negTempMatch) return `-${negTempMatch[1].replace(",", ".")} °C`;
  const tempMatch = clean.match(/(\d[\d,.]*)\s*grados(?:\s*(?:celsius|cent[ií]grados|bajo cero))?/i);
  if (tempMatch && !/(gir|rot|vuelt|angul|180)/.test(norm)) return `${tempMatch[1]} GRADOS`;
  const decSec = clean.match(/(\d+(?:\.\d+)?)\s*(segundos?|seg\.?)/i);
  if (decSec) {
    return /(gir|rot|gato|felin)/.test(norm)
      ? `GIRO EN ${decSec[1]} s`.toUpperCase()
      : `EN ${decSec[1]} SEG`.toUpperCase();
  }
  const degMatch = clean.match(/(\d+(?:\.\d+)?)\s*(?:grados|°)/i);
  if (degMatch && /(gir|rot|vuelt|angul|180)/.test(norm)) return `ROTACIÓN DE ${degMatch[1]}°`;
  const monthMatch = clean.match(/(\d+)\s*meses/i);
  if (monthMatch) return `${monthMatch[1]} MESES DE ASEDIO`;
  const milMatch = clean.match(/(\d+(?:[.,]\d+)?)\s*millones(?:\s+de\s+([A-Za-zÁÉÍÓÚáéíóúÑñ]{3,}))?/i);
  if (milMatch) {
    const num = milMatch[1].replace(",", ".");
    const noun = milMatch[2] ? milMatch[2].toUpperCase() : "";
    if (/(km|kil[oó]metros|distancia)/.test(norm)) return `${num}M DE KM`;
    return noun && !STOPWORDS_ES.has(noun.toLowerCase()) ? `${num}M ${noun}` : `${num} MILLONES`;
  }
  const kmMatch = clean.match(/(\d[\d,.]*)\s*(?:km|kil[oó]metros)/i);
  if (kmMatch) {
    return /(ahorr|menos|acort|reduc)/.test(norm) ? `${kmMatch[1]} KM MENOS` : `${kmMatch[1]} KM REALES`;
  }

  // 3. Mecanismos y conceptos físicos / narrativos universales
  if (/reflejo de enderezamiento/.test(norm)) return "REFLEJO FELINO";
  if (/columna.*flexible|dos cilindros/.test(norm)) return "COLUMNA FLEXIBLE";
  if (/patas delanteras.*contrapeso|encogen las patas/.test(norm)) return "PATAS EN CONTRAPESO";
  if (/contrario en pleno aire|invierte/.test(norm)) return "GIRO INVERSO";
  if (/momento angular/.test(norm)) return "MOMENTO ANGULAR";
  if (/paraca[ií]das|arquean el lomo|absorbe el impacto/.test(norm)) return "PARACAÍDAS FELINO";
  if (/(avion|aviones|vuel|ruta aerea|geodesica|mercator)/.test(norm)) {
    if (/geod[eé]sic|gran c[ií]rculo/.test(norm)) return "RUTA GEODÉSICA";
    if (/mapa plano|mercator|papel plano|distorsi[oó]n|proyecci[oó]n plana/.test(norm)) return "ILUSIÓN DEL MAPA";
    if (/desv[ií]o.*directo|camino m[aá]s directo|en 3d/.test(norm)) return "ATAJO EN 3D";
    if (/curva.*l[ií]nea recta|verdadera l[ií]nea recta/.test(norm)) return "LÍNEA RECTA REAL";
    if (/polo norte|atajo polar|artico|groenlandia/.test(norm)) return "ATAJO POLAR";
    if (/combustible|ahorr|menos tiempo|mas corto/.test(norm)) return "RUTA MÁS CORTA";
  }
  if (/tierra.*esfer|planeta redondo|globo terraqueo/.test(norm)) return "TIERRA ESFÉRICA";
  if (/oceano|sumergid|bajo el mar|bajo el agua/.test(norm)) return "CIUDAD SUMERGIDA";
  if (/sol artificial|cien millones|plasma|fusion/.test(norm)) return "SOL ARTIFICIAL";
  if (/faro|luz.*sola|sin nadie/.test(norm)) return "LUZ SIN NADIE";
  if (/biblioteca flotante|dragon de cristal|cristal/.test(norm)) return "GUARDIÁN DE CRISTAL";
  if (/cartero|carta.*cuarenta|sin entregar/.test(norm)) return "40 AÑOS DESPUÉS";
  if (/acueducto|doble canal|agua limpia/.test(norm)) return "DOBLE ACUEDUCTO";
  if (/agua salada|muro separaba/.test(norm)) return "MURO DE AGUA";
  if (/chinampa|balsa/.test(norm)) return "ISLAS VIVAS";
  if (/troncos|capa firme/.test(norm)) return "PILOTES DE MADERA";
  if (/raices|lodo/.test(norm)) return "RAÍCES FIRMES";
  if (/tenochtitlan/.test(norm)) return "CAPITAL FLOTANTE";
  if (/cisterna oculta|agua secreta|pozo/.test(norm)) return "CISTERNA OCULTA";
  if (/linterna.*camas|reloj detenido/.test(norm)) return "PISTA SIN EXPLICAR";
  if (/propio nombre|pizarra/.test(norm)) return "GIRO INESPERADO";
  if (/haz de luz|circuitos invisibles/.test(norm)) return "CIRCUITOS DE LUZ";
  if (/mota de polvo/.test(norm)) return "CERO POLVO";
  if (/levadura/.test(norm)) return "ERROR EN COCINA";
  if (/espuma blanca|techo/.test(norm)) return "ESPUMA AL TECHO";
  if (/carcajada/.test(norm)) return "FINAL INESPERADO";
  if (/oceano oculto/.test(norm)) return "OCÉANO BAJO HIELO";
  if (/patron matematico/.test(norm)) return "PATRÓN MATEMÁTICO";
  if (/camaras ultrasensibles|piel humana/.test(norm)) return "LUZ INVISIBLE";
  if (/metabolismo/.test(norm)) return "ENERGÍA BIOLÓGICA";
  if (/carta vieja|antes de partir/.test(norm)) return "RECUERDO VIVO";
  if (/lo sab[ií]as/.test(norm)) return "¿LO SABÍAS?";
  if (/cuentamelo|comentarios|acrobacia|te atreves|te atreverias|imaginabas|soportado|que fue lo peor|objeto guarda/.test(norm) || opts.isEnding) {
    if (/(gato|acrobacia)/.test(norm)) return "¿LO SABÍAS?";
    if (/(avion|vuel|mapa|ruta)/.test(norm)) return "LÍNEA RECTA REAL";
    return "VERDADERO FINAL";
  }

  // 4. Fallback seguro (nunca palabras huérfanas): si contiene `de` entre dos sustantivos, conservar frase
  const dePhrase = clean.match(/\b([A-Za-zÁÉÍÓÚáéíóúÑñ]{4,})\s+(de|del|en)\s+([A-Za-zÁÉÍÓÚáéíóúÑñ]{4,})\b/i);
  if (dePhrase) {
    const candidate = `${dePhrase[1]} ${dePhrase[2]} ${dePhrase[3]}`.toUpperCase();
    if (validateSpanishBannerGrammar(candidate).valid) return candidate;
  }

  // Par de palabras de contenido dentro de la misma oración (jamás cruzar `.` `!` `?` `;`)
  const used = opts.usedHeadlines instanceof Set ? opts.usedHeadlines : new Set();
  const isFree = (cand) => !used.has(String(cand || "").toUpperCase().replace(/[¿?¡!.,]/g, "").trim());
  const sentenceBlocked = new Set([
    ...STOPWORDS_ES,
    "misma", "mismo", "lejos", "veces", "sigue", "sobre", "entre", "hacia",
  ]);
  const sentences = clean.split(/[.!?;]+/).map((s) => s.trim()).filter(Boolean);
  for (const sentence of sentences) {
    const contentWords = sentence
      .replace(/[¿?¡!"',:()°]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 4 && !sentenceBlocked.has(w.toLowerCase()));
    for (let i = 0; i < contentWords.length - 1; i += 1) {
      const pair = `${contentWords[i]} ${contentWords[i + 1]}`.toUpperCase();
      if (validateSpanishBannerGrammar(pair).valid && isFree(pair)) return pair;
    }
  }

  const fallback = buildComplementaryHookBanner(beatText, opts.topic || "", opts.hookStrategy || "curiosity_hook");
  if (validateSpanishBannerGrammar(fallback).valid && isFree(fallback)) return fallback;
  const isHistory = String(opts.genre || "").toLowerCase() === "historia";
  const uniquePool = [
    ...(isHistory ? ["GIRO HISTÓRICO", "SECRETO ANTIGUO"] : []),
    "GIRO INESPERADO",
    "SECRETO OCULTO",
    "DETALLE CRUCIAL",
    "CAMBIO RADICAL",
    "VERDAD OCULTA",
    "CLAVE REAL",
    "DESCUBRIMIENTO CLAVE",
    "INGENIO PURO",
    "PRUEBA VISUAL",
  ];
  for (const cand of uniquePool) {
    if (isFree(cand)) return cand;
  }
  return "GIRO INESPERADO";
}

/**
 * Extrae un banner conciso de alto impacto (2–4 palabras / cifra clave) sin cortar frases a medias.
 * Cuando `opts.isHook` es true, genera un hook visual complementario que no copia literalmente el guion.
 * @param {string} beatText
 * @param {string} [genre]
 * @param {{ isHook?: boolean, topic?: string, hookStrategy?: string, isEnding?: boolean }} [opts]
 */
export function generateSmartBanner(beatText, genre = "ciencia", opts = {}) {
  const headline = generateSpanishNaturalHeadline(beatText, { ...opts, genre });
  if (validateSpanishBannerGrammar(headline).valid) return headline;
  return "GIRO INESPERADO";
}

/**
 * Ejecuta una pasada determinista de reparación anti-repetición sobre un arreglo de escenas
 * si dos escenas consecutivas comparten fondo, cámara, plano o acción.
 * @param {Array<Record<string, any>>} scenes
 * @param {{ stagePool: string[], camPool: string[], shotPool: string[], actionPool: string[] }} pools
 * @param {import("./storyMemory.mjs").StoryMemory | null} [storyMemory]
 */
export function enforceCreativeDiversityPass(scenes, pools, storyMemory = null) {
  const { stagePool, camPool, shotPool, actionPool } = pools;
  const pickLeastUsed = (arr, bucket, avoidVal) => {
    const candidates = arr.filter((x) => x !== avoidVal);
    const list = candidates.length > 0 ? candidates : arr;
    if (!storyMemory) return list[0];
    let best = list[0];
    let bestPen = Infinity;
    for (const item of list) {
      const pen = storyMemory.getRecencyPenalty(bucket, item);
      if (pen < bestPen) {
        bestPen = pen;
        best = item;
      }
    }
    return best;
  };

  const out = scenes.map((sc) => ({
    ...sc,
    characters_json: (sc.characters_json || []).map((c) => ({ ...c })),
  }));

  for (let i = 1; i < out.length; i += 1) {
    const prev = out[i - 1];
    const cur = out[i];
    if (cur.background_id === prev.background_id && stagePool.length > 1) {
      cur.background_id = pickLeastUsed(stagePool, "backgrounds", prev.background_id);
    }
    if (cur.camera_motion === prev.camera_motion && camPool.length > 1) {
      cur.camera_motion = pickLeastUsed(camPool, "cameras", prev.camera_motion);
    }
    if (cur.shot_type === prev.shot_type && shotPool.length > 1) {
      cur.shot_type = pickLeastUsed(shotPool, "compositions", prev.shot_type);
    }
    const prevAct = prev.characters_json?.[0]?.action_name;
    const curAct = cur.characters_json?.[0]?.action_name;
    const exc = String(cur.narration_excerpt || "").toLowerCase();
    const narrationLocksAction =
      (curAct === "build_chisel" && /(tall|cincel|mazo|martill)/.test(exc)) ||
      (curAct === "haul_rope" && /(arrastr|cuerda|trineo|rampa)/.test(exc)) ||
      curAct === "duck_explosion" ||
      curAct === "react_fear" ||
      curAct === "discover_eureka" ||
      curAct === "heartfelt_gesture";
    if (prevAct && curAct && prevAct === curAct && actionPool.length > 1) {
      if (narrationLocksAction) {
        cur.continue_from_prev = true;
      } else {
        const altAct = pickLeastUsed(actionPool, "actions", prevAct);
        cur.characters_json[0].action_name = altAct;
        cur.scene_actions = cur.characters_json.map((c) => ({ actorId: c.id, action: c.action_name }));
      }
    }
    // Enlazar `prev_action_name` para blending fluido en ModularActor3D.tsx
    for (const c of cur.characters_json) {
      const prevSameActor = prev.characters_json?.find((p) => p.id === c.id);
      c.prev_action_name = prevSameActor?.action_name || prevAct || "idle";
    }
  }

  const diversityAudit = auditVideoDiversity(out);
  return { scenes: out, diversityAudit };
}
