"use client";

import React from "react";
import type { AudioReport } from "@/lib/projects";
import type { MusicMood } from "@/types/video";

type StudioAudioTabProps = {
  musicMood: MusicMood;
  onChangeMood: (mood: MusicMood) => void;
  mixingAudio: boolean;
  onMixAudio: () => void;
  audioMixPath: string | null;
  audioReport: AudioReport | null;
};

const MOODS: { value: MusicMood; label: string }[] = [
  { value: "science_doc", label: "Documental ciencia" },
  { value: "cinematic", label: "Cinemático épico" },
  { value: "suspense", label: "Suspenso / misterio" },
  { value: "emotional", label: "Emocional" },
  { value: "energetic", label: "Energético" },
  { value: "ambient", label: "Ambiental suave" },
  { value: "none", label: "Sin música" },
];

export const StudioAudioTab: React.FC<StudioAudioTabProps> = ({
  musicMood,
  onChangeMood,
  mixingAudio,
  onMixAudio,
  audioMixPath,
  audioReport,
}) => {
  return (
    <div className="flex flex-col gap-4 text-xs">
      <div>
        <h2 className="text-sm font-bold text-[var(--text-primary)]">
          Motor de Audio Multicapa (-16 LUFS)
        </h2>
        <p className="text-xs text-[var(--text-muted)]">
          Voz edge-tts + música por mood + ambiente estéreo + foley/SFX con ducking automático.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4">
        <select
          value={musicMood}
          onChange={(e) => onChangeMood(e.target.value as MusicMood)}
          className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-xs"
        >
          {MOODS.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={mixingAudio}
          onClick={onMixAudio}
          className="rounded-lg bg-[var(--accent)] px-3.5 py-2 font-bold text-[var(--accent-fg)] disabled:opacity-50"
        >
          {mixingAudio ? "Mezclando..." : "Re-mezclar audio local"}
        </button>
      </div>

      {audioMixPath ? (
        <audio controls src={audioMixPath} className="w-full" />
      ) : null}

      {audioReport ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3">
            <div className="text-[10px] text-[var(--text-muted)]">Música</div>
            <div className="mt-1 font-bold">{audioReport.hasMusic ? audioReport.musicMood : "Desactivada"}</div>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3">
            <div className="text-[10px] text-[var(--text-muted)]">SFX / Foley</div>
            <div className="mt-1 font-mono font-bold">{audioReport.sfxCount ?? 0} eventos</div>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3">
            <div className="text-[10px] text-[var(--text-muted)]">Ducking</div>
            <div className="mt-1 font-bold">{audioReport.duckingApplied ? "Activo" : "No"}</div>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3">
            <div className="text-[10px] text-[var(--text-muted)]">RMS Voz / Mús</div>
            <div className="mt-1 font-mono font-bold">
              {audioReport.narrationRmsDb ?? "—"} / {audioReport.musicRmsDb ?? "—"} dB
            </div>
          </div>
        </div>
      ) : (
        <p className="text-[var(--text-muted)]">Sin reporte de mezcla todavía.</p>
      )}
    </div>
  );
};
