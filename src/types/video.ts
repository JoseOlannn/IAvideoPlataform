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
  | "dolly_out"
  | "tracking"
  | "dolly_in"
  | "tilt_up"
  | "tilt_down"
  | "crane_up"
  | "crane_down"
  | "dolly_track"
  | "orbit_hero"
  | "dolly_zoom"
  | "arc_low";

export type SceneTransition =
  | "cut"
  | "fade"
  | "cross_dissolve"
  | "slide_left"
  | "zoom_in"
  | "hard_cut"
  | "flash_white"
  | "whip_pan"
  | "zoom_punch"
  | "wipe_band"
  | "flash_impact";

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

export type BannerStyle =
  | "default"
  | "info"
  | "alert"
  | "money"
  | "time"
  | "ribbon_yellow"
  | "ribbon_blue"
  | "ribbon_orange"
  | "ribbon_red";

export type SubtitleStyle =
  | "viral_yellow"
  | "cinematic_glow"
  | "neon_cyan"
  | "editorial_clean"
  | "minimalist"
  | "podcast"
  | "kinetic"
  | "clean_storytelling";

export type StoryWidgetType =
  | "none"
  | "typing_monitor"
  | "idea_cards_fan"
  | "equalizer_3d"
  | "subtitle_checklist"
  | "publish_card"
  | "metric_pill"
  | "icon_badges"
  | "timeline_card";

export type ComicSceneSpec = {
  layout: "single_splash" | "split_diagonal" | "duo_panels";
  caption_box?: string;
  onomatopoeia?: string;
  ink_color?: string;
  accent_color?: string;
};

export type StoryWidgetSpec = {
  type: StoryWidgetType;
  title?: string;
  value?: string;
  items?: string[];
  accent?: string;
};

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
  | "reloj"
  | "whip_whoosh"
  | "twist_riser"
  | "reveal_hit";

export type ShotType =
  | "establishing"
  | "wide"
  | "medium"
  | "closeup"
  | "extreme_closeup"
  | "over_the_shoulder"
  | "low_angle"
  | "high_angle"
  | "prop_focus";

export type LightingMood =
  | "neutral"
  | "warm"
  | "cold"
  | "dramatic"
  | "alert"
  | "golden_hour"
  | "noir_rim"
  | "warm_torch"
  | "studio_clean";

export type RenderMode =
  | "3d_cartoon"
  | "historical_3d"
  | "noir_cinematic"
  | "comic_illustrated"
  | "comic_3d"
  | "2.5d_hybrid"
  | "motion_graphics"
  | "documentary_visual";

export type CharacterGender = "male" | "female" | "neutral";

export type CharacterBodyType =
  | "slim"
  | "average"
  | "muscular"
  | "stocky"
  | "tall"
  | "child"
  | "elder";

export type CharacterEra =
  | "historical_egypt"
  | "historical_greece"
  | "ancient_roman"
  | "medieval_castle"
  | "space_cosmos"
  | "sci_fi_future"
  | "comedy_suburban"
  | "urban_modern"
  | "nature_adventure"
  | "noir_1940s"
  | "modern_lab"
  | "contemporary"
  | "fantasy";

export type WorldArchetype =
  | "city"
  | "village"
  | "house"
  | "room"
  | "castle"
  | "temple"
  | "hospital"
  | "school"
  | "factory"
  | "forest"
  | "mountain"
  | "desert"
  | "street"
  | "laboratory"
  | "futuristic_world"
  | "planet"
  | "space_station"
  | "ocean"
  | "ruins"
  | "ancient_civilization"
  | "fantasy_realm";

export type WorldSpec = {
  version?: string;
  archetype: WorldArchetype;
  backgroundId: string;
  seed: number;
  mood: string;
  timeOfDay: "day" | "golden" | "dusk" | "night" | "indoor" | "aurora";
  sky: { top: string; mid: string; horizon: string; stars: boolean; clouds: boolean };
  fog: { color: string; near: number; far: number };
  lighting: {
    hemiSky: string;
    hemiGround: string;
    hemiIntensity: number;
    keyColor: string;
    keyIntensity: number;
    keyPos: [number, number, number];
    rimColor: string;
    rimIntensity: number;
  };
  ground: { pattern: string; primary: string; secondary: string; accent: string; roughness: number; metalness?: number };
  palette: { primary: string; secondary: string; accent: string; trim: string };
  atmosphere: "none" | "rain" | "snow" | "dust" | "sparks" | "fireflies" | "holo_data" | "zero_g_dust";
  structures: Array<{
    kind: string;
    pos: [number, number, number];
    size: [number, number, number];
    color: string;
    accent?: string;
    rotY?: number;
  }>;
  props: Array<{
    kind: string;
    pos: [number, number, number];
    scale?: number;
    color?: string;
    rotY?: number;
  }>;
  crowdCount?: number;
  childrenOffsetZ: number;
  safeZones: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }>;
  obstacles: Array<{ id: string; minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number; blocksSightline?: boolean }>;
};

