/**
 * Lógica pura del pipeline de 12 etapas con checkpoints y empaquetado.
 * Reutilizada por scripts/pipeline_runner.mjs, rutas Next.js y tests unitarios.
 */

export const PIPELINE_STAGES = [
  "idea_intake",
  "research",
  "script_generation",
  "storyboard",
  "scene_breakdown",
  "visual_config",
  "voice_narration",
  "subtitle_sync",
  "video_render",
  "quality_control",
  "publishing_package",
  "ready_for_analytics",
];

export const DETERMINISTIC_STAGES = new Set([
  "voice_narration",
  "subtitle_sync",
  "video_render",
  "quality_control",
  "publishing_package",
]);

export function createInitialPipelineState({
  slug,
  topic,
  format = "short",
  aspectRatio = "9:16",
  category = "educational_storytelling",
  nowIso = new Date().toISOString(),
}) {
  const stages = {};
  for (const stage of PIPELINE_STAGES) {
    stages[stage] = {
      status: "pending",
      updatedAt: null,
      artifact: null,
      error: null,
    };
  }
  stages.idea_intake = {
    status: "completed",
    updatedAt: nowIso,
    artifact: topic,
    error: null,
  };

  return {
    slug,
    topic,
    format,
    aspectRatio,
    category,
    status: "running",
    currentStage: "research",
    stages,
    startedAt: nowIso,
    updatedAt: nowIso,
    completedAt: null,
  };
}

export function getNextPendingStage(state) {
  for (const stage of PIPELINE_STAGES) {
    const entry = state.stages?.[stage];
    if (!entry || (entry.status !== "completed" && entry.status !== "skipped")) {
      return stage;
    }
  }
  return null;
}

export function applyStageUpdate(
  state,
  stage,
  { status, artifact = null, error = null, nowIso = new Date().toISOString() }
) {
  if (!PIPELINE_STAGES.includes(stage)) {
    throw new Error(`Etapa de pipeline inválida: ${stage}`);
  }
  const nextStages = {
    ...state.stages,
    [stage]: {
      status,
      updatedAt: nowIso,
      artifact: artifact ?? state.stages?.[stage]?.artifact ?? null,
      error: status === "failed" ? (error ?? "Error desconocido") : null,
    },
  };
  const draft = {
    ...state,
    stages: nextStages,
    updatedAt: nowIso,
  };
  const nextStage = getNextPendingStage(draft);
  if (status === "failed") {
    return {
      ...draft,
      currentStage: stage,
      status: "failed",
      completedAt: null,
    };
  }
  if (!nextStage) {
    return {
      ...draft,
      currentStage: "ready_for_analytics",
      status: "completed",
      completedAt: nowIso,
    };
  }
  return {
    ...draft,
    currentStage: nextStage,
    status: "running",
    completedAt: null,
  };
}

export function formatSrtTime(ms) {
  const safe = Math.max(0, Math.round(ms));
  const hours = Math.floor(safe / 3_600_000);
  const minutes = Math.floor((safe % 3_600_000) / 60_000);
  const seconds = Math.floor((safe % 60_000) / 1000);
  const millis = safe % 1000;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")},${String(millis).padStart(3, "0")}`;
}

export function buildSrtFromWords(words, maxWordsPerCue = 4) {
  if (!Array.isArray(words) || words.length === 0) return "";
  const lines = [];
  let cue = 1;
  let chunk = [];

  const flush = () => {
    if (chunk.length === 0) return;
    const startMs = Number(chunk[0].startMs) || 0;
    const endMs = Math.max(startMs + 200, Number(chunk[chunk.length - 1].endMs) || startMs + 200);
    const text = chunk.map((w) => String(w.word ?? "").trim()).filter(Boolean).join(" ");
    if (text) {
      lines.push(String(cue));
      lines.push(`${formatSrtTime(startMs)} --> ${formatSrtTime(endMs)}`);
      lines.push(text);
      lines.push("");
      cue += 1;
    }
    chunk = [];
  };

  for (const word of words) {
    if (chunk.length > 0) {
      const gap = (Number(word.startMs) || 0) - (Number(chunk[chunk.length - 1].endMs) || 0);
      if (chunk.length >= maxWordsPerCue || gap > 550) {
        flush();
      }
    }
    chunk.push(word);
  }
  flush();
  return lines.join("\n");
}

export function buildPublishingPackage({
  slug,
  title,
  description,
  hashtags = [],
  aspectRatio = "9:16",
  videoPath,
  thumbnailPath = null,
  subtitlesSrtPath = null,
  nowIso = new Date().toISOString(),
}) {
  const cleanTags = hashtags
    .map((t) => String(t).trim())
    .filter(Boolean)
    .map((t) => (t.startsWith("#") ? t : `#${t}`));
  const tagsLine = cleanTags.join(" ");
  const shortDesc = `${description}`.trim();

  return {
    slug,
    generatedAt: nowIso,
    videoPath,
    thumbnailPath,
    subtitlesSrtPath,
    platforms: {
      youtube: {
        title: title.slice(0, 100),
        description: `${shortDesc}${tagsLine ? `\n\n${tagsLine}` : ""}`.trim(),
        caption: `${title}${tagsLine ? ` ${tagsLine}` : ""}`.trim(),
        hashtags: cleanTags.slice(0, 10),
        recommendedFormat: aspectRatio === "16:9" ? "16:9" : "9:16",
      },
      tiktok: {
        title: title.slice(0, 80),
        description: `${shortDesc} ${tagsLine}`.trim().slice(0, 2200),
        caption: `${title}\n${tagsLine}`.trim().slice(0, 2200),
        hashtags: cleanTags.slice(0, 6),
        recommendedFormat: "9:16",
      },
      instagram: {
        title: title.slice(0, 80),
        description: `${shortDesc}\n\n${tagsLine}`.trim().slice(0, 2200),
        caption: `${title}\n\n${shortDesc}\n\n${tagsLine}`.trim().slice(0, 2200),
        hashtags: cleanTags.slice(0, 8),
        recommendedFormat: "9:16",
      },
      facebook: {
        title: title.slice(0, 90),
        description: `${shortDesc}${tagsLine ? `\n\n${tagsLine}` : ""}`.trim(),
        caption: `${title}\n${shortDesc}`.trim(),
        hashtags: cleanTags.slice(0, 6),
        recommendedFormat: aspectRatio === "1:1" ? "1:1" : "9:16",
      },
    },
  };
}
