/**
 * AI Character Forge — Generador declarativo 100% local ($0.00) de blueprints
 * de personajes temáticos fieles a época, género y guion.
 *
 * REGLA ESTRICTA: Prohibido asignar modelos KayKit RPG (`gltf_cc0` / Barbarian /
 * Rogue / Mage / Knight / Rogue_Hooded) a géneros que no sean `fantasy`.
 */

const FORBIDDEN_RPG_MODELS = new Set([
  "barbarian",
  "rogue",
  "mage",
  "knight",
  "rogue_hooded",
]);

/**
 * Infere la época/estética a partir del género y tema.
 * @param {string} genre
 * @param {string} [topic]
 * @returns {"historical_egypt" | "historical_greece" | "noir_1940s" | "modern_lab" | "contemporary" | "fantasy"}
 */
export function inferCharacterEra(genre = "ciencia", topic = "") {
  const g = String(genre || "").toLowerCase().trim();
  const t = String(topic || "").toLowerCase();

  if (g === "fantasy" || g === "fantasia" || g === "fantasía") {
    return "fantasy";
  }
  if (/(grecia|arquimedes|arquímedes|atenas|esparta|platon|platón|aristoteles|aristóteles|helénic)/.test(t)) {
    return "historical_greece";
  }
  if (/(roma|romano|romanos|acueducto|acueductos|coliseo|imperio romano|vitruvio|cesar|césar)/.test(t)) {
    return "ancient_roman";
  }
  if (/(castillo|medieval|asedio|caballero|fortaleza|feudal|muralla|almena|torreon|torreón)/.test(t)) {
    return "medieval_castle";
  }
  if (/(europa|luna|nave|estacion espacial|estación espacial|sci-?fi|ciencia ficci|futur|robot|cibern|alien|quantum|cuantic)/.test(t) || g === "scifi" || g === "ciencia_ficcion") {
    return "sci_fi_future";
  }
  if (g === "comedia" || g === "comedy" || g === "humor" || /(chef|cocina|levadura|pastel|broma|comedia)/.test(t)) {
    return "comedy_suburban";
  }
  if (/(hospital|plano|piso cuatro|urgencias|clinica|clínica)/.test(t)) {
    return "urban_modern";
  }
  if (g === "emocional" || g === "emotional" || g === "drama" || /(relojero|recuerdo|hija|corazon|corazón|promesa|carta)/.test(t)) {
    return "urban_modern";
  }
  if (g === "curiosidades" || g === "curiosidad" || g === "curiosity") {
    return "modern_lab";
  }
  if (/(bosque|montaña|montana|selva|campamento|artico|ártico|hielo|svalbard|permafrost|boveda|bóveda|glaciar|polo|nieve)/.test(t)) {
    return "nature_adventure";
  }
  if (/(agujero negro|agujeros negros|cosmos|galaxia|órbita|orbita|espacio|estrella|supernova|nasa|astronauta)/.test(t)) {
    return "space_cosmos";
  }
  if (/(egipto|guiza|giza|piramide|pirámide|faraon|faraón|hemiunu|nilo|cantera|esfinge|cleopatra)/.test(t)) {
    return "historical_egypt";
  }
  if (g === "historia") {
    return "contemporary";
  }
  if (g === "misterio" || g === "terror" || /(noir|detective|reloj|medianoche|callejon|callejón|3:07)/.test(t)) {
    return "noir_1940s";
  }
  if (g === "educacion" || g === "educación" || g === "ciencia" || /(palanca|fisica|física|laboratorio|holograma|adn|cerebro|ciencia)/.test(t)) {
    return "modern_lab";
  }
  return "contemporary";
}

/**
 * Plantillas paramétricas auténticas por personaje conocido / rol / época.
 */
