"use client";

import React, { useState } from "react";
import type { PlatformAccountRecord, PlatformReadiness, PublishingRecord } from "@/types/factory";
import { AppNav } from "./AppNav";

type PublishingClientProps = {
  platforms: PlatformReadiness[];
  accounts: PlatformAccountRecord[];
  initialRecords: PublishingRecord[];
  projects: { id: string; title: string; slug: string }[];
  migrationRequired: boolean;
};

export const PublishingClient: React.FC<PublishingClientProps> = ({
  platforms,
  accounts,
  initialRecords,
  projects,
  migrationRequired,
}) => {
  const [records, setRecords] = useState<PublishingRecord[]>(initialRecords);
  const [projectId, setProjectId] = useState(projects[0]?.id ?? "");
  const [platform, setPlatform] = useState<"youtube" | "tiktok" | "instagram" | "facebook">("youtube");
  const [title, setTitle] = useState("");
  const [scheduledFor, setScheduledFor] = useState("");
  const [notice, setNotice] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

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
      setRecords((prev) => [data as PublishingRecord, ...prev]);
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
      setRecords((prev) =>
        prev.map((r) => (r.id === rec.id ? (data as PublishingRecord) : r))
      );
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
        body: JSON.stringify({ publishingRecordId: rec.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "No se pudo publicar.");
      setRecords((prev) =>
        prev.map((r) => (r.id === rec.id ? (data.record as PublishingRecord) : r))
      );
      setNotice({ kind: "ok", text: "Publicado mediante API oficial." });
    } catch (error) {
      setNotice({
        kind: "error",
        text: error instanceof Error ? error.message : "Error al publicar.",
      });
    }
  };

  const handleConnectOAuth = async (platformId: string) => {
    setNotice(null);
    try {
      const res = await fetch(`/api/publishing/oauth/${platformId}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          `${data.error} Variables requeridas: ${(data.missingEnvVars ?? []).join(", ")}`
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

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <header className="sticky top-0 z-20 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div>
            <h1 className="text-lg font-bold">Publicación Oficial</h1>
            <p className="text-xs text-zinc-400">
              Solo APIs y OAuth oficiales · Autorización explícita obligatoria · Cero publicaciones simuladas
            </p>
          </div>
          <AppNav />
        </div>
      </header>

      <main className="mx-auto max-w-[1500px] space-y-6 px-6 py-6">
        {migrationRequired ? (
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs text-amber-200">
            Para guardar cola de publicación y cuentas OAuth, ejecuta{" "}
            <code className="rounded bg-zinc-900 px-1.5 py-0.5">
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
            const connected = accounts.some(
              (a) => a.platform === p.platform && a.status === "connected"
            );
            return (
              <div
                key={p.platform}
                className="flex flex-col gap-3 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold">{p.label}</h2>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      connected
                        ? "bg-emerald-500/15 text-emerald-300"
                        : p.configured
                          ? "bg-sky-500/15 text-sky-300"
                          : "bg-zinc-800 text-zinc-400"
                    }`}
                  >
                    {connected
                      ? "Conectado"
                      : p.configured
                        ? "OAuth listo"
                        : "Requiere config"}
                  </span>
                </div>
                <p className="text-[11px] text-zinc-400">{p.apiName}</p>
                <p className="text-[11px] leading-relaxed text-zinc-500">{p.notes}</p>
                {p.missingEnvVars.length > 0 ? (
                  <p className="font-mono text-[10px] text-amber-300/90">
                    Faltan: {p.missingEnvVars.join(", ")}
                  </p>
                ) : null}
                <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                  <a
                    href={p.developerPortalUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[11px] text-zinc-400 underline hover:text-zinc-200"
                  >
                    Portal oficial
                  </a>
                  <button
                    type="button"
                    onClick={() => handleConnectOAuth(p.platform)}
                    className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1 text-[11px] font-medium hover:border-zinc-500"
                  >
                    Conectar OAuth
                  </button>
                </div>
              </div>
            );
          })}
        </section>

        {/* Cola de publicación */}
        <form
          onSubmit={handleCreateRecord}
          className="grid grid-cols-1 gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 md:grid-cols-4"
        >
          <select
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
            className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs"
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
            className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs"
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
            className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs"
          />
          <div className="flex gap-2">
            <input
              type="datetime-local"
              value={scheduledFor}
              onChange={(e) => setScheduledFor(e.target.value)}
              className="min-w-0 flex-1 rounded-lg border border-zinc-800 bg-zinc-950 px-2 py-2 text-xs"
            />
            <button
              type="submit"
              disabled={!projectId || !title.trim()}
              className="shrink-0 rounded-lg bg-amber-400 px-3.5 py-2 text-xs font-bold text-zinc-950 disabled:opacity-50"
            >
              Encolar
            </button>
          </div>
        </form>

        {records.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-800 py-12 text-center text-sm text-zinc-500">
            No hay registros de publicación en cola.
          </div>
        ) : (
          <div className="space-y-3">
            {records.map((rec) => (
              <div
                key={rec.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-zinc-800 px-2 py-0.5 text-[10px] font-semibold uppercase text-zinc-300">
                      {rec.platform}
                    </span>
                    <span className="text-xs font-semibold text-zinc-100">{rec.title}</span>
                    <span className="text-[10px] text-zinc-500">{rec.status}</span>
                  </div>
                  {rec.scheduled_for ? (
                    <p className="mt-1 text-[11px] text-zinc-400">
                      Programado: {new Date(rec.scheduled_for).toLocaleString("es-MX")}
                    </p>
                  ) : null}
                </div>
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-1.5 text-xs text-zinc-300">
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
                    className="rounded-lg bg-zinc-100 px-3 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-white"
                  >
                    Publicar ahora
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};
