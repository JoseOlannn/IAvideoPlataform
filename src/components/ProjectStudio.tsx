"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { PlayerRef } from "@remotion/player";
import type { ProjectBundle } from "@/lib/projects";
import type {
  PipelineState,
  PublishingPackage,
  QualityControlReport,
} from "@/types/factory";
import type {
  AspectRatio,
  MainVideoProps,
  MusicMood,
  ProjectStatus,
  RenderJobRecord,
  ReviewNoteRecord,
  SceneCharacter,
  SceneRecord,
  SubtitleStyle,
} from "@/types/video";
import { AppShell } from "./AppShell";
import { STATUS_META } from "./statusConfig";
import { StudioAssetsTab } from "./studio/StudioAssetsTab";
import { StudioAudioTab } from "./studio/StudioAudioTab";
import { StudioNotesTab } from "./studio/StudioNotesTab";
import { StudioOverviewTab } from "./studio/StudioOverviewTab";
import { StudioPackageTab } from "./studio/StudioPackageTab";
import { StudioPlayerColumn } from "./studio/StudioPlayerColumn";
import { StudioReviewTab } from "./studio/StudioReviewTab";
import { StudioScenesTab } from "./studio/StudioScenesTab";
import { StudioScriptTab } from "./studio/StudioScriptTab";
import { StudioStoryboardTab } from "./studio/StudioStoryboardTab";
import { StudioSubtitlesTab } from "./studio/StudioSubtitlesTab";
import { StudioThumbnailsTab } from "./studio/StudioThumbnailsTab";

type ProjectStudioProps = {
  bundle: ProjectBundle;
};

type StudioTab =
  | "overview"
  | "script"
  | "storyboard"
  | "scenes"
  | "assets"
  | "audio"
  | "subtitles"
  | "thumbnails"
  | "review"
  | "notes"
  | "package";

function formatMs(ms: number): string {
  return `${(ms / 1000).toFixed(1)}s`;
}