const BLUEPRINT_PRESETS = {
  hemiunu: {
    id: "hemiunu",
    displayName: "Visir Hemiunu",
    role: "arquitecto real",
    era: "historical_egypt",
    gender: "male",
    ageStage: "senior",
    bodyType: "elder",
    skinTone: "#C68642",
    hairColor: "#1F1612",
    hairStyle: "nemes",
    headwear: "nemes_cloth",
    facialHair: "ceremonial_chin_beard",
    garmentTop: "pleated_tunic",
    garmentBottom: "shendyt",
    collarType: "usekh_collar",
    footwear: "sandals",
    fabricTexture: "linen",
    palette: {
      primary: "#F8F3E6",
      secondary: "#D97706",
      accent: "#0E7490",
      trim: "#FACC15",
      leather: "#78350F",
    },
    accessories: ["usekh_collar", "ceremonial_beard"],
    defaultProp: "papyrus_scroll",
    silhouetteTag: "egypt_vizier_nemes_tunic",
  },
  nefer: {
    id: "nefer",
    displayName: "Cantero Nefer",
    role: "cantero de caliza",
    era: "historical_egypt",
    gender: "male",
    ageStage: "adult",
    bodyType: "muscular",
    skinTone: "#A96E38",
    hairColor: "#1A120D",
    hairStyle: "headband",
    headwear: "linen_headband",
    facialHair: "none",
    garmentTop: "bare_chest_sash",
    garmentBottom: "shendyt",
    collarType: "rope_sash",
    footwear: "sandals",
    fabricTexture: "linen",
    palette: {
      primary: "#EEDDBB",
      secondary: "#92400E",
      accent: "#B45309",
      trim: "#D4A359",
      leather: "#6B3E17",
    },
    accessories: ["linen_headband", "wrist_wraps"],
    defaultProp: "mallet",
    silhouetteTag: "egypt_stonemason_shendyt",
  },
  khepri: {
    id: "khepri",
    displayName: "Capataz Khepri",
    role: "jefe de arrastre",
    era: "historical_egypt",
    gender: "male",
    ageStage: "adult",
    bodyType: "stocky",
    skinTone: "#8D5524",
    hairColor: "#111827",
    hairStyle: "headband",
    headwear: "linen_headband",
    facialHair: "mustache",
    garmentTop: "bare_chest_sash",
    garmentBottom: "shendyt",
    collarType: "bronze_pectoral",
    footwear: "sandals",
    fabricTexture: "linen",
    palette: {
      primary: "#E6D0A7",
      secondary: "#78350F",
      accent: "#B45309",
      trim: "#D97706",
      leather: "#5A3313",
    },
    accessories: ["linen_headband", "rope_belt"],
    defaultProp: "rope",
    silhouetteTag: "egypt_hauler_shendyt",
  },
  clara: {
    id: "clara",
    displayName: "Detective Clara",
    role: "detective noir",
    era: "noir_1940s",
    gender: "female",
    ageStage: "adult",
    bodyType: "tall",
    skinTone: "#F1C27D",
    hairColor: "#3B1D0E",
    hairStyle: "ponytail",
    headwear: "fedora",
    facialHair: "none",
    garmentTop: "trench_coat",
    garmentBottom: "tailored_trousers",
    collarType: "lapel_collar",
    footwear: "leather_boots",
    fabricTexture: "trench",
    palette: {
      primary: "#475569",
      secondary: "#1E293B",
      accent: "#FACC15",
      trim: "#94A3B8",
      leather: "#1F2937",
    },
    accessories: ["fedora_band", "trench_belt"],
    defaultProp: "flashlight",
    silhouetteTag: "noir_detective_fedora_trench",
  },
  tomas: {
    id: "tomas",
    displayName: "Tomás el relojero",
    role: "relojero mayor",
    era: "noir_1940s",
    gender: "male",
    ageStage: "senior",
    bodyType: "elder",
    skinTone: "#E8BEAC",
    hairColor: "#CBD5E1",
    hairStyle: "bald_sides",
    headwear: "none",
    facialHair: "beard_neat",
    garmentTop: "tweed_vest_tie",
    garmentBottom: "tailored_trousers",
    collarType: "shirt_tie",
    footwear: "dress_shoes",
    fabricTexture: "tweed",
    palette: {
      primary: "#57534E",
      secondary: "#F1F5F9",
      accent: "#B45309",
      trim: "#D6D3D1",
      leather: "#292524",
    },
    accessories: ["glasses", "tie"],
    defaultProp: "magnifying_glass",
    silhouetteTag: "noir_watchmaker_vest_glasses",
  },
  sombra: {
    id: "sombra",
    displayName: "Sombra",
    role: "testigo misterioso",
    era: "noir_1940s",
    gender: "male",
    ageStage: "adult",
    bodyType: "slim",
    skinTone: "#94A3B8",
    hairColor: "#090D16",
    hairStyle: "short",
    headwear: "noir_hat",
    facialHair: "none",
    garmentTop: "long_overcoat",
    garmentBottom: "tailored_trousers",
    collarType: "high_collar",
    footwear: "leather_boots",
    fabricTexture: "trench",
    palette: {
      primary: "#0F172A",
      secondary: "#1E293B",
      accent: "#38BDF8",
      trim: "#334155",
      leather: "#020617",
    },
    accessories: ["noir_hat", "high_collar"],
    defaultProp: "key",
    silhouetteTag: "noir_shadow_overcoat_hat",
  },
  sofia: {
    id: "sofia",
    displayName: "Ingeniera Sofía",
    role: "ingeniera física",
    era: "modern_lab",
    gender: "female",
    ageStage: "adult",
    bodyType: "average",
    skinTone: "#E8B896",
    hairColor: "#3F2A1D",
    hairStyle: "bun",
    headwear: "none",
    facialHair: "none",
    garmentTop: "lab_coat",
    garmentBottom: "dark_trousers",
    collarType: "lapel_badge",
    footwear: "sneakers",
    fabricTexture: "cotton",
    palette: {
      primary: "#F8FAFC",
      secondary: "#0284C7",
      accent: "#38BDF8",
      trim: "#0EA5E9",
      leather: "#1E293B",
    },
    accessories: ["glasses", "id_badge"],
    defaultProp: "pointer",
    silhouetteTag: "modern_engineer_labcoat_bun",
  },
  mateo: {
    id: "mateo",
    displayName: "Mateo",
    role: "estudiante curioso",
    era: "modern_lab",
    gender: "male",
    ageStage: "young",
    bodyType: "slim",
    skinTone: "#F2C6A0",
    hairColor: "#1E1B18",
    hairStyle: "curly",
    headwear: "none",
    facialHair: "none",
    garmentTop: "hoodie",
    garmentBottom: "dark_trousers",
    collarType: "hood_collar",
    footwear: "sneakers",
    fabricTexture: "cotton",
    palette: {
      primary: "#10B981",
      secondary: "#065F46",
      accent: "#FACC15",
      trim: "#34D399",
      leather: "#1E293B",
    },
    accessories: ["hoodie_strings"],
    defaultProp: "tablet",
    silhouetteTag: "modern_student_hoodie_curly",
  },
  arquimedes: {
    id: "arquimedes",
    displayName: "Arquímedes de Siracusa",
    role: "sabio griego",
    era: "historical_greece",
    gender: "male",
    ageStage: "senior",
    bodyType: "elder",
    skinTone: "#E2B48D",
    hairColor: "#E2E8F0",
    hairStyle: "curly",
    headwear: "laurel_none",
    facialHair: "greek_beard_below_mouth",
    garmentTop: "greek_himation",
    garmentBottom: "greek_chiton",
    collarType: "draped_sash",
    footwear: "sandals",
    fabricTexture: "greek_trim",
    palette: {
      primary: "#F8FAFC",
      secondary: "#1D4ED8",
      accent: "#FACC15",
      trim: "#D97706",
      leather: "#78350F",
    },
    accessories: ["gold_trim_sash", "classical_beard"],
    defaultProp: "papyrus_scroll",
    silhouetteTag: "greece_sage_himation_beard",
  },
  marcus: {
    id: "marcus",
    displayName: "Ingeniero Marcus",
    role: "arquitecto romano",
    era: "ancient_roman",
    gender: "male",
    ageStage: "adult",
    bodyType: "average",
    skinTone: "#E0B38B",
    hairColor: "#2C1D14",
    hairStyle: "short",
    headwear: "none",
    facialHair: "beard_neat",
    garmentTop: "roman_tunic_toga",
    garmentBottom: "roman_tunic",
    collarType: "draped_sash",
    footwear: "sandals",
    fabricTexture: "greek_trim",
    palette: {
      primary: "#F5F0E1",
      secondary: "#991B1B",
      accent: "#FACC15",
      trim: "#D97706",
      leather: "#6B3E17",
    },
    accessories: ["red_toga_sash"],
    defaultProp: "papyrus_scroll",
    silhouetteTag: "roman_engineer_toga_scroll",
  },
  gaius: {
    id: "gaius",
    displayName: "Cantero Gaius",
    role: "constructor romano",
    era: "ancient_roman",
    gender: "male",
    ageStage: "adult",
    bodyType: "muscular",
    skinTone: "#C69063",
    hairColor: "#1F1612",
    hairStyle: "headband",
    headwear: "linen_headband",
    facialHair: "none",
    garmentTop: "roman_tunic_toga",
    garmentBottom: "roman_tunic",
    collarType: "rope_sash",
    footwear: "sandals",
    fabricTexture: "linen",
    palette: {
      primary: "#E5DAC2",
      secondary: "#78350F",
      accent: "#B45309",
      trim: "#92400E",
      leather: "#5A3313",
    },
    accessories: ["linen_headband", "wrist_wraps"],
    defaultProp: "mallet",
    silhouetteTag: "roman_mason_tunic_mallet",
  },
  livia: {
    id: "livia",
    displayName: "Agrimensora Livia",
    role: "topógrafa romana",
    era: "ancient_roman",
    gender: "female",
    ageStage: "adult",
    bodyType: "slim",
    skinTone: "#E8C09B",
    hairColor: "#3B1D0E",
    hairStyle: "bun",
    headwear: "none",
    facialHair: "none",
    garmentTop: "roman_tunic_toga",
    garmentBottom: "roman_tunic",
    collarType: "draped_sash",
    footwear: "sandals",
    fabricTexture: "greek_trim",
    palette: {
      primary: "#FEF3C7",
      secondary: "#1D4ED8",
      accent: "#FACC15",
      trim: "#D97706",
      leather: "#6B3E17",
    },
    accessories: ["gold_sash"],
    defaultProp: "pointer",
    silhouetteTag: "roman_surveyor_tunic_pointer",
  },
  elena_astro: {
    id: "elena_astro",
    displayName: "Dra. Elena",
    role: "astrofísica",
    era: "space_cosmos",
    gender: "female",
    ageStage: "adult",
    bodyType: "average",
    skinTone: "#E8B896",
    hairColor: "#1F1612",
    hairStyle: "ponytail",
    headwear: "none",
    facialHair: "none",
    garmentTop: "lab_coat",
    garmentBottom: "dark_trousers",
    collarType: "lapel_badge",
    footwear: "sneakers",
    fabricTexture: "cotton",
    palette: {
      primary: "#E2E8F0",
      secondary: "#0369A1",
      accent: "#38BDF8",
      trim: "#FACC15",
      leather: "#0F172A",
    },
    accessories: ["glasses", "id_badge"],
    defaultProp: "tablet",
    silhouetteTag: "space_astrophysicist_tablet",
  },
  carlos_phys: {
    id: "carlos_phys",
    displayName: "Carlos",
    role: "ingeniero espacial",
    era: "space_cosmos",
    gender: "male",
    ageStage: "adult",
    bodyType: "tall",
    skinTone: "#C68642",
    hairColor: "#111827",
    hairStyle: "short",
    headwear: "none",
    facialHair: "mustache",
    garmentTop: "hoodie",
    garmentBottom: "dark_trousers",
    collarType: "hood_collar",
    footwear: "sneakers",
    fabricTexture: "cotton",
    palette: {
      primary: "#1D4ED8",
      secondary: "#0F172A",
      accent: "#38BDF8",
      trim: "#60A5FA",
      leather: "#0F172A",
    },
    accessories: ["hoodie_strings"],
    defaultProp: "pointer",
    silhouetteTag: "space_engineer_pointer",
  },
  // --- Historia Medieval (Castillo / Asedio) ---
  alvaro: {
    id: "alvaro",
    displayName: "Maestro Álvaro",
    role: "maestro cantero medieval",
    era: "medieval_castle",
    gender: "male",
    ageStage: "adult",
    bodyType: "stocky",
    skinTone: "#D8A47F",
    hairColor: "#3B2414",
    hairStyle: "short",
    headwear: "medieval_hood",
    facialHair: "beard_neat",
    garmentTop: "medieval_tunic",
    garmentBottom: "dark_trousers",
    collarType: "rope_sash",
    footwear: "leather_boots",
    fabricTexture: "wool",
    palette: {
      primary: "#7C2D12",
      secondary: "#44403C",
      accent: "#F59E0B",
      trim: "#D97706",
      leather: "#292524",
    },
    accessories: ["rope_belt", "wrist_wraps"],
    defaultProp: "mallet",
    silhouetteTag: "medieval_mason_hood_tunic",
  },
  beatriz: {
    id: "beatriz",
    displayName: "Cronista Beatriz",
    role: "archivera real",
    era: "medieval_castle",
    gender: "female",
    ageStage: "adult",
    bodyType: "slim",
    skinTone: "#F0C8A8",
    hairColor: "#5A2D0C",
    hairStyle: "bun",
    headwear: "medieval_hood",
    facialHair: "none",
    garmentTop: "medieval_tunic",
    garmentBottom: "dark_trousers",
    collarType: "draped_sash",
    footwear: "leather_boots",
    fabricTexture: "linen",
    palette: {
      primary: "#1E3A8A",
      secondary: "#92400E",
      accent: "#FACC15",
      trim: "#F59E0B",
      leather: "#451A03",
    },
    accessories: ["gold_sash"],
    defaultProp: "papyrus_scroll",
    silhouetteTag: "medieval_chronicler_scroll",
  },
  rodrigo: {
    id: "rodrigo",
    displayName: "Herrero Rodrigo",
    role: "armero de la fortaleza",
    era: "medieval_castle",
    gender: "male",
    ageStage: "senior",
    bodyType: "muscular",
    skinTone: "#C68642",
    hairColor: "#64748B",
    hairStyle: "headband",
    headwear: "linen_headband",
    facialHair: "mustache",
    garmentTop: "medieval_tunic",
    garmentBottom: "dark_trousers",
    collarType: "bronze_pectoral",
    footwear: "leather_boots",
    fabricTexture: "wool",
    palette: {
      primary: "#334155",
      secondary: "#78350F",
      accent: "#F97316",
      trim: "#B45309",
      leather: "#1C1917",
    },
    accessories: ["wrist_wraps"],
    defaultProp: "lantern",
    silhouetteTag: "medieval_smith_lantern",
  },
  // --- Suspenso Moderno (Hospital / Urbano) ---
  inspector_vera: {
    id: "inspector_vera",
    displayName: "Inspectora Vera",
    role: "investigadora forense",
    era: "urban_modern",
    gender: "female",
    ageStage: "adult",
    bodyType: "tall",
    skinTone: "#E6B89C",
    hairColor: "#1E1B18",
    hairStyle: "ponytail",
    headwear: "none",
    facialHair: "none",
    garmentTop: "trench_coat",
    garmentBottom: "tailored_trousers",
    collarType: "lapel_badge",
    footwear: "leather_boots",
    fabricTexture: "trench",
    palette: {
      primary: "#1E293B",
      secondary: "#0F172A",
      accent: "#EF4444",
      trim: "#64748B",
      leather: "#090D16",
    },
    accessories: ["id_badge", "trench_belt"],
    defaultProp: "flashlight",
    silhouetteTag: "urban_inspector_trench_light",
  },
  dr_salazar: {
    id: "dr_salazar",
    displayName: "Dr. Salazar",
    role: "médico de guardia",
    era: "urban_modern",
    gender: "male",
    ageStage: "senior",
    bodyType: "elder",
    skinTone: "#D9A886",
    hairColor: "#CBD5E1",
    hairStyle: "bald_sides",
    headwear: "none",
    facialHair: "mustache",
    garmentTop: "lab_coat",
    garmentBottom: "dark_trousers",
    collarType: "lapel_badge",
    footwear: "dress_shoes",
    fabricTexture: "cotton",
    palette: {
      primary: "#E2E8F0",
      secondary: "#0F766E",
      accent: "#14B8A6",
      trim: "#94A3B8",
      leather: "#1E293B",
    },
    accessories: ["glasses", "id_badge"],
    defaultProp: "blueprint_tube",
    silhouetteTag: "urban_doctor_plans",
  },
  vigilante_cruz: {
    id: "vigilante_cruz",
    displayName: "Vigilante Cruz",
    role: "guardia nocturno",
    era: "urban_modern",
    gender: "male",
    ageStage: "adult",
    bodyType: "stocky",
    skinTone: "#B67D52",
    hairColor: "#111827",
    hairStyle: "short",
    headwear: "baseball_cap",
    facialHair: "goatee",
    garmentTop: "casual_jacket",
    garmentBottom: "dark_trousers",
    collarType: "lapel_badge",
    footwear: "leather_boots",
    fabricTexture: "trench",
    palette: {
      primary: "#1D4ED8",
      secondary: "#0F172A",
      accent: "#FACC15",
      trim: "#60A5FA",
      leather: "#0F172A",
    },
    accessories: ["id_badge"],
    defaultProp: "key",
    silhouetteTag: "urban_guard_cap_key",
  },
  // --- Educativo (Fábrica de Microchips / Desierto de Silicio) ---
  profa_nora: {
    id: "profa_nora",
    displayName: "Profa. Nora",
    role: "ingeniera en microelectrónica",
    era: "modern_lab",
    gender: "female",
    ageStage: "adult",
    bodyType: "average",
    skinTone: "#E4B28D",
    hairColor: "#27170E",
    hairStyle: "curly",
    headwear: "none",
    facialHair: "none",
    garmentTop: "lab_coat",
    garmentBottom: "dark_trousers",
    collarType: "lapel_badge",
    footwear: "sneakers",
    fabricTexture: "cotton",
    palette: {
      primary: "#F8FAFC",
      secondary: "#0284C7",
      accent: "#22D3EE",
      trim: "#0EA5E9",
      leather: "#0F172A",
    },
    accessories: ["glasses", "id_badge"],
    defaultProp: "pointer",
    silhouetteTag: "edu_chip_engineer_nora",
  },
  lucas: {
    id: "lucas",
    displayName: "Lucas",
    role: "técnico aprendiz",
    era: "modern_lab",
    gender: "male",
    ageStage: "young",
    bodyType: "slim",
    skinTone: "#C68642",
    hairColor: "#111827",
    hairStyle: "short",
    headwear: "baseball_cap",
    facialHair: "none",
    garmentTop: "casual_jacket",
    garmentBottom: "dark_trousers",
    collarType: "hood_collar",
    footwear: "sneakers",
    fabricTexture: "cotton",
    palette: {
      primary: "#F59E0B",
      secondary: "#1E293B",
      accent: "#38BDF8",
      trim: "#FDE68A",
      leather: "#1E293B",
    },
    accessories: ["wrist_wraps"],
    defaultProp: "tablet",
    silhouetteTag: "edu_tech_apprentice_lucas",
  },
  // --- Comedia Animada ---
  pepe: {
    id: "pepe",
    displayName: "Chef Pepe",
    role: "cocinero nervioso",
    era: "comedy_suburban",
    gender: "male",
    ageStage: "adult",
    bodyType: "stocky",
    skinTone: "#F0BE99",
    hairColor: "#3F2312",
    hairStyle: "short",
    headwear: "chef_hat",
    facialHair: "mustache",
    garmentTop: "chef_apron",
    garmentBottom: "tailored_trousers",
    collarType: "lapel_collar",
    footwear: "sneakers",
    fabricTexture: "cotton",
    palette: {
      primary: "#FFFFFF",
      secondary: "#DC2626",
      accent: "#FACC15",
      trim: "#EF4444",
      leather: "#1E293B",
    },
    accessories: [],
    defaultProp: "frying_pan",
    silhouetteTag: "comedy_chef_hat_pan",
  },
  lola: {
    id: "lola",
    displayName: "Jueza Lola",
    role: "crítica culinaria",
    era: "comedy_suburban",
    gender: "female",
    ageStage: "adult",
    bodyType: "average",
    skinTone: "#D9A37C",
    hairColor: "#7C2D12",
    hairStyle: "bob",
    headwear: "none",
    facialHair: "none",
    garmentTop: "casual_jacket",
    garmentBottom: "dark_trousers",
    collarType: "draped_sash",
    footwear: "dress_shoes",
    fabricTexture: "cotton",
    palette: {
      primary: "#9333EA",
      secondary: "#F59E0B",
      accent: "#FDE047",
      trim: "#E9D5FF",
      leather: "#1F2937",
    },
    accessories: ["glasses"],
    defaultProp: "coffee_mug",
    silhouetteTag: "comedy_judge_mug",
  },
  repartidor_beto: {
    id: "repartidor_beto",
    displayName: "Beto",
    role: "ayudante veloz",
    era: "comedy_suburban",
    gender: "male",
    ageStage: "young",
    bodyType: "slim",
    skinTone: "#C68642",
    hairColor: "#111827",
    hairStyle: "curly",
    headwear: "baseball_cap",
    facialHair: "none",
    garmentTop: "hoodie",
    garmentBottom: "dark_trousers",
    collarType: "hood_collar",
    footwear: "sneakers",
    fabricTexture: "cotton",
    palette: {
      primary: "#16A34A",
      secondary: "#14532D",
      accent: "#FACC15",
      trim: "#86EFAC",
      leather: "#1E293B",
    },
    accessories: ["hoodie_strings"],
    defaultProp: "coffee_mug",
    silhouetteTag: "comedy_helper_cap",
  },
  // --- Ciencia Ficción (Luna Europa / Futuro) ---
  comandante_aria: {
    id: "comandante_aria",
    displayName: "Comandante Aria",
    role: "exploradora orbital",
    era: "sci_fi_future",
    gender: "female",
    ageStage: "adult",
    bodyType: "tall",
    skinTone: "#E9C0A2",
    hairColor: "#0F172A",
    hairStyle: "ponytail",
    headwear: "visor_helmet",
    facialHair: "none",
    garmentTop: "sci_fi_suit",
    garmentBottom: "dark_trousers",
    collarType: "bronze_pectoral",
    footwear: "leather_boots",
    fabricTexture: "metal",
    palette: {
      primary: "#E2E8F0",
      secondary: "#0369A1",
      accent: "#38BDF8",
      trim: "#22D3EE",
      leather: "#0F172A",
    },
    accessories: ["id_badge"],
    defaultProp: "hologram_pad",
    silhouetteTag: "scifi_commander_visor_suit",
  },
  tecnico_kael: {
    id: "tecnico_kael",
    displayName: "Técnico Kael",
    role: "ingeniero criogénico",
    era: "sci_fi_future",
    gender: "male",
    ageStage: "adult",
    bodyType: "muscular",
    skinTone: "#A96E38",
    hairColor: "#111827",
    hairStyle: "short",
    headwear: "none",
    facialHair: "goatee",
    garmentTop: "sci_fi_suit",
    garmentBottom: "dark_trousers",
    collarType: "bronze_pectoral",
    footwear: "leather_boots",
    fabricTexture: "metal",
    palette: {
      primary: "#F97316",
      secondary: "#1E293B",
      accent: "#38BDF8",
      trim: "#FDBA74",
      leather: "#0F172A",
    },
    accessories: ["wrist_wraps"],
    defaultProp: "wrench",
    silhouetteTag: "scifi_tech_orange_suit",
  },
  ia_orion: {
    id: "ia_orion",
    displayName: "Especialista Orión",
    role: "analista de señales",
    era: "sci_fi_future",
    gender: "neutral",
    ageStage: "adult",
    bodyType: "slim",
    skinTone: "#CBD5E1",
    hairColor: "#38BDF8",
    hairStyle: "short",
    headwear: "visor_helmet",
    facialHair: "none",
    garmentTop: "sci_fi_suit",
    garmentBottom: "dark_trousers",
    collarType: "bronze_pectoral",
    footwear: "leather_boots",
    fabricTexture: "metal",
    palette: {
      primary: "#0F172A",
      secondary: "#312E81",
      accent: "#A855F7",
      trim: "#38BDF8",
      leather: "#020617",
    },
    accessories: ["id_badge"],
    defaultProp: "hologram_pad",
    silhouetteTag: "scifi_analyst_neon_suit",
  },
  // --- Curiosidades (9.0) ---
  curioso_alex: {
    id: "curioso_alex",
    displayName: "Alex Curioso",
    role: "divulgador visual",
    era: "modern_lab",
    gender: "male",
    ageStage: "young",
    bodyType: "average",
    skinTone: "#E8B896",
    hairColor: "#2C1B10",
    hairStyle: "curly",
    headwear: "baseball_cap",
    facialHair: "none",
    garmentTop: "casual_jacket",
    garmentBottom: "dark_trousers",
    collarType: "lapel_badge",
    footwear: "sneakers",
    fabricTexture: "cotton",
    palette: {
      primary: "#F59E0B",
      secondary: "#1E293B",
      accent: "#38BDF8",
      trim: "#FEF08A",
      leather: "#0F172A",
    },
    accessories: ["id_badge"],
    defaultProp: "magnifying_glass",
    silhouetteTag: "curiosity_host_yellow_jacket",
  },
  dra_iris: {
    id: "dra_iris",
    displayName: "Dra. Iris",
    role: "bióloga científica",
    era: "modern_lab",
    gender: "female",
    ageStage: "adult",
    bodyType: "slim",
    skinTone: "#C68642",
    hairColor: "#111827",
    hairStyle: "bun",
    headwear: "none",
    facialHair: "none",
    garmentTop: "lab_coat",
    garmentBottom: "dark_trousers",
    collarType: "lapel_badge",
    footwear: "sneakers",
    fabricTexture: "cotton",
    palette: {
      primary: "#F8FAFC",
      secondary: "#0D9488",
      accent: "#22D3EE",
      trim: "#94A3B8",
      leather: "#1E293B",
    },
    accessories: ["glasses", "id_badge"],
    defaultProp: "flask",
    silhouetteTag: "curiosity_biologist_coat",
  },
  // --- Narrativa Emocional (9.0) ---
  mateo_relojero: {
    id: "mateo_relojero",
    displayName: "Don Mateo",
    role: "relojero veterano",
    era: "urban_modern",
    gender: "male",
    ageStage: "senior",
    bodyType: "elder",
    skinTone: "#E6BC98",
    hairColor: "#CBD5E1",
    hairStyle: "bald_sides",
    headwear: "none",
    facialHair: "beard_neat",
    garmentTop: "tweed_vest_tie",
    garmentBottom: "tailored_trousers",
    collarType: "shirt_tie",
    footwear: "dress_shoes",
    fabricTexture: "tweed",
    palette: {
      primary: "#78350F",
      secondary: "#FEF3C7",
      accent: "#F59E0B",
      trim: "#D6D3D1",
      leather: "#292524",
    },
    accessories: ["glasses", "tie"],
    defaultProp: "lantern",
    silhouetteTag: "emotional_watchmaker_warm_vest",
  },
  clara_hija: {
    id: "clara_hija",
    displayName: "Clara",
    role: "visitante inesperada",
    era: "urban_modern",
    gender: "female",
    ageStage: "adult",
    bodyType: "average",
    skinTone: "#F1C27D",
    hairColor: "#4A2511",
    hairStyle: "ponytail",
    headwear: "none",
    facialHair: "none",
    garmentTop: "casual_jacket",
    garmentBottom: "tailored_trousers",
    collarType: "draped_sash",
    footwear: "leather_boots",
    fabricTexture: "wool",
    palette: {
      primary: "#9F1239",
      secondary: "#1E293B",
      accent: "#FDE68A",
      trim: "#FDA4AF",
      leather: "#292524",
    },
    accessories: [],
    defaultProp: "coffee_mug",
    silhouetteTag: "emotional_visitor_crimson_coat",
  },
};

