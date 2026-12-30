/**
 * Validación determinista del JSON de escenas contra STYLE.md v3.0 y continuidad temporal.
 */

import { getEditProfile } from "../editing/profiles.mjs";

export const VALID_BACKGROUNDS = new Set([
  "room",
  "hospital",
  "hospital_exterior_noche",
  "urgencias",
  "quirofano",
  "casa_cocina",
  "recamara",
  "clinica_rural",
  "office",
  "oficina",
  "street_night",
  "calle_noche",
  "rancho",
  "rancho_exterior",
  "sala_juntas",
  "classroom",
  "aula",
  "espacio",
  "ciudad",
  "oceano",
  "space_lab",
  "chalk_physics",
  "earth_space_spin",
  "earth_sudden_brake",
  "earth_oceans_poles",
  "earth_day_night_split",
  "city_inertia_storm",
  "sim_earth_3d_orbit",
  "sim_earth_brake_shockwave",
  "sim_supersonic_wind",
  "sim_ocean_poles_3d",
  "sim_thermal_terminator_3d",
  "sim_magnetic_field_3d",
  "sim_solar_system_3d",
  "sim_black_hole_3d",
  "sim_brain_neural_3d",
  "sim_dna_biology_3d",
  "sim_anatomy_heart_3d",
  "sim_ocean_depths_3d",
  "sim_ecosystem_forest_3d",
  "sim_city_skyline_3d",
  "sim_architecture_blueprint_3d",
  "sim_history_timeline_3d",
  "sim_tech_ai_matrix_3d",
  "sim_weather_storm_3d",
  "sim_christmas_clock_3d",
  "sim_christmas_rooftops_whip_3d",
  "sim_santa_sleigh_hypersonic_3d",
  "sim_reindeer_airwall_3d",
  "sim_christmas_magic_calm_3d",
  "sim_christmas_finale_3d",
  "sim_mystery_lighthouse_3d",
]);

export const VALID_CAMERA_MOTIONS = new Set([
  "static",
  "zoom_in",
  "zoom_out",
  "pan_left",
  "pan_right",
  "push_in_lento",
  "shake_suave",
  "orbit_drift",
  "handheld",
  "whip_pan",
  "rack_focus",
  "dolly_out",
  "tracking",
  "dolly_in",
  "tilt_up",
  "tilt_down",
  "dolly_zoom",
  "orbit_hero",
  "dolly_track",
  "crane_down",
  "crane_up",
  "arc_low",
]);

export const VALID_TRANSITIONS = new Set([
  "fade",
  "cross_dissolve",
  "slide_left",
  "zoom_in",
  "hard_cut",
  "flash_white",
  "zoom_punch",
  "whip_pan",
]);

export const VALID_EFFECTS = new Set([
  "none",
  "floating_particles",
  "speed_lines",
  "grid_pulse",
  "spotlight",
  "volumetric_rays",
  "atmospheric_fog",
  "shockwave_rings",
  "wind_debris",
  "ember_storm",
  "snowfall",
  "snow_sparks",
  "film_grain",
  "bloom",
  "rain",
  "electricity",
]);

export const VALID_BANNER_STYLES = new Set([
  "default",
  "info",
  "alert",
  "money",
  "time",
  "ribbon_yellow",
  "ribbon_blue",
  "ribbon_red",
  "ribbon_gold",
  "ribbon_green",
]);

export const VALID_EXPRESSIONS = new Set([
  "neutral",
  "happy",
  "angry",
  "shocked",
  "sad",
  "thinking",
  "tired",
  "scared",
  "proud",
]);

export const VALID_POSES = new Set([
  "idle",
  "pointing",
  "walking",
  "hands_up",
  "sitting",
  "lying",
  "operating",
  "phone_call",
  "typing",
  "arms_crossed",
  "running",
  "jumping",
  "bracing",
  "reacting",
  "waving",
  "falling",
  "landing",
  "grabbing",
  "throwing",
  "opening_door",
  "climbing",
  "sliding",
  "dodging",
  "building",
  "discovering",
]);

export const VALID_OUTFITS = new Set([
  "casual",
  "doctor",
  "suit",
  "street",
  "scientist",
  "astronaut",
]);

