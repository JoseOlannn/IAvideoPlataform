"use client";

import React from "react";
import type { ProjectRecord, ReviewNoteRecord, SceneRecord } from "@/types/video";

function formatMs(ms: number): string {
  return `${(ms / 1000).toFixed(1)}s`;
}

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("es-MX", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

type StudioNotesTabProps = {
  project: ProjectRecord;
  scenes: SceneRecord[];
  notes: ReviewNoteRecord[];
  pendingNotesCount: number;
  correctionPromptText: string;
  copiedKey: string | null;
  newNoteText: string;
  newNoteSceneOrder: string;
  addingNote: boolean;
  onCopyText: (key: string, text: string) => void;
  onNewNoteTextChange: (value: string) => void;
  onNewNoteSceneOrderChange: (value: string) => void;
  onAddNote: (e: React.FormEvent) => void;
  onToggleNoteResolved: (note: ReviewNoteRecord) => void;
};

export const StudioNotesTab: React.FC<StudioNotesTabProps> = ({
  project,
  scenes,
  notes,
  pendingNotesCount,
  correctionPromptText,
  copiedKey,
  newNoteText,
  newNoteSceneOrder,
  addingNote,
  onCopyText,
  onNewNoteTextChange,
  onNewNoteSceneOrderChange,
  onAddNote,
  onToggleNoteResolved,
}) => {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-[var(--text-primary)]">
              Notas para corregir este video
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
              <span>
                Video:{" "}
                <strong className="text-[var(--text-primary)]">
                  {project.title}
                </strong>
              </span>
              <span className="rounded border border-[var(--border-subtle)] bg-[var(--bg-card)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-primary)]">
                {project.slug}
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  pendingNotesCount > 0
                    ? "bg-[var(--badge-err-bg)] text-[var(--badge-err-fg)]"
                    : "bg-[var(--badge-ok-bg)] text-[var(--badge-ok-fg)]"
                }`}
              >
                {pendingNotesCount}{" "}
                {pendingNotesCount === 1
                  ? "nota pendiente"
                  : "notas pendientes"}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onCopyText("fix-cmd", correctionPromptText)}
            className="min-h-[38px] shrink-0 rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-bold text-[var(--accent-fg)] transition-opacity hover:opacity-90"
          >
            {copiedKey === "fix-cmd"
              ? "Orden copiada · Pégala en Antigravity"
              : "Copiar orden de corrección"}
          </button>
        </div>

        <pre className="overflow-x-auto whitespace-pre-wrap rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3 font-mono text-[11px] leading-relaxed text-[var(--text-primary)]">
          {correctionPromptText}
        </pre>

        <p className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
          1) Escribe tus notas abajo (se guardan en Supabase). 2) Pulsa{" "}
          <strong className="text-[var(--text-primary)]">
            Copiar orden de corrección
          </strong>{" "}
          y pégala en el chat de Antigravity para que la IA edite este video.
        </p>
      </div>

      <form
        onSubmit={onAddNote}
        className="flex flex-col gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Nueva nota para el agente
          </h2>
          <select
            value={newNoteSceneOrder}
            onChange={(e) => onNewNoteSceneOrderChange(e.target.value)}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
          >
            <option value="general">General (todo el video)</option>
            {scenes.map((scene) => (
              <option key={scene.scene_order} value={String(scene.scene_order)}>
                Escena #{scene.scene_order + 1} ({formatMs(scene.start_ms)})
              </option>
            ))}
          </select>
        </div>

        <textarea
          value={newNoteText}
          onChange={(e) => onNewNoteTextChange(e.target.value)}
          rows={3}
          placeholder="Ej. En la escena 2 cambia el fondo a hospital y pon al personaje sorprendido..."
          className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
        />

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={addingNote || !newNoteText.trim()}
            className="rounded-lg bg-[var(--accent)] px-4 py-1.5 text-xs font-bold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
          >
            {addingNote ? "Agregando..." : "Agregar nota"}
          </button>
        </div>
      </form>

      {notes.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--border-subtle)] py-10 text-center text-xs text-[var(--text-muted)]">
          Sin notas de revisión todavía.
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          {notes.map((note) => (
            <div
              key={note.id}
              className={`flex items-start justify-between gap-3 rounded-xl border p-3.5 ${
                note.resolved
                  ? "border-[var(--border-subtle)] bg-[var(--bg-subtle)] opacity-65"
                  : "border-rose-500/25 bg-[var(--bg-subtle)]"
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="mb-1 flex flex-wrap items-center gap-2">
                  <span className="rounded bg-[var(--bg-subtle)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)]">
                    {note.scene_order !== null
                      ? `Escena #${note.scene_order + 1}`
                      : "General"}
                  </span>
                  {note.resolved ? (
                    <span className="rounded bg-[var(--badge-ok-bg)] px-2 py-0.5 text-[10px] font-semibold text-[var(--badge-ok-fg)]">
                      Resuelta
                    </span>
                  ) : (
                    <span className="rounded bg-[var(--badge-err-bg)] px-2 py-0.5 text-[10px] font-semibold text-[var(--badge-err-fg)]">
                      Pendiente
                    </span>
                  )}
                  <span className="text-[10px] text-[var(--text-muted)]">
                    {formatDate(note.created_at)}
                  </span>
                </div>
                <p className="text-sm text-[var(--text-primary)]">{note.note}</p>
              </div>

              <button
                type="button"
                onClick={() => onToggleNoteResolved(note)}
                className="shrink-0 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-card)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:border-zinc-500"
              >
                {note.resolved ? "Reabrir" : "Resolver"}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
