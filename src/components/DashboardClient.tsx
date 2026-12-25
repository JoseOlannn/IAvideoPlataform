"use client";

import React, { useMemo, useState } from "react";
import type { ProjectSummary } from "@/lib/projects";
import type { ProjectStatus } from "@/types/video";
import { AppShell } from "./AppShell";
import { ProjectCard } from "./dashboard/ProjectCard";
import { STATUS_LIST, STATUS_META } from "./statusConfig";

type DashboardClientProps = {
  projects: ProjectSummary[];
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
  const [notice, setNotice] = useState<{
    kind: "ok" | "error";
    text: string;
  } | null>(null);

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
      setNotice({ kind: "ok", text: `Comando ${command} copiado.` });
      window.setTimeout(() => setCopiedSlug(null), 2200);
    } catch {
      setNotice({ kind: "error", text: `Copia manualmente: ${command}` });
    }
  };

  const handleSyncCloud = async (project: ProjectSummary) => {
    setBusyId(project.id);
    setNotice(null);
    try {
      const res = await fetch(`/api/projects/${project.id}/sync-cloud`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ crf: 25 }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "No se pudo subir a la nube.");
      const updated = data.project as Partial<ProjectSummary> | undefined;
      setItems((prev) =>
        prev.map((p) =>
          p.id === project.id
            ? {
                ...p,
                video_path: updated?.video_path ?? p.video_path,
                audio_path: updated?.audio_path ?? p.audio_path,
                thumbnail_url:
                  (data.sync?.thumbnailUrl as string | undefined) ??
                  p.thumbnail_url,
                metadata_json: updated?.metadata_json ?? p.metadata_json,
              }
            : p
        )
      );
      setNotice({
        kind: "ok",
        text: `"${project.title}" comprimido y subido a Supabase Storage (${data.sync?.webMb ?? "?"} MB, ${data.sync?.compressionPct ?? "?"}% menos).`,
      });
    } catch (error) {
      setNotice({
        kind: "error",
        text:
          error instanceof Error ? error.message : "Error al subir a la nube.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleFreeCloud = async (project: ProjectSummary) => {
    const ok = window.confirm(
      `¿Liberar espacio en Supabase Storage para "${project.title}"? Se borrarán los videos/audios en la nube, pero conservarás el guion y las escenas.`
    );
    if (!ok) return;
    setBusyId(project.id);
    setNotice(null);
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
      setNotice({
        kind: "ok",
        text: `Espacio liberado para "${project.title}".`,
      });
    } catch (error) {
      setNotice({
        kind: "error",
        text:
          error instanceof Error
            ? error.message
            : "Error al liberar espacio.",
      });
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
    setNotice(null);
    try {
      const res = await fetch(`/api/projects/${project.id}?mode=all`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "No se pudo eliminar.");
      setItems((prev) => prev.filter((p) => p.id !== project.id));
      setNotice({
        kind: "ok",
        text: `Video "${project.title}" eliminado.`,
      });
    } catch (error) {
      setNotice({
        kind: "error",
        text:
          error instanceof Error ? error.message : "Error al eliminar video.",
      });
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
      {notice ? (
        <div
          role="status"
          aria-live="polite"
          className={`mb-4 rounded-xl border px-4 py-2.5 text-xs font-medium ${
            notice.kind === "ok"
              ? "border-emerald-500/35 bg-[var(--badge-ok-bg)] text-[var(--badge-ok-fg)]"
              : "border-rose-500/35 bg-[var(--badge-err-bg)] text-[var(--badge-err-fg)]"
          }`}
        >
          {notice.text}
        </div>
      ) : null}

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
              Revisa miniaturas verticales, comprime y sube videos 720p a Supabase y ejecuta QC de 7 ejes sin APIs de pago.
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
                {totalCloudMb}{" "}
                <span className="text-xs font-semibold text-[var(--text-muted)]">
                  MB
                </span>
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
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar título o slug..."
                className="min-h-[38px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--border-strong)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/40"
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
                  onSyncCloud={handleSyncCloud}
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
                      <span className={`h-2.5 w-2.5 rounded-full ${meta.dotClass}`} />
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
                          onSyncCloud={handleSyncCloud}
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
