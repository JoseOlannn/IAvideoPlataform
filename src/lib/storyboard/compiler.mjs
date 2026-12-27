/**
 * Compilador compacto de storyboards — Sistema 4.0 (Escala Visual Grande + Modo Eco -80% tokens).
 *
 * Convierte un JSON compacto de ~30-40 líneas (storyboard.compact.json) en scenes.json
 * completo, contiguo, con rig >=50% alto, prop clave >=60% ancho, <=3 elementos por escena,
 * cortes cada 2-3 s, plano general <=2 s y validado con validateScenesAgainstStyle(..., { strictRhythm: true }).
 */

import { getEditProfile } from "../editing/profiles.mjs";
import {
  buildStoryboardReviewDocument,
  propagateNarrativeContinuity,
  validateStoryboardContinuity,
} from "./continuity.mjs";
import {
  VALID_BACKGROUNDS,
  VALID_BANNER_STYLES,
  VALID_EXPRESSIONS,
  VALID_POSES,
  VALID_PROPS,
  validateScenesAgainstStyle,
} from "../validation/scenes.mjs";

const AUTO_CAMERAS = [
  "push_in_lento",
  "zoom_in",
  "pan_right",
  "zoom_in",
  "pan_left",
  "orbit_drift",
];
const AUTO_CLOSE_SHOTS = ["medium", "closeup", "extreme_closeup"];
const AUTO_TRANSITIONS = ["cross_dissolve", "hard_cut", "slide_left", "fade"];
const BACK_PROPS = new Set([
  "ventana",
  "ventana_barrotes",
  "reloj",
  "calendario",
  "lampara",
  "letreros",
  "letrero_hospital",
  "titulo_enmarcado",
  "mapa",
  "avion",
  "helicoptero",
  "tierra",
  "cerebro",
  "wombat_cubos",
]);
const FRONT_PROPS = new Set(["olas"]);

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function defaultLayer(propId) {
  if (FRONT_PROPS.has(propId)) return "front";
  if (BACK_PROPS.has(propId)) return "back";
  return "mid";
}

function parseCompactProp(raw) {
  if (raw && typeof raw === "object") {
    const id = String(raw.id || "").trim();
    if (!VALID_PROPS.has(id)) {
      throw new Error(`Prop inválido '${id}' en storyboard compacto.`);
    }
    const layer = raw.layer ?? defaultLayer(id);
    return {
      id,
      x: clamp(Number(raw.x ?? 68), 0, 100),
      y: clamp(Number(raw.y ?? (layer === "back" ? 42 : 66)), 14, 86),
      scale: clamp(Number(raw.scale ?? 1.04), 0.96, 1.45),
      layer,
      animate: raw.animate ?? "pulse",
      ...(raw.label ? { label: String(raw.label) } : {}),
    };
  }

  // Formato compacto: "id@x,y:anim|LABEL" (ej. "tierra@66,46:pulse" o "cerebro@50,42:pulse")
  const text = String(raw || "").trim();
  const [leftPart, labelPart] = text.split("|");
  const [headPart, animPart] = leftPart.split(":");
  const [idPart, coordPart] = headPart.split("@");
  const id = idPart.trim();

  if (!VALID_PROPS.has(id)) {
    throw new Error(`Prop inválido '${id}' en storyboard compacto ('${text}').`);
  }

  const layer = defaultLayer(id);
  let x = 66;
  let y = layer === "back" ? 42 : 66;
  if (coordPart) {
    const [cx, cy] = coordPart.split(",").map((v) => Number(v.trim()));
    if (Number.isFinite(cx)) x = cx;
    if (Number.isFinite(cy)) y = cy;
  }

  return {
    id,
    x: clamp(x, 0, 100),
    y: clamp(y, 14, 86),
    scale: layer === "front" ? 1.2 : 1.04,
    layer,
    animate: animPart ? animPart.trim() : layer === "back" ? "pulse" : "float",
    ...(labelPart ? { label: labelPart.trim() } : {}),
  };
}

function allocateBeatDurations(beats, totalDurationMs) {
  const safeTotal = Math.max(1500, Math.round(totalDurationMs));
  const weights = beats.map((b) => {
    if (typeof b.ms === "number" && b.ms > 0) return b.ms;
    if (typeof b.weight === "number" && b.weight > 0) return b.weight;
    return 1;
  });
  const sumW = weights.reduce((a, b) => a + b, 0) || 1;

  let cursor = 0;
  return beats.map((_, i) => {
    const isLast = i === beats.length - 1;
    const rawDur = isLast
      ? safeTotal - cursor
      : Math.max(1200, Math.round((weights[i] / sumW) * safeTotal));
    const start_ms = cursor;
    const end_ms = isLast
      ? safeTotal
      : Math.min(safeTotal - (beats.length - 1 - i) * 900, cursor + rawDur);
    cursor = end_ms;
    return { start_ms, end_ms };
  });
}