const PROC_SKINS = ["#F2C6A0", "#E8B896", "#D9A37C", "#C68642", "#A96E38", "#8D5524"];
const PROC_HAIRS = ["#1E1B18", "#3B2414", "#5A2D0C", "#111827", "#64748B", "#7C2D12"];
const PROC_BODY_TYPES = ["slim", "average", "muscular", "stocky", "tall"];
const PROC_PALETTES = [
  { primary: "#1D4ED8", secondary: "#0F172A", accent: "#FACC15", trim: "#60A5FA", leather: "#1E293B" },
  { primary: "#0F766E", secondary: "#134E4A", accent: "#22D3EE", trim: "#5EEAD4", leather: "#0F172A" },
  { primary: "#B45309", secondary: "#451A03", accent: "#FDE047", trim: "#F59E0B", leather: "#292524" },
  { primary: "#991B1B", secondary: "#450A0A", accent: "#FB923C", trim: "#FCA5A5", leather: "#1C1917" },
  { primary: "#6D28D9", secondary: "#1E1B4B", accent: "#38BDF8", trim: "#C4B5FD", leather: "#0F172A" },
];

/**
 * 7.0 — Sintetiza un personaje original determinista a partir de una semilla (seed)
 * para evitar repetir protagonistas entre historias distintas.
 */
