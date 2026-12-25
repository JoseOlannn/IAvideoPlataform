export type ProjectFormat = "short" | "long";

export type AspectRatio = "9:16" | "16:9" | "1:1";

export type ProjectStatus =
  | "borrador"
  | "en_revision"
  | "correccion"
  | "aprobado"
  | "renderizado";

export type CameraMotion =
  | "static"
  | "zoom_in"
  | "zoom_out"
  | "pan_left"
  | "pan_right"
  | "push_in_lento"
  | "shake_suave"
  | "orbit_drift"
  | "handheld"
  | "whip_pan"
  | "rack_focus"
  | "dolly_out";

export type SceneTransition =
  | "fade"
  | "cross_dissolve"
  | "slide_left"
  | "zoom_in"
  | "hard_cut"
  | "flash_white";

export type VisualStyle =
  | "documentary_3d"
  | "science_simulation"
  | "animated_storytelling"
  | "motion_graphics";

export type EditProfile = "short" | "story" | "documentary";

export type ColorGrade =
  | "neutral"
  | "cinematic_teal_orange"
  | "science_cool"
  | "warm_story"
  | "noir_suspense"
  | "documentary_clean";

export type WorldAction =
  | "idle"
  | "pulse"
  | "accelerate"
  | "erupt"
  | "zoom_core"
  | "storm";

export type MediaAssetSpec = {
  id: string;
  src: string;
  kind?: "photo" | "texture" | "illustration";
  license: string;
  source?: string;
  attribution_text?: string;
  resolution?: string;
  opacity?: number;
};

export type SceneEffect =
  | "none"
  | "floating_particles"
  | "speed_lines"
  | "grid_pulse"
  | "spotlight"
  | "volumetric_rays"
  | "atmospheric_fog"
  | "shockwave_rings"
  | "wind_debris"
  | "ember_storm"
  | "snowfall"
  | "snow_sparks"
  | "film_grain"
  | "bloom"
  | "rain"
  | "electricity";

export type BannerStyle = "default" | "info" | "alert" | "money" | "time";

export type SubtitleStyle =
  | "viral_yellow"
  | "cinematic_glow"
  | "neon_cyan"
  | "editorial_clean"
  | "minimalist"
  | "podcast"
  | "kinetic";

export type MusicMood =
  | "none"
  | "cinematic"
  | "suspense"
  | "science_doc"
  | "emotional"
  | "energetic"
  | "ambient";

export type SfxType =
  | "whoosh"
  | "impact"
  | "riser"
  | "heartbeat"
  | "latido"
  | "ecg_beep"
  | "monitor_ecg"
  | "door"
  | "puerta"
  | "ui_pop"
  | "wind_gust"
  | "viento"
  | "frenazo"
  | "alarma"
  | "notificacion"
  | "golpe_banner"
  | "sub_drop"
  | "rumble"
  | "electric_zap"
  | "footsteps"
  | "pasos"
  | "paper_flip"
  | "papel"
  | "keyboard"
  | "teclado"
  | "water_splash"
  | "agua"
  | "thunder"
  | "trueno"
  | "clock_tick"
  | "reloj";

export type ShotType =
  | "establishing"
  | "wide"
  | "medium"
  | "closeup"
  | "extreme_closeup";

export type LightingMood = "neutral" | "warm" | "cold" | "dramatic" | "alert";

export type CharacterExpression =
  | "neutral"
  | "happy"
  | "angry"
  | "shocked"
  | "sad"
  | "thinking"
  | "tired"
  | "scared"
  | "proud";

export type CharacterPose =
  | "idle"
  | "pointing"
  | "walking"
  | "hands_up"
  | "sitting"
  | "lying"
  | "operating"
  | "phone_call"
  | "typing"
  | "arms_crossed"
  | "running"
  | "jumping"
  | "bracing"
  | "reacting"
  | "waving";

export type AgeStage = "young" | "adult" | "senior";

export type HairStyle = "none" | "short" | "spiky" | "long" | "bald_sides";

export type CharacterOutfit =
  | "casual"
  | "doctor"
  | "suit"
  | "street"
  | "scientist"
  | "astronaut";

export type CharacterAccessory =
  | "none"
  | "glasses"
  | "hat"
  | "chain"
  | "stethoscope"
  | "santa_hat";

