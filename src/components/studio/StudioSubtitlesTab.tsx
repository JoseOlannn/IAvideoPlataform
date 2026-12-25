"use client";

import React, { useMemo } from "react";
import { checkSpanishOrthography } from "@/lib/validation/orthography.mjs";
import type { SubtitleStyle, WordTimestamp } from "@/types/video";

type StudioSubtitlesTabProps = {
  subtitleStyle: SubtitleStyle;
  onChangeStyle: (style: SubtitleStyle) => void;
  captions: WordTimestamp[];
  onSeekToMs: (ms: number) => void;
};

const PRESETS: { id: SubtitleStyle; label: string; desc: string }[] = [
  { id: "viral_yellow", label: "Viral amarillo", desc: "Píldora amarilla alto impacto para TikTok/Shorts" },
  { id: "cinematic_glow", label: "Cinemático glow", desc: "Brillo cálido sutil para historias y ciencia épica" },
  { id: "neon_cyan", label: "Neón cian", desc: "Estética científica, física e inteligencia artificial" },
  { id: "editorial_clean", label: "Editorial limpio", desc: "Estilo documental sobrio de máxima legibilidad" },
  { id: "minimalist", label: "Minimalista", desc: "Línea inferior fina sin caja de fondo" },
  { id: "podcast", label: "Podcast", desc: "Bloque oscuro redondeado con acento cálido" },
  { id: "kinetic", label: "Kinetic typography", desc: "Énfasis rojo de alto impacto para ganchos" },
];

export const StudioSubtitlesTab: React.FC<StudioSubtitlesTabProps> = ({
  subtitleStyle,
  onChangeStyle,
  captions,
  onSeekToMs,
}) => {
  const fullText = useMemo(() => captions.map((c) => c.word).join(" "), [captions]);
  const ortho = useMemo(() => checkSpanishOrthography(fullText), [fullText]);

  return (
    <div className="flex flex-col gap-4 text-xs">
      <div>
        <h2 className="text-sm font-bold text-[var(--text-primary)]">
          Subtítulos y Tipografía (7 presets · {captions.length} palabras)
        </h2>
        <p className="text-xs text-[var(--text-muted)]">
          Sincronización palabra por palabra sin partir palabras largas y con revisión ortográfica en español.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => onChangeStyle(p.id)}
            className={`rounded-xl border p-3 text-left transition-colors ${
              subtitleStyle === p.id
                ? "border-[var(--accent)] bg-[var(--accent)]/10"
                : "border-[var(--border-subtle)] bg-[var(--bg-subtle)] hover:border-[var(--border-strong)]"
            }`}
          >
            <div className="font-bold text-[var(--text-primary)]">{p.label}</div>
            <div className="text-[11px] text-[var(--text-muted)]">{p.desc}</div>
          </button>
        ))}
      </div>

      <div
        className={`rounded-xl border p-3 text-[11px] ${
          ortho.valid
            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
            : "border-amber-500/40 bg-amber-500/10 text-amber-200"
        }`}
      >
        {ortho.valid
          ? "Ortografía y signos en español: sin alertas detectadas."
          : `Alertas ortográficas (${ortho.issues.length}): ${ortho.issues[0]?.suggestion}`}
      </div>

      <div className="max-h-56 overflow-y-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3">
        {captions.length === 0 ? (
          <span className="text-[var(--text-muted)]">No hay timestamps cargados.</span>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {captions.slice(0, 180).map((w, i) => (
              <button
                key={`${w.startMs}-${i}`}
                type="button"
                onClick={() => onSeekToMs(w.startMs)}
                title={`${(w.startMs / 1000).toFixed(2)}s`}
                className="rounded bg-[var(--bg-card)] px-2 py-1 font-medium text-[var(--text-secondary)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)]"
              >
                {w.word}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
