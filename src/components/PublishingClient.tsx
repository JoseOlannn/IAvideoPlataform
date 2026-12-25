"use client";

import React, { useEffect, useState } from "react";
import type {
  PlatformAccountRecord,
  PlatformReadiness,
  PublishingRecord,
} from "@/types/factory";
import { AppShell } from "./AppShell";
import {
  TikTokPublishingPanel,
  type PublishingProjectOption,
} from "./TikTokPublishingPanel";

type PublishingClientProps = {
  platforms: PlatformReadiness[];
  accounts: PlatformAccountRecord[];
  initialRecords: PublishingRecord[];
  projects: PublishingProjectOption[];
  migrationRequired: boolean;
};

function shortenExternalId(id: string | null | undefined): string {
  if (!id) return "";
  return id.length > 14 ? `${id.slice(0, 6)}…${id.slice(-4)}` : id;
}

export const PublishingClient: React.FC<PublishingClientProps> = ({
  platforms,
  accounts,
  initialRecords,
  projects,
  migrationRequired,
}) => {
  const defaultProject =
    projects.find((p) => String(p.video_path ?? "").startsWith("http")) ?? projects[0];

  const [records, setRecords] = useState<PublishingRecord[]>(initialRecords);
  const [projectId, setProjectId] = useState(defaultProject?.id ?? "");
  const [platform, setPlatform] = useState<
    "youtube" | "tiktok" | "instagram" | "facebook"
  >("youtube");
  const [title, setTitle] = useState("");
  const [scheduledFor, setScheduledFor] = useState("");
  const [notice, setNotice] = useState<{ kind: "ok" | "error"; text: string } | null>(
    null
  );
  const [checkingRecordId, setCheckingRecordId] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const connected = params.get("connected");
    const warning = params.get("warning");
    if (connected) {
      const labelMap: Record<string, string> = {
        tiktok: "TikTok",
        youtube: "YouTube",
        meta: "Meta (Instagram / Facebook)",
      };
      const label = labelMap[connected] ?? connected;
      if (warning === "db_pending") {
        setNotice({
          kind: "error",
          text: `${label} respondió OAuth correctamente, pero no se pudo guardar el token en Supabase.`,
        });
      } else {
        setNotice({
          kind: "ok",
          text: `Cuenta oficial de ${label} conectada mediante OAuth correctamente.`,
        });
      }
    }
  }, []);

  const upsertRecord = (nextRecord: PublishingRecord) => {
    setRecords((prev) => {
      const exists = prev.some((r) => r.id === nextRecord.id);
      if (!exists) return [nextRecord, ...prev];
      return prev.map((r) => (r.id === nextRecord.id ? nextRecord : r));
    });
  };

  const handleCreateRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectId || !title.trim()) return;
    setNotice(null);
    try {
      const res = await fetch("/api/publishing/records", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          project_id: projectId,
          platform,
          title: title.trim(),
          scheduled_for: scheduledFor || null,
          user_authorized: false,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "No se pudo crear el registro.");
      upsertRecord(data as PublishingRecord);
      setTitle("");
      setScheduledFor("");
      setNotice({
        kind: "ok",
        text: "Paquete agregado a la cola (requiere autorización explícita antes de publicar).",
      });
    } catch (error) {
      setNotice({
        kind: "error",
        text: error instanceof Error ? error.message : "Error al crear registro.",
      });
    }
  };

  const handleToggleAuthorize = async (rec: PublishingRecord) => {
    try {
      const res = await fetch("/api/publishing/records", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: rec.id, user_authorized: !rec.user_authorized }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Error al actualizar autorización.");
      upsertRecord(data as PublishingRecord);
    } catch (error) {
      setNotice({
        kind: "error",
        text: error instanceof Error ? error.message : "Error al autorizar.",
      });
    }
  };

  const handleAttemptPublish = async (rec: PublishingRecord) => {
    setNotice(null);
    try {
      const res = await fetch("/api/publishing/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          publishingRecordId: rec.id,
          ...(rec.platform === "tiktok" ? { tiktokMode: "inbox" } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "No se pudo publicar.");
      if (data.record) upsertRecord(data.record as PublishingRecord);
      setNotice({
        kind: "ok",
        text:
          rec.platform === "tiktok"
            ? "Video enviado a borradores de TikTok (video.upload). Usa el botón 'Verificar estado TikTok'."
            : "Publicado mediante API oficial.",
      });
    } catch (error) {
      setNotice({
        kind: "error",
        text: error instanceof Error ? error.message : "Error al publicar.",
      });
    }
  };

  const handleCheckTikTokStatus = async (rec: PublishingRecord) => {
    if (!rec.external_post_id) return;
    setCheckingRecordId(rec.id);
    setNotice(null);
    try {
      const res = await fetch("/api/publishing/tiktok/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          publishId: rec.external_post_id,
          publishingRecordId: rec.id,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Error consultando estado en TikTok.");
      if (data.record) upsertRecord(data.record as PublishingRecord);
      setNotice({
        kind: "ok",
        text: `Estado actual en TikTok: ${data.tiktokStatus?.status ?? "desconocido"}`,
      });
    } catch (error) {
      setNotice({
        kind: "error",
        text: error instanceof Error ? error.message : "Error consultando estado.",
      });
    } finally {
      setCheckingRecordId(null);
    }
  };

  const handleConnectOAuth = async (platformId: string) => {
    setNotice(null);
    try {
      const res = await fetch(`/api/publishing/oauth/${platformId}`);
      const data = await res.json();
      if (!res.ok) {
        const missing = (data.missingEnvVars ?? []).join(", ");
        throw new Error(
          missing
            ? `${data.error} Variables requeridas: ${missing}`
            : data.error ?? "OAuth no disponible."
        );
      }
      if (data.authorizeUrl) {
        window.location.href = data.authorizeUrl;
      }
    } catch (error) {
      setNotice({
        kind: "error",
        text: error instanceof Error ? error.message : "OAuth no disponible.",
      });
    }
  };

  const tiktokReadiness = platforms.find((p) => p.platform === "tiktok");
  const tiktokAccount = accounts.find(
    (a) => a.platform === "tiktok" && a.status === "connected"
  );

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="studio-card flex flex-wrap items-end justify-between gap-4 rounded-3xl p-5">
          <div>
            <span className="inline-block rounded-lg bg-[var(--accent)] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-[var(--accent-fg)]">
              Distribución Oficial
            </span>
            <h1 className="font-display mt-1.5 text-2xl font-bold">
              Publicación multi-plataforma
            </h1>
            <p className="text-xs text-[var(--text-secondary)]">
              Solo APIs y OAuth oficiales · Autorización explícita obligatoria · Cero simulaciones
            </p>
          </div>
        </div>

        {migrationRequired ? (
          <div className="rounded-xl border border-[var(--accent)] bg-amber-500/10 p-4 text-xs text-[var(--accent)]">
            Para guardar cola de publicación y cuentas OAuth, ejecuta{" "}
            <code className="rounded bg-[var(--bg-card)] px-1.5 py-0.5">
              supabase/migrations/002_content_factory.sql
            </code>{" "}
            en Supabase SQL Editor.
          </div>
        ) : null}

        {notice ? (
          <div
            className={`rounded-xl border px-4 py-3 text-xs ${
              notice.kind === "ok"
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
                : "border-rose-500/30 bg-rose-500/10 text-rose-200"
            }`}
          >
            {notice.text}
          </div>
        ) : null}

        {/* Estado real de APIs oficiales */}
        <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {platforms.map((p) => {
            const connectedAccount = accounts.find(
              (a) => a.platform === p.platform && a.status === "connected"
            );
            const connected = Boolean(connectedAccount);
            return (
              <div
                key={p.platform}
                className="flex flex-col gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold">{p.label}</h2>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      connected
                        ? "bg-emerald-500/15 text-emerald-300"
                        : p.configured
                          ? "bg-sky-500/15 text-sky-300"
                          : "bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {connected
                      ? "Conectado"
                      : p.configured
                        ? "OAuth listo"
                        : "Requiere config"}
                  </span>
                </div>
                <p className="text-[11px] text-[var(--text-secondary)]">{p.apiName}</p>

                {connectedAccount ? (
                  <div className="space-y-1.5 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-2.5 text-[11px]">
                    <p className="font-semibold text-[var(--text-primary)]">
                      {connectedAccount.account_name}
                    </p>
                    {connectedAccount.external_account_id ? (
                      <p className="font-mono text-[10px] text-[var(--text-muted)]">
                        ID: {shortenExternalId(connectedAccount.external_account_id)}
                      </p>
                    ) : null}
                    {connectedAccount.scopes?.length > 0 ? (
                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {connectedAccount.scopes.map((scope) => (
                          <span
                            key={scope}
                            className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[9px] text-[var(--text-secondary)]"
                          >
                            {scope}
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">
                    {p.notes}
                  </p>
                )}

                {p.missingEnvVars.length > 0 ? (
                  <p className="font-mono text-[10px] text-[var(--accent)]/90">
                    Faltan: {p.missingEnvVars.join(", ")}
                  </p>
                ) : null}
                <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                  <a
                    href={p.developerPortalUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[11px] text-[var(--text-secondary)] underline hover:text-[var(--text-primary)]"
                  >
                    Portal oficial
                  </a>
                  <button
                    type="button"
                    onClick={() => handleConnectOAuth(p.platform)}
                    className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 py-1 text-[11px] font-medium hover:border-zinc-500"
                  >
                    {connected ? "Reconectar OAuth" : "Conectar OAuth"}
                  </button>
                </div>
              </div>
            );
          })}
        </section>

        {/* Estudio completo oficial TikTok API v2 */}
        <TikTokPublishingPanel
          connectedAccount={tiktokAccount}
          configured={Boolean(tiktokReadiness?.configured)}
          projects={projects}
          onConnectOAuth={() => void handleConnectOAuth("tiktok")}
          onRecordCreatedOrUpdated={upsertRecord}
          onNotice={setNotice}
        />

        {/* Cola de publicación multi-plataforma */}
        <form
          onSubmit={handleCreateRecord}
          className="grid grid-cols-1 gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 md:grid-cols-4"
        >
          <select
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-xs"
          >
            <option value="">Selecciona proyecto...</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
          <select
            value={platform}
            onChange={(e) => setPlatform(e.target.value as typeof platform)}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-xs"
          >
            <option value="youtube">YouTube</option>
            <option value="tiktok">TikTok</option>
            <option value="instagram">Instagram Reels</option>
            <option value="facebook">Facebook Reels</option>
          </select>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Título para la plataforma"
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-xs"
          />
          <div className="flex gap-2">
            <input
              type="datetime-local"
              value={scheduledFor}
              onChange={(e) => setScheduledFor(e.target.value)}
              className="min-w-0 flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-2 text-xs"
            />
            <button
              type="submit"
              disabled={!projectId || !title.trim()}
              className="shrink-0 rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-bold text-[var(--accent-fg)] disabled:opacity-50"
            >
              Encolar
            </button>
          </div>
        </form>

        {records.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border-subtle)] py-12 text-center text-sm text-[var(--text-muted)]">
            No hay registros de publicación en cola.
          </div>
        ) : (
          <div className="space-y-3">
            {records.map((rec) => (
              <div
                key={rec.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-[var(--bg-subtle)] px-2 py-0.5 text-[10px] font-semibold uppercase text-[var(--text-secondary)]">
                      {rec.platform}
                    </span>
                    <span className="text-xs font-semibold text-[var(--text-primary)]">
                      {rec.title}
                    </span>
                    <span className="text-[10px] text-[var(--text-muted)]">
                      {rec.status}
                    </span>
                  </div>
                  {rec.scheduled_for ? (
                    <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                      Programado: {new Date(rec.scheduled_for).toLocaleString("es-MX")}
                    </p>
                  ) : null}
                  {rec.external_post_id ? (
                    <p className="mt-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                      ID externo: {rec.external_post_id}
                    </p>
                  ) : null}
                  {rec.error_log ? (
                    <p className="mt-0.5 text-[11px] text-rose-300">{rec.error_log}</p>
                  ) : null}
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  {rec.platform === "tiktok" && rec.external_post_id ? (
                    <button
                      type="button"
                      disabled={checkingRecordId === rec.id}
                      onClick={() => handleCheckTikTokStatus(rec)}
                      className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-medium hover:border-zinc-500 disabled:opacity-50"
                    >
                      {checkingRecordId === rec.id
                        ? "Consultando..."
                        : "Verificar estado TikTok"}
                    </button>
                  ) : null}
                  <label className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                    <input
                      type="checkbox"
                      checked={rec.user_authorized}
                      onChange={() => handleToggleAuthorize(rec)}
                    />
                    Autorizar publicación
                  </label>
                  <button
                    type="button"
                    onClick={() => handleAttemptPublish(rec)}
                    className="rounded-lg bg-[var(--bg-contrast)] px-3 py-1.5 text-xs font-semibold text-[var(--bg-contrast-fg)] hover:opacity-90"
                  >
                    Publicar ahora
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
};
