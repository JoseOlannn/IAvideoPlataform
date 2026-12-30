/**
 * IAvideoPlataform v9.0 — Visual-First Subject Director (Costo $0.00, 100% genérico).
 * Clasifica el sujeto central de cualquier guion y decide el `sceneMode`:
 *   - `subject_demo_3d`: modelo 3D procedural animado protagonista del tema.
 *   - `diagram_3d`: demostración visual con vectores, arcos de ángulo y comparaciones.
 *   - `character_story_3d`: personajes humanos SOLO cuando el tema trata personas/roles coherentes.
 */

const SUBJECT_RULES = [
  {
    subjectId: "cat_righting_3d",
    subjectCategory: "animal_physics",
    displayName: "Gato 3D en caída libre",
    visualSubjectKind: "cat_righting_3d",
    prefersVisualFirst: true,
    keywords: ["gato", "gatos", "felino", "felinos", "patas", "columna", "enderezamiento", "lomo"],
    regex: /\b(?:gato|gatos|felin[oa]s?|enderezamiento|lomo|paraca[ií]das\s+vivo|patas\s+delanteras|patas\s+traseras)\b/i,
    forbiddenStages: ["stage3d_world_house", "stage3d_world_hospital", "stage3d_world_city"],
    coherentActStages: [
      "stage3d_edu_workshop_studio",
      "stage3d_edu_hologram_stage",
      "stage3d_edu_physics_lab",
    ],
    accentColor: "#FACC15",
    secondaryColor: "#38BDF8",
  },
  {
    subjectId: "airplane_globe_3d",
    subjectCategory: "aviation_geometry",
    displayName: "Avión 3D y globo terráqueo",
    visualSubjectKind: "airplane_globe_3d",
    prefersVisualFirst: true,
    keywords: ["avion", "aviones", "vuelo", "vuelan", "ruta", "mapa", "globo", "tierra", "curva", "polar", "geodesica"],
    regex: /\b(?:avi[oó]n|aviones|aerol[ií]nea|vuelan?|vuelos?|ruta\s+a[eé]rea|geod[eé]sic[ao]|gran\s+c[ií]rculo|mapa\s+plano|l[ií]nea\s+recta\s+sobre\s+el\s+mapa|polo\s+norte)\b/i,
    forbiddenStages: ["stage3d_world_house", "stage3d_world_hospital"],
    coherentActStages: [
      "stage3d_modular_space_cosmos",
      "stage3d_edu_hologram_stage",
      "stage3d_edu_physics_lab",
    ],
    accentColor: "#38BDF8",
    secondaryColor: "#FACC15",
  },
  {
    subjectId: "microchip_wafer_3d",
    subjectCategory: "semiconductor_tech",
    displayName: "Oblea de silicio y microchip 3D",
    visualSubjectKind: "microchip_wafer_3d",
    prefersVisualFirst: true,
    keywords: ["microchip", "chip", "chips", "silicio", "circuito", "circuitos", "procesador", "oblea"],
    regex: /\b(?:microchips?|chips?|silicio|obleas?|semiconductor|circuitos?|procesador(?:es)?)\b/i,
    forbiddenStages: ["stage3d_world_house", "stage3d_world_hospital"],
    coherentActStages: [
      "stage3d_world_desert",
      "stage3d_world_factory",
      "stage3d_world_laboratory",
    ],
    accentColor: "#22D3EE",
    secondaryColor: "#F59E0B",
  },
  {
    subjectId: "planet_orbit_3d",
    subjectCategory: "astronomy_physics",
    displayName: "Sistema orbital 3D",
    visualSubjectKind: "planet_orbit_3d",
    prefersVisualFirst: true,
    keywords: ["planeta", "orbita", "gravedad", "luna", "satelite", "tierra", "agujero negro", "espacio"],
    regex: /\b(?:planetas?|[oó]rbita|sat[eé]lites?|agujero\s+negro|sistema\s+solar|asteroides?|luna\s+se\s+aleja)\b/i,
    forbiddenStages: ["stage3d_world_house", "stage3d_world_hospital"],
    coherentActStages: [
      "stage3d_modular_space_cosmos",
      "stage3d_edu_hologram_stage",
      "stage3d_modular_science_observatory",
    ],
    accentColor: "#38BDF8",
    secondaryColor: "#A855F7",
  },
  {
    subjectId: "mechanical_system_3d",
    subjectCategory: "mechanics",
    displayName: "Sistema mecánico articulado 3D",
    visualSubjectKind: "mechanical_system_3d",
    prefersVisualFirst: true,
    keywords: ["engranaje", "palanca", "motor", "turbina", "mecanismo", "maquina", "polea"],
    regex: /\b(?:engranajes?|palancas?|turbinas?|mecanismos?|poleas?|motores?)\b/i,
    forbiddenStages: ["stage3d_world_house", "stage3d_world_hospital"],
    coherentActStages: [
      "stage3d_edu_workshop_studio",
      "stage3d_edu_hologram_stage",
      "stage3d_edu_physics_lab",
    ],
    accentColor: "#F59E0B",
    secondaryColor: "#38BDF8",
  },
  {
    subjectId: "molecule_atom_3d",
    subjectCategory: "molecular_science",
    displayName: "Estructura molecular 3D",
    visualSubjectKind: "molecule_atom_3d",
    prefersVisualFirst: true,
    keywords: ["molecula", "atomo", "quimica", "adn", "celula", "electron", "bioluminiscencia"],
    regex: /\b(?:mol[eé]culas?|[aá]tomos?|qu[ií]mica|adn|c[eé]lulas?|electrones?|bioluminiscencia)\b/i,
    forbiddenStages: ["stage3d_world_house", "stage3d_world_hospital"],
    coherentActStages: [
      "stage3d_edu_physics_lab",
      "stage3d_edu_hologram_stage",
      "stage3d_world_laboratory",
    ],
    accentColor: "#22D3EE",
    secondaryColor: "#4ADE80",
  },
];

