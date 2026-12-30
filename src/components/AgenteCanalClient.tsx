"use client";

import React, { useMemo, useState } from "react";
import { AppShell } from "./AppShell";
import type {
  ChannelAgentNiche,
  ChannelAgentProjectSummary,
  ChannelAgentState,
  ChannelAgentStepKey,
  ChannelAgentStepNumber,
  RetentionAnalysisResult,
  ScriptFiveHooksResult,
  TitleThumbnailResult,
  WhereToCutResult,
  WinningIdeasResult,
} from "@/types/channelAgent";

type Props = {
  initialProjects: ChannelAgentProjectSummary[];
  initialState: ChannelAgentState;
  initialThumbnailPath: string | null;
};

const NICHE_OPTIONS: Array<{ id: ChannelAgentNiche; label: string }> = [
  { id: "que_pasaria_si", label: "¿Qué pasaría si...?" },
  { id: "stickman", label: "Stickman" },
  { id: "misterio", label: "Misterio" },
  { id: "dato_animal", label: "Dato animal" },
];

const STEP_META: Array<{ num: ChannelAgentStepNumber; key: ChannelAgentStepKey; label: string }> = [
  { num: 1, key: "winning_ideas", label: "1. Ideas ganadoras" },
  { num: 2, key: "script_5_hooks", label: "2. Guion + 5 ganchos" },
  { num: 3, key: "title_thumbnail", label: "3. Título + miniatura" },
  { num: 4, key: "where_to_cut", label: "4. Dónde cortar" },
  { num: 5, key: "retention_csv", label: "5. Retención CSV" },
];

function fmtViews(v: number | null): string {
  if (v === null || v === undefined) return "—";
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
  if (v >= 1_000) return `${Math.round(v / 1_000)}K`;
  return String(v);
}

const DEFAULT_IDEAS_SAMPLE = [
  "¿Qué pasaría si la fricción desapareciera por 10 segundos? | https://www.youtube.com/shorts/ejemplo1 | 1.2M",
  "¿Por qué los gatos casi siempre caen de pie en 0.3s? | https://www.youtube.com/shorts/ejemplo2 | 840K",
  "Los 3 fareros que desaparecieron con la puerta cerrada por dentro | 490K",
  "¿Y si todos saltáramos a la vez en la Tierra?",
  "Stickman explica: qué pasa si no duermes en 72 horas | 310K",
].join("\n");

