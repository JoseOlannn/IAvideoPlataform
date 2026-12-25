"use client";

import React from "react";
import type { ProjectRecord, SceneRecord } from "@/types/video";

type StudioOverviewTabProps = {
  project: ProjectRecord;
  scenes: SceneRecord[];
  cloudBytes: number;
};

export const StudioOverviewTab: React.FC<StudioOverviewTabProps> = ({
  project,
  scenes,
  cloudBytes,
}) => {
  const brief = project.metadata_json?.creative_brief as Record<string, unknown> | undefined;
  const ret = project.metadata_json?.retention_report as
    | { estimatedScore?: number; isEstimate?: boolean }
    | undefined;
  const metrics = project.metadata_json?.production_metrics as
    | { totalPipelineMs?: number; externalApiCostUsd?: number; assetsCount?: number }
    | undefined;
  const qc = project.qc_report_json as { overallScore?: number; passed?: boolean } | null | undefined;
  const durMs = Number(project.metadata_json?.duration_ms) || 0;

  return (
    <div className="flex flex-col gap-4 text-xs">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3">
          <div className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">Duración</div>
          <div className="mt-1 font-mono text-base font-black text-[var(--text-primary)]">
            {durMs > 0 ? `${(durMs / 1000).toFixed(1)}s` : "—"}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3">
          <div className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">QC 12D</div>
          <div className="mt-1 font-mono text-base font-black text-[var(--text-primary)]">
            {typeof qc?.overallScore === "number" ? `${qc.overallScore}/100` : "Sin QC"}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3">
          <div className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">Ret. estimada*</div>
          <div className="mt-1 font-mono text-base font-black text-amber-300">
            {typeof ret?.estimatedScore === "number" ? `${ret.estimatedScore}/100` : "—"}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3">
          <div className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">Nube / API</div>
          <div className="mt-1 font-mono text-base font-black text-[var(--text-primary)]">
            {cloudBytes > 0 ? `${(cloudBytes / 1048576).toFixed(1)} MB` : "Local"} · \$0
          </div>
        </div>
      </div>

      {brief ? (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
            Creative Brief 4.0
          </h3>
          <dl className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div>
              <dt className="text-[10px] text-[var(--text-muted)]">Categoría / Estilo</dt>
              <dd className="font-semibold text-[var(--text-primary)]">
                {String(brief.category || "science")} · {String(brief.dominantVisualStyle || "—")}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] text-[var(--text-muted)]">Emoción objetivo</dt>
              <dd className="font-semibold text-[var(--text-primary)]">{String(brief.emotion || "—")}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-[10px] text-[var(--text-muted)]">Tesis visual</dt>
              <dd className="text-[var(--text-secondary)]">{String(brief.visualThesis || "—")}</dd>
            </div>
            <div>
              <dt className="text-[10px] text-[var(--text-muted)]">Audiencia</dt>
              <dd className="text-[var(--text-secondary)]">{String(brief.audience || "—")}</dd>
            </div>
            <div>
              <dt className="text-[10px] text-[var(--text-muted)]">Política de ritmo</dt>
              <dd className="text-[var(--text-secondary)]">{String(brief.pacingPolicy || "—")}</dd>
            </div>
          </dl>
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-[var(--border-strong)] p-4 text-[var(--text-muted)]">
          Este proyecto se generó antes de Platform 4.0 y aún no tiene <code className="font-mono">creative_brief.json</code>.
        </div>
      )}

      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
          Telemetría de producción (real, sin tokens inventados)
        </h3>
        <div className="mt-2 flex flex-wrap gap-4 text-[11px] text-[var(--text-secondary)]">
          <span>Escenas: <strong>{scenes.length}</strong></span>
          <span>Costo API externo: <strong>\${Number(metrics?.externalApiCostUsd ?? 0).toFixed(2)}</strong></span>
          <span>Tiempo pipeline: <strong>{metrics?.totalPipelineMs ? `${(metrics.totalPipelineMs / 1000).toFixed(1)}s` : "—"}</strong></span>
          <span>Assets registrados: <strong>{metrics?.assetsCount ?? "—"}</strong></span>
        </div>
        <p className="mt-2 text-[10px] text-[var(--text-muted)]">
          * La retención estimada es una puntuación heurística pre-publicación, no datos reales de audiencia.
        </p>
      </div>
    </div>
  );
};
