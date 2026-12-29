/**
 * IAvideoPlataform 7.0 — Creative Director & Story-to-Action Parser.
 * - Convierte cada beat narrativo en una secuencia ejecutable (principio -> desarrollo -> final)
 *   con acción 3D, prop coherente y SFX diegético.
 * - Genera banners impactantes de 2–4 palabras (evita truncar frases a medias).
 * - Aplica reparación automática anti-repetición usando `StoryMemory` y `auditVideoDiversity`.
 */

import { ACTION_SFX_MAP } from "../animation/actionEngine3d.mjs";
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

  if (/(constru|muro|piedra|cincel|mazo|martill|tall|forj|herramienta|repar|castillo)/.test(txt)) {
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

/**
 * Extrae un banner conciso de alto impacto (2–4 palabras / cifra clave) sin cortar frases a medias.
 * @param {string} beatText
 * @param {string} [genre]
 */
export function generateSmartBanner(beatText, genre = "ciencia") {
  const clean = String(beatText || "")
    .replace(/\[[^\]]+\]/g, " ")
    .replace(/[¿?¡!"]/g, "")
    .trim();
  if (!clean) return String(genre || "DATO CLAVE").toUpperCase();

  // 1. Priorizar cifras con unidad / contexto inmediato (ej. "SEIS MESES", "1,000 GRADOS", "PISO 4")
  const numMatch = clean.match(/(\d[\d,.]*\s*(?:%|años|anos|meses|días|dias|horas|segundos|metros|km|grados|millones|mil|toneladas)?)/i);
  if (numMatch && numMatch[1].trim().length >= 2) {
    const phrase = numMatch[1].trim().toUpperCase();
    if (phrase.split(/\s+/).length >= 2) return phrase;
    // Tomar 1 palabra vecina si solo fue un número suelto
    const idx = clean.indexOf(numMatch[1]);
    const before = clean.slice(0, idx).trim().split(/\s+/).filter(Boolean).slice(-1)[0];
    if (before && before.length >= 3) return `${before} ${numMatch[1]}`.toUpperCase();
  }

  // 2. Extraer 2–3 palabras clave (sustantivos/verbos significativos, sin stopwords finales)
  const rawWords = clean
    .replace(/[.,;:]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  const meaningful = rawWords.filter(
    (w) => !STOPWORDS_ES.has(w.toLowerCase()) && w.length >= 3
  );
  if (meaningful.length >= 2) {
    return meaningful.slice(0, 3).join(" ").toUpperCase();
  }
  return rawWords.slice(0, 3).join(" ").toUpperCase();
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
      (curAct === "haul_rope" && /(arrastr|cuerda|trineo|rampa)/.test(exc));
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
