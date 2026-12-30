import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { requireOwnerApiSession } from "@/lib/auth/session";
import { isMissingTableOrColumnError } from "@/lib/supabase/schemaCompat";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import {
  STEP_KEYS,
  analyzeRetentionCsv,
  analyzeWhereToCut,
  analyzeWinningIdeas,
  generateScriptWithFiveHooks,
  generateTitlesAndVerticalCover,
} from "@/lib/channelAgent/core.mjs";
import type {
  ChannelAgentProjectSummary,
  ChannelAgentState,
  ChannelAgentStepKey,
  ChannelAgentStepNumber,
  WinningIdeaRow,
} from "@/types/channelAgent";

export const dynamic = "force-dynamic";

const SAFE_SLUG_RE = /^[a-z0-9][a-z0-9_-]*$/i;
const PROJECTS_ROOT = path.resolve(/*turbopackIgnore: true*/ process.cwd(), "public", "proyectos");

function sanitizeSlug(raw: unknown): string {
  const s = String(raw || "").trim();
  return SAFE_SLUG_RE.test(s) ? s : "";
}

function readJsonSafe<T>(filePath: string, fallback: T): T {
  try {
    if (!fs.existsSync(/*turbopackIgnore: true*/ filePath)) return fallback;
    return JSON.parse(fs.readFileSync(/*turbopackIgnore: true*/ filePath, "utf8")) as T;
  } catch {
    return fallback;
  }
}

function readTextSafe(filePath: string): string {
  try {
    if (!fs.existsSync(/*turbopackIgnore: true*/ filePath)) return "";
    return fs.readFileSync(/*turbopackIgnore: true*/ filePath, "utf8");
  } catch {
    return "";
  }
}

function getLocalProjectDir(slug: string): string | null {
  const clean = sanitizeSlug(slug);
  if (!clean) return null;
  const dir = path.resolve(/*turbopackIgnore: true*/ PROJECTS_ROOT, clean);
  if (!dir.startsWith(PROJECTS_ROOT + path.sep)) return null;
  return fs.existsSync(/*turbopackIgnore: true*/ dir) ? dir : null;
}

function loadLocalProjectAssets(slug: string) {
  const dir = getLocalProjectDir(slug);
  if (!dir) {
    return {
      scriptText: "",
      words: [] as Array<{ word: string; startMs: number; endMs: number }>,
      scenes: [] as Array<Record<string, unknown>>,
      qcReport: null as Record<string, unknown> | null,
      videoConfig: null as Record<string, unknown> | null,
      thumbnailPath: null as string | null,
      durationSec: null as number | null,
    };
  }
  const scriptText = readTextSafe(path.join(/*turbopackIgnore: true*/ dir, "script.txt"));
  const ts = readJsonSafe<{ durationMs?: number; words?: Array<{ word: string; startMs: number; endMs: number }> }>(
    path.join(/*turbopackIgnore: true*/ dir, "timestamps.json"),
    {}
  );
  const scenes = readJsonSafe<Array<Record<string, unknown>>>(
    path.join(/*turbopackIgnore: true*/ dir, "scenes.json"),
    []
  );
  const qcReport = readJsonSafe<Record<string, unknown> | null>(
    path.join(/*turbopackIgnore: true*/ dir, "qc_report.json"),
    null
  );
  const videoConfig = readJsonSafe<Record<string, unknown> | null>(
    path.join(/*turbopackIgnore: true*/ dir, "video_config.json"),
    null
  );
  const thumbExists = fs.existsSync(/*turbopackIgnore: true*/ path.join(/*turbopackIgnore: true*/ dir, "thumbnail.png"));
  const durMs = Number(ts?.durationMs || 0);
  return {
    scriptText,
    words: Array.isArray(ts?.words) ? ts.words : [],
    scenes: Array.isArray(scenes) ? scenes : [],
    qcReport,
    videoConfig,
    thumbnailPath: thumbExists ? `/proyectos/${slug}/thumbnail.png` : null,
    durationSec: durMs > 0 ? Number((durMs / 1000).toFixed(2)) : null,
  };
}

