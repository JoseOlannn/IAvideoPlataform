"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import type { ProjectSummary } from "@/lib/projects";
import type { ProjectStatus } from "@/types/video";
import { AppNav } from "./AppNav";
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

const ProjectCard: React.FC<{ project: ProjectSummary }> = ({ project }) => {
  const status = STATUS_META[project.status];

  return (
    <Link
      href={`/proyecto/${project.id}`}
      className="group flex flex-col gap-3 rounded-xl border border-zinc-800/90 bg-zinc-900/75 p-4 transition-colors hover:border-zinc-600 hover:bg-zinc-900"
    >
      <div className="flex items-start justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium ${status.badgeClass}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${status.dotClass}`} />
          {status.label}
        </span>
        <span className="rounded border border-zinc-700/80 bg-zinc-800 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-zinc-300">
          {project.format}
        </span>
      </div>

      <div>
        <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-zinc-100 group-hover:text-amber-300">
          {project.title}
        </h3>
        <p className="mt-1 truncate font-mono text-[11px] text-zinc-500">
          {project.slug}
        </p>
      </div>

      <p className="line-clamp-2 text-xs leading-relaxed text-zinc-400">
        {project.topic}
      </p>

      <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-zinc-800/80 pt-3 text-[11px] text-zinc-400">
        <span>{project.scene_count} escenas</span>
        {project.pending_notes_count > 0 ? (
          <span className="rounded-full bg-rose-500/15 px-2 py-0.5 font-medium text-rose-300">
            {project.pending_notes_count} notas
          </span>
        ) : null}
        {project.video_path ? (
          <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 font-medium text-emerald-300">
            MP4 listo
          </span>
        ) : null}
        <span className="ml-auto text-[10px] text-zinc-500">
          {formatDate(project.updated_at)}
        </span>
      </div>
    </Link>
  );
};

export const DashboardClient: React.FC<DashboardClientProps> = ({ projects }) => {
  const [viewMode, setViewMode] = useState<"kanban" | "tabs">("kanban");
  const [activeTab, setActiveTab] = useState<ProjectStatus | "all">("all");

  const counts = useMemo(() => {
    const map: Record<ProjectStatus, number> = {
      borrador: 0,
      en_revision: 0,
      correccion: 0,
      aprobado: 0,
      renderizado: 0,
    };
    for (const p of projects) {
      map[p.status] = (map[p.status] ?? 0) + 1;
    }
    return map;
  }, [projects]);

  const filteredProjects = useMemo(() => {
    if (activeTab === "all") return projects;
    return projects.filter((p) => p.status === activeTab);
  }, [activeTab, projects]);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <header className="sticky top-0 z-20 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-400 text-sm font-black text-zinc-950">
              IA
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-zinc-100">
                IAvideo Studio
              </h1>
              <p className="text-xs text-zinc-400">
                Costo $0 · Next.js + Remotion + Supabase + edge-tts
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <AppNav />
            <span className="rounded-full border border-zinc-800 bg-zinc-900 px-3 py-1 text-xs font-medium text-zinc-300">
              {projects.length}{" "}
              {projects.length === 1 ? "proyecto" : "proyectos"}
            </span>
            <div className="inline-flex rounded-lg border border-zinc-800 bg-zinc-900 p-1 text-xs">
              <button
                type="button"
                onClick={() => setViewMode("kanban")}
                className={`rounded-md px-3 py-1.5 font-medium transition-colors ${
                  viewMode === "kanban"
                    ? "bg-zinc-100 text-zinc-950"
                    : "text-zinc-400 hover:text-zinc-100"
                }`}
              >
                Columnas
              </button>
              <button
                type="button"
                onClick={() => setViewMode("tabs")}
                className={`rounded-md px-3 py-1.5 font-medium transition-colors ${
                  viewMode === "tabs"
                    ? "bg-zinc-100 text-zinc-950"
                    : "text-zinc-400 hover:text-zinc-100"
                }`}
              >
                Pestañas
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1600px] px-6 py-6">
        {projects.length === 0 ? (
          <section className="mx-auto my-16 max-w-xl rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/40 p-10 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-amber-400/10 text-amber-300 font-bold">
              0
            </div>
            <h2 className="text-xl font-semibold text-zinc-100">
              Aún no hay videos en Supabase
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-zinc-400">
              Cuando termines la Fase 4 podrás crear videos completos con{" "}
              <code className="rounded bg-zinc-800 px-1.5 py-0.5 text-zinc-200">
                /crear-video &quot;tema&quot; short
              </code>{" "}
              o insertar uno de prueba usando{" "}
              <code className="rounded bg-zinc-800 px-1.5 py-0.5 text-zinc-200">
                scripts/db_helper.mjs
              </code>
              .
            </p>
          </section>
        ) : viewMode === "kanban" ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {STATUS_LIST.map((statusKey) => {
              const meta = STATUS_META[statusKey];
              const columnItems = projects.filter((p) => p.status === statusKey);

              return (
                <section
                  key={statusKey}
                  className={`flex min-h-[420px] flex-col gap-3 rounded-2xl border bg-zinc-900/35 p-3 ${meta.columnBorderClass}`}
                >
                  <div className="flex items-center justify-between px-1 py-1">
                    <div className="flex items-center gap-2">
                      <span className={`h-2 w-2 rounded-full ${meta.dotClass}`} />
                      <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-200">
                        {meta.label}
                      </h2>
                    </div>
                    <span className="rounded-full bg-zinc-800 px-2 py-0.5 text-[11px] font-semibold text-zinc-300">
                      {columnItems.length}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col gap-3">
                    {columnItems.length === 0 ? (
                      <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-zinc-800/80 px-3 py-8 text-center text-xs text-zinc-600">
                        Sin proyectos
                      </div>
                    ) : (
                      columnItems.map((project) => (
                        <ProjectCard key={project.id} project={project} />
                      ))
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setActiveTab("all")}
                className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  activeTab === "all"
                    ? "border-zinc-100 bg-zinc-100 text-zinc-950"
                    : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-600"
                }`}
              >
                Todos
                <span className="opacity-70">{projects.length}</span>
              </button>
              {STATUS_LIST.map((statusKey) => {
                const meta = STATUS_META[statusKey];
                const isSelected = activeTab === statusKey;
                return (
                  <button
                    key={statusKey}
                    type="button"
                    onClick={() => setActiveTab(statusKey)}
                    className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                      isSelected
                        ? "border-amber-400 bg-amber-400/15 text-amber-200"
                        : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-600"
                    }`}
                  >
                    <span className={`h-2 w-2 rounded-full ${meta.dotClass}`} />
                    {meta.label}
                    <span className="opacity-70">{counts[statusKey]}</span>
                  </button>
                );
              })}
            </div>

            {filteredProjects.length === 0 ? (
              <div className="rounded-xl border border-dashed border-zinc-800 py-14 text-center text-sm text-zinc-500">
                No hay proyectos en este estado.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {filteredProjects.map((project) => (
                  <ProjectCard key={project.id} project={project} />
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
};