function splitLongBeats(beatsWithTimes, maxBeatMs = 3100) {
  const expanded = [];
  for (const item of beatsWithTimes) {
    const dur = item.end_ms - item.start_ms;
    if (dur <= maxBeatMs) {
      expanded.push(item);
      continue;
    }
    const parts = Math.ceil(dur / maxBeatMs);
    const step = Math.floor(dur / parts);
    let cursor = item.start_ms;
    for (let p = 0; p < parts; p += 1) {
      const end = p === parts - 1 ? item.end_ms : cursor + step;
      expanded.push({
        ...item,
        start_ms: cursor,
        end_ms: end,
        _subPart: p,
      });
      cursor = end;
    }
  }
  return expanded;
}

export function compileCompactStoryboard(compactSpec, durationMs) {
  if (!compactSpec || typeof compactSpec !== "object") {
    throw new Error("Storyboard compacto inválido.");
  }
  const beats = Array.isArray(compactSpec.beats) ? compactSpec.beats : [];
  if (beats.length === 0) {
    throw new Error("storyboard.compact.json debe contener al menos 1 beat.");
  }

  const p = compactSpec.protagonist ?? {};
  const protagonistBase = {
    id: String(p.id || "protagonista"),
    outfit: p.outfit || "casual",
    accessory: p.accessory || "none",
    age_stage: p.age_stage || "adult",
    hair_style: p.hair_style || "short",
    ...(p.hair_color ? { hair_color: p.hair_color } : {}),
    ...(p.skin_tone ? { skin_tone: p.skin_tone } : {}),
  };

  const profile = getEditProfile(compactSpec.profile || compactSpec.format);
  const maxBeatMs =
    profile.id === "documentary"
      ? 6800
      : profile.id === "story"
        ? 5600
        : 3100;

  const timedBeats = allocateBeatDurations(beats, durationMs);
  const items = splitLongBeats(
    beats.map((beat, i) => ({
      beat,
      start_ms: timedBeats[i].start_ms,
      end_ms: timedBeats[i].end_ms,
      _subPart: 0,
    })),
    maxBeatMs
  );

  const scenes = items.map(({ beat, start_ms, end_ms, _subPart }, idx) => {
    const dur = end_ms - start_ms;
    const bg = String(beat.bg || "espacio");
    if (!VALID_BACKGROUNDS.has(bg)) {
      throw new Error(`Beat ${idx}: background_id inválido '${bg}'.`);
    }

    const expr = VALID_EXPRESSIONS.has(beat.expr) ? beat.expr : "shocked";
    const pose = VALID_POSES.has(beat.pose)
      ? beat.pose
      : idx % 2 === 0
        ? "pointing"
        : "arms_crossed";
    const bannerStyle =
      beat.bStyle && VALID_BANNER_STYLES.has(beat.bStyle)
        ? beat.bStyle
        : beat.banner
          ? "info"
          : "default";

    const isSimBg = bg.startsWith("sim_");
    const inferredVisualStyle =
      beat.visual_style ||
      (beat.mg
        ? "motion_graphics"
        : isSimBg && (beat.noChar === true || !beat.char)
          ? "documentary_3d"
          : "animated_storytelling");
    const omitCharacter =
      beat.noChar === true ||
      ((beat.visual_style === "documentary_3d" ||
        beat.visual_style === "science_simulation") &&
        !beat.char);

    const charCountPlanned = omitCharacter ? 0 : 1;

    // Regla 4.0: máximo 3 elementos visuales por escena (personaje opcional + prop/tarjeta + banner <= 3)
    const rawProps = Array.isArray(beat.props)
      ? beat.props.map((pr) => parseCompactProp(pr))
      : [];
    const hasMg = _subPart === 0 && Boolean(beat.mg);
    let bannerText = _subPart === 0 ? (beat.banner ?? null) : null;

    let propsList = [];
    if (hasMg) {
      // Con tarjeta de datos 90% no se añaden props extra compitiendo
      propsList = [];
    } else if (rawProps.length > 0) {
      const chosenProp = rawProps[_subPart % rawProps.length];
      propsList = chosenProp ? [chosenProp] : [];
    }

    // Garantía dura <= 3 elementos
    if (charCountPlanned + propsList.length + (bannerText ? 1 : 0) + (hasMg ? 1 : 0) > 3) {
      if (hasMg && bannerText) {
        bannerText = null;
      } else {
        propsList = propsList.slice(
          0,
          Math.max(0, 3 - charCountPlanned - (bannerText ? 1 : 0))
        );
      }
    }

    // Encuadre adaptativo por perfil: si plano wide/establishing excede maxWideMs, ajustar a medium
    let shot =
      _subPart > 0
        ? AUTO_CLOSE_SHOTS[(idx + _subPart) % AUTO_CLOSE_SHOTS.length]
        : beat.shot || AUTO_CLOSE_SHOTS[idx % AUTO_CLOSE_SHOTS.length];
    if ((shot === "wide" || shot === "establishing") && dur > profile.maxWideMs) {
      shot = "medium";
    }

    const defaultCharScale =
      shot === "extreme_closeup"
        ? 1.28
        : shot === "closeup"
          ? 1.16
          : 1.05;
    const charScale = clamp(Number(beat.scale ?? defaultCharScale), 1.0, 1.4);

    const hasRightProp = propsList.some((pr) => pr.x >= 55);
    const charX =
      typeof beat.x === "number"
        ? beat.x
        : beat.flipX
          ? 68
          : hasRightProp
            ? 28
            : 50;

    const cam =
      _subPart > 0
        ? AUTO_CAMERAS[(idx + _subPart + 1) % AUTO_CAMERAS.length]
        : beat.cam && beat.cam !== "static"
          ? beat.cam
          : AUTO_CAMERAS[idx % AUTO_CAMERAS.length];

    const transition =
      idx === 0
        ? "hard_cut"
        : _subPart > 0
          ? "hard_cut"
          : beat.tr || AUTO_TRANSITIONS[idx % AUTO_TRANSITIONS.length];

    const charOverride = beat.char && typeof beat.char === "object" ? beat.char : null;
    const resolvedCharacters = omitCharacter
      ? []
      : [
          {
            ...protagonistBase,
            ...(charOverride
              ? {
                  id: String(charOverride.id || protagonistBase.id),
                  outfit: charOverride.outfit || protagonistBase.outfit,
                  accessory: charOverride.accessory || protagonistBase.accessory,
                  age_stage: charOverride.age_stage || protagonistBase.age_stage,
                  hair_style: charOverride.hair_style || protagonistBase.hair_style,
                  ...(charOverride.hair_color ? { hair_color: charOverride.hair_color } : {}),
                  ...(charOverride.skin_tone ? { skin_tone: charOverride.skin_tone } : {}),
                }
              : {}),
            x: charX,
            y: Number(beat.y ?? 82),
            scale: charScale,
            pose: _subPart > 0 && pose === "idle" ? "pointing" : pose,
            expression: expr,
            ...(beat.flipX ? { flipX: true } : {}),
            ...(typeof beat.moveX === "number" ? { move_to_x: beat.moveX } : {}),
            speaking: true,
          },
        ];

    return {
      scene_order: idx,
      start_ms,
      end_ms,
      background_id: bg,
      camera_motion: cam,
      transition,
      effect_id:
        beat.fx ||
        (isSimBg
          ? "none"
          : beat.lighting === "alert"
            ? "speed_lines"
            : "floating_particles"),
      shot_type: shot,
      lighting: beat.lighting || "neutral",
      banner_text: bannerText,
      banner_style: bannerStyle,
      sfx_cue: _subPart === 0 ? (beat.sfx ?? null) : null,
      props_json: propsList,
      motion_graphic: hasMg ? beat.mg : null,
      characters_json: resolvedCharacters,
      speech_bubble: _subPart === 0 ? (beat.bubble ?? null) : null,
      is_approved: true,
      visual_style: inferredVisualStyle,
      world_action: beat.world_action || "idle",
      color_grade: beat.color_grade || compactSpec.color_grade || "neutral",
      ...(beat.act ? { act_label: String(beat.act) } : {}),
      ...(beat.media_asset ? { media_asset: beat.media_asset } : {}),
      ...(beat.goal ? { narrative_goal: String(beat.goal) } : {}),
    };
  });

  const continuousScenes = propagateNarrativeContinuity(scenes);
  const continuity = validateStoryboardContinuity(continuousScenes, { profile: profile.id });
  const validation = validateScenesAgainstStyle(continuousScenes, durationMs, {
    strictRhythm: true,
    profile: profile.id,
  });

  return {
    scenes: continuousScenes,
    validation,
    continuity,
    profile: profile.id,
    reviewDocument: buildStoryboardReviewDocument({
      slug: compactSpec.slug || "proyecto",
      title: compactSpec.title || compactSpec.slug || "proyecto",
      profile: profile.id,
      scenes: continuousScenes,
      continuity,
    }),
  };
}
