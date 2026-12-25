"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import type { ProjectSummary } from "@/lib/projects";
import type { ThumbnailStudioState } from "@/types/video";
import { AppShell } from "./AppShell";
import { formatDate, formatDuration, getQcBadge } from "./dashboard/ProjectCard";
import { STATUS_META } from "./statusConfig";

type LibraryClientProps = {
  projects: ProjectSummary[];
};

export const LibraryClient: React.FC<LibraryClientProps> = ({ projects }) => {
  const [view, setView] = useState<"grid" | "list">("grid");
  const [query, setQuery] = useState("");
  const [filterFormat, setFilterFormat] = useState<string>("all");
  const [filterCloud, setFilterCloud] = useState<boolean>(false);
  const [filterFavorites, setFilterFavorites] = useState<boolean>(false);
  const [filterCategory, setFilterCategory] = useState<string>("all");

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const p of projects) {
      const cat = String(p.category || p.metadata_json?.category || "science");
      set.add(cat);
    }
    return ["all", ...Array.from(set).sort()];
  }, [projects]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter((p) => {
      if (q && !`${p.title} ${p.slug} ${p.topic}`.toLowerCase().includes(q)) return false;
      if (filterFormat !== "all" && p.format !== filterFormat) return false;
      if (filterCategory !== "all" && String(p.category || p.metadata_json?.category || "science") !== filterCategory) return false;
      if (filterCloud && !(Number(p.metadata_json?.web_size_bytes) > 0 || (p.video_path && /^https?:\/\//i.test(p.video_path)))) return false;
      if (filterFavorites) {
        const ts = p.metadata_json?.thumbnails as ThumbnailStudioState | undefined;
        if (!ts?.lockedFavoriteId) return false;
      }
      return true;
    });
  }, [projects, query, filterFormat, filterCategory, filterCloud, filterFavorites]);

  const totalVariants = useMemo(
    () =>
      projects.reduce((acc, p) => {
        const ts = p.metadata_json?.thumbnails as ThumbnailStudioState | undefined;
        return acc + (Array.isArray(ts?.variants) ? ts.variants.length : p.thumbnail_url ? 1 : 0);
      }, 0),
    [projects]
  );

  return (
    <AppShell>
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-black tracking-tight text-[var(--text-primary)]">
              Biblioteca Audiovisual
            </h1>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              {projects.length} proyectos · {totalVariants} portadas registradas · Filtra videos, formatos y favoritos.
            </p>
          </div>
          <div className="flex items-center gap-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] p-1 text-xs">
            <button
              type="button"
              onClick={() => setView("grid")}
              className={`rounded-lg px-3 py-1.5 font-semibold ${
                view === "grid"
                  ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                  : "text-[var(--text-secondary)]"
              }`}
            >
              Cuadrícula
            </button>
            <button
              type="button"
              onClick={() => setView("list")}
              className={`rounded-lg px-3 py-1.5 font-semibold ${
                view === "list"
                  ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                  : "text-[var(--text-secondary)]"
              }`}
            >
              Lista
            </button>
          </div>
        </div>

        <div className="studio-card flex flex-wrap items-center gap-3 rounded-2xl p-4">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar título, tema o slug..."
            className="min-w-[220px] flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--text-primary)]"
          />
          <select
            value={filterFormat}
            onChange={(e) => setFilterFormat(e.target.value)}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--text-primary)]"
          >
            <option value="all">Todos los formatos</option>
            <option value="short">Shorts</option>
            <option value="long">Largos / Historias / Doc</option>
          </select>
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--text-primary)]"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat === "all" ? "Todas las categorías" : cat}
              </option>
            ))}
          </select>
          <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
            <input
              type="checkbox"
              checked={filterCloud}
              onChange={(e) => setFilterCloud(e.target.checked)}
            />
            En nube
          </label>
          <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
            <input
              type="checkbox"
              checked={filterFavorites}
              onChange={(e) => setFilterFavorites(e.target.checked)}
            />
            Con portada favorita
          </label>
        </div>

        {filtered.length === 0 ? (
          <div className="studio-card rounded-2xl p-10 text-center text-sm text-[var(--text-muted)]">
            No hay elementos que coincidan con tus filtros.
          </div>
        ) : view === "grid" ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filtered.map((p) => {
              const qc = getQcBadge(p);
              const dur = formatDuration(Number(p.metadata_json?.duration_ms) || 0);
              const ret = p.metadata_json?.retention_report as { estimatedScore?: number } | undefined;
              const ts = p.metadata_json?.thumbnails as ThumbnailStudioState | undefined;
              return (
                <Link
                  key={p.id}
                  href={`/proyecto/${p.id}`}
                  className="studio-card studio-card-interactive flex flex-col overflow-hidden rounded-2xl"
                >
                  <div className="relative aspect-[4/5] bg-slate-950">
                    {p.thumbnail_url ? (
                      <img
                        src={p.thumbnail_url}
                        alt={p.title}
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xs text-slate-400">
                        Sin portada
                      </div>
                    )}
                    <span className="absolute top-2.5 right-2.5 rounded-md bg-black/75 px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                      {dur ?? p.format}
                    </span>
                    {ts?.lockedFavoriteId ? (
                      <span className="absolute top-2.5 left-2.5 rounded-md bg-amber-400 px-2 py-0.5 text-[10px] font-black text-slate-950">
                        Favorita
                      </span>
                    ) : null}
                  </div>
                  <div className="flex flex-col gap-1.5 p-3.5">
                    <div className="line-clamp-2 text-sm font-bold text-[var(--text-primary)]">
                      {p.title}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-semibold">
                      <span className="rounded bg-[var(--bg-subtle)] px-2 py-0.5 text-[var(--text-secondary)]">
                        {String(p.category || p.metadata_json?.category || "science")}
                      </span>
                      <span className="rounded bg-[var(--bg-subtle)] px-2 py-0.5 text-[var(--text-secondary)]">
                        {qc.label}
                      </span>
                      {typeof ret?.estimatedScore === "number" ? (
                        <span className="rounded bg-amber-500/15 px-2 py-0.5 text-amber-300">
                          Ret. est. {ret.estimatedScore}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="studio-card overflow-x-auto rounded-2xl">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                <tr>
                  <th className="px-4 py-3">Proyecto</th>
                  <th className="px-3 py-3">Categoría</th>
                  <th className="px-3 py-3">Estado</th>
                  <th className="px-3 py-3">Duración</th>
                  <th className="px-3 py-3">QC</th>
                  <th className="px-3 py-3">Actualizado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {filtered.map((p) => {
                  const qc = getQcBadge(p);
                  return (
                    <tr key={p.id} className="hover:bg-[var(--bg-subtle)]/60">
                      <td className="px-4 py-3">
                        <Link href={`/proyecto/${p.id}`} className="font-bold text-[var(--text-primary)] hover:underline">
                          {p.title}
                        </Link>
                        <div className="font-mono text-[10px] text-[var(--text-muted)]">{p.slug}</div>
                      </td>
                      <td className="px-3 py-3 text-[var(--text-secondary)]">
                        {String(p.category || p.metadata_json?.category || "science")}
                      </td>
                      <td className="px-3 py-3">{STATUS_META[p.status]?.label || p.status}</td>
                      <td className="px-3 py-3 font-mono">
                        {formatDuration(Number(p.metadata_json?.duration_ms) || 0) ?? "—"}
                      </td>
                      <td className="px-3 py-3 font-semibold">{qc.label}</td>
                      <td className="px-3 py-3 text-[var(--text-muted)]">{formatDate(p.updated_at)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppShell>
  );
};
