"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CONTENT_CATEGORIES, type ContentCategory, type ContentIdeaRecord } from "@/types/factory";
import type { AspectRatio, ProjectFormat } from "@/types/video";
import { AppNav } from "./AppNav";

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
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <header className="sticky top-0 z-20 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div>
            <h1 className="text-lg font-bold">Estrategia de Contenido</h1>
            <p className="text-xs text-zinc-400">
              8 categorías · Puntuación de originalidad y viabilidad (sin métricas inventadas)
            </p>
          </div>
          <AppNav />
        </div>
      </header>

      <main className="mx-auto max-w-[1500px] space-y-6 px-6 py-6">
        {migrationRequired ? (
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs text-amber-200">
            Para persistir ideas en Supabase, ejecuta{" "}
            <code className="rounded bg-zinc-900 px-1.5 py-0.5">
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
          className="grid grid-cols-1 gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5 md:grid-cols-2 lg:grid-cols-4"
        >
          <div className="lg:col-span-2">
            <label className="mb-1 block text-xs text-zinc-400">Título</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej. ¿Qué pasaría si la Tierra dejara de girar?"
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm outline-none focus:border-amber-400/60"
            />
          </div>
          <div className="lg:col-span-2">
            <label className="mb-1 block text-xs text-zinc-400">Tema central</label>
            <input
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Física de rotación terrestre, inercia y océanos"
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm outline-none focus:border-amber-400/60"
            />
          </div>
          <div className="lg:col-span-2">
            <label className="mb-1 block text-xs text-zinc-400">Gancho (primeros 5s)</label>
            <input
              value={hook}
              onChange={(e) => setHook(e.target.value)}
              placeholder="Si la Tierra frena un segundo, todo saldría volando hacia el este."
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm outline-none focus:border-amber-400/60"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-zinc-400">Categoría</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ContentCategory)}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm"
            >
              {CONTENT_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-xs text-zinc-400">
              Formato
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as ProjectFormat)}
                className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-2 py-2 text-sm text-zinc-100"
              >
                <option value="short">Short</option>
                <option value="long">Long</option>
              </select>
            </label>
            <label className="text-xs text-zinc-400">
              Aspecto
              <select
                value={aspectRatio}
                onChange={(e) => setAspectRatio(e.target.value as AspectRatio)}
                className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-2 py-2 text-sm text-zinc-100"
              >
                <option value="9:16">9:16</option>
                <option value="16:9">16:9</option>
                <option value="1:1">1:1</option>
              </select>
            </label>
          </div>
          <div className="lg:col-span-3">
            <label className="mb-1 block text-xs text-zinc-400">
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
              className="w-full rounded-lg bg-amber-400 px-4 py-2 text-xs font-bold text-zinc-950 hover:bg-amber-300 disabled:opacity-50"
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
                ? "border-zinc-100 bg-zinc-100 text-zinc-950"
                : "border-zinc-800 bg-zinc-900 text-zinc-300"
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
                  ? "border-amber-400 bg-amber-400/15 text-amber-200"
                  : "border-zinc-800 bg-zinc-900 text-zinc-400"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        {visibleIdeas.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-800 py-14 text-center text-sm text-zinc-500">
            Sin ideas en esta categoría todavía.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {visibleIdeas.map((idea) => (
              <article
                key={idea.id}
                className="flex flex-col gap-3 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="rounded-full bg-amber-400/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-300">
                    Prioridad {idea.priority_score}
                  </span>
                  <span className="rounded border border-zinc-700 bg-zinc-800 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-zinc-300">
                    {idea.format} · {idea.aspect_ratio}
                  </span>
                </div>
                <h2 className="text-sm font-semibold text-zinc-100">{idea.title}</h2>
                <p className="text-xs text-zinc-400">{idea.topic}</p>
                <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-zinc-950/70 p-2.5 text-[11px] text-zinc-400">
                  <span>Originalidad: <strong className="text-zinc-200">{idea.originality_score}</strong></span>
                  <span>Viabilidad: <strong className="text-zinc-200">{idea.production_feasibility}</strong></span>
                  <span>Retención: <strong className="text-zinc-200">{idea.retention_potential}</strong></span>
                  <span>Interés: <strong className="text-zinc-200">{idea.audience_interest}</strong></span>
                </div>
                <div className="mt-auto flex items-center justify-between pt-2">
                  <span className="text-[11px] text-zinc-500">{idea.status}</span>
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
                      className="rounded-lg bg-zinc-100 px-3 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-white"
                    >
                      Promover a Producción
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};
