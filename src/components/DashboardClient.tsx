"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import type { ProjectSummary } from "@/lib/projects";
import type { ProjectStatus } from "@/types/video";
import { AppShell } from "./AppShell";
import { STATUS_LIST, STATUS_META } from "./statusConfig";

type DashboardClientProps = {
  projects: ProjectSummary[];
};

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

const ProjectCard: React.FC<{
  project: ProjectSummary;
  copiedSlug: string | null;
  busyId: string | null;
  onCopyFixCommand: (slug: string) => void;
  onFreeCloud: (project: ProjectSummary) => void;
  onDelete: (project: ProjectSummary) => void;
}> = ({ project, copiedSlug, busyId, onCopyFixCommand, onFreeCloud, onDelete }) => {
  const status = STATUS_META[project.status];
  const isCopied = copiedSlug === project.slug;
  const isBusy = busyId === project.id;
  const webBytes = Number(project.metadata_json?.web_size_bytes) || 0;
  const sizeMb = webBytes > 0 ? (webBytes / 1048576).toFixed(1) : null;
  const hasCloudMedia =
    Boolean(project.video_path && /^https?:\/\//i.test(project.video_path)) ||
    webBytes > 0;

  return (
    <div className="studio-card studio-card-interactive group flex flex-col overflow-hidden rounded-2xl">
      <Link
        href={`/proyecto/${project.id}`}
        className="flex flex-1 flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-inset"
      >
        <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)]">
          {project.thumbnail_url ? (
            <img
              src={project.thumbnail_url}
              alt={`Miniatura de ${project.title}`}
              className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-xs font-medium text-[var(--text-muted)]">
              Sin miniatura
            </div>
          )}
          <span
            className={`absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold backdrop-blur-sm ${
              project.status === "renderizado"
                ? "border-transparent bg-[var(--badge-ok-bg)] text-[var(--badge-ok-fg)]"
                : project.status === "correccion"
                  ? "border-transparent bg-[var(--badge-err-bg)] text-[var(--badge-err-fg)]"
                  : project.status === "en_revision"
                    ? "border-transparent bg-[var(--badge-warn-bg)] text-[var(--badge-warn-fg)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-card)]/90 text-[var(--text-primary)]"
            }`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${status.dotClass}`} />
            {status.label}
          </span>
          <span className="absolute top-2.5 right-2.5 rounded-md bg-[var(--bg-contrast)] px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wide text-[var(--bg-contrast-fg)]">
            {project.aspect_ratio ?? "9:16"} · {project.format}
          </span>
        </div>

        <div className="flex flex-1 flex-col gap-2.5 p-4">
          <div>
            <h3 className="font-display line-clamp-2 text-sm font-bold leading-snug text-[var(--text-primary)] group-hover:underline">
              {project.title}
            </h3>
            <p className="mt-1 truncate font-mono text-[11px] text-[var(--text-muted)]">
              {project.slug}
            </p>
          </div>

          <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-2.5 text-[11px] text-[var(--text-secondary)]">
            <span className="font-semibold">
              {project.scene_count} {project.scene_count === 1 ? "escena" : "escenas"}
            </span>
            {project.pending_notes_count > 0 ? (
              <span className="rounded-full bg-[var(--badge-err-bg)] px-2 py-0.5 font-bold text-[var(--badge-err-fg)]">
                {project.pending_notes_count} notas
              </span>
            ) : null}
            {project.video_path ? (
              <span className="rounded-full bg-[var(--badge-ok-bg)] px-2 py-0.5 font-bold text-[var(--badge-ok-fg)]">
                MP4
              </span>
            ) : null}
            {sizeMb ? (
              <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-0.5 font-semibold text-[var(--text-secondary)]">
                {sizeMb} MB
              </span>
            ) : null}
            <span className="ml-auto text-[10px] text-[var(--text-muted)]">
              {formatDate(project.updated_at)}
            </span>
          </div>
        </div>
      </Link>

      {project.status === "correccion" ? (
        <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5">
          <button
            type="button"
            onClick={() => onCopyFixCommand(project.slug)}
            className="min-h-[36px] w-full rounded-lg bg-[var(--accent)] px-3 py-1.5 text-[11px] font-bold text-[var(--accent-fg)] transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--text-primary)]"
          >
            {isCopied ? "Copiado al portapapeles" : `Copiar /corregir-video ${project.slug}`}
          </button>
        </div>
      ) : null}

      <div className="flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2">
        {hasCloudMedia ? (
          <button
            type="button"
            disabled={isBusy}
            onClick={() => onFreeCloud(project)}
            className="min-h-[30px] rounded-lg border border-[var(--border-strong)] bg-[var(--bg-card)] px-2.5 py-1 text-[10px] font-bold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-card-hover)] disabled:opacity-45"
          >
            {isBusy ? "..." : "Liberar nube"}
          </button>
        ) : (
          <span className="text-[10px] text-[var(--text-muted)]">Solo texto</span>
        )}
        <button
          type="button"
          disabled={isBusy}
          onClick={() => onDelete(project)}
          aria-label={`Eliminar ${project.title}`}
          className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-rose-500/35 bg-[var(--badge-err-bg)] px-2.5 py-1 text-[10px] font-bold text-[var(--badge-err-fg)] transition-opacity hover:opacity-90 disabled:opacity-45"
        >
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 6h18" />
            <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
            <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
          </svg>
          <span>{isBusy ? "..." : "Eliminar"}</span>
        </button>
      </div>
    </div>
  );
};

export const DashboardClient: React.FC<DashboardClientProps> = ({ projects }) => {
  const [items, setItems] = useState<ProjectSummary[]>(projects);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"kanban" | "tabs">("kanban");
  const [activeTab, setActiveTab] = useState<ProjectStatus | "all">("all");
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [liveMessage, setLiveMessage] = useState<string>("");

  const totalCloudMb = useMemo(() => {
    const bytes = items.reduce(
      (sum, p) => sum + (Number(p.metadata_json?.web_size_bytes) || 0),
      0
    );
    return (bytes / 1048576).toFixed(1);
  }, [items]);

  const counts = useMemo(() => {
    const map: Record<ProjectStatus, number> = {
      borrador: 0,
      en_revision: 0,
      correccion: 0,
      aprobado: 0,
      renderizado: 0,
    };
    for (const p of items) {
      map[p.status] = (map[p.status] ?? 0) + 1;
    }
    return map;
  }, [items]);

  const filteredProjects = useMemo(() => {
    if (activeTab === "all") return items;
    return items.filter((p) => p.status === activeTab);
  }, [activeTab, items]);

  const handleCopyFixCommand = async (slug: string) => {
    const command = `/corregir-video ${slug}`;
    try {
      await navigator.clipboard.writeText(command);
      setCopiedSlug(slug);
      setLiveMessage(`Comando ${command} copiado.`);
      window.setTimeout(() => setCopiedSlug(null), 2200);
    } catch {
      setLiveMessage(`Copia manualmente: ${command}`);
    }
  };

  const handleFreeCloud = async (project: ProjectSummary) => {
    const ok = window.confirm(
      `¿Liberar espacio en Supabase Storage para "${project.title}"? Se borrarán los videos/audios en la nube, pero conservarás el guion y las escenas.`
    );
    if (!ok) return;
    setBusyId(project.id);
    try {
      const res = await fetch(`/api/projects/${project.id}?mode=storage`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "No se pudo liberar espacio.");
      setItems((prev) =>
        prev.map((p) =>
          p.id === project.id
            ? {
                ...p,
                video_path: null,
                audio_path: null,
                thumbnail_url: null,
                metadata_json: {
                  ...p.metadata_json,
                  web_size_bytes: undefined,
                  audio_mix_path: undefined,
                  thumbnail_url: undefined,
                },
              }
            : p
        )
      );
      setLiveMessage(`Espacio liberado para ${project.title}.`);
    } catch (error) {
      setLiveMessage(
        error instanceof Error ? error.message : "Error al liberar espacio."
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteProject = async (project: ProjectSummary) => {
    const ok = window.confirm(
      `¿Eliminar definitivamente "${project.title}"? Se borrarán el registro, sus escenas, sus notas y sus archivos en Supabase Storage.`
    );
    if (!ok) return;
    setBusyId(project.id);
    try {
      const res = await fetch(`/api/projects/${project.id}?mode=all`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "No se pudo eliminar.");
      setItems((prev) => prev.filter((p) => p.id !== project.id));
      setLiveMessage(`Video "${project.title}" eliminado.`);
    } catch (error) {
      setLiveMessage(
        error instanceof Error ? error.message : "Error al eliminar video."
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AppShell
      rightSlot={
        <div
          role="group"
          aria-label="Modo de vista"
          className="inline-flex rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] p-1 text-xs"
        >
          <button
            type="button"
            onClick={() => setViewMode("kanban")}
            className={`min-h-[30px] rounded-lg px-2.5 py-1 font-semibold transition-colors ${
              viewMode === "kanban"
                ? "bg-[var(--bg-contrast)] text-[var(--bg-contrast-fg)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            Columnas
          </button>
          <button
            type="button"
            onClick={() => setViewMode("tabs")}
            className={`min-h-[30px] rounded-lg px-2.5 py-1 font-semibold transition-colors ${
              viewMode === "tabs"
                ? "bg-[var(--bg-contrast)] text-[var(--bg-contrast-fg)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            Pestañas
          </button>
        </div>
      }
    >
      <div aria-live="polite" className="sr-only">
        {liveMessage}
      </div>

      {/* Hero editorial compacto inspirado en las referencias */}
      <section className="studio-card mb-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl p-5 sm:p-6">
        <div>
          <span className="inline-block rounded-lg bg-[var(--accent)] px-2.5 py-1 text-[11px] font-black uppercase tracking-wider text-[var(--accent-fg)]">
            Panel de Producción
          </span>
          <h1 className="font-display mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
            Tu fábrica de videos narrativos
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {items.length} {items.length === 1 ? "video" : "videos"} en curso · Nube Supabase: <strong className="text-[var(--text-primary)]">{totalCloudMb} MB</strong> · Render y audio local con costo $0
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
          {[
            { num: "01", label: "Crea con /crear-video" },
            { num: "02", label: "Revisa MP4 o editor" },
            { num: "03", label: "Aplica notas o IA" },
            { num: "04", label: "Copia tu paquete" },
          ].map((step) => (
            <div
              key={step.num}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2"
            >
              <div className="font-display text-lg font-black leading-none text-[var(--accent)]">
                {step.num}
              </div>
              <div className="mt-1 text-[11px] font-medium text-[var(--text-secondary)]">
                {step.label}
              </div>
            </div>
          ))}
        </div>
      </section>

      {items.length === 0 ? (
        <section className="studio-card mx-auto my-12 max-w-xl rounded-3xl p-10 text-center">
          <h2 className="font-display text-xl font-bold">
            Aún no hay videos creados
          </h2>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            Ejecuta{" "}
            <code className="rounded bg-[var(--bg-subtle)] px-2 py-1 font-mono text-xs text-[var(--text-primary)]">
              /crear-video &quot;Tu tema&quot; short 9:16
            </code>{" "}
            en Antigravity.
          </p>
        </section>
      ) : viewMode === "kanban" ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {STATUS_LIST.map((statusKey) => {
            const meta = STATUS_META[statusKey];
            const columnItems = items.filter((p) => p.status === statusKey);

            return (
              <section
                key={statusKey}
                aria-label={`Columna ${meta.label}`}
                className="flex min-h-[260px] flex-col gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3"
              >
                <div className="flex items-center justify-between px-1.5 py-1">
                  <div className="flex items-center gap-2">
                    <span className={`h-2.5 w-2.5 rounded-full ${meta.dotClass}`} />
                    <h2 className="font-display text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                      {meta.label}
                    </h2>
                  </div>
                  <span className="rounded-full bg-[var(--bg-card)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--text-primary)] border border-[var(--border-subtle)]">
                    {columnItems.length}
                  </span>
                </div>

                <div className="flex flex-1 flex-col gap-3">
                  {columnItems.length === 0 ? (
                    <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-[var(--border-subtle)] px-3 py-8 text-center text-xs text-[var(--text-muted)]">
                      Sin videos
                    </div>
                  ) : (
                    columnItems.map((project) => (
                      <ProjectCard
                        key={project.id}
                        project={project}
                        copiedSlug={copiedSlug}
                        busyId={busyId}
                        onCopyFixCommand={handleCopyFixCommand}
                        onFreeCloud={handleFreeCloud}
                        onDelete={handleDeleteProject}
                      />
                    ))
                  )}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          <div role="tablist" aria-label="Filtrar por estado" className="flex flex-wrap gap-2">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "all"}
              onClick={() => setActiveTab("all")}
              className={`min-h-[38px] rounded-full border px-4 py-1.5 text-xs font-bold transition-colors ${
                activeTab === "all"
                  ? "border-[var(--border-strong)] bg-[var(--accent)] text-[var(--accent-fg)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)]"
              }`}
            >
              Todos ({items.length})
            </button>
            {STATUS_LIST.map((statusKey) => {
              const meta = STATUS_META[statusKey];
              const isSelected = activeTab === statusKey;
              return (
                <button
                  key={statusKey}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveTab(statusKey)}
                  className={`inline-flex min-h-[38px] items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-bold transition-colors ${
                    isSelected
                      ? "border-[var(--border-strong)] bg-[var(--accent)] text-[var(--accent-fg)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)]"
                  }`}
                >
                  <span className={`h-2 w-2 rounded-full ${meta.dotClass}`} />
                  {meta.label} ({counts[statusKey]})
                </button>
              );
            })}
          </div>

          {filteredProjects.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] py-14 text-center text-sm text-[var(--text-muted)]">
              No hay videos en este estado.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filteredProjects.map((project) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  copiedSlug={copiedSlug}
                  busyId={busyId}
                  onCopyFixCommand={handleCopyFixCommand}
                  onFreeCloud={handleFreeCloud}
                  onDelete={handleDeleteProject}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
};
