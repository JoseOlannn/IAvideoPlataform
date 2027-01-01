/**
 * IAvideoPlataform 9.0 — Retention Quality Control (9 checks bloqueantes, Costo $0.00).
 * Diferencia estrictamente las estimaciones heurísticas locales (`isEstimate: true`)
 * de las métricas reales de TikTok / YouTube Shorts / Instagram Reels (`null`).
 */

import { computeBannerOverlapRatio, detectForbiddenOpening } from "./viralHookEngine.mjs";
import { auditViralShortScript } from "./viralScriptWriter.mjs";

function normKeywords(text) {
  return String(text || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 4);
}

/**
 * Evalúa los 9 criterios bloqueantes de retención, hook, narrativa, subtítulos y audio.
 * @param {{
 *   slug: string,
 *   scenes?: Array<Record<string, any>>,
 *   captions?: Array<{ word: string, startMs: number, endMs: number }>,
 *   scriptText?: string,
 *   scriptAnalysis?: Record<string, any> | null,
 *   storytellingArc?: Record<string, any> | null,
 *   pacingReport?: Record<string, any> | null,
 *   audioTimeline?: Record<string, any> | null,
 *   audioReport?: Record<string, any> | null,
 *   qcVideoReport?: Record<string, any> | null,
 *   qcNarrativeReport?: Record<string, any> | null,
 *   format?: string,
 * }} params
 */
