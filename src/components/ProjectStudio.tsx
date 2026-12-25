"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Player, type PlayerRef } from "@remotion/player";
import type { ProjectBundle } from "@/lib/projects";
import type { PipelineState, PublishingPackage, QualityControlReport } from "@/types/factory";
import { getFormatSpec } from "@/remotion/formats";
import { MainVideo } from "@/remotion/MainVideo";
import type {
  AspectRatio,
  BannerStyle,
  CameraMotion,
  CharacterAccessory,
  CharacterExpression,
  CharacterOutfit,
  CharacterPose,
  MainVideoProps,
  MusicMood,
  ProjectStatus,
  RenderJobRecord,
  ReviewNoteRecord,
  SceneCharacter,
  SceneEffect,
  SceneRecord,
  SceneTransition,
  SubtitleStyle,
} from "@/types/video";
import { AppShell } from "./AppShell";
import {
  ACCESSORY_OPTIONS,
  BACKGROUND_OPTIONS,
  BANNER_STYLE_OPTIONS,
  CAMERA_MOTION_OPTIONS,
  EFFECT_OPTIONS,
  EXPRESSION_OPTIONS,
  MUSIC_MOOD_OPTIONS,
  OUTFIT_OPTIONS,
  POSE_OPTIONS,
  STATUS_META,
  SUBTITLE_STYLE_OPTIONS,
  TRANSITION_OPTIONS,
} from "./statusConfig";

type ProjectStudioProps = {
  bundle: ProjectBundle;
};

