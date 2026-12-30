/**
 * IAvideoPlataform v9.0 — Hook & 4-Act Retention Director (Costo $0.00, 100% local).
 * Aplica obligatoriamente a todo `short`:
 *   - Regla estricta 0.0–3.0 s: escena 0 <= 1.85 s, >= 2 micro-cortes rápidos en [0, 3 s],
 *     cámara activa desde frame 0 y SFX de gancho en frames 0–4.
 *   - Estructura en 4 actos (`act1_hook`, `act2_demo`, `act3_twist`, `act4_payoff`).
 *   - Coherencia espacial por acto: prohíbe ping-pong aleatorio entre escenarios cada 2 s.
 */

const HOOK_CAMERAS = ["dolly_zoom", "whip_pan", "arc_low", "dolly_in", "zoom_in"];
const BODY_CAMERAS = ["orbit_hero", "dolly_track", "rack_focus", "pan_right", "dolly_in", "crane_down", "pan_left", "orbit_drift", "crane_up"];
const BODY_SHOTS = ["medium", "closeup", "low_angle", "high_angle", "wide", "over_the_shoulder", "extreme_wide", "dutch_angle"];

function snap30(ms) {
  return Math.round(Math.round((ms / 1000) * 30) * (1000 / 30));
}

function findWordSplit(words, targetMs, minMs, maxMs) {
  if (!Array.isArray(words) || words.length === 0) return snap30(targetMs);
  let best = null;
  let bestDelta = Infinity;
  for (const w of words) {
    const s = Number(w.startMs || 0);
    if (s < minMs || s > maxMs) continue;
    const d = Math.abs(s - targetMs);
    if (d < bestDelta) {
      bestDelta = d;
      best = s;
    }
  }
  return snap30(best ?? targetMs);
}

function assignActForTime(startMs, totalMs) {
  const ratio = totalMs > 0 ? startMs / totalMs : 0;
  if (startMs < 3000) return { actIndex: 1, actLabel: "act1_hook" };
  if (startMs < Math.min(16500, totalMs * 0.54) && ratio < 0.56) {
    return { actIndex: 2, actLabel: "act2_demo" };
  }
  if (ratio < 0.82) return { actIndex: 3, actLabel: "act3_twist" };
  return { actIndex: 4, actLabel: "act4_payoff" };
}

/**
 * Impone la estructura de retención de 4 actos, micro-cortes en 0–3 s y coherencia espacial.
 * @param {{
 *   scenes: Array<Record<string, any>>,
 *   words?: Array<{ word: string, startMs: number, endMs: number }>,
 *   durationMs?: number,
 *   subjectProfile?: Record<string, any> | null,
 *   format?: string,
 * }} params
 */
