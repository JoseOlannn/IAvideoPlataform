/**
 * Compilador compacto de storyboards (Modo Eco: ~75-80% menos tokens, 100% calidad STYLE.md v3.0).
 *
 * Convierte un JSON compacto de ~30-40 líneas (storyboard.compact.json) en scenes.json
 * completo, contiguo, con rig consistente, cámara dinámica, transiciones, props en zonas seguras
 * y validado con validateScenesAgainstStyle(..., { strictRhythm: true }).
 */

import {
  VALID_BACKGROUNDS,
  VALID_BANNER_STYLES,
  VALID_EXPRESSIONS,
  VALID_POSES,
  VALID_PROPS,
  validateScenesAgainstStyle,
} from "../validation/scenes.mjs";

const AUTO_CAMERAS = [
  "zoom_in",
  "push_in_lento",
  "pan_right",
  "zoom_out",
  "pan_left",
  "orbit_drift",
];
const AUTO_SHOTS = ["establishing", "wide", "medium", "closeup"];
const AUTO_TRANSITIONS = ["cross_dissolve", "slide_left", "fade"];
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

function parseCompactProp(raw, idx) {
  if (raw && typeof raw === "object") {
    const id = String(raw.id || "").trim();
    if (!VALID_PROPS.has(id)) {
      throw new Error(`Prop inválido '${id}' en storyboard compacto.`);
    }
    return {
      id,
      x: clamp(Number(raw.x ?? (idx % 2 === 0 ? 74 : 26)), 8, 92),
      y: clamp(Number(raw.y ?? (defaultLayer(id) === "back" ? 36 : 70)), 16, 84),
      scale: Number(raw.scale ?? 0.85),
      layer: raw.layer ?? defaultLayer(id),
      animate: raw.animate ?? "pulse",
      ...(raw.label ? { label: String(raw.label) } : {}),
    };
  }

  // Formato string compacto: "id@x,y:anim|LABEL" (ej. "reloj@78,32:pulse" o "letreros|PELIGRO")
  const text = String(raw || "").trim();
  const [leftPart, labelPart] = text.split("|");
  const [headPart, animPart] = leftPart.split(":");
  const [idPart, coordPart] = headPart.split("@");
  const id = idPart.trim();

  if (!VALID_PROPS.has(id)) {
    throw new Error(`Prop inválido '${id}' en storyboard compacto ('${text}').`);
  }

  const layer = defaultLayer(id);
  let x = idx % 2 === 0 ? 75 : 28;
  let y = layer === "back" ? 35 : 70;
  if (coordPart) {
    const [cx, cy] = coordPart.split(",").map((v) => Number(v.trim()));
    if (Number.isFinite(cx)) x = cx;
    if (Number.isFinite(cy)) y = cy;
  }

  return {
    id,
    x: clamp(x, 8, 92),
    y: clamp(y, 16, 84),
    scale: layer === "front" ? 1.25 : 0.85,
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
    const end_ms = isLast ? safeTotal : Math.min(safeTotal - (beats.length - 1 - i) * 800, cursor + rawDur);
    cursor = end_ms;
    return { start_ms, end_ms };
  });
}

function splitLongBeats(beatsWithTimes, maxBeatMs = 4300) {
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

  const timedBeats = allocateBeatDurations(beats, durationMs);
  const items = splitLongBeats(
    beats.map((beat, i) => ({
      beat,
      start_ms: timedBeats[i].start_ms,
      end_ms: timedBeats[i].end_ms,
      _subPart: 0,
    }))
  );

  const scenes = items.map(({ beat, start_ms, end_ms, _subPart }, idx) => {
    const bg = String(beat.bg || "espacio");
    if (!VALID_BACKGROUNDS.has(bg)) {
      throw new Error(`Beat ${idx}: background_id inválido '${bg}'.`);
    }

    const expr = VALID_EXPRESSIONS.has(beat.expr) ? beat.expr : "shocked";
    const pose = VALID_POSES.has(beat.pose) ? beat.pose : idx % 2 === 0 ? "pointing" : "arms_crossed";
    const bannerStyle =
      beat.bStyle && VALID_BANNER_STYLES.has(beat.bStyle)
        ? beat.bStyle
        : beat.banner
          ? "info"
          : "default";

    const propsList = Array.isArray(beat.props)
      ? beat.props.map((pr, pi) => parseCompactProp(pr, pi))
      : [];

    const hasRightVisual = propsList.some((pr) => pr.x >= 56) || Boolean(beat.mg);
    const charX =
      typeof beat.x === "number"
        ? beat.x
        : beat.flipX
          ? 70
          : hasRightVisual
            ? 30
            : 50;

    const charScale = clamp(
      Number(beat.scale ?? (beat.shot === "closeup" ? 1.14 : 1.08)),
      1.0,
      1.45
    );

    const cam =
      _subPart > 0
        ? AUTO_CAMERAS[(idx + _subPart + 1) % AUTO_CAMERAS.length]
        : beat.cam && beat.cam !== "static"
          ? beat.cam
          : AUTO_CAMERAS[idx % AUTO_CAMERAS.length];

    const shot =
      _subPart > 0
        ? AUTO_SHOTS[(idx + 1) % AUTO_SHOTS.length]
        : beat.shot || (idx === 0 ? "establishing" : AUTO_SHOTS[(idx % (AUTO_SHOTS.length - 1)) + 1]);

    const transition =
      idx === 0
        ? "hard_cut"
        : beat.tr || AUTO_TRANSITIONS[idx % AUTO_TRANSITIONS.length];

    return {
      scene_order: idx,
      start_ms,
      end_ms,
      background_id: bg,
      camera_motion: cam,
      transition,
      effect_id: beat.fx || (beat.lighting === "alert" ? "speed_lines" : "floating_particles"),
      shot_type: shot,
      lighting: beat.lighting || "neutral",
      banner_text: _subPart === 0 ? (beat.banner ?? null) : null,
      banner_style: bannerStyle,
      sfx_cue: _subPart === 0 ? (beat.sfx ?? null) : null,
      props_json: propsList,
      motion_graphic: _subPart === 0 ? (beat.mg ?? null) : null,
      characters_json: [
        {
          ...protagonistBase,
          x: charX,
          y: Number(beat.y ?? 76),
          scale: charScale,
          pose: _subPart > 0 && pose === "idle" ? "pointing" : pose,
          expression: expr,
          ...(beat.flipX ? { flipX: true } : {}),
          ...(typeof beat.moveX === "number" ? { move_to_x: beat.moveX } : {}),
          speaking: true,
        },
      ],
      speech_bubble: _subPart === 0 ? (beat.bubble ?? null) : null,
      is_approved: true,
    };
  });

  const validation = validateScenesAgainstStyle(scenes, durationMs, {
    strictRhythm: true,
  });

  return { scenes, validation };
}
