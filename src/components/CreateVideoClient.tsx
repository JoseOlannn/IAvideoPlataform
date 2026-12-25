"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CONTENT_TYPES,
  DISTRIBUTION_PRESETS,
  resolveVideoCommand,
  VISUAL_STYLES,
} from "@/lib/command-center/core.mjs";
import { AppShell } from "./AppShell";
import { SUBTITLE_STYLE_OPTIONS } from "./statusConfig";

export const CreateVideoClient: React.FC = () => {
  const router = useRouter();
  const [mode, setMode] = useState<"quick" | "advanced">("quick");
  const [naturalPrompt, setNaturalPrompt] = useState("");
  const [topic, setTopic] = useState("");
  const [contentType, setContentType] = useState("auto");
  const [duration, setDuration] = useState("");
  const [visualStyle, setVisualStyle] = useState("");
  const [aspectRatio, setAspectRatio] = useState("");
  const [distribution, setDistribution] = useState("");
  const [language, setLanguage] = useState("es-MX");
  const [voice, setVoice] = useState("es-MX-JorgeNeural");
  const [subtitleStyle, setSubtitleStyle] = useState("");
  const [generateThumbnails, setGenerateThumbnails] = useState(true);
  const [exportQualityCrf, setExportQualityCrf] = useState(24);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const qType = params.get("type");
    const qDur = params.get("duration");
    if (qType) setContentType(qType);
    if (qDur) setDuration(qDur);
  }, []);

  const preview = useMemo(() => {
    const hasTopic = topic.trim().length > 0 || naturalPrompt.trim().length > 0;
    if (!hasTopic) return null;
    try {
      return resolveVideoCommand({
        naturalPrompt: mode === "quick" && naturalPrompt.trim() ? naturalPrompt.trim() : undefined,
        topic: topic.trim() || undefined,
        contentType,
        duration: duration.trim() || undefined,
        visualStyle: visualStyle || undefined,
        aspectRatio: aspectRatio || undefined,
        distribution: distribution || undefined,
        language,
        voices: voice.split(",").map((v) => v.trim()).filter(Boolean),
        subtitleStyle: subtitleStyle || undefined,
        generateThumbnails,
        exportQualityCrf,
      }) as {
        slug: string;
        contentType: string;
        contentTypeLabel: string;
        visualStyle: string;
        visualStyleLabel: string;
        aspectRatio: string;
        resolution: { width: number; height: number; fps: number };
        thumbnailFormat: string;
        subtitleStyle: string;
        requiresSourceVerification: boolean;
        showPodcastVisualizer: boolean;
        workflow: string[];
        activatedSkills: string[];
        commandString: string;
        plan: {
          targetDurationSec: number;
          targetWords: number;
          sceneCount: number;
          sequencesCount: number;
          usesSegmentedRender: boolean;
          segmentCount: number;
          estimatedRenderMinutes: number;
        };
      };
    } catch {
      return null;
    }
  }, [
    mode,
    naturalPrompt,
    topic,
    contentType,
    duration,
    visualStyle,
    aspectRatio,
    distribution,
    language,
    voice,
    subtitleStyle,
    generateThumbnails,
    exportQualityCrf,
  ]);

  const handleCreate = async () => {
    if (!preview) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/projects/create-command", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          naturalPrompt: mode === "quick" && naturalPrompt.trim() ? naturalPrompt.trim() : undefined,
          topic: topic.trim() || undefined,
          contentType,
          duration: duration.trim() || undefined,
          visualStyle: visualStyle || undefined,
          aspectRatio: aspectRatio || undefined,
          distribution: distribution || undefined,
          language,
          voices: voice.split(",").map((v) => v.trim()).filter(Boolean),
          subtitleStyle: subtitleStyle || undefined,
          generateThumbnails,
          exportQualityCrf,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo crear el proyecto.");
      if (data.project?.id) {
        router.push(`/proyecto/${data.project.id}`);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error creando proyecto.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell>
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-black tracking-tight text-[var(--text-primary)]">
              Crear Video · Command Center 6.0
            </h1>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Combina formato, duración, género narrativo y estilo visual de forma independiente (\$0 APIs).
            </p>
          </div>
          <div className="flex items-center gap-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] p-1 text-xs">
            <button
              type="button"
              onClick={() => setMode("quick")}
              className={`rounded-lg px-3.5 py-1.5 font-semibold ${
                mode === "quick"
                  ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                  : "text-[var(--text-secondary)]"
              }`}
            >
              Modo rápido
            </button>
            <button
              type="button"
              onClick={() => setMode("advanced")}
              className={`rounded-lg px-3.5 py-1.5 font-semibold ${
                mode === "advanced"
                  ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                  : "text-[var(--text-secondary)]"
              }`}
            >
              Modo avanzado
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.2fr_1fr]">
          <section className="studio-card flex flex-col gap-4 rounded-2xl p-5 text-xs">
            {mode === "quick" ? (
              <label className="flex flex-col gap-1.5">
                <span className="font-bold text-[var(--text-primary)]">
                  Solicitud en lenguaje natural (opcional — modo auto)
                </span>
                <textarea
                  rows={3}
                  value={naturalPrompt}
                  onChange={(e) => setNaturalPrompt(e.target.value)}
                  placeholder='Ej: Quiero una historia animada de 10 minutos sobre un misterio en un hospital, con personajes caricaturescos, narrador y subtítulos amarillos'
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--text-primary)]"
                />
              </label>
            ) : null}

            <label className="flex flex-col gap-1.5">
              <span className="font-bold text-[var(--text-primary)]">Tema del video</span>
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Ej: La historia de un astronauta perdido en Marte"
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2.5 text-xs text-[var(--text-primary)]"
              />
            </label>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1">
                <span className="font-semibold text-[var(--text-secondary)]">Tipo de contenido</span>
                <select
                  value={contentType}
                  onChange={(e) => setContentType(e.target.value)}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2"
                >
                  <option value="auto">Automático (detectar por tema)</option>
                  {Object.values(CONTENT_TYPES).map((ct) => (
                    <option key={ct.id} value={ct.id}>
                      {ct.label} ({Math.round(ct.defaultSec / 60 * 10) / 10} min)
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-semibold text-[var(--text-secondary)]">Duración personalizada</span>
                <input
                  type="text"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  placeholder="Ej: 90s, 2m, 8m, 12m, 20m"
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2"
                />
              </label>
            </div>

            {mode === "advanced" ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="flex flex-col gap-1">
                  <span className="font-semibold text-[var(--text-secondary)]">Estilo visual (14 presets)</span>
                  <select
                    value={visualStyle}
                    onChange={(e) => setVisualStyle(e.target.value)}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2"
                  >
                    <option value="">Recomendado por tipo</option>
                    {Object.values(VISUAL_STYLES).map((vs) => (
                      <option key={vs.id} value={vs.id}>
                        {vs.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-semibold text-[var(--text-secondary)]">Formato / Aspecto</span>
                  <select
                    value={aspectRatio}
                    onChange={(e) => setAspectRatio(e.target.value)}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2"
                  >
                    <option value="">Automático por tipo</option>
                    <option value="9:16">Vertical 9:16 (1080×1920)</option>
                    <option value="16:9">Horizontal 16:9 (1920×1080)</option>
                    <option value="1:1">Cuadrado 1:1 (1080×1080)</option>
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-semibold text-[var(--text-secondary)]">Distribución</span>
                  <select
                    value={distribution}
                    onChange={(e) => setDistribution(e.target.value)}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2"
                  >
                    <option value="">Predeterminada</option>
                    {Object.values(DISTRIBUTION_PRESETS).map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-semibold text-[var(--text-secondary)]">Subtítulos (7 presets)</span>
                  <select
                    value={subtitleStyle}
                    onChange={(e) => setSubtitleStyle(e.target.value)}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2"
                  >
                    <option value="">Recomendado por estilo</option>
                    {SUBTITLE_STYLE_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-semibold text-[var(--text-secondary)]">Idioma</span>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2"
                  >
                    <option value="es-MX">Español (México)</option>
                    <option value="es-ES">Español (España)</option>
                    <option value="en-US">English (US)</option>
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-semibold text-[var(--text-secondary)]">Voz / Multi-voz</span>
                  <select
                    value={voice}
                    onChange={(e) => setVoice(e.target.value)}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2"
                  >
                    <option value="es-MX-JorgeNeural">Jorge (Narrador MX)</option>
                    <option value="es-MX-DaliaNeural">Dalia (Narradora MX)</option>
                    <option value="es-MX-JorgeNeural,es-MX-DaliaNeural">Dual: Jorge + Dalia</option>
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-semibold text-[var(--text-secondary)]">Calidad CRF ({exportQualityCrf})</span>
                  <input
                    type="range"
                    min={18}
                    max={28}
                    value={exportQualityCrf}
                    onChange={(e) => setExportQualityCrf(Number(e.target.value))}
                  />
                </label>

                <label className="inline-flex cursor-pointer items-center gap-2 pt-5">
                  <input
                    type="checkbox"
                    checked={generateThumbnails}
                    onChange={(e) => setGenerateThumbnails(e.target.checked)}
                  />
                  Generar 3 variantes de portada
                </label>
              </div>
            ) : null}

            {error ? (
              <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-rose-300">
                {error}
              </div>
            ) : null}

            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                disabled={!preview || busy}
                onClick={handleCreate}
                className="rounded-xl bg-[var(--accent)] px-4 py-2.5 text-xs font-black text-[var(--accent-fg)] disabled:opacity-45"
              >
                {busy ? "Guardando proyecto..." : "Crear proyecto en estudio"}
              </button>
              {preview ? (
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(preview.commandString).catch(() => {});
                    setCopied(true);
                    window.setTimeout(() => setCopied(false), 1600);
                  }}
                  className="rounded-xl border border-[var(--border-strong)] px-4 py-2.5 text-xs font-semibold"
                >
                  {copied ? "Comando copiado" : "Copiar /crear-video"}
                </button>
              ) : null}
            </div>
          </section>

          <aside className="studio-card flex flex-col gap-4 rounded-2xl p-5 text-xs">
            <h2 className="text-sm font-bold text-[var(--text-primary)]">
              Vista previa de configuración
            </h2>
            {!preview ? (
              <p className="text-[var(--text-muted)]">
                Escribe un tema o una solicitud natural para calcular duración, escenas, workflow y skills activados.
              </p>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5">
                    <div className="text-[10px] text-[var(--text-muted)]">Tipo</div>
                    <div className="font-bold">{preview.contentTypeLabel}</div>
                  </div>
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5">
                    <div className="text-[10px] text-[var(--text-muted)]">Estilo visual</div>
                    <div className="font-bold">{preview.visualStyleLabel}</div>
                  </div>
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5">
                    <div className="text-[10px] text-[var(--text-muted)]">Formato / Portada</div>
                    <div className="font-mono font-bold">
                      {preview.aspectRatio} · {preview.thumbnailFormat}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5">
                    <div className="text-[10px] text-[var(--text-muted)]">Duración / Render est.</div>
                    <div className="font-mono font-bold">
                      {preview.plan.targetDurationSec}s · ~{preview.plan.estimatedRenderMinutes}m
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3">
                  <div className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    Plan calculado (sin relleno artificial)
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-3 text-[11px]">
                    <span><strong>{preview.plan.targetWords}</strong> palabras</span>
                    <span><strong>{preview.plan.sceneCount}</strong> escenas</span>
                    <span><strong>{preview.plan.sequencesCount}</strong> actos</span>
                    <span><strong>{preview.plan.segmentCount}</strong> seg. render</span>
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    Workflow adaptativo
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {preview.workflow.map((step, i) => (
                      <span
                        key={i}
                        className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 text-[10px] font-semibold"
                      >
                        {step}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    Skills activados ({preview.activatedSkills.length})
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {preview.activatedSkills.map((sk) => (
                      <span
                        key={sk}
                        className="rounded-md border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 font-mono text-[10px] text-sky-300"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>

                {preview.requiresSourceVerification ? (
                  <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200">
                    Requiere fuentes verificables y fecha antes de producir.
                  </div>
                ) : null}

                <pre className="overflow-x-auto rounded-xl bg-slate-950 p-3 font-mono text-[10px] text-emerald-300">
                  {preview.commandString}
                </pre>
              </>
            )}
          </aside>
        </div>
      </div>
    </AppShell>
  );
};
