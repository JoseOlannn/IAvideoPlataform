/**
 * Visual Scene Director — Genera elencos multi-arquetipo y transforma guiones en
 * escenas concretas con acciones, planos variados, diálogos 3/4 y props 3D.
 * Evita repetir un solo personaje frontal mirando a cámara.
 */

const CAST_TEMPLATES = {
  historia: [
    {
      id: "hemiunu",
      role: "arquitecto real",
      archetype: "cartoon_capsule",
      gender: "male",
      age_stage: "senior",
      body_type: "elder",
      skin_tone: "#C68642",
      hair_color: "#CBD5E1",
      hair_style: "nemes",
      facial_hair: "beard",
      outfit: "egyptian_architect",
      outfit_color: "#FEFCE8",
      accessory: "none",
      held_prop: "papyrus_scroll",
    },
    {
      id: "nefer",
      role: "cantero musculoso",
      archetype: "cartoon_capsule",
      gender: "male",
      age_stage: "adult",
      body_type: "muscular",
      skin_tone: "#A96E38",
      hair_color: "#1F1612",
      hair_style: "headband",
      facial_hair: "none",
      outfit: "egyptian_worker",
      outfit_color: "#A96E38",
      accessory: "none",
      held_prop: "mallet",
    },
    {
      id: "merit",
      role: "escriba",
      archetype: "cartoon_capsule",
      gender: "female",
      age_stage: "adult",
      body_type: "slim",
      skin_tone: "#D49B6A",
      hair_color: "#18181B",
      hair_style: "bob",
      facial_hair: "none",
      outfit: "egyptian_architect",
      outfit_color: "#FEF3C7",
      accessory: "none",
      held_prop: "papyrus_scroll",
    },
    {
      id: "khepri",
      role: "jefe de arrastre",
      archetype: "cartoon_capsule",
      gender: "male",
      age_stage: "adult",
      body_type: "stocky",
      skin_tone: "#8D5524",
      hair_color: "#111827",
      hair_style: "bald",
      facial_hair: "mustache",
      outfit: "egyptian_worker",
      outfit_color: "#8D5524",
      accessory: "none",
      held_prop: "rope",
    },
  ],
  misterio: [
    {
      id: "clara",
      role: "detective",
      archetype: "cartoon_capsule",
      gender: "female",
      age_stage: "adult",
      body_type: "tall",
      skin_tone: "#F1C27D",
      hair_color: "#3B1D0E",
      hair_style: "ponytail",
      facial_hair: "none",
      outfit: "detective",
      outfit_color: "#334155",
      accessory: "hat",
      held_prop: "flashlight",
    },
    {
      id: "tomas",
      role: "relojero mayor",
      archetype: "cartoon_capsule",
      gender: "male",
      age_stage: "senior",
      body_type: "elder",
      skin_tone: "#E8BEAC",
      hair_color: "#CBD5E1",
      hair_style: "bald_sides",
      facial_hair: "beard",
      outfit: "suit",
      outfit_color: "#44403C",
      accessory: "glasses",
      held_prop: "magnifying_glass",
    },
    {
      id: "sombra",
      role: "testigo misterioso",
      archetype: "cartoon_capsule",
      gender: "male",
      age_stage: "adult",
      body_type: "slim",
      skin_tone: "#94A3B8",
      hair_color: "#090D16",
      hair_style: "short",
      facial_hair: "none",
      outfit: "street",
      outfit_color: "#0F172A",
      accessory: "none",
      held_prop: "key",
    },
  ],
  terror: [
    {
      id: "elena",
      role: "investigadora",
      archetype: "cartoon_capsule",
      gender: "female",
      age_stage: "adult",
      body_type: "slim",
      skin_tone: "#EAC0A2",
      hair_color: "#111827",
      hair_style: "long",
      facial_hair: "none",
      outfit: "detective",
      outfit_color: "#1E293B",
      accessory: "none",
      held_prop: "flashlight",
    },
    {
      id: "guardia",
      role: "velador",
      archetype: "cartoon_capsule",
      gender: "male",
      age_stage: "senior",
      body_type: "stocky",
      skin_tone: "#C68642",
      hair_color: "#94A3B8",
      hair_style: "short",
      facial_hair: "mustache",
      outfit: "street",
      outfit_color: "#1F2937",
      accessory: "hat",
      held_prop: "torch",
    },
    {
      id: "figura",
      role: "silueta",
      archetype: "cartoon_capsule",
      gender: "neutral",
      age_stage: "adult",
      body_type: "tall",
      skin_tone: "#64748B",
      hair_color: "#020617",
      hair_style: "bald",
      facial_hair: "none",
      outfit: "street",
      outfit_color: "#090D16",
      accessory: "none",
      held_prop: "none",
    },
  ],
  educacion: [
    {
      id: "sofia",
      role: "ingeniera",
      archetype: "cartoon_capsule",
      gender: "female",
      age_stage: "adult",
      body_type: "average",
      skin_tone: "#E8B896",
      hair_color: "#3F2A1D",
      hair_style: "bun",
      facial_hair: "none",
      outfit: "engineer",
      outfit_color: "#0284C7",
      accessory: "glasses",
      held_prop: "pointer",
    },
    {
      id: "mateo",
      role: "estudiante",
      archetype: "cartoon_capsule",
      gender: "male",
      age_stage: "young",
      body_type: "slim",
      skin_tone: "#F2C6A0",
      hair_color: "#1E1B18",
      hair_style: "curly",
      facial_hair: "none",
      outfit: "student",
      outfit_color: "#10B981",
      accessory: "none",
      held_prop: "tablet",
    },
    {
      id: "arquimedes",
      role: "sabio clásico",
      archetype: "cartoon_capsule",
      gender: "male",
      age_stage: "senior",
      body_type: "elder",
      skin_tone: "#E2B48D",
      hair_color: "#E2E8F0",
      hair_style: "curly",
      facial_hair: "beard",
      outfit: "egyptian_architect",
      outfit_color: "#F8FAFC",
      accessory: "none",
      held_prop: "papyrus_scroll",
    },
  ],
  ciencia: [
    {
      id: "valeria",
      role: "científica",
      archetype: "cartoon_capsule",
      gender: "female",
      age_stage: "adult",
      body_type: "average",
      skin_tone: "#EAB998",
      hair_color: "#451A03",
      hair_style: "ponytail",
      facial_hair: "none",
      outfit: "scientist",
      outfit_color: "#F8FAFC",
      accessory: "glasses",
      held_prop: "flask",
    },
    {
      id: "diego",
      role: "asistente técnico",
      archetype: "cartoon_capsule",
      gender: "male",
      age_stage: "young",
      body_type: "slim",
      skin_tone: "#C68642",
      hair_color: "#111827",
      hair_style: "short",
      facial_hair: "goatee",
      outfit: "engineer",
      outfit_color: "#0EA5E9",
      accessory: "none",
      held_prop: "tablet",
    },
    {
      id: "dr_morales",
      role: "mentor senior",
      archetype: "cartoon_capsule",
      gender: "male",
      age_stage: "senior",
      body_type: "elder",
      skin_tone: "#F1C27D",
      hair_color: "#CBD5E1",
      hair_style: "bald_sides",
      facial_hair: "mustache",
      outfit: "doctor",
      outfit_color: "#F1F5F9",
      accessory: "glasses",
      held_prop: "pointer",
    },
  ],
};

