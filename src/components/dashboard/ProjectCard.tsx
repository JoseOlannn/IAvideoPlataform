"use client";

import React from "react";
import Link from "next/link";
import type { ProjectSummary } from "@/lib/projects";
import type { QualityControlReport } from "@/types/factory";
import { STATUS_META } from "../statusConfig";

export function formatDate(iso: string): string {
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

export function formatDuration(ms: number): string | null {
  if (!Number.isFinite(ms) || ms <= 0) return null;
  const totalSec = Math.round(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return mins > 0 ? `${mins}:${String(secs).padStart(2, "0")}` : `${secs}s`;
}

export function getQcBadge(project: ProjectSummary): {
  label: string;
  tone: "ok" | "err" | "none";
} {
  const rep = project.qc_report_json as QualityControlReport | null | undefined;
  const score =
    typeof rep?.overallScore === "number" ? rep.overallScore : null;
  if (score !== null) {
    return {
      label: `QC ${score}/100`,
      tone:
        project.qc_status === "failed" || rep?.passed === false ? "err" : "ok",
    };
  }
  if (project.qc_status === "passed") return { label: "QC PASS", tone: "ok" };
  if (project.qc_status === "failed") return { label: "QC FAIL", tone: "err" };
  return { label: "Sin QC", tone: "none" };
}

type ProjectCardProps = {
  project: ProjectSummary;
  copiedSlug: string | null;
  busyId: string | null;
  onCopyFixCommand: (slug: string) => void;
  onSyncCloud: (project: ProjectSummary) => void;
  onFreeCloud: (project: ProjectSummary) => void;
  onDelete: (project: ProjectSummary) => void;
};

export const ProjectCard: React.FC<ProjectCardProps> = ({
  project,
  copiedSlug,
  busyId,
  onCopyFixCommand,
  onSyncCloud,
  onFreeCloud,
  onDelete,
}) => {
  const status = STATUS_META[project.status];
  const isCopied = copiedSlug === project.slug;
  const isBusy = busyId === project.id;
  const webBytes = Number(project.metadata_json?.web_size_bytes) || 0;
  const sizeMb = webBytes > 0 ? (webBytes / 1048576).toFixed(1) : null;
  const hasCloudMedia =
    Boolean(project.video_path && /^https?:\/\//i.test(project.video_path)) ||
    webBytes > 0;
  const durationLabel = formatDuration(
    Number(project.metadata_json?.duration_ms) || 0
  );
  const qc = getQcBadge(project);

  return (
    <article className="studio-card studio-card-interactive group flex h-full flex-col overflow-hidden rounded-2xl">
      <Link
        href={`/proyecto/${project.id}`}
        className="flex flex-1 flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-inset"
      >
        <div className="relative aspect-[4/5] w-full overflow-hidden border-b border-[var(--border-subtle)] bg-slate-950">
          {project.thumbnail_url ? (
            <>
              <img
                src={project.thumbnail_url}
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-35 blur-2xl"
              />
              <img
                src={project.thumbnail_url}
                alt={`Miniatura de ${project.title}`}
                className="relative z-10 h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
              />
            </>
          ) : (
            <div className="relative flex h-full w-full flex-col items-center justify-center gap-3 bg-[radial-gradient(circle_at_30%_25%,rgba(56,189,248,0.18),transparent_55%),radial-gradient(circle_at_80%_75%,rgba(250,204,21,0.14),transparent_50%),linear-gradient(160deg,#0f172a_0%,#020617_100%)] p-5 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/15 bg-white/5 text-slate-300">
                <svg
                  width="28"
                  height="28"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect width="18" height="14" x="3" y="5" rx="2" />
                  <path d="m10 9 5 3-5 3Z" />
                </svg>
              </div>
              <div>
                <p className="font-display text-xs font-bold uppercase tracking-wider text-slate-200">
                  {hasCloudMedia ? "Miniatura pendiente" : "Solo texto en nube"}
                </p>
                <p className="mt-1 text-[11px] text-slate-400">
                  {project.aspect_ratio ?? "9:16"} · {project.scene_count} escenas
                </p>
              </div>
            </div>
          )}

          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-20 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />

          <span
            className={`absolute top-3 left-3 z-20 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold shadow-sm backdrop-blur-md ${
              project.status === "renderizado"
                ? "border-emerald-400/30 bg-emerald-950/80 text-emerald-200"
                : project.status === "correccion"
                  ? "border-rose-400/35 bg-rose-950/80 text-rose-200"
                  : project.status === "en_revision"
                    ? "border-amber-400/35 bg-amber-950/80 text-amber-200"
                    : "border-white/15 bg-slate-950/80 text-slate-100"
            }`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${status.dotClass}`} />
            {status.label}
          </span>

          <span className="absolute top-3 right-3 z-20 rounded-md border border-white/15 bg-black/70 px-2 py-0.5 font-mono text-[10px] font-bold text-white backdrop-blur-md">
            {project.aspect_ratio ?? "9:16"}
          </span>

          <div className="absolute inset-x-3 bottom-3 z-20 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {qc.tone !== "none" ? (
                <span
                  className={`rounded-md px-2 py-0.5 text-[10px] font-black tracking-wide backdrop-blur-md ${
                    qc.tone === "ok"
                      ? "bg-emerald-500/90 text-slate-950"
                      : "bg-rose-500/90 text-white"
                  }`}
                >
                  {qc.label}
                </span>
              ) : (
                <span className="rounded-md bg-black/60 px-2 py-0.5 text-[10px] font-semibold text-slate-200 backdrop-blur-md">
                  {qc.label}
                </span>
              )}
              {typeof (project.metadata_json?.retention_report as { estimatedScore?: number } | undefined)?.estimatedScore === "number" ? (
                <span className="rounded-md bg-amber-400/90 px-1.5 py-0.5 text-[10px] font-black text-slate-950 backdrop-blur-md">
                  Est. {(project.metadata_json?.retention_report as { estimatedScore: number }).estimatedScore}
                </span>
              ) : null}
            </div>
            {durationLabel ? (
              <span className="rounded-md bg-black/75 px-2 py-0.5 font-mono text-[10px] font-bold text-white backdrop-blur-md">
                {durationLabel}
              </span>
            ) : null}
          </div>
        </div>

        <div className="flex flex-1 flex-col gap-2 p-4">
          <h3 className="font-display line-clamp-2 text-[15px] font-bold leading-snug text-[var(--text-primary)] group-hover:underline">
            {project.title}
          </h3>
          <p className="truncate font-mono text-[11px] text-[var(--text-muted)]">
            {project.slug}
          </p>

          <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-[var(--border-subtle)] pt-3 text-[11px] text-[var(--text-secondary)]">
            <span className="font-semibold text-[var(--text-primary)]">
              {project.scene_count}{" "}
              {project.scene_count === 1 ? "escena" : "escenas"}
            </span>
            {project.pending_notes_count > 0 ? (
              <span className="rounded-full bg-[var(--badge-err-bg)] px-2 py-0.5 text-[10px] font-bold text-[var(--badge-err-fg)]">
                {project.pending_notes_count}{" "}
                {project.pending_notes_count === 1 ? "nota" : "notas"}
              </span>
            ) : null}
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                hasCloudMedia
                  ? "bg-[var(--badge-ok-bg)] text-[var(--badge-ok-fg)]"
                  : "border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-muted)]"
              }`}
            >
              {sizeMb ? `Nube · ${sizeMb} MB` : "Local / texto"}
            </span>
            <span className="ml-auto text-[10px] text-[var(--text-muted)]">
              {formatDate(project.updated_at)}
            </span>
          </div>
        </div>
      </Link>

      {project.status === "correccion" ? (
        <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 pt-2.5">
          <button
            type="button"
            onClick={() => onCopyFixCommand(project.slug)}
            className="min-h-[34px] w-full rounded-xl bg-[var(--accent)] px-3 py-1.5 text-[11px] font-bold text-[var(--accent-fg)] transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--text-primary)]"
          >
            {isCopied
              ? "Comando copiado"
              : `Copiar /corregir-video ${project.slug}`}
          </button>
        </div>
      ) : null}

      <div className="flex items-center gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5">
        <Link
          href={`/proyecto/${project.id}`}
          className="inline-flex min-h-[34px] flex-1 items-center justify-center rounded-xl bg-[var(--bg-contrast)] px-3 py-1.5 text-[11px] font-bold text-[var(--bg-contrast-fg)] transition-opacity hover:opacity-90"
        >
          Abrir estudio
        </Link>
        {hasCloudMedia ? (
          <button
            type="button"
            disabled={isBusy}
            onClick={() => onFreeCloud(project)}
            title="Liberar espacio en Supabase Storage conservando guion y escenas"
            className="min-h-[34px] shrink-0 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-card)] px-2.5 py-1.5 text-[10px] font-bold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-card-hover)] disabled:opacity-45"
          >
            {isBusy ? "..." : "Liberar nube"}
          </button>
        ) : (
          <button
            type="button"
            disabled={isBusy}
            onClick={() => onSyncCloud(project)}
            title="Comprime el MP4 local a 720p y lo sube a Supabase Storage para verlo en Vercel"
            className="min-h-[34px] shrink-0 rounded-xl border border-sky-500/40 bg-sky-500/10 px-2.5 py-1.5 text-[10px] font-bold text-sky-400 transition-colors hover:bg-sky-500/20 disabled:opacity-45"
          >
            {isBusy ? "Subiendo..." : "Subir a nube"}
          </button>
        )}
        <button
          type="button"
          disabled={isBusy}
          onClick={() => onDelete(project)}
          aria-label={`Eliminar ${project.title}`}
          title="Eliminar proyecto"
          className="inline-flex min-h-[34px] w-[34px] shrink-0 items-center justify-center rounded-xl border border-rose-500/35 bg-[var(--badge-err-bg)] text-[var(--badge-err-fg)] transition-opacity hover:opacity-90 disabled:opacity-45"
        >
          <svg
            width="13"
            height="13"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M3 6h18" />
            <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
            <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
          </svg>
        </button>
      </div>
    </article>
  );
};
