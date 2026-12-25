"use client";

import React from "react";
import { Player, type PlayerRef } from "@remotion/player";
import type { AudioReport } from "@/lib/projects";
import { getFormatSpec } from "@/remotion/formats";
import { MainVideo } from "@/remotion/MainVideo";
import type {
  AspectRatio,
  MainVideoProps,
  MusicMood,
  ProjectRecord,
  SubtitleStyle,
} from "@/types/video";
import { MUSIC_MOOD_OPTIONS, SUBTITLE_STYLE_OPTIONS } from "../statusConfig";

type StudioPlayerColumnProps = {
  playerRef: React.RefObject<PlayerRef | null>;
  project: ProjectRecord;
  thumbnailUrl: string | null;
  viewerMode: "mp4" | "live";
  onViewerModeChange: (mode: "mp4" | "live") => void;
  selectedAspectRatio: AspectRatio;
  onAspectRatioChange: (ratio: AspectRatio) => void;
  inputProps: MainVideoProps;
  durationInFrames: number;
  captionsCount: number;
  subtitleStyle: SubtitleStyle;
  onSubtitleStyleChange: (style: SubtitleStyle) => void;
  musicMood: MusicMood;
  onMusicMoodChange: (mood: MusicMood) => void;
  audioMixPath: string | null;
  audioReport: AudioReport | null;
  mixingAudio: boolean;
  onMixAudio: () => void;
};

export const StudioPlayerColumn: React.FC<StudioPlayerColumnProps> = ({
  playerRef,
  project,
  thumbnailUrl,
  viewerMode,
  onViewerModeChange,
  selectedAspectRatio,
  onAspectRatioChange,
  inputProps,
  durationInFrames,
  captionsCount,
  subtitleStyle,
  onSubtitleStyleChange,
  musicMood,
  onMusicMoodChange,
  audioMixPath,
  audioReport,
  mixingAudio,
  onMixAudio,
}) => {
  const formatSpec = getFormatSpec(selectedAspectRatio);

  return (
    <section className="flex flex-col items-center gap-3">
      {project.video_path ? (
        <div
          role="tablist"
          aria-label="Modo de vista previa"
          className="flex w-full max-w-[380px] gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1 text-xs"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewerMode === "mp4"}
            onClick={() => onViewerModeChange("mp4")}
            className={`min-h-[36px] flex-1 rounded-lg px-3 py-1.5 font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
              viewerMode === "mp4"
                ? "bg-[var(--bg-contrast)] text-[var(--bg-contrast-fg)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            MP4 Final (Audio Pro)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewerMode === "live"}
            onClick={() => onViewerModeChange("live")}
            className={`min-h-[36px] flex-1 rounded-lg px-3 py-1.5 font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
              viewerMode === "live"
                ? "bg-[var(--bg-contrast)] text-[var(--bg-contrast-fg)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            Editor en vivo
          </button>
        </div>
      ) : null}

      <div
        role="group"
        aria-label="Formato de vista previa"
        className="flex w-full max-w-[380px] gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1 text-[11px]"
      >
        {(["9:16", "16:9", "1:1"] as const).map((ratio) => (
          <button
            key={ratio}
            type="button"
            onClick={() => onAspectRatioChange(ratio)}
            className={`min-h-[30px] flex-1 rounded-lg font-bold transition-colors ${
              selectedAspectRatio === ratio
                ? "bg-[var(--bg-contrast)] text-[var(--bg-contrast-fg)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            {ratio}
          </button>
        ))}
      </div>

      <div className="w-full max-w-[380px] overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-2xl shadow-black/50">
        {viewerMode === "mp4" && project.video_path ? (
          <video
            key={project.video_path}
            controls
            playsInline
            preload="metadata"
            poster={thumbnailUrl ?? undefined}
            src={project.video_path}
            className="block w-full bg-black"
            style={{
              aspectRatio: `${formatSpec.width} / ${formatSpec.height}`,
            }}
          />
        ) : (
          <Player
            ref={playerRef}
            component={MainVideo}
            inputProps={inputProps}
            durationInFrames={durationInFrames}
            compositionWidth={formatSpec.width}
            compositionHeight={formatSpec.height}
            fps={formatSpec.fps}
            controls
            loop
            style={{
              width: "100%",
              aspectRatio: `${formatSpec.width} / ${formatSpec.height}`,
            }}
          />
        )}
      </div>

      <div className="flex w-full max-w-[380px] flex-wrap justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2.5 text-[11px] text-[var(--text-secondary)]">
        <span>
          Audio:{" "}
          <strong
            className={
              audioMixPath || project.audio_path
                ? "text-emerald-300"
                : "text-[var(--text-muted)]"
            }
          >
            {audioMixPath ? "Mix Pro" : project.audio_path ? "Solo voz" : "Sin audio"}
          </strong>
        </span>
        <span>
          Subtítulos:{" "}
          <strong className={captionsCount > 0 ? "text-emerald-300" : "text-rose-400"}>
            {captionsCount > 0
              ? `${captionsCount} palabras`
              : "0 palabras (alerta)"}
          </strong>
        </span>
        <span>
          {formatSpec.width}×{formatSpec.height} · 30 fps
        </span>
      </div>

      <div className="flex w-full max-w-[380px] flex-col gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3 text-xs">
        <label className="text-[11px] text-[var(--text-secondary)]">
          Estilo de subtítulos
          <select
            value={subtitleStyle}
            onChange={(e) => onSubtitleStyleChange(e.target.value as SubtitleStyle)}
            className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
          >
            {SUBTITLE_STYLE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>

        <div className="flex items-end gap-2">
          <label className="min-w-0 flex-1 text-[11px] text-[var(--text-secondary)]">
            Música de fondo
            <select
              value={musicMood}
              onChange={(e) => onMusicMoodChange(e.target.value as MusicMood)}
              className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
            >
              {MUSIC_MOOD_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            disabled={mixingAudio || !project.audio_path}
            onClick={onMixAudio}
            className="shrink-0 rounded-lg bg-[var(--bg-contrast)] px-3 py-1.5 text-[11px] font-bold text-[var(--bg-contrast-fg)] hover:opacity-90 disabled:opacity-45"
          >
            {mixingAudio ? "Mezclando..." : "Mezclar"}
          </button>
        </div>

        {audioMixPath || project.audio_path ? (
          <audio
            controls
            src={audioMixPath || project.audio_path || undefined}
            className="h-8 w-full"
          />
        ) : null}

        {audioReport ? (
          <p className="text-[10px] text-emerald-300">
            Mix QC {audioReport.passed ? "PASS" : "WARN"} · voz {audioReport.narrationRmsDb} dB · música {audioReport.musicRmsDb} dB · {audioReport.sfxCount} SFX
          </p>
        ) : null}
      </div>
    </section>
  );
};
