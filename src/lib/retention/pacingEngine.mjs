/**
 * IAvideoPlataform 9.0 — Retention Pacing Engine (Costo $0.00, 100% local).
 * Controla automáticamente el ritmo visual, garantiza un arranque ágil en los primeros 5 s
 * (>=2 beats visuales distintos sin escena 0 larga) y aplica variaciones narrativamente
 * motivadas sin introducir efectos aleatorios.
 */

import { VIRAL_HOOK_STRATEGIES } from "./viralHookEngine.mjs";

const SHOT_ROTATION = ["closeup", "medium", "over_the_shoulder", "low_angle", "wide", "high_angle"];
const CAM_ROTATION = ["dolly_in", "whip_pan", "rack_focus", "dolly_track", "orbit_hero", "arc_low", "pan_right", "dolly_zoom"];
const PASSIVE_ACTIONS = new Set(["", "idle", "listen"]);

function pickDifferent(pool, avoid, fallback) {
  return pool.find((x) => !avoid.includes(x)) || fallback;
}

function snapFrame30(ms) {
  return Math.round(Math.round((ms / 1000) * 30) * (1000 / 30));
}

function findNearestWordBoundary(words, targetMs, minMs, maxMs) {
  if (!Array.isArray(words) || words.length === 0) return snapFrame30(targetMs);
  let best = targetMs;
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
  return snapFrame30(best);
}

/**
 * Audita y optimiza el ritmo de escenas para retención audiovisual.
 * @param {{
 *   scenes: Array<Record<string, any>>,
 *   words?: Array<{ word: string, startMs: number, endMs: number }>,
 *   durationMs?: number,
 *   storytellingArc?: Record<string, any> | null,
 *   scriptAnalysis?: Record<string, any> | null,
 *   format?: "short" | "story" | "documentary",
 * }} params
 */