export type BackgroundId =
  | "room"
  | "hospital"
  | "hospital_exterior_noche"
  | "urgencias"
  | "quirofano"
  | "casa_cocina"
  | "recamara"
  | "clinica_rural"
  | "office"
  | "oficina"
  | "street_night"
  | "calle_noche"
  | "rancho_exterior"
  | "sala_juntas"
  | "classroom"
  | "aula"
  | "rancho"
  | "espacio"
  | "ciudad"
  | "oceano"
  | "space_lab"
  | "chalk_physics"
  | "earth_space_spin"
  | "earth_sudden_brake"
  | "earth_oceans_poles"
  | "earth_day_night_split"
  | "city_inertia_storm"
  | "sim_earth_3d_orbit"
  | "sim_earth_brake_shockwave"
  | "sim_supersonic_wind"
  | "sim_ocean_poles_3d"
  | "sim_thermal_terminator_3d"
  | "sim_magnetic_field_3d"
  | "sim_solar_system_3d"
  | "sim_black_hole_3d"
  | "sim_brain_neural_3d"
  | "sim_dna_biology_3d"
  | "sim_anatomy_heart_3d"
  | "sim_ocean_depths_3d"
  | "sim_ecosystem_forest_3d"
  | "sim_city_skyline_3d"
  | "sim_architecture_blueprint_3d"
  | "sim_history_timeline_3d"
  | "sim_tech_ai_matrix_3d"
  | "sim_weather_storm_3d"
  | "sim_christmas_clock_3d"
  | "sim_christmas_rooftops_whip_3d"
  | "sim_santa_sleigh_hypersonic_3d"
  | "sim_reindeer_airwall_3d"
  | "sim_christmas_magic_calm_3d"
  | "sim_christmas_finale_3d"
  | "sim_mystery_lighthouse_3d"
  | (string & {});

export type PropType =
  | "camilla"
  | "monitor_ecg"
  | "reloj"
  | "calendario"
  | "telefono"
  | "laptop"
  | "escritorio"
  | "lampara"
  | "puerta"
  | "ventana"
  | "ventana_barrotes"
  | "camioneta"
  | "helicoptero"
  | "avion"
  | "mesa"
  | "cama"
  | "titulo_enmarcado"
  | "frascos"
  | "frascos_rx"
  | "jeringa"
  | "letreros"
  | "letrero_hospital"
  | "autos"
  | "olas"
  | "mapa"
  | "tierra"
  | "cerebro";

export type SceneProp = {
  id: PropType;
  x: number;
  y: number;
  scale?: number;
  layer?: "back" | "mid" | "front";
  animate?: "none" | "float" | "blink" | "enter_left" | "enter_right" | "pulse";
  label?: string;
};

export type MotionGraphicSpec =
  | {
      type: "counter";
      title: string;
      from: number;
      to: number;
      unit?: string;
      subtitle?: string;
      color?: string;
      y?: number;
    }
  | {
      type: "comparison";
      title?: string;
      leftLabel: string;
      leftValue: string;
      leftColor?: string;
      rightLabel: string;
      rightValue: string;
      rightColor?: string;
      y?: number;
    }
  | {
      type: "bar_chart";
      title: string;
      items: { label: string; value: number; unit?: string; color?: string }[];
      y?: number;
    }
  | {
      type: "timeline";
      title?: string;
      steps: { time: string; label: string }[];
      y?: number;
    }
  | {
      type: "formula";
      expression: string;
      caption?: string;
      y?: number;
    }
  | {
      type: "arrow_callout";
      label: string;
      x?: number;
      y?: number;
      angleDeg?: number;
    };

export type SceneCharacter = {
  id: string;
  x: number;
  y: number;
  scale: number;
  pose: CharacterPose;
  expression: CharacterExpression;
  outfit: CharacterOutfit;
  accessory: CharacterAccessory;
  flipX?: boolean;
  speaking?: boolean;
  age_stage?: AgeStage;
  hair_style?: HairStyle;
  hair_color?: string;
  skin_tone?: string;
  move_to_x?: number;
  move_to_y?: number;
  enter_from?: "left" | "right" | "bottom";
};

