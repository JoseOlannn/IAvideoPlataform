"use client";

import React, { useCallback, useEffect, useState } from "react";
import type { PlatformAccountRecord, PublishingRecord } from "@/types/factory";

export type PublishingProjectOption = {
  id: string;
  title: string;
  slug: string;
  status?: string;
  video_path?: string | null;
  thumbnail_path?: string | null;
};

type TikTokProfilePayload = {
  connected: boolean;
  account?: {
    id: string;
    accountName: string;
    externalAccountId: string | null;
    scopes: string[];
    tokenExpiresAt: string | null;
  };
  userInfo?: {
    openId: string | null;
    displayName: string;
    avatarUrl: string | null;
  } | null;
  creatorInfo?: {
    creatorAvatarUrl: string | null;
    creatorUsername: string | null;
    creatorNickname: string | null;
    privacyLevelOptions: string[];
    commentDisabled: boolean;
    duetDisabled: boolean;
    stitchDisabled: boolean;
    maxVideoPostDurationSec: number | null;
  } | null;
  warnings?: string[];
  error?: string;
};

type TikTokPublishResult = {
  recordId: string;
  publishId: string;
  mode: "inbox" | "direct";
  status: string;
  failReason?: string | null;
  videoSource?: "local" | "cloud";
};

const PRIVACY_LABELS: Record<string, string> = {
  SELF_ONLY: "Solo yo (Privado · recomendado en pruebas)",
  MUTUAL_FOLLOW_FRIENDS: "Amigos",
  FOLLOWER_OF_CREATOR: "Seguidores",
  PUBLIC_TO_EVERYONE: "Todos (Público)",
};

function shortenId(id: string | null | undefined): string {
  if (!id) return "—";
  return id.length > 14 ? `${id.slice(0, 6)}…${id.slice(-4)}` : id;
}

function parseHashtags(raw: string): string[] {
  return raw
    .split(/[\s,]+/)
    .map((t) => t.trim())
    .filter(Boolean)
    .map((t) => (t.startsWith("#") ? t : `#${t}`));
}

function formatTikTokStatusLabel(status: string): string {
  switch (status) {
    case "PUBLISH_COMPLETE":
      return "Publicación completada";
    case "SEND_TO_USER_INBOX":
      return "Enviado a borradores (Inbox)";
    case "PROCESSING_UPLOAD":
      return "Procesando subida...";
    case "PROCESSING_DOWNLOAD":
      return "Procesando video...";
    case "FAILED":
      return "Falló";
    default:
      return status;
  }
}

type TikTokPublishingPanelProps = {
  connectedAccount: PlatformAccountRecord | undefined;
  configured: boolean;
  projects: PublishingProjectOption[];
  onConnectOAuth: () => void;
  onRecordCreatedOrUpdated: (record: PublishingRecord) => void;
  onNotice: (notice: { kind: "ok" | "error"; text: string } | null) => void;
};