export function forgeProceduralCharacter({
  seed = 1,
  role = "protagonista",
  era = "contemporary",
  gender = "male",
  index = 0,
}) {
  const h = Math.abs(Math.imul(Number(seed) + index * 37, 2654435761)) >>> 0;
  const pick = (arr, offset = 0) => arr[(h + offset * 13) % arr.length];
  const isMedieval = era === "medieval_castle";
  const isSciFi = era === "sci_fi_future" || era === "space_cosmos";
  const isComedy = era === "comedy_suburban";
  const pal = pick(PROC_PALETTES, 2);

  return {
    id: `proc_${era.slice(0, 6)}_${h.toString(16).slice(0, 5)}`,
    displayName: `${role} #${index + 1}`,
    role,
    era,
    gender,
    ageStage: h % 5 === 0 ? "senior" : h % 3 === 0 ? "young" : "adult",
    bodyType: pick(PROC_BODY_TYPES, 1),
    skinTone: pick(PROC_SKINS, 0),
    hairColor: pick(PROC_HAIRS, 3),
    hairStyle: gender === "female" ? pick(["ponytail", "bun", "bob", "curly"], 4) : pick(["short", "curly", "headband"], 4),
    headwear: isMedieval ? "medieval_hood" : isSciFi ? "visor_helmet" : isComedy ? "baseball_cap" : "none",
    facialHair: gender === "male" && h % 2 === 0 ? pick(["mustache", "beard_neat", "goatee"], 5) : "none",
    garmentTop: isMedieval ? "medieval_tunic" : isSciFi ? "sci_fi_suit" : isComedy ? "casual_jacket" : "lab_coat",
    garmentBottom: isMedieval || isSciFi || isComedy ? "dark_trousers" : "tailored_trousers",
    collarType: isSciFi ? "bronze_pectoral" : isMedieval ? "rope_sash" : "lapel_badge",
    footwear: isMedieval || isSciFi ? "leather_boots" : "sneakers",
    fabricTexture: isSciFi ? "metal" : isMedieval ? "wool" : "cotton",
    palette: { ...pal },
    accessories: h % 2 === 0 ? ["glasses"] : ["id_badge"],
    defaultProp: isSciFi ? "hologram_pad" : isMedieval ? "lantern" : isComedy ? "coffee_mug" : "tablet",
    silhouetteTag: `proc_${era}_${h.toString(16).slice(0, 4)}`,
    rigType: "modular_forge_3d",
    usesRpgModel: false,
    uvFaceResolution: 512,
    lipsyncCapable: true,
    generator: "ai-character-forge-7.0-procedural",
  };
}