export const ProjectStudio: React.FC<ProjectStudioProps> = ({ bundle }) => {
  const playerRef = useRef<PlayerRef>(null);
  const router = useRouter();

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
  const [publishingPackage, setPublishingPackage] =
    useState<PublishingPackage | null>(bundle.publishingPackage);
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
  const [contactSheetUrl, setContactSheetUrl] = useState<string | null>(
    bundle.contactSheetPath
  );
  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(
    bundle.thumbnailUrl
  );

  const [viewerMode, setViewerMode] = useState<"mp4" | "live">(
    bundle.project.video_path ? "mp4" : "live"
  );
  const [activeTab, setActiveTab] = useState<StudioTab>(
    bundle.project.status === "correccion" ? "notes" : "overview"
  );
  const [selectedSceneIndex, setSelectedSceneIndex] = useState(0);
  const [scriptDraft, setScriptDraft] = useState(bundle.project.script_text);
  const [newNoteText, setNewNoteText] = useState("");
  const [newNoteSceneOrder, setNewNoteSceneOrder] = useState<string>("general");

  const [mixingAudio, setMixingAudio] = useState(false);
  const [runningQc, setRunningQc] = useState(false);
  const [retryingStage, setRetryingStage] = useState(false);
  const [buildingPackage, setBuildingPackage] = useState(false);
  const [savingStatus, setSavingStatus] = useState(false);
  const [savingScript, setSavingScript] = useState(false);
  const [savingScene, setSavingScene] = useState(false);
  const [addingNote, setAddingNote] = useState(false);
  const [startingRender, setStartingRender] = useState(false);
  const [deletingProject, setDeletingProject] = useState(false);
  const [freeingCloud, setFreeingCloud] = useState(false);
  const [syncingCloud, setSyncingCloud] = useState(false);
  const [isRemoteHost, setIsRemoteHost] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    kind: "ok" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setIsRemoteHost(!/^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname));
    }
  }, []);

  const hasMp4 = Boolean(project.video_path && project.video_path.trim());

  const showNotice = (kind: "ok" | "error", text: string) => {
    setFeedback({ kind, text });
  };

  const cloudBytes = Number(project.metadata_json?.web_size_bytes) || 0;
  const cloudSizeMb = cloudBytes > 0 ? (cloudBytes / 1048576).toFixed(1) : null;
  const hasCloudMedia =
    Boolean(project.video_path && /^https?:\/\//i.test(project.video_path)) ||
    cloudBytes > 0;

  const pendingNotes = useMemo(() => notes.filter((n) => !n.resolved), [notes]);
  const pendingNotesCount = pendingNotes.length;

  const correctionPromptText = useMemo(() => {
    const lines = [`/corregir-video ${project.slug}`, `Video: ${project.title}`];
    if (pendingNotes.length > 0) {
      lines.push("Notas pendientes:");
      for (const note of pendingNotes) {
        const target =
          note.scene_order !== null ? `Escena #${note.scene_order + 1}` : "General";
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

  const inputProps = useMemo<MainVideoProps>(
    () => ({
      scenes,
      audioUrl: audioMixPath || project.audio_path,
      captions: bundle.captions,
      durationInFrames,
      aspectRatio: selectedAspectRatio,
      subtitleStyle,
    }),
    [scenes, audioMixPath, project.audio_path, bundle.captions, durationInFrames, selectedAspectRatio, subtitleStyle]
  );

  const isRendering =
    activeJob?.status === "queued" || activeJob?.status === "rendering";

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
          showNotice("ok", `Render MP4 completado: ${data.job.output_path ?? "final.mp4"}`);
        } else if (data.job.status === "failed") {
          showNotice("error", `El render falló: ${data.job.error_log ?? "Error desconocido"}`);
        }
      } catch {
        // Siguiente intento en el próximo tick
      }
    }, 2000);
    return () => window.clearInterval(timer);
  }, [activeJob, isRendering]);

  const handleSyncCloud = async () => {
    setSyncingCloud(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/projects/${project.id}/sync-cloud`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ crf: 25 }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "No se pudo subir a la nube.");
      if (data.project) setProject(data.project);
      if (data.sync?.thumbnailUrl) setThumbnailUrl(String(data.sync.thumbnailUrl));
      if (data.sync?.audioMixUrl) setAudioMixPath(String(data.sync.audioMixUrl));
      if (data.sync?.contactSheetUrl) setContactSheetUrl(String(data.sync.contactSheetUrl));
      setViewerMode("mp4");
      showNotice(
        "ok",
        `Subido a Supabase Storage: ${data.sync?.webMb ?? "?"} MB (${data.sync?.compressionPct ?? "?"}% comprimido). Ya se ve en Vercel.`
      );
      router.refresh();
    } catch (error) {
      showNotice("error", error instanceof Error ? error.message : "Error al subir a la nube.");
    } finally {
      setSyncingCloud(false);
    }
  };

  const handleFreeCloud = async () => {
    const ok = window.confirm(
      `¿Liberar archivos en Supabase Storage de "${project.title}"? Se borrará el MP4/audio de la nube, pero el guion y las escenas se conservan.`
    );
    if (!ok) return;
    setFreeingCloud(true);
    try {
      const res = await fetch(`/api/projects/${project.id}?mode=storage`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "No se pudo liberar espacio.");
      if (data.project) setProject(data.project);
      setAudioMixPath(null);
      setThumbnailUrl(null);
      setViewerMode("live");
      showNotice("ok", `Espacio liberado: ${data.removedStorageFiles ?? 0} archivo(s) borrados.`);
      router.refresh();
    } catch (error) {
      showNotice("error", error instanceof Error ? error.message : "Error al liberar espacio.");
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
      const res = await fetch(`/api/projects/${project.id}?mode=all`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "No se pudo eliminar.");
      router.push("/");
      router.refresh();
    } catch (error) {
      showNotice("error", error instanceof Error ? error.message : "Error al eliminar proyecto.");
      setDeletingProject(false);
    }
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
      if (!res.ok) throw new Error(data.error ?? "No se pudo actualizar el estado.");
      setProject(data);
      if (nextStatus === "correccion") setActiveTab("notes");
      showNotice("ok", `Estado actualizado a "${STATUS_META[nextStatus].label}".`);
    } catch (error) {
      showNotice("error", error instanceof Error ? error.message : "Error al cambiar estado.");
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
      if (!res.ok) throw new Error(data.error ?? "No se pudo guardar el guion.");
      setProject(data);
      showNotice("ok", "Guion guardado en Supabase.");
    } catch (error) {
      showNotice("error", error instanceof Error ? error.message : "Error al guardar guion.");
    } finally {
      setSavingScript(false);
    }
  };

  const patchLocalScene = (index: number, patch: Partial<SceneRecord>) => {
    setScenes((prev) => prev.map((s, i) => (i === index ? { ...s, ...patch } : s)));
  };

  const patchLocalCharacter = (
    sceneIndex: number,
    charIndex: number,
    patch: Partial<SceneCharacter>
  ) => {
    setScenes((prev) =>
      prev.map((scene, i) =>
        i !== sceneIndex
          ? scene
          : {
              ...scene,
              characters_json: scene.characters_json.map((c, ci) =>
                ci === charIndex ? { ...c, ...patch } : c
              ),
            }
      )
    );
  };

  const handleSelectScene = (index: number) => {
    setSelectedSceneIndex(index);
    setViewerMode("live");
    const target = scenes[index];
    if (target && playerRef.current) {
      playerRef.current.seekTo(Math.max(0, Math.round((target.start_ms / 1000) * 30)));
    }
  };

  const handleSaveScene = async () => {
    const selectedScene = scenes[selectedSceneIndex];
    if (!selectedScene?.id) {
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
      const res = await fetch(`/api/projects/${project.id}/scenes/${selectedScene.id}`, {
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
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "No se pudo guardar la escena.");
      setScenes((prev) => prev.map((s) => (s.id === data.id ? (data as SceneRecord) : s)));
      showNotice("ok", `Escena #${selectedScene.scene_order + 1} guardada.`);
    } catch (error) {
      showNotice("error", error instanceof Error ? error.message : "Error al guardar escena.");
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
          scene_order: newNoteSceneOrder === "general" ? null : Number(newNoteSceneOrder),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "No se pudo crear la nota.");
      setNotes((prev) => [data as ReviewNoteRecord, ...prev]);
      setNewNoteText("");
      showNotice("ok", "Nota de revisión agregada.");
    } catch (error) {
      showNotice("error", error instanceof Error ? error.message : "Error al agregar nota.");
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
      if (!res.ok) throw new Error(data.error ?? "No se pudo actualizar la nota.");
      setNotes((prev) => prev.map((n) => (n.id === note.id ? (data as ReviewNoteRecord) : n)));
    } catch (error) {
      showNotice("error", error instanceof Error ? error.message : "Error al actualizar nota.");
    }
  };

  const handleStartRender = async () => {
    setStartingRender(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/render", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId: project.id, aspectRatio: selectedAspectRatio, subtitleStyle }),
      });
      const data = await res.json();
      if (!res.ok && res.status !== 409) throw new Error(data.error ?? "No se pudo iniciar el renderizado.");
      if (data.job) setActiveJob(data.job as RenderJobRecord);
      showNotice("ok", res.status === 409 ? "Ya había un render en curso; monitoreando." : "Renderizado local iniciado.");
    } catch (error) {
      showNotice("error", error instanceof Error ? error.message : "Error al renderizar MP4.");
    } finally {
      setStartingRender(false);
    }
  };

  const handleRetryStage = async () => {
    setRetryingStage(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/projects/${project.id}/retry-stage`, { method: "POST" });
      const data = await res.json();
      if (data.pipelineState) setPipelineState(data.pipelineState as PipelineState);
      if (data.qcReport) setQcReport(data.qcReport as QualityControlReport);
      if (data.publishingPackage) setPublishingPackage(data.publishingPackage as PublishingPackage);
      if (!res.ok) throw new Error(data.error ?? "No se pudo reintentar la etapa.");
      showNotice("ok", "Pipeline reanudado.");
    } catch (error) {
      showNotice("error", error instanceof Error ? error.message : "Error al reintentar etapa.");
    } finally {
      setRetryingStage(false);
    }
  };

  const handleBuildPackage = async () => {
    setBuildingPackage(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/projects/${project.id}/package`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "No se pudo generar el paquete.");
      setPublishingPackage(data.publishingPackage as PublishingPackage);
      showNotice("ok", "Paquete de publicación actualizado.");
    } catch (error) {
      showNotice("error", error instanceof Error ? error.message : "Error al generar paquete.");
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
      showNotice("ok", `Audio mezclado (${musicMood}): ${data.audioReport?.sfxCount ?? 0} SFX.`);
    } catch (error) {
      showNotice("error", error instanceof Error ? error.message : "Error al mezclar audio.");
    } finally {
      setMixingAudio(false);
    }
  };

  const handleRunQc = async () => {
    setRunningQc(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/projects/${project.id}/qc`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "No se pudo ejecutar QC.");
      if (data.qcReport) setQcReport(data.qcReport as QualityControlReport);
      if (data.contactSheetPath) setContactSheetUrl(String(data.contactSheetPath));
      showNotice(
        data.qcReport?.passed ? "ok" : "error",
        `QC 7 ejes: ${data.qcReport?.overallScore ?? "—"}/100 (${data.qcReport?.passed ? "PASS" : "FAIL"}).`
      );
    } catch (error) {
      showNotice("error", error instanceof Error ? error.message : "Error al ejecutar QC.");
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
  const tabs: { id: StudioTab; label: string; badge?: React.ReactNode }[] = [
    { id: "overview", label: "Resumen" },
    { id: "script", label: "Guion" },
    { id: "storyboard", label: "Storyboard" },
    { id: "scenes", label: `Escenas (${scenes.length})` },
    { id: "assets", label: "Recursos" },
    { id: "audio", label: "Audio" },
    { id: "subtitles", label: "Subtítulos" },
    { id: "thumbnails", label: "Portadas" },
    {
      id: "review",
      label: "Revisión QC",
      badge:
        typeof qcReport?.overallScore === "number" ? (
          <span
            className={`ml-1.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
              qcReport.passed
                ? "bg-[var(--badge-ok-bg)] text-[var(--badge-ok-fg)]"
                : "bg-[var(--badge-err-bg)] text-[var(--badge-err-fg)]"
            }`}
          >
            {qcReport.overallScore}
          </span>
        ) : null,
    },
    {
      id: "notes",
      label: "Notas IA",
      badge:
        pendingNotesCount > 0 ? (
          <span className="ml-1.5 rounded-full bg-[var(--badge-err-bg)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--badge-err-fg)]">
            {pendingNotesCount}
          </span>
        ) : null,
    },
    { id: "package", label: "Paquete" },
  ];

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
            disabled={startingRender || isRendering || isRemoteHost || scenes.length === 0}
            title={
              isRemoteHost
                ? "El render pesado corre en tu PC local (localhost:3000)."
                : hasMp4
                  ? "Volver a renderizar final.mp4 localmente"
                  : "Renderizar final.mp4 localmente"
            }
            onClick={handleStartRender}
            className={`min-h-[38px] rounded-xl px-4 py-1.5 text-xs transition-opacity hover:opacity-90 disabled:opacity-50 ${
              hasMp4
                ? "border border-[var(--border-strong)] bg-[var(--bg-card)] font-bold text-[var(--text-primary)]"
                : "bg-[var(--accent)] font-black text-[var(--accent-fg)]"
            }`}
          >
            {isRendering
              ? `Render (${activeJob?.progress ?? 0}%)...`
              : isRemoteHost
                ? hasMp4
                  ? "Re-render (Solo PC)"
                  : "Render (Solo PC)"
                : hasMp4
                  ? "Re-renderizar MP4"
                  : "Renderizar MP4"}
          </button>
        </div>
      }
      subHeader={
        <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)]">
          <div className="flex w-full flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs sm:px-6 lg:px-8">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <Link href="/" className="inline-flex items-center gap-1 font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
                <span>← Producción</span>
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
                  {hasCloudMedia ? "MP4 en nube · Ver / Descargar" : "MP4 listo · Ver / Descargar"}
                </a>
              ) : null}
              <button
                type="button"
                disabled={syncingCloud || isRemoteHost}
                onClick={handleSyncCloud}
                title={
                  isRemoteHost
                    ? "Esta acción comprime y sube el MP4 desde tu PC local (localhost:3000)."
                    : "Comprime el MP4 local a 720p y lo sube a Supabase Storage para verlo en Vercel"
                }
                className="rounded-md border border-sky-500/40 bg-sky-500/10 px-2.5 py-1 text-[10px] font-bold text-sky-400 hover:bg-sky-500/20 disabled:opacity-45"
              >
                {syncingCloud
                  ? "Comprimiendo y subiendo..."
                  : isRemoteHost
                    ? hasCloudMedia
                      ? "Nube al día (subir en PC)"
                      : "Subir en PC local"
                    : hasCloudMedia
                      ? "Actualizar nube (720p)"
                      : "Subir a nube (720p)"}
              </button>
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
          ) : null}
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[400px_1fr] xl:grid-cols-[430px_1fr]">
        <StudioPlayerColumn
          playerRef={playerRef}
          project={project}
          thumbnailUrl={thumbnailUrl}
          viewerMode={viewerMode}
          onViewerModeChange={setViewerMode}
          selectedAspectRatio={selectedAspectRatio}
          onAspectRatioChange={setSelectedAspectRatio}
          inputProps={inputProps}
          durationInFrames={durationInFrames}
          captionsCount={bundle.captions.length}
          subtitleStyle={subtitleStyle}
          onSubtitleStyleChange={setSubtitleStyle}
          musicMood={musicMood}
          onMusicMoodChange={setMusicMood}
          audioMixPath={audioMixPath}
          audioReport={audioReport}
          mixingAudio={mixingAudio}
          onMixAudio={handleMixAudio}
        />

        <section className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)]">
          <nav role="tablist" aria-label="Paneles del estudio" className="flex overflow-x-auto border-b border-[var(--border-subtle)] bg-[var(--bg-card)]">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[44px] flex-1 whitespace-nowrap px-4 py-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-inset ${
                  activeTab === tab.id
                    ? "border-b-2 border-[var(--border-strong)] bg-[var(--accent-soft)] font-bold text-[var(--text-primary)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {tab.label}
                {tab.badge}
              </button>
            ))}
          </nav>

          <div className="flex-1 p-5">
            {activeTab === "overview" ? (
              <StudioOverviewTab
                project={project}
                scenes={scenes}
                cloudBytes={cloudBytes}
              />
            ) : null}

            {activeTab === "script" ? (
              <StudioScriptTab
                project={project}
                scriptDraft={scriptDraft}
                onScriptChange={setScriptDraft}
                savingScript={savingScript}
                onSaveScript={handleSaveScript}
              />
            ) : null}

            {activeTab === "storyboard" ? (
              <StudioStoryboardTab
                scenes={scenes}
                onSelectScene={(idx) => {
                  handleSelectScene(idx);
                  setActiveTab("scenes");
                }}
              />
            ) : null}

            {activeTab === "scenes" ? (
              <StudioScenesTab
                scenes={scenes}
                selectedSceneIndex={selectedSceneIndex}
                savingScene={savingScene}
                onSelectScene={handleSelectScene}
                onPatchScene={patchLocalScene}
                onPatchCharacter={patchLocalCharacter}
                onSaveScene={handleSaveScene}
              />
            ) : null}

            {activeTab === "assets" ? (
              <StudioAssetsTab project={project} />
            ) : null}

            {activeTab === "audio" ? (
              <StudioAudioTab
                musicMood={musicMood}
                onChangeMood={setMusicMood}
                mixingAudio={mixingAudio}
                onMixAudio={handleMixAudio}
                audioMixPath={audioMixPath}
                audioReport={audioReport}
              />
            ) : null}

            {activeTab === "subtitles" ? (
              <StudioSubtitlesTab
                subtitleStyle={subtitleStyle}
                onChangeStyle={setSubtitleStyle}
                captions={bundle.captions}
                onSeekToMs={(ms) => {
                  setViewerMode("live");
                  playerRef.current?.seekTo(Math.floor((ms / 1000) * 30));
                }}
              />
            ) : null}

            {activeTab === "thumbnails" ? (
              <StudioThumbnailsTab
                projectId={project.id}
                slug={project.slug}
                scenes={scenes}
                initialState={(project.metadata_json?.thumbnails as import("@/types/video").ThumbnailStudioState | undefined) ?? null}
                onNotice={showNotice}
                onMainThumbnailUpdated={(url) => setThumbnailUrl(url)}
              />
            ) : null}

            {activeTab === "notes" ? (
              <StudioNotesTab
                project={project}
                scenes={scenes}
                notes={notes}
                pendingNotesCount={pendingNotesCount}
                correctionPromptText={correctionPromptText}
                copiedKey={copiedKey}
                newNoteText={newNoteText}
                newNoteSceneOrder={newNoteSceneOrder}
                addingNote={addingNote}
                onCopyText={handleCopyText}
                onNewNoteTextChange={setNewNoteText}
                onNewNoteSceneOrderChange={setNewNoteSceneOrder}
                onAddNote={handleAddNote}
                onToggleNoteResolved={handleToggleNoteResolved}
              />
            ) : null}

            {activeTab === "review" ? (
              <StudioReviewTab
                project={project}
                qcReport={qcReport}
                runningQc={runningQc}
                onRunQc={handleRunQc}
                subtitleStatus={bundle.subtitleStatus}
                captions={bundle.captions}
                onSeekToMs={(ms) => {
                  setViewerMode("live");
                  playerRef.current?.seekTo(Math.floor((ms / 1000) * 30));
                }}
                audioMixPath={audioMixPath}
                audioReport={audioReport}
                mixingAudio={mixingAudio}
                onMixAudio={handleMixAudio}
                contactSheetUrl={contactSheetUrl}
                relatedVersions={bundle.relatedVersions}
              />
            ) : null}

            {activeTab === "package" ? (
              <StudioPackageTab
                publishingPackage={publishingPackage}
                contactSheetPath={contactSheetUrl}
                buildingPackage={buildingPackage}
                copiedKey={copiedKey}
                onBuildPackage={handleBuildPackage}
                onCopyText={handleCopyText}
              />
            ) : null}
          </div>
        </section>
      </div>
    </AppShell>
  );
};