export const AgenteCanalClient: React.FC<Props> = ({
  initialProjects,
  initialState,
  initialThumbnailPath,
}) => {
  const [projects] = useState(initialProjects);
  const [agentState, setAgentState] = useState<ChannelAgentState>(initialState);
  const [activeStep, setActiveStep] = useState<ChannelAgentStepNumber>(1);
  const [niche, setNiche] = useState<ChannelAgentNiche>("que_pasaria_si");
  const [thumbPath, setThumbPath] = useState<string | null>(initialThumbnailPath);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const selectedProject = useMemo(
    () => projects.find((p) => p.slug === agentState.projectSlug) ?? null,
    [projects, agentState.projectSlug]
  );

  // Inputs Paso 1
  const [rawIdeas, setRawIdeas] = useState(DEFAULT_IDEAS_SAMPLE);

  // Inputs Paso 2
  const initialStep2 = agentState.steps.script_5_hooks?.payload as ScriptFiveHooksResult | undefined;
  const [topic, setTopic] = useState(initialStep2?.topic || selectedProject?.topic || "¿Y si no hubiera fricción?");
  const [selectedHookIndex, setSelectedHookIndex] = useState(initialStep2?.selectedHookIndex ?? 0);
  const [targetDurationSec, setTargetDurationSec] = useState(initialStep2?.targetDurationSec ?? 60);
  const [tomorrowTopic, setTomorrowTopic] = useState("");
  const [editedScript, setEditedScript] = useState(initialStep2?.scriptText || "");

  // Inputs Paso 3
  const initialStep3 = agentState.steps.title_thumbnail?.payload as TitleThumbnailResult | undefined;
  const [selectedTitleIndex, setSelectedTitleIndex] = useState(initialStep3?.selectedTitleIndex ?? 0);
  const [customThumbText, setCustomThumbText] = useState(initialStep3?.thumbnailText || "");

  // Inputs Paso 5
  const [csvText, setCsvText] = useState("");

  const step1 = agentState.steps.winning_ideas?.payload as WinningIdeasResult | undefined;
  const step2 = agentState.steps.script_5_hooks?.payload as ScriptFiveHooksResult | undefined;
  const step3 = agentState.steps.title_thumbnail?.payload as TitleThumbnailResult | undefined;
  const step4 = agentState.steps.where_to_cut?.payload as WhereToCutResult | undefined;
  const step5 = agentState.steps.retention_csv?.payload as RetentionAnalysisResult | undefined;

  const handleSelectProject = async (slug: string) => {
    setLoading(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/channel-agent?slug=${encodeURIComponent(slug)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "No se pudo cargar el video.");
      setAgentState(data.state as ChannelAgentState);
      setThumbPath((data.projectAssets?.thumbnailPath as string) ?? null);
      const s2 = data.state?.steps?.script_5_hooks?.payload as ScriptFiveHooksResult | undefined;
      const s3 = data.state?.steps?.title_thumbnail?.payload as TitleThumbnailResult | undefined;
      setTopic(s2?.topic || data.projectAssets?.topic || slug);
      setSelectedHookIndex(s2?.selectedHookIndex ?? 0);
      setEditedScript(s2?.scriptText || "");
      setCustomThumbText(s3?.thumbnailText || "");
      setSelectedTitleIndex(s3?.selectedTitleIndex ?? 0);
    } catch (err) {
      setNotice({ kind: "error", text: err instanceof Error ? err.message : "Error cargando proyecto." });
    } finally {
      setLoading(false);
    }
  };

  const runStep = async (step: ChannelAgentStepNumber, input: Record<string, unknown>) => {
    setLoading(true);
    setNotice(null);
    try {
      const res = await fetch("/api/channel-agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectSlug: agentState.projectSlug,
          projectId: selectedProject?.id ?? agentState.projectId,
          step,
          input,
          save: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Error ejecutando paso.");
      setAgentState((prev) => ({
        ...prev,
        storage: data.storage,
        migrationRequired: data.migrationRequired,
        updatedAt: data.updatedAt,
        steps: {
          ...prev.steps,
          [data.stepKey]: {
            stepNumber: data.stepNumber,
            stepKey: data.stepKey,
            payload: data.payload,
            summary: data.summary,
            updatedAt: data.updatedAt,
          },
        },
        winningIdeas: data.stepNumber === 1 ? data.payload.rows : prev.winningIdeas,
      }));
      if (step === 2 && data.payload?.scriptText) {
        setEditedScript(data.payload.scriptText);
      }
      if (step === 3 && data.payload?.thumbnailText) {
        setCustomThumbText(data.payload.thumbnailText);
      }
      setNotice({
        kind: "ok",
        text: `Paso ${step} guardado (${data.storage === "supabase" ? "Supabase" : "fallback local"}). ${data.summary}`,
      });
    } catch (err) {
      setNotice({ kind: "error", text: err instanceof Error ? err.message : "Error en el paso." });
    } finally {
      setLoading(false);
    }
  };

  const handleCsvFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setCsvText(text);
  };

  const thumbWordCount = customThumbText.trim().split(/\s+/).filter(Boolean).length;

  // Coordenadas SVG simples para la gráfica de retención (Paso 5)
  const chartPath = useMemo(() => {
    if (!step5 || step5.points.length < 2) return "";
    const w = 560;
    const h = 150;
    const pad = 16;
    const maxSec = Math.max(1, ...step5.points.map((p) => p.atSec));
    return step5.points
      .map((p, i) => {
        const x = pad + (p.atSec / maxSec) * (w - pad * 2);
        const y = h - pad - (Math.min(100, Math.max(0, p.retentionPct)) / 100) * (h - pad * 2);
        return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");
  }, [step5]);

  return (
    <AppShell>
      <div className="space-y-5">
        <header className="rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-card)] p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                Flujo propio · $0.00 · Sin APIs pagadas · Sin scraping
              </p>
              <h1 className="mt-1 text-2xl font-bold text-[var(--text-primary)]">
                Agente Canal
              </h1>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                Animación: <strong>Remotion local</strong> (sin Keyframes externo) · Publicación:{" "}
                <strong>manual y autorizada por video</strong>.
              </p>
            </div>
            <div className="flex flex-col items-end gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <label className="text-xs font-semibold text-[var(--text-secondary)]" htmlFor="agent-project-select">
                  Video ligado:
                </label>
                <select
                  id="agent-project-select"
                  value={agentState.projectSlug}
                  onChange={(e) => handleSelectProject(e.target.value)}
                  disabled={loading}
                  className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)]"
                >
                  {projects.map((p) => (
                    <option key={p.slug} value={p.slug}>
                      {p.title} ({p.slug}){p.durationSec ? ` · ${p.durationSec}s` : ""}
                    </option>
                  ))}
                </select>
              </div>
              <span
                className={`rounded-full border px-3 py-0.5 text-[11px] font-semibold ${
                  agentState.storage === "supabase"
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                    : "border-amber-500/40 bg-amber-500/10 text-amber-200"
                }`}
              >
                {agentState.storage === "supabase"
                  ? "Guardado en Supabase"
                  : "Fallback local (aplica 009_channel_agent.sql para Supabase)"}
              </span>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {STEP_META.map((st) => {
              const saved = Boolean(agentState.steps[st.key]);
              const isActive = activeStep === st.num;
              return (
                <button
                  key={st.key}
                  type="button"
                  onClick={() => setActiveStep(st.num)}
                  className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                    isActive
                      ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]"
                      : "border-[var(--border-strong)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <span>{st.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                      saved
                        ? isActive
                          ? "bg-black/20 text-[var(--accent-fg)]"
                          : "bg-emerald-500/20 text-emerald-300"
                        : "bg-white/10 opacity-70"
                    }`}
                  >
                    {saved ? "OK" : "—"}
                  </span>
                </button>
              );
            })}
          </div>
        </header>

        {notice && (
          <div
            className={`rounded-xl border px-4 py-3 text-sm ${
              notice.kind === "ok"
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
                : "border-rose-500/40 bg-rose-500/10 text-rose-200"
            }`}
          >
            {notice.text}
          </div>
        )}

        {/* PASO 1: IDEAS GANADORAS */}
        {activeStep === 1 && (
          <section className="space-y-4 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-card)] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[var(--text-primary)]">1. Ideas ganadoras (entrada manual)</h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Pega 5–10 líneas con formato <code>Título | URL opcional | Vistas opcionales</code>. Cero scraping automático.
                </p>
              </div>
              <select
                value={niche}
                onChange={(e) => setNiche(e.target.value as ChannelAgentNiche)}
                className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)]"
              >
                {NICHE_OPTIONS.map((n) => (
                  <option key={n.id} value={n.id}>{n.label}</option>
                ))}
              </select>
            </div>
            <textarea
              rows={6}
              value={rawIdeas}
              onChange={(e) => setRawIdeas(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] p-3 text-xs text-[var(--text-primary)]"
              placeholder="Título o link | URL | Vistas (opcional)"
            />
            <button
              type="button"
              disabled={loading}
              onClick={() => runStep(1, { rawInput: rawIdeas, niche })}
              className="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-fg)] disabled:opacity-50"
            >
              {loading ? "Analizando..." : "Analizar y guardar Paso 1"}
            </button>

            {step1 && step1.rows.length > 0 && (
              <div className="overflow-x-auto rounded-xl border border-[var(--border-strong)]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
                    <tr>
                      <th className="p-2.5">#</th>
                      <th className="p-2.5">Tema</th>
                      <th className="p-2.5">Gancho</th>
                      <th className="p-2.5">Vistas</th>
                      <th className="p-2.5">Por qué funcionó</th>
                      <th className="p-2.5">Acción</th>
                    </tr>
                  </thead>
                  <tbody>
                    {step1.rows.map((r) => (
                      <tr key={r.index} className="border-t border-[var(--border-strong)]">
                        <td className="p-2.5 font-semibold">{r.index}</td>
                        <td className="p-2.5 text-[var(--text-primary)]">{r.topic}</td>
                        <td className="p-2.5 text-[var(--text-secondary)]">{r.extracted_hook}</td>
                        <td className="p-2.5 font-mono">{fmtViews(r.views_reported)}</td>
                        <td className="p-2.5 text-[var(--text-secondary)]">{r.why_it_worked}</td>
                        <td className="p-2.5">
                          <button
                            type="button"
                            onClick={() => {
                              setTopic(r.topic);
                              setActiveStep(2);
                            }}
                            className="rounded border border-[var(--accent)] px-2 py-1 text-[11px] font-semibold text-[var(--accent)]"
                          >
                            Usar tema
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* PASO 2: GUION CON 5 GANCHOS */}
        {activeStep === 2 && (
          <section className="space-y-4 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-card)] p-5">
            <div>
              <h2 className="text-lg font-bold text-[var(--text-primary)]">2. Guion con 5 ganchos de 2 segundos</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Duración objetivo 45–90 s (máximo estricto 2:59 / 179 s) con cierre que pide follow prometiendo el video de mañana.
              </p>
            </div>
            <div className="grid gap-3 md:grid-cols-3">
              <div className="md:col-span-2">
                <label className="text-xs font-semibold text-[var(--text-secondary)]">Tema</label>
                <input
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[var(--text-secondary)]">Duración (45–179 s)</label>
                <input
                  type="number"
                  min={45}
                  max={179}
                  value={targetDurationSec}
                  onChange={(e) => setTargetDurationSec(Number(e.target.value) || 60)}
                  className="mt-1 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--text-primary)]"
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-[var(--text-secondary)]">Video de mañana (opcional)</label>
              <input
                value={tomorrowTopic}
                onChange={(e) => setTomorrowTopic(e.target.value)}
                placeholder="Ej: qué pasaría si desaparece la gravedad durante 5 segundos"
                className="mt-1 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--text-primary)]"
              />
            </div>

            <button
              type="button"
              disabled={loading}
              onClick={() =>
                runStep(2, {
                  topic,
                  niche,
                  selectedHookIndex,
                  targetDurationSec,
                  tomorrowTopic,
                })
              }
              className="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-fg)] disabled:opacity-50"
            >
              {loading ? "Generando..." : "Generar 5 ganchos y guion"}
            </button>

            {step2 && (
              <div className="space-y-4">
                <div className="grid gap-2 md:grid-cols-5">
                  {step2.hooks.map((h) => (
                    <button
                      key={h.index}
                      type="button"
                      onClick={() => setSelectedHookIndex(h.index)}
                      className={`rounded-xl border p-3 text-left text-xs transition-colors ${
                        selectedHookIndex === h.index
                          ? "border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--text-primary)]"
                          : "border-[var(--border-strong)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                      }`}
                    >
                      <div className="flex items-center justify-between text-[10px] font-bold uppercase text-[var(--accent)]">
                        <span>{h.angleLabel}</span>
                        <span>~{h.estSeconds}s</span>
                      </div>
                      <p className="mt-1.5 font-semibold text-[var(--text-primary)]">{h.text}</p>
                    </button>
                  ))}
                </div>
                <div>
                  <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                    <span>Guion editable ({step2.wordCount} palabras · ~{step2.estimatedDurationSec}s / máx 179s)</span>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          runStep(2, {
                            topic,
                            niche,
                            selectedHookIndex,
                            targetDurationSec,
                            tomorrowTopic,
                            editedScriptText: editedScript,
                          })
                        }
                        className="rounded border border-[var(--accent)] px-2.5 py-1 font-semibold text-[var(--accent)]"
                      >
                        Guardar guion editado
                      </button>
                      <button
                        type="button"
                        disabled={loading}
                        onClick={async () => {
                          setLoading(true);
                          setNotice(null);
                          try {
                            const res = await fetch("/api/channel-agent", {
                              method: "POST",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({
                                action: "export_to_production",
                                targetSlug: agentState.projectSlug,
                                input: {
                                  topic,
                                  title: step3?.titles?.[selectedTitleIndex]?.title || topic,
                                  niche,
                                  thumbnailText: step3?.thumbnailText || customThumbText,
                                  scriptText: editedScript || step2.scriptText,
                                },
                              }),
                            });
                            const d = await res.json();
                            if (!res.ok) throw new Error(d.error ?? "No se pudo exportar.");
                            setNotice({
                              kind: "ok",
                              text: `Exportado a ${d.scriptPath}. Ejecuta localmente: ${d.renderCommand}`,
                            });
                          } catch (err) {
                            setNotice({
                              kind: "error",
                              text: err instanceof Error ? err.message : "Error exportando a producción.",
                            });
                          } finally {
                            setLoading(false);
                          }
                        }}
                        className="rounded border border-emerald-500/50 bg-emerald-500/10 px-2.5 py-1 font-semibold text-emerald-300"
                      >
                        Exportar a proyecto local (Remotion)
                      </button>
                    </div>
                  </div>
                  <textarea
                    rows={6}
                    value={editedScript || step2.scriptText}
                    onChange={(e) => setEditedScript(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] p-3 text-xs text-[var(--text-primary)]"
                  />
                  <p className="mt-1 text-xs text-emerald-300">Cierre: {step2.tomorrowPromise}</p>
                </div>
              </div>
            )}
          </section>
        )}

        {/* PASO 3: TÍTULO + MINIATURA */}
        {activeStep === 3 && (
          <section className="space-y-4 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-card)] p-5">
            <div>
              <h2 className="text-lg font-bold text-[var(--text-primary)]">3. Título + miniatura vertical (máx 3 palabras)</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                3 títulos con número grande y portada vertical 9:16 legible en celular (render Remotion local).
              </p>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-[var(--text-secondary)]">
                  Texto de miniatura ({thumbWordCount}/3 palabras máx.)
                </label>
                <input
                  value={customThumbText}
                  onChange={(e) => setCustomThumbText(e.target.value)}
                  placeholder="Ej: CERO FRICCIÓN"
                  className="mt-1 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--text-primary)]"
                />
                {thumbWordCount > 3 && (
                  <p className="mt-1 text-[11px] text-amber-300">Se recortará automáticamente a 3 palabras al guardar.</p>
                )}
              </div>
              <div className="flex items-end">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() =>
                    runStep(3, {
                      topic,
                      niche,
                      scriptText: editedScript || step2?.scriptText || "",
                      selectedTitleIndex,
                      customThumbnailText: customThumbText,
                    })
                  }
                  className="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-fg)] disabled:opacity-50"
                >
                  {loading ? "Generando..." : "Generar títulos y portada"}
                </button>
              </div>
            </div>

            {step3 && (
              <div className="grid gap-5 md:grid-cols-3">
                <div className="space-y-2 md:col-span-2">
                  {step3.titles.map((t) => (
                    <button
                      key={t.index}
                      type="button"
                      onClick={() => setSelectedTitleIndex(t.index)}
                      className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left ${
                        selectedTitleIndex === t.index
                          ? "border-[var(--accent)] bg-[var(--accent)]/15"
                          : "border-[var(--border-strong)] bg-[var(--bg-subtle)]"
                      }`}
                    >
                      <span className="min-w-[64px] rounded-lg bg-black/40 px-2 py-1.5 text-center text-lg font-black text-[var(--accent)]">
                        {t.bigNumber}
                      </span>
                      <span className="text-sm font-bold text-[var(--text-primary)]">{t.title}</span>
                    </button>
                  ))}
                </div>

                {/* Vista previa portada vertical 9:16 legible en celular */}
                <div className="flex justify-center">
                  <div
                    className="relative flex aspect-[9/16] w-[200px] flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-[var(--border-strong)] p-4 text-center shadow-lg"
                    style={{
                      backgroundColor: step3.verticalCover.palette.bg60,
                      backgroundImage: thumbPath ? `linear-gradient(to bottom, rgba(0,0,0,0.45), rgba(0,0,0,0.7)), url(${thumbPath})` : undefined,
                      backgroundSize: "cover",
                      backgroundPosition: "center",
                    }}
                  >
                    <span
                      className="rounded-lg px-2 py-1 text-2xl font-black leading-tight tracking-tight drop-shadow-[0_4px_12px_rgba(0,0,0,0.9)]"
                      style={{ color: step3.verticalCover.palette.accent10 }}
                    >
                      {step3.thumbnailText}
                    </span>
                    <span className="absolute bottom-3 rounded bg-black/60 px-2 py-0.5 text-[9px] text-white/80">
                      1080×1920 · Zona segura móvil
                    </span>
                  </div>
                </div>
              </div>
            )}
          </section>
        )}

        {/* PASO 4: DÓNDE CORTAR */}
        {activeStep === 4 && (
          <section className="space-y-4 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-card)] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[var(--text-primary)]">4. Dónde cortar (segundo exacto)</h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Detecta pausas &gt; 0.4 s, frases largas y escenas sin movimiento o muy largas en <code>{agentState.projectSlug}</code>.
                </p>
              </div>
              <button
                type="button"
                disabled={loading}
                onClick={() => runStep(4, {})}
                className="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-fg)] disabled:opacity-50"
              >
                {loading ? "Analizando..." : "Analizar cortes del video"}
              </button>
            </div>

            {step4 && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                  <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] p-3">
                    <div className="text-[11px] text-[var(--text-secondary)]">Total marcadores</div>
                    <div className="text-xl font-black text-[var(--text-primary)]">{step4.counts.total}</div>
                  </div>
                  <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] p-3">
                    <div className="text-[11px] text-[var(--text-secondary)]">Pausas &gt; 0.4s</div>
                    <div className="text-xl font-black text-amber-300">{step4.counts.pauses}</div>
                  </div>
                  <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] p-3">
                    <div className="text-[11px] text-[var(--text-secondary)]">Frases largas</div>
                    <div className="text-xl font-black text-sky-300">{step4.counts.longSentences}</div>
                  </div>
                  <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] p-3">
                    <div className="text-[11px] text-[var(--text-secondary)]">Escenas estáticas/largas</div>
                    <div className="text-xl font-black text-rose-300">{step4.counts.staticScenes}</div>
                  </div>
                </div>
                <div className="overflow-x-auto rounded-xl border border-[var(--border-strong)]">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
                      <tr>
                        <th className="p-2.5">Segundo</th>
                        <th className="p-2.5">Tipo</th>
                        <th className="p-2.5">Detalle</th>
                        <th className="p-2.5">Qué hacer en Remotion</th>
                      </tr>
                    </thead>
                    <tbody>
                      {step4.markers.map((m, i) => (
                        <tr key={`${m.kind}-${m.atSec}-${i}`} className="border-t border-[var(--border-strong)]">
                          <td className="p-2.5 font-mono font-bold text-[var(--accent)]">{m.timecode}</td>
                          <td className="p-2.5">
                            <span className="rounded bg-white/10 px-2 py-0.5 text-[10px] font-semibold">
                              {m.kind === "pause" ? "Pausa" : m.kind === "long_sentence" ? "Frase larga" : "Escena lenta"}
                            </span>
                          </td>
                          <td className="p-2.5 text-[var(--text-primary)]">{m.detail}</td>
                          <td className="p-2.5 text-[var(--text-secondary)]">{m.recommendation}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>
        )}

        {/* PASO 5: RETENCIÓN CSV */}
        {activeStep === 5 && (
          <section className="space-y-4 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-card)] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[var(--text-primary)]">5. Retención (CSV de YouTube Studio)</h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Sube o pega el CSV real exportado de YouTube Studio para cruzar cada caída con el guion por segundo.
                </p>
              </div>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={handleCsvFile}
                className="text-xs text-[var(--text-secondary)]"
              />
            </div>
            <textarea
              rows={5}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              placeholder={"Posición del video (%),Retención de la audiencia (%)\n0,100\n10,82\n25,68\n50,51\n75,44\n100,32"}
              className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] p-3 font-mono text-xs text-[var(--text-primary)]"
            />
            <button
              type="button"
              disabled={loading || !csvText.trim()}
              onClick={() => runStep(5, { csvText })}
              className="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-fg)] disabled:opacity-50"
            >
              {loading ? "Cruzando con guion..." : "Analizar retención CSV"}
            </button>

            {step5 && (
              <div className="space-y-4">
                <div className="grid gap-3 md:grid-cols-3">
                  <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] p-3">
                    <div className="text-[11px] text-[var(--text-secondary)]">Mayor caída</div>
                    <div className="text-lg font-black text-rose-300">
                      {step5.worstDrop ? `-${step5.worstDrop.dropPct}% @ ${step5.worstDrop.timecode}` : "—"}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] p-3">
                    <div className="text-[11px] text-[var(--text-secondary)]">Retención promedio</div>
                    <div className="text-lg font-black text-[var(--text-primary)]">{step5.avgRetentionPct}%</div>
                  </div>
                  <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] p-3">
                    <div className="text-[11px] text-[var(--text-secondary)]">Origen de datos</div>
                    <div className="text-sm font-bold text-emerald-300">CSV usuario ({step5.rowCount} pts)</div>
                  </div>
                </div>

                {chartPath && (
                  <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] p-3">
                    <svg viewBox="0 0 560 150" className="h-[150px] w-full">
                      <line x1="16" y1="134" x2="544" y2="134" stroke="rgba(255,255,255,0.15)" />
                      <line x1="16" y1="75" x2="544" y2="75" stroke="rgba(255,255,255,0.08)" strokeDasharray="4 4" />
                      <path d={chartPath} fill="none" stroke="var(--accent)" strokeWidth="3" strokeLinejoin="round" />
                    </svg>
                  </div>
                )}

                <div className="space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
                    3 arreglos concretos para el siguiente video
                  </h3>
                  {step5.fixes.map((f) => (
                    <div key={f.order} className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] p-3 text-xs">
                      <div className="font-bold text-[var(--text-primary)]">
                        #{f.order} · {f.timecode} — {f.problem}
                      </div>
                      <div className="mt-1 text-emerald-300">→ {f.fixForNextVideo}</div>
                    </div>
                  ))}
                </div>

                {step5.dropPoints.length > 0 && (
                  <div className="overflow-x-auto rounded-xl border border-[var(--border-strong)]">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
                        <tr>
                          <th className="p-2.5">Segundo</th>
                          <th className="p-2.5">Caída</th>
                          <th className="p-2.5">Qué se estaba diciendo</th>
                        </tr>
                      </thead>
                      <tbody>
                        {step5.dropPoints.map((d, i) => (
                          <tr key={`${d.atSec}-${i}`} className="border-t border-[var(--border-strong)]">
                            <td className="p-2.5 font-mono font-bold text-[var(--accent)]">{d.timecode}</td>
                            <td className="p-2.5 font-mono text-rose-300">
                              {d.fromPct}% → {d.toPct}% (-{d.dropPct}%)
                            </td>
                            <td className="p-2.5 text-[var(--text-primary)]">&ldquo;{d.spokenText}&rdquo;</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </section>
        )}
      </div>
    </AppShell>
  );
};
