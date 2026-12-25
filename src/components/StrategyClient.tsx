"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CONTENT_CATEGORIES, type ContentCategory, type ContentIdeaRecord } from "@/types/factory";
import type { AspectRatio, ProjectFormat } from "@/types/video";
import { AppShell } from "./AppShell";
import { GrowthMonetizationPanel } from "./growth/GrowthMonetizationPanel";

type StrategyClientProps = {
  initialIdeas: ContentIdeaRecord[];
  migrationRequired: boolean;
};

export const StrategyClient: React.FC<StrategyClientProps> = ({
  initialIdeas,
  migrationRequired,
}) => {
  const [ideas, setIdeas] = useState<ContentIdeaRecord[]>(initialIdeas);
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [title, setTitle] = useState("");
  const [topic, setTopic] = useState("");
  const [hook, setHook] = useState("");
  const [category, setCategory] = useState<ContentCategory>("science_technology");
  const [format, setFormat] = useState<ProjectFormat>("short");
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>("9:16");
  const [audienceInterest, setAudienceInterest] = useState(75);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const visibleIdeas =
    categoryFilter === "all"
      ? ideas
      : ideas.filter((i) => i.category === categoryFilter);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !topic.trim()) return;
    setSubmitting(true);
    setNotice(null);
    try {
      const res = await fetch("/api/ideas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          topic,
          hook,
          category,
          format,
          aspect_ratio: aspectRatio,
          audience_interest: audienceInterest,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "No se pudo guardar la idea.");
      setIdeas((prev) => [data.idea as ContentIdeaRecord, ...prev].sort((a, b) => b.priority_score - a.priority_score));
      setTitle("");
      setTopic("");
      setHook("");
      setNotice({
        kind: "ok",
        text: data.scoring?.duplicateWarning
          ? `Idea creada (prioridad ${data.idea.priority_score}). Aviso: similitud alta con "${data.scoring.closestTopic}".`
          : `Idea creada con prioridad ${data.idea.priority_score}/100.`,
      });
    } catch (error) {
      setNotice({
        kind: "error",
        text: error instanceof Error ? error.message : "Error al crear idea.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handlePromote = async (idea: ContentIdeaRecord) => {
    setNotice(null);
    try {
      const res = await fetch(`/api/ideas/${idea.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "promote" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "No se pudo promover la idea.");
      const promotedId = data.project?.id ?? data.projectId;
      setIdeas((prev) =>
        prev.map((i) =>
          i.id === idea.id
            ? { ...i, status: "in_production", promoted_project_id: promotedId }
            : i
        )
      );
      setNotice({ kind: "ok", text: "Idea promovida a proyecto en Producción." });
    } catch (error) {
      setNotice({
        kind: "error",
        text: error instanceof Error ? error.message : "Error al promover.",
      });
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="studio-card flex flex-wrap items-end justify-between gap-4 rounded-3xl p-5">
          <div>
            <span className="inline-block rounded-lg bg-[var(--accent)] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-[var(--accent-fg)]">
              Estrategia
            </span>
            <h1 className="font-display mt-1.5 text-2xl font-bold">
              Banco de ideas y originalidad
            </h1>
            <p className="text-xs text-[var(--text-secondary)]">
              8 categorías · Puntuación de originalidad y viabilidad (sin métricas inventadas)
            </p>
          </div>
        </div>
        <GrowthMonetizationPanel />
        {migrationRequired ? (
          <div className="rounded-xl border border-[var(--accent)] bg-amber-500/10 p-4 text-xs text-[var(--accent)]">
            Para persistir ideas en Supabase, ejecuta{" "}
            <code className="rounded bg-[var(--bg-card)] px-1.5 py-0.5">
              supabase/migrations/002_content_factory.sql
            </code>{" "}
            en el SQL Editor de tu proyecto.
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

        <form
          onSubmit={handleCreate}
          className="grid grid-cols-1 gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 md:grid-cols-2 lg:grid-cols-4"
        >
          <div className="lg:col-span-2">
            <label className="mb-1 block text-xs text-[var(--text-secondary)]">Título</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej. ¿Qué pasaría si la Tierra dejara de girar?"
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
            />
          </div>
          <div className="lg:col-span-2">
            <label className="mb-1 block text-xs text-[var(--text-secondary)]">Tema central</label>
            <input
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Física de rotación terrestre, inercia y océanos"
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
            />
          </div>
          <div className="lg:col-span-2">
            <label className="mb-1 block text-xs text-[var(--text-secondary)]">Gancho (primeros 5s)</label>
            <input
              value={hook}
              onChange={(e) => setHook(e.target.value)}
              placeholder="Si la Tierra frena un segundo, todo saldría volando hacia el este."
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[var(--text-secondary)]">Categoría</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ContentCategory)}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-sm"
            >
              {CONTENT_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-xs text-[var(--text-secondary)]">
              Formato
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as ProjectFormat)}
                className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-2 text-sm text-[var(--text-primary)]"
              >
                <option value="short">Short</option>
                <option value="long">Long</option>
              </select>
            </label>
            <label className="text-xs text-[var(--text-secondary)]">
              Aspecto
              <select
                value={aspectRatio}
                onChange={(e) => setAspectRatio(e.target.value as AspectRatio)}
                className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-2 text-sm text-[var(--text-primary)]"
              >
                <option value="9:16">9:16</option>
                <option value="16:9">16:9</option>
                <option value="1:1">1:1</option>
              </select>
            </label>
          </div>
          <div className="lg:col-span-3">
            <label className="mb-1 block text-xs text-[var(--text-secondary)]">
              Interés estimado de audiencia (manual): {audienceInterest}/100
            </label>
            <input
              type="range"
              min={0}
              max={100}
              value={audienceInterest}
              onChange={(e) => setAudienceInterest(Number(e.target.value))}
              className="w-full"
            />
          </div>
          <div className="flex items-end justify-end">
            <button
              type="submit"
              disabled={submitting || !title.trim() || !topic.trim()}
              className="w-full rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
            >
              {submitting ? "Evaluando..." : "Evaluar y guardar idea"}
            </button>
          </div>
        </form>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setCategoryFilter("all")}
            className={`rounded-full border px-3 py-1 text-xs ${
              categoryFilter === "all"
                ? "border-[var(--border-strong)] bg-[var(--bg-contrast)] text-[var(--bg-contrast-fg)]"
                : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)]"
            }`}
          >
            Todas ({ideas.length})
          </button>
          {CONTENT_CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategoryFilter(c.id)}
              className={`rounded-full border px-3 py-1 text-xs ${
                categoryFilter === c.id
                  ? "border-[var(--border-strong)] bg-[var(--accent)] font-semibold text-[var(--accent-fg)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)]"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        {visibleIdeas.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border-subtle)] py-14 text-center text-sm text-[var(--text-muted)]">
            Sin ideas en esta categoría todavía.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {visibleIdeas.map((idea) => (
              <article
                key={idea.id}
                className="flex flex-col gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="rounded-full bg-[var(--accent)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--accent-fg)]">
                    Prioridad {idea.priority_score}
                  </span>
                  <span className="rounded border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[var(--text-secondary)]">
                    {idea.format} · {idea.aspect_ratio}
                  </span>
                </div>
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">{idea.title}</h2>
                <p className="text-xs text-[var(--text-secondary)]">{idea.topic}</p>
                <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-[var(--bg-subtle)] p-2.5 text-[11px] text-[var(--text-secondary)]">
                  <span>Originalidad: <strong className="text-[var(--text-primary)]">{idea.originality_score}</strong></span>
                  <span>Viabilidad: <strong className="text-[var(--text-primary)]">{idea.production_feasibility}</strong></span>
                  <span>Retención: <strong className="text-[var(--text-primary)]">{idea.retention_potential}</strong></span>
                  <span>Interés: <strong className="text-[var(--text-primary)]">{idea.audience_interest}</strong></span>
                </div>
                <div className="mt-auto flex items-center justify-between pt-2">
                  <span className="text-[11px] text-[var(--text-muted)]">{idea.status}</span>
                  {idea.promoted_project_id ? (
                    <Link
                      href={`/proyecto/${idea.promoted_project_id}`}
                      className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300"
                    >
                      Abrir proyecto
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handlePromote(idea)}
                      className="rounded-lg bg-[var(--bg-contrast)] px-3 py-1.5 text-xs font-semibold text-[var(--bg-contrast-fg)] hover:opacity-90"
                    >
                      Promover a Producción
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
};
