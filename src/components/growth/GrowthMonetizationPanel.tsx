"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";

type PlatformProgress = {
  ytSubs: number;
  ytShortsViews90d: number;
  ytWatchHours: number;
  ttFollowers: number;
  ttViews30d: number;
  fbFollowers: number;
  fbMinutes: number;
  igFollowers: number;
};

const DEFAULT_PROGRESS: PlatformProgress = {
  ytSubs: 3,
  ytShortsViews90d: 418,
  ytWatchHours: 0,
  ttFollowers: 0,
  ttViews30d: 0,
  fbFollowers: 0,
  fbMinutes: 0,
  igFollowers: 0,
};

const WEEKLY_PLAN = [
  { day: "Lun", label: "Corto rápido", duration: "40s", type: "short", focus: "Alcance YouTube Shorts / Reels" },
  { day: "Mar", label: "TikTok +1 min", duration: "95s", type: "short-extendido", focus: "Elegible para pago TikTok (>60s)" },
  { day: "Mié", label: "Corto rápido", duration: "40s", type: "short", focus: "Retención y ganchos rápidos" },
  { day: "Jue", label: "TikTok +1 min", duration: "95s", type: "short-extendido", focus: "Historia o ciencia extendida" },
  { day: "Vie", label: "Corto rápido", duration: "40s", type: "short", focus: "Tema viral / curiosidad" },
  { day: "Sáb", label: "TikTok +1 min", duration: "95s", type: "short-extendido", focus: "Mayor tiempo de vista semanal" },
  { day: "Dom", label: "Corto rápido", duration: "40s", type: "short", focus: "Cierre de semana sin romper racha" },
] as const;

const STORAGE_KEY_PROGRESS = "iavideo_growth_progress_v1";
const STORAGE_KEY_STREAK = "iavideo_daily_streak_v1";

function pct(val: number, goal: number): number {
  if (goal <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((val / goal) * 100)));
}

