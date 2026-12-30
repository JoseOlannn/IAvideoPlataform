/**
 * Fase 6 — Audio Storytelling Timeline (Costo $0).
 * Coordina narración, evolución musical por actos, ambiente estéreo, SFX espaciales
 * sincronizados a acciones reales (sin spam de whoosh/banner), animación y cámara.
 */

import { extractActionKeyframeEvents } from "../animation/actionEngine3d.mjs";
import { auditSfxSequence } from "./audioMemory.mjs";

/**
 * Mapa semántico: palabras clave en la escena -> categoría + SFX contextuales + paneo sugerido.
 * Permite que cada acción importante tenga un sonido real distinto y sin spam genérico.
 */
const ACTION_SFX_RULES = [
  { regex: /levit|onda|frecuenc|resonanc|ultrason|acust/i, category: "ciencia", candidates: ["sonar_pulse", "crystal_ping", "harmonic_hum", "oscillator_sweep"] },
  { regex: /laborator|microscop|experimento|medicion|blueprint|sensor/i, category: "tecnologia", candidates: ["lab_hum_pulse", "relay_click", "scanner_beep", "data_burst"] },
  { regex: /agujero|espacio|orbita|galax|estrell|vacio|cosmos/i, category: "espacio", candidates: ["cosmic_drift", "solar_flare", "deep_telemetry", "sub_drop"] },
  { regex: /subterran|metro|estacion|tunel|eco|tren|puerta|acero/i, category: "ambientes_interiores", candidates: ["metal_creak", "door_latch", "tunnel_echo", "distant_rail"] },
  { regex: /paso|camin|corr|salt|desliz|esquiv/i, category: "movimiento", candidates: ["footsteps", "cloth_rush", "jump_land", "gravel_slide"] },
  { regex: /choque|impact|golpe|colis|fren|estrell|cae/i, category: "impactos", candidates: ["deep_boom", "heavy_thud", "metal_clang", "impact"] },
  { regex: /explos|estall|erupc|deton|supernov/i, category: "explosiones", candidates: ["shockwave_blast", "fire_burst", "debris_scatter", "thunder"] },
  { regex: /cristal|vidrio|toca|agarra|llave|tarro|objeto|piedra/i, category: "objetos", candidates: ["glass_tap", "crystal_chime", "stone_click", "wood_knock"] },
  { regex: /agua|oceano|sumerg|ola|lluvi|torment|vient|bosque/i, category: "naturaleza", candidates: ["water_splash", "wind_gust", "bubble_stream", "thunder"] },
  { regex: /ciudad|trafic|siren|multitud|calle|bocina|reloj/i, category: "ciudades", candidates: ["clock_tick", "distant_siren", "city_horn_muted", "alarma"] },
  { regex: /maquin|motor|turbin|engran|hidraul|robot|nave|cohete/i, category: "maquinas", candidates: ["turbine_spin", "hydraulic_hiss", "servo_whir", "jet_flyby"] },
  { regex: /latid|respir|animal|criatura|rugid|susurr|fantasm|eco_voz/i, category: "criaturas", candidates: ["heartbeat", "distant_whisper", "creature_growl", "wing_flap"] },
];

/**
 * @param {string} str
 * @returns {number}
 */
function deterministicUnit(str) {
  let h = 5381;
  for (let i = 0; i < str.length; i += 1) {
    h = (h * 33) ^ str.charCodeAt(i);
  }
  return ((Math.abs(h) % 1000) / 1000);
}

/**
 * @param {Record<string, any>} scene
 * @param {number} idx
 * @param {string[]} recentSfx
 * @param {string} genre
 * @returns {{ sfx: string, category: string, reason: string }}
 */
