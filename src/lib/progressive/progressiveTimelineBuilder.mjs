/**
 * IAvideoPlataform — Progressive Transformation Timeline Builder
 * Construye guion educativo y línea de tiempo de 9 escenas sincronizadas a las palabras
 * reales del audio para el formato `PROGRESSIVE_TRANSFORMATION` (30–35 s).
 */

export const HARBOR_EDUCATIONAL_SCRIPT =
  "Este puerto nació de un bloque gris. " +
  "Mira la base: barco rojo, faro, boyas y pueblo, rígidos y planos. " +
  "Uno, movimiento: olas matemáticas mueven casco y boyas. " +
  "Dos, materiales PBR: pintura, óxido, madera y piedra rugosa. " +
  "Tres, reflejos Fresnel sobre el agua y el casco húmedo. " +
  "Cuatro, luz nocturna: luna, faro, cabina y ventanas encendidas. " +
  "Cinco, niebla costera y un haz suave atravesando la noche. " +
  "Seis, color grading ACES y bloom moderado. " +
  "Misma geometría y encuadre: seis capas convierten un bloque en cine.";

/**
 * Mapea los timestamps reales de palabras en 9 bloques temporales exactos cubriendo [0, durationMs].
 */
export function buildProgressiveEducationalScenes({
  plan,
  words = [],
  durationMs = 32000,
} = {}) {
  const specs = plan?.stageSpecs || [];
  const totalMs = Math.max(9000, Math.round(Number(durationMs) || 32000));

  // Frases de anclaje semántico en orden de aparición en el guion educativo
  const segments = [
    {
      key: "hook",
      stageIndex: 6,
      transitionFromStage: undefined,
      isHookPreview: true,
      isFinalShowcase: false,
      splitCompareBaseline: false,
      banner_text: "BLOQUE A CINE",
      banner_style: "ribbon_yellow",
      sfx_cue: "reveal_hit",
      endMarker: "gris",
      narrative_goal: "hook_show_final_result",
      excerptFallback: "Este puerto nocturno nació de un bloque gris sin vida.",
      ratioEnd: 0.11,
    },
    {
      key: "baseline",
      stageIndex: 0,
      transitionFromStage: 6,
      isHookPreview: false,
      isFinalShowcase: false,
      splitCompareBaseline: false,
      banner_text: "BASE SIN VIDA",
      banner_style: "ribbon_blue",
      sfx_cue: "whoosh",
      endMarker: "planos",
      narrative_goal: "expose_flat_baseline",
      excerptFallback: "Observa la base: el mismo barco rojo, faro, boyas y pueblo, planos y rígidos.",
      ratioEnd: 0.24,
    },
    {
      key: "motion",
      stageIndex: 1,
      transitionFromStage: 0,
      isHookPreview: false,
      isFinalShowcase: false,
      splitCompareBaseline: false,
      banner_text: "1 · OLAS Y BALANCEO",
      banner_style: "ribbon_blue",
      sfx_cue: "water_splash",
      endMarker: "boyas",
      narrative_goal: "apply_stage_01_motion",
      excerptFallback: "Capa uno, movimiento procedural: olas matemáticas mueven el casco y las boyas.",
      ratioEnd: 0.35,
    },
    {
      key: "pbr",
      stageIndex: 2,
      transitionFromStage: 1,
      isHookPreview: false,
      isFinalShowcase: false,
      splitCompareBaseline: false,
      banner_text: "2 · MATERIALES PBR",
      banner_style: "ribbon_yellow",
      sfx_cue: "whoosh",
      endMarker: "rugosa",
      narrative_goal: "apply_stage_02_pbr",
      excerptFallback: "Capa dos, materiales PBR: pintura con sal, óxido, madera húmeda y piedra rugosa.",
      ratioEnd: 0.47,
    },
    {
      key: "reflections",
      stageIndex: 3,
      transitionFromStage: 2,
      isHookPreview: false,
      isFinalShowcase: false,
      splitCompareBaseline: false,
      banner_text: "3 · REFLEJOS FRESNEL",
      banner_style: "ribbon_blue",
      sfx_cue: "ui_pop",
      endMarker: "humedo",
      narrative_goal: "apply_stage_03_reflections",
      excerptFallback: "Capa tres, reflejos Fresnel: el agua refleja el cielo y el casco húmedo.",
      ratioEnd: 0.58,
    },
    {
      key: "lighting",
      stageIndex: 4,
      transitionFromStage: 3,
      isHookPreview: false,
      isFinalShowcase: false,
      splitCompareBaseline: false,
      banner_text: "4 · LUZ NOCTURNA",
      banner_style: "ribbon_yellow",
      sfx_cue: "golpe_banner",
      endMarker: "encendidas",
      narrative_goal: "apply_stage_04_lighting",
      excerptFallback: "Capa cuatro, iluminación nocturna: luz lunar, faro giratorio, cabina cálida y ventanas encendidas.",
      ratioEnd: 0.70,
    },
    {
      key: "volumetrics",
      stageIndex: 5,
      transitionFromStage: 4,
      isHookPreview: false,
      isFinalShowcase: false,
      splitCompareBaseline: false,
      banner_text: "5 · NIEBLA Y FARO",
      banner_style: "ribbon_blue",
      sfx_cue: "wind_gust",
      endMarker: "noche",
      narrative_goal: "apply_stage_05_volumetrics",
      excerptFallback: "Capa cinco, atmósfera volumétrica: niebla costera y un haz suave atravesando la noche.",
      ratioEnd: 0.81,
    },
    {
      key: "color_grading",
      stageIndex: 6,
      transitionFromStage: 5,
      isHookPreview: false,
      isFinalShowcase: false,
      splitCompareBaseline: false,
      banner_text: "6 · COLOR GRADING",
      banner_style: "ribbon_yellow",
      sfx_cue: "reveal_hit",
      endMarker: "moderado",
      narrative_goal: "apply_stage_06_color_grading",
      excerptFallback: "Capa seis, color grading: contraste ACES, bloom moderado y equilibrio tonal limpio.",
      ratioEnd: 0.90,
    },
    {
      key: "finale",
      stageIndex: 6,
      transitionFromStage: undefined,
      isHookPreview: false,
      isFinalShowcase: true,
      splitCompareBaseline: true,
      banner_text: "MISMA GEOMETRÍA",
      banner_style: "ribbon_yellow",
      sfx_cue: "sub_drop",
      endMarker: null,
      narrative_goal: "closing_before_after_loop",
      excerptFallback: "Misma geometría y mismo encuadre: seis capas exactas convierten un bloque en cine.",
      ratioEnd: 1.0,
    },
  ];

  const norm = (s) =>
    String(s || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]/g, "");

  // Encontrar fronteras exactas en las palabras del TTS
  const boundaries = [0];
  let searchIdx = 0;
  for (let i = 0; i < segments.length - 1; i += 1) {
    const seg = segments[i];
    const targetWord = norm(seg.endMarker);
    let foundIdx = -1;
    for (let w = searchIdx; w < words.length; w += 1) {
      if (norm(words[w]?.word) === targetWord) {
        foundIdx = w;
        break;
      }
    }
    if (foundIdx >= 0 && words[foundIdx]) {
      const nextWord = words[foundIdx + 1];
      const cutMs = nextWord
        ? Math.round((Number(words[foundIdx].endMs || 0) + Number(nextWord.startMs || 0)) / 2)
        : Math.round(Number(words[foundIdx].endMs || 0) + 60);
      const prevMs = boundaries[boundaries.length - 1];
      boundaries.push(Math.max(prevMs + 1200, Math.min(totalMs - 1000, cutMs)));
      searchIdx = foundIdx + 1;
    } else {
      boundaries.push(Math.round(totalMs * seg.ratioEnd));
    }
  }
  boundaries.push(totalMs);

  return segments.map((seg, idx) => {
    const start_ms = boundaries[idx];
    const end_ms = idx === segments.length - 1 ? totalMs : Math.max(start_ms + 800, boundaries[idx + 1]);
    const st = specs[seg.stageIndex] || specs[0];
    const sliceWords = words.filter((w) => Number(w.startMs) >= start_ms - 40 && Number(w.startMs) < end_ms - 10);
    const narration_excerpt = sliceWords.length > 0 ? sliceWords.map((w) => w.word).join(" ") : seg.excerptFallback;

    return {
      scene_order: idx + 1,
      start_ms,
      end_ms,
      render_lane: "progressive_3d",
      background_id: "stage3d_progressive_harbor",
      camera_motion: "static", // Encuadre congelado — misma cámara en todas las etapas
      shot_type: "wide",
      lighting: seg.stageIndex >= 4 ? "noir_rim" : "neutral",
      transition: "hard_cut",
      banner_text: seg.banner_text,
      banner_style: seg.banner_style,
      speech_bubble: null,
      sfx_cue: seg.sfx_cue,
      narration_excerpt,
      narrative_goal: seg.narrative_goal,
      characters_json: [], // Cero personajes humanos en la escena portuaria
      is_approved: true,
      scene_actions: [],
      interactive_props_3d: [],
      progressive_spec: {
        ...st,
        isHookPreview: seg.isHookPreview,
        isFinalShowcase: seg.isFinalShowcase,
        splitCompareBaseline: seg.splitCompareBaseline,
        transitionFromStage: seg.transitionFromStage ?? null,
      },
    };
  });
}
