"use client";

import React from "react";
import Link from "next/link";
import type {
  AudioReport,
  RelatedVersionSummary,
  SubtitleStatus,
} from "@/lib/projects";
import type { QualityControlReport } from "@/types/factory";
import type { ProjectRecord, WordTimestamp } from "@/types/video";

type StudioReviewTabProps = {
  project: ProjectRecord;
  qcReport: QualityControlReport | null;
  runningQc: boolean;
  onRunQc: () => void;
  subtitleStatus: SubtitleStatus;
  captions: WordTimestamp[];
  onSeekToMs: (ms: number) => void;
  audioMixPath: string | null;
  audioReport: AudioReport | null;
  mixingAudio: boolean;
  onMixAudio: () => void;
  contactSheetUrl: string | null;
  relatedVersions: RelatedVersionSummary[];
};

const SCORE_LABELS = [
  ["technical", "Calidad técnica"],
  ["visual", "Calidad visual"],
  ["audio", "Calidad de audio"],
  ["narrative", "Calidad narrativa"],
  ["subtitles", "Calidad de subtítulos"],
  ["editing", "Calidad de edición"],
  ["social_readiness", "Preparación redes"],
] as const;

export const StudioReviewTab: React.FC<StudioReviewTabProps> = ({
  project,
  qcReport,
  runningQc,
  onRunQc,
  subtitleStatus,
  captions,
  onSeekToMs,
  audioMixPath,
  audioReport,
  mixingAudio,
  onMixAudio,
  contactSheetUrl,
  relatedVersions,
}) => {
  const dim12 = (qcReport as (QualityControlReport & { dimensions12?: Record<string, number> }) | null)?.dimensions12;
  const retReport = project.metadata_json?.retention_report as
    | {
        estimatedScore?: number;
        isEstimate?: boolean;
        observations?: {
          timestamp: string;
          severity: "high" | "medium" | "low";
          message: string;
          suggestedFix: string;
        }[];
      }
    | undefined;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Revisión Audiovisual · Control de Calidad 12 Dimensiones &amp; Retención
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Integridad, res/FPS, audio, subtítulos, sync, movimiento, composición, consistencia, ritmo, continuidad, portada y retención estimada.
          </p>
        </div>
        <button
          type="button"
          disabled={runningQc || !project.video_path}
          onClick={onRunQc}
          className="rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-bold text-[var(--accent-fg)] hover:opacity-90 disabled:opacity-45"
        >
          {runningQc ? "Analizando MP4..." : "Ejecutar QC 12D"}
        </button>
      </div>

      {dim12 ? (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {Object.entries(dim12).map(([key, val]) => (
            <div key={key} className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2 text-[11px]">
              <div className="truncate capitalize text-[var(--text-muted)]">
                {key.replace(/_/g, " ")}
              </div>
              <div className="mt-0.5 font-mono text-sm font-black text-[var(--text-primary)]">
                {val}/100{key === "retention_estimate" ? "*" : ""}
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {retReport ? (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <strong className="font-bold text-[var(--text-primary)]">
              Retención estimada pre-publicación (no real)
            </strong>
            <span className="rounded-md bg-amber-400 px-2 py-0.5 font-mono text-[11px] font-black text-slate-950">
              {retReport.estimatedScore ?? "—"}/100 Est.
            </span>
          </div>
          {Array.isArray(retReport.observations) && retReport.observations.length > 0 ? (
            <ul className="mt-2.5 flex flex-col gap-1.5">
              {retReport.observations.map((obs, idx) => (
                <li key={idx} className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5 text-[11px]">
                  <span className="mr-2 font-mono font-bold text-amber-300">{obs.timestamp}</span>
                  <span className="text-[var(--text-primary)]">{obs.message}</span>
                  <span className="block text-[10px] text-[var(--text-muted)]">Fix: {obs.suggestedFix}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-[11px] text-emerald-300">Sin alertas de retención estimada.</p>
          )}
        </div>
      ) : null}

      {subtitleStatus.hasWarning ? (
        <div className="rounded-xl border border-rose-500/40 bg-[var(--badge-err-bg)] p-3.5 text-xs text-[var(--badge-err-fg)]">
          <strong className="font-bold">Alerta de subtítulos (0 palabras): </strong>
          {subtitleStatus.warningMessage}
        </div>
      ) : null}

      {qcReport ? (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span
                className={`rounded-xl px-3 py-1.5 text-lg font-black ${
                  qcReport.passed
                    ? "bg-[var(--badge-ok-bg)] text-[var(--badge-ok-fg)]"
                    : "bg-[var(--badge-err-bg)] text-[var(--badge-err-fg)]"
                }`}
              >
                {typeof qcReport.overallScore === "number"
                  ? `${qcReport.overallScore}/100`
                  : qcReport.passed
                    ? "PASS"
                    : "FAIL"}
              </span>
              <div>
                <div className="text-xs font-bold text-[var(--text-primary)]">
                  Estado: {qcReport.passed ? "Aprobado por QC real" : "Requiere correcciones"}
                </div>
                <div className="text-[11px] text-[var(--text-muted)]">
                  {qcReport.ffprobe.width}×{qcReport.ffprobe.height} · {qcReport.ffprobe.fps ?? "—"} fps · {qcReport.ffprobe.durationSec ?? "—"}s · {qcReport.ffprobe.codec ?? "—"} / {qcReport.ffprobe.audioCodec ?? "sin audio"}
                </div>
              </div>
            </div>
            {typeof qcReport.visual?.subtitleVisibleRatio === "number" ? (
              <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1 text-[10px] font-semibold text-[var(--text-secondary)]">
                Subtítulos visibles: {Math.round(qcReport.visual.subtitleVisibleRatio * 100)}% frames
              </span>
            ) : null}
          </div>

          {qcReport.scores ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {SCORE_LABELS.map(([key, label]) => {
                const score = qcReport.scores?.[key] ?? 0;
                const barColor =
                  score >= 80
                    ? "bg-emerald-500"
                    : score >= 65
                      ? "bg-amber-400"
                      : "bg-rose-500";
                return (
                  <div
                    key={key}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] p-2.5"
                  >
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-medium text-[var(--text-secondary)]">{label}</span>
                      <span className="font-mono font-bold text-[var(--text-primary)]">{score}/100</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                      <div className={`h-full ${barColor} transition-all`} style={{ width: `${score}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-[var(--text-muted)]">
              Este reporte fue generado por el QC anterior. Pulsa “Ejecutar QC 7 ejes” para evaluar las 7 dimensiones.
            </p>
          )}

          <div className="mt-4">
            <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              Defectos detectados
            </h3>
            {qcReport.defects && qcReport.defects.length > 0 ? (
              <ul className="space-y-1.5 text-xs">
                {qcReport.defects.map((defect, idx) => (
                  <li
                    key={idx}
                    className="rounded-lg border border-rose-500/30 bg-[var(--badge-err-bg)] px-3 py-1.5 text-[var(--badge-err-fg)]"
                  >
                    {defect}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-lg bg-[var(--badge-ok-bg)] px-3 py-2 text-xs font-medium text-[var(--badge-ok-fg)]">
                Sin defectos bloqueantes detectados en el último análisis.
              </p>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-[var(--border-subtle)] py-8 text-center text-xs text-[var(--text-muted)]">
          Aún no hay reporte QC para este proyecto. Pulsa “Ejecutar QC 7 ejes” cuando tengas el MP4 renderizado.
        </div>
      )}

      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            Inspector de audio y mezcla
          </h3>
          <button
            type="button"
            disabled={mixingAudio || !project.audio_path}
            onClick={onMixAudio}
            className="rounded-md border border-[var(--border-strong)] bg-[var(--bg-card)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-primary)] disabled:opacity-45"
          >
            {mixingAudio ? "Mezclando..." : "Re-mezclar audio"}
          </button>
        </div>
        {audioMixPath || project.audio_path ? (
          <audio
            controls
            src={audioMixPath || project.audio_path || undefined}
            className="mb-2 h-9 w-full"
          />
        ) : (
          <p className="text-xs text-[var(--text-muted)]">Sin pista de audio disponible.</p>
        )}
        {audioReport ? (
          <div className="flex flex-wrap gap-2 text-[11px] text-[var(--text-secondary)]">
            <span className="rounded-md bg-[var(--bg-card)] px-2 py-1">Mood: <strong>{audioReport.musicMood}</strong></span>
            <span className="rounded-md bg-[var(--bg-card)] px-2 py-1">Voz: <strong>{audioReport.narrationRmsDb} dB</strong></span>
            <span className="rounded-md bg-[var(--bg-card)] px-2 py-1">Música: <strong>{audioReport.musicRmsDb} dB</strong></span>
            <span className="rounded-md bg-[var(--bg-card)] px-2 py-1">SFX: <strong>{audioReport.sfxCount}</strong></span>
            {typeof audioReport.speechCoveragePct === "number" ? (
              <span className="rounded-md bg-[var(--bg-card)] px-2 py-1">Cobertura voz: <strong>{audioReport.speechCoveragePct}%</strong></span>
            ) : null}
            {typeof audioReport.maxSilenceGapSec === "number" ? (
              <span className="rounded-md bg-[var(--bg-card)] px-2 py-1">Mayor silencio: <strong>{audioReport.maxSilenceGapSec}s</strong></span>
            ) : null}
          </div>
        ) : null}
      </div>

      {contactSheetUrl ? (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              Hoja de contacto visual (9 fotogramas reales)
            </h3>
            <a
              href={contactSheetUrl}
              target="_blank"
              rel="noreferrer"
              className="text-[11px] font-semibold text-sky-400 hover:underline"
            >
              Abrir completa
            </a>
          </div>
          <img
            src={contactSheetUrl}
            alt="Hoja de contacto QC"
            className="w-full max-w-xl rounded-lg border border-[var(--border-subtle)]"
          />
        </div>
      ) : null}

      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            Subtítulos sincronizados ({captions.length} palabras)
          </h3>
          <span className="text-[10px] text-[var(--text-muted)]">
            Clic en una palabra para saltar en el editor en vivo
          </span>
        </div>
        {captions.length === 0 ? (
          <p className="text-xs text-[var(--badge-err-fg)]">
            No hay subtítulos cargados en este entorno.
          </p>
        ) : (
          <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] p-2.5">
            {captions.map((w, idx) => (
              <button
                key={`${w.word}-${w.startMs}-${idx}`}
                type="button"
                onClick={() => onSeekToMs(w.startMs)}
                className="rounded border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] text-[var(--text-primary)] hover:border-[var(--accent)]"
                title={`${(w.startMs / 1000).toFixed(2)}s - ${(w.endMs / 1000).toFixed(2)}s`}
              >
                {w.word}
              </button>
            ))}
          </div>
        )}
      </div>

      {relatedVersions.length > 0 ? (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4">
          <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            Comparador de versiones y proyectos
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--border-subtle)] text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                <tr>
                  <th className="py-2 pr-3">Proyecto / Versión</th>
                  <th className="py-2 pr-3">Escenas</th>
                  <th className="py-2 pr-3">Duración</th>
                  <th className="py-2 pr-3">QC</th>
                  <th className="py-2 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {relatedVersions.map((ver) => {
                  const isCurrent = ver.id === project.id;
                  return (
                    <tr key={ver.id} className={isCurrent ? "bg-[var(--accent-soft)]" : ""}>
                      <td className="py-2 pr-3">
                        <div className="font-semibold text-[var(--text-primary)]">
                          {ver.title}
                          {isCurrent ? (
                            <span className="ml-2 rounded bg-[var(--accent)] px-1.5 py-0.5 text-[9px] font-black text-[var(--accent-fg)]">
                              Actual
                            </span>
                          ) : ver.sameTopic ? (
                            <span className="ml-2 rounded border border-sky-500/40 bg-sky-500/10 px-1.5 py-0.5 text-[9px] font-bold text-sky-300">
                              Mismo tema
                            </span>
                          ) : null}
                        </div>
                        <div className="font-mono text-[10px] text-[var(--text-muted)]">{ver.slug}</div>
                      </td>
                      <td className="py-2 pr-3 font-mono">{ver.sceneCount}</td>
                      <td className="py-2 pr-3 font-mono">
                        {ver.durationMs > 0 ? `${(ver.durationMs / 1000).toFixed(1)}s` : "—"}
                      </td>
                      <td className="py-2 pr-3">
                        {ver.qcOverallScore !== null ? (
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              ver.qcPassed
                                ? "bg-[var(--badge-ok-bg)] text-[var(--badge-ok-fg)]"
                                : "bg-[var(--badge-err-bg)] text-[var(--badge-err-fg)]"
                            }`}
                          >
                            {ver.qcOverallScore}/100
                          </span>
                        ) : ver.qcPassed === true ? (
                          <span className="rounded-full bg-[var(--badge-ok-bg)] px-2 py-0.5 text-[10px] font-bold text-[var(--badge-ok-fg)]">PASS</span>
                        ) : ver.qcPassed === false ? (
                          <span className="rounded-full bg-[var(--badge-err-bg)] px-2 py-0.5 text-[10px] font-bold text-[var(--badge-err-fg)]">FAIL</span>
                        ) : (
                          <span className="text-[10px] text-[var(--text-muted)]">Pendiente</span>
                        )}
                      </td>
                      <td className="py-2 text-right">
                        {isCurrent ? (
                          <span className="text-[10px] text-[var(--text-muted)]">—</span>
                        ) : (
                          <Link
                            href={`/proyecto/${ver.id}`}
                            className="rounded-md border border-[var(--border-strong)] bg-[var(--bg-card)] px-2.5 py-1 text-[10px] font-semibold text-[var(--text-primary)] hover:opacity-90"
                          >
                            Abrir
                          </Link>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </div>
  );
};