export function planFourActRetentionStructure({
  scenes = [],
  words = [],
  durationMs = 0,
  subjectProfile = null,
  format = "short",
}) {
  if (!Array.isArray(scenes) || scenes.length === 0) {
    return { scenes: [], report: { actCounts: {}, first3sCuts: 0, pingPongEliminated: 0 } };
  }
  const isShort = format === "short";
  const totalMs = Math.max(
    1500,
    Number(durationMs || 0) || Number(scenes[scenes.length - 1]?.end_ms || 0)
  );

  let work = scenes.map((sc) => ({
    ...sc,
    characters_json: Array.isArray(sc.characters_json)
      ? sc.characters_json.map((c) => ({ ...c }))
      : [],
    ...(sc.visual_subject_spec ? { visual_subject_spec: { ...sc.visual_subject_spec } } : {}),
    ...(sc.retention_meta ? { retention_meta: { ...sc.retention_meta } } : {}),
  }));

  // 1. Regla estricta [0.0 s, 3.0 s]: >= 2 micro-cortes rápidos, escena 0 entre 1.15 s y 1.75 s
  if (isShort) {
    const first = work[0];
    const firstDur = Number(first.end_ms || 0) - Number(first.start_ms || 0);
    if (firstDur > 1800) {
      const splitMs = findWordSplit(words, 1400, 1100, Math.min(1750, Number(first.end_ms || 0) - 850));
      const cutA = {
        ...first,
        start_ms: 0,
        end_ms: splitMs,
        shot_type: "closeup",
        camera_motion: HOOK_CAMERAS.includes(first.camera_motion) ? first.camera_motion : "dolly_zoom",
        transition: "hard_cut",
        act_label: "act1_hook",
      };
      const cutB = {
        ...first,
        start_ms: splitMs,
        end_ms: Number(first.end_ms || 0),
        shot_type: "low_angle",
        camera_motion: cutA.camera_motion === "whip_pan" ? "dolly_in" : "whip_pan",
        transition: "zoom_punch",
        act_label: "act1_hook",
        continue_from_prev: true,
        ...(first.visual_subject_spec ? { visual_subject_spec: { ...first.visual_subject_spec, phase: "head_orient" } } : {}),
      };
      work.splice(0, 1, cutA, cutB);
    }
    // Garantizar segundo corte antes de 2.95 s si todavía hay < 2 escenas con start_ms < 3000
    const countUnder3s = work.filter((s) => Number(s.start_ms || 0) < 3000).length;
    if (countUnder3s < 2 && work.length >= 2 && Number(work[0].end_ms || 0) >= 2400) {
      const splitMs = findWordSplit(words, 1400, 1150, 1800);
      const s0 = work[0];
      work.splice(
        0,
        1,
        { ...s0, end_ms: splitMs, transition: "hard_cut" },
        {
          ...s0,
          start_ms: splitMs,
          shot_type: s0.shot_type === "closeup" ? "medium" : "closeup",
          camera_motion: s0.camera_motion === "dolly_zoom" ? "whip_pan" : "dolly_zoom",
          transition: "zoom_punch",
          continue_from_prev: true,
        }
      );
    }
  }

  // 2. Evitar escenas excesivamente largas (> 3.2 s en short) y asignar los 4 actos
  const balanced = [];
  for (let i = 0; i < work.length; i += 1) {
    const sc = work[i];
    const sStart = Number(sc.start_ms || 0);
    const sEnd = Number(sc.end_ms || 0);
    const dur = sEnd - sStart;
    const maxAllowed = isShort ? (sStart < 3000 ? 1850 : 3200) : 5200;
    if (dur > maxAllowed) {
      const pieces = Math.ceil(dur / maxAllowed);
      const step = dur / pieces;
      let cursor = sStart;
      for (let p = 0; p < pieces; p += 1) {
        const end =
          p === pieces - 1
            ? sEnd
            : findWordSplit(words, cursor + step, cursor + 900, sEnd - 850);
        const safeEnd = Math.max(cursor + 800, Math.min(sEnd - (pieces - 1 - p) * 600, end));
        balanced.push({
          ...sc,
          start_ms: Math.round(cursor),
          end_ms: Math.round(p === pieces - 1 ? sEnd : safeEnd),
          shot_type:
            p === 0
              ? sc.shot_type
              : BODY_SHOTS.find((st) => st !== sc.shot_type && st !== balanced[balanced.length - 1]?.shot_type) || "medium",
          camera_motion:
            p === 0
              ? sc.camera_motion
              : BODY_CAMERAS.find((cm) => cm !== sc.camera_motion && cm !== balanced[balanced.length - 1]?.camera_motion) || "orbit_hero",
          transition: p === 0 ? sc.transition : "hard_cut",
          continue_from_prev: p > 0 ? true : Boolean(sc.continue_from_prev),
        });
        cursor = p === pieces - 1 ? sEnd : safeEnd;
      }
    } else {
      balanced.push(sc);
    }
  }
  work = balanced;

  // 3. Asignar actos reales + coherencia espacial por acto (cero ping-pong A->B->A->B)
  const stagePool =
    Array.isArray(subjectProfile?.coherentActStages) && subjectProfile.coherentActStages.length >= 3
      ? subjectProfile.coherentActStages
      : [...new Set(work.map((s) => s.background_id).filter(Boolean))];

  let actCounts = { act1_hook: 0, act2_demo: 0, act3_twist: 0, act4_payoff: 0 };
  let pingPongEliminated = 0;
  let lastTwistBreathMarked = false;

  for (let i = 0; i < work.length; i += 1) {
    const sc = work[i];
    sc.scene_order = i + 1;
    const rawAct = assignActForTime(Number(sc.start_ms || 0), totalMs);
    const actIndex = i === work.length - 1 ? 4 : rawAct.actIndex;
    const actLabel = i === work.length - 1 ? "act4_payoff" : rawAct.actLabel;
    sc.act_label = actLabel;
    actCounts[actLabel] = (actCounts[actLabel] || 0) + 1;

    // Coherencia espacial: 1 escenario estable por bloque narrativo (progresión lineal 0 → 1 → 2, cero ping-pong, <=58% share)
    if (stagePool.length >= 3) {
      const prog = i / Math.max(1, work.length);
      const targetStage =
        i === work.length - 1 || actIndex === 4 || prog >= 0.78
          ? stagePool[2]
          : actIndex === 3 || prog >= 0.42
            ? stagePool[1]
            : stagePool[0];
      if (sc.background_id !== targetStage) {
        if (i >= 2 && work[i - 2]?.background_id === sc.background_id && work[i - 1]?.background_id !== sc.background_id) {
          pingPongEliminated += 1;
        }
        sc.background_id = targetStage;
      }
    }

    // Marcar respiro dramático breve de música (~150 ms) al inicio del Acto 3 (giro)
    if (actIndex === 3 && !lastTwistBreathMarked) {
      sc.music_breath_before_ms = 150;
      lastTwistBreathMarked = true;
    }

    // Prohibir cámara/plano idénticos en escenas consecutivas dentro del mismo acto (coreografía variada por escena/acto)
    if (i > 0) {
      const prev = work[i - 1];
      const shotShift = (i + (subjectProfile?.subjectId?.length || 3)) % BODY_SHOTS.length;
      const camShift = (i + (actIndex * 2)) % BODY_CAMERAS.length;
      if (prev.shot_type === sc.shot_type) {
        for (let k = 0; k < BODY_SHOTS.length; k += 1) {
          const cand = BODY_SHOTS[(shotShift + k) % BODY_SHOTS.length];
          if (cand !== prev.shot_type && (cand !== "dutch_angle" || actIndex === 3 || sc.lighting === "noir_rim" || sc.lighting === "cold")) {
            sc.shot_type = cand;
            break;
          }
        }
      }
      if (prev.camera_motion === sc.camera_motion) {
        for (let k = 0; k < BODY_CAMERAS.length; k += 1) {
          const cand = BODY_CAMERAS[(camShift + k) % BODY_CAMERAS.length];
          if (cand !== prev.camera_motion) {
            sc.camera_motion = cand;
            break;
          }
        }
      }
    }

    // Mantener metadatos de retención y gancho sincronizados
    sc.retention_meta = {
      ...(sc.retention_meta || {}),
      isHookWindow: Number(sc.start_ms || 0) < 3000,
      narrativeRole:
        i === 0
          ? "hook_impact"
          : Number(sc.start_ms || 0) < 3000
            ? "hook_conflict"
            : actIndex === 3
              ? "climax"
              : actIndex === 4
                ? "payoff_resolution"
                : "progressive_development",
      tensionLevel:
        actIndex === 1 ? 0.88 : actIndex === 2 ? 0.68 : actIndex === 3 ? 0.96 : 0.72,
    };

    if (i === 0) {
      sc.transition = "hard_cut";
    }
  }

  const first3sCuts = work.filter((s) => Number(s.start_ms || 0) < 3000).length;
  return {
    scenes: work,
    report: {
      version: "retention-director-9.0",
      format,
      totalDurationSec: Number((totalMs / 1000).toFixed(2)),
      firstCutSec: Number(((Number(work[0]?.end_ms || 0) - Number(work[0]?.start_ms || 0)) / 1000).toFixed(2)),
      first3sCuts,
      actCounts,
      pingPongEliminated,
    },
  };
}
