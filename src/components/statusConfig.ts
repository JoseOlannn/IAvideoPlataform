import type {
  AspectRatio,
  BannerStyle,
  CameraMotion,
  CharacterAccessory,
  CharacterExpression,
  CharacterOutfit,
  CharacterPose,
  MusicMood,
  ProjectStatus,
  SceneEffect,
  SceneTransition,
  SubtitleStyle,
} from "@/types/video";

export type StatusMeta = {
  id: ProjectStatus;
  label: string;
  dotClass: string;
  badgeClass: string;
  columnBorderClass: string;
};

export const STATUS_LIST: ProjectStatus[] = [
  "borrador",
  "en_revision",
  "correccion",
  "aprobado",
  "renderizado",
];

export const STATUS_META: Record<ProjectStatus, StatusMeta> = {
  borrador: {
    id: "borrador",
    label: "Borrador",
    dotClass: "bg-zinc-400",
    badgeClass: "border-zinc-700 bg-zinc-800/80 text-zinc-200",
    columnBorderClass: "border-zinc-800",
  },
  en_revision: {
    id: "en_revision",
    label: "En revisión",
    dotClass: "bg-amber-400",
    badgeClass: "border-amber-500/30 bg-amber-500/10 text-amber-300",
    columnBorderClass: "border-amber-500/25",
  },
  correccion: {
    id: "correccion",
    label: "Corrección",
    dotClass: "bg-rose-400",
    badgeClass: "border-rose-500/30 bg-rose-500/10 text-rose-300",
    columnBorderClass: "border-rose-500/25",
  },
  aprobado: {
    id: "aprobado",
    label: "Aprobado",
    dotClass: "bg-sky-400",
    badgeClass: "border-sky-500/30 bg-sky-500/10 text-sky-300",
    columnBorderClass: "border-sky-500/25",
  },
  renderizado: {
    id: "renderizado",
    label: "Renderizado",
    dotClass: "bg-emerald-400",
    badgeClass: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
    columnBorderClass: "border-emerald-500/25",
  },
};

export const BACKGROUND_OPTIONS: { value: string; label: string }[] = [
  { value: "sim_earth_3d_orbit", label: "3D Tierra en órbita (documental)" },
  { value: "sim_earth_brake_shockwave", label: "3D Frenazo y ondas de choque" },
  { value: "sim_supersonic_wind", label: "3D Tormenta supersónica urbana" },
  { value: "sim_ocean_poles_3d", label: "3D Océanos migrando a polos" },
  { value: "sim_thermal_terminator_3d", label: "3D Terminador solar/helado" },
  { value: "sim_magnetic_field_3d", label: "3D Núcleo y magnetosfera" },
  { value: "sim_solar_system_3d", label: "3D Sistema solar" },
  { value: "sim_black_hole_3d", label: "3D Agujero negro" },
  { value: "sim_brain_neural_3d", label: "3D Cerebro y neuronas" },
  { value: "sim_dna_biology_3d", label: "3D ADN y biología" },
  { value: "sim_anatomy_heart_3d", label: "3D Anatomía / corazón" },
  { value: "sim_ocean_depths_3d", label: "3D Océanos profundos" },
  { value: "sim_ecosystem_forest_3d", label: "3D Ecosistema / bosque" },
  { value: "sim_city_skyline_3d", label: "3D Metrópoli nocturna" },
  { value: "sim_architecture_blueprint_3d", label: "3D Arquitectura blueprint" },
  { value: "sim_history_timeline_3d", label: "3D Historia y línea temporal" },
  { value: "sim_tech_ai_matrix_3d", label: "3D Tecnología e IA" },
  { value: "sim_weather_storm_3d", label: "3D Fenómenos / huracán" },
  { value: "sim_mystery_lighthouse_3d", label: "3D Faro nocturno (misterio)" },
  { value: "sim_christmas_clock_3d", label: "3D Reloj navideño gigante" },
  { value: "sim_christmas_rooftops_whip_3d", label: "3D Casas nevadas (whip pan)" },
  { value: "sim_santa_sleigh_hypersonic_3d", label: "3D Trineo hipersónico" },
  { value: "sim_reindeer_airwall_3d", label: "3D Muro de aire y renos" },
  { value: "sim_christmas_magic_calm_3d", label: "3D Noche cálida navideña" },
  { value: "sim_christmas_finale_3d", label: "3D Cierre festivo bokeh" },
  { value: "earth_space_spin", label: "Tierra girando (espacio)" },
  { value: "earth_sudden_brake", label: "Tierra frenando (shockwave)" },
  { value: "earth_oceans_poles", label: "Océanos migrando a los polos" },
  { value: "earth_day_night_split", label: "Tierra partida (sol/noche)" },
  { value: "city_inertia_storm", label: "Ciudad tormenta por inercia" },
  { value: "space_lab", label: "Laboratorio espacial" },
  { value: "chalk_physics", label: "Pizarrón física animada" },
  { value: "hospital_exterior_noche", label: "Hospital exterior noche" },
  { value: "urgencias", label: "Urgencias" },
  { value: "quirofano", label: "Quirófano" },
  { value: "clinica_rural", label: "Clínica rural" },
  { value: "casa_cocina", label: "Casa / Cocina" },
  { value: "recamara", label: "Recámara" },
  { value: "rancho_exterior", label: "Rancho exterior" },
  { value: "sala_juntas", label: "Sala de juntas" },
  { value: "room", label: "Habitación" },
  { value: "hospital", label: "Hospital clásico" },
  { value: "street_night", label: "Calle nocturna" },
  { value: "office", label: "Oficina" },
  { value: "classroom", label: "Salón de clases" },
];