export type HeadwearType =
  | "none"
  | "nemes_cloth"
  | "linen_headband"
  | "fedora"
  | "noir_hat"
  | "laurel_none"
  | "helmet"
  | "chef_hat"
  | "visor_helmet"
  | "medieval_hood"
  | "baseball_cap";

export type ExportProfileId = "social_1080p" | "preview_720p";

export type CharacterBlueprint = {
  id: string;
  displayName?: string;
  role?: string;
  era: CharacterEra;
  gender: CharacterGender;
  ageStage?: AgeStage;
  bodyType: CharacterBodyType;
  skinTone: string;
  hairColor: string;
  hairStyle: string;
  headwear: HeadwearType;
  facialHair: string;
  garmentTop: string;
  garmentBottom: string;
  collarType: string;
  footwear: string;
  fabricTexture: "linen" | "tweed" | "trench" | "cotton" | "greek_trim" | "metal" | "wool";
  palette: {
    primary: string;
    secondary: string;
    accent: string;
    trim: string;
    leather: string;
  };
  accessories: string[];
  defaultProp?: HeldProp3D;
  silhouetteTag?: string;
  rigType: "modular_forge_3d" | "gltf_cc0";
  usesRpgModel?: boolean;
  uvFaceResolution?: number;
  lipsyncCapable?: boolean;
  generator?: string;
};

export type ContinuityState = {
  actors: Record<
    string,
    {
      x: number;
      y: number;
      z: number;
      facingDeg: number;
      outfit: string;
      heldProp: string;
      lastAction: string;
    }
  >;
  sledAdvance: number;
  doorOpenAngle: number;
  lastLighting: string;
  scenesTracked: number;
};

export type CharacterFacialHair = "none" | "mustache" | "beard" | "goatee" | "beard_neat" | "ceremonial_chin_beard" | "greek_beard_below_mouth";

export type HeldProp3D =
  | "none"
  | "chisel"
  | "mallet"
  | "rope"
  | "stone_block"
  | "papyrus_scroll"
  | "flashlight"
  | "magnifying_glass"
  | "briefcase"
  | "key"
  | "flask"
  | "pointer"
  | "tablet"
  | "torch"
  | "wrench"
  | "frying_pan"
  | "hologram_pad"
  | "blueprint_tube"
  | "coffee_mug"
  | "lantern";

export type ActionName3D =
  | "idle"
  | "walk"
  | "run"
  | "jump"
  | "sit"
  | "lift_heavy"
  | "throw_object"
  | "build_chisel"
  | "haul_rope"
  | "drive"
  | "fall"
  | "fight_choreo"
  | "point_explain"
  | "converse"
  | "listen"
  | "inspect_flashlight"
  | "open_door"
  | "react_shock"
  | "wave_greet"
  | "laugh_comedy"
  | "operate_console"
  | "react_fear"
  | "discover_eureka"
  | "duck_explosion"
  | "heartfelt_gesture";

export type SceneActionSpec = {
  actorId: string;
  action: ActionName3D;
  target?: string;
  startProgress?: number;
  endProgress?: number;
};

export type InteractiveProp3DSpec = {
  id: string;
  type:
    | "stone_block"
    | "wooden_sled"
    | "rope_coil"
    | "papyrus_table"
    | "gear_cluster"
    | "lever_rig"
    | "crate"
    | "evidence_board"
    | "lantern"
    | "pyramid_model"
    | "brazier"
    | "chalkboard_3d"
    | "energy_core"
    | "door_metal"
    | "pillar"
    | "balance_scale"
    | "compass_north";
  x: number;
  y?: number;
  z: number;
  scale?: number;
  rotationY?: number;
  animate?: "none" | "spin" | "bob" | "slide_x" | "slide_z" | "pulse" | "swing" | "lever_tilt";
  flying?: boolean;
  color?: string;
  label?: string;
};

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
  | "waving"
  | "falling"
  | "landing"
  | "grabbing"
  | "throwing"
  | "opening_door"
  | "climbing"
  | "sliding"
  | "dodging"
  | "building"
  | "discovering";

export type AgeStage = "young" | "adult" | "senior";

