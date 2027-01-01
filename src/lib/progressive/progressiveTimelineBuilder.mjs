/**
 * IAvideoPlataform — Progressive Transformation Timeline Builder
 * Construye guion educativo y línea de tiempo de 9 escenas sincronizadas a las palabras
 * reales del audio para el formato `PROGRESSIVE_TRANSFORMATION` (30–35 s).
 */

export const HARBOR_EDUCATIONAL_SCRIPT =
  "Un bloque gris se vuelve cine en solo 6 capas. " +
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
  scriptText = "",
  topic = "",
} = {}) {
  const specs = plan?.stageSpecs || [];
  const totalMs = Math.max(9000, Math.round(Number(durationMs) || 32000));

  // Frases de anclaje semántico por INICIO de cada etapa (2 micro-cortes en [0, 3s] + cero desfase de 1 frase)
  const segments = [
    {
      key: "hook_a",
      stageIndex: 6,
      transitionFromStage: undefined,
      isHookPreview: true,
      isFinalShowcase: false,
      splitCompareBaseline: false,
      banner_text: "LUZ A 40 KM",
      banner_style: "ribbon_yellow",
      sfx_cue: "reveal_hit",
      startMarker: null,
      fixedTargetMs: 0,
      narrative_goal: "hook_show_final_result",
      excerptFallback: "Una sola lámpara de faro",
      ratioStart: 0.0,
    },
    {
      key: "hook_b",
      stageIndex: 6,
      transitionFromStage: undefined,
      isHookPreview: true,
      isFinalShowcase: false,
      splitCompareBaseline: false,
      banner_text: "SEIS CAPAS REALES",
      banner_style: "ribbon_yellow",
      sfx_cue: "ui_pop",
      startMarker: null,
      fixedTargetMs: 1450,
      narrative_goal: "hook_promise_6_layers",
      excerptFallback: "guía barcos a 40 kilómetros en 6 capas.",
      ratioStart: 0.06,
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
      startMarker: ["primero", "mira", "observa", "base"],
      narrative_goal: "expose_flat_baseline",
      excerptFallback: "Observa la base: el mismo barco rojo, faro, boyas y pueblo, planos y rígidos.",
      ratioStart: 0.14,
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
      startMarker: ["uno"],
      narrative_goal: "apply_stage_01_motion",
      excerptFallback: "Uno, movimiento: olas matemáticas mueven casco y boyas.",
      ratioStart: 0.27,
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
      startMarker: ["dos"],
      narrative_goal: "apply_stage_02_pbr",
      excerptFallback: "Dos, materiales PBR: pintura, óxido, madera y piedra rugosa.",
      ratioStart: 0.39,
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
      startMarker: ["tres"],
      narrative_goal: "apply_stage_03_reflections",
      excerptFallback: "Tres, reflejos Fresnel sobre el agua y el casco húmedo.",
      ratioStart: 0.51,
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
      startMarker: ["cuatro"],
      narrative_goal: "apply_stage_04_lighting",
      excerptFallback: "Cuatro, luz nocturna: luna, faro, cabina y ventanas encendidas.",
      ratioStart: 0.63,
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
      startMarker: ["cinco"],
      narrative_goal: "apply_stage_05_volumetrics",
      excerptFallback: "Cinco, niebla costera y un haz suave atravesando la noche.",
      ratioStart: 0.76,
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
      startMarker: ["seis"],
      narrative_goal: "apply_stage_06_color_grading",
      excerptFallback: "Seis, color grading ACES y bloom moderado.",
      ratioStart: 0.88,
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
      startMarker: ["misma"],
      narrative_goal: "closing_before_after_loop",
      excerptFallback: "Misma geometría y encuadre: seis capas exactas convierten un bloque en cine.",
      ratioStart: 0.94,
    },
  ];

  const norm = (s) =>
    String(s || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]/g, "");

  // Encontrar fronteras exactas alineadas al `startMs` de la primera palabra de cada etapa
  const boundaries = [0];
  let searchIdx = 0;
  for (let i = 1; i < segments.length; i += 1) {
    const seg = segments[i];
    const prevMs = boundaries[boundaries.length - 1];
    if (typeof seg.fixedTargetMs === "number") {
      let cutMs = seg.fixedTargetMs;
      let bestDist = 520;
      for (let w = searchIdx; w < words.length; w += 1) {
        const ws = Math.round(Number(words[w]?.startMs || 0));
        if (ws < prevMs + 900 || ws > 2600) continue;
        const d = Math.abs(ws - seg.fixedTargetMs);
        if (d < bestDist) {
          bestDist = d;
          cutMs = ws;
          searchIdx = w + 1;
        }
      }
      boundaries.push(Math.max(prevMs + 900, Math.min(2800, cutMs)));
      continue;
    }
    const candidates = (seg.startMarker || []).map(norm);
    let foundIdx = -1;
    for (let w = searchIdx; w < words.length; w += 1) {
      if (candidates.includes(norm(words[w]?.word))) {
        foundIdx = w;
        break;
      }
    }
    if (foundIdx >= 0 && words[foundIdx]) {
      const cutMs = Math.round(Number(words[foundIdx].startMs || 0));
      boundaries.push(Math.max(prevMs + 850, Math.min(totalMs - 650, cutMs)));
      searchIdx = foundIdx + 1;
    } else {
      const approxMs = Math.round(totalMs * seg.ratioStart);
      let snapped = Math.max(prevMs + 900, Math.min(totalMs - 650, approxMs));
      let bestDist = 700;
      for (let w = searchIdx; w < words.length; w += 1) {
        const ws = Math.round(Number(words[w]?.startMs || 0));
        if (ws <= prevMs + 850 || ws >= totalMs - 650) continue;
        const d = Math.abs(ws - approxMs);
        if (d < bestDist) {
          bestDist = d;
          snapped = ws;
          searchIdx = w + 1;
        }
      }
      boundaries.push(snapped);
    }
  }
  boundaries.push(totalMs);

  const ROLE_BY_KEY = {
    hook_a: { narrativeRole: "hook", tensionLevel: 0.72 },
    hook_b: { narrativeRole: "hook_escalate", tensionLevel: 0.78 },
    baseline: { narrativeRole: "problem_baseline", tensionLevel: 0.62 },
    motion: { narrativeRole: "stage_01_motion", tensionLevel: 0.68 },
    pbr: { narrativeRole: "stage_02_pbr", tensionLevel: 0.74 },
    reflections: { narrativeRole: "stage_03_reflections", tensionLevel: 0.8 },
    lighting: { narrativeRole: "stage_04_lighting", tensionLevel: 0.86 },
    volumetrics: { narrativeRole: "stage_05_volumetrics", tensionLevel: 0.91 },
    grading: { narrativeRole: "stage_06_grading", tensionLevel: 0.96 },
    finale: { narrativeRole: "payoff_compare", tensionLevel: 0.94 },
  };

  return segments.map((seg, idx) => {
    const start_ms = boundaries[idx];
    const end_ms = idx === segments.length - 1 ? totalMs : Math.max(start_ms + 800, boundaries[idx + 1]);
    const st = specs[seg.stageIndex] || specs[0];
    const sliceWords = words.filter((w) => Number(w.startMs) >= start_ms - 40 && Number(w.startMs) < end_ms - 10);
    const narration_excerpt = sliceWords.length > 0 ? sliceWords.map((w) => w.word).join(" ") : seg.excerptFallback;
    const transition =
      seg.key === "hook_a" || seg.key === "hook_b" || seg.key === "baseline"
        ? "hard_cut"
        : seg.key === "finale"
          ? "cross_dissolve"
          : "wipe_band";

    return {
      scene_order: idx + 1,
      start_ms,
      end_ms,
      render_lane: "progressive_3d",
      background_id: "stage3d_progressive_harbor",
      camera_motion: "static", // Encuadre congelado — misma cámara en todas las etapas
      shot_type: "wide",
      lighting: seg.stageIndex >= 4 ? "noir_rim" : "neutral",
      transition,
      banner_text: seg.banner_text,
      banner_style: seg.banner_style,
      speech_bubble: null,
      sfx_cue: seg.sfx_cue,
      narration_excerpt,
      narrative_goal: seg.narrative_goal,
      retention_meta: ROLE_BY_KEY[seg.key] || { narrativeRole: "build", tensionLevel: 0.75 },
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