export const GrowthMonetizationPanel: React.FC = () => {
  const [progress, setProgress] = useState<PlatformProgress>(DEFAULT_PROGRESS);
  const [doneDays, setDoneDays] = useState<Record<string, boolean>>({});
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    try {
      const rawP = window.localStorage.getItem(STORAGE_KEY_PROGRESS);
      if (rawP) setProgress({ ...DEFAULT_PROGRESS, ...JSON.parse(rawP) });
      const rawD = window.localStorage.getItem(STORAGE_KEY_STREAK);
      if (rawD) setDoneDays(JSON.parse(rawD));
    } catch {
      // ignore storage read errors
    }
  }, []);

  const saveProgress = (next: PlatformProgress) => {
    setProgress(next);
    try {
      window.localStorage.setItem(STORAGE_KEY_PROGRESS, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const toggleDay = (day: string) => {
    const next = { ...doneDays, [day]: !doneDays[day] };
    setDoneDays(next);
    try {
      window.localStorage.setItem(STORAGE_KEY_STREAK, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const completedCount = WEEKLY_PLAN.filter((d) => doneDays[d.day]).length;

  return (
    <section className="studio-card flex flex-col gap-5 rounded-3xl p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="inline-block rounded-lg bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-emerald-300">
            Etapa actual: Crecer (1 video/día)
          </span>
          <h2 className="font-display mt-1.5 text-lg font-bold text-[var(--text-primary)]">
            Plan diario y metas de monetización
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Primero la audiencia, el cobro viene después. Mezcla cortos de 40s con videos de 95s+ pensados para TikTok.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditing((v) => !v)}
          className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)]"
        >
          {editing ? "Cerrar edición" : "Actualizar mis números reales"}
        </button>
      </div>

      {editing ? (
        <div className="grid grid-cols-2 gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4 text-xs sm:grid-cols-4">
          <label className="flex flex-col gap-1">
            <span className="text-[var(--text-muted)]">YouTube subs</span>
            <input
              type="number"
              min={0}
              value={progress.ytSubs}
              onChange={(e) => saveProgress({ ...progress, ytSubs: Number(e.target.value) || 0 })}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5 font-mono"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[var(--text-muted)]">YT vistas Shorts (90d)</span>
            <input
              type="number"
              min={0}
              value={progress.ytShortsViews90d}
              onChange={(e) => saveProgress({ ...progress, ytShortsViews90d: Number(e.target.value) || 0 })}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5 font-mono"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[var(--text-muted)]">YT horas largos</span>
            <input
              type="number"
              min={0}
              value={progress.ytWatchHours}
              onChange={(e) => saveProgress({ ...progress, ytWatchHours: Number(e.target.value) || 0 })}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5 font-mono"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[var(--text-muted)]">TikTok seguidores</span>
            <input
              type="number"
              min={0}
              value={progress.ttFollowers}
              onChange={(e) => saveProgress({ ...progress, ttFollowers: Number(e.target.value) || 0 })}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5 font-mono"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[var(--text-muted)]">TikTok vistas (30d)</span>
            <input
              type="number"
              min={0}
              value={progress.ttViews30d}
              onChange={(e) => saveProgress({ ...progress, ttViews30d: Number(e.target.value) || 0 })}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5 font-mono"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[var(--text-muted)]">Facebook seguidores</span>
            <input
              type="number"
              min={0}
              value={progress.fbFollowers}
              onChange={(e) => saveProgress({ ...progress, fbFollowers: Number(e.target.value) || 0 })}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5 font-mono"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[var(--text-muted)]">FB minutos reproducidos</span>
            <input
              type="number"
              min={0}
              value={progress.fbMinutes}
              onChange={(e) => saveProgress({ ...progress, fbMinutes: Number(e.target.value) || 0 })}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5 font-mono"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[var(--text-muted)]">Instagram seguidores</span>
            <input
              type="number"
              min={0}
              value={progress.igFollowers}
              onChange={(e) => saveProgress({ ...progress, igFollowers: Number(e.target.value) || 0 })}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5 font-mono"
            />
          </label>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4 text-xs">
          <div className="flex items-center justify-between">
            <strong className="font-bold text-[var(--text-primary)]">YouTube</strong>
            <span className="font-mono text-[10px] text-amber-300">
              {pct(progress.ytSubs, 1000)}% subs
            </span>
          </div>
          <p className="mt-1 text-[11px] text-[var(--text-muted)]">
            Meta: 1,000 subs + 10M vistas Shorts (90d) o 4,000 h largos.
          </p>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-card)]">
            <div className="h-full bg-rose-500" style={{ width: `${Math.max(2, pct(progress.ytSubs, 1000))}%` }} />
          </div>
          <div className="mt-2 flex flex-wrap justify-between gap-1 font-mono text-[10px] text-[var(--text-secondary)]">
            <span>{progress.ytSubs.toLocaleString("es-MX")} / 1,000 subs</span>
            <span>{progress.ytShortsViews90d.toLocaleString("es-MX")} vistas</span>
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4 text-xs">
          <div className="flex items-center justify-between">
            <strong className="font-bold text-[var(--text-primary)]">TikTok</strong>
            <span className="font-mono text-[10px] text-cyan-300">
              {pct(progress.ttFollowers, 10000)}% seg.
            </span>
          </div>
          <p className="mt-1 text-[11px] text-[var(--text-muted)]">
            Meta: 10,000 seg. + 100,000 vistas (30d). <strong>Videos &gt; 1 min (90s+)</strong>.
          </p>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-card)]">
            <div className="h-full bg-cyan-400" style={{ width: `${Math.max(2, pct(progress.ttFollowers, 10000))}%` }} />
          </div>
          <div className="mt-2 flex flex-wrap justify-between gap-1 font-mono text-[10px] text-[var(--text-secondary)]">
            <span>{progress.ttFollowers.toLocaleString("es-MX")} / 10,000</span>
            <span>{progress.ttViews30d.toLocaleString("es-MX")} / 100k</span>
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4 text-xs">
          <div className="flex items-center justify-between">
            <strong className="font-bold text-[var(--text-primary)]">Facebook Reels</strong>
            <span className="font-mono text-[10px] text-sky-300">
              {pct(progress.fbFollowers, 10000)}% seg.
            </span>
          </div>
          <p className="mt-1 text-[11px] text-[var(--text-muted)]">
            Meta: 10,000 seg. + minutos reproducidos para monetizar Reels.
          </p>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-card)]">
            <div className="h-full bg-sky-500" style={{ width: `${Math.max(2, pct(progress.fbFollowers, 10000))}%` }} />
          </div>
          <div className="mt-2 flex flex-wrap justify-between gap-1 font-mono text-[10px] text-[var(--text-secondary)]">
            <span>{progress.fbFollowers.toLocaleString("es-MX")} / 10,000</span>
            <span>{progress.fbMinutes.toLocaleString("es-MX")} min</span>
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4 text-xs">
          <div className="flex items-center justify-between">
            <strong className="font-bold text-[var(--text-primary)]">Instagram (MX)</strong>
            <span className="rounded bg-fuchsia-500/20 px-1.5 py-0.5 text-[10px] font-bold text-fuchsia-200">
              Marcas
            </span>
          </div>
          <p className="mt-1 text-[11px] text-[var(--text-muted)]">
            No paga directo por vistas en México; el ingreso llega por <strong>marcas y afiliados</strong>.
          </p>
          <div className="mt-3 font-mono text-[11px] text-[var(--text-secondary)]">
            {progress.igFollowers.toLocaleString("es-MX")} seguidores actuales
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
            Constancia semanal · 1 video diario (mix 40s / 95s+)
          </h3>
          <span className="rounded-full bg-[var(--accent)]/15 px-2.5 py-0.5 font-mono text-[11px] font-bold text-[var(--accent)]">
            {completedCount}/7 esta semana
          </span>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-7">
          {WEEKLY_PLAN.map((slot) => {
            const checked = Boolean(doneDays[slot.day]);
            return (
              <div
                key={slot.day}
                className={`flex flex-col justify-between gap-2 rounded-xl border p-2.5 text-[11px] transition-colors ${
                  checked
                    ? "border-emerald-500/40 bg-emerald-500/10"
                    : "border-[var(--border-subtle)] bg-[var(--bg-card)]"
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 font-bold text-[var(--text-primary)]">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleDay(slot.day)}
                    />
                    {slot.day}
                  </label>
                  <span
                    className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                      slot.duration === "95s"
                        ? "bg-cyan-500/20 text-cyan-300"
                        : "bg-amber-500/20 text-amber-300"
                    }`}
                  >
                    {slot.duration}
                  </span>
                </div>
                <div className="text-[10px] leading-snug text-[var(--text-muted)]">
                  <div className="font-semibold text-[var(--text-secondary)]">{slot.label}</div>
                  {slot.focus}
                </div>
                <Link
                  href={`/crear?type=${slot.type}&duration=${slot.duration}`}
                  className="inline-flex items-center justify-center rounded-lg border border-[var(--border-strong)] px-2 py-1 text-[10px] font-bold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                >
                  Crear →
                </Link>
              </div>
            );
          })}
        </div>
      </div>

      <p className="text-[10px] text-[var(--text-muted)]">
        Ruta de ingresos: <strong>1)</strong> Audiencia constante (1 video/día) → <strong>2)</strong> Marcas y afiliados al sumar miles de seguidores → <strong>3)</strong> Monetización nativa al cruzar metas. Tus números se guardan localmente en este navegador (sin inventar datos).
      </p>
    </section>
  );
};