export function optimizeRetentionPacing({
  scenes = [],
  words = [],
  durationMs = 0,
  scriptAnalysis = null,
  format = "short",
}) {
  const maxSceneMs = format === "documentary" ? 6200 : format === "story" ? 4800 : 3250;
  const maxOpeningMs = format === "documentary" ? 3200 : 2150;
  const maxWordGapMs = format === "short" ? 460 : 750;
  const hookStrategyId = scriptAnalysis?.primaryHook?.strategyId || "curiosity_hook";
  const hookStrat = VIRAL_HOOK_STRATEGIES[hookStrategyId] || VIRAL_HOOK_STRATEGIES.curiosity_hook;

  const issuesDetected = [];
  const interventionsApplied = [];

  if (!Array.isArray(scenes) || scenes.length === 0) {
    return {
      scenes: [],
      report: {
        version: "retention-pacing-9.0",
        format,
        issuesDetected: [{ code: "empty_scenes", severity: "critical", message: "Sin escenas." }],
        interventionsApplied,
        first5sBeatCount: 0,
        avgSceneSec: 0,
        maxSceneSec: 0,
        longPauseGapsCount: 0,
        pacingScoreEstimate: 0,
        isEstimate: true,
      },
    };
  }

  // Deep clone ligero
  let work = scenes.map((sc) => ({
    ...sc,
    characters_json: Array.isArray(sc.characters_json)
      ? sc.characters_json.map((c) => ({ ...c }))
      : [],
    ...(sc.retention_meta ? { retention_meta: { ...sc.retention_meta } } : {}),
  }));

  // Detectar pausas innecesarias entre palabras en Short
  let longPauseGapsCount = 0;
  for (let i = 1; i < words.length; i += 1) {
    const gap = Number(words[i].startMs || 0) - Number(words[i - 1].endMs || 0);
    if (gap > maxWordGapMs) {
      longPauseGapsCount += 1;
      if (longPauseGapsCount <= 4) {
        issuesDetected.push({
          code: "long_voice_pause",
          atMs: Number(words[i - 1].endMs || 0),
          severity: "low",
          message: `Pausa vocal de ${gap} ms entre "${words[i - 1].word}" y "${words[i].word}".`,
        });
      }
    }
  }

  // 1. Coreografía de los primeros 5 s: si la escena 0 es larga, dividirla en impacto (0–1.5s) + conflicto
  const first = work[0];
  const firstDur = Number(first.end_ms || 0) - Number(first.start_ms || 0);
  if (firstDur > maxOpeningMs && firstDur >= 2200) {
    issuesDetected.push({
      code: "slow_opening_shot",
      atMs: 0,
      severity: "high",
      message: `La escena inicial duraba ${(firstDur / 1000).toFixed(2)} s (> ${(maxOpeningMs / 1000).toFixed(1)} s).`,
    });
    const splitTarget = Math.min(Math.round(firstDur * 0.46), 1650);
    const splitMs = findNearestWordBoundary(
      words,
      Number(first.start_ms || 0) + splitTarget,
      Number(first.start_ms || 0) + 950,
      Number(first.end_ms || 0) - 900
    );
    const partA = {
      ...first,
      end_ms: splitMs,
      camera_motion: hookStrat.beat01Camera,
      shot_type: hookStrat.beat01Shot,
      transition: "hard_cut",
      retention_meta: {
        ...(first.retention_meta || {}),
        hookStrategy: hookStrat.id,
        isHookWindow: true,
        narrativeRole: "hook_impact",
      },
    };
    const partB = {
      ...first,
      start_ms: splitMs,
      camera_motion: hookStrat.beat13Camera,
      shot_type: hookStrat.beat13Shot !== partA.shot_type ? hookStrat.beat13Shot : pickDifferent(SHOT_ROTATION, [partA.shot_type], "medium"),
      transition: hookStrat.id === "action_hook" ? "whip_pan" : "zoom_punch",
      characters_json: first.characters_json.map((c) => ({
        ...c,
        prev_action_name: c.action_name,
        expression: c.expression === "neutral" ? "shocked" : c.expression,
      })),
      retention_meta: {
        ...(first.retention_meta || {}),
        hookStrategy: hookStrat.id,
        isHookWindow: true,
        narrativeRole: "hook_conflict",
      },
    };
    work.splice(0, 1, partA, partB);
    interventionsApplied.push({
      code: "split_opening_for_5s_hook",
      atMs: splitMs,
      detail: `Escena 0 dividida en impact_beat (0–${(splitMs / 1000).toFixed(2)}s) y conflict_beat.`,
    });
  }

  // 2. Dividir escenas que superen maxSceneMs con cambio de encuadre/cámara motivado
  const expanded = [];
  for (let i = 0; i < work.length; i += 1) {
    const sc = work[i];
    const dur = Number(sc.end_ms || 0) - Number(sc.start_ms || 0);
    if (dur > maxSceneMs && dur >= maxSceneMs + 600) {
      issuesDetected.push({
        code: "long_scene",
        atMs: sc.start_ms,
        severity: "medium",
        message: `Escena ${i + 1} duraba ${(dur / 1000).toFixed(2)} s (> ${(maxSceneMs / 1000).toFixed(2)} s).`,
      });
      const pieces = Math.ceil(dur / maxSceneMs);
      const step = Math.floor(dur / pieces);
      let cursor = Number(sc.start_ms || 0);
      for (let p = 0; p < pieces; p += 1) {
        const end =
          p === pieces - 1
            ? Number(sc.end_ms || 0)
            : findNearestWordBoundary(words, cursor + step, cursor + 1000, Number(sc.end_ms || 0) - 900);
        expanded.push({
          ...sc,
          start_ms: cursor,
          end_ms: end,
          shot_type: p === 0 ? sc.shot_type : pickDifferent(SHOT_ROTATION, [sc.shot_type, expanded[expanded.length - 1]?.shot_type], "medium"),
          camera_motion: p === 0 ? sc.camera_motion : pickDifferent(CAM_ROTATION, [sc.camera_motion, expanded[expanded.length - 1]?.camera_motion], "dolly_track"),
          transition: p === 0 ? sc.transition : "hard_cut",
          continue_from_prev: p > 0 ? true : Boolean(sc.continue_from_prev),
          characters_json: sc.characters_json.map((c) => ({ ...c })),
        });
        cursor = end;
      }
      interventionsApplied.push({
        code: "split_long_scene",
        atMs: sc.start_ms,
        detail: `Escena dividida en ${pieces} cortes dinámicos anclados a palabra.`,
      });
    } else {
      expanded.push(sc);
    }
  }
  work = expanded;

  // 3. Corregir cámara estática, personaje idle, fade en frame 0 y repeticiones consecutivas
  for (let i = 0; i < work.length; i += 1) {
    const sc = work[i];
    const prev = i > 0 ? work[i - 1] : null;
    sc.scene_order = i + 1;

    if (i === 0 && (sc.transition === "fade" || sc.transition === "cross_dissolve")) {
      issuesDetected.push({ code: "fade_at_frame0", atMs: 0, severity: "critical", message: "Transición fade prohibida en frame 0." });
      sc.transition = "hard_cut";
      interventionsApplied.push({ code: "force_hard_cut_frame0", atMs: 0, detail: "Frame 0 forzado a hard_cut." });
    }

    if (!sc.camera_motion || sc.camera_motion === "static") {
      issuesDetected.push({ code: "static_camera", atMs: sc.start_ms, severity: i === 0 ? "critical" : "medium", message: `Cámara estática en escena ${i + 1}.` });
      sc.camera_motion = i === 0 ? hookStrat.beat01Camera : pickDifferent(CAM_ROTATION, [prev?.camera_motion], "dolly_in");
      interventionsApplied.push({ code: "replace_static_camera", atMs: sc.start_ms, detail: `Cámara cambiada a ${sc.camera_motion}.` });
    }

    if (sc.characters_json.length > 0 && sc.characters_json.every((c) => PASSIVE_ACTIONS.has(String(c.action_name || "")))) {
      issuesDetected.push({ code: "passive_character", atMs: sc.start_ms, severity: i === 0 ? "critical" : "medium", message: `Personaje inactivo en escena ${i + 1}.` });
      const fallbackAct = i === 0 ? "point_explain" : i % 2 === 0 ? "walk" : "converse";
      sc.characters_json[0].action_name = fallbackAct;
      sc.scene_actions = sc.characters_json.map((c) => ({ actorId: c.id, action: c.action_name }));
      interventionsApplied.push({ code: "activate_character", atMs: sc.start_ms, detail: `Acción cambiada de idle a ${fallbackAct}.` });
    }

    if (
      prev &&
      prev.background_id === sc.background_id &&
      prev.shot_type === sc.shot_type &&
      prev.camera_motion === sc.camera_motion
    ) {
      issuesDetected.push({
        code: "consecutive_duplicate_framing",
        atMs: sc.start_ms,
        severity: "high",
        message: `Repetición consecutiva de encuadre/cámara en escena ${i + 1}.`,
      });
      sc.shot_type = pickDifferent(SHOT_ROTATION, [prev.shot_type], "closeup");
      sc.camera_motion = pickDifferent(CAM_ROTATION, [prev.camera_motion], "rack_focus");
      interventionsApplied.push({
        code: "break_framing_repetition",
        atMs: sc.start_ms,
        detail: `Variado a ${sc.shot_type} + ${sc.camera_motion}.`,
      });
    }
  }

  const totalDurMs =
    Number(durationMs || 0) ||
    Number(work[work.length - 1]?.end_ms || 0) ||
    1000;
  const durations = work.map((s) => Math.max(0, Number(s.end_ms || 0) - Number(s.start_ms || 0)));
  const avgSceneSec = Number((durations.reduce((a, b) => a + b, 0) / Math.max(1, work.length) / 1000).toFixed(2));
  const maxSceneSec = Number((Math.max(0, ...durations) / 1000).toFixed(2));
  const first5sBeatCount = work.filter((s) => Number(s.start_ms || 0) < 5000).length;

  const pacingPenalty =
    (first5sBeatCount < 2 ? 22 : 0) +
    (maxSceneSec > maxSceneMs / 1000 + 0.5 ? 14 : 0) +
    Math.min(12, longPauseGapsCount * 3);

  return {
    scenes: work,
    report: {
      version: "retention-pacing-9.0",
      format,
      totalDurationSec: Number((totalDurMs / 1000).toFixed(2)),
      sceneCountBefore: scenes.length,
      sceneCountAfter: work.length,
      first5sBeatCount,
      avgSceneSec,
      maxSceneSec,
      longPauseGapsCount,
      issuesDetected,
      interventionsApplied,
      pacingScoreEstimate: Math.max(0, Math.min(100, 100 - pacingPenalty)),
      isEstimate: true,
    },
  };
}