const ACTION_3D_SFX_MAP = {
  walk: { sfx: "footsteps", category: "movimiento" },
  run: { sfx: "cloth_rush", category: "movimiento" },
  jump: { sfx: "jump_land", category: "movimiento" },
  sit: { sfx: "cloth_rush", category: "movimiento" },
  lift_heavy: { sfx: "heavy_thud", category: "impactos" },
  throw_object: { sfx: "whoosh", category: "movimiento" },
  build_chisel: { sfx: "chisel_strike", category: "impactos" },
  haul_rope: { sfx: "rope_haul", category: "movimiento" },
  drive: { sfx: "servo_whir", category: "maquinas" },
  fall: { sfx: "heavy_thud", category: "impactos" },
  fight_choreo: { sfx: "impact", category: "impactos" },
  point_explain: { sfx: "compass_chime", category: "objetos" },
  inspect_flashlight: { sfx: "relay_click", category: "tecnologia" },
  open_door: { sfx: "metal_door_creak", category: "ambientes_interiores" },
  react_shock: { sfx: "sub_drop", category: "espacio" },
  wave_greet: { sfx: "cloth_rush", category: "movimiento" },
  laugh_comedy: { sfx: "ui_pop", category: "objetos" },
  operate_console: { sfx: "keyboard", category: "tecnologia" },
  react_fear: { sfx: "heartbeat", category: "criaturas" },
  discover_eureka: { sfx: "crystal_chime", category: "objetos" },
  duck_explosion: { sfx: "shockwave_blast", category: "explosiones" },
  heartfelt_gesture: { sfx: "soft_breath_pad", category: "ambientes_interiores" },
};

function pickContextualSfxForScene(scene, idx, recentSfx, genre) {
  if (scene.sfx_cue) {
    const explicit = String(scene.sfx_cue).trim().toLowerCase();
    return { sfx: explicit, category: "explicit_scene", reason: "Declarado en escena" };
  }

  // SFX diegéticos directos por acción 3D real (scene_actions o characters_json)
  const sceneActions = Array.isArray(scene.scene_actions) ? scene.scene_actions : [];
  const charActions = Array.isArray(scene.characters_json)
    ? scene.characters_json.map((c) => ({ action: c?.action_name }))
    : [];
  for (const act of [...sceneActions, ...charActions]) {
    const mapped = ACTION_3D_SFX_MAP[String(act?.action || "")];
    if (mapped && !recentSfx.slice(-1).includes(mapped.sfx)) {
      return {
        sfx: mapped.sfx,
        category: mapped.category,
        reason: `SFX diegético por acción 3D (${act.action})`,
      };
    }
  }

  const textBlob = [
    scene.banner_text,
    scene.speech_bubble,
    scene.callout_text,
    scene.background_id,
    scene.world_action,
    ...(Array.isArray(scene.characters_json)
      ? scene.characters_json.map((c) => `${c.pose || ""} ${c.action || ""} ${c.expression || ""}`)
      : []),
    ...(Array.isArray(scene.procedural_assets_json)
      ? scene.procedural_assets_json.map((a) => `${a.kind || ""} ${a.label || ""}`)
      : []),
  ]
    .filter(Boolean)
    .join(" ");

  for (const rule of ACTION_SFX_RULES) {
    if (rule.regex.test(textBlob)) {
      const fresh =
        rule.candidates.find((c) => !recentSfx.includes(c)) ||
        rule.candidates.find((c) => !recentSfx.slice(-2).includes(c)) ||
        rule.candidates[idx % rule.candidates.length];
      return {
        sfx: fresh,
        category: rule.category,
        reason: `Acción narrativa detectada (${rule.category})`,
      };
    }
  }

  /** @type {Record<string, string[]>} */
  const byGenre = {
    ciencia: ["crystal_ping", "sonar_pulse", "lab_hum_pulse", "harmonic_hum"],
    documental: ["paper_flip", "camera_shutter", "clock_tick", "resonant_swell"],
    misterio: ["metal_creak", "distant_whisper", "heartbeat", "door_latch"],
    terror: ["distant_whisper", "metal_creak", "heartbeat", "sub_drop"],
    aventura: ["cloth_rush", "stone_click", "jet_flyby", "water_splash"],
    tecnologia: ["relay_click", "data_burst", "servo_whir", "scanner_beep"],
    historia: ["wood_knock", "paper_flip", "clock_tick", "stone_click"],
    motivacion: ["resonant_swell", "chime_complete", "crystal_ping", "footsteps"],
    educacion: ["glass_tap", "paper_flip", "chime_complete", "relay_click"],
    comedia: ["ui_pop", "wood_knock", "cloth_rush", "door_latch"],
    scifi: ["scanner_beep", "deep_telemetry", "cosmic_drift", "relay_click"],
    curiosidades: ["crystal_ping", "ui_pop", "glass_tap", "sonar_pulse"],
    emocional: ["soft_breath_pad", "resonant_swell", "clock_tick", "chime_complete"],
  };
  const fallbackPool = byGenre[genre] || byGenre.ciencia;
  const fresh =
    fallbackPool.find((c) => !recentSfx.includes(c)) ||
    fallbackPool.find((c) => !recentSfx.slice(-2).includes(c)) ||
    fallbackPool[idx % fallbackPool.length];
  return {
    sfx: fresh,
    category: genre,
    reason: `Transición contextual de género (${genre})`,
  };
}