export type HairStyle =
  | "none"
  | "short"
  | "spiky"
  | "long"
  | "bald_sides"
  | "ponytail"
  | "bun"
  | "curly"
  | "nemes"
  | "headband"
  | "bald"
  | "bob";

export type CharacterOutfit =
  | "casual"
  | "doctor"
  | "suit"
  | "street"
  | "scientist"
  | "astronaut"
  | "egyptian_worker"
  | "egyptian_architect"
  | "detective"
  | "engineer"
  | "explorer"
  | "student";

export type CharacterAccessory =
  | "none"
  | "glasses"
  | "hat"
  | "chain"
  | "stethoscope"
  | "santa_hat"
  | "crown";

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
  | "stage3d_studio"
  | "stage3d_hospital_night"
  | "stage3d_rural_clinic"
  | "stage3d_boardroom"
  | "stage3d_egypt_village"
  | "stage3d_lab_tech"
  | "stage3d_dark_street"
  | "stage3d_office_desk"
  | "stage3d_giza_pyramids"
  | "stage3d_wrangel_ice_island"
  | "stage3d_egypt_pyramid_site"
  | "stage3d_egypt_quarry_workshop"
  | "stage3d_egypt_palace_hall"
  | "stage3d_noir_rainy_alley"
  | "stage3d_noir_archive_room"
  | "stage3d_noir_corridor"
  | "stage3d_edu_physics_lab"
  | "stage3d_edu_hologram_stage"
  | "stage3d_edu_workshop_studio"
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
  | "cerebro"
  | "wombat_cubos"
  | "silla"
  | "pinguino_general"
  | "soldados_fila"
  | "raton_madera"
  | "pc_antigua"
  | "luna_cuerda"
  | "una_gigante"
  | "refri_liga"
  | "brazos_enredados"
  | "hueso_hioides"
  | "sombra_trastes"
  | "nube_sin_sombra";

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
  rig_mode?: "v4" | "v5";
  archetype?: "stickman" | "cartoon_capsule";
  outfit_color?: string;
  z_depth?: number;
  action_sequence?: {
    pose: CharacterPose;
    from_ms: number;
    to_ms: number;
    move_to_x?: number;
    move_to_y?: number;
    jump_height?: number;
    transition_frames?: number;
  }[];
  expression_from?: CharacterExpression;
  expression_transition_frames?: number;
  gaze_target?: { x: number; y: number };
  initial_velocity_x?: number;
  initial_stride_phase?: number;
  allow_costume_change?: boolean;
  gender?: CharacterGender;
  body_type?: CharacterBodyType;
  facial_hair?: CharacterFacialHair;
  held_prop?: HeldProp3D;
  facing_deg?: number;
  move_to_z?: number;
  action_name?: ActionName3D;
  prev_action_name?: ActionName3D;
  action_phase?: number;
  rig_type?: "modular_forge_3d" | "gltf_cc0" | "procedural";
  gltf_model?: string;
  hand_contact_verified?: boolean;
  era?: CharacterEra;
  character_blueprint?: CharacterBlueprint | null;
  custom_model_url?: string | null;
  custom_model_license?: string | null;
  render_style?: "pixar_aces" | "comic_3d";
  facing?: "left" | "right" | "front";
  species?: "human" | "animal" | "creature" | "robot" | "alien" | "historical" | "fantasy";
  character_uuid?: string;
  facial_structure?: Record<string, unknown>;
  body_proportions?: {
    heightScale?: number;
    shoulderWidth?: number;
    torsoRatio?: number;
    limbRatio?: number;
    headScale?: number;
  };
  motion_profile?: {
    irregularity?: number;
    pause_at?: number;
    pause_width?: number;
    direction_flip_at?: number | null;
    secondary_gain?: number;
  };
};

export type ProceduralAssetSpec = {
  id: string;
  category:
    | "landscape"
    | "structure"
    | "vehicle"
    | "scientific"
    | "object"
    | "environmental"
    | "decoration";
  archetype: string;
  layer: "back" | "mid" | "front";
  seed: number;
  signature: string;
  x: number;
  y: number;
  scale?: number;
  primaryColor?: string;
  secondaryColor?: string;
  accentColor?: string;
  complexity?: number;
};

export type SceneInteraction = {
  id?: string;
  type:
    | "grab"
    | "carry"
    | "release"
    | "throw"
    | "open_door"
    | "point_at"
    | "touch"
    | "collide"
    | "character_react";
  actor_id?: string;
  target_id?: string;
  at_ms?: number;
  end_ms?: number;
  origin_x?: number;
  origin_y?: number;
  target_x?: number;
  target_y?: number;
  vx?: number;
  vy?: number;
  gravity?: number;
  restitution?: number;
  friction?: number;
  recoil_dir?: number;
  reaction_expression?: CharacterExpression;
};