export function evaluateRetentionQc({
  slug = "unknown",
  scenes = [],
  captions = [],
  scriptText = "",
  scriptAnalysis = null,
  storytellingArc = null,
  pacingReport = null,
  audioTimeline = null,
  audioReport = null,
  format = "short",
}) {
  const ordered = [...(Array.isArray(scenes) ? scenes : [])].sort(
    (a, b) => Number(a.scene_order ?? 0) - Number(b.scene_order ?? 0)
  );
  const blockingDefects = [];
  const warnings = [];
  /** @type {Record<string, { passed: boolean, severity: string, details: string }>} */
  const checks = {};

  const recordCheck = (id, passed, severity, details) => {
    checks[id] = { passed: Boolean(passed), severity, details };
    if (!passed) {
      if (severity === "critical") {
        blockingDefects.push(`[${id}] ${details}`);
      } else {
        warnings.push(`[${id}] ${details}`);
      }
    }
  };

  if (ordered.length === 0) {
    recordCheck("slow_opening_check", false, "critical", "El proyecto no contiene escenas.");
    recordCheck("first_3s_action_check", false, "critical", "Sin escenas en 0–3 s.");
    recordCheck("hook_content_relevance_check", false, "critical", "Sin contenido para validar hook.");
    recordCheck("repetitive_scenes_check", false, "critical", "Sin escenas.");
    recordCheck("narration_visual_representation_check", false, "critical", "Sin escenas.");
    recordCheck("narrative_progression_check", false, "critical", "Sin progresión narrativa.");
    recordCheck("mobile_subtitles_readability_check", false, "critical", "Sin escenas/subtítulos.");
    recordCheck("audio_music_sfx_sync_check", false, "critical", "Sin audio/escenas.");
    recordCheck("hook_promise_fulfillment_check", false, "critical", "Sin promesa verificable.");
  } else {
    const first = ordered[0];
    const firstDurMs = Number(first.end_ms || 0) - Number(first.start_ms || 0);
    const first5sScenes = ordered.filter((s) => Number(s.start_ms || 0) < 5000);
    const effectiveScript =
      scriptAnalysis?.recommendedScriptForProduction || scriptText || ordered[0]?.narration_excerpt || "";
    const forbidden = detectForbiddenOpening(effectiveScript, ordered);

    // 1. slow_opening_check
    const slowReasons = [];
    if (forbidden.violations.some((v) => v.code === "generic_greeting_intro" || v.code === "logo_or_meta_intro")) {
      slowReasons.push("Saludo/intro genérica prohibida.");
    }
    if (forbidden.violations.some((v) => v.code === "black_or_fade_opening")) {
      slowReasons.push(`Fade/pantalla negra inicial (${first.transition}).`);
    }
    if (firstDurMs > 2600 && first5sScenes.length < 2) {
      slowReasons.push(`Escena 0 de ${(firstDurMs / 1000).toFixed(2)}s sin corte dentro de 0–5s.`);
    }
    recordCheck(
      "slow_opening_check",
      slowReasons.length === 0,
      "critical",
      slowReasons.length === 0
        ? `Apertura ágil: ${first5sScenes.length} beats en primeros 5 s, escena 0 = ${(firstDurMs / 1000).toFixed(2)} s, transición = ${first.transition}.`
        : slowReasons.join(" ")
    );

    // 2. first_3s_action_check
    const first3s = ordered.filter((s) => Number(s.start_ms || 0) < 3000);
    const hasActiveSceneMotion = (s) =>
      Boolean(s.camera_motion && s.camera_motion !== "static") ||
      Boolean(s.progressive_spec?.params?.motion?.enabled) ||
      Boolean(s.motion_3d_spec);
    const first3sStatic = first3s.some((s) => !hasActiveSceneMotion(s));
    const firstChars = Array.isArray(first.characters_json) ? first.characters_json : [];
    const firstIdle = firstChars.length > 0 && firstChars.every((c) => !c.action_name || c.action_name === "idle");
    const hasOpeningVisual =
      firstChars.length > 0 ||
      Boolean(first.world_spec) ||
      Boolean(first.visual_subject_spec) ||
      Boolean(first.progressive_spec) ||
      Boolean(first.motion_3d_spec) ||
      Boolean(first.cards_25d_spec) ||
      (Array.isArray(first.interactive_props_3d) && first.interactive_props_3d.length > 0) ||
      Boolean(first.motion_graphic);
    recordCheck(
      "first_3s_action_check",
      !first3sStatic && !firstIdle && hasOpeningVisual,
      "critical",
      !first3sStatic && !firstIdle && hasOpeningVisual
        ? `Acción inmediata verificada (cámara=${first.camera_motion}, acción=${firstChars[0]?.action_name || first.visual_subject_spec?.kind || first.progressive_spec?.stageId || first.motion_3d_spec?.styleId || "prop/world"}).`
        : `Fallo 0–3s: static=${first3sStatic}, idle=${firstIdle}, visual=${hasOpeningVisual}.`
    );

    // 3. hook_content_relevance_check
    const hookText = `${first.narration_excerpt || ""} ${first.banner_text || ""} ${scriptAnalysis?.primaryHook?.openingSentence || ""}`;
    const bodyText = ordered.slice(1).map((s) => `${s.narration_excerpt || ""} ${s.banner_text || ""}`).join(" ");
    const hookKws = new Set(normKeywords(hookText));
    const bodyKws = new Set(normKeywords(bodyText));
    const shared = [...hookKws].filter((k) => bodyKws.has(k));
    const relevanceOk = ordered.length === 1 || shared.length >= 1 || Boolean(scriptAnalysis?.narrativePromise?.fulfilledInEnding);
    recordCheck(
      "hook_content_relevance_check",
      relevanceOk,
      "critical",
      relevanceOk
        ? `Hook conectado al cuerpo (${shared.length} keyword(s) compartidas).`
        : "El hook inicial no comparte tema ni términos con el cuerpo del video."
    );

    // 4. repetitive_scenes_check
    let consecDup = 0;
    for (let i = 1; i < ordered.length; i += 1) {
      const p = ordered[i - 1];
      const c = ordered[i];
      const sameProgressiveState =
        !p.progressive_spec && !c.progressive_spec
          ? true
          : p.progressive_spec?.stageIndex === c.progressive_spec?.stageIndex &&
            Boolean(p.progressive_spec?.splitCompareBaseline) === Boolean(c.progressive_spec?.splitCompareBaseline) &&
            Boolean(p.progressive_spec?.isHookPreview) === Boolean(c.progressive_spec?.isHookPreview) &&
            (p.retention_meta?.narrativeRole || "") === (c.retention_meta?.narrativeRole || "");
      if (
        p.background_id === c.background_id &&
        p.shot_type === c.shot_type &&
        p.camera_motion === c.camera_motion &&
        sameProgressiveState
      ) {
        consecDup += 1;
      }
    }
    recordCheck(
      "repetitive_scenes_check",
      consecDup === 0,
      "critical",
      consecDup === 0
        ? "Cero repeticiones consecutivas de escenario + plano + cámara."
        : `${consecDup} par(es) consecutivo(s) repiten fondo, plano y cámara.`
    );

    // 5. narration_visual_representation_check
    let represented = 0;
    for (const sc of ordered) {
      const chars = Array.isArray(sc.characters_json) ? sc.characters_json : [];
      const activeChar = chars.some((c) => c.action_name && c.action_name !== "idle");
      const hasVisual =
        activeChar ||
        (Array.isArray(sc.interactive_props_3d) && sc.interactive_props_3d.length > 0) ||
        Boolean(sc.motion_graphic) ||
        Boolean(sc.world_spec) ||
        Boolean(sc.visual_subject_spec) ||
        Boolean(sc.progressive_spec) ||
        Boolean(sc.motion_3d_spec) ||
        Boolean(sc.cards_25d_spec);
      if (hasVisual) represented += 1;
    }
    const visualRatio = represented / ordered.length;
    recordCheck(
      "narration_visual_representation_check",
      visualRatio >= 0.7,
      "critical",
      `Representación visual activa: ${represented}/${ordered.length} escenas (${Math.round(visualRatio * 100)}%).`
    );

    // 6. narrative_progression_check
    const sceneTensions = ordered
      .map((s) => Number(s.retention_meta?.tensionLevel))
      .filter((v) => Number.isFinite(v));
    const sceneHasProgressiveTension =
      sceneTensions.length >= 3 &&
      Math.max(...sceneTensions) >= 0.85 &&
      new Set(sceneTensions.map((v) => Math.round(v * 10))).size >= 2;
    const hasArcTension =
      Boolean(storytellingArc?.hasProgressiveTension) ||
      sceneHasProgressiveTension ||
      (storytellingArc?.hasProgressiveTension === undefined &&
        ordered.length >= 3 &&
        new Set(ordered.map((s) => s.shot_type)).size >= 2);
    const rolesCount = new Set(ordered.map((s) => s.retention_meta?.narrativeRole).filter(Boolean)).size;
    const progressionOk = Boolean(hasArcTension) && (ordered.length < 4 || rolesCount >= 2 || new Set(ordered.map((s) => s.background_id)).size >= 2);
    recordCheck(
      "narrative_progression_check",
      progressionOk,
      "critical",
      progressionOk
        ? `Progresión narrativa válida (roles=${rolesCount}, escenarios=${new Set(ordered.map((s) => s.background_id)).size}).`
        : "Ausencia de progresión narrativa o curva de tensión completamente plana."
    );

    // 7. mobile_subtitles_readability_check
    const words = Array.isArray(captions) ? captions : [];
    const totalWords = words.length;
    const avgWordLen =
      totalWords > 0
        ? words.reduce((acc, w) => acc + String(w.word || "").length, 0) / totalWords
        : 0;
    const bannerOverlap =
      first.banner_text && first.narration_excerpt
        ? computeBannerOverlapRatio(first.banner_text, first.narration_excerpt)
        : 0;
    const subsOk = totalWords > 0 && avgWordLen <= 10.5;
    recordCheck(
      "mobile_subtitles_readability_check",
      subsOk,
      "critical",
      subsOk
        ? `${totalWords} palabras sincronizadas (promedio ${avgWordLen.toFixed(1)} car/palabra; banner overlap ${Math.round(bannerOverlap * 100)}%).`
        : totalWords === 0
          ? "Cero palabras en subtítulos sincronizados."
          : `Subtítulos demasiado largos para móvil (${avgWordLen.toFixed(1)} car/palabra promedio).`
    );
    if (bannerOverlap > 0.85) {
      warnings.push(
        `[hook_banner_redundancy] El banner inicial "${first.banner_text}" repite ${Math.round(bannerOverlap * 100)}% de la primera frase.`
      );
    }

    // 8. audio_music_sfx_sync_check
    const sfxEvents = Array.isArray(audioTimeline?.sfxEvents) ? audioTimeline.sfxEvents : [];
    const hasFirstSecSonic = !audioTimeline || sfxEvents.some((ev) => Number(ev.atMs || 0) <= 1000);
    const kfs = Array.isArray(audioTimeline?.actionKeyframes)
      ? audioTimeline.actionKeyframes.filter((k) => k.type === "impact")
      : [];
    const desyncedKfs = kfs.filter(
      (kf) => !sfxEvents.some((ev) => ev.sfx === kf.sfx && Math.abs(Number(ev.atMs || 0) - Number(kf.atMs || 0)) <= 60)
    );
    const audioPassed = !audioReport || audioReport.passed !== false;
    const duckingOk = !audioReport || !audioReport.hasMusic || audioReport.duckingApplied !== false;
    const audioOk = hasFirstSecSonic && desyncedKfs.length === 0 && audioPassed && duckingOk;
    recordCheck(
      "audio_music_sfx_sync_check",
      audioOk,
      "critical",
      audioOk
        ? `Audio sincronizado (identidad 0–1s=${hasFirstSecSonic}, desync Foley=${desyncedKfs.length}, ducking=${duckingOk}, LUFS=${audioReport?.integratedLufs ?? audioReport?.loudnessLufs ?? "n/a"}).`
        : `Fallo audio/sync: firstSecSonic=${hasFirstSecSonic}, desyncedKfs=${desyncedKfs.length}, audioPassed=${audioPassed}, duckingOk=${duckingOk}.`
    );

    // 9. hook_promise_fulfillment_check (anti-clickbait)
    const openLoops = Array.isArray(storytellingArc?.openLoops) ? storytellingArc.openLoops : [];
    const unclosedLoop = openLoops.some((l) => l.isClickbait === true || l.closedAtBeat === null || l.closedAtBeat === undefined);
    const promiseOk =
      (scriptAnalysis?.narrativePromise?.fulfilledInEnding ?? true) && !unclosedLoop;
    recordCheck(
      "hook_promise_fulfillment_check",
      promiseOk,
      "critical",
      promiseOk
        ? `Promesa narrativa cumplida (${openLoops.length} open loop(s) cerrados, cero clickbait).`
        : "La promesa del hook o un open loop queda sin cumplir (posible clickbait)."
    );

    // 10. viral_hook_script_check (v10.0)
    if (format === "short") {
      const viralAudit = auditViralShortScript(effectiveScript);
      recordCheck(
        "viral_hook_script_check",
        viralAudit.passed,
        "critical",
        viralAudit.passed
          ? `Frase 1 viral (${viralAudit.firstSentenceWords} palabras, hook=${viralAudit.hasTensionHook}, openLoop=${viralAudit.hasOpenLoop}).`
          : viralAudit.issues.join(" ")
      );
    }

    // 11. thematic_visual_coherence_check (anti-Egipto ajeno en guiones no egipcios)
    const fullCtxNorm = `${effectiveScript} ${ordered.map((s) => s.narration_excerpt || "").join(" ")}`
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
    const mentionsEgypt = /\b(egipto|guiza|giza|faraon|piramide|hemiunu|nilo|esfinge|cleopatra)\b/.test(fullCtxNorm);
    const foreignEgyptScenes = !mentionsEgypt
      ? ordered.filter((s) => {
          const bgLow = String(s.background_id || "").toLowerCase();
          if (bgLow.includes("stage3d_egypt")) return true;
          const chars = Array.isArray(s.characters_json) ? s.characters_json : [];
          return chars.some((c) => {
            const cid = String(c?.id || "").toLowerCase();
            const outfit = String(c?.outfit || "").toLowerCase();
            const hs = String(c?.hair_style || "").toLowerCase();
            return ["hemiunu", "khepri", "nefer"].includes(cid) || outfit.startsWith("egyptian_") || hs === "nemes";
          });
        })
      : [];
    recordCheck(
      "thematic_visual_coherence_check",
      foreignEgyptScenes.length === 0,
      "critical",
      foreignEgyptScenes.length === 0
        ? "Sin escenarios ni roles egipcios ajenos al guion."
        : `${foreignEgyptScenes.length} escena(s) usan fondos/roles egipcios ajenos al guion.`
    );
  }

  const passed = blockingDefects.length === 0;
  const passCount = Object.values(checks).filter((c) => c.passed).length;
  const estimatedHookStrengthScore = checks.slow_opening_check?.passed && checks.first_3s_action_check?.passed
    ? Number(scriptAnalysis?.primaryHook?.estimatedHookScore ?? 90)
    : 35;
  const estimatedPacingScore = Number(pacingReport?.pacingScoreEstimate ?? (checks.repetitive_scenes_check?.passed ? 92 : 52));
  const estimatedStoryArcScore = checks.narrative_progression_check?.passed && checks.hook_promise_fulfillment_check?.passed ? 94 : 40;
  const estimatedVisualAlignmentScore = checks.narration_visual_representation_check?.passed ? 95 : 42;
  const estimatedAudioSyncScore = checks.audio_music_sfx_sync_check?.passed ? 95 : 40;
  const estimatedOverallRetentionScore = Math.round(
    (estimatedHookStrengthScore * 0.28 +
      estimatedPacingScore * 0.2 +
      estimatedStoryArcScore * 0.2 +
      estimatedVisualAlignmentScore * 0.16 +
      estimatedAudioSyncScore * 0.16)
  );

  return {
    version: "retention-qc-9.0",
    slug,
    format,
    checkedAt: new Date().toISOString(),
    passed,
    checksPassed: `${passCount}/${Object.keys(checks).length}`,
    blockingDefects,
    warnings,
    checks,
    hookStrategy: scriptAnalysis?.primaryHook?.strategyId || ordered[0]?.retention_meta?.hookStrategy || null,
    metricsDisclaimer:
      "Todas las puntuaciones en `estimatedMetrics` son estimaciones heurísticas locales (isEstimate: true). NO son datos reales de audiencia de TikTok, YouTube Shorts ni Instagram Reels.",
    estimatedMetrics: {
      isEstimate: true,
      provenance: "retention_qc_9_0_heuristic_estimate",
      estimatedHookStrengthScore,
      estimatedPacingScore,
      estimatedStoryArcScore,
      estimatedVisualAlignmentScore,
      estimatedAudioSyncScore,
      estimatedOverallRetentionScore,
    },
    realPlatformMetrics: {
      isEstimate: false,
      source: "none_connected",
      tiktok: null,
      youtubeShorts: null,
      instagramReels: null,
    },
  };
}