/**
 * Construye un blueprint paramétrico individual garantizando rigor temático.
 * @param {Record<string, any>} char
 * @param {{ genre?: string, topic?: string }} [ctx]
 */
export function buildCharacterBlueprint(char, ctx = {}) {
  const genre = String(ctx.genre || "ciencia").toLowerCase();
  const topic = String(ctx.topic || "");
  const defaultEra = inferCharacterEra(genre, topic);
  const cid = String(char?.id || "actor").toLowerCase();

  const presetKey = Object.keys(BLUEPRINT_PRESETS).find((k) => cid === k || cid.startsWith(`${k}_`) || cid.startsWith("bg_w"));
  let base;
  if (cid.startsWith("bg_w")) {
    base = {
      ...BLUEPRINT_PRESETS.nefer,
      id: cid,
      displayName: "Obrero egipcio",
      role: "trabajador de cantera",
      skinTone: char.skin_tone || BLUEPRINT_PRESETS.nefer.skinTone,
      palette: {
        ...BLUEPRINT_PRESETS.nefer.palette,
        primary: char.outfit_color || BLUEPRINT_PRESETS.nefer.palette.primary,
      },
      bodyType: char.body_type || "average",
      gender: char.gender || "male",
      defaultProp: "none",
    };
  } else if (presetKey && BLUEPRINT_PRESETS[presetKey]) {
    base = {
      ...BLUEPRINT_PRESETS[presetKey],
      id: String(char?.id || presetKey),
      palette: { ...BLUEPRINT_PRESETS[presetKey].palette },
      accessories: [...BLUEPRINT_PRESETS[presetKey].accessories],
    };
  } else {
    const era = char?.era || defaultEra;
    const isEgypt = era === "historical_egypt";
    const isGreece = era === "historical_greece";
    const isNoir = era === "noir_1940s";
    base = {
      id: String(char?.id || "actor"),
      displayName: String(char?.id || "Personaje"),
      role: char?.role || (isEgypt ? "trabajador" : isNoir ? "testigo" : "especialista"),
      era,
      gender: char?.gender || "male",
      ageStage: char?.age_stage || "adult",
      bodyType: char?.body_type || "average",
      skinTone: char?.skin_tone || "#E8B896",
      hairColor: char?.hair_color || "#1E1B18",
      hairStyle: char?.hair_style || (isEgypt ? "headband" : isGreece ? "curly" : "short"),
      headwear: isEgypt ? "linen_headband" : isNoir ? "fedora" : "none",
      facialHair: isGreece ? "greek_beard_below_mouth" : char?.facial_hair || "none",
      garmentTop: isEgypt ? "bare_chest_sash" : isGreece ? "greek_himation" : isNoir ? "trench_coat" : "lab_coat",
      garmentBottom: isEgypt ? "shendyt" : isGreece ? "greek_chiton" : "dark_trousers",
      collarType: isEgypt ? "rope_sash" : isGreece ? "draped_sash" : isNoir ? "lapel_collar" : "lapel_badge",
      footwear: isEgypt || isGreece ? "sandals" : isNoir ? "leather_boots" : "sneakers",
      fabricTexture: isEgypt ? "linen" : isGreece ? "greek_trim" : isNoir ? "trench" : "cotton",
      palette: {
        primary: char?.outfit_color || (isEgypt ? "#EEDDBB" : isNoir ? "#334155" : "#F8FAFC"),
        secondary: isEgypt ? "#92400E" : isNoir ? "#0F172A" : "#0284C7",
        accent: "#FACC15",
        trim: isGreece ? "#D97706" : "#94A3B8",
        leather: "#3B2414",
      },
      accessories: char?.accessory && char.accessory !== "none" ? [char.accessory] : [],
      defaultProp: char?.held_prop || "none",
      silhouetteTag: `${era}_${char?.body_type || "average"}`,
    };
  }

  // Sobrescribir explícitos de la escena si están definidos (sin romper identidad)
  if (char?.skin_tone) base.skinTone = char.skin_tone;
  if (char?.body_type) base.bodyType = char.body_type;
  if (char?.gender) base.gender = char.gender;
  if (char?.age_stage) base.ageStage = char.age_stage;
  if (char?.held_prop) base.defaultProp = char.held_prop;

  return {
    ...base,
    rigType: defaultEra === "fantasy" && char?.rig_type === "gltf_cc0" ? "gltf_cc0" : "modular_forge_3d",
    usesRpgModel: false,
    uvFaceResolution: 512,
    lipsyncCapable: true,
    generator: "ai-character-forge-5.0",
  };
}

