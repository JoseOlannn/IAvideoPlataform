"use client";

import React, { useState } from "react";
import { AppShell } from "./AppShell";
import { CostsTelemetryPanel } from "./CostsTelemetryPanel";
import { GrowthMonetizationPanel } from "./growth/GrowthMonetizationPanel";

type AnalyticsSummary = {
  videosProduced: number;
  renderedProjects: number;
  totalRenderJobs: number;
  renderSuccessRate: number | null;
  publicationStatusCounts: Record<string, number>;
  totals: {
    views: number;
    likes: number;
    comments: number;
    shares: number;
    watchTimeSeconds: number;
    avgWatchTimeSeconds?: number | null;
    avgCompletionRatePct?: number | null;
    engagementRatePct?: number | null;
    followersGained: number;
    avgRetentionPct: number | null;
    snapshotCount: number;
  };
  financials: {
    totalProductionCostUsd: number;
    actualRevenueUsd: number | null;
    estimatedRevenueUsd: number | null;
  };
  byCategory: { key: string; videos: number; views: number; likes: number; comments: number; shares: number }[];
  byFormat: { key: string; videos: number; views: number; likes: number; comments: number; shares: number }[];
  calendar: { id: string; project_id: string; platform: string; title: string; status: string; date: string }[];
};

type AnalyticsClientProps = {
  initialSummary: AnalyticsSummary;
  projects: { id: string; title: string; slug: string }[];
  migrationRequired: boolean;
};

