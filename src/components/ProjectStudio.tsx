"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Player, type PlayerRef } from "@remotion/player";
import type { ProjectBundle } from "@/lib/projects";
import type { PipelineState, PublishingPackage, QualityControlReport } from "@/types/factory";
import { getFormatSpec } from "@/remotion/formats";
import { MainVideo } from "@/remotion/MainVideo";
import type {
  AspectRatio,
  CameraMotion,
  CharacterAccessory,
  CharacterExpression,
  CharacterOutfit,
  CharacterPose,
  MainVideoProps,
  ProjectStatus,
  RenderJobRecord,
  ReviewNoteRecord,
  SceneCharacter,
  SceneEffect,
  SceneRecord,
  SceneTransition,
} from "@/types/video";
import {
  ACCESSORY_OPTIONS,
  BACKGROUND_OPTIONS,
  CAMERA_MOTION_OPTIONS,
  EFFECT_OPTIONS,
  EXPRESSION_OPTIONS,
  OUTFIT_OPTIONS,
  POSE_OPTIONS,
  STATUS_META,
  TRANSITION_OPTIONS,
} from "./statusConfig";

type ProjectStudioProps = {
  bundle: ProjectBundle;
};

type StudioTab = "script" | "scenes" | "notes" | "package";

function formatMs(ms: number): string {
  return `${(ms / 1000).toFixed(1)}s`;
}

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