export const ASPECT_RATIO_OPTIONS: { value: AspectRatio; label: string }[] = [
  { value: "9:16", label: "9:16 Vertical (Shorts/TikTok/Reels)" },
  { value: "16:9", label: "16:9 Horizontal (YouTube)" },
  { value: "1:1", label: "1:1 Cuadrado (Feed)" },
];

export const CAMERA_MOTION_OPTIONS: { value: CameraMotion; label: string }[] = [
  { value: "static", label: "Estática" },
  { value: "zoom_in", label: "Zoom In" },
  { value: "zoom_out", label: "Zoom Out" },
  { value: "pan_left", label: "Pan Izquierda" },
  { value: "pan_right", label: "Pan Derecha" },
  { value: "push_in_lento", label: "Push-in lento" },
  { value: "shake_suave", label: "Shake suave (tensión)" },
  { value: "orbit_drift", label: "Órbita flotante" },
  { value: "handheld", label: "Cámara en mano" },
  { value: "whip_pan", label: "Whip pan (barrido rápido)" },
  { value: "rack_focus", label: "Rack focus (enfoque)" },
  { value: "dolly_out", label: "Dolly out (revelación)" },
];

export const TRANSITION_OPTIONS: { value: SceneTransition; label: string }[] = [
  { value: "fade", label: "Fundido (fade)" },
  { value: "cross_dissolve", label: "Cross-dissolve" },
  { value: "slide_left", label: "Deslizar izquierda" },
  { value: "zoom_in", label: "Zoom entrada" },
  { value: "hard_cut", label: "Corte seco (giro)" },
  { value: "flash_white", label: "Flash blanco (impacto)" },
];

export const BANNER_STYLE_OPTIONS: { value: BannerStyle; label: string }[] = [
  { value: "default", label: "Estándar (blanco/amarillo)" },
  { value: "info", label: "Info (azul)" },
  { value: "alert", label: "Alerta (rojo)" },
  { value: "money", label: "Dinero (verde)" },
  { value: "time", label: "Tiempo / Hora (amarillo)" },
];

export const SUBTITLE_STYLE_OPTIONS: { value: SubtitleStyle; label: string }[] = [
  { value: "viral_yellow", label: "Viral amarillo (píldora)" },
  { value: "cinematic_glow", label: "Cinemático glow" },
  { value: "neon_cyan", label: "Neón cian (ciencia)" },
  { value: "editorial_clean", label: "Editorial limpio" },
  { value: "minimalist", label: "Minimalista" },
  { value: "podcast", label: "Podcast" },
  { value: "kinetic", label: "Kinetic typography" },
];

