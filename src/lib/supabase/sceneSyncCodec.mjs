/**
 * IAvideoPlataform 7.0 — Lossless Scene Sync Codec for Supabase.
 * Solución definitiva a `scenes_camera_motion_check`:
 * - En modo nativo (migración 006 aplicada): persiste las 22 cámaras + `scene_metadata_json`.
 * - En modo `legacyFallback: true` (DB remota aún sin migración 006): traduce únicamente
 *   la columna restringida al enum legacy, pero **preserva el objeto original completo**
 *   (en `scene_metadata_json` o embebido en `props_json` como marcador interno `__iav_scene_meta_v7__`)
 *   y lo restaura íntegramente al deserializar. Cero pérdida de información.
 */

export const META_MARKER_ID = "__iav_scene_meta_v7__";

export const CAMERA_MOTIONS_7_0 = [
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
  "crane_up",
  "crane_down",
  "dolly_track",
  "orbit_hero",
  "dolly_zoom",
  "arc_low",
];

export const TRANSITIONS_7_0 = [
  "cut",
  "fade",
  "cross_dissolve",
  "slide_left",
  "zoom_in",
  "hard_cut",
  "flash_white",
];

export const EFFECTS_7_0 = [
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
];

export const LEGACY_CAMERA_FALLBACK_MAP = {
  handheld: "shake_suave",
  whip_pan: "pan_right",
  rack_focus: "zoom_in",
  dolly_out: "zoom_out",
  orbit_drift: "pan_left",
  push_in_lento: "zoom_in",
  shake_suave: "zoom_in",
  dolly_track: "pan_right",
  orbit_hero: "pan_left",
  crane_up: "zoom_in",
  crane_down: "zoom_out",
  dolly_in: "zoom_in",
  tracking: "pan_right",
  tilt_up: "zoom_in",
  tilt_down: "zoom_out",
  dolly_zoom: "zoom_in",
  arc_low: "pan_left",
};

export const LEGACY_EFFECT_FALLBACK_MAP = {
  film_grain: "none",
  bloom: "spotlight",
  rain: "floating_particles",
  electricity: "speed_lines",
  snowfall: "floating_particles",
  snow_sparks: "speed_lines",
};

export const LEGACY_TRANSITION_FALLBACK_MAP = {
  cut: "hard_cut",
  whip_pan: "hard_cut",
  zoom_punch: "zoom_in",
  wipe_band: "slide_left",
  flash_impact: "flash_white",
};

const DB_SAFE_TRANSITIONS_SET = new Set(TRANSITIONS_7_0);

/**
 * Serializa una escena local 7.0 a fila lista para Supabase sin perder ningún dato.
 * @param {Record<string, any>} scene
 * @param {string} projectId
 * @param {number} idx
 * @param {{ legacyFallback?: boolean, hasMetadataColumn?: boolean }} [opts]
 */