/**
 * Construye una línea temporal audiovisual compartida (`audio_timeline.json`).
 * @param {{
 *   slug: string,
 *   scenes: Array<Record<string, any>>,
 *   openingPlan?: Record<string, any> | null,
 *   endingPlan?: Record<string, any> | null,
 *   voicePlan?: Record<string, any> | null,
 *   genre?: string,
 *   ambientBed?: string,
 *   durationMs?: number,
 *   storytellingArc?: Record<string, any> | null,
 *   scriptAnalysis?: Record<string, any> | null,
 * }} params
 */
export function buildAudioTimeline(params) {
  const genre = String(params.genre || "ciencia").toLowerCase();
  const scenes = [...(Array.isArray(params.scenes) ? params.scenes : [])].sort(
    (a, b) => Number(a.scene_order || 0) - Number(b.scene_order || 0)
  );
  const totalDurationMs =
    Number(params.durationMs || 0) ||
    Math.max(1000, ...scenes.map((s) => Number(s.end_ms || 0)));

  const opening = params.openingPlan || null;
  const ending = params.endingPlan || null;
  const musicDelay = Number(opening?.frame0Impact?.musicEntryDelayMs ?? 0);

  /** @type {Array<{ atMs: number, intensity: number, section: string, action: string }>} */
  const musicCurve = [];
  /** @type {Array<{ sfx: string, atMs: number, pan: number, pitchFactor: number, gainScale: number, category: string, narrativeReason: string, sceneOrder: number, narrativeRequired?: boolean }>} */
  const sfxEvents = [];
  /** @type {Array<{ sfx: string, atMs: number, sceneOrder: number, type: string }>} */
  const actionKeyframes = [];
  /** @type {Array<{ atMs: number, sceneOrder: number, section: string, musicIntensity: number, ambientGain: number, sfx: string | null, cameraMotion: string, characterAction: string, narrativeCue: string }>} */
  const storyMoments = [];
  /** @type {string[]} */
  const recentSfx = [];
  const lastSfxAt = /** @type {Record<string, number>} */ ({});

  if (musicDelay > 0) {
    musicCurve.push({
      atMs: 0,
      intensity: 0.14,
      section: "opening",
      action: "entrada_vocal_limpia",
    });
  }

  for (let i = 0; i < scenes.length; i += 1) {
    const scene = scenes[i];
    const startMs = Math.max(0, Number(scene.start_ms || 0));
    const endMs = Math.max(startMs + 200, Number(scene.end_ms || startMs + 2000));
    const midMs = Math.round((startMs + endMs) / 2);
    const progress = totalDurationMs > 0 ? startMs / totalDurationMs : 0;

    let section = "setup";
    let intensity = 0.48;
    let ambientGain = 0.85;

    if (i === 0) {
      section = "opening";
      intensity = opening?.frame0Impact?.musicOpeningMode === "ambient_drone_first" ? 0.25 : 0.62;
      ambientGain = 0.9;
    } else if (i === scenes.length - 1) {
      section = "resolution";
      intensity =
        ending?.musicResolution === "resolve_swell"
          ? 0.72
          : ending?.musicResolution === "abrupt_cut"
            ? 0.88
            : 0.34;
      ambientGain = ending?.musicResolution === "warm_fade" ? 0.55 : 0.95;
    } else if (progress >= 0.72 && progress < 0.92) {
      section = "climax";
      intensity = 0.96;
      ambientGain = 0.7;
    } else if (/descubr|revel|secret|mira|encontr|prueba|verdad/i.test(`${scene.banner_text || ""} ${scene.speech_bubble || ""}`)) {
      section = "discovery";
      intensity = 0.28; // Baja música para dar espacio dramático al descubrimiento
      ambientGain = 1.25;
    } else if (progress >= 0.4) {
      section = "escalation";
      intensity = 0.68 + (progress - 0.4) * 0.6;
      ambientGain = 0.85;
    } else {
      section = "setup";
      intensity = 0.42 + progress * 0.35;
      ambientGain = 0.9;
    }

    // 9.0 — Modular intensidad musical con la curva real del Storytelling Engine
    if (typeof scene.retention_meta?.tensionLevel === "number") {
      const targetTension = Math.max(0.18, Math.min(1.0, scene.retention_meta.tensionLevel));
      intensity = intensity * 0.45 + targetTension * 0.55;
      if (scene.retention_meta.patternInterrupt === "sonic_drop") {
        section = "climax";
        intensity = Math.max(intensity, 0.95);
      }
    }

    musicCurve.push({
      atMs: i === 0 ? Math.max(musicDelay, startMs) : startMs,
      intensity: Number(Math.max(0.12, Math.min(1.0, intensity)).toFixed(3)),
      section,
      action: scene.transition === "hard_cut" ? "golpe_corte" : "evolucion_gradual",
    });

    // Colocar SFX SOLO cuando existe razón narrativa (evita ruido/spam en cada transición y banner)
    const shouldPlaceSfx =
      i === 0 ||
      i === scenes.length - 1 ||
      Boolean(scene.sfx_cue) ||
      section === "discovery" ||
      section === "climax" ||
      Boolean(scene.retention_meta?.visualPayoff) ||
      scene.transition === "flash_white" ||
      i % 2 === 1;

    /** @type {string | null} */
    let placedSfx = null;

    if (shouldPlaceSfx) {
      let picked;
      if (i === 0 && opening?.frame0Impact?.sfx) {
        picked = {
          sfx: String(opening.frame0Impact.sfx),
          category: "opening",
          reason: `Impacto inicial (${opening.label || opening.type})`,
        };
      } else if (i === scenes.length - 1 && ending?.finalSfx) {
        picked = {
          sfx: String(ending.finalSfx),
          category: "ending",
          reason: `Cierre contextual (${ending.label || ending.type})`,
        };
      } else {
        picked = pickContextualSfxForScene(scene, i, recentSfx, genre);
      }

      const eventMs =
        i === 0
          ? 20
          : i === scenes.length - 1
            ? Math.max(startMs, Math.min(endMs - 250, totalDurationMs - 950))
            : Math.min(endMs - 150, startMs + (section === "discovery" ? 260 : 80));

      const prevTime = lastSfxAt[picked.sfx];
      const tooSoon = prevTime !== undefined && eventMs - prevTime < 2400;
      const isConsecutive = recentSfx.length > 0 && recentSfx[recentSfx.length - 1] === picked.sfx;

      if (!tooSoon && !isConsecutive) {
        // Paneo estéreo basado en posición horizontal del personaje/sujeto principal
        const chars = Array.isArray(scene.characters_json) ? scene.characters_json : [];
        const leadX = chars.length > 0 ? Number(chars[0].x ?? 50) : 50;
        const rawPan = ((leadX - 50) / 50) * 0.65;
        const jitterPan = (deterministicUnit(`${params.slug}:${i}:${picked.sfx}`) - 0.5) * 0.3;
        const pan = Number(Math.max(-0.85, Math.min(0.85, rawPan + jitterPan)).toFixed(2));
        const pitchFactor = Number(
          (0.90 + deterministicUnit(`${i * 37}:${picked.sfx}:${params.slug}`) * 0.22).toFixed(3)
        );
        const gainScale = section === "climax" ? 0.96 : section === "discovery" ? 0.78 : 0.72;

        sfxEvents.push({
          sfx: picked.sfx,
          atMs: Math.max(0, Math.round(eventMs)),
          pan,
          pitchFactor,
          gainScale,
          category: picked.category,
          narrativeReason: picked.reason,
          sceneOrder: Number(scene.scene_order || i + 1),
        });
        recentSfx.push(picked.sfx);
        lastSfxAt[picked.sfx] = eventMs;
        placedSfx = picked.sfx;
      }
    }

    // IAvideoPlataform 8.0 — SFX exacto en transiciones cero-fantasma (con cooldown anti-repetición) + Foley por keyframe
    const lastGlobalSfx = sfxEvents.length > 0 ? sfxEvents[sfxEvents.length - 1].sfx : "";
    const lastWhipAt = lastSfxAt.whip_whoosh;
    const lastRevealAt = lastSfxAt.reveal_hit;
    if (i > 0) {
      const tr = String(scene.transition || "hard_cut");
      if (tr === "whip_pan" && lastGlobalSfx !== "whip_whoosh" && (lastWhipAt === undefined || startMs - lastWhipAt >= 4800)) {
        sfxEvents.push({
          sfx: "whip_whoosh",
          atMs: Math.max(0, startMs - 40),
          pan: i % 2 === 0 ? -0.35 : 0.35,
          pitchFactor: 1.0,
          gainScale: 0.62,
          category: "transiciones",
          narrativeReason: "Barrido rápido whip_pan",
          sceneOrder: Number(scene.scene_order || i + 1),
          source: "transition_v8",
        });
        lastSfxAt.whip_whoosh = startMs;
      } else if (tr === "zoom_punch" && (lastRevealAt === undefined || startMs - lastRevealAt >= 4200)) {
        if (startMs >= 950 && (lastSfxAt.twist_riser === undefined || startMs - lastSfxAt.twist_riser >= 5500)) {
          sfxEvents.push({
            sfx: "twist_riser",
            atMs: startMs - 900,
            pan: 0,
            pitchFactor: 1.0,
            gainScale: 0.56,
            category: "transiciones",
            narrativeReason: "Tensión previa a zoom_punch",
            sceneOrder: Number(scene.scene_order || i + 1),
            source: "transition_v8",
          });
          lastSfxAt.twist_riser = startMs;
        }
        sfxEvents.push({
          sfx: "reveal_hit",
          atMs: startMs,
          pan: 0,
          pitchFactor: 1.0,
          gainScale: 0.68,
          category: "transiciones",
          narrativeReason: "Impacto exacto en zoom_punch",
          sceneOrder: Number(scene.scene_order || i + 1),
          source: "transition_v8",
        });
        lastSfxAt.reveal_hit = startMs;
      } else if (tr === "flash_impact" && lastGlobalSfx !== "reveal_hit" && (lastRevealAt === undefined || startMs - lastRevealAt >= 4200)) {
        sfxEvents.push({
          sfx: "reveal_hit",
          atMs: startMs,
          pan: 0,
          pitchFactor: 1.06,
          gainScale: 0.66,
          category: "transiciones",
          narrativeReason: "Destello de revelación flash_impact",
          sceneOrder: Number(scene.scene_order || i + 1),
          source: "transition_v8",
        });
        lastSfxAt.reveal_hit = startMs;
      }
    }

    const kfs = extractActionKeyframeEvents(scene, 30);
    const primaryImpact = kfs.find((k) => k.type === "impact") || null;
    const kfSubset = primaryImpact ? [primaryImpact] : kfs.slice(0, 1);
    for (const kf of kfSubset) {
      const absMs = Math.max(0, Math.round(startMs + kf.offsetMs));
      const lastKfSame = lastSfxAt[`kf_${kf.sfx}`];
      const lastEvt = sfxEvents.length > 0 ? sfxEvents[sfxEvents.length - 1] : null;
      const isDupConsecutive = lastEvt && lastEvt.sfx === kf.sfx;
      const tooCloseSame = lastSfxAt[kf.sfx] !== undefined && Math.abs(absMs - lastSfxAt[kf.sfx]) < 2400;
      if (kf.type === "impact" && !isDupConsecutive && !tooCloseSame && (lastKfSame === undefined || absMs - lastKfSame >= 3200)) {
        actionKeyframes.push({
          sfx: kf.sfx,
          atMs: absMs,
          sceneOrder: Number(scene.scene_order || i + 1),
          type: kf.type,
        });
        sfxEvents.push({
          sfx: kf.sfx,
          atMs: absMs,
          pan: 0,
          pitchFactor: 1.0,
          gainScale: Number(Math.min(0.85, kf.intensity * 0.78).toFixed(2)),
          category: "impactos",
          narrativeReason: `Foley keyframe exacto (${kf.actorId})`,
          sceneOrder: Number(scene.scene_order || i + 1),
          source: "keyframe_exact",
        });
        lastSfxAt[`kf_${kf.sfx}`] = absMs;
        lastSfxAt[kf.sfx] = absMs;
      } else {
        actionKeyframes.push({
          sfx: kf.sfx,
          atMs: absMs,
          sceneOrder: Number(scene.scene_order || i + 1),
          type: "gesture_peak",
        });
      }
    }

    const firstChar = Array.isArray(scene.characters_json) ? scene.characters_json[0] : null;
    storyMoments.push({
      atMs: midMs,
      sceneOrder: Number(scene.scene_order || i + 1),
      section,
      musicIntensity: Number(intensity.toFixed(2)),
      ambientGain,
      sfx: placedSfx,
      cameraMotion: String(scene.camera_motion || "push_in_lento"),
      characterAction: firstChar ? `${firstChar.pose || "idle"}:${firstChar.expression || "neutral"}` : "environment_focus",
      narrativeCue: String(scene.banner_text || scene.callout_text || scene.background_id || section),
    });
  }

  // Asegurar cierre exacto de curva musical según endingPlan
  const finalIntensity =
    ending?.musicResolution === "abrupt_cut"
      ? 0.0
      : ending?.musicResolution === "warm_fade"
        ? 0.18
        : 0.42;
  musicCurve.push({
    atMs: totalDurationMs,
    intensity: finalIntensity,
    section: "ending_tail",
    action: String(ending?.musicResolution || "warm_fade"),
  });

  // 9.0 — Ordenar cronológicamente y eliminar cualquier SFX consecutivo idéntico (incluido keyframe_exact)
  const ALT_IMPACT_ROTATION = ["heavy_thud", "impact", "deep_boom", "metal_clang", "stone_click"];
  sfxEvents.sort((a, b) => Number(a.atMs || 0) - Number(b.atMs || 0));
  const dedupedSfxEvents = [];
  let altIdx = 0;
  for (const ev of sfxEvents) {
    const prevEv = dedupedSfxEvents[dedupedSfxEvents.length - 1];
    if (prevEv && prevEv.sfx === ev.sfx) {
      if (ev.source === "keyframe_exact") {
        const replacement = ALT_IMPACT_ROTATION.find((x) => x !== prevEv.sfx) || "impact";
        dedupedSfxEvents.push({ ...ev, sfx: replacement });
        altIdx += 1;
      }
      continue;
    }
    dedupedSfxEvents.push(ev);
  }
  sfxEvents.length = 0;
  sfxEvents.push(...dedupedSfxEvents);

  const sfxAudit = auditSfxSequence(sfxEvents);

  return {
    version: "audiovisual-8.0",
    slug: params.slug,
    genre,
    ambientBed: params.ambientBed || "none",
    durationMs: totalDurationMs,
    disableAutoTransitionWhoosh: true,
    disableAutoBannerHit: true,
    musicResolution: String(ending?.musicResolution || "warm_fade"),
    opening: opening ? { type: opening.type, label: opening.label, frame0Impact: opening.frame0Impact } : null,
    ending: ending ? { type: ending.type, label: ending.label, musicResolution: ending.musicResolution, finalSfx: ending.finalSfx } : null,
    voicePerformance: params.voicePlan || null,
    musicCurve,
    sfxEvents,
    actionKeyframes,
    storyMoments,
    sfxAudit,
  };
}