export const AnalyticsClient: React.FC<AnalyticsClientProps> = ({
  initialSummary,
  projects,
  migrationRequired,
}) => {
  const [summary, setSummary] = useState<AnalyticsSummary>(initialSummary);
  const [projectId, setProjectId] = useState(projects[0]?.id ?? "");
  const [platform, setPlatform] = useState("youtube");
  const [views, setViews] = useState("0");
  const [likes, setLikes] = useState("0");
  const [actualRev, setActualRev] = useState("");
  const [estRev, setEstRev] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const handleLogSnapshot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectId) return;
    setNotice(null);
    const res = await fetch("/api/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        project_id: projectId,
        platform,
        views: Number(views) || 0,
        likes: Number(likes) || 0,
        actual_revenue_usd: actualRev !== "" ? Number(actualRev) : null,
        estimated_revenue_usd: estRev !== "" ? Number(estRev) : null,
        source: "manual_verified",
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setNotice(data.error ?? "No se pudo guardar el registro.");
      return;
    }
    const fresh = await fetch("/api/analytics", { cache: "no-store" });
    if (fresh.ok) {
      const json = await fresh.json();
      setSummary(json.summary);
    }
    setNotice("Snapshot verificado guardado.");
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="studio-card flex flex-wrap items-end justify-between gap-4 rounded-3xl p-5">
          <div>
            <span className="inline-block rounded-lg bg-[var(--accent)] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-[var(--accent-fg)]">
              Métricas Reales
            </span>
            <h1 className="font-display mt-1.5 text-2xl font-bold">
              Analítica y monetización
            </h1>
            <p className="text-xs text-[var(--text-secondary)]">
              Datos reales verificados · Ingresos reales separados de estimaciones
            </p>
          </div>
        </div>
        <GrowthMonetizationPanel />
        {migrationRequired ? (
          <div className="rounded-xl border border-[var(--accent)] bg-amber-500/10 p-4 text-xs text-[var(--accent)]">
            Para registrar métricas históricas y costos en Supabase, aplica{" "}
            <code className="rounded bg-[var(--bg-card)] px-1.5 py-0.5">
              supabase/migrations/002_content_factory.sql
            </code>
            . Los conteos de proyectos y renders ya se leen de las tablas actuales.
          </div>
        ) : null}

        {notice ? (
          <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-card)] px-4 py-2.5 text-xs text-[var(--text-primary)]">
            {notice}
          </div>
        ) : null}

        <section className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
            <p className="text-xs text-[var(--text-secondary)]">Videos producidos</p>
            <p className="mt-1 text-2xl font-bold">{summary.videosProduced}</p>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
            <p className="text-xs text-[var(--text-secondary)]">Renderizados OK</p>
            <p className="mt-1 text-2xl font-bold">{summary.renderedProjects}</p>
            <p className="text-[11px] text-[var(--text-muted)]">
              Tasa de éxito: {summary.renderSuccessRate !== null ? `${summary.renderSuccessRate}%` : "Sin renders"}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
            <p className="text-xs text-[var(--text-secondary)]">Vistas verificadas</p>
            <p className="mt-1 text-2xl font-bold">{summary.totals.views.toLocaleString("es-MX")}</p>
            <p className="text-[11px] text-[var(--text-muted)]">{summary.totals.snapshotCount} snapshots</p>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
            <p className="text-xs text-[var(--text-secondary)]">Retención / Interacción</p>
            <p className="mt-1 text-2xl font-bold">
              {summary.totals.avgRetentionPct !== null ? `${summary.totals.avgRetentionPct}%` : "—"}
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">
              Tiempo prom.: {summary.totals.avgWatchTimeSeconds !== null ? `${summary.totals.avgWatchTimeSeconds}s` : "—"} · Eng.: {summary.totals.engagementRatePct !== null ? `${summary.totals.engagementRatePct}%` : "—"}
            </p>
          </div>
        </section>

        {/* Costo vs Ingresos Reales vs Estimados */}
        <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
            <p className="text-xs text-[var(--text-secondary)]">Costo total de producción</p>
            <p className="mt-1 text-xl font-bold text-emerald-300">
              ${summary.financials.totalProductionCostUsd.toFixed(2)} USD
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">Flujo local edge-tts + Remotion = $0</p>
          </div>
          <div className="rounded-xl border border-emerald-500/25 bg-[var(--bg-card)] p-4">
            <p className="text-xs text-emerald-300">Ingresos REALES confirmados</p>
            <p className="mt-1 text-xl font-bold">
              {summary.financials.actualRevenueUsd !== null
                ? `$${summary.financials.actualRevenueUsd.toFixed(2)} USD`
                : "Sin datos reales"}
            </p>
          </div>
          <div className="rounded-xl border border-amber-500/25 bg-[var(--bg-card)] p-4">
            <p className="text-xs text-[var(--accent)]">Ingresos ESTIMADOS (no confirmados)</p>
            <p className="mt-1 text-xl font-bold">
              {summary.financials.estimatedRevenueUsd !== null
                ? `$${summary.financials.estimatedRevenueUsd.toFixed(2)} USD`
                : "Sin estimaciones"}
            </p>
          </div>
        </section>

        {/* Comparativa por categoría y formato */}
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
            <h2 className="mb-3 text-sm font-semibold">Rendimiento por categoría</h2>
            {summary.byCategory.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">Sin datos aún.</p>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="text-[var(--text-muted)]">
                  <tr>
                    <th className="py-1">Categoría</th>
                    <th className="py-1">Videos</th>
                    <th className="py-1">Vistas</th>
                    <th className="py-1">Likes</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.byCategory.map((row) => (
                    <tr key={row.key} className="border-t border-[var(--border-subtle)]">
                      <td className="py-1.5">{row.key}</td>
                      <td className="py-1.5">{row.videos}</td>
                      <td className="py-1.5">{row.views}</td>
                      <td className="py-1.5">{row.likes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
            <h2 className="mb-3 text-sm font-semibold">Rendimiento por formato</h2>
            {summary.byFormat.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">Sin datos aún.</p>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="text-[var(--text-muted)]">
                  <tr>
                    <th className="py-1">Formato</th>
                    <th className="py-1">Videos</th>
                    <th className="py-1">Vistas</th>
                    <th className="py-1">Likes</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.byFormat.map((row) => (
                    <tr key={row.key} className="border-t border-[var(--border-subtle)]">
                      <td className="py-1.5 font-mono">{row.key}</td>
                      <td className="py-1.5">{row.videos}</td>
                      <td className="py-1.5">{row.views}</td>
                      <td className="py-1.5">{row.likes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>

        {/* Calendario semanal de contenido */}
        <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
          <h2 className="mb-3 text-sm font-semibold">Calendario semanal de contenido</h2>
          {summary.calendar.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">
              Aún no hay publicaciones programadas ni publicadas. Encola entregas en /publicacion para poblar el calendario.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {summary.calendar.map((item) => {
                const dt = new Date(item.date);
                const weekLabel = Number.isNaN(dt.getTime())
                  ? item.date
                  : dt.toLocaleDateString("es-MX", {
                      weekday: "short",
                      day: "2-digit",
                      month: "short",
                    });
                return (
                  <div
                    key={item.id}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 text-xs"
                  >
                    <div className="flex items-center justify-between text-[10px] text-[var(--text-secondary)]">
                      <span className="font-semibold uppercase text-[var(--accent)]">
                        {item.platform}
                      </span>
                      <span>{weekLabel}</span>
                    </div>
                    <p className="mt-1 line-clamp-2 font-medium text-[var(--text-primary)]">
                      {item.title}
                    </p>
                    <span className="mt-1 inline-block text-[10px] text-[var(--text-muted)]">
                      {item.status}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Registrar snapshot verificado manualmente */}
        <form
          onSubmit={handleLogSnapshot}
          className="grid grid-cols-2 gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 md:grid-cols-6"
        >
          <select
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-2 text-xs"
          >
            <option value="">Proyecto...</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
          <select
            value={platform}
            onChange={(e) => setPlatform(e.target.value)}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-2 text-xs"
          >
            <option value="youtube">YouTube</option>
            <option value="tiktok">TikTok</option>
            <option value="instagram">Instagram</option>
            <option value="facebook">Facebook</option>
          </select>
          <input
            type="number"
            min={0}
            value={views}
            onChange={(e) => setViews(e.target.value)}
            placeholder="Vistas"
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-2 text-xs"
          />
          <input
            type="number"
            min={0}
            value={likes}
            onChange={(e) => setLikes(e.target.value)}
            placeholder="Likes"
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-2 text-xs"
          />
          <div className="flex gap-1.5">
            <input
              type="number"
              step="0.01"
              value={actualRev}
              onChange={(e) => setActualRev(e.target.value)}
              placeholder="Real $"
              className="w-1/2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-2 text-xs"
            />
            <input
              type="number"
              step="0.01"
              value={estRev}
              onChange={(e) => setEstRev(e.target.value)}
              placeholder="Est. $"
              className="w-1/2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-2 text-xs"
            />
          </div>
          <button
            type="submit"
            disabled={!projectId}
            className="rounded-lg bg-[var(--accent)] px-3 py-2 text-xs font-bold text-[var(--accent-fg)] disabled:opacity-50"
          >
            Registrar métrica
          </button>
        </form>

        <CostsTelemetryPanel />
      </div>
    </AppShell>
  );
};