export function serializeSceneRowForDb(scene, projectId, idx, opts = {}) {
  const legacyFallback = Boolean(opts.legacyFallback);
  const hasMetadataColumn = opts.hasMetadataColumn !== false;

  const origCam = String(scene.camera_motion ?? "static");
  const origFx = String(scene.effect_id ?? "none");
  const origTransition = String(scene.transition ?? "hard_cut");

  const meta = {
    schema_version: "7.0",
    camera_motion_original: origCam,
    effect_id_original: origFx,
    transition_original: origTransition,
    ...(scene.world_spec ? { world_spec: scene.world_spec } : {}),
    ...(Array.isArray(scene.interactive_props_3d) && scene.interactive_props_3d.length > 0
      ? { interactive_props_3d: scene.interactive_props_3d }
      : {}),
    ...(Array.isArray(scene.scene_actions) && scene.scene_actions.length > 0
      ? { scene_actions: scene.scene_actions }
      : {}),
    ...(scene.render_mode ? { render_mode: scene.render_mode } : {}),
    ...(scene.crowd_count !== undefined ? { crowd_count: scene.crowd_count } : {}),
    ...(scene.depth_of_field !== undefined ? { depth_of_field: Boolean(scene.depth_of_field) } : {}),
    ...(scene.camera_y_offset !== undefined ? { camera_y_offset: scene.camera_y_offset } : {}),
    ...(scene.kinetic_overlay ? { kinetic_overlay: scene.kinetic_overlay } : {}),
    ...(scene.retention_meta ? { retention_meta: scene.retention_meta } : {}),
    ...(scene.scene_mode ? { scene_mode: scene.scene_mode } : {}),
    ...(scene.visual_subject_spec ? { visual_subject_spec: scene.visual_subject_spec } : {}),
    ...(scene.act_label ? { act_label: scene.act_label } : {}),
    ...(Array.isArray(scene.universe_objects_3d) && scene.universe_objects_3d.length > 0
      ? { universe_objects_3d: scene.universe_objects_3d }
      : {}),
    ...(scene.art_style_direction ? { art_style_direction: scene.art_style_direction } : {}),
    ...(scene.world_zone ? { world_zone: scene.world_zone } : {}),
    ...(scene.world_weather ? { world_weather: scene.world_weather } : {}),
    ...(scene.animation_state_machine ? { animation_state_machine: scene.animation_state_machine } : {}),
    ...(scene.universal_world_blueprint ? { universal_world_blueprint: scene.universal_world_blueprint } : {}),
    ...(Array.isArray(scene.universal_prop_blueprints) && scene.universal_prop_blueprints.length > 0
      ? { universal_prop_blueprints: scene.universal_prop_blueprints }
      : {}),
    ...(scene.render_lane ? { render_lane: scene.render_lane } : {}),
    ...(scene.render_engine ? { render_engine: scene.render_engine } : {}),
    ...(scene.illustrated_spec ? { illustrated_spec: scene.illustrated_spec } : {}),
    ...(scene.progressive_spec ? { progressive_spec: scene.progressive_spec } : {}),
    ...(scene.cinematic_profile ? { cinematic_profile: scene.cinematic_profile } : {}),
    ...(scene.cards_25d_spec ? { cards_25d_spec: scene.cards_25d_spec } : {}),
    ...(scene.motion_3d_spec ? { motion_3d_spec: scene.motion_3d_spec } : {}),
    ...(scene.era ? { era: scene.era } : {}),
    ...(scene.genre ? { genre: scene.genre } : {}),
    ...(scene.narration_excerpt ? { narration_excerpt: scene.narration_excerpt } : {}),
    ...(scene.visual_description ? { visual_description: scene.visual_description } : {}),
  };

  const baseProps = Array.isArray(scene.props_json)
    ? scene.props_json.filter((p) => p?.id !== META_MARKER_ID)
    : [];

  const propsForDb = hasMetadataColumn
    ? baseProps
    : [...baseProps, { id: META_MARKER_ID, payload: meta }];

  /** @type {Record<string, any>} */
  const row = {
    project_id: projectId,
    scene_order: typeof scene.scene_order === "number" ? scene.scene_order : idx,
    start_ms: scene.start_ms,
    end_ms: scene.end_ms,
    background_id: scene.background_id ?? "room",
    camera_motion: legacyFallback ? LEGACY_CAMERA_FALLBACK_MAP[origCam] || origCam : origCam,
    banner_text: scene.banner_text ?? null,
    speech_bubble: scene.speech_bubble ?? null,
    characters_json: Array.isArray(scene.characters_json) ? scene.characters_json : [],
    is_approved: Boolean(scene.is_approved ?? false),
    transition:
      legacyFallback || !DB_SAFE_TRANSITIONS_SET.has(origTransition)
        ? LEGACY_TRANSITION_FALLBACK_MAP[origTransition] || "hard_cut"
        : origTransition,
    effect_id: legacyFallback ? LEGACY_EFFECT_FALLBACK_MAP[origFx] || origFx : origFx,
    callout_text: scene.callout_text ?? null,
    banner_style: scene.banner_style ?? "default",
    props_json: propsForDb,
    motion_graphic: scene.motion_graphic ?? null,
    sfx_cue: scene.sfx_cue ?? null,
    lighting: scene.lighting ?? "neutral",
    shot_type: scene.shot_type ?? "wide",
  };

  if (hasMetadataColumn) {
    row.scene_metadata_json = meta;
  }

  return row;
}

/**
 * Deserializa una fila de Supabase restaurando todos los campos originales 7.0.
 * 100% compatible con filas antiguas (v1–v6) que no tengan metadatos.
 * @param {Record<string, any>} row
 */
