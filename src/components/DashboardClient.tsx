"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import type { ProjectSummary } from "@/lib/projects";
import type { QualityControlReport } from "@/types/factory";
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

function formatDuration(ms: number): string | null {
  if (!Number.isFinite(ms) || ms <= 0) return null;
  const totalSec = Math.round(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return mins > 0 ? `${mins}:${String(secs).padStart(2, "0")}` : `${secs}s`;
}

function getQcBadge(project: ProjectSummary): {
  label: string;
  tone: "ok" | "err" | "none";
} {
  const rep = project.qc_report_json as QualityControlReport | null | undefined;
  const score =
    typeof rep?.overallScore === "number" ? rep.overallScore : null;
  if (score !== null) {
    return {
      label: `QC ${score}/100`,
      tone: project.qc_status === "failed" || rep?.passed === false ? "err" : "ok",
    };
  }
  if (project.qc_status === "passed") return { label: "QC PASS", tone: "ok" };
  if (project.qc_status === "failed") return { label: "QC FAIL", tone: "err" };
  return { label: "Sin QC", tone: "none" };
}

const ProjectCard: React.FC<{
  project: ProjectSummary;
  copiedSlug: string | null;
  busyId: string | null;
  onCopyFixCommand: (slug: string) => void;
  onFreeCloud: (project: ProjectSummary) => void;
  onDelete: (project: ProjectSummary) => void;
}> = ({
  project,
  copiedSlug,
  busyId,
  onCopyFixCommand,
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
        {/* Marco vertical 4:5 para respetar miniaturas 9:16 sin recortar banner ni subtítulos */}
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

          {/* Gradiente inferior sutil para legibilidad de metadatos sobre póster */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-20 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />

          {/* Estado arriba izquierda */}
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

          {/* Formato arriba derecha */}
          <span className="absolute top-3 right-3 z-20 rounded-md border border-white/15 bg-black/70 px-2 py-0.5 font-mono text-[10px] font-bold text-white backdrop-blur-md">
            {project.aspect_ratio ?? "9:16"}
          </span>

          {/* QC y duración abajo */}
          <div className="absolute inset-x-3 bottom-3 z-20 flex items-center justify-between gap-2">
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
            {durationLabel ? (
              <span className="rounded-md bg-black/75 px-2 py-0.5 font-mono text-[10px] font-bold text-white backdrop-blur-md">
                {durationLabel}
              </span>
            ) : null}
          </div>
        </div>

        {/* Contenido textual limpio */}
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

      {/* Barra inferior clara */}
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
        ) : null}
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

export const DashboardClient: React.FC<DashboardClientProps> = ({
  projects,
}) => {
  const [items, setItems] = useState<ProjectSummary[]>(projects);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"grid" | "kanban">("grid");
  const [activeTab, setActiveTab] = useState<ProjectStatus | "all">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [liveMessage, setLiveMessage] = useState<string>("");

  const totalCloudMb = useMemo(() => {
    const bytes = items.reduce(
      (sum, p) => sum + (Number(p.metadata_json?.web_size_bytes) || 0),
      0
    );
    return (bytes / 1048576).toFixed(1);
  }, [items]);

  const qcPassedCount = useMemo(
    () => items.filter((p) => p.qc_status === "passed").length,
    [items]
  );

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
    const q = searchQuery.trim().toLowerCase();
    return items.filter((p) => {
      if (activeTab !== "all" && p.status !== activeTab) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        p.topic.toLowerCase().includes(q)
      );
    });
  }, [activeTab, items, searchQuery]);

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
            onClick={() => setViewMode("grid")}
            className={`min-h-[30px] rounded-lg px-3 py-1 font-semibold transition-colors ${
              viewMode === "grid"
                ? "bg-[var(--bg-contrast)] text-[var(--bg-contrast-fg)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            Galería
          </button>
          <button
            type="button"
            onClick={() => setViewMode("kanban")}
            className={`min-h-[30px] rounded-lg px-3 py-1 font-semibold transition-colors ${
              viewMode === "kanban"
                ? "bg-[var(--bg-contrast)] text-[var(--bg-contrast-fg)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            Columnas
          </button>
        </div>
      }
    >
      <div aria-live="polite" className="sr-only">
        {liveMessage}
      </div>

      {/* Hero compacto con KPIs claros */}
      <section className="studio-card mb-6 rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-block rounded-lg bg-[var(--accent)] px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-[var(--accent-fg)]">
              Panel de Producción
            </span>
            <h1 className="font-display mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
              Tu fábrica de videos narrativos
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Revisa miniaturas verticales, ejecuta QC de 7 ejes y gestiona tu almacenamiento en la nube sin APIs de pago.
            </p>
          </div>

          <div className="grid w-full grid-cols-2 gap-2.5 sm:w-auto sm:grid-cols-4">
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-2.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Videos
              </div>
              <div className="font-display mt-0.5 text-xl font-black text-[var(--text-primary)]">
                {items.length}
              </div>
            </div>
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-2.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Nube Free
              </div>
              <div className="font-display mt-0.5 text-xl font-black text-[var(--text-primary)]">
                {totalCloudMb} <span className="text-xs font-semibold text-[var(--text-muted)]">MB</span>
              </div>
            </div>
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-2.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                QC PASS
              </div>
              <div className="font-display mt-0.5 text-xl font-black text-emerald-500">
                {qcPassedCount}/{items.length}
              </div>
            </div>
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-2.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Costo API
              </div>
              <div className="font-display mt-0.5 text-xl font-black text-[var(--accent)]">
                $0
              </div>
            </div>
          </div>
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
      ) : viewMode === "grid" ? (
        <div className="flex flex-col gap-5">
          {/* Barra de filtros + búsqueda */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="Filtrar por estado"
              className="flex flex-wrap gap-2"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "all"}
                onClick={() => setActiveTab("all")}
                className={`min-h-[36px] rounded-full border px-3.5 py-1 text-xs font-bold transition-colors ${
                  activeTab === "all"
                    ? "border-[var(--border-strong)] bg-[var(--accent)] text-[var(--accent-fg)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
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
                    className={`inline-flex min-h-[36px] items-center gap-2 rounded-full border px-3.5 py-1 text-xs font-bold transition-colors ${
                      isSelected
                        ? "border-[var(--border-strong)] bg-[var(--accent)] text-[var(--accent-fg)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <span className={`h-2 w-2 rounded-full ${meta.dotClass}`} />
                    {meta.label} ({counts[statusKey]})
                  </button>
                );
              })}
            </div>

            <label className="relative w-full sm:w-64">
              <span className="sr-only">Buscar proyecto</span>
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--text-muted)]"
              >
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar título o slug..."
                className="min-h-[38px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] py-1.5 pr-3 pl-9 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--border-strong)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/40"
              />
            </label>
          </div>

          {filteredProjects.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] py-14 text-center text-sm text-[var(--text-muted)]">
              No hay videos que coincidan con el filtro actual.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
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
      ) : (
        <div className="overflow-x-auto pb-2">
          <div className="grid min-w-[1480px] grid-cols-5 gap-4">
            {STATUS_LIST.map((statusKey) => {
              const meta = STATUS_META[statusKey];
              const columnItems = items.filter((p) => p.status === statusKey);

              return (
                <section
                  key={statusKey}
                  aria-label={`Columna ${meta.label}`}
                  className="flex min-h-[300px] min-w-[280px] flex-col gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3"
                >
                  <div className="flex items-center justify-between px-1.5 py-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={`h-2.5 w-2.5 rounded-full ${meta.dotClass}`}
                      />
                      <h2 className="font-display text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                        {meta.label}
                      </h2>
                    </div>
                    <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--text-primary)]">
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
        </div>
      )}
    </AppShell>
  );
};