export type SceneRecord = {
  id?: string;
  project_id?: string;
  scene_order: number;
  start_ms: number;
  end_ms: number;
  background_id: BackgroundId;
  camera_motion: CameraMotion;
  banner_text: string | null;
  speech_bubble: string | null;
  characters_json: SceneCharacter[];
  is_approved: boolean;
  transition?: SceneTransition;
  effect_id?: SceneEffect;
  callout_text?: string | null;
  banner_style?: BannerStyle;
  props_json?: SceneProp[];
  motion_graphic?: MotionGraphicSpec | null;
  sfx_cue?: SfxType | null;
  lighting?: LightingMood;
  shot_type?: ShotType;
  visual_style?: VisualStyle;
  narrative_goal?: string;
  act_label?: string;
  world_action?: WorldAction;
  color_grade?: ColorGrade;
  media_asset?: MediaAssetSpec | null;
};

export type ProjectMetadata = {
  social_title?: string;
  social_description?: string;
  hashtags?: string[];
  voice?: string;
  duration_ms?: number;
  aspect_ratio?: AspectRatio;
  category?: string;
  subtitle_style?: SubtitleStyle;
  music_mood?: MusicMood;
  audio_mix_path?: string;
  [key: string]: unknown;
};

export type ProjectRecord = {
  id: string;
  slug: string;
  title: string;
  topic: string;
  format: ProjectFormat;
  status: ProjectStatus;
  script_text: string;
  audio_path: string | null;
  captions_path: string | null;
  video_path: string | null;
  metadata_json: ProjectMetadata;
  created_at: string;
  updated_at: string;
  aspect_ratio?: AspectRatio;
  category?: string;
  thumbnail_path?: string | null;
  subtitles_srt_path?: string | null;
  qc_status?: "passed" | "failed" | "pending" | null;
  qc_report_json?: Record<string, unknown> | null;
  publishing_package_json?: Record<string, unknown> | null;
};

export type ReviewNoteRecord = {
  id: string;
  project_id: string;
  scene_order: number | null;
  note: string;
  resolved: boolean;
  created_at: string;
};

export type RenderJobStatus = "queued" | "rendering" | "done" | "failed";

export type RenderJobRecord = {
  id: string;
  project_id: string;
  status: RenderJobStatus;
  progress: number;
  output_path: string | null;
  error_log: string | null;
  created_at: string;
};

export type WordTimestamp = {
  word: string;
  startMs: number;
  endMs: number;
};

export type TimestampsFile = {
  slug: string;
  voice: string;
  durationMs: number;
  wordCount: number;
  words: WordTimestamp[];
};

export type MainVideoProps = {
  scenes: SceneRecord[];
  audioUrl: string | null;
  captions: WordTimestamp[];
  durationInFrames: number;
  aspectRatio?: AspectRatio;
  subtitleStyle?: SubtitleStyle;
  colorGrade?: ColorGrade;
  visualStylePreset?: string;
  showPodcastVisualizer?: boolean;
};

/* ---------- Thumbnail & Cover Studio 4.0 ---------- */

export type ThumbnailStyle =
  | "cinematic"
  | "mystery"
  | "science"
  | "documentary"
  | "educational"
  | "history"
  | "viral"
  | "minimalist"
  | "realistic"
  | "3d_illustration"
  | "editorial";

export type ThumbnailFormat = "1280x720" | "1080x1920" | "1080x1080";

export type ThumbnailLayout = "bold_left" | "center_hero" | "split_dramatic";

export type ThumbnailVariant = {
  id: string;
  label: string;
  style: ThumbnailStyle;
  format: ThumbnailFormat;
  layout: ThumbnailLayout;
  headline: string;
  kicker?: string;
  accentColor: string;
  textColor: string;
  bgTint?: string;
  shadowStrength?: number;
  textX: number;
  textY: number;
  textScale: number;
  sceneIndex: number;
  backgroundId: BackgroundId;
  showCharacter: boolean;
  showLogo: boolean;
  customImageUrl?: string | null;
  brief?: string;
  imagePath?: string | null;
  cloudUrl?: string | null;
  isFavorite?: boolean;
  createdAt: string;
  status: "draft" | "rendered" | "synced";
};

export type ThumbnailStudioState = {
  activeVariantId: string | null;
  lockedFavoriteId: string | null;
  variants: ThumbnailVariant[];
  history: { at: string; action: string; variantId: string; note?: string }[];
  updatedAt: string;
};