export function deserializeSceneRowFromDb(row) {
  if (!row || typeof row !== "object") return row;
  const rawProps = Array.isArray(row.props_json) ? row.props_json : [];
  const marker = rawProps.find((p) => p && typeof p === "object" && p.id === META_MARKER_ID);
  const cleanProps = marker ? rawProps.filter((p) => p?.id !== META_MARKER_ID) : rawProps;

  const meta =
    row.scene_metadata_json && typeof row.scene_metadata_json === "object" && Object.keys(row.scene_metadata_json).length > 0
      ? row.scene_metadata_json
      : marker?.payload && typeof marker.payload === "object"
        ? marker.payload
        : null;

  if (!meta) {
    return { ...row, props_json: cleanProps };
  }

  return {
    ...row,
    props_json: cleanProps,
    camera_motion: meta.camera_motion_original || row.camera_motion,
    effect_id: meta.effect_id_original || row.effect_id,
    transition: meta.transition_original || row.transition,
    ...(meta.world_spec !== undefined ? { world_spec: meta.world_spec } : {}),
    ...(meta.interactive_props_3d !== undefined ? { interactive_props_3d: meta.interactive_props_3d } : {}),
    ...(meta.scene_actions !== undefined ? { scene_actions: meta.scene_actions } : {}),
    ...(meta.render_mode !== undefined ? { render_mode: meta.render_mode } : {}),
    ...(meta.crowd_count !== undefined ? { crowd_count: meta.crowd_count } : {}),
    ...(meta.depth_of_field !== undefined ? { depth_of_field: meta.depth_of_field } : {}),
    ...(meta.camera_y_offset !== undefined ? { camera_y_offset: meta.camera_y_offset } : {}),
    ...(meta.kinetic_overlay !== undefined ? { kinetic_overlay: meta.kinetic_overlay } : {}),
    ...(meta.retention_meta !== undefined ? { retention_meta: meta.retention_meta } : {}),
    ...(meta.scene_mode !== undefined ? { scene_mode: meta.scene_mode } : {}),
    ...(meta.visual_subject_spec !== undefined ? { visual_subject_spec: meta.visual_subject_spec } : {}),
    ...(meta.act_label !== undefined ? { act_label: meta.act_label } : {}),
    ...(meta.universe_objects_3d !== undefined ? { universe_objects_3d: meta.universe_objects_3d } : {}),
    ...(meta.art_style_direction !== undefined ? { art_style_direction: meta.art_style_direction } : {}),
    ...(meta.world_zone !== undefined ? { world_zone: meta.world_zone } : {}),
    ...(meta.world_weather !== undefined ? { world_weather: meta.world_weather } : {}),
    ...(meta.animation_state_machine !== undefined ? { animation_state_machine: meta.animation_state_machine } : {}),
    ...(meta.universal_world_blueprint !== undefined
      ? { universal_world_blueprint: meta.universal_world_blueprint }
      : {}),
    ...(meta.universal_prop_blueprints !== undefined
      ? { universal_prop_blueprints: meta.universal_prop_blueprints }
      : {}),
    ...(meta.render_lane !== undefined ? { render_lane: meta.render_lane } : {}),
    ...(meta.render_engine !== undefined ? { render_engine: meta.render_engine } : {}),
    ...(meta.illustrated_spec !== undefined ? { illustrated_spec: meta.illustrated_spec } : {}),
    ...(meta.progressive_spec !== undefined ? { progressive_spec: meta.progressive_spec } : {}),
    ...(meta.cinematic_profile !== undefined ? { cinematic_profile: meta.cinematic_profile } : {}),
    ...(meta.cards_25d_spec !== undefined ? { cards_25d_spec: meta.cards_25d_spec } : {}),
    ...(meta.motion_3d_spec !== undefined ? { motion_3d_spec: meta.motion_3d_spec } : {}),
    ...(meta.era !== undefined ? { era: meta.era } : {}),
    ...(meta.genre !== undefined ? { genre: meta.genre } : {}),
    ...(meta.narration_excerpt !== undefined ? { narration_excerpt: meta.narration_excerpt } : {}),
    ...(meta.visual_description !== undefined ? { visual_description: meta.visual_description } : {}),
  };
}
