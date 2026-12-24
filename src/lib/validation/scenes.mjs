/**
 * Validación determinista del JSON de escenas contra STYLE.md 2.0 y continuidad temporal.
 */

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
  "rancho_exterior",
  "sala_juntas",
  "classroom",
  "space_lab",
  "chalk_physics",
  "earth_space_spin",
  "earth_sudden_brake",
  "earth_oceans_poles",
  "earth_day_night_split",
  "city_inertia_storm",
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
]);

export const VALID_TRANSITIONS = new Set([
  "fade",
  "cross_dissolve",
  "slide_left",
  "zoom_in",
  "hard_cut",
  "flash_white",
]);

export const VALID_EFFECTS = new Set([
  "none",
  "floating_particles",
  "speed_lines",
  "grid_pulse",
  "spotlight",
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
]);

export const VALID_OUTFITS = new Set(["casual", "doctor", "suit", "street"]);

export const VALID_ACCESSORIES = new Set([
  "none",
  "glasses",
  "hat",
  "chain",
  "stethoscope",
]);

export function validateScenesAgainstStyle(scenes, expectedDurationMs = null) {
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

    if (typeof scene.start_ms !== "number" || typeof scene.end_ms !== "number" || scene.end_ms <= scene.start_ms) {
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

    if (!VALID_BACKGROUNDS.has(scene.background_id)) {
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

    const chars = Array.isArray(scene.characters_json) ? scene.characters_json : [];
    for (const char of chars) {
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