/**
 * Rechaza estrictamente modelos RPG de fantasía fuera de `fantasy`.
 * @param {string} genre
 * @param {Array<Record<string, any>>} scenes
 */
export function assertNoRpgModelsInNonFantasy(genre, scenes) {
  const g = String(genre || "").toLowerCase().trim();
  if (g === "fantasy" || g === "fantasia" || g === "fantasía") {
    return { passed: true, violations: [] };
  }
  const violations = [];
  for (const sc of scenes || []) {
    const order = sc?.scene_order ?? "?";
    for (const c of sc?.characters_json || []) {
      const model = String(c?.gltf_model || "").replace(/\.glb$/i, "").toLowerCase();
      if (c?.rig_type === "gltf_cc0" || FORBIDDEN_RPG_MODELS.has(model)) {
        violations.push(
          `Escena ${order}: actor '${c?.id}' usa rig_type='${c?.rig_type}' / gltf_model='${c?.gltf_model}' prohibido en género '${g}'.`
        );
      }
    }
  }
  return { passed: violations.length === 0, violations };
}

/**
 * Genera el manifiesto `character_blueprints.json` completo para un proyecto.
 * @param {{ slug: string, genre: string, topic: string, cast?: Array<Record<string, any>>, scenes?: Array<Record<string, any>> }} params
 */
export function forgeCharacterBlueprints({ slug, genre, topic, cast = [], scenes = [] }) {
  const era = inferCharacterEra(genre, topic);
  const byId = new Map();

  for (const member of cast) {
    if (!member?.id) continue;
    byId.set(member.id, buildCharacterBlueprint(member, { genre, topic }));
  }
  for (const sc of scenes) {
    for (const ch of sc?.characters_json || []) {
      if (!ch?.id || byId.has(ch.id)) continue;
      byId.set(ch.id, buildCharacterBlueprint(ch, { genre, topic }));
    }
  }

  return {
    version: "character-blueprints-5.0",
    slug,
    genre,
    era,
    topic,
    engine: "threejs-procedural-forge-local",
    blenderRequired: false,
    costUsd: 0,
    forbidsRpgModelsOutsideFantasy: true,
    characters: Object.fromEntries(byId.entries()),
    generatedAt: new Date().toISOString(),
  };
}
