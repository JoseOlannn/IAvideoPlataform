"use client";

import React from "react";
import type { ProjectRecord } from "@/types/video";

type StudioScriptTabProps = {
  project: ProjectRecord;
  scriptDraft: string;
  onScriptChange: (value: string) => void;
  savingScript: boolean;
  onSaveScript: () => void;
};

export const StudioScriptTab: React.FC<StudioScriptTabProps> = ({
  project,
  scriptDraft,
  onScriptChange,
  savingScript,
  onSaveScript,
}) => {
  const scriptWordCount = scriptDraft.trim()
    ? scriptDraft.trim().split(/\s+/).length
    : 0;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Guion de narración
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            {scriptWordCount} palabras · Tema: {project.topic}
          </p>
        </div>
        <button
          type="button"
          disabled={savingScript}
          onClick={onSaveScript}
          className="rounded-lg bg-[var(--bg-contrast)] px-3.5 py-1.5 text-xs font-semibold text-[var(--bg-contrast-fg)] hover:opacity-90 disabled:opacity-50"
        >
          {savingScript ? "Guardando..." : "Guardar guion"}
        </button>
      </div>

      <textarea
        value={scriptDraft}
        onChange={(e) => onScriptChange(e.target.value)}
        rows={12}
        className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4 text-sm leading-relaxed text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
        placeholder="Escribe o edita el guion aquí..."
      />

      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4">
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
          Metadatos y archivos
        </h3>
        <dl className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
          <div>
            <dt className="text-[var(--text-muted)]">Título para redes</dt>
            <dd className="text-[var(--text-primary)]">
              {project.metadata_json?.social_title ?? "—"}
            </dd>
          </div>
          <div>
            <dt className="text-[var(--text-muted)]">Voz</dt>
            <dd className="font-mono text-[var(--text-primary)]">
              {project.metadata_json?.voice ?? "es-MX-JorgeNeural"}
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-[var(--text-muted)]">Descripción</dt>
            <dd className="text-[var(--text-secondary)]">
              {project.metadata_json?.social_description ?? "—"}
            </dd>
          </div>
          <div>
            <dt className="text-[var(--text-muted)]">Audio</dt>
            <dd className="truncate font-mono text-[var(--text-secondary)]">
              {project.audio_path ?? "—"}
            </dd>
          </div>
          <div>
            <dt className="text-[var(--text-muted)]">Subtítulos</dt>
            <dd className="truncate font-mono text-[var(--text-secondary)]">
              {project.captions_path ?? "—"}
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
};