/**
 * Extrae el sujeto central de cualquier guion/título/tema de forma determinista y genérica.
 * @param {string} scriptText
 * @param {string} [title]
 * @param {string} [topic]
 */
export function extractPrimarySubject(scriptText, title = "", topic = "") {
  const combined = `${title || ""} ${topic || ""} ${scriptText || ""}`.trim();
  const norm = combined
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  // Priorizar coincidencias en título/tema (peso x2)
  const headNorm = `${title || ""} ${topic || ""}`
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  let best = null;
  let bestScore = 0;
  for (const rule of SUBJECT_RULES) {
    const rxHead = rule.regex.test(headNorm);
    const rxNorm = rule.regex.test(norm);
    // Exigir coincidencia semántica fuerte (regex); nunca activar un modelo 3D solo por "tierra"/"agua" sueltas
    if (!rxHead && !rxNorm) continue;
    let score = 0;
    if (rxHead) score += 6;
    if (rxNorm) score += 3;
    for (const kw of rule.keywords) {
      if (headNorm.includes(kw)) score += 2;
      if (norm.includes(kw)) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      best = rule;
    }
  }

  // No forzar visual-first si el guion claramente trata de un personaje humano / historia de época
  const strongHumanNarrative =
    /\b(?:chef|cocina|levadura|hospital|inspectora|relojero|castillo|asedio|princesa|detective|comandante|hija|padre|madre)\b/i.test(
      headNorm
    );
  if (best && (!strongHumanNarrative || bestScore >= 9)) {
    return {
      subjectId: best.subjectId,
      subjectCategory: best.subjectCategory,
      displayName: best.displayName,
      visualSubjectKind: best.visualSubjectKind,
      prefersVisualFirst: best.prefersVisualFirst,
      keywords: [...best.keywords],
      forbiddenStages: [...best.forbiddenStages],
      coherentActStages: [...best.coherentActStages],
      accentColor: best.accentColor,
      secondaryColor: best.secondaryColor,
      confidence: Number(Math.min(0.99, 0.55 + bestScore * 0.05).toFixed(2)),
    };
  }

  return {
    subjectId: "human_story",
    subjectCategory: "human_narrative",
    displayName: "Historia de personajes",
    visualSubjectKind: null,
    prefersVisualFirst: false,
    keywords: [],
    forbiddenStages: [],
    coherentActStages: [],
    accentColor: "#FACC15",
    secondaryColor: "#38BDF8",
    confidence: 0.7,
  };
}

/**
 * Clasifica el modo visual de una escena según su acto y contenido.
 * @param {{
 *   beatText?: string,
 *   beatIndex?: number,
 *   totalBeats?: number,
 *   actIndex?: number,
 *   subjectProfile: ReturnType<typeof extractPrimarySubject>,
 * }} params
 * @returns {"subject_demo_3d" | "diagram_3d" | "character_story_3d"}
 */
export function classifySceneMode({
  beatText = "",
  beatIndex = 0,
  totalBeats = 1,
  actIndex = 1,
  subjectProfile,
}) {
  if (!subjectProfile?.prefersVisualFirst) {
    return "character_story_3d";
  }
  const txt = String(beatText || "").toLowerCase();
  if (beatIndex === 0 || actIndex === 1) {
    return "subject_demo_3d";
  }
  if (actIndex === 4 || beatIndex === totalBeats - 1) {
    return "subject_demo_3d";
  }
  if (
    actIndex === 3 ||
    /\b(?:180|grados|ángulo|angulo|momento\s+angular|fuerza|torsión|torsion|curva|geodésic|geodesic|proyección|proyeccion|mapa|esfera|eje|vector|sentidos?\s+opuestos|cilindros?|paralelo|meridiano|escala|distancia|porcentaje|%|km|grados)\b/.test(
      txt
    )
  ) {
    return "diagram_3d";
  }
  return "subject_demo_3d";
}

/**
 * Resuelve la fase de animación 3D más coherente con el texto y el sujeto.
 */