export const MUSIC_MOOD_OPTIONS: { value: MusicMood; label: string }[] = [
  { value: "science_doc", label: "Documental ciencia" },
  { value: "cinematic", label: "Cinemático épico" },
  { value: "suspense", label: "Suspenso / misterio" },
  { value: "emotional", label: "Emocional" },
  { value: "energetic", label: "Energético" },
  { value: "ambient", label: "Ambiental suave" },
  { value: "none", label: "Sin música" },
];

export const EFFECT_OPTIONS: { value: SceneEffect; label: string }[] = [
  { value: "none", label: "Ninguno" },
  { value: "floating_particles", label: "Partículas flotantes" },
  { value: "speed_lines", label: "Líneas de velocidad" },
  { value: "grid_pulse", label: "Rejilla pulsante" },
  { value: "spotlight", label: "Foco dramático" },
  { value: "volumetric_rays", label: "Rayos volumétricos" },
  { value: "atmospheric_fog", label: "Niebla atmosférica" },
  { value: "shockwave_rings", label: "Ondas de choque" },
  { value: "wind_debris", label: "Escombros y viento Mach" },
  { value: "ember_storm", label: "Tormenta de brasas" },
  { value: "snowfall", label: "Nieve en partículas" },
  { value: "snow_sparks", label: "Nieve y chispas Mach" },
  { value: "film_grain", label: "Grano de película" },
  { value: "bloom", label: "Bloom luminoso" },
  { value: "rain", label: "Lluvia atmosférica" },
  { value: "electricity", label: "Arcos eléctricos" },
];

export const EXPRESSION_OPTIONS: { value: CharacterExpression; label: string }[] = [
  { value: "neutral", label: "Neutral" },
  { value: "happy", label: "Feliz" },
  { value: "angry", label: "Enojado" },
  { value: "shocked", label: "Sorprendido" },
  { value: "sad", label: "Triste" },
  { value: "thinking", label: "Pensando" },
  { value: "tired", label: "Cansado" },
  { value: "scared", label: "Asustado" },
  { value: "proud", label: "Orgulloso" },
];

export const POSE_OPTIONS: { value: CharacterPose; label: string }[] = [
  { value: "idle", label: "Conversando (idle)" },
  { value: "pointing", label: "Señalando" },
  { value: "walking", label: "Caminando" },
  { value: "hands_up", label: "Manos arriba" },
  { value: "sitting", label: "Sentado" },
  { value: "lying", label: "Acostado" },
  { value: "operating", label: "Operando" },
  { value: "phone_call", label: "En llamada" },
  { value: "typing", label: "Escribiendo" },
  { value: "arms_crossed", label: "Brazos cruzados" },
  { value: "running", label: "Corriendo" },
  { value: "jumping", label: "Saltando" },
  { value: "bracing", label: "Aguantando viento" },
  { value: "reacting", label: "Reaccionando (impacto)" },
  { value: "waving", label: "Saludando" },
];

export const OUTFIT_OPTIONS: { value: CharacterOutfit; label: string }[] = [
  { value: "casual", label: "Casual" },
  { value: "doctor", label: "Doctor" },
  { value: "scientist", label: "Científico" },
  { value: "astronaut", label: "Astronauta" },
  { value: "suit", label: "Traje" },
  { value: "street", label: "Urbano" },
];

export const ACCESSORY_OPTIONS: { value: CharacterAccessory; label: string }[] = [
  { value: "none", label: "Ninguno" },
  { value: "glasses", label: "Lentes" },
  { value: "hat", label: "Sombrero" },
  { value: "chain", label: "Cadena" },
  { value: "stethoscope", label: "Estetoscopio" },
  { value: "santa_hat", label: "Gorro navideño" },
  { value: "crown", label: "Corona dorada" },
];