export const ProjectStudio: React.FC<ProjectStudioProps> = ({ bundle }) => {
  const playerRef = useRef<PlayerRef>(null);

  const [project, setProject] = useState(bundle.project);
  const [scenes, setScenes] = useState<SceneRecord[]>(bundle.scenes);
  const [notes, setNotes] = useState<ReviewNoteRecord[]>(bundle.review_notes);
  const [activeJob, setActiveJob] = useState<RenderJobRecord | null>(
    bundle.render_jobs[0] ?? null
  );
  const [pipelineState, setPipelineState] = useState<PipelineState | null>(
    bundle.pipelineState
  );
  const [qcReport, setQcReport] = useState<QualityControlReport | null>(
    bundle.qcReport
  );
  const [publishingPackage, setPublishingPackage] = useState<PublishingPackage | null>(
    bundle.publishingPackage
  );
  const [selectedAspectRatio, setSelectedAspectRatio] = useState<AspectRatio>(
    bundle.project.aspect_ratio ||
      (bundle.project.metadata_json?.aspect_ratio as AspectRatio | undefined) ||
      "9:16"
  );
  const [retryingStage, setRetryingStage] = useState(false);
  const [buildingPackage, setBuildingPackage] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<StudioTab>("scenes");
  const [selectedSceneIndex, setSelectedSceneIndex] = useState(0);
  const [scriptDraft, setScriptDraft] = useState(bundle.project.script_text);

  const [newNoteText, setNewNoteText] = useState("");
  const [newNoteSceneOrder, setNewNoteSceneOrder] = useState<string>("general");

  const [savingStatus, setSavingStatus] = useState(false);
  const [savingScript, setSavingScript] = useState(false);
  const [savingScene, setSavingScene] = useState(false);
  const [addingNote, setAddingNote] = useState(false);
  const [startingRender, setStartingRender] = useState(false);
  const [feedback, setFeedback] = useState<{
    kind: "ok" | "error";
    text: string;
  } | null>(null);

  const selectedScene = scenes[selectedSceneIndex] ?? null;

  const pendingNotesCount = useMemo(
    () => notes.filter((n) => !n.resolved).length,
    [notes]
  );

  const durationInFrames = useMemo(() => {
    const maxSceneEndMs = scenes.reduce(
      (max, s) => Math.max(max, Number(s.end_ms) || 0),
      0
    );
    const maxMs = Math.max(bundle.durationMs, maxSceneEndMs, 3000);
    return Math.max(30, Math.ceil((maxMs / 1000) * 30));
  }, [bundle.durationMs, scenes]);

  const aspectRatio: AspectRatio = selectedAspectRatio;
  const formatSpec = getFormatSpec(aspectRatio);

  const inputProps = useMemo<MainVideoProps>(
    () => ({
      scenes,
      audioUrl: project.audio_path,
      captions: bundle.captions,
      durationInFrames,
      aspectRatio,
    }),
    [scenes, project.audio_path, bundle.captions, durationInFrames, aspectRatio]
  );

  const isRendering =
    activeJob?.status === "queued" || activeJob?.status === "rendering";

  // Poll render job progress while queued/rendering
  useEffect(() => {
    if (!activeJob || !isRendering) return;
    const jobId = activeJob.id;

    const timer = window.setInterval(async () => {
      try {
        const res = await fetch(`/api/render?jobId=${encodeURIComponent(jobId)}`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = (await res.json()) as {
          job: RenderJobRecord;
          projectStatus: ProjectStatus | null;
          videoPath: string | null;
        };
        setActiveJob(data.job);
        if (data.projectStatus || data.videoPath) {
          setProject((prev) => ({
            ...prev,
            status: data.projectStatus ?? prev.status,
            video_path: data.videoPath ?? prev.video_path,
          }));
        }
        if (data.job.status === "done") {
          setFeedback({
            kind: "ok",
            text: `Render MP4 completado: ${data.job.output_path ?? "final.mp4"}`,
          });
        } else if (data.job.status === "failed") {
          setFeedback({
            kind: "error",
            text: `El render falló: ${data.job.error_log ?? "Error desconocido"}`,
          });
        }
      } catch {
        // Siguiente intento en el próximo tick
      }
    }, 2000);

    return () => window.clearInterval(timer);
  }, [activeJob, isRendering]);

  const showNotice = (kind: "ok" | "error", text: string) => {
    setFeedback({ kind, text });
  };

  const handleStatusChange = async (nextStatus: ProjectStatus) => {
    setSavingStatus(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/projects/${project.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "No se pudo actualizar el estado.");
      }
      setProject(data);
      showNotice(
        "ok",
        `Estado actualizado a "${STATUS_META[nextStatus].label}".`
      );
    } catch (error) {
      showNotice(
        "error",
        error instanceof Error ? error.message : "Error al cambiar estado."
      );
    } finally {
      setSavingStatus(false);
    }
  };

  const handleSaveScript = async () => {
    setSavingScript(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/projects/${project.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ script_text: scriptDraft }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "No se pudo guardar el guion.");
      }
      setProject(data);
      showNotice("ok", "Guion guardado en Supabase.");
    } catch (error) {
      showNotice(
        "error",
        error instanceof Error ? error.message : "Error al guardar guion."
      );
    } finally {
      setSavingScript(false);
    }
  };

  const patchLocalScene = (index: number, patch: Partial<SceneRecord>) => {
    setScenes((prev) =>
      prev.map((scene, i) => (i === index ? { ...scene, ...patch } : scene))
    );
  };

  const patchLocalCharacter = (
    sceneIndex: number,
    charIndex: number,
    patch: Partial<SceneCharacter>
  ) => {
    setScenes((prev) =>
      prev.map((scene, i) => {
        if (i !== sceneIndex) return scene;
        const nextChars = scene.characters_json.map((char, ci) =>
          ci === charIndex ? { ...char, ...patch } : char
        );
        return { ...scene, characters_json: nextChars };
      })
    );
  };

  const handleSelectScene = (index: number) => {
    setSelectedSceneIndex(index);
    const target = scenes[index];
    if (target && playerRef.current) {
      const targetFrame = Math.max(0, Math.round((target.start_ms / 1000) * 30));
      playerRef.current.seekTo(targetFrame);
    }
  };

  const handleSaveScene = async () => {
    if (!selectedScene || !selectedScene.id) {
      showNotice("error", "Esta escena no tiene ID en Supabase.");
      return;
    }
    if (selectedScene.end_ms <= selectedScene.start_ms) {
      showNotice("error", "end_ms debe ser mayor que start_ms.");
      return;
    }
    setSavingScene(true);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/projects/${project.id}/scenes/${selectedScene.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            banner_text: selectedScene.banner_text,
            speech_bubble: selectedScene.speech_bubble,
            background_id: selectedScene.background_id,
            camera_motion: selectedScene.camera_motion,
            start_ms: selectedScene.start_ms,
            end_ms: selectedScene.end_ms,
            characters_json: selectedScene.characters_json,
            is_approved: selectedScene.is_approved,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "No se pudo guardar la escena.");
      }
      setScenes((prev) =>
        prev.map((s) => (s.id === data.id ? (data as SceneRecord) : s))
      );
      showNotice("ok", `Escena #${selectedScene.scene_order + 1} guardada.`);
    } catch (error) {
      showNotice(
        "error",
        error instanceof Error ? error.message : "Error al guardar escena."
      );
    } finally {
      setSavingScene(false);
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNoteText.trim()) return;

    setAddingNote(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/projects/${project.id}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          note: newNoteText.trim(),
          scene_order:
            newNoteSceneOrder === "general" ? null : Number(newNoteSceneOrder),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "No se pudo crear la nota.");
      }
      setNotes((prev) => [data as ReviewNoteRecord, ...prev]);
      setNewNoteText("");
      showNotice("ok", "Nota de revisión agregada.");
    } catch (error) {
      showNotice(
        "error",
        error instanceof Error ? error.message : "Error al agregar nota."
      );
    } finally {
      setAddingNote(false);
    }
  };

  const handleToggleNoteResolved = async (note: ReviewNoteRecord) => {
    try {
      const res = await fetch(`/api/projects/${project.id}/notes`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ noteId: note.id, resolved: !note.resolved }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "No se pudo actualizar la nota.");
      }
      setNotes((prev) =>
        prev.map((n) => (n.id === note.id ? (data as ReviewNoteRecord) : n))
      );
    } catch (error) {
      showNotice(
        "error",
        error instanceof Error ? error.message : "Error al actualizar nota."
      );
    }
  };

  const handleStartRender = async () => {
    setStartingRender(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/render", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId: project.id, aspectRatio }),
      });
      const data = await res.json();
      if (!res.ok && res.status !== 409) {
        throw new Error(data.error ?? "No se pudo iniciar el renderizado.");
      }
      if (data.job) {
        setActiveJob(data.job as RenderJobRecord);
      }
      showNotice(
        "ok",
        res.status === 409
          ? "Ya había un render en curso; monitoreando progreso."
          : "Renderizado local iniciado con Remotion CLI."
      );
    } catch (error) {
      showNotice(
        "error",
        error instanceof Error ? error.message : "Error al renderizar MP4."
      );
    } finally {
      setStartingRender(false);
    }
  };

  const handleRetryStage = async () => {
    setRetryingStage(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/projects/${project.id}/retry-stage`, {
        method: "POST",
      });
      const data = await res.json();
      if (data.pipelineState) setPipelineState(data.pipelineState as PipelineState);
      if (data.qcReport) setQcReport(data.qcReport as QualityControlReport);
      if (data.publishingPackage) {
        setPublishingPackage(data.publishingPackage as PublishingPackage);
      }
      if (!res.ok) {
        throw new Error(data.error ?? "No se pudo reintentar la etapa.");
      }
      showNotice("ok", "Pipeline reanudado desde la última etapa pendiente/fallida.");
    } catch (error) {
      showNotice(
        "error",
        error instanceof Error ? error.message : "Error al reintentar etapa."
      );
    } finally {
      setRetryingStage(false);
    }
  };

  const handleBuildPackage = async () => {
    setBuildingPackage(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/projects/${project.id}/package`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "No se pudo generar el paquete.");
      }
      setPublishingPackage(data.publishingPackage as PublishingPackage);
      showNotice("ok", "Paquete de publicación y miniatura actualizados.");
    } catch (error) {
      showNotice(
        "error",
        error instanceof Error ? error.message : "Error al generar paquete."
      );
    } finally {
      setBuildingPackage(false);
    }
  };

  const handleCopyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      showNotice("error", "No se pudo copiar al portapapeles.");
    }
  };

  const statusMeta = STATUS_META[project.status];
  const scriptWordCount = scriptDraft.trim()
    ? scriptDraft.trim().split(/\s+/).length
    : 0;

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      {/* Barra superior de acciones */}
      <header className="sticky top-0 z-20 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-4 px-5 py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/"
              className="shrink-0 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:border-zinc-600 hover:text-zinc-100"
            >
              ← Dashboard
            </Link>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-base font-bold text-zinc-100">
                  {project.title}
                </h1>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium ${statusMeta.badgeClass}`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${statusMeta.dotClass}`} />
                  {statusMeta.label}
                </span>
                <span className="rounded border border-zinc-700/80 bg-zinc-800 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-zinc-300">
                  {project.format}
                </span>
              </div>
              <p className="truncate font-mono text-[11px] text-zinc-500">
                {project.slug} · {formatMs(durationInFrames * (1000 / 30))} ·{" "}
                {scenes.length} escenas
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={savingStatus || project.status === "correccion"}
              onClick={() => handleStatusChange("correccion")}
              className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-200 transition-colors hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-45"
            >
              Enviar a Corrección
            </button>
            <button
              type="button"
              disabled={savingStatus || project.status === "aprobado"}
              onClick={() => handleStatusChange("aprobado")}
              className="rounded-lg border border-sky-500/40 bg-sky-500/15 px-3.5 py-2 text-xs font-semibold text-sky-200 transition-colors hover:bg-sky-500/25 disabled:cursor-not-allowed disabled:opacity-45"
            >
              Aprobar
            </button>
            <button
              type="button"
              disabled={startingRender || isRendering || scenes.length === 0}
              onClick={handleStartRender}
              className="rounded-lg bg-amber-400 px-4 py-2 text-xs font-bold text-zinc-950 transition-colors hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isRendering ? `Renderizando (${activeJob?.progress ?? 0}%)...` : "Renderizar MP4"}
            </button>
          </div>
        </div>

        {/* Barra de feedback y progreso de render */}
        {feedback || isRendering || project.video_path || activeJob?.status === "failed" ? (
          <div className="border-t border-zinc-800/70 bg-zinc-900/60">
            <div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-3 px-5 py-2 text-xs">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                {isRendering ? (
                  <div className="flex min-w-[220px] flex-1 items-center gap-3">
                    <span className="shrink-0 font-medium text-amber-300">
                      Render local Remotion: {activeJob?.progress ?? 0}%
                    </span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-zinc-800">
                      <div
                        className="h-full rounded-full bg-amber-400 transition-all duration-500"
                        style={{ width: `${activeJob?.progress ?? 5}%` }}
                      />
                    </div>
                  </div>
                ) : feedback ? (
                  <span
                    className={
                      feedback.kind === "ok"
                        ? "text-emerald-300"
                        : "text-rose-300"
                    }
                  >
                    {feedback.text}
                  </span>
                ) : activeJob?.status === "failed" ? (
                  <span className="truncate text-rose-300">
                    Último render fallido: {activeJob.error_log}
                  </span>
                ) : (
                  <span className="text-zinc-400">
                    MP4 listo para revisión o descarga.
                  </span>
                )}
              </div>

              {project.video_path ? (
                <a
                  href={project.video_path}
                  target="_blank"
                  rel="noreferrer"
                  className="shrink-0 rounded-md border border-emerald-500/40 bg-emerald-500/15 px-3 py-1 font-semibold text-emerald-200 hover:bg-emerald-500/25"
                >
                  Ver / Descargar MP4
                </a>
              ) : null}
            </div>
          </div>
        ) : null}
        {/* Barra compacta de Pipeline y QC */}
        {pipelineState || qcReport ? (
          <div className="border-t border-zinc-800/60 bg-zinc-950/70">
            <div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-3 px-5 py-2 text-[11px]">
              <div className="flex flex-wrap items-center gap-3">
                {pipelineState ? (
                  <span className="text-zinc-300">
                    Pipeline:{" "}
                    <strong
                      className={
                        pipelineState.status === "failed"
                          ? "text-rose-300"
                          : pipelineState.status === "completed"
                            ? "text-emerald-300"
                            : "text-amber-300"
                      }
                    >
                      {pipelineState.status}
                    </strong>{" "}
                    (etapa: <code className="text-zinc-200">{pipelineState.currentStage}</code>)
                  </span>
                ) : null}
                {qcReport ? (
                  <span
                    className={`rounded-full px-2 py-0.5 font-semibold ${
                      qcReport.passed
                        ? "bg-emerald-500/15 text-emerald-300"
                        : "bg-rose-500/15 text-rose-300"
                    }`}
                  >
                    QC {qcReport.passed ? "PASS" : "FAIL"}
                    {qcReport.ffprobe.width
                      ? ` · ${qcReport.ffprobe.width}×${qcReport.ffprobe.height} @ ${qcReport.ffprobe.fps ?? 30}fps`
                      : ""}
                  </span>
                ) : null}
              </div>

              {pipelineState && pipelineState.status !== "completed" ? (
                <button
                  type="button"
                  disabled={retryingStage}
                  onClick={handleRetryStage}
                  className="rounded-md border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 font-semibold text-amber-200 hover:bg-amber-500/20 disabled:opacity-50"
                >
                  {retryingStage ? "Reintentando..." : "Reintentar etapa"}
                </button>
              ) : null}
            </div>
          </div>
        ) : null}
      </header>

      {/* Cuerpo principal: Player a la izquierda + Inspector con 3 pestañas a la derecha */}
      <main className="mx-auto grid max-w-[1500px] grid-cols-1 gap-6 px-5 py-6 lg:grid-cols-[minmax(320px,420px)_1fr]">
        {/* Columna izquierda: Remotion Player en vivo */}
        <section className="flex flex-col items-center gap-4">
          <div className="flex w-full max-w-[380px] items-center justify-center gap-1 rounded-xl border border-zinc-800 bg-zinc-900 p-1 text-xs">
            {(["9:16", "16:9", "1:1"] as AspectRatio[]).map((ratio) => (
              <button
                key={ratio}
                type="button"
                onClick={() => setSelectedAspectRatio(ratio)}
                className={`flex-1 rounded-lg px-2 py-1.5 font-semibold transition-colors ${
                  selectedAspectRatio === ratio
                    ? "bg-amber-400 text-zinc-950"
                    : "text-zinc-400 hover:text-zinc-100"
                }`}
              >
                {ratio}
              </button>
            ))}
          </div>

          <div className="w-full max-w-[380px] overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900 shadow-2xl shadow-black/50">
            <Player
              ref={playerRef}
              component={MainVideo}
              inputProps={inputProps}
              durationInFrames={durationInFrames}
              compositionWidth={formatSpec.width}
              compositionHeight={formatSpec.height}
              fps={formatSpec.fps}
              controls
              loop
              style={{
                width: "100%",
                aspectRatio: `${formatSpec.width} / ${formatSpec.height}`,
              }}
            />
          </div>

          <div className="flex w-full max-w-[380px] flex-wrap justify-between gap-2 rounded-xl border border-zinc-800/80 bg-zinc-900/50 px-3.5 py-2.5 text-[11px] text-zinc-400">
            <span>
              Audio:{" "}
              <strong className={project.audio_path ? "text-emerald-300" : "text-zinc-500"}>
                {project.audio_path ? "Cargado" : "Sin audio"}
              </strong>
            </span>
            <span>
              Subtítulos:{" "}
              <strong className={bundle.captions.length > 0 ? "text-emerald-300" : "text-zinc-500"}>
                {bundle.captions.length} palabras
              </strong>
            </span>
            <span>{formatSpec.width}×{formatSpec.height} · 30 fps</span>
          </div>
        </section>

        {/* Columna derecha: Panel lateral con 3 pestañas */}
        <section className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/50">
          <nav className="flex border-b border-zinc-800 bg-zinc-900/80">
            <button
              type="button"
              onClick={() => setActiveTab("script")}
              className={`flex-1 px-4 py-3 text-xs font-semibold transition-colors ${
                activeTab === "script"
                  ? "border-b-2 border-amber-400 text-amber-300"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Guion
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("scenes")}
              className={`flex-1 px-4 py-3 text-xs font-semibold transition-colors ${
                activeTab === "scenes"
                  ? "border-b-2 border-amber-400 text-amber-300"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Escenas ({scenes.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("notes")}
              className={`flex-1 px-4 py-3 text-xs font-semibold transition-colors ${
                activeTab === "notes"
                  ? "border-b-2 border-amber-400 text-amber-300"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Notas de Revisión
              {pendingNotesCount > 0 ? (
                <span className="ml-2 rounded-full bg-rose-500/20 px-2 py-0.5 text-[10px] text-rose-300">
                  {pendingNotesCount}
                </span>
              ) : null}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("package")}
              className={`flex-1 px-4 py-3 text-xs font-semibold transition-colors ${
                activeTab === "package"
                  ? "border-b-2 border-amber-400 text-amber-300"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Paquete
            </button>
          </nav>

          <div className="flex-1 p-5">
            {/* TAB: GUION */}
            {activeTab === "script" ? (
              <div className="flex flex-col gap-5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-zinc-100">
                      Guion de narración
                    </h2>
                    <p className="text-xs text-zinc-500">
                      {scriptWordCount} palabras · Tema: {project.topic}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={savingScript}
                    onClick={handleSaveScript}
                    className="rounded-lg bg-zinc-100 px-3.5 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-white disabled:opacity-50"
                  >
                    {savingScript ? "Guardando..." : "Guardar guion"}
                  </button>
                </div>

                <textarea
                  value={scriptDraft}
                  onChange={(e) => setScriptDraft(e.target.value)}
                  rows={12}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 p-4 text-sm leading-relaxed text-zinc-100 outline-none focus:border-amber-400/60"
                  placeholder="Escribe o edita el guion aquí..."
                />

                <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-4">
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                    Metadatos y archivos locales
                  </h3>
                  <dl className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                    <div>
                      <dt className="text-zinc-500">Título para redes</dt>
                      <dd className="text-zinc-200">
                        {project.metadata_json?.social_title ?? "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-zinc-500">Voz</dt>
                      <dd className="font-mono text-zinc-200">
                        {project.metadata_json?.voice ?? "es-MX-JorgeNeural"}
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-zinc-500">Descripción</dt>
                      <dd className="text-zinc-300">
                        {project.metadata_json?.social_description ?? "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-zinc-500">Audio</dt>
                      <dd className="truncate font-mono text-zinc-400">
                        {project.audio_path ?? "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-zinc-500">Subtítulos</dt>
                      <dd className="truncate font-mono text-zinc-400">
                        {project.captions_path ?? "—"}
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>
            ) : null}

            {/* TAB: ESCENAS */}
            {activeTab === "scenes" ? (
              scenes.length === 0 || !selectedScene ? (
                <div className="rounded-xl border border-dashed border-zinc-800 py-14 text-center text-sm text-zinc-500">
                  Este proyecto aún no tiene escenas registradas en Supabase.
                </div>
              ) : (
                <div className="flex flex-col gap-5">
                  {/* Selector de escenas */}
                  <div className="flex flex-wrap gap-2">
                    {scenes.map((scene, idx) => {
                      const isActive = idx === selectedSceneIndex;
                      return (
                        <button
                          key={scene.id ?? `scene-${scene.scene_order}`}
                          type="button"
                          onClick={() => handleSelectScene(idx)}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                            isActive
                              ? "border-amber-400 bg-amber-400/15 text-amber-200"
                              : "border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-600"
                          }`}
                        >
                          <span>#{scene.scene_order + 1}</span>
                          <span className="text-[10px] opacity-65">
                            {formatMs(scene.start_ms)}
                          </span>
                          {scene.is_approved ? (
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                          ) : null}
                        </button>
                      );
                    })}
                  </div>

                  {/* Formulario de escena seleccionada */}
                  <div className="grid grid-cols-1 gap-4 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-medium text-zinc-400">
                        Banner superior (`banner_text`)
                      </label>
                      <input
                        type="text"
                        value={selectedScene.banner_text ?? ""}
                        onChange={(e) =>
                          patchLocalScene(selectedSceneIndex, {
                            banner_text: e.target.value || null,
                          })
                        }
                        className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-amber-400/60"
                        placeholder="Ej. EL SECRETO QUE NADIE TE DICE"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-medium text-zinc-400">
                        Globo de diálogo (`speech_bubble`)
                      </label>
                      <input
                        type="text"
                        value={selectedScene.speech_bubble ?? ""}
                        onChange={(e) =>
                          patchLocalScene(selectedSceneIndex, {
                            speech_bubble: e.target.value || null,
                          })
                        }
                        className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-amber-400/60"
                        placeholder="Opcional"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-medium text-zinc-400">
                        Escenario (`background_id`)
                      </label>
                      <select
                        value={selectedScene.background_id}
                        onChange={(e) =>
                          patchLocalScene(selectedSceneIndex, {
                            background_id: e.target.value,
                          })
                        }
                        className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-amber-400/60"
                      >
                        {BACKGROUND_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-medium text-zinc-400">
                        Movimiento de cámara (`camera_motion`)
                      </label>
                      <select
                        value={selectedScene.camera_motion}
                        onChange={(e) =>
                          patchLocalScene(selectedSceneIndex, {
                            camera_motion: e.target.value as CameraMotion,
                          })
                        }
                        className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-amber-400/60"
                      >
                        {CAMERA_MOTION_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-medium text-zinc-400">
                        Inicio (`start_ms`)
                      </label>
                      <input
                        type="number"
                        min={0}
                        step={100}
                        value={selectedScene.start_ms}
                        onChange={(e) =>
                          patchLocalScene(selectedSceneIndex, {
                            start_ms: Number(e.target.value),
                          })
                        }
                        className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-amber-400/60"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-medium text-zinc-400">
                        Fin (`end_ms`)
                      </label>
                      <input
                        type="number"
                        min={100}
                        step={100}
                        value={selectedScene.end_ms}
                        onChange={(e) =>
                          patchLocalScene(selectedSceneIndex, {
                            end_ms: Number(e.target.value),
                          })
                        }
                        className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-amber-400/60"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-medium text-zinc-400">
                        Transición (`transition`)
                      </label>
                      <select
                        value={selectedScene.transition ?? "fade"}
                        onChange={(e) =>
                          patchLocalScene(selectedSceneIndex, {
                            transition: e.target.value as SceneTransition,
                          })
                        }
                        className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-amber-400/60"
                      >
                        {TRANSITION_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-medium text-zinc-400">
                        Efecto (`effect_id`)
                      </label>
                      <select
                        value={selectedScene.effect_id ?? "none"}
                        onChange={(e) =>
                          patchLocalScene(selectedSceneIndex, {
                            effect_id: e.target.value as SceneEffect,
                          })
                        }
                        className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-amber-400/60"
                      >
                        {EFFECT_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-medium text-zinc-400">
                        Etiqueta cinética (`callout_text`, opcional)
                      </label>
                      <input
                        type="text"
                        value={selectedScene.callout_text ?? ""}
                        onChange={(e) =>
                          patchLocalScene(selectedSceneIndex, {
                            callout_text: e.target.value || null,
                          })
                        }
                        className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-amber-400/60"
                        placeholder="Ej. 1,670 KM/H"
                      />
                    </div>
                  </div>

                  {/* Personajes en la escena */}
                  {selectedScene.characters_json.length > 0 ? (
                    <div className="flex flex-col gap-3">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                        Personajes ({selectedScene.characters_json.length})
                      </h3>
                      {selectedScene.characters_json.map((char, charIdx) => (
                        <div
                          key={`${char.id}-${charIdx}`}
                          className="grid grid-cols-2 gap-3 rounded-xl border border-zinc-800 bg-zinc-950/60 p-3.5 sm:grid-cols-4"
                        >
                          <div className="col-span-2 flex items-center justify-between sm:col-span-4">
                            <span className="font-mono text-xs font-semibold text-amber-300">
                              {char.id}
                            </span>
                            <label className="flex items-center gap-1.5 text-xs text-zinc-300">
                              <input
                                type="checkbox"
                                checked={Boolean(char.speaking)}
                                onChange={(e) =>
                                  patchLocalCharacter(
                                    selectedSceneIndex,
                                    charIdx,
                                    { speaking: e.target.checked }
                                  )
                                }
                              />
                              Habla
                            </label>
                          </div>

                          <label className="text-[11px] text-zinc-400">
                            Emoción
                            <select
                              value={char.expression}
                              onChange={(e) =>
                                patchLocalCharacter(selectedSceneIndex, charIdx, {
                                  expression: e.target.value as CharacterExpression,
                                })
                              }
                              className="mt-1 w-full rounded-md border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100"
                            >
                              {EXPRESSION_OPTIONS.map((o) => (
                                <option key={o.value} value={o.value}>
                                  {o.label}
                                </option>
                              ))}
                            </select>
                          </label>

                          <label className="text-[11px] text-zinc-400">
                            Pose
                            <select
                              value={char.pose}
                              onChange={(e) =>
                                patchLocalCharacter(selectedSceneIndex, charIdx, {
                                  pose: e.target.value as CharacterPose,
                                })
                              }
                              className="mt-1 w-full rounded-md border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100"
                            >
                              {POSE_OPTIONS.map((o) => (
                                <option key={o.value} value={o.value}>
                                  {o.label}
                                </option>
                              ))}
                            </select>
                          </label>

                          <label className="text-[11px] text-zinc-400">
                            Outfit
                            <select
                              value={char.outfit}
                              onChange={(e) =>
                                patchLocalCharacter(selectedSceneIndex, charIdx, {
                                  outfit: e.target.value as CharacterOutfit,
                                })
                              }
                              className="mt-1 w-full rounded-md border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100"
                            >
                              {OUTFIT_OPTIONS.map((o) => (
                                <option key={o.value} value={o.value}>
                                  {o.label}
                                </option>
                              ))}
                            </select>
                          </label>

                          <label className="text-[11px] text-zinc-400">
                            Accesorio
                            <select
                              value={char.accessory}
                              onChange={(e) =>
                                patchLocalCharacter(selectedSceneIndex, charIdx, {
                                  accessory: e.target.value as CharacterAccessory,
                                })
                              }
                              className="mt-1 w-full rounded-md border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100"
                            >
                              {ACCESSORY_OPTIONS.map((o) => (
                                <option key={o.value} value={o.value}>
                                  {o.label}
                                </option>
                              ))}
                            </select>
                          </label>
                        </div>
                      ))}
                    </div>
                  ) : null}

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800 pt-4">
                    <label className="flex items-center gap-2 text-xs text-zinc-300">
                      <input
                        type="checkbox"
                        checked={selectedScene.is_approved}
                        onChange={(e) =>
                          patchLocalScene(selectedSceneIndex, {
                            is_approved: e.target.checked,
                          })
                        }
                      />
                      Escena aprobada
                    </label>

                    <button
                      type="button"
                      disabled={savingScene}
                      onClick={handleSaveScene}
                      className="rounded-lg bg-zinc-100 px-4 py-2 text-xs font-bold text-zinc-950 hover:bg-white disabled:opacity-50"
                    >
                      {savingScene
                        ? "Guardando..."
                        : `Guardar escena #${selectedScene.scene_order + 1}`}
                    </button>
                  </div>
                </div>
              )
            ) : null}

            {/* TAB: NOTAS DE REVISIÓN */}
            {activeTab === "notes" ? (
              <div className="flex flex-col gap-5">
                <form
                  onSubmit={handleAddNote}
                  className="flex flex-col gap-3 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-sm font-semibold text-zinc-100">
                      Nueva nota para el agente
                    </h2>
                    <select
                      value={newNoteSceneOrder}
                      onChange={(e) => setNewNoteSceneOrder(e.target.value)}
                      className="rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-100"
                    >
                      <option value="general">General (todo el video)</option>
                      {scenes.map((scene) => (
                        <option
                          key={scene.scene_order}
                          value={String(scene.scene_order)}
                        >
                          Escena #{scene.scene_order + 1} ({formatMs(scene.start_ms)})
                        </option>
                      ))}
                    </select>
                  </div>

                  <textarea
                    value={newNoteText}
                    onChange={(e) => setNewNoteText(e.target.value)}
                    rows={3}
                    placeholder="Ej. En la escena 2 cambia el fondo a hospital y pon al personaje sorprendido..."
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-900 p-3 text-sm text-zinc-100 outline-none focus:border-amber-400/60"
                  />

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={addingNote || !newNoteText.trim()}
                      className="rounded-lg bg-amber-400 px-4 py-1.5 text-xs font-bold text-zinc-950 hover:bg-amber-300 disabled:opacity-50"
                    >
                      {addingNote ? "Agregando..." : "Agregar nota"}
                    </button>
                  </div>
                </form>

                {notes.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-zinc-800 py-10 text-center text-xs text-zinc-500">
                    Sin notas de revisión todavía.
                  </div>
                ) : (
                  <div className="flex flex-col gap-2.5">
                    {notes.map((note) => (
                      <div
                        key={note.id}
                        className={`flex items-start justify-between gap-3 rounded-xl border p-3.5 ${
                          note.resolved
                            ? "border-zinc-800/70 bg-zinc-950/30 opacity-65"
                            : "border-rose-500/25 bg-zinc-950/75"
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="mb-1 flex flex-wrap items-center gap-2">
                            <span className="rounded bg-zinc-800 px-2 py-0.5 text-[10px] font-semibold text-zinc-300">
                              {note.scene_order !== null
                                ? `Escena #${note.scene_order + 1}`
                                : "General"}
                            </span>
                            {note.resolved ? (
                              <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                                Resuelta
                              </span>
                            ) : (
                              <span className="rounded bg-rose-500/15 px-2 py-0.5 text-[10px] font-semibold text-rose-300">
                                Pendiente
                              </span>
                            )}
                            <span className="text-[10px] text-zinc-500">
                              {formatDate(note.created_at)}
                            </span>
                          </div>
                          <p className="text-sm text-zinc-200">{note.note}</p>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleToggleNoteResolved(note)}
                          className="shrink-0 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-[11px] font-medium text-zinc-300 hover:border-zinc-500"
                        >
                          {note.resolved ? "Reabrir" : "Resolver"}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : null}

            {/* TAB: PAQUETE DE PUBLICACIÓN */}
            {activeTab === "package" ? (
              <div className="flex flex-col gap-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold text-zinc-100">
                      Paquete de publicación manual asistida
                    </h2>
                    <p className="text-xs text-zinc-500">
                      Copia título, descripción y hashtags por plataforma. No sube nada sin tu autorización.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={buildingPackage}
                    onClick={handleBuildPackage}
                    className="rounded-lg bg-amber-400 px-3.5 py-2 text-xs font-bold text-zinc-950 hover:bg-amber-300 disabled:opacity-50"
                  >
                    {buildingPackage ? "Generando..." : "Generar / Actualizar Paquete"}
                  </button>
                </div>

                {!publishingPackage ? (
                  <div className="rounded-xl border border-dashed border-zinc-800 py-12 text-center text-xs text-zinc-500">
                    Aún no se ha generado `publishing_package.json`. Haz clic en el botón superior para crearlo junto con `thumbnail.png`.
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center gap-4 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
                      {publishingPackage.thumbnailPath ? (
                        <img
                          src={publishingPackage.thumbnailPath}
                          alt="Miniatura del video"
                          className="h-28 w-auto rounded-lg border border-zinc-700 object-cover"
                        />
                      ) : null}
                      <div className="flex flex-wrap gap-2 text-xs">
                        <a
                          href={publishingPackage.videoPath}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 font-medium hover:border-zinc-500"
                        >
                          MP4 ({publishingPackage.videoPath})
                        </a>
                        {publishingPackage.subtitlesSrtPath ? (
                          <a
                            href={publishingPackage.subtitlesSrtPath}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 font-medium hover:border-zinc-500"
                          >
                            Subtítulos .SRT
                          </a>
                        ) : null}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      {(["tiktok", "youtube", "instagram", "facebook"] as const).map((plat) => {
                        const variant = publishingPackage.platforms[plat];
                        if (!variant) return null;
                        const copyBody = `${variant.description}\n\n${variant.hashtags.join(" ")}`.trim();
                        return (
                          <div
                            key={plat}
                            className="flex flex-col gap-2.5 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                                {plat}
                              </span>
                              <span className="text-[10px] text-zinc-500">
                                Formato sugerido: {variant.recommendedFormat}
                              </span>
                            </div>
                            <p className="text-xs font-semibold text-zinc-100">{variant.title}</p>
                            <p className="whitespace-pre-line text-xs text-zinc-400">
                              {variant.description}
                            </p>
                            <p className="text-[11px] text-sky-300">
                              {variant.hashtags.join(" ")}
                            </p>
                            <div className="mt-auto flex flex-wrap gap-2 pt-2">
                              <button
                                type="button"
                                onClick={() => handleCopyText(`${plat}-title`, variant.title)}
                                className="rounded-md border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-[11px] font-medium hover:border-zinc-500"
                              >
                                {copiedKey === `${plat}-title` ? "Título copiado" : "Copiar título"}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleCopyText(`${plat}-body`, copyBody)}
                                className="rounded-md border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-[11px] font-medium hover:border-zinc-500"
                              >
                                {copiedKey === `${plat}-body` ? "Descripción copiada" : "Copiar descripción"}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            ) : null}
          </div>
        </section>
      </main>
    </div>
  );
};