/**
 * Construye un elenco de 3–4 personajes distintos según género.
 * @param {string} genre
 * @param {string} [topic]
 */
export function buildCastBible(genre = "ciencia", topic = "") {
  const key = CAST_TEMPLATES[genre] ? genre : "ciencia";
  const members = CAST_TEMPLATES[key].map((m) => ({ ...m }));
  return {
    version: "cast-bible-v6",
    genre: key,
    topic,
    allowCostumeMutation: false,
    members,
  };
}

/**
 * Genera escenas narrativas diversas cumpliendo el Contrato de Escenas a partir de frases/beats.
 * @param {{
 *   slug: string,
 *   topic: string,
 *   genre: string,
 *   beats: Array<{ text: string, start_ms: number, end_ms: number, banner?: string, widget?: any }>,
 *   castBible?: ReturnType<typeof buildCastBible>,
 *   renderMode?: string,
 * }} params
 */
export function directNarrativeScenes({
  topic,
  genre = "ciencia",
  beats = [],
  castBible,
  renderMode,
}) {
  const bible = castBible || buildCastBible(genre, topic);
  const members = bible.members;
  const stagePool =
    genre === "historia"
      ? ["stage3d_egypt_pyramid_site", "stage3d_egypt_quarry_workshop", "stage3d_egypt_palace_hall", "stage3d_egypt_village"]
      : genre === "misterio" || genre === "terror"
        ? ["stage3d_noir_rainy_alley", "stage3d_noir_archive_room", "stage3d_noir_corridor", "stage3d_hospital_night"]
        : ["stage3d_edu_physics_lab", "stage3d_edu_hologram_stage", "stage3d_edu_workshop_studio", "stage3d_lab_tech"];

  const defaultMode =
    renderMode ||
    (genre === "historia"
      ? "historical_3d"
      : genre === "misterio" || genre === "terror"
        ? "noir_cinematic"
        : "3d_cartoon");

  const lightingPool =
    genre === "historia"
      ? ["golden_hour", "warm", "warm_torch", "golden_hour"]
      : genre === "misterio" || genre === "terror"
        ? ["noir_rim", "dramatic", "cold", "noir_rim"]
        : ["studio_clean", "cold", "warm", "studio_clean"];

  const pattern = [
    { shot: "establishing", cam: "dolly_in", action: "haul_rope", two: true, propOnly: false },
    { shot: "medium", cam: "tracking", action: "build_chisel", two: false, propOnly: false },
    { shot: "prop_focus", cam: "orbit_drift", action: "idle", two: false, propOnly: true },
    { shot: "over_the_shoulder", cam: "pan_right", action: "converse", two: true, propOnly: false },
    { shot: "low_angle", cam: "tilt_up", action: "point_explain", two: false, propOnly: false },
    { shot: "closeup", cam: "dolly_in", action: "react_shock", two: false, propOnly: false },
    { shot: "high_angle", cam: "pan_left", action: "walk", two: true, propOnly: false },
    { shot: "wide", cam: "dolly_out", action: "lift_heavy", two: false, propOnly: false },
  ];

  return beats.map((beat, idx) => {
    const slot = pattern[idx % pattern.length];
    const bg = stagePool[idx % stagePool.length];
    const lighting = lightingPool[idx % lightingPool.length];
    const primary = members[idx % members.length];
    const secondary = members[(idx + 1) % members.length];
    const resolvedAction =
      genre === "misterio" || genre === "terror"
        ? slot.action === "build_chisel" || slot.action === "haul_rope"
          ? "inspect_flashlight"
          : slot.action === "lift_heavy"
            ? "open_door"
            : slot.action
        : genre === "educacion" || genre === "ciencia"
          ? slot.action === "haul_rope"
            ? "point_explain"
            : slot.action === "build_chisel"
              ? "converse"
              : slot.action
          : slot.action;

    const chars = slot.propOnly
      ? []
      : slot.two
        ? [
            {
              ...primary,
              x: 34,
              y: 0,
              z_depth: 0.1,
              scale: 0.94,
              facing_deg: 55,
              pose: "idle",
              expression: idx % 3 === 0 ? "happy" : "thinking",
              action_name: resolvedAction,
              speaking: true,
            },
            {
              ...secondary,
              x: 68,
              y: 0,
              z_depth: -0.25,
              scale: 0.92,
              facing_deg: -60,
              pose: "idle",
              expression: "neutral",
              action_name: slot.action === "converse" ? "converse" : "point_explain",
              speaking: false,
            },
          ]
        : [
            {
              ...primary,
              x: idx % 2 === 0 ? 44 : 56,
              y: 0,
              z_depth: 0.15,
              scale: 0.96,
              facing_deg: idx % 2 === 0 ? 28 : -28,
              pose: "idle",
              expression: resolvedAction === "react_shock" ? "shocked" : "proud",
              action_name: resolvedAction,
              speaking: true,
            },
          ];

    return {
      scene_order: idx + 1,
      start_ms: beat.start_ms,
      end_ms: beat.end_ms,
      background_id: bg,
      shot_type: slot.shot,
      camera_motion: slot.cam,
      transition: idx === 0 ? "hard_cut" : idx % 3 === 0 ? "cross_dissolve" : "slide_left",
      lighting,
      render_mode: defaultMode,
      banner_text: beat.banner || null,
      banner_style: genre === "misterio" || genre === "terror" ? "ribbon_red" : "ribbon_yellow",
      speech_bubble: null,
      story_widget: beat.widget || null,
      narrative_goal: `Beat ${idx + 1}: desarrollar ${topic.slice(0, 48)}`,
      narration_excerpt: beat.text,
      visual_description: `${slot.shot} en ${bg} con ${chars.length ? chars.map((c) => c.id).join(" y ") : "enfoque en prop 3D"} (${resolvedAction}).`,
      scene_actions: chars.map((c) => ({ actorId: c.id, action: c.action_name })),
      interactive_props_3d: slot.propOnly
        ? [
            {
              id: `hero-prop-${idx + 1}`,
              type: genre === "historia" ? "pyramid_model" : genre === "misterio" || genre === "terror" ? "gear_cluster" : "lever_rig",
              x: 0,
              z: -0.6,
              scale: 1.05,
              animate: genre === "historia" ? "spin" : genre === "misterio" || genre === "terror" ? "spin" : "lever_tilt",
            },
          ]
        : [],
      characters_json: chars,
      is_approved: true,
    };
  });
}
