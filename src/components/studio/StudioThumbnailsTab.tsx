"use client";

import React, { useEffect, useState } from "react";
import {
  FORMAT_PRESETS,
  STYLE_PRESETS,
  THUMBNAIL_STYLE_IDS,
} from "@/lib/thumbnails/core.mjs";
import type {
  SceneRecord,
  ThumbnailFormat,
  ThumbnailLayout,
  ThumbnailStudioState,
  ThumbnailStyle,
  ThumbnailVariant,
} from "@/types/video";

type StudioThumbnailsTabProps = {
  projectId: string;
  slug: string;
  scenes: SceneRecord[];
  initialState?: ThumbnailStudioState | null;
  onNotice: (kind: "ok" | "error", text: string) => void;
  onMainThumbnailUpdated: (url: string) => void;
};

export const StudioThumbnailsTab: React.FC<StudioThumbnailsTabProps> = ({
  projectId,
  slug,
  scenes,
  initialState = null,
  onNotice,
  onMainThumbnailUpdated,
}) => {
  const [state, setState] = useState<ThumbnailStudioState | null>(initialState);
  const [loading, setLoading] = useState(!initialState);
  const [busy, setBusy] = useState(false);
  const [showSafeZones, setShowSafeZones] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(
    initialState?.activeVariantId ?? initialState?.variants?.[0]?.id ?? null
  );
  const [confirmDialog, setConfirmDialog] = useState<{
    action: "favorite" | "generate";
    variantId?: string;
    message: string;
  } | null>(null);

  useEffect(() => {
    if (initialState) return;
    let active = true;
    fetch(`/api/projects/${projectId}/thumbnails`)
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        if (data?.state) {
          setState(data.state);
          setSelectedId(data.state.activeVariantId ?? data.state.variants?.[0]?.id ?? null);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [projectId, initialState]);

  const activeVariant: ThumbnailVariant | null =
    state?.variants.find((v) => v.id === selectedId) ?? state?.variants[0] ?? null;

  const updateLocal = (variantId: string, patch: Partial<ThumbnailVariant>) => {
    setState((prev) =>
      prev
        ? {
            ...prev,
            activeVariantId: variantId,
            variants: prev.variants.map((v) =>
              v.id === variantId ? { ...v, ...patch, status: "draft" } : v
            ),
          }
        : prev
    );
  };

  const handleSave = async (patch?: Partial<ThumbnailVariant>) => {
    if (!activeVariant) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/thumbnails`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          variantId: activeVariant.id,
          patch: patch ?? {
            headline: activeVariant.headline,
            kicker: activeVariant.kicker,
            style: activeVariant.style,
            format: activeVariant.format,
            layout: activeVariant.layout,
            accentColor: activeVariant.accentColor,
            textColor: activeVariant.textColor,
            textX: activeVariant.textX,
            textY: activeVariant.textY,
            textScale: activeVariant.textScale,
            sceneIndex: activeVariant.sceneIndex,
            backgroundId: activeVariant.backgroundId,
            showCharacter: activeVariant.showCharacter,
            showLogo: activeVariant.showLogo,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo guardar.");
      setState(data.state);
      onNotice("ok", "Cambios de portada guardados.");
    } catch (e) {
      onNotice("error", e instanceof Error ? e.message : "Error guardando portada.");
    } finally {
      setBusy(false);
    }
  };

  const handleSetFavorite = async (variantId: string, confirmOverwrite = false) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/thumbnails`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ variantId, setFavorite: true, confirmOverwrite }),
      });
      const data = await res.json();
      if (res.status === 409 && data.requiresConfirmation) {
        setConfirmDialog({ action: "favorite", variantId, message: data.error });
        return;
      }
      if (!res.ok) throw new Error(data.error || "Error fijando favorita.");
      setState(data.state);
      setConfirmDialog(null);
      onNotice("ok", "Portada principal fijada como favorita.");
    } catch (e) {
      onNotice("error", e instanceof Error ? e.message : "Error fijando favorita.");
    } finally {
      setBusy(false);
    }
  };

  const handleGenerate = async (confirmOverwrite = false) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/thumbnails`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "generate",
          format: activeVariant?.format ?? "1080x1920",
          confirmOverwrite,
        }),
      });
      const data = await res.json();
      if (res.status === 409 && data.requiresConfirmation) {
        setConfirmDialog({ action: "generate", message: data.error });
        return;
      }
      if (!res.ok) throw new Error(data.error || "Error generando propuestas.");
      setState(data.state);
      setSelectedId(data.state.activeVariantId ?? data.state.variants[0]?.id ?? null);
      setConfirmDialog(null);
      onNotice("ok", "Se generaron 3 nuevas propuestas de portada.");
    } catch (e) {
      onNotice("error", e instanceof Error ? e.message : "Error generando propuestas.");
    } finally {
      setBusy(false);
    }
  };

  const handleDuplicate = async () => {
    if (!activeVariant) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/thumbnails`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "duplicate", variantId: activeVariant.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error duplicando portada.");
      setState(data.state);
      setSelectedId(data.variant.id);
      onNotice("ok", "Portada duplicada.");
    } catch (e) {
      onNotice("error", e instanceof Error ? e.message : "Error duplicando.");
    } finally {
      setBusy(false);
    }
  };

  const handleRender = async () => {
    if (!activeVariant) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/thumbnails`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "render", variantId: activeVariant.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error renderizando PNG.");
      setState(data.state);
      onMainThumbnailUpdated(`/proyectos/${slug}/thumbnail.png?t=${Date.now()}`);
      onNotice("ok", `PNG renderizado localmente (${activeVariant.id}.png).`);
    } catch (e) {
      onNotice("error", e instanceof Error ? e.message : "Error renderizando.");
    } finally {
      setBusy(false);
    }
  };

  const handleSyncCloud = async () => {
    setBusy(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/thumbnails/sync`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error sincronizando portadas.");
      if (data.state) setState(data.state);
      if (data.thumbnailUrl) onMainThumbnailUpdated(data.thumbnailUrl);
      onNotice("ok", `${data.uploadedCount} portada(s) sincronizadas a Supabase sin tocar el MP4.`);
    } catch (e) {
      onNotice("error", e instanceof Error ? e.message : "Error sincronizando.");
    } finally {
      setBusy(false);
    }
  };

  const handleUpload = (file: File | null) => {
    if (!file || !activeVariant) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || "");
      setBusy(true);
      try {
        const res = await fetch(`/api/projects/${projectId}/thumbnails`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "upload",
            variantId: activeVariant.id,
            dataUrl,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Error subiendo imagen.");
        setState(data.state);
        onNotice("ok", "Imagen personalizada cargada.");
      } catch (e) {
        onNotice("error", e instanceof Error ? e.message : "Error subiendo imagen.");
      } finally {
        setBusy(false);
      }
    };
    reader.readAsDataURL(file);
  };

  if (loading || !state || !activeVariant) {
    return <div className="text-xs text-[var(--text-muted)]">Cargando Thumbnail Studio...</div>;
  }

  const stylePreset = STYLE_PRESETS[activeVariant.style] ?? STYLE_PRESETS.viral;
  const formatPreset = FORMAT_PRESETS[activeVariant.format] ?? FORMAT_PRESETS["1080x1920"];
  const aspectCss =
    activeVariant.format === "1280x720"
      ? "aspect-video"
      : activeVariant.format === "1080x1080"
        ? "aspect-square"
        : "aspect-[9/16]";

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-[var(--text-primary)]">
            Thumbnail & Cover Studio 4.0
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            11 estilos · 3 formatos · Compara variantes, edita textos/posiciones y sincroniza sin duplicar el MP4.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => handleGenerate(false)}
            className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--bg-card)] disabled:opacity-50"
          >
            Regenerar 3 propuestas
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={handleSyncCloud}
            className="rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-sky-500 disabled:opacity-50"
          >
            Sincronizar portada a nube
          </button>
        </div>
      </div>

      {confirmDialog ? (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs text-amber-200">
          <p className="font-semibold">{confirmDialog.message}</p>
          <div className="mt-2.5 flex gap-2">
            <button
              type="button"
              onClick={() =>
                confirmDialog.action === "favorite" && confirmDialog.variantId
                  ? handleSetFavorite(confirmDialog.variantId, true)
                  : handleGenerate(true)
              }
              className="rounded-lg bg-amber-400 px-3 py-1 font-bold text-slate-950"
            >
              Confirmar reemplazo
            </button>
            <button
              type="button"
              onClick={() => setConfirmDialog(null)}
              className="rounded-lg border border-white/20 px-3 py-1 font-semibold"
            >
              Cancelar
            </button>
          </div>
        </div>
      ) : null}

      {/* Selector comparativo de variantes */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {state.variants.map((v) => {
          const isSelected = v.id === activeVariant.id;
          const imgSrc = v.cloudUrl || v.imagePath;
          return (
            <button
              key={v.id}
              type="button"
              onClick={() => setSelectedId(v.id)}
              className={`flex flex-col overflow-hidden rounded-xl border text-left transition-all ${
                isSelected
                  ? "border-[var(--accent)] ring-2 ring-[var(--accent)]/40"
                  : "border-[var(--border-subtle)] hover:border-[var(--border-strong)]"
              }`}
            >
              <div className="relative h-32 w-full overflow-hidden bg-slate-950">
                {imgSrc ? (
                  <img src={imgSrc} alt={v.headline} className="h-full w-full object-contain" />
                ) : (
                  <div className="flex h-full items-center justify-center px-2 text-center text-[10px] font-bold text-slate-300">
                    {v.headline}
                  </div>
                )}
                {v.isFavorite ? (
                  <span className="absolute top-1.5 left-1.5 rounded bg-amber-400 px-1.5 py-0.5 text-[9px] font-black text-slate-950">
                    ★ Favorita
                  </span>
                ) : null}
                <span className="absolute right-1.5 bottom-1.5 rounded bg-black/75 px-1.5 py-0.5 font-mono text-[9px] text-white">
                  {v.format}
                </span>
              </div>
              <div className="bg-[var(--bg-card)] p-2">
                <div className="truncate text-[11px] font-bold text-[var(--text-primary)]">{v.label}</div>
                <div className="text-[10px] text-[var(--text-muted)]">Estado: {v.status}</div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Editor visual + vista previa */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
            <span>Vista previa ({formatPreset.label})</span>
            <label className="inline-flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={showSafeZones}
                onChange={(e) => setShowSafeZones(e.target.checked)}
              />
              Zonas seguras
            </label>
          </div>
          <div
            className={`relative mx-auto w-full max-w-[340px] overflow-hidden rounded-xl border border-[var(--border-strong)] bg-slate-950 ${aspectCss}`}
          >
            {activeVariant.customImageUrl || activeVariant.cloudUrl || activeVariant.imagePath ? (
              <img
                src={activeVariant.customImageUrl || activeVariant.cloudUrl || activeVariant.imagePath || ""}
                alt={activeVariant.headline}
                className="absolute inset-0 h-full w-full object-cover opacity-55"
              />
            ) : null}
            <div className="absolute inset-0" style={{ background: stylePreset.bgOverlay }} />
            {showSafeZones ? (
              <div className="pointer-events-none absolute inset-[8%] rounded-lg border border-dashed border-cyan-300/60" />
            ) : null}
            {activeVariant.showLogo ? (
              <div className="absolute top-3 left-3 rounded-full border border-white/30 bg-black/70 px-2 py-0.5 text-[9px] font-black tracking-wider text-white">
                STICKMAN EXPLICA
              </div>
            ) : null}
            <div
              className="pointer-events-none absolute w-[86%] text-center"
              style={{
                left: `${activeVariant.textX}%`,
                top: `${activeVariant.textY}%`,
                transform: `translate(-50%, -50%) scale(${activeVariant.textScale})`,
              }}
            >
              {activeVariant.kicker ? (
                <div
                  className="mx-auto mb-1 inline-block rounded px-2 py-0.5 text-[9px] font-black uppercase"
                  style={{ backgroundColor: stylePreset.kickerBg, color: stylePreset.kickerText }}
                >
                  {activeVariant.kicker}
                </div>
              ) : null}
              <div
                className="text-lg font-black uppercase leading-tight"
                style={{ color: activeVariant.textColor, textShadow: stylePreset.shadow }}
              >
                {activeVariant.headline}
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4 text-xs">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <label className="flex flex-col gap-1">
              <span className="font-semibold text-[var(--text-secondary)]">Titular corto</span>
              <input
                type="text"
                value={activeVariant.headline}
                onChange={(e) => updateLocal(activeVariant.id, { headline: e.target.value })}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-semibold text-[var(--text-secondary)]">Kicker / etiqueta</span>
              <input
                type="text"
                value={activeVariant.kicker || ""}
                onChange={(e) => updateLocal(activeVariant.id, { kicker: e.target.value })}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-semibold text-[var(--text-secondary)]">Estilo (11)</span>
              <select
                value={activeVariant.style}
                onChange={(e) => {
                  const s = e.target.value as ThumbnailStyle;
                  const p = STYLE_PRESETS[s] ?? STYLE_PRESETS.viral;
                  updateLocal(activeVariant.id, { style: s, accentColor: p.accentColor, textColor: p.textColor });
                }}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5"
              >
                {THUMBNAIL_STYLE_IDS.map((sid) => (
                  <option key={sid} value={sid}>
                    {STYLE_PRESETS[sid].label}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-semibold text-[var(--text-secondary)]">Formato</span>
              <select
                value={activeVariant.format}
                onChange={(e) => updateLocal(activeVariant.id, { format: e.target.value as ThumbnailFormat })}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5"
              >
                <option value="1080x1920">1080×1920 (Shorts/Reels)</option>
                <option value="1280x720">1280×720 (YouTube)</option>
                <option value="1080x1080">1080×1080 (Instagram)</option>
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-semibold text-[var(--text-secondary)]">Layout</span>
              <select
                value={activeVariant.layout}
                onChange={(e) => updateLocal(activeVariant.id, { layout: e.target.value as ThumbnailLayout })}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5"
              >
                <option value="center_hero">Centro héroe</option>
                <option value="bold_left">Bold izquierda</option>
                <option value="split_dramatic">Split dramático</option>
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-semibold text-[var(--text-secondary)]">Escena de fondo</span>
              <select
                value={activeVariant.sceneIndex}
                onChange={(e) => {
                  const idx = Number(e.target.value);
                  const sc = scenes[idx];
                  updateLocal(activeVariant.id, {
                    sceneIndex: idx,
                    backgroundId: sc?.background_id ?? activeVariant.backgroundId,
                  });
                }}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5"
              >
                {scenes.map((sc, i) => (
                  <option key={sc.id || i} value={i}>
                    #{sc.scene_order + 1} · {sc.background_id}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <label className="flex flex-col gap-1">
              <span className="text-[10px]">Pos X: {activeVariant.textX}%</span>
              <input
                type="range"
                min={18}
                max={82}
                value={activeVariant.textX}
                onChange={(e) => updateLocal(activeVariant.id, { textX: Number(e.target.value) })}
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[10px]">Pos Y: {activeVariant.textY}%</span>
              <input
                type="range"
                min={14}
                max={86}
                value={activeVariant.textY}
                onChange={(e) => updateLocal(activeVariant.id, { textY: Number(e.target.value) })}
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[10px]">Escala: {activeVariant.textScale.toFixed(2)}×</span>
              <input
                type="range"
                min={0.7}
                max={1.4}
                step={0.05}
                value={activeVariant.textScale}
                onChange={(e) => updateLocal(activeVariant.id, { textScale: Number(e.target.value) })}
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-1.5">
              <input
                type="color"
                value={activeVariant.accentColor}
                onChange={(e) => updateLocal(activeVariant.id, { accentColor: e.target.value })}
              />
              Acento
            </label>
            <label className="inline-flex items-center gap-1.5">
              <input
                type="color"
                value={activeVariant.textColor}
                onChange={(e) => updateLocal(activeVariant.id, { textColor: e.target.value })}
              />
              Texto
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1">
              <input
                type="checkbox"
                checked={activeVariant.showCharacter}
                onChange={(e) => updateLocal(activeVariant.id, { showCharacter: e.target.checked })}
              />
              Personaje
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1">
              <input
                type="checkbox"
                checked={activeVariant.showLogo}
                onChange={(e) => updateLocal(activeVariant.id, { showLogo: e.target.checked })}
              />
              Logo
            </label>
          </div>

          <label className="flex flex-col gap-1">
            <span className="font-semibold text-[var(--text-secondary)]">Subir imagen propia (PNG/JPG/WEBP ≤ 4 MB)</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => handleUpload(e.target.files?.[0] ?? null)}
              className="text-[11px]"
            />
          </label>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              disabled={busy}
              onClick={() => handleSave()}
              className="rounded-lg bg-[var(--accent)] px-3 py-1.5 font-bold text-[var(--accent-fg)] disabled:opacity-50"
            >
              Guardar versión
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleRender}
              className="rounded-lg bg-emerald-600 px-3 py-1.5 font-bold text-white disabled:opacity-50"
            >
              Renderizar PNG local
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => handleSetFavorite(activeVariant.id, false)}
              className="rounded-lg border border-amber-400/50 bg-amber-500/15 px-3 py-1.5 font-bold text-amber-200 disabled:opacity-50"
            >
              ★ Fijar favorita
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleDuplicate}
              className="rounded-lg border border-[var(--border-strong)] px-3 py-1.5 font-semibold disabled:opacity-50"
            >
              Duplicar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