function resolveSubjectPhase(kind, beatText, beatIndex, totalBeats, actIndex, sceneMode) {
  const txt = String(beatText || "").toLowerCase();
  if (beatIndex === 0) return "hook_action";
  if (actIndex === 4 || beatIndex >= totalBeats - 1) return "payoff_landing";

  if (kind === "cat_righting_3d") {
    if (/(paraca[ií]das|arquea|absorbe|suelo|aterriz|impacto)/.test(txt)) return "parachute_land";
    if (/(180|momento\s+angular|grados|violar)/.test(txt)) return "rotation_180_complete";
    if (/(contrario|trasera|extiend.*delanter|invierte)/.test(txt)) return "rear_counter_twist";
    if (/(encogen|delantera|pecho|contrapeso|giran?\s+r[aá]pido)/.test(txt)) return "front_tuck_twist";
    if (/(reflejo|0\.3|cabeza|columna|cilindro|opuest)/.test(txt)) return "head_orient";
    return sceneMode === "diagram_3d" ? "rotation_180_complete" : "front_tuck_twist";
  }

  if (kind === "airplane_globe_3d") {
    if (/(combustible|ahorr|minutos|horas|menos\s+tiempo|llega|corta)/.test(txt)) return "payoff_landing";
    if (/(polo|norte|groenlandia|[aá]rtico|curva\s+hacia|arriba)/.test(txt)) return "polar_shortcut";
    if (/(plano|mercator|engaña|enga[ñn]a|distorsi[oó]n|estira|papel)/.test(txt)) return "flat_map_illusion";
    if (/(esfer|globo|redond|tierra|3d|geod[eé]sic|c[ií]rculo)/.test(txt)) return "globe_great_circle";
    return sceneMode === "diagram_3d" ? "globe_great_circle" : "polar_shortcut";
  }

  if (sceneMode === "diagram_3d") return "diagram_explain";
  if (actIndex === 3) return "reveal_detail";
  return beatIndex % 2 === 0 ? "demo_step_a" : "demo_step_b";
}

/**
 * Construye `visual_subject_spec` determinista para `<VisualSubject3D />`.
 * @param {{
 *   subjectProfile: ReturnType<typeof extractPrimarySubject>,
 *   sceneMode: "subject_demo_3d" | "diagram_3d" | "character_story_3d",
 *   beatText?: string,
 *   beatIndex?: number,
 *   totalBeats?: number,
 *   actIndex?: number,
 * }} params
 */
export function buildVisualSubjectSpec({
  subjectProfile,
  sceneMode,
  beatText = "",
  beatIndex = 0,
  totalBeats = 1,
  actIndex = 1,
}) {
  if (!subjectProfile?.prefersVisualFirst || sceneMode === "character_story_3d" || !subjectProfile.visualSubjectKind) {
    return null;
  }
  const kind = subjectProfile.visualSubjectKind;
  const phase = resolveSubjectPhase(kind, beatText, beatIndex, totalBeats, actIndex, sceneMode);
  const txt = String(beatText || "");
  const angleMatch = txt.match(/(\d+(?:\.\d+)?)\s*(?:°|grados)/i);
  const angleDeg = angleMatch ? Number(angleMatch[1]) : kind === "cat_righting_3d" ? 180 : 0;
  const slowMotion =
    sceneMode === "diagram_3d" ||
    phase === "front_tuck_twist" ||
    phase === "rear_counter_twist" ||
    phase === "rotation_180_complete" ||
    phase === "head_orient";

  const annotationLabel =
    kind === "cat_righting_3d"
      ? phase === "hook_action"
        ? "CAÍDA LIBRE"
        : phase === "head_orient"
          ? "EJE FLEXIBLE"
          : phase === "front_tuck_twist"
            ? "TORSIÓN FRONTAL"
            : phase === "rear_counter_twist"
              ? "CONTRAPESO TRASERO"
              : phase === "rotation_180_complete"
                ? `${angleDeg}° EN AIRE`
                : "ATERRIZAJE SUAVE"
      : kind === "airplane_globe_3d"
        ? phase === "hook_action"
          ? "RUTA REAL"
          : phase === "flat_map_illusion"
            ? "MAPA PLANO"
            : phase === "globe_great_circle"
              ? "ARCO GEODÉSICO"
              : phase === "polar_shortcut"
                ? "ATAJO POLAR"
                : "MENOS DISTANCIA"
        : sceneMode === "diagram_3d"
          ? "ANÁLISIS 3D"
          : subjectProfile.displayName.toUpperCase();

  return {
    kind,
    mode: sceneMode,
    phase,
    primarySubject: subjectProfile.subjectId,
    slowMotion,
    angleDeg,
    showArrows: sceneMode === "diagram_3d" || phase !== "payoff_landing",
    showGrid: sceneMode === "diagram_3d" || phase === "parachute_land" || phase === "payoff_landing",
    accentColor: subjectProfile.accentColor || "#FACC15",
    secondaryColor: subjectProfile.secondaryColor || "#38BDF8",
    annotationLabel,
  };
}