export const TikTokPublishingPanel: React.FC<TikTokPublishingPanelProps> = ({
  connectedAccount,
  configured,
  projects,
  onConnectOAuth,
  onRecordCreatedOrUpdated,
  onNotice,
}) => {
  const defaultProject =
    projects.find((p) => String(p.video_path ?? "").startsWith("http")) ?? projects[0];

  const [selectedProjectId, setSelectedProjectId] = useState(defaultProject?.id ?? "");
  const [caption, setCaption] = useState(defaultProject?.title ?? "");
  const [hashtagsRaw, setHashtagsRaw] = useState("#stickmanexplica #ciencia #curiosidades");
  const [mode, setMode] = useState<"inbox" | "direct">("inbox");

  // Controles obligatorios de Direct Post (sin valores preseleccionados públicos ni interacciones marcadas)
  const [privacyLevel, setPrivacyLevel] = useState("");
  const [allowComment, setAllowComment] = useState(false);
  const [allowDuet, setAllowDuet] = useState(false);
  const [allowStitch, setAllowStitch] = useState(false);
  const [commercialContent, setCommercialContent] = useState(false);
  const [brandOrganicToggle, setBrandOrganicToggle] = useState(false);
  const [brandContentToggle, setBrandContentToggle] = useState(false);
  const [authorized, setAuthorized] = useState(false);

  const [profile, setProfile] = useState<TikTokProfilePayload | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [lastResult, setLastResult] = useState<TikTokPublishResult | null>(null);

  const selectedProject = projects.find((p) => p.id === selectedProjectId);
  const hasCloudVideo = String(selectedProject?.video_path ?? "").startsWith("http");

  const loadCreatorInfo = useCallback(async () => {
    if (!connectedAccount) return;
    setLoadingProfile(true);
    setProfileError(null);
    try {
      const res = await fetch("/api/publishing/tiktok/creator-info", {
        cache: "no-store",
      });
      const data = (await res.json()) as TikTokProfilePayload;
      if (!res.ok) {
        throw new Error(data.error ?? "No se pudo consultar el perfil de TikTok.");
      }
      setProfile(data);
      if (data.creatorInfo?.commentDisabled) setAllowComment(false);
      if (data.creatorInfo?.duetDisabled) setAllowDuet(false);
      if (data.creatorInfo?.stitchDisabled) setAllowStitch(false);
    } catch (err) {
      setProfileError(
        err instanceof Error ? err.message : "Error cargando perfil de TikTok."
      );
    } finally {
      setLoadingProfile(false);
    }
  }, [connectedAccount]);

  useEffect(() => {
    if (connectedAccount) {
      void loadCreatorInfo();
    }
  }, [connectedAccount, loadCreatorInfo]);

  const handleProjectChange = (nextId: string) => {
    setSelectedProjectId(nextId);
    const proj = projects.find((p) => p.id === nextId);
    if (proj?.title) setCaption(proj.title);
  };

  const creatorInfo = profile?.creatorInfo ?? null;
  const userInfo = profile?.userInfo ?? null;
  const privacyOptions =
    creatorInfo && creatorInfo.privacyLevelOptions.length > 0
      ? creatorInfo.privacyLevelOptions
      : ["SELF_ONLY"];

  const commercialInvalid =
    mode === "direct" && commercialContent && !brandOrganicToggle && !brandContentToggle;
  const brandedSelfOnlyConflict =
    mode === "direct" &&
    commercialContent &&
    brandContentToggle &&
    privacyLevel === "SELF_ONLY";

  const canSubmit =
    Boolean(connectedAccount) &&
    Boolean(selectedProjectId) &&
    Boolean(caption.trim()) &&
    authorized &&
    !submitting &&
    !commercialInvalid &&
    !brandedSelfOnlyConflict &&
    (mode === "inbox" || Boolean(privacyLevel));

  const handlePublishTikTok = async () => {
    if (!canSubmit) return;
    setSubmitting(true);
    onNotice(null);
    setLastResult(null);

    try {
      const hashtags = parseHashtags(hashtagsRaw);

      // 1. Crear registro real en Supabase con autorización explícita
      const recRes = await fetch("/api/publishing/records", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          project_id: selectedProjectId,
          platform: "tiktok",
          title: caption.trim(),
          description: caption.trim(),
          hashtags,
          thumbnail_path: selectedProject?.thumbnail_path ?? null,
          user_authorized: true,
        }),
      });
      const recData = await recRes.json();
      if (!recRes.ok) {
        throw new Error(recData.error ?? "No se pudo registrar la publicación.");
      }
      const createdRecord = recData as PublishingRecord;
      onRecordCreatedOrUpdated(createdRecord);

      // 2. Ejecutar subida binaria real a TikTok Content Posting API v2
      const upRes = await fetch("/api/publishing/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          publishingRecordId: createdRecord.id,
          tiktokMode: mode,
          privacyLevel: mode === "direct" ? privacyLevel : undefined,
          disableComment: !allowComment,
          disableDuet: !allowDuet,
          disableStitch: !allowStitch,
          brandOrganicToggle: mode === "direct" && commercialContent ? brandOrganicToggle : false,
          brandContentToggle: mode === "direct" && commercialContent ? brandContentToggle : false,
        }),
      });
      const upData = await upRes.json();
      if (!upRes.ok) {
        throw new Error(upData.error ?? "TikTok rechazó la subida del video.");
      }

      if (upData.record) {
        onRecordCreatedOrUpdated(upData.record as PublishingRecord);
      }

      const initialStatus = upData.tiktokStatus?.status ?? "PROCESSING_UPLOAD";
      setLastResult({
        recordId: createdRecord.id,
        publishId: String(upData.publishId ?? ""),
        mode,
        status: initialStatus,
        failReason: upData.tiktokStatus?.failReason ?? null,
        videoSource: upData.videoSource,
      });

      onNotice({
        kind: "ok",
        text:
          mode === "inbox"
            ? "Video enviado a la bandeja/borradores de TikTok (video.upload)."
            : "Publicación directa iniciada en TikTok (video.publish).",
      });
    } catch (err) {
      onNotice({
        kind: "error",
        text: err instanceof Error ? err.message : "Error publicando en TikTok.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckStatus = async () => {
    if (!lastResult?.publishId) return;
    setCheckingStatus(true);
    try {
      const res = await fetch("/api/publishing/tiktok/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          publishId: lastResult.publishId,
          publishingRecordId: lastResult.recordId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "No se pudo consultar el estado en TikTok.");
      }
      if (data.record) {
        onRecordCreatedOrUpdated(data.record as PublishingRecord);
      }
      setLastResult((prev) =>
        prev
          ? {
              ...prev,
              status: String(data.tiktokStatus?.status ?? prev.status),
              failReason: data.tiktokStatus?.failReason ?? null,
            }
          : null
      );
    } catch (err) {
      onNotice({
        kind: "error",
        text: err instanceof Error ? err.message : "Error consultando estado.",
      });
    } finally {
      setCheckingStatus(false);
    }
  };

  const avatarUrl = userInfo?.avatarUrl || creatorInfo?.creatorAvatarUrl || null;
  const displayName =
    userInfo?.displayName ||
    creatorInfo?.creatorNickname ||
    connectedAccount?.account_name ||
    "Cuenta TikTok";
  const scopesList =
    profile?.account?.scopes ?? connectedAccount?.scopes ?? [];

  return (
    <section className="studio-card space-y-5 rounded-3xl p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="inline-block rounded-lg bg-[var(--accent)] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-[var(--accent-fg)]">
            TikTok API v2 · En vivo
          </span>
          <h2 className="font-display mt-1.5 text-lg font-bold">
            Estudio de publicación oficial — TikTok
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Login Kit (user.info.basic) · Borradores/Inbox (video.upload) · Publicación directa (video.publish)
          </p>
        </div>
        {connectedAccount ? (
          <button
            type="button"
            onClick={loadCreatorInfo}
            disabled={loadingProfile}
            className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-medium hover:border-zinc-500 disabled:opacity-50"
          >
            {loadingProfile ? "Consultando..." : "Actualizar perfil TikTok"}
          </button>
        ) : null}
      </div>

      {!connectedAccount ? (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)] p-5">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              Conecta tu cuenta de TikTok para probar el flujo completo
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              {configured
                ? "Las credenciales OAuth oficiales están listas en el servidor. Pulsa para iniciar sesión con TikTok Login Kit."
                : "Faltan TIKTOK_CLIENT_KEY, TIKTOK_CLIENT_SECRET o TIKTOK_REDIRECT_URI en las variables de entorno del servidor."}
            </p>
          </div>
          <button
            type="button"
            onClick={onConnectOAuth}
            className="rounded-xl bg-[var(--bg-contrast)] px-4 py-2.5 text-xs font-bold text-[var(--bg-contrast-fg)] hover:opacity-90"
          >
            Conectar con TikTok (Login Kit OAuth)
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Perfil real devuelto por user.info.basic y creator_info/query */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4">
            <div className="flex items-center gap-3">
              {avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={avatarUrl}
                  alt={displayName}
                  className="h-11 w-11 rounded-full border border-[var(--border-subtle)] object-cover"
                />
              ) : (
                <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-sm font-bold">
                  TT
                </div>
              )}
              <div>
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  {displayName}
                  {creatorInfo?.creatorNickname &&
                  creatorInfo.creatorNickname !== displayName ? (
                    <span className="ml-2 text-xs font-normal text-[var(--text-secondary)]">
                      ({creatorInfo.creatorNickname})
                    </span>
                  ) : null}
                </p>
                <p className="font-mono text-[11px] text-[var(--text-muted)]">
                  open_id: {shortenId(userInfo?.openId ?? connectedAccount.external_account_id)}
                  {creatorInfo?.maxVideoPostDurationSec
                    ? ` · Máx: ${creatorInfo.maxVideoPostDurationSec}s`
                    : ""}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {scopesList.map((scope) => (
                <span
                  key={scope}
                  className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-300"
                >
                  {scope}
                </span>
              ))}
            </div>
          </div>

          {profileError ? (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
              {profileError}
            </div>
          ) : null}

          {profile?.warnings && profile.warnings.length > 0 ? (
            <div className="rounded-xl border border-[var(--accent)] bg-amber-500/10 px-4 py-2.5 text-xs text-[var(--accent)]">
              Advertencia de TikTok API: {profile.warnings.join(" · ")}
            </div>
          ) : null}

          {/* Compositor + vista previa de video */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Columna izquierda: selector + preview MP4 */}
            <div className="space-y-3 lg:col-span-4">
              <label className="block space-y-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                  Video del estudio
                </span>
                <select
                  value={selectedProjectId}
                  onChange={(e) => handleProjectChange(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-xs"
                >
                  <option value="">Selecciona un proyecto...</option>
                  {projects.map((p) => {
                    const cloudOk = String(p.video_path ?? "").startsWith("http");
                    return (
                      <option key={p.id} value={p.id}>
                        {cloudOk ? "[Nube OK] " : "[Sin nube] "}
                        {p.title}
                      </option>
                    );
                  })}
                </select>
              </label>

              {hasCloudVideo && selectedProject?.video_path ? (
                <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-black">
                  <video
                    key={selectedProject.video_path}
                    src={selectedProject.video_path}
                    poster={selectedProject.thumbnail_path ?? undefined}
                    controls
                    playsInline
                    className="mx-auto max-h-[340px] w-full object-contain"
                  />
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-6 text-center text-xs text-[var(--text-muted)]">
                  Este proyecto no tiene MP4 público en la nube. Selecciona un video con{" "}
                  <strong>[Nube OK]</strong> o súbelo desde tu PC en el estudio.
                </div>
              )}
            </div>

            {/* Columna derecha: controles oficiales TikTok */}
            <div className="space-y-4 lg:col-span-8">
              <label className="block space-y-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                  Descripción / Título (máx. 2,200 caracteres)
                </span>
                <textarea
                  rows={2}
                  maxLength={2200}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Escribe el caption para TikTok..."
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-xs"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                  Hashtags
                </span>
                <input
                  value={hashtagsRaw}
                  onChange={(e) => setHashtagsRaw(e.target.value)}
                  placeholder="#stickmanexplica #ciencia"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-xs"
                />
              </label>

              {/* Selector de modo: video.upload vs video.publish */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label
                  className={`flex cursor-pointer items-start gap-2.5 rounded-2xl border p-3 text-xs transition ${
                    mode === "inbox"
                      ? "border-[var(--accent)] bg-[var(--accent)]/10"
                      : "border-[var(--border-subtle)] bg-[var(--bg-subtle)]"
                  }`}
                >
                  <input
                    type="radio"
                    name="tiktok-mode"
                    checked={mode === "inbox"}
                    onChange={() => setMode("inbox")}
                    className="mt-0.5"
                  />
                  <div>
                    <p className="font-bold text-[var(--text-primary)]">
                      Borradores / Inbox (video.upload)
                    </p>
                    <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                      Sube el MP4 a tu bandeja de TikTok para terminar edición y publicar desde la app.
                    </p>
                  </div>
                </label>

                <label
                  className={`flex cursor-pointer items-start gap-2.5 rounded-2xl border p-3 text-xs transition ${
                    mode === "direct"
                      ? "border-[var(--accent)] bg-[var(--accent)]/10"
                      : "border-[var(--border-subtle)] bg-[var(--bg-subtle)]"
                  }`}
                >
                  <input
                    type="radio"
                    name="tiktok-mode"
                    checked={mode === "direct"}
                    onChange={() => setMode("direct")}
                    className="mt-0.5"
                  />
                  <div>
                    <p className="font-bold text-[var(--text-primary)]">
                      Publicación directa (video.publish)
                    </p>
                    <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                      Publica directamente con los controles oficiales de privacidad e interacciones.
                    </p>
                  </div>
                </label>
              </div>

              {/* Controles obligatorios para Direct Post */}
              {mode === "direct" ? (
                <div className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4">
                  <label className="block space-y-1.5">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                      Quién puede ver este video (obligatorio)
                    </span>
                    <select
                      value={privacyLevel}
                      onChange={(e) => setPrivacyLevel(e.target.value)}
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-xs"
                    >
                      <option value="">Selecciona nivel de privacidad...</option>
                      {privacyOptions.map((opt) => (
                        <option key={opt} value={opt}>
                          {PRIVACY_LABELS[opt] ?? opt}
                        </option>
                      ))}
                    </select>
                    {!creatorInfo ? (
                      <p className="text-[10px] text-[var(--accent)]">
                        No se cargó creator_info/query todavía; se muestra SELF_ONLY como opción segura de respaldo.
                      </p>
                    ) : null}
                  </label>

                  <div className="space-y-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                      Interacciones permitidas (desmarcadas por defecto)
                    </p>
                    <div className="flex flex-wrap gap-4 text-xs">
                      <label
                        className={`flex items-center gap-1.5 ${
                          creatorInfo?.commentDisabled ? "opacity-50" : ""
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={allowComment}
                          disabled={Boolean(creatorInfo?.commentDisabled)}
                          onChange={(e) => setAllowComment(e.target.checked)}
                        />
                        Permitir comentarios
                        {creatorInfo?.commentDisabled ? " (desactivado en TikTok)" : ""}
                      </label>
                      <label
                        className={`flex items-center gap-1.5 ${
                          creatorInfo?.duetDisabled ? "opacity-50" : ""
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={allowDuet}
                          disabled={Boolean(creatorInfo?.duetDisabled)}
                          onChange={(e) => setAllowDuet(e.target.checked)}
                        />
                        Permitir Dúo
                        {creatorInfo?.duetDisabled ? " (desactivado en TikTok)" : ""}
                      </label>
                      <label
                        className={`flex items-center gap-1.5 ${
                          creatorInfo?.stitchDisabled ? "opacity-50" : ""
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={allowStitch}
                          disabled={Boolean(creatorInfo?.stitchDisabled)}
                          onChange={(e) => setAllowStitch(e.target.checked)}
                        />
                        Permitir Pegar (Stitch)
                        {creatorInfo?.stitchDisabled ? " (desactivado en TikTok)" : ""}
                      </label>
                    </div>
                  </div>

                  <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
                    <label className="flex items-center gap-2 text-xs font-medium">
                      <input
                        type="checkbox"
                        checked={commercialContent}
                        onChange={(e) => {
                          setCommercialContent(e.target.checked);
                          if (!e.target.checked) {
                            setBrandOrganicToggle(false);
                            setBrandContentToggle(false);
                          }
                        }}
                      />
                      Divulgar contenido comercial
                    </label>
                    {commercialContent ? (
                      <div className="ml-5 space-y-1.5 text-xs text-[var(--text-secondary)]">
                        <label className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={brandOrganicToggle}
                            onChange={(e) => setBrandOrganicToggle(e.target.checked)}
                          />
                          Mi propia marca (promoción de tu propio negocio o producto)
                        </label>
                        <label className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={brandContentToggle}
                            onChange={(e) => setBrandContentToggle(e.target.checked)}
                          />
                          Contenido de marca (colaboración pagada con un tercero)
                        </label>
                        {commercialInvalid ? (
                          <p className="text-[11px] text-rose-300">
                            Marca al menos una opción de contenido comercial para continuar.
                          </p>
                        ) : null}
                        {brandedSelfOnlyConflict ? (
                          <p className="text-[11px] text-rose-300">
                            La visibilidad del contenido de marca no puede ser Solo yo (SELF_ONLY).
                          </p>
                        ) : null}
                      </div>
                    ) : null}
                  </div>

                  <p className="text-[11px] text-[var(--text-muted)]">
                    Al publicar, aceptas la{" "}
                    <a
                      href="https://www.tiktok.com/legal/page/global/music-usage-confirmation/en"
                      target="_blank"
                      rel="noreferrer"
                      className="underline hover:text-[var(--text-primary)]"
                    >
                      Confirmación de Uso de Música de TikTok
                    </a>
                    {commercialContent && brandContentToggle ? (
                      <>
                        {" "}
                        y la{" "}
                        <a
                          href="https://www.tiktok.com/legal/page/global/bc-policy/en"
                          target="_blank"
                          rel="noreferrer"
                          className="underline hover:text-[var(--text-primary)]"
                        >
                          Política de Contenido de Marca
                        </a>
                      </>
                    ) : null}
                    .
                  </p>
                </div>
              ) : null}

              <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                <input
                  type="checkbox"
                  checked={authorized}
                  onChange={(e) => setAuthorized(e.target.checked)}
                />
                Autorizo subir/publicar este video en mi cuenta conectada de TikTok ({displayName})
              </label>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={!canSubmit}
                  onClick={handlePublishTikTok}
                  className="rounded-xl bg-[var(--accent)] px-4 py-2.5 text-xs font-bold text-[var(--accent-fg)] transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting
                    ? "Subiendo video a TikTok..."
                    : mode === "inbox"
                      ? "Enviar a borradores de TikTok (video.upload)"
                      : "Publicar en TikTok (video.publish)"}
                </button>
                <span className="text-[11px] text-[var(--text-muted)]">
                  Los videos publicados en apps en revisión/sandbox solo se permiten como privados.
                </span>
              </div>

              {lastResult ? (
                <div className="space-y-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="space-y-0.5">
                      <p className="font-semibold text-emerald-200">
                        {formatTikTokStatusLabel(lastResult.status)}
                      </p>
                      <p className="font-mono text-[11px] text-emerald-100/80">
                        publish_id: {lastResult.publishId} · modo: {lastResult.mode}
                        {lastResult.videoSource ? ` · origen: ${lastResult.videoSource}` : ""}
                      </p>
                      {lastResult.failReason ? (
                        <p className="text-[11px] text-rose-200">
                          Motivo: {lastResult.failReason}
                        </p>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      disabled={checkingStatus}
                      onClick={handleCheckStatus}
                      className="rounded-lg border border-emerald-400/40 bg-[var(--bg-card)] px-3 py-1.5 text-[11px] font-semibold text-[var(--text-primary)] hover:opacity-90 disabled:opacity-50"
                    >
                      {checkingStatus ? "Consultando..." : "Verificar estado en TikTok"}
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