function listCombinedProjects(
  dbProjects: Array<{ id?: string; slug?: string; title?: string; topic?: string }>
): ChannelAgentProjectSummary[] {
  const bySlug = new Map<string, ChannelAgentProjectSummary>();
  for (const p of dbProjects) {
    const slug = sanitizeSlug(p.slug);
    if (!slug) continue;
    bySlug.set(slug, {
      id: p.id ?? null,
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

  try {
    if (fs.existsSync(/*turbopackIgnore: true*/ PROJECTS_ROOT)) {
      const entries = fs.readdirSync(/*turbopackIgnore: true*/ PROJECTS_ROOT, { withFileTypes: true });
      for (const e of entries) {
        if (!e.isDirectory() || e.name.startsWith("_")) continue;
        const slug = sanitizeSlug(e.name);
        if (!slug) continue;
        const dir = path.join(/*turbopackIgnore: true*/ PROJECTS_ROOT, slug);
        const hasScript = fs.existsSync(/*turbopackIgnore: true*/ path.join(/*turbopackIgnore: true*/ dir, "script.txt"));
        if (!hasScript) continue;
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
          if (!existing.topic && cfg.topic) existing.topic = cfg.topic;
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
    // ignorar si el entorno no tiene filesystem local (serverless)
  }

  return Array.from(bySlug.values()).sort((a, b) => {
    const prio = (s: string) =>
      s === "sin-friccion-25d" ? 0 : s === "v4-misterio-faro-silencio" ? 1 : 2;
    return prio(a.slug) - prio(b.slug) || a.slug.localeCompare(b.slug);
  });
}

function readLocalState(slug: string): ChannelAgentState {
  const dir = getLocalProjectDir(slug);
  if (!dir) {
    return {
      projectSlug: slug,
      projectId: null,
      storage: "local_fallback",
      migrationRequired: true,
      steps: {},
      winningIdeas: [],
      updatedAt: null,
    };
  }
  const statePath = path.join(/*turbopackIgnore: true*/ dir, "channel_agent_state.json");
  const raw = readJsonSafe<Partial<ChannelAgentState>>(statePath, {});
  return {
    projectSlug: slug,
    projectId: raw.projectId ?? null,
    storage: "local_fallback",
    migrationRequired: true,
    steps: raw.steps ?? {},
    winningIdeas: Array.isArray(raw.winningIdeas) ? raw.winningIdeas : [],
    updatedAt: raw.updatedAt ?? null,
  };
}

function writeLocalState(slug: string, state: ChannelAgentState) {
  const dir = getLocalProjectDir(slug);
  if (!dir) return false;
  const statePath = path.join(/*turbopackIgnore: true*/ dir, "channel_agent_state.json");
  fs.writeFileSync(/*turbopackIgnore: true*/ statePath, JSON.stringify(state, null, 2), "utf8");
  return true;
}

export async function GET(req: Request) {
  const __auth = await requireOwnerApiSession();
  if (!__auth.ok) return __auth.response;

  try {
    const url = new URL(req.url);
    const requestedSlug = sanitizeSlug(url.searchParams.get("slug"));

    let dbProjects: Array<{ id?: string; slug?: string; title?: string; topic?: string }> = [];
    let supabase: ReturnType<typeof getSupabaseServerClient> | null = null;
    try {
      supabase = getSupabaseServerClient();
      const { data } = await supabase.from("projects").select("id, slug, title, topic");
      dbProjects = (data ?? []) as typeof dbProjects;
    } catch {
      supabase = null;
    }

    const projects = listCombinedProjects(dbProjects);
    const activeSlug = requestedSlug || projects[0]?.slug || "sin-friccion-25d";
    const assets = loadLocalProjectAssets(activeSlug);

    let state: ChannelAgentState | null = null;
    if (supabase) {
      const [stepsRes, ideasRes] = await Promise.all([
        supabase
          .from("channel_agent_step_results")
          .select("step_number, step_key, payload, summary, updated_at, project_id")
          .eq("project_slug", activeSlug)
          .order("step_number", { ascending: true }),
        supabase
          .from("channel_agent_winning_ideas")
          .select("source_url, raw_title, topic, extracted_hook, views_reported, why_it_worked, niche")
          .eq("project_slug", activeSlug)
          .order("created_at", { ascending: true }),
      ]);

      const missing =
        isMissingTableOrColumnError(stepsRes.error) || isMissingTableOrColumnError(ideasRes.error);
      if (!missing && !stepsRes.error && !ideasRes.error) {
        const steps: Partial<Record<ChannelAgentStepKey, ChannelAgentState["steps"][ChannelAgentStepKey]>> = {};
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
        state = {
          projectSlug: activeSlug,
          projectId,
          storage: "supabase",
          migrationRequired: false,
          steps,
          winningIdeas,
          updatedAt,
        };
      }
    }

    if (!state) {
      state = readLocalState(activeSlug);
    }

    return NextResponse.json({
      projects,
      activeSlug,
      projectAssets: {
        hasScript: Boolean(assets.scriptText),
        scriptPreview: assets.scriptText.slice(0, 600),
        wordCount: assets.words.length,
        sceneCount: assets.scenes.length,
        thumbnailPath: assets.thumbnailPath,
        durationSec: assets.durationSec,
        topic: String((assets.videoConfig?.topic as string) || (assets.videoConfig?.title as string) || activeSlug),
        title: String((assets.videoConfig?.title as string) || activeSlug),
      },
      state,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error interno en Agente Canal." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const __auth = await requireOwnerApiSession();
  if (!__auth.ok) return __auth.response;

  try {
    const body = (await req.json()) as {
      action?: string;
      projectSlug?: string;
      targetSlug?: string;
      projectId?: string | null;
      step?: number;
      input?: Record<string, unknown>;
      save?: boolean;
    };

    if (body.action === "export_to_production") {
      const targetSlug = sanitizeSlug(body.targetSlug || body.projectSlug);
      if (!targetSlug) {
        return NextResponse.json({ error: "targetSlug inválido para exportar a producción." }, { status: 400 });
      }
      const inp = (body.input && typeof body.input === "object" ? body.input : {}) as Record<string, unknown>;
      const scriptOut = String(inp.scriptText || "").trim();
      const titleOut = String(inp.title || targetSlug).trim();
      const topicOut = String(inp.topic || titleOut).trim();
      const nicheOut = String(inp.niche || "que_pasaria_si").trim();
      if (!scriptOut || scriptOut.split(/\s+/).filter(Boolean).length < 12) {
        return NextResponse.json({ error: "El guion debe tener al menos 12 palabras para exportar a Remotion." }, { status: 400 });
      }
      const outDir = path.resolve(/*turbopackIgnore: true*/ PROJECTS_ROOT, targetSlug);
      if (!outDir.startsWith(PROJECTS_ROOT + path.sep)) {
        return NextResponse.json({ error: "Ruta de proyecto inválida." }, { status: 400 });
      }
      fs.mkdirSync(/*turbopackIgnore: true*/ outDir, { recursive: true });
      const genreMap: Record<string, string> = {
        misterio: "misterio",
        dato_animal: "ciencia",
        stickman: "educacion",
        que_pasaria_si: "ciencia",
      };
      const videoConfig = {
        slug: targetSlug,
        title: titleOut,
        topic: topicOut,
        format: "short",
        aspectRatio: "9:16",
        genre: genreMap[nicheOut] || "ciencia",
        subtitleStyle: "viral_yellow",
        thumbnailText: String(inp.thumbnailText || "").trim() || undefined,
        sourceModule: "agente_canal",
        externalCostUsd: 0,
      };
      fs.writeFileSync(/*turbopackIgnore: true*/ path.join(/*turbopackIgnore: true*/ outDir, "script.txt"), scriptOut + "\n", "utf8");
      fs.writeFileSync(/*turbopackIgnore: true*/ path.join(/*turbopackIgnore: true*/ outDir, "video_config.json"), JSON.stringify(videoConfig, null, 2), "utf8");
      return NextResponse.json({
        exported: true,
        targetSlug,
        scriptPath: `public/proyectos/${targetSlug}/script.txt`,
        configPath: `public/proyectos/${targetSlug}/video_config.json`,
        renderCommand: `node scripts/factory_pipeline.mjs --slug ${targetSlug} --clean`,
      });
    }

    const projectSlug = sanitizeSlug(body.projectSlug);
    const stepNumber = Number(body.step) as ChannelAgentStepNumber;
    if (!projectSlug) {
      return NextResponse.json({ error: "projectSlug inválido o faltante." }, { status: 400 });
    }
    if (![1, 2, 3, 4, 5].includes(stepNumber)) {
      return NextResponse.json({ error: "step debe ser un entero entre 1 y 5." }, { status: 400 });
    }

    const input = (body.input && typeof body.input === "object" ? body.input : {}) as Record<string, unknown>;
    const shouldSave = body.save !== false;
    const assets = loadLocalProjectAssets(projectSlug);
    const stepKey = STEP_KEYS[stepNumber] as ChannelAgentStepKey;

    let payload: unknown;
    let summary = "";

    if (stepNumber === 1) {
      const res = analyzeWinningIdeas({
        rawInput: typeof input.rawInput === "string" ? input.rawInput : "",
        items: Array.isArray(input.items) ? input.items : null,
        niche: typeof input.niche === "string" ? input.niche : "que_pasaria_si",
      });
      if (res.totalEntries === 0) {
        return NextResponse.json({ error: "Ingresa al menos 1 link o título para analizar." }, { status: 400 });
      }
      payload = res;
      summary = `${res.totalEntries} idea(s) analizadas (${res.niche}, sin scraping).`;
    } else if (stepNumber === 2) {
      const res = generateScriptWithFiveHooks({
        topic: typeof input.topic === "string" ? input.topic : String(assets.videoConfig?.topic || projectSlug),
        niche: typeof input.niche === "string" ? input.niche : "que_pasaria_si",
        selectedHookIndex: Number(input.selectedHookIndex ?? 0),
        targetDurationSec: Number(input.targetDurationSec ?? 60),
        tomorrowTopic: typeof input.tomorrowTopic === "string" ? input.tomorrowTopic : "",
        existingScript: typeof input.existingScript === "string" ? input.existingScript : assets.scriptText,
      });
      if (typeof input.editedScriptText === "string" && input.editedScriptText.trim()) {
        res.scriptText = input.editedScriptText.trim();
        res.wordCount = res.scriptText.split(/\s+/).filter(Boolean).length;
        res.estimatedDurationSec = Math.min(179, Number((res.wordCount / 2.65).toFixed(1)));
      }
      payload = res;
      summary = `5 ganchos de 2s + guion ~${res.estimatedDurationSec}s (${res.wordCount} palabras).`;
    } else if (stepNumber === 3) {
      const res = generateTitlesAndVerticalCover({
        topic: typeof input.topic === "string" ? input.topic : String(assets.videoConfig?.topic || projectSlug),
        niche: typeof input.niche === "string" ? input.niche : "que_pasaria_si",
        scriptText: typeof input.scriptText === "string" ? input.scriptText : assets.scriptText,
        selectedTitleIndex: Number(input.selectedTitleIndex ?? 0),
        customThumbnailText: typeof input.customThumbnailText === "string" ? input.customThumbnailText : "",
        existingThumbnailPath: assets.thumbnailPath,
      });
      payload = res;
      summary = `3 títulos con número grande + portada "${res.thumbnailText}" (${res.verticalCover.wordCount} pal.).`;
    } else if (stepNumber === 4) {
      const res = analyzeWhereToCut({
        words: Array.isArray(input.words) ? input.words : assets.words,
        scenes: Array.isArray(input.scenes) ? input.scenes : assets.scenes,
        scriptText: typeof input.scriptText === "string" ? input.scriptText : assets.scriptText,
        qcReport: (input.qcReport as Record<string, unknown>) || assets.qcReport,
      });
      payload = res;
      summary = `${res.counts.total} corte(s) sugeridos: ${res.counts.pauses} pausas >0.4s, ${res.counts.longSentences} frases largas, ${res.counts.staticScenes} escenas lentas/estáticas.`;
    } else {
      const csvText = typeof input.csvText === "string" ? input.csvText : "";
      const res = analyzeRetentionCsv({
        csvText,
        words: Array.isArray(input.words) ? input.words : assets.words,
        scriptText: typeof input.scriptText === "string" ? input.scriptText : assets.scriptText,
        durationSec: Number(input.durationSec || assets.durationSec || 0),
      });
      payload = res;
      summary = res.worstDrop
        ? `Mayor caída -${res.worstDrop.dropPct}% en ${res.worstDrop.timecode} · 3 arreglos generados.`
        : `Retención media ${res.avgRetentionPct}% · 3 arreglos generados.`;
    }

    const now = new Date().toISOString();
    let storage: "supabase" | "local_fallback" = "local_fallback";
    let migrationRequired = true;

    if (shouldSave) {
      try {
        const supabase = getSupabaseServerClient();
        const projectId = typeof body.projectId === "string" && body.projectId ? body.projectId : null;
        const { error: upsertErr } = await supabase
          .from("channel_agent_step_results")
          .upsert(
            {
              project_id: projectId,
              project_slug: projectSlug,
              step_number: stepNumber,
              step_key: stepKey,
              payload,
              summary,
              updated_at: now,
            },
            { onConflict: "project_slug,step_number" }
          );

        if (upsertErr) {
          if (!isMissingTableOrColumnError(upsertErr)) {
            return NextResponse.json({ error: upsertErr.message }, { status: 500 });
          }
        } else {
          if (stepNumber === 1) {
            const p1 = payload as { rows: WinningIdeaRow[] };
            await supabase.from("channel_agent_winning_ideas").delete().eq("project_slug", projectSlug);
            if (p1.rows.length > 0) {
              await supabase.from("channel_agent_winning_ideas").insert(
                p1.rows.map((r) => ({
                  project_id: projectId,
                  project_slug: projectSlug,
                  niche: r.niche,
                  source_url: r.source_url,
                  raw_title: r.raw_title,
                  topic: r.topic,
                  extracted_hook: r.extracted_hook,
                  views_reported: r.views_reported,
                  why_it_worked: r.why_it_worked,
                }))
              );
            }
          }
          storage = "supabase";
          migrationRequired = false;
        }
      } catch {
        storage = "local_fallback";
        migrationRequired = true;
      }

      if (storage === "local_fallback") {
        const cur = readLocalState(projectSlug);
        cur.steps[stepKey] = {
          stepNumber,
          stepKey,
          payload,
          summary,
          updatedAt: now,
        };
        if (stepNumber === 1) {
          cur.winningIdeas = ((payload as { rows?: WinningIdeaRow[] }).rows ?? []);
        }
        cur.updatedAt = now;
        writeLocalState(projectSlug, cur);
      }
    }

    return NextResponse.json({
      projectSlug,
      stepNumber,
      stepKey,
      summary,
      payload,
      storage,
      migrationRequired,
      updatedAt: now,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error al procesar el paso de Agente Canal." },
      { status: 400 }
    );
  }
}