export const VALID_ACCESSORIES = new Set([
  "none",
  "glasses",
  "hat",
  "chain",
  "stethoscope",
  "santa_hat",
  "crown",
]);

export const VALID_PROPS = new Set([
  "camilla",
  "monitor_ecg",
  "reloj",
  "calendario",
  "telefono",
  "laptop",
  "escritorio",
  "lampara",
  "puerta",
  "ventana",
  "ventana_barrotes",
  "camioneta",
  "helicoptero",
  "avion",
  "cama",
  "mesa",
  "titulo_enmarcado",
  "frascos",
  "frascos_rx",
  "jeringa",
  "letreros",
  "letrero_hospital",
  "autos",
  "olas",
  "mapa",
  "tierra",
  "cerebro",
  "wombat_cubos",
  "silla",
  "pinguino_general",
  "soldados_fila",
  "raton_madera",
  "pc_antigua",
  "luna_cuerda",
  "una_gigante",
  "refri_liga",
  "brazos_enredados",
  "hueso_hioides",
  "sombra_trastes",
  "nube_sin_sombra",
]);

export const VALID_SFX = new Set([
  "whoosh",
  "impact",
  "riser",
  "heartbeat",
  "latido",
  "ecg_beep",
  "monitor_ecg",
  "door",
  "puerta",
  "ui_pop",
  "wind_gust",
  "viento",
  "frenazo",
  "alarma",
  "notificacion",
  "golpe_banner",
  "sub_drop",
  "rumble",
  "electric_zap",
  "footsteps",
  "pasos",
  "paper_flip",
  "papel",
  "keyboard",
  "teclado",
  "water_splash",
  "agua",
  "thunder",
  "trueno",
  "clock_tick",
  "reloj",
  "crystal_ping",
  "reveal_hit",
  "twist_riser",
]);

const SAFE_PROP_X_MIN = 0;
const SAFE_PROP_X_MAX = 100;
const SAFE_PROP_Y_MIN = 14;
const SAFE_PROP_Y_MAX = 86;
const MIN_SPEAKING_SCALE = 0.98;
const MIN_HERO_PROP_SCALE = 0.94;
const MAX_VISUAL_ELEMENTS = 3;
const MAX_WIDE_DURATION_MS = 2000;
const MAX_BANNER_WORDS = 6;
const MAX_DATA_CARD_ITEMS = 2;

