/**
 * Intérprete determinista de notas de revisión en español ($0, sin APIs externas).
 * Aplica cambios concretos de escena/audio/estilo al instante y marca como
 * `requiresAgent: true` cualquier instrucción creativa compleja (ej. reescribir guion).
 */

const BG_RULES = [
  { pattern: /\b(hospital exterior|fachada hospital)\b/, value: "hospital_exterior_noche" },
  { pattern: /\b(urgencias|emergencias)\b/, value: "urgencias" },
  { pattern: /\b(quirofano|quirófano|cirugia|cirugía)\b/, value: "quirofano" },
  { pattern: /\b(clinica|clínica)\b/, value: "clinica_rural" },
  { pattern: /\bhospital\b/, value: "hospital" },
  { pattern: /\bcocina\b/, value: "casa_cocina" },
  { pattern: /\b(recamara|recámara|dormitorio)\b/, value: "recamara" },
  { pattern: /\brancho\b/, value: "rancho_exterior" },
  { pattern: /\b(sala de juntas|juntas)\b/, value: "sala_juntas" },
  { pattern: /\boficina\b/, value: "office" },
  { pattern: /\b(calle|noche)\b/, value: "street_night" },
  { pattern: /\b(salon|salón|clase|escuela)\b/, value: "classroom" },
  { pattern: /\b(pizarron|pizarrón|fisica|física)\b/, value: "chalk_physics" },
  { pattern: /\b(tormenta|ciudad)\b/, value: "city_inertia_storm" },
  { pattern: /\b(frenazo|frenando)\b/, value: "earth_sudden_brake" },
  { pattern: /\b(oceanos|océanos|polos)\b/, value: "earth_oceans_poles" },
  { pattern: /\b(espacio|laboratorio|tierra)\b/, value: "earth_space_spin" },
  { pattern: /\b(cuarto|habitacion|habitación|casa)\b/, value: "room" },
];

const EXPRESSION_RULES = [
  { pattern: /\b(sorprendid[oa]|asombrad[oa]|shock)\b/, value: "shocked" },
  { pattern: /\b(feliz|alegre|sonriendo|content[oa])\b/, value: "happy" },
  { pattern: /\b(enojad[oa]|furios[oa]|molest[oa])\b/, value: "angry" },
  { pattern: /\b(triste|llorando)\b/, value: "sad" },
  { pattern: /\b(pensando|pensativ[oa]|dudando)\b/, value: "thinking" },
  { pattern: /\b(cansad[oa]|agotad[oa])\b/, value: "tired" },
  { pattern: /\b(asustad[oa]|miedo|aterrad[oa])\b/, value: "scared" },
  { pattern: /\b(orgullos[oa]|segur[oa])\b/, value: "proud" },
  { pattern: /\b(neutral|serio|seria)\b/, value: "neutral" },
];

const POSE_RULES = [
  { pattern: /\b(señalando|senalando|apuntando)\b/, value: "pointing" },
  { pattern: /\b(caminando|corriendo)\b/, value: "walking" },
  { pattern: /\b(manos arriba|brazos arriba)\b/, value: "hands_up" },
  { pattern: /\b(sentad[oa])\b/, value: "sitting" },
  { pattern: /\b(acostad[oa])\b/, value: "lying" },
  { pattern: /\b(operando)\b/, value: "operating" },
  { pattern: /\b(llamada|teléfono|telefono)\b/, value: "phone_call" },
  { pattern: /\b(escribiendo|tecleando|laptop)\b/, value: "typing" },
  { pattern: /\b(brazos cruzados)\b/, value: "arms_crossed" },
];

const CAMERA_RULES = [
  { pattern: /\b(zoom\s*in|acercar|acerca)\b/, value: "zoom_in" },
  { pattern: /\b(zoom\s*out|alejar|aleja)\b/, value: "zoom_out" },
  { pattern: /\b(pan\s*izquierda|paneo izquierda)\b/, value: "pan_left" },
  { pattern: /\b(pan\s*derecha|paneo derecha)\b/, value: "pan_right" },
  { pattern: /\b(shake|temblor|sacudida|vibrar)\b/, value: "shake_suave" },
  { pattern: /\b(orbita|órbita)\b/, value: "orbit_drift" },
  { pattern: /\b(estatic[oa]|estátic[oa]|fij[oa])\b/, value: "static" },
];

