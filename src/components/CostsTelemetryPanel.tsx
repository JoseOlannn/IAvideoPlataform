"use client";

import React, { useEffect, useState } from "react";

type TelemetryPayload = {
  totalUsd: number;
  totalEvents: number;
  cacheHits: number;
  cacheHitRatePct: number;
  byProvider: { provider: string; events: number; cacheHits: number; totalUsd: number }[];
  qcTelemetry: {
    slug: string;
    videoScore: number | null;
    audioScore: number | null;
    animationScore: number | null;
    realAnimationScore: number | null;
    zoomOnlySuspected: boolean | null;
    pHashDuplicates: number | null;
    costUsd: number;
  }[];
};

export const CostsTelemetryPanel: React.FC = () => {
  const [data, setData] = useState<TelemetryPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/costs", { cache: "no-store" })
      .then((res) => res.json().then((j) => ({ ok: res.ok, j })))
      .then(({ ok, j }) => {
        if (!active) return;
        if (!ok) setError(j.error ?? "No se pudo cargar telemetría.");
        else setData(j as TelemetryPayload);
      })
      .catch(() => {
        if (active) setError("Sin conexión con /api/costs.");
      });
    return () => {
      active = false;
    };
  }, []);

  if (error) {
    return (
      <div className="studio-card rounded-3xl p-5 text-xs text-[var(--text-secondary)]">
        Telemetría de costos: {error}
      </div>
    );
  }

  if (!data) {
    return (
      <div className="studio-card rounded-3xl p-5 text-xs text-[var(--text-secondary)]">
        Cargando costos y telemetría QC...
      </div>
    );
  }

  return (
    <div className="studio-card space-y-4 rounded-3xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold">Costos, Caché y QC de Animación Real</h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Worker local: <code className="rounded bg-black/20 px-1.5 py-0.5">node scripts/local_worker.mjs</code>
          </p>
        </div>
        <div className="flex gap-3 text-xs">
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 font-bold text-emerald-400">
            Costo total: ${data.totalUsd.toFixed(2)}
          </div>
          <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 py-1.5 font-bold text-sky-400">
            Cache hit: {data.cacheHitRatePct}%
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 font-semibold">
            {data.totalEvents} eventos
          </div>
        </div>
      </div>

      {data.qcTelemetry.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/10 text-[var(--text-secondary)]">
              <tr>
                <th className="py-2 pr-3">Proyecto</th>
                <th className="py-2 pr-3">Video</th>
                <th className="py-2 pr-3">Audio</th>
                <th className="py-2 pr-3">Animación</th>
                <th className="py-2 pr-3">RealAnim</th>
                <th className="py-2 pr-3">pHash dups</th>
                <th className="py-2">Costo</th>
              </tr>
            </thead>
            <tbody>
              {data.qcTelemetry.map((row) => (
                <tr key={row.slug} className="border-b border-white/5">
                  <td className="py-2 pr-3 font-mono font-semibold">{row.slug}</td>
                  <td className="py-2 pr-3">{row.videoScore ?? "—"}</td>
                  <td className="py-2 pr-3">{row.audioScore ?? "—"}</td>
                  <td className="py-2 pr-3">{row.animationScore ?? "—"}</td>
                  <td className="py-2 pr-3">
                    {row.realAnimationScore ?? "—"}
                    {row.zoomOnlySuspected ? " (zoom?)" : ""}
                  </td>
                  <td className="py-2 pr-3">{row.pHashDuplicates ?? "—"}</td>
                  <td className="py-2 font-bold text-emerald-400">${row.costUsd.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-xs text-[var(--text-secondary)]">
          Aún no hay reportes locales `qc_master_report.json` ni costos registrados.
        </p>
      )}
    </div>
  );
};