function countWords(text) {
  return String(text || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

export function validateScenesAgainstStyle(
  scenes,
  expectedDurationMs = null,
  options = {}
) {
  const editProfile = options?.profile ? getEditProfile(options.profile) : null;
  const strictRhythm = Boolean(options?.strictRhythm);
  const maxSceneDurationMs = editProfile
    ? editProfile.qcMaxLongSceneMs
    : strictRhythm
      ? 3600
      : 6000;
  const maxWideDurationMs = editProfile ? editProfile.maxWideMs : MAX_WIDE_DURATION_MS;
  const errors = [];

  if (!Array.isArray(scenes) || scenes.length === 0) {
    return { valid: false, errors: ["El arreglo de escenas no puede estar vacío."] };
  }

  const ordered = [...scenes].sort((a, b) => a.scene_order - b.scene_order);

  if (ordered[0].start_ms !== 0) {
    errors.push(`La primera escena debe iniciar en 0 ms (recibido ${ordered[0].start_ms}).`);
  }

  for (let i = 0; i < ordered.length; i += 1) {
    const scene = ordered[i];
    const tag = `Escena ${scene.scene_order}`;
    const durationMs =
      typeof scene.end_ms === "number" && typeof scene.start_ms === "number"
        ? scene.end_ms - scene.start_ms
        : 0;

    if (
      typeof scene.start_ms !== "number" ||
      typeof scene.end_ms !== "number" ||
      scene.end_ms <= scene.start_ms
    ) {
      errors.push(`${tag}: end_ms (${scene.end_ms}) debe ser mayor que start_ms (${scene.start_ms}).`);
    }

    if (i > 0) {
      const prev = ordered[i - 1];
      if (scene.start_ms !== prev.end_ms) {
        errors.push(
          `${tag}: discontinuidad temporal (${prev.end_ms} ms -> ${scene.start_ms} ms).`
        );
      }
    }

    if (
      !VALID_BACKGROUNDS.has(scene.background_id) &&
      !String(scene.background_id || "").startsWith("stage3d_")
    ) {
      errors.push(`${tag}: background_id inválido '${scene.background_id}'.`);
    }
    if (!VALID_CAMERA_MOTIONS.has(scene.camera_motion)) {
      errors.push(`${tag}: camera_motion inválido '${scene.camera_motion}'.`);
    }
    if (scene.transition !== undefined && !VALID_TRANSITIONS.has(scene.transition)) {
      errors.push(`${tag}: transition inválido '${scene.transition}'.`);
    }
    if (scene.effect_id !== undefined && !VALID_EFFECTS.has(scene.effect_id)) {
      errors.push(`${tag}: effect_id inválido '${scene.effect_id}'.`);
    }
    if (
      scene.banner_style !== undefined &&
      scene.banner_style !== null &&
      !VALID_BANNER_STYLES.has(scene.banner_style)
    ) {
      errors.push(`${tag}: banner_style inválido '${scene.banner_style}'.`);
    }
    if (
      scene.sfx_cue !== undefined &&
      scene.sfx_cue !== null &&
      scene.sfx_cue !== "" &&
      !VALID_SFX.has(String(scene.sfx_cue).toLowerCase())
    ) {
      errors.push(`${tag}: sfx_cue inválido '${scene.sfx_cue}'.`);
    }

    // Banners: máximo 6 palabras
    if (scene.banner_text && countWords(scene.banner_text) > MAX_BANNER_WORDS) {
      errors.push(
        `${tag}: banner_text excede máximo de ${MAX_BANNER_WORDS} palabras (${countWords(scene.banner_text)}): "${scene.banner_text}".`
      );
    }

    // Props: catálogo cerrado y zonas seguras
    const props = Array.isArray(scene.props_json) ? scene.props_json : [];
    let hasAnimatedProp = false;
    for (const prop of props) {
      if (!VALID_PROPS.has(prop.id)) {
        errors.push(`${tag}: prop inválido '${prop.id}' fuera del catálogo STYLE.md.`);
      }
      if (typeof prop.x === "number" && prop.x <= 100) {
        if (prop.x < SAFE_PROP_X_MIN || prop.x > SAFE_PROP_X_MAX) {
          errors.push(
            `${tag} (prop ${prop.id}): x=${prop.x} fuera de zona segura [${SAFE_PROP_X_MIN}..${SAFE_PROP_X_MAX}].`
          );
        }
      }
      if (typeof prop.y === "number" && prop.y <= 100) {
        if (prop.y < SAFE_PROP_Y_MIN || prop.y > SAFE_PROP_Y_MAX) {
          errors.push(
            `${tag} (prop ${prop.id}): y=${prop.y} fuera de zona segura [${SAFE_PROP_Y_MIN}..${SAFE_PROP_Y_MAX}].`
          );
        }
      }
      if (typeof prop.scale === "number" && prop.scale < MIN_HERO_PROP_SCALE) {
        errors.push(
          `${tag} (prop ${prop.id}): scale=${prop.scale} < ${MIN_HERO_PROP_SCALE} (prop clave debe medir >=60% del ancho).`
        );
      }
      if (prop.animate && prop.animate !== "none") {
        hasAnimatedProp = true;
      }
    }

    // Máximo 3 elementos visuales por escena (personajes + props + banner + tarjeta)
    const bannerCount = scene.banner_text && String(scene.banner_text).trim() ? 1 : 0;
    const mgCount = scene.motion_graphic && typeof scene.motion_graphic === "object" ? 1 : 0;
    const charsCount = Array.isArray(scene.characters_json) ? scene.characters_json.length : 0;
    const totalElements = charsCount + props.length + bannerCount + mgCount;
    if (totalElements > MAX_VISUAL_ELEMENTS) {
      errors.push(
        `${tag}: tiene ${totalElements} elementos visuales (máximo ${MAX_VISUAL_ELEMENTS}: personaje + prop clave + banner).`
      );
    }

    // Plano general lejano limitado por perfil adaptativo (2.0s short, 4.2s story, 5.5s documentary)
    if (
      strictRhythm &&
      (scene.shot_type === "wide" || scene.shot_type === "establishing") &&
      durationMs > maxWideDurationMs
    ) {
      errors.push(
        `${tag}: plano '${scene.shot_type}' dura ${durationMs} ms (máximo ${maxWideDurationMs} ms para perfil '${editProfile?.id ?? "short"}').`
      );
    }

    // Tarjeta de datos: máximo 2 datos/pasos
    const mg = scene.motion_graphic;
    if (mg && typeof mg === "object") {
      if (mg.type === "bar_chart" && Array.isArray(mg.items) && mg.items.length > MAX_DATA_CARD_ITEMS) {
        errors.push(
          `${tag}: tarjeta bar_chart tiene ${mg.items.length} datos (máximo ${MAX_DATA_CARD_ITEMS}).`
        );
      }
      if (mg.type === "timeline" && Array.isArray(mg.steps) && mg.steps.length > MAX_DATA_CARD_ITEMS) {
        errors.push(
          `${tag}: tarjeta timeline tiene ${mg.steps.length} pasos (máximo ${MAX_DATA_CARD_ITEMS}).`
        );
      }
    }

    // Personajes: catálogo + escala mínima >= 35% para personaje hablante
    const chars = Array.isArray(scene.characters_json) ? scene.characters_json : [];
    const hasExplicitSpeaker = chars.some((c) => c.speaking === true);
    let hasMovingChar = false;

    for (let ci = 0; ci < chars.length; ci += 1) {
      const char = chars[ci];
      if (!VALID_EXPRESSIONS.has(char.expression)) {
        errors.push(`${tag} (${char.id}): expression inválida '${char.expression}'.`);
      }
      if (!VALID_POSES.has(char.pose)) {
        errors.push(`${tag} (${char.id}): pose inválida '${char.pose}'.`);
      }
      if (!VALID_OUTFITS.has(char.outfit)) {
        errors.push(`${tag} (${char.id}): outfit inválido '${char.outfit}'.`);
      }
      if (!VALID_ACCESSORIES.has(char.accessory)) {
        errors.push(`${tag} (${char.id}): accessory inválido '${char.accessory}'.`);
      }
      if (char.move_to_x !== undefined || char.move_to_y !== undefined || char.enter_from) {
        hasMovingChar = true;
      }
      const isSpeaker = char.speaking === true || (!hasExplicitSpeaker && ci === 0);
      if (isSpeaker) {
        if (typeof char.scale === "number" && char.scale < MIN_SPEAKING_SCALE) {
          errors.push(
            `${tag} (${char.id}): scale=${char.scale} < ${MIN_SPEAKING_SCALE} (personaje parlante debe medir >=50% del alto).`
          );
        } else if (strictRhythm && typeof char.scale !== "number") {
          errors.push(
            `${tag} (${char.id}): falta 'scale' explícito (>= ${MIN_SPEAKING_SCALE}) en modo estricto.`
          );
        }
      }
    }

    // Ritmo visual: ninguna escena estática > 3 s y techo de duración
    const isSimScene = String(scene.background_id || "").startsWith("sim_");
    const hasVisualChange =
      isSimScene ||
      scene.camera_motion !== "static" ||
      hasMovingChar ||
      hasAnimatedProp ||
      Boolean(mg) ||
      Boolean(scene.banner_text && String(scene.banner_text).trim());

    if (durationMs > 3000 && !hasVisualChange) {
      errors.push(
        `${tag}: escena estática de ${durationMs} ms (>3000 ms) sin cambio visual (cámara, prop animado, banner o tarjeta).`
      );
    }

    if (durationMs > maxSceneDurationMs) {
      errors.push(
        `${tag}: duración de ${durationMs} ms supera el máximo permitido (${maxSceneDurationMs} ms).`
      );
    }
  }

  if (expectedDurationMs !== null && Number.isFinite(expectedDurationMs)) {
    const lastEnd = ordered[ordered.length - 1].end_ms;
    if (Math.abs(lastEnd - expectedDurationMs) > 500) {
      errors.push(
        `Duración final de escenas (${lastEnd} ms) difiere >500 ms del audio (${expectedDurationMs} ms).`
      );
    }
  }

  return { valid: errors.length === 0, errors };
}