export type PhysicsObjectSpec = {
  id: string;
  kind?: "energy_orb" | "crate" | "box" | "ball" | "door";
  x: number;
  y: number;
  floor_y?: number;
  vx?: number;
  vy?: number;
  gravity?: number;
  restitution?: number;
  friction?: number;
  radius?: number;
  width?: number;
  height?: number;
  open_angle_deg?: number;
  color?: string;
  start_ms?: number;
  simulate?: boolean;
};

export type ParticleEmitterSpec = {
  id?: string;
  type: "dust" | "smoke" | "fire" | "sparks" | "debris";
  x: number;
  y: number;
  floorY?: number;
  startSec?: number;
  start_ms?: number;
  lifetimeSec?: number;
  count?: number;
  color?: string;
};

export type EnvironmentAnimationConfig = {
  clouds?: boolean;
  vegetation?: boolean;
  water?: boolean;
  dynamic_lights?: boolean;
  wind_strength?: number;
};

export type SceneMode =
  | "subject_demo_3d"
  | "diagram_3d"
  | "character_story_3d";

export type VisualSubjectSpec = {
  kind:
    | "cat_righting_3d"
    | "airplane_globe_3d"
    | "microchip_wafer_3d"
    | "planet_orbit_3d"
    | "mechanical_system_3d"
    | "molecule_atom_3d";
  mode: SceneMode;
  phase: string;
  primarySubject: string;
  slowMotion?: boolean;
  angleDeg?: number;
  showArrows?: boolean;
  showGrid?: boolean;
  accentColor?: string;
  secondaryColor?: string;
  annotationLabel?: string;
};

export type ArtStyleDirection =
  | "cinematic"
  | "realistic"
  | "stylized"
  | "anime"
  | "stop_motion"
  | "documentary"
  | "comic_3d";

export type UniverseObjectSpec = {
  id: string;
  uuid?: string;
  name: string;
  category: string;
  position: [number, number, number];
  scale?: number;
  behavior?: string;
  materials?: {
    primary?: string;
    accent?: string;
    roughness?: number;
    metalness?: number;
  };
  collisionAabb?: Record<string, number>;
  identityHash?: string;
};

export type RetentionMetaSpec = {
  hookStrategy?: string;
  isHookWindow?: boolean;
  narrativeRole?: string;
  tensionLevel?: number;
  openLoopState?: string;
  patternInterrupt?: string | null;
  visualPayoff?: boolean;
  isDelayedReveal?: boolean;
  informationGain?: number;
  emotionalIntent?: string;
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
  interactions_json?: SceneInteraction[];
  physics_objects_json?: PhysicsObjectSpec[];
  particle_emitters_json?: ParticleEmitterSpec[];
  environment_animation?: EnvironmentAnimationConfig | null;
  camera_target_id?: string | null;
  continue_from_prev?: boolean;
  action_arc_id?: string | null;
  procedural_assets_json?: ProceduralAssetSpec[];
  composition_spec?: {
    layout: string;
    palette: string;
    horizonPct?: number;
  };
  creative_signature?: string;
  story_widget?: StoryWidgetSpec | null;
  bubble_style?: "rounded" | "comic_rect";
  comic_panel?: ComicSceneSpec | null;
  narration_excerpt?: string;
  anchor_phrase?: string;
  visual_description?: string;
  render_mode?: RenderMode;
  genre?: string;
  era?: CharacterEra;
  crowd_count?: number;
  world_spec?: WorldSpec | null;
  depth_of_field?: boolean;
  camera_y_offset?: number;
  kinetic_overlay?: {
    counter?: { value: string; label?: string; accent?: string };
    speed_lines?: boolean;
    impact_burst?: boolean;
    pip_badge?: { title: string; subtitle?: string; icon?: string };
  } | null;
  scene_actions?: SceneActionSpec[];
  interactive_props_3d?: InteractiveProp3DSpec[];
  retention_meta?: RetentionMetaSpec | null;
  scene_mode?: SceneMode;
  visual_subject_spec?: VisualSubjectSpec | null;
  music_breath_before_ms?: number;
  universe_objects_3d?: UniverseObjectSpec[];
  art_style_direction?: ArtStyleDirection;
  world_zone?: string;
  world_weather?: string;
  animation_state_machine?: Record<string, unknown>;
  universal_world_blueprint?: Record<string, unknown> | null;
  universal_prop_blueprints?: Array<Record<string, unknown>>;
  character_blueprint?: Record<string, unknown> | null;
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
