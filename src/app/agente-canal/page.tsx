import fs from "node:fs";
import path from "node:path";
import { AgenteCanalClient } from "@/components/AgenteCanalClient";
import { isMissingTableOrColumnError } from "@/lib/supabase/schemaCompat";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import type {
  ChannelAgentProjectSummary,
  ChannelAgentState,
  ChannelAgentStepKey,
  ChannelAgentStepNumber,
  WinningIdeaRow,
} from "@/types/channelAgent";

export const dynamic = "force-dynamic";

const PROJECTS_ROOT = path.resolve(/*turbopackIgnore: true*/ process.cwd(), "public", "proyectos");

function readJsonSafe<T>(filePath: string, fallback: T): T {
  try {
    if (!fs.existsSync(/*turbopackIgnore: true*/ filePath)) return fallback;
    return JSON.parse(fs.readFileSync(/*turbopackIgnore: true*/ filePath, "utf8")) as T;
  } catch {
    return fallback;
  }
}

export default async function AgenteCanalPage() {
  const bySlug = new Map<string, ChannelAgentProjectSummary>();
  let supabase: ReturnType<typeof getSupabaseServerClient> | null = null;

  try {
    supabase = getSupabaseServerClient();
    const { data } = await supabase.from("projects").select("id, slug, title, topic");
    for (const p of data ?? []) {
      const slug = String(p.slug || "").trim();
      if (!slug) continue;
      bySlug.set(slug, {
        id: String(p.id || "") || null,
        slug,
        title: String(p.title || slug),
        topic: String(p.topic || p.title || slug),
        source: "supabase",
        hasTimestamps: false,
        hasScenes: false,
        hasThumbnail: false,
        durationSec: null,
      });
    }
  } catch {
    supabase = null;
  }

  try {
    if (fs.existsSync(/*turbopackIgnore: true*/ PROJECTS_ROOT)) {
      const entries = fs.readdirSync(/*turbopackIgnore: true*/ PROJECTS_ROOT, { withFileTypes: true });
      for (const e of entries) {
        if (!e.isDirectory() || e.name.startsWith("_")) continue;
        const slug = e.name;
        const dir = path.join(/*turbopackIgnore: true*/ PROJECTS_ROOT, slug);
        if (!fs.existsSync(/*turbopackIgnore: true*/ path.join(/*turbopackIgnore: true*/ dir, "script.txt"))) {
          continue;
        }
        const cfg = readJsonSafe<{ title?: string; topic?: string }>(
          path.join(/*turbopackIgnore: true*/ dir, "video_config.json"),
          {}
        );
        const ts = readJsonSafe<{ durationMs?: number }>(
          path.join(/*turbopackIgnore: true*/ dir, "timestamps.json"),
          {}
        );
        const hasTimestamps = fs.existsSync(/*turbopackIgnore: true*/ path.join(/*turbopackIgnore: true*/ dir, "timestamps.json"));
        const hasScenes = fs.existsSync(/*turbopackIgnore: true*/ path.join(/*turbopackIgnore: true*/ dir, "scenes.json"));
        const hasThumbnail = fs.existsSync(/*turbopackIgnore: true*/ path.join(/*turbopackIgnore: true*/ dir, "thumbnail.png"));
        const durationSec = Number(ts?.durationMs || 0) > 0 ? Number((Number(ts.durationMs) / 1000).toFixed(2)) : null;

        const existing = bySlug.get(slug);
        if (existing) {
          existing.source = "both";
          existing.hasTimestamps = hasTimestamps;
          existing.hasScenes = hasScenes;
          existing.hasThumbnail = hasThumbnail;
          existing.durationSec = durationSec;
        } else {
          bySlug.set(slug, {
            id: null,
            slug,
            title: String(cfg.title || slug),
            topic: String(cfg.topic || cfg.title || slug),
            source: "local",
            hasTimestamps,
            hasScenes,
            hasThumbnail,
            durationSec,
          });
        }
      }
    }
  } catch {
    // serverless sin FS local
  }

  const projects = Array.from(bySlug.values()).sort((a, b) => {
    const prio = (s: string) =>
      s === "sin-friccion-25d" ? 0 : s === "v4-misterio-faro-silencio" ? 1 : 2;
    return prio(a.slug) - prio(b.slug) || a.slug.localeCompare(b.slug);
  });

  const initialSlug = projects[0]?.slug || "sin-friccion-25d";
  const initialDir = path.join(/*turbopackIgnore: true*/ PROJECTS_ROOT, initialSlug);
  const initialThumb = fs.existsSync(/*turbopackIgnore: true*/ path.join(/*turbopackIgnore: true*/ initialDir, "thumbnail.png"))
    ? `/proyectos/${initialSlug}/thumbnail.png`
    : null;

  let initialState: ChannelAgentState | null = null;
  if (supabase) {
    try {
      const [stepsRes, ideasRes] = await Promise.all([
        supabase
          .from("channel_agent_step_results")
          .select("step_number, step_key, payload, summary, updated_at, project_id")
          .eq("project_slug", initialSlug)
          .order("step_number", { ascending: true }),
        supabase
          .from("channel_agent_winning_ideas")
          .select("source_url, raw_title, topic, extracted_hook, views_reported, why_it_worked, niche")
          .eq("project_slug", initialSlug)
          .order("created_at", { ascending: true }),
      ]);
      const missing =
        isMissingTableOrColumnError(stepsRes.error) || isMissingTableOrColumnError(ideasRes.error);
      if (!missing && !stepsRes.error && !ideasRes.error) {
        const steps: ChannelAgentState["steps"] = {};
        let updatedAt: string | null = null;
        let projectId: string | null = null;
        for (const r of stepsRes.data ?? []) {
          const key = r.step_key as ChannelAgentStepKey;
          steps[key] = {
            stepNumber: Number(r.step_number) as ChannelAgentStepNumber,
            stepKey: key,
            payload: r.payload,
            summary: r.summary ?? null,
            updatedAt: String(r.updated_at || new Date().toISOString()),
          };
          if (!updatedAt || String(r.updated_at) > updatedAt) updatedAt = String(r.updated_at);
          if (r.project_id) projectId = String(r.project_id);
        }
        const winningIdeas: WinningIdeaRow[] = (ideasRes.data ?? []).map((row, idx) => ({
          index: idx + 1,
          niche: row.niche as WinningIdeaRow["niche"],
          source_url: row.source_url ?? null,
          raw_title: String(row.raw_title || ""),
          topic: String(row.topic || ""),
          extracted_hook: String(row.extracted_hook || ""),
          views_reported: row.views_reported === null || row.views_reported === undefined ? null : Number(row.views_reported),
          why_it_worked: String(row.why_it_worked || ""),
        }));
        initialState = {
          projectSlug: initialSlug,
          projectId,
          storage: "supabase",
          migrationRequired: false,
          steps,
          winningIdeas,
          updatedAt,
        };
      }
    } catch {
      initialState = null;
    }
  }

  if (!initialState) {
    const raw = readJsonSafe<Partial<ChannelAgentState>>(
      path.join(/*turbopackIgnore: true*/ initialDir, "channel_agent_state.json"),
      {}
    );
    initialState = {
      projectSlug: initialSlug,
      projectId: projects[0]?.id ?? null,
      storage: "local_fallback",
      migrationRequired: true,
      steps: raw.steps ?? {},
      winningIdeas: Array.isArray(raw.winningIdeas) ? raw.winningIdeas : [],
      updatedAt: raw.updatedAt ?? null,
    };
  }

  return (
    <AgenteCanalClient
      initialProjects={projects}
      initialState={initialState}
      initialThumbnailPath={initialThumb}
    />
  );
}
