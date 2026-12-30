/**
 * Retention & Content Intelligence Engine — IAVideo Platform 4.0 (Costo $0).
 * Evalúa señales previas a publicación y produce observaciones con timestamps MM:SS.
 * HONESTIDAD: nunca fabrica datos reales de audiencia; siempre etiqueta isEstimate: true.
 */

import { getEditProfile } from "../editing/profiles.mjs";
import { checkSpanishOrthography } from "../validation/orthography.mjs";
import { detectForbiddenOpening } from "./viralHookEngine.mjs";

export function formatMmSs(ms) {
  const totalSec = Math.max(0, Math.floor(Number(ms || 0) / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function analyzeProjectRetention({
  scenes = [],
  captions = [],
  scriptText = "",
  audioReport = null,
  qcReport = null,
  format = "short",
}) {
  const profile = getEditProfile(format);
  const ordered = [...(Array.isArray(scenes) ? scenes : [])].sort(
    (a, b) => Number(a.scene_order ?? 0) - Number(b.scene_order ?? 0)
  );
  const observations = [];
  let score = 100;

  const pushObs = (startMs, severity, category, message, suggestedFix, penalty) => {
    score -= penalty;
    observations.push({
      timestamp: formatMmSs(startMs),
      startMs: Math.max(0, Math.round(Number(startMs || 0))),
      severity,
      category,
      message,
      suggestedFix,
    });
  };

  if (ordered.length === 0) {
    pushObs(0, "high", "structure", "El proyecto no tiene escenas.", "Compila el storyboard antes de evaluar retención.", 60);
    return {
      estimatedScore: Math.max(0, score),
      isEstimate: true,
      provenance: "heuristic_model_estimate",
      format: profile.id,
      checkedAt: new Date().toISOString(),
      signals: { sceneCount: 0 },
      observations,
    };
  }

  const totalMs = Math.max(1000, Number(ordered[ordered.length - 1].end_ms || 0));

  // 1. Hook y primer frame (00:00–00:03)
  const first = ordered[0];
  if (first.camera_motion === "static") {
    pushObs(0, "high", "hook", "El primer plano arranca con cámara estática.", "Usa zoom_in, push_in_lento o whip_pan desde el frame 0.", 12);
  }
  const hasEarlyHookText = ordered.some((s) => Number(s.start_ms) <= 3000 && (s.banner_text || s.motion_graphic));
  if (!hasEarlyHookText) {
    pushObs(0, "medium", "hook", "Falta texto/banner de gancho en los primeros 3 segundos.", "Añade un banner corto de impacto antes de 00:03.", 6);
  }
  const cleanFirstLine = String(scriptText || "").replace(/\[[^\]]+\]/g, "").trim().split("\n")[0] || "";
  if (/^(hola|bienvenidos|en este video|alguna vez te)/i.test(cleanFirstLine)) {
    pushObs(0, "high", "hook", "El guion abre con un saludo o introducción lenta.", "Empieza directo con una afirmación sorprendente o conflicto.", 10);
  }

  // 2. Duración de escenas y ritmo
  let longCount = 0;
  let repeatCount = 0;
  for (let i = 0; i < ordered.length; i += 1) {
    const sc = ordered[i];
    const dur = Number(sc.end_ms || 0) - Number(sc.start_ms || 0);
    if (dur > profile.qcMaxLongSceneMs) {
      longCount += 1;
      pushObs(
        sc.start_ms,
        "medium",
        "pacing",
        `La escena permanece ${(dur / 1000).toFixed(1)} s sin cambio visual.`,
        `Divide la escena o cambia plano/banner antes de ${(profile.qcMaxLongSceneMs / 1000).toFixed(1)} s.`,
        6
      );
    }
    if (
      i >= 2 &&
      ordered[i - 1].background_id === sc.background_id &&
      ordered[i - 2].background_id === sc.background_id &&
      ordered[i - 1].shot_type === sc.shot_type &&
      ordered[i - 2].shot_type === sc.shot_type
    ) {
      repeatCount += 1;
      if (repeatCount <= 4) {
        pushObs(
          sc.start_ms,
          "low",
          "variety",
          `Tres escenas seguidas repiten fondo y plano ('${sc.background_id}' · ${sc.shot_type || "medium"}).`,
          "Alterna con un gráfico de datos, un plano detalle o un mundo 3D distinto.",
          3
        );
      }
    }
    if (sc.camera_motion === "static") {
      pushObs(sc.start_ms, "medium", "motion", "Cámara completamente estática.", "Cambia a push_in_lento o handheld suave.", 4);
    }
    if (sc.banner_text) {
      const ortho = checkSpanishOrthography(sc.banner_text);
      if (!ortho.valid) {
        pushObs(
          sc.start_ms,
          "low",
          "orthography",
          `Revisa ortografía/signos en banner: "${sc.banner_text}".`,
          ortho.issues[0]?.suggestion || "Corrige signos y puntuación en español.",
          2
        );
      }
    }
  }

  // 3. Densidad verbal y subtítulos
  const wordCount = Array.isArray(captions) ? captions.length : 0;
  const wordsPerSec = wordCount / (totalMs / 1000);
  if (wordCount === 0) {
    pushObs(0, "high", "subtitles", "Cero palabras en subtítulos sincronizados.", "Regenera audio/timestamps con edge-tts.", 25);
  } else if (wordsPerSec < 1.35) {
    pushObs(0, "medium", "density", `Ritmo verbal lento (${wordsPerSec.toFixed(2)} palabras/s).`, "Acorta pausas o aumenta velocidad de voz a +6%.", 6);
  } else if (wordsPerSec > 3.6) {
    pushObs(0, "medium", "density", `Ritmo verbal muy acelerado (${wordsPerSec.toFixed(2)} palabras/s).`, "Reduce velocidad o añade pausas breves en cifras clave.", 5);
  }

  // 4. Audio y mezcla
  if (audioReport) {
    if (!audioReport.hasMusic) {
      pushObs(0, "medium", "audio", "No se detectó música de fondo en la mezcla.", "Activa un mood musical acorde a la emoción en audio_engine.py.", 6);
    }
    if (audioReport.clippingDetected) {
      pushObs(0, "high", "audio", "Clipping detectado en la mezcla de audio.", "Re-normaliza con limitador y techo -1.5 dBTP.", 10);
    }
  }

  // 5. Cierre y CTA
  const lastText = String(scriptText || "").slice(-160);
  const hasCtaOrQuestion = /[?¿]|comenta|cuéntame|sígueme|suscr[íi]bete|qué opinas/i.test(lastText);
  if (!hasCtaOrQuestion) {
    pushObs(Math.max(0, totalMs - 4000), "medium", "ending", "El cierre no incluye pregunta ni llamado a la acción natural.", "Añade una pregunta breve para incentivar comentarios.", 6);
  }

  // 6. Portada
  const hasThumb = qcReport?.visual?.thumbnailExists ?? true;
  if (!hasThumb) {
    pushObs(0, "medium", "thumbnail", "No se encontró portada principal renderizada.", "Genera 3 variantes en el Thumbnail Studio.", 5);
  }

  const forbiddenCheck = detectForbiddenOpening(scriptText, ordered);
  const severityOrder = { high: 0, medium: 1, low: 2 };
  observations.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity] || a.startMs - b.startMs);

  return {
    estimatedScore: Math.max(0, Math.min(100, Math.round(score))),
    isEstimate: true,
    provenance: "heuristic_model_estimate",
    realPlatformMetrics: {
      isEstimate: false,
      source: "none_connected",
      tiktok: null,
      youtubeShorts: null,
      instagramReels: null,
    },
    hookViolationCount: forbiddenCheck.violations.length,
    format: profile.id,
    checkedAt: new Date().toISOString(),
    signals: {
      sceneCount: ordered.length,
      totalDurationSec: Number((totalMs / 1000).toFixed(2)),
      wordsPerSecond: Number(wordsPerSec.toFixed(2)),
      longScenes: longCount,
      repeatedBackgroundRuns: repeatCount,
      hasEarlyHookText,
      hasCtaOrQuestion,
      hookViolationCount: forbiddenCheck.violations.length,
    },
    observations: observations.slice(0, 14),
  };
}