const MUSIC_RULES = [
  { pattern: /\b(sin musica|sin música|quitar musica|quitar música)\b/, value: "none" },
  { pattern: /\b(suspenso|misterio|tension|tensión)\b/, value: "suspense" },
  { pattern: /\b(epico|épico|cinematico|cinemático)\b/, value: "cinematic" },
  { pattern: /\b(ciencia|documental)\b/, value: "science_doc" },
  { pattern: /\b(emocional|triste|dramatica|dramática)\b/, value: "emotional" },
  { pattern: /\b(energetica|energética|rapida|rápida|activa)\b/, value: "energetic" },
  { pattern: /\b(ambiental|suave|tranquila)\b/, value: "ambient" },
];

const SUBTITLE_RULES = [
  { pattern: /\b(neon|neón|cian|cyan)\b/, value: "neon_cyan" },
  { pattern: /\b(glow|brillo|cinematico|cinemático)\b/, value: "cinematic_glow" },
  { pattern: /\b(editorial|limpio)\b/, value: "editorial_clean" },
  { pattern: /\b(amarillo|viral)\b/, value: "viral_yellow" },
];

function matchRule(text, rules) {
  for (const r of rules) {
    if (r.pattern.test(text)) return r.value;
  }
  return null;
}

export function interpretReviewNote(noteRecord, scene = null) {
  const raw = String(noteRecord?.note ?? "").trim();
  const lower = raw.toLowerCase();

  // Detectar si pide reescribir el guion completo (requiere agente creativo)
  if (/\b(reescrib|guion|cambia la historia|nuevo tema|agrega una escena|divide la escena)\b/.test(lower)) {
    return {
      applied: false,
      requiresAgent: true,
      scenePatch: null,
      projectMetaPatch: null,
      summary: "Requiere edición creativa con /corregir-video.",
    };
  }

  const scenePatch = {};
  const projectMetaPatch = {};
  const changes = [];

  if (/\b(musica|música|audio|soundtrack|pista)\b/.test(lower)) {
    const mood = matchRule(lower, MUSIC_RULES);
    if (mood) {
      projectMetaPatch.music_mood = mood;
      changes.push(`música -> ${mood}`);
    }
  }

  if (/\b(subtitulo|subtítulo|subtitulos|subtítulos|texto abajo)\b/.test(lower)) {
    const style = matchRule(lower, SUBTITLE_RULES);
    if (style) {
      projectMetaPatch.subtitle_style = style;
      changes.push(`subtítulos -> ${style}`);
    }
  }

  if (scene) {
    if (/\b(fondo|escenario|locacion|locación|lugar)\b/.test(lower)) {
      const bg = matchRule(lower, BG_RULES);
      if (bg) {
        scenePatch.background_id = bg;
        changes.push(`fondo -> ${bg}`);
      }
    }

    const cam = matchRule(lower, CAMERA_RULES);
    if (cam) {
      scenePatch.camera_motion = cam;
      changes.push(`cámara -> ${cam}`);
    }

    const bannerMatch = raw.match(/(?:banner|t[ií]tulo|letrero)\s*(?:a|por|:)?\s*["“]([^"”]{2,64})["”]/i);
    if (bannerMatch) {
      scenePatch.banner_text = bannerMatch[1].trim();
      changes.push(`banner -> "${scenePatch.banner_text}"`);
    }

    const expr = matchRule(lower, EXPRESSION_RULES);
    const pose = matchRule(lower, POSE_RULES);
    if ((expr || pose) && Array.isArray(scene.characters_json) && scene.characters_json.length > 0) {
      const nextChars = scene.characters_json.map((char, idx) =>
        idx === 0
          ? {
              ...char,
              ...(expr ? { expression: expr } : {}),
              ...(pose ? { pose } : {}),
            }
          : char
      );
      scenePatch.characters_json = nextChars;
      if (expr) changes.push(`emoción -> ${expr}`);
      if (pose) changes.push(`pose -> ${pose}`);
    }
  }

  const hasScenePatch = Object.keys(scenePatch).length > 0;
  const hasMetaPatch = Object.keys(projectMetaPatch).length > 0;

  if (!hasScenePatch && !hasMetaPatch) {
    return {
      applied: false,
      requiresAgent: true,
      scenePatch: null,
      projectMetaPatch: null,
      summary: "No se detectó un ajuste directo; usa /corregir-video en el chat IA.",
    };
  }

  return {
    applied: true,
    requiresAgent: false,
    scenePatch: hasScenePatch ? scenePatch : null,
    projectMetaPatch: hasMetaPatch ? projectMetaPatch : null,
    summary: changes.join(", "),
  };
}