type StudioTab = "script" | "scenes" | "notes" | "review" | "package";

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
  const router = useRouter();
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
  const [subtitleStyle, setSubtitleStyle] = useState<SubtitleStyle>(
    (bundle.project.metadata_json?.subtitle_style as SubtitleStyle | undefined) ||
      "viral_yellow"
  );
  const [musicMood, setMusicMood] = useState<MusicMood>(
    (bundle.project.metadata_json?.music_mood as MusicMood | undefined) ||
      "science_doc"
  );
  const [audioMixPath, setAudioMixPath] = useState<string | null>(
    (bundle.project.metadata_json?.audio_mix_path as string | undefined) ||
      bundle.audioReport?.outputPath ||
      null
  );
  const [audioReport, setAudioReport] = useState(bundle.audioReport);
  const [mixingAudio, setMixingAudio] = useState(false);
  const [runningQc, setRunningQc] = useState(false);
  const [contactSheetUrl, setContactSheetUrl] = useState<string | null>(
    bundle.contactSheetPath
  );
  const [retryingStage, setRetryingStage] = useState(false);
  const [buildingPackage, setBuildingPackage] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [viewerMode, setViewerMode] = useState<"mp4" | "live">(
    bundle.project.video_path ? "mp4" : "live"
  );
  const [activeTab, setActiveTab] = useState<StudioTab>(
    bundle.project.status === "correccion" ? "notes" : "scenes"
  );
  const [selectedSceneIndex, setSelectedSceneIndex] = useState(0);
  const [scriptDraft, setScriptDraft] = useState(bundle.project.script_text);

  const [newNoteText, setNewNoteText] = useState("");
  const [newNoteSceneOrder, setNewNoteSceneOrder] = useState<string>("general");

  const [savingStatus, setSavingStatus] = useState(false);
  const [savingScript, setSavingScript] = useState(false);
  const [savingScene, setSavingScene] = useState(false);
  const [addingNote, setAddingNote] = useState(false);
  const [startingRender, setStartingRender] = useState(false);
  const [deletingProject, setDeletingProject] = useState(false);
  const [freeingCloud, setFreeingCloud] = useState(false);
  const [feedback, setFeedback] = useState<{
    kind: "ok" | "error";
    text: string;
  } | null>(null);

  const cloudBytes = Number(project.metadata_json?.web_size_bytes) || 0;
  const cloudSizeMb = cloudBytes > 0 ? (cloudBytes / 1048576).toFixed(1) : null;
  const hasCloudMedia =
    Boolean(project.video_path && /^https?:\/\//i.test(project.video_path)) ||
    cloudBytes > 0;

  const handleFreeCloud = async () => {
    const ok = window.confirm(
      `¿Liberar archivos en Supabase Storage de "${project.title}"? Se borrará el MP4/audio de la nube para ahorrar espacio, pero el guion y las escenas se conservan.`
    );
    if (!ok) return;
    setFreeingCloud(true);
    try {
      const res = await fetch(`/api/projects/${project.id}?mode=storage`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "No se pudo liberar espacio.");
      if (data.project) {
        setProject(data.project);
      }
      setAudioMixPath(null);
      setViewerMode("live");
      showNotice(
        "ok",
        `Espacio liberado: ${data.removedStorageFiles ?? 0} archivo(s) borrados de Supabase Storage.`
      );
      router.refresh();
    } catch (error) {
      showNotice(
        "error",
        error instanceof Error ? error.message : "Error al liberar espacio."
      );
    } finally {
      setFreeingCloud(false);
    }
  };

  const handleDeleteProject = async () => {
    const ok = window.confirm(
      `¿Eliminar definitivamente "${project.title}"? Se borrarán el proyecto, sus escenas, sus notas y sus archivos en Supabase Storage.`
    );
    if (!ok) return;
    setDeletingProject(true);
    try {
      const res = await fetch(`/api/projects/${project.id}?mode=all`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "No se pudo eliminar.");
      router.push("/");
      router.refresh();
    } catch (error) {
      showNotice(
        "error",
        error instanceof Error ? error.message : "Error al eliminar proyecto."
      );
      setDeletingProject(false);
    }
  };

  const selectedScene = scenes[selectedSceneIndex] ?? null;

  const pendingNotes = useMemo(
    () => notes.filter((n) => !n.resolved),
    [notes]
  );
  const pendingNotesCount = pendingNotes.length;

  const correctionPromptText = useMemo(() => {
    const lines = [
      `/corregir-video ${project.slug}`,
      `Video: ${project.title}`,
    ];
    if (pendingNotes.length > 0) {
      lines.push("Notas pendientes:");
      for (const note of pendingNotes) {
        const target =
          note.scene_order !== null
            ? `Escena #${note.scene_order + 1}`
            : "General";
        lines.push(`- [${target}] ${note.note}`);
      }
    }
    return lines.join("\n");
  }, [pendingNotes, project.slug, project.title]);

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
      audioUrl: audioMixPath || project.audio_path,
      captions: bundle.captions,
      durationInFrames,
      aspectRatio,
      subtitleStyle,
    }),
    [scenes, audioMixPath, project.audio_path, bundle.captions, durationInFrames, aspectRatio, subtitleStyle]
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
      if (nextStatus === "correccion") {
        setActiveTab("notes");
        showNotice(
          "ok",
          `Video "${project.title}" marcado en Corrección. Agrega tus notas y copia la orden para Antigravity.`
        );
      } else {
        showNotice(
          "ok",
          `Estado actualizado a "${STATUS_META[nextStatus].label}".`
        );
      }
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
    setViewerMode("live");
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
            transition: selectedScene.transition,
            effect_id: selectedScene.effect_id,
            callout_text: selectedScene.callout_text,
            banner_style: selectedScene.banner_style,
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
        body: JSON.stringify({ projectId: project.id, aspectRatio, subtitleStyle }),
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

  const handleMixAudio = async () => {
    setMixingAudio(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/projects/${project.id}/mix-audio`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ musicMood }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "No se pudo mezclar el audio.");
      setAudioMixPath(data.audioMixPath);
      setAudioReport(data.audioReport);
      showNotice(
        "ok",
        `Audio mezclado (${musicMood}): ${data.audioReport?.sfxCount ?? 0} SFX, ducking activo.`
      );
    } catch (error) {
      showNotice(
        "error",
        error instanceof Error ? error.message : "Error al mezclar audio."
      );
    } finally {
      setMixingAudio(false);
    }
  };

  const handleRunQc = async () => {
    setRunningQc(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/projects/${project.id}/qc`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "No se pudo ejecutar QC.");
      if (data.qcReport) setQcReport(data.qcReport as QualityControlReport);
      if (data.contactSheetPath) setContactSheetUrl(String(data.contactSheetPath));
      showNotice(
        data.qcReport?.passed ? "ok" : "error",
        `QC 7 ejes completado: ${data.qcReport?.overallScore ?? "—"}/100 (${data.qcReport?.passed ? "PASS" : "FAIL"}).`
      );
    } catch (error) {
      showNotice(
        "error",
        error instanceof Error ? error.message : "Error al ejecutar QC."
      );
    } finally {
      setRunningQc(false);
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
    <AppShell
      rightSlot={
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={savingStatus || project.status === "correccion"}
            onClick={() => handleStatusChange("correccion")}
            className="min-h-[38px] rounded-xl border border-rose-500/40 bg-[var(--badge-err-bg)] px-3 py-1.5 text-xs font-bold text-[var(--badge-err-fg)] transition-opacity hover:opacity-90 disabled:opacity-45"
          >
            Corrección
          </button>
          <button
            type="button"
            disabled={savingStatus || project.status === "aprobado"}
            onClick={() => handleStatusChange("aprobado")}
            className="min-h-[38px] rounded-xl border border-[var(--border-strong)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)] disabled:opacity-45"
          >
            Aprobar
          </button>
          <button
            type="button"
            disabled={startingRender || isRendering || scenes.length === 0}
            onClick={handleStartRender}
            className="min-h-[38px] rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-black text-[var(--accent-fg)] transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {isRendering ? `Render (${activeJob?.progress ?? 0}%)...` : "Renderizar MP4"}
          </button>
        </div>
      }
      subHeader={
        <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)]">
          <div className="flex w-full flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs sm:px-6 lg:px-8">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <Link href="/" className="inline-flex items-center gap-1 font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="m15 18-6-6 6-6" />
                </svg>
                <span>Producción</span>
              </Link>
              <span className="text-[var(--text-muted)]">/</span>
              <h1 className="font-display truncate font-bold text-[var(--text-primary)]">{project.title}</h1>
              <span className="rounded-full bg-[var(--badge-warn-bg)] px-2 py-0.5 text-[10px] font-bold text-[var(--badge-warn-fg)]">
                {statusMeta.label}
              </span>
              <span className="font-mono text-[10px] text-[var(--text-muted)]">
                {project.slug} · {formatMs(durationInFrames * (1000 / 30))} · {scenes.length} escenas
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {qcReport ? (
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${qcReport.passed ? "bg-[var(--badge-ok-bg)] text-[var(--badge-ok-fg)]" : "bg-[var(--badge-err-bg)] text-[var(--badge-err-fg)]"}`}>
                  QC {qcReport.passed ? "PASS" : "FAIL"}
                </span>
              ) : null}
              {pipelineState && pipelineState.status !== "completed" ? (
                <button type="button" disabled={retryingStage} onClick={handleRetryStage} className="rounded-md border border-[var(--border-strong)] bg-[var(--bg-card)] px-2.5 py-1 text-[10px] font-bold text-[var(--text-primary)]">
                  {retryingStage ? "Reintentando..." : "Reintentar etapa"}
                </button>
              ) : null}
              {project.video_path ? (
                <a href={project.video_path} target="_blank" rel="noreferrer" className="rounded-md bg-[var(--badge-ok-bg)] px-2.5 py-1 text-[10px] font-bold text-[var(--badge-ok-fg)]">
                  Ver / Descargar MP4
                </a>
              ) : null}
              {hasCloudMedia ? (
                <>
                  {cloudSizeMb ? (
                    <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)]">
                      Nube: {cloudSizeMb} MB
                    </span>
                  ) : null}
                  <button
                    type="button"
                    disabled={freeingCloud}
                    onClick={handleFreeCloud}
                    className="rounded-md border border-[var(--border-strong)] bg-[var(--bg-card)] px-2.5 py-1 text-[10px] font-bold text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)] disabled:opacity-45"
                  >
                    {freeingCloud ? "Liberando..." : "Liberar nube"}
                  </button>
                </>
              ) : null}
              <button
                type="button"
                disabled={deletingProject}
                onClick={handleDeleteProject}
                className="rounded-md border border-rose-500/40 bg-[var(--badge-err-bg)] px-2.5 py-1 text-[10px] font-bold text-[var(--badge-err-fg)] hover:opacity-90 disabled:opacity-45"
              >
                {deletingProject ? "Eliminando..." : "Eliminar"}
              </button>
            </div>
          </div>
          {feedback || isRendering ? (
            <div aria-live="polite" className="border-t border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-2 text-xs sm:px-6 lg:px-8">
              <div className="w-full">
                {isRendering ? (
                  <div className="flex items-center gap-3">
                    <span className="font-semibold text-[var(--text-primary)]">Renderizando local: {activeJob?.progress ?? 0}%</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                      <div className="h-full rounded-full bg-[var(--accent)] transition-all duration-500" style={{ width: `${activeJob?.progress ?? 5}%` }} />
                    </div>
                  </div>
                ) : feedback ? (
                  <span className={feedback.kind === "ok" ? "font-medium text-[var(--badge-ok-fg)]" : "font-medium text-[var(--badge-err-fg)]"}>
                    {feedback.text}
                  </span>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[400px_1fr] xl:grid-cols-[430px_1fr]">
        {/* Columna izquierda: Reproductor MP4 Final / Editor Remotion en vivo */}
        <section className="flex flex-col items-center gap-3">
          {/* Selector de reproductor */}
          {project.video_path ? (
            <div
              role="tablist"
              aria-label="Modo de vista previa"
              className="flex w-full max-w-[380px] gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1 text-xs"
            >
              <button
                type="button"
                role="tab"
                aria-selected={viewerMode === "mp4"}
                onClick={() => setViewerMode("mp4")}
                className={`min-h-[36px] flex-1 rounded-lg px-3 py-1.5 font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                  viewerMode === "mp4"
                    ? "bg-[var(--bg-contrast)] text-[var(--bg-contrast-fg)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                MP4 Final (Audio Pro)
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={viewerMode === "live"}
                onClick={() => setViewerMode("live")}
                className={`min-h-[36px] flex-1 rounded-lg px-3 py-1.5 font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                  viewerMode === "live"
                    ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                Editor en vivo
              </button>
            </div>
          ) : null}

          <div className="flex w-full max-w-[380px] items-center justify-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1 text-xs">
            {(["9:16", "16:9", "1:1"] as AspectRatio[]).map((ratio) => (
              <button
                key={ratio}
                type="button"
                onClick={() => setSelectedAspectRatio(ratio)}
                className={`min-h-[34px] flex-1 rounded-lg px-2 py-1 font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                  selectedAspectRatio === ratio
                    ? "bg-[var(--bg-contrast)] text-[var(--bg-contrast-fg)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {ratio}
              </button>
            ))}
          </div>

          <div className="w-full max-w-[380px] overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-2xl shadow-black/50">
            {viewerMode === "mp4" && project.video_path ? (
              <video
                key={project.video_path}
                controls
                playsInline
                preload="metadata"
                poster={bundle.thumbnailUrl ?? undefined}
                src={project.video_path}
                className="block w-full bg-black"
                style={{
                  aspectRatio: `${formatSpec.width} / ${formatSpec.height}`,
                }}
              />
            ) : (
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
            )}
          </div>

          <div className="flex w-full max-w-[380px] flex-wrap justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2.5 text-[11px] text-[var(--text-secondary)]">
            <span>
              Audio:{" "}
              <strong className={audioMixPath || project.audio_path ? "text-emerald-300" : "text-[var(--text-muted)]"}>
                {audioMixPath ? "Mix Pro" : project.audio_path ? "Solo voz" : "Sin audio"}
              </strong>
            </span>
            <span>
              Subtítulos:{" "}
              <strong className={bundle.captions.length > 0 ? "text-emerald-300" : "text-rose-400"}>
                {bundle.captions.length > 0
                  ? `${bundle.captions.length} palabras`
                  : "0 palabras (alerta)"}
              </strong>
            </span>
            <span>{formatSpec.width}×{formatSpec.height} · 30 fps</span>
          </div>

          {/* Controles visuales 2.0 y Mezcla de Audio */}
          <div className="flex w-full max-w-[380px] flex-col gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3 text-xs">
            <label className="text-[11px] text-[var(--text-secondary)]">
              Estilo de subtítulos
              <select
                value={subtitleStyle}
                onChange={(e) => setSubtitleStyle(e.target.value as SubtitleStyle)}
                className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
              >
                {SUBTITLE_STYLE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>

            <div className="flex items-end gap-2">
              <label className="min-w-0 flex-1 text-[11px] text-[var(--text-secondary)]">
                Música de fondo
                <select
                  value={musicMood}
                  onChange={(e) => setMusicMood(e.target.value as MusicMood)}
                  className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
                >
                  {MUSIC_MOOD_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                disabled={mixingAudio || !project.audio_path}
                onClick={handleMixAudio}
                className="shrink-0 rounded-lg bg-[var(--bg-contrast)] px-3 py-1.5 text-[11px] font-bold text-[var(--bg-contrast-fg)] hover:opacity-90 disabled:opacity-45"
              >
                {mixingAudio ? "Mezclando..." : "Mezclar"}
              </button>
            </div>

            {(audioMixPath || project.audio_path) ? (
              <audio
                controls
                src={audioMixPath || project.audio_path || undefined}
                className="h-8 w-full"
              />
            ) : null}

            {audioReport ? (
              <p className="text-[10px] text-emerald-300">
                Mix QC {audioReport.passed ? "PASS" : "WARN"} · voz {audioReport.narrationRmsDb} dB · música {audioReport.musicRmsDb} dB · {audioReport.sfxCount} SFX
              </p>
            ) : null}
          </div>
        </section>

        {/* Columna derecha: Panel lateral con 3 pestañas */}
        <section className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)]">
          <nav role="tablist" aria-label="Paneles del estudio" className="flex overflow-x-auto border-b border-[var(--border-subtle)] bg-[var(--bg-card)]">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "script"}
              onClick={() => setActiveTab("script")}
              className={`min-h-[44px] flex-1 whitespace-nowrap px-4 py-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-inset ${
                activeTab === "script"
                  ? "border-b-2 border-[var(--border-strong)] bg-[var(--accent-soft)] font-bold text-[var(--text-primary)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              Guion
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "scenes"}
              onClick={() => setActiveTab("scenes")}
              className={`min-h-[44px] flex-1 whitespace-nowrap px-4 py-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-inset ${
                activeTab === "scenes"
                  ? "border-b-2 border-[var(--border-strong)] bg-[var(--accent-soft)] font-bold text-[var(--text-primary)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              Escenas ({scenes.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "notes"}
              onClick={() => setActiveTab("notes")}
              className={`min-h-[44px] flex-1 whitespace-nowrap px-4 py-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-inset ${
                activeTab === "notes"
                  ? "border-b-2 border-[var(--border-strong)] bg-[var(--accent-soft)] font-bold text-[var(--text-primary)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              Notas
              {pendingNotesCount > 0 ? (
                <span className="ml-2 rounded-full bg-[var(--badge-err-bg)] px-2 py-0.5 text-[10px] font-bold text-[var(--badge-err-fg)]">
                  {pendingNotesCount}
                </span>
              ) : null}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "review"}
              onClick={() => setActiveTab("review")}
              className={`min-h-[44px] flex-1 whitespace-nowrap px-4 py-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-inset ${
                activeTab === "review"
                  ? "border-b-2 border-[var(--border-strong)] bg-[var(--accent-soft)] font-bold text-[var(--text-primary)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              Revisión QC
              {typeof qcReport?.overallScore === "number" ? (
                <span
                  className={`ml-2 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    qcReport.passed
                      ? "bg-[var(--badge-ok-bg)] text-[var(--badge-ok-fg)]"
                      : "bg-[var(--badge-err-bg)] text-[var(--badge-err-fg)]"
                  }`}
                >
                  {qcReport.overallScore}
                </span>
              ) : null}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "package"}
              onClick={() => setActiveTab("package")}
              className={`min-h-[44px] flex-1 whitespace-nowrap px-4 py-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-inset ${
                activeTab === "package"
                  ? "border-b-2 border-[var(--border-strong)] bg-[var(--accent-soft)] font-bold text-[var(--text-primary)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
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
                    <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                      Guion de narración
                    </h2>
                    <p className="text-xs text-[var(--text-muted)]">
                      {scriptWordCount} palabras · Tema: {project.topic}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={savingScript}
                    onClick={handleSaveScript}
                    className="rounded-lg bg-[var(--bg-contrast)] px-3.5 py-1.5 text-xs font-semibold text-[var(--bg-contrast-fg)] hover:opacity-90 disabled:opacity-50"
                  >
                    {savingScript ? "Guardando..." : "Guardar guion"}
                  </button>
                </div>

                <textarea
                  value={scriptDraft}
                  onChange={(e) => setScriptDraft(e.target.value)}
                  rows={12}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4 text-sm leading-relaxed text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  placeholder="Escribe o edita el guion aquí..."
                />

                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4">
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    Metadatos y archivos locales
                  </h3>
                  <dl className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                    <div>
                      <dt className="text-[var(--text-muted)]">Título para redes</dt>
                      <dd className="text-[var(--text-primary)]">
                        {project.metadata_json?.social_title ?? "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[var(--text-muted)]">Voz</dt>
                      <dd className="font-mono text-[var(--text-primary)]">
                        {project.metadata_json?.voice ?? "es-MX-JorgeNeural"}
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-[var(--text-muted)]">Descripción</dt>
                      <dd className="text-[var(--text-secondary)]">
                        {project.metadata_json?.social_description ?? "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[var(--text-muted)]">Audio</dt>
                      <dd className="truncate font-mono text-[var(--text-secondary)]">
                        {project.audio_path ?? "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[var(--text-muted)]">Subtítulos</dt>
                      <dd className="truncate font-mono text-[var(--text-secondary)]">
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
                <div className="rounded-xl border border-dashed border-[var(--border-subtle)] py-14 text-center text-sm text-[var(--text-muted)]">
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
                              ? "border-[var(--border-strong)] bg-[var(--accent)] font-bold text-[var(--accent-fg)]"
                              : "border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:border-zinc-600"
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
                  <div className="grid grid-cols-1 gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                        Banner superior
                      </label>
                      <input
                        type="text"
                        value={selectedScene.banner_text ?? ""}
                        onChange={(e) =>
                          patchLocalScene(selectedSceneIndex, {
                            banner_text: e.target.value || null,
                          })
                        }
                        className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                        placeholder="Ej. EL SECRETO QUE NADIE TE DICE"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                        Globo de diálogo
                      </label>
                      <input
                        type="text"
                        value={selectedScene.speech_bubble ?? ""}
                        onChange={(e) =>
                          patchLocalScene(selectedSceneIndex, {
                            speech_bubble: e.target.value || null,
                          })
                        }
                        className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                        placeholder="Opcional"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                        Escenario
                      </label>
                      <select
                        value={selectedScene.background_id}
                        onChange={(e) =>
                          patchLocalScene(selectedSceneIndex, {
                            background_id: e.target.value,
                          })
                        }
                        className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                      >
                        {BACKGROUND_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                        Movimiento de cámara
                      </label>
                      <select
                        value={selectedScene.camera_motion}
                        onChange={(e) =>
                          patchLocalScene(selectedSceneIndex, {
                            camera_motion: e.target.value as CameraMotion,
                          })
                        }
                        className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                      >
                        {CAMERA_MOTION_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                        Inicio (ms)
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
                        className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                        Fin (ms)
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
                        className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                        Transición
                      </label>
                      <select
                        value={selectedScene.transition ?? "fade"}
                        onChange={(e) =>
                          patchLocalScene(selectedSceneIndex, {
                            transition: e.target.value as SceneTransition,
                          })
                        }
                        className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                      >
                        {TRANSITION_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                        Efecto visual
                      </label>
                      <select
                        value={selectedScene.effect_id ?? "none"}
                        onChange={(e) =>
                          patchLocalScene(selectedSceneIndex, {
                            effect_id: e.target.value as SceneEffect,
                          })
                        }
                        className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                      >
                        {EFFECT_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                        Estilo de banner
                      </label>
                      <select
                        value={selectedScene.banner_style ?? "default"}
                        onChange={(e) =>
                          patchLocalScene(selectedSceneIndex, {
                            banner_style: e.target.value as BannerStyle,
                          })
                        }
                        className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                      >
                        {BANNER_STYLE_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                        Etiqueta destacada (opcional)
                      </label>
                      <input
                        type="text"
                        value={selectedScene.callout_text ?? ""}
                        onChange={(e) =>
                          patchLocalScene(selectedSceneIndex, {
                            callout_text: e.target.value || null,
                          })
                        }
                        className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                        placeholder="Ej. 1,670 KM/H"
                      />
                    </div>
                  </div>

                  {/* Personajes en la escena */}
                  {selectedScene.characters_json.length > 0 ? (
                    <div className="flex flex-col gap-3">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                        Personajes ({selectedScene.characters_json.length})
                      </h3>
                      {selectedScene.characters_json.map((char, charIdx) => (
                        <div
                          key={`${char.id}-${charIdx}`}
                          className="grid grid-cols-2 gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3.5 sm:grid-cols-4"
                        >
                          <div className="col-span-2 flex items-center justify-between sm:col-span-4">
                            <span className="font-mono text-xs font-semibold text-[var(--accent)]">
                              {char.id}
                            </span>
                            <label className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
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

                          <label className="text-[11px] text-[var(--text-secondary)]">
                            Emoción
                            <select
                              value={char.expression}
                              onChange={(e) =>
                                patchLocalCharacter(selectedSceneIndex, charIdx, {
                                  expression: e.target.value as CharacterExpression,
                                })
                              }
                              className="mt-1 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2 py-1.5 text-xs text-[var(--text-primary)]"
                            >
                              {EXPRESSION_OPTIONS.map((o) => (
                                <option key={o.value} value={o.value}>
                                  {o.label}
                                </option>
                              ))}
                            </select>
                          </label>

                          <label className="text-[11px] text-[var(--text-secondary)]">
                            Pose
                            <select
                              value={char.pose}
                              onChange={(e) =>
                                patchLocalCharacter(selectedSceneIndex, charIdx, {
                                  pose: e.target.value as CharacterPose,
                                })
                              }
                              className="mt-1 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2 py-1.5 text-xs text-[var(--text-primary)]"
                            >
                              {POSE_OPTIONS.map((o) => (
                                <option key={o.value} value={o.value}>
                                  {o.label}
                                </option>
                              ))}
                            </select>
                          </label>

                          <label className="text-[11px] text-[var(--text-secondary)]">
                            Outfit
                            <select
                              value={char.outfit}
                              onChange={(e) =>
                                patchLocalCharacter(selectedSceneIndex, charIdx, {
                                  outfit: e.target.value as CharacterOutfit,
                                })
                              }
                              className="mt-1 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2 py-1.5 text-xs text-[var(--text-primary)]"
                            >
                              {OUTFIT_OPTIONS.map((o) => (
                                <option key={o.value} value={o.value}>
                                  {o.label}
                                </option>
                              ))}
                            </select>
                          </label>

                          <label className="text-[11px] text-[var(--text-secondary)]">
                            Accesorio
                            <select
                              value={char.accessory}
                              onChange={(e) =>
                                patchLocalCharacter(selectedSceneIndex, charIdx, {
                                  accessory: e.target.value as CharacterAccessory,
                                })
                              }
                              className="mt-1 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2 py-1.5 text-xs text-[var(--text-primary)]"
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

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
                    <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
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
                      className="rounded-lg bg-[var(--bg-contrast)] px-4 py-2 text-xs font-bold text-[var(--bg-contrast-fg)] hover:opacity-90 disabled:opacity-50"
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
                {/* Ticket claro de orden de corrección para Antigravity */}
                <div className="flex flex-col gap-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="text-sm font-bold text-[var(--text-primary)]">
                        Notas para corregir este video
                      </h2>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
                        <span>
                          Video:{" "}
                          <strong className="text-[var(--text-primary)]">
                            {project.title}
                          </strong>
                        </span>
                        <span className="rounded border border-[var(--border-subtle)] bg-[var(--bg-card)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-primary)]">
                          {project.slug}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            pendingNotesCount > 0
                              ? "bg-[var(--badge-err-bg)] text-[var(--badge-err-fg)]"
                              : "bg-[var(--badge-ok-bg)] text-[var(--badge-ok-fg)]"
                          }`}
                        >
                          {pendingNotesCount}{" "}
                          {pendingNotesCount === 1
                            ? "nota pendiente"
                            : "notas pendientes"}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyText("fix-cmd", correctionPromptText)
                      }
                      className="min-h-[38px] shrink-0 rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-bold text-[var(--accent-fg)] transition-opacity hover:opacity-90"
                    >
                      {copiedKey === "fix-cmd"
                        ? "Orden copiada · Pégala en Antigravity"
                        : "Copiar orden de corrección"}
                    </button>
                  </div>

                  <pre className="overflow-x-auto whitespace-pre-wrap rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3 font-mono text-[11px] leading-relaxed text-[var(--text-primary)]">
                    {correctionPromptText}
                  </pre>

                  <p className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
                    1) Escribe tus notas abajo (se guardan en Supabase). 2) Pulsa{" "}
                    <strong className="text-[var(--text-primary)]">
                      Copiar orden de corrección
                    </strong>{" "}
                    y pégala en el chat de Antigravity para que la IA edite este
                    video.
                  </p>
                </div>

                <form
                  onSubmit={handleAddNote}
                  className="flex flex-col gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                      Nueva nota para el agente
                    </h2>
                    <select
                      value={newNoteSceneOrder}
                      onChange={(e) => setNewNoteSceneOrder(e.target.value)}
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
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
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={addingNote || !newNoteText.trim()}
                      className="rounded-lg bg-[var(--accent)] px-4 py-1.5 text-xs font-bold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
                    >
                      {addingNote ? "Agregando..." : "Agregar nota"}
                    </button>
                  </div>
                </form>

                {notes.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[var(--border-subtle)] py-10 text-center text-xs text-[var(--text-muted)]">
                    Sin notas de revisión todavía.
                  </div>
                ) : (
                  <div className="flex flex-col gap-2.5">
                    {notes.map((note) => (
                      <div
                        key={note.id}
                        className={`flex items-start justify-between gap-3 rounded-xl border p-3.5 ${
                          note.resolved
                            ? "border-[var(--border-subtle)] bg-[var(--bg-subtle)] opacity-65"
                            : "border-rose-500/25 bg-[var(--bg-subtle)]"
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="mb-1 flex flex-wrap items-center gap-2">
                            <span className="rounded bg-[var(--bg-subtle)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)]">
                              {note.scene_order !== null
                                ? `Escena #${note.scene_order + 1}`
                                : "General"}
                            </span>
                            {note.resolved ? (
                              <span className="rounded bg-[var(--badge-ok-bg)] px-2 py-0.5 text-[10px] font-semibold text-[var(--badge-ok-fg)]">
                                Resuelta
                              </span>
                            ) : (
                              <span className="rounded bg-[var(--badge-err-bg)] px-2 py-0.5 text-[10px] font-semibold text-[var(--badge-err-fg)]">
                                Pendiente
                              </span>
                            )}
                            <span className="text-[10px] text-[var(--text-muted)]">
                              {formatDate(note.created_at)}
                            </span>
                          </div>
                          <p className="text-sm text-[var(--text-primary)]">{note.note}</p>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleToggleNoteResolved(note)}
                          className="shrink-0 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-card)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:border-zinc-500"
                        >
                          {note.resolved ? "Reabrir" : "Resolver"}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : null}

            {/* TAB: REVISIÓN AUDIOVISUAL QC 7 EJES */}
            {activeTab === "review" ? (
              <div className="flex flex-col gap-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                      Revisión Audiovisual · Control de Calidad 7 Ejes
                    </h2>
                    <p className="text-xs text-[var(--text-muted)]">
                      Evalúa técnica, imagen, audio, narrativa, subtítulos, edición y preparación social.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={runningQc || !project.video_path}
                      onClick={handleRunQc}
                      className="rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-bold text-[var(--accent-fg)] hover:opacity-90 disabled:opacity-45"
                    >
                      {runningQc ? "Analizando MP4..." : "Ejecutar QC 7 ejes"}
                    </button>
                  </div>
                </div>

                {/* Alerta de subtítulos vacíos */}
                {bundle.subtitleStatus.hasWarning ? (
                  <div className="rounded-xl border border-rose-500/40 bg-[var(--badge-err-bg)] p-3.5 text-xs text-[var(--badge-err-fg)]">
                    <strong className="font-bold">Alerta de subtítulos (0 palabras): </strong>
                    {bundle.subtitleStatus.warningMessage}
                  </div>
                ) : null}

                {/* Puntuación global + 7 ejes */}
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
                      {qcReport.visual?.subtitleVisibleRatio !== undefined &&
                      qcReport.visual?.subtitleVisibleRatio !== null ? (
                        <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1 text-[10px] font-semibold text-[var(--text-secondary)]">
                          Subtítulos visibles: {Math.round(qcReport.visual.subtitleVisibleRatio * 100)}% frames
                        </span>
                      ) : null}
                    </div>

                    {qcReport.scores ? (
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {(
                          [
                            ["technical", "Calidad técnica"],
                            ["visual", "Calidad visual"],
                            ["audio", "Calidad de audio"],
                            ["narrative", "Calidad narrativa"],
                            ["subtitles", "Calidad de subtítulos"],
                            ["editing", "Calidad de edición"],
                            ["social_readiness", "Preparación redes"],
                          ] as const
                        ).map(([key, label]) => {
                          const score = qcReport.scores?.[key] ?? 0;
                          const barColor =
                            score >= 80
                              ? "bg-emerald-500"
                              : score >= 65
                                ? "bg-amber-400"
                                : "bg-rose-500";
                          return (
                            <div key={key} className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] p-2.5">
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

                    {/* Defectos detectados */}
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

                {/* Audio inspector */}
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                      Inspector de audio y mezcla
                    </h3>
                    <button
                      type="button"
                      disabled={mixingAudio || !project.audio_path}
                      onClick={handleMixAudio}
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

                {/* Hoja de contacto 3x3 */}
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

                {/* Inspector de subtítulos */}
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4">
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                      Subtítulos sincronizados ({bundle.captions.length} palabras)
                    </h3>
                    <span className="text-[10px] text-[var(--text-muted)]">
                      Clic en una palabra para saltar en el editor en vivo
                    </span>
                  </div>
                  {bundle.captions.length === 0 ? (
                    <p className="text-xs text-[var(--badge-err-fg)]">
                      No hay subtítulos cargados en este entorno.
                    </p>
                  ) : (
                    <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] p-2.5">
                      {bundle.captions.map((w, idx) => (
                        <button
                          key={`${w.word}-${w.startMs}-${idx}`}
                          type="button"
                          onClick={() => {
                            setViewerMode("live");
                            const frame = Math.floor((w.startMs / 1000) * 30);
                            playerRef.current?.seekTo(frame);
                          }}
                          className="rounded border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] text-[var(--text-primary)] hover:border-[var(--accent)]"
                          title={`${(w.startMs / 1000).toFixed(2)}s - ${(w.endMs / 1000).toFixed(2)}s`}
                        >
                          {w.word}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Comparador de versiones */}
                {bundle.relatedVersions.length > 0 ? (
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
                          {bundle.relatedVersions.map((ver) => {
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
            ) : null}

            {/* TAB: PAQUETE DE PUBLICACIÓN */}
            {activeTab === "package" ? (
              <div className="flex flex-col gap-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                      Paquete de publicación manual asistida
                    </h2>
                    <p className="text-xs text-[var(--text-muted)]">
                      Copia título, descripción y hashtags por plataforma. No sube nada sin tu autorización.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={buildingPackage}
                    onClick={handleBuildPackage}
                    className="rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-bold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
                  >
                    {buildingPackage ? "Generando..." : "Generar / Actualizar Paquete"}
                  </button>
                </div>

                {!publishingPackage ? (
                  <div className="rounded-xl border border-dashed border-[var(--border-subtle)] py-12 text-center text-xs text-[var(--text-muted)]">
                    Aún no se ha generado el paquete de publicación ni la miniatura. Haz clic en el botón superior para crearlos.
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4">
                      {publishingPackage.thumbnailPath ? (
                        <img
                          src={publishingPackage.thumbnailPath}
                          alt="Miniatura del video"
                          className="h-28 w-auto rounded-lg border border-[var(--border-strong)] object-cover"
                        />
                      ) : null}
                      <div className="flex flex-wrap gap-2 text-xs">
                        <a
                          href={publishingPackage.videoPath}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-card)] px-3 py-1.5 font-medium hover:border-zinc-500"
                        >
                          MP4 ({publishingPackage.videoPath})
                        </a>
                        {publishingPackage.subtitlesSrtPath ? (
                          <a
                            href={publishingPackage.subtitlesSrtPath}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-card)] px-3 py-1.5 font-medium hover:border-zinc-500"
                          >
                            Subtítulos .SRT
                          </a>
                        ) : null}
                      </div>
                    </div>

                    {bundle.contactSheetPath ? (
                      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4">
                        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                          Hoja de contacto QC (9 fotogramas reales)
                        </h3>
                        <img
                          src={bundle.contactSheetPath}
                          alt="Hoja de contacto QC"
                          className="w-full max-w-xl rounded-lg border border-[var(--border-subtle)]"
                        />
                      </div>
                    ) : null}

                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      {(["tiktok", "youtube", "instagram", "facebook"] as const).map((plat) => {
                        const variant = publishingPackage.platforms[plat];
                        if (!variant) return null;
                        const copyBody = `${variant.description}\n\n${variant.hashtags.join(" ")}`.trim();
                        return (
                          <div
                            key={plat}
                            className="flex flex-col gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
                                {plat}
                              </span>
                              <span className="text-[10px] text-[var(--text-muted)]">
                                Formato sugerido: {variant.recommendedFormat}
                              </span>
                            </div>
                            <p className="text-xs font-semibold text-[var(--text-primary)]">{variant.title}</p>
                            <p className="whitespace-pre-line text-xs text-[var(--text-secondary)]">
                              {variant.description}
                            </p>
                            <p className="text-[11px] text-sky-300">
                              {variant.hashtags.join(" ")}
                            </p>
                            <div className="mt-auto flex flex-wrap gap-2 pt-2">
                              <button
                                type="button"
                                onClick={() => handleCopyText(`${plat}-title`, variant.title)}
                                className="rounded-md border border-[var(--border-strong)] bg-[var(--bg-card)] px-2.5 py-1 text-[11px] font-medium hover:border-zinc-500"
                              >
                                {copiedKey === `${plat}-title` ? "Título copiado" : "Copiar título"}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleCopyText(`${plat}-body`, copyBody)}
                                className="rounded-md border border-[var(--border-strong)] bg-[var(--bg-card)] px-2.5 py-1 text-[11px] font-medium hover:border-zinc-500"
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
      </div>
    </AppShell>
  );
};
