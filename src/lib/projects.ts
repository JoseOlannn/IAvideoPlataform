import fs from "node:fs";
import path from "node:path";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import type {
  PipelineState,
  PublishingPackage,
  QualityControlReport,
} from "@/types/factory";
import type {
  ProjectRecord,
  RenderJobRecord,
  ReviewNoteRecord,
  SceneRecord,
  TimestampsFile,
  WordTimestamp,
} from "@/types/video";

export type ProjectSummary = ProjectRecord & {
  scene_count: number;
  pending_notes_count: number;
  thumbnail_url: string | null;
};

export type AudioReport = {
  slug: string;
  musicMood: string;
  outputPath: string;
  narrationRmsDb: number;
  musicRmsDb: number;
  sfxCount: number;
  duckingApplied: boolean;
  finalMixRmsDb: number;
  finalMixPeakDb: number;
  passed: boolean;
};

export type ProjectBundle = {
  project: ProjectRecord;
  scenes: SceneRecord[];
  scenesFromLocalFallback: boolean;
  review_notes: ReviewNoteRecord[];
  render_jobs: RenderJobRecord[];
  captions: WordTimestamp[];
  durationMs: number;
  durationInFrames: number;
  pipelineState: PipelineState | null;
  qcReport: QualityControlReport | null;
  publishingPackage: PublishingPackage | null;
  audioReport: AudioReport | null;
  contactSheetPath: string | null;
  thumbnailUrl: string | null;
};

function readProjectJsonFile<T>(slug: string, filename: string): T | null {
  const target = path.resolve(PROJECTS_PUBLIC_ROOT, slug, filename);
  if (!target.startsWith(PROJECTS_PUBLIC_ROOT + path.sep)) return null;
  if (!fs.existsSync(target)) return null;
  try {
    return JSON.parse(fs.readFileSync(target, "utf8")) as T;
  } catch {
    return null;
  }
}

export const PROJECTS_PUBLIC_ROOT = path.resolve(
  process.cwd(),
  "public",
  "proyectos"
);

export function computeDurationInFrames(
  durationMs: number,
  scenes: SceneRecord[],
  fps = 30
): number {
  const maxSceneEndMs = scenes.reduce(
    (max, scene) => Math.max(max, Number(scene.end_ms) || 0),
    0
  );
  const maxMs = Math.max(durationMs, maxSceneEndMs, 3000);
  return Math.max(30, Math.ceil((maxMs / 1000) * fps));
}

export function loadLocalCaptions(
  captionsPath: string | null,
  slug: string
): { captions: WordTimestamp[]; durationMs: number } {
  const candidates: string[] = [];

  if (captionsPath) {
    const cleanRel = captionsPath.replace(/^\/+/, "");
    candidates.push(path.resolve(process.cwd(), "public", cleanRel));
  }
  candidates.push(path.resolve(PROJECTS_PUBLIC_ROOT, slug, "timestamps.json"));

  for (const candidate of candidates) {
    if (!candidate.startsWith(PROJECTS_PUBLIC_ROOT + path.sep)) {
      continue;
    }
    if (!fs.existsSync(candidate)) {
      continue;
    }
    try {
      const parsed = JSON.parse(
        fs.readFileSync(candidate, "utf8")
      ) as Partial<TimestampsFile> | WordTimestamp[];

      if (Array.isArray(parsed)) {
        const lastEnd = parsed.length > 0 ? parsed[parsed.length - 1].endMs : 0;
        return { captions: parsed, durationMs: Number(lastEnd) || 0 };
      }

      const words = Array.isArray(parsed.words) ? parsed.words : [];
      const fallbackEnd = words.length > 0 ? words[words.length - 1].endMs : 0;
      return {
        captions: words,
        durationMs: Number(parsed.durationMs) || Number(fallbackEnd) || 0,
      };
    } catch {
      return { captions: [], durationMs: 0 };
    }
  }

  return { captions: [], durationMs: 0 };
}

export async function loadCaptions(
  captionsPath: string | null,
  slug: string
): Promise<{ captions: WordTimestamp[]; durationMs: number }> {
  const local = loadLocalCaptions(captionsPath, slug);
  if (local.captions.length > 0) {
    return local;
  }

  if (
    captionsPath &&
    (captionsPath.startsWith("http://") || captionsPath.startsWith("https://"))
  ) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(captionsPath, {
        cache: "no-store",
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (res.ok) {
        const parsed = (await res.json()) as
          | Partial<TimestampsFile>
          | WordTimestamp[];
        if (Array.isArray(parsed)) {
          const lastEnd = parsed.length > 0 ? parsed[parsed.length - 1].endMs : 0;
          return { captions: parsed, durationMs: Number(lastEnd) || 0 };
        }
        const words = Array.isArray(parsed.words) ? parsed.words : [];
        const fallbackEnd = words.length > 0 ? words[words.length - 1].endMs : 0;
        return {
          captions: words,
          durationMs: Number(parsed.durationMs) || Number(fallbackEnd) || 0,
        };
      }
    } catch {
      return local;
    }
  }

  return local;
}

function isRemoteUrl(val: unknown): val is string {
  return (
    typeof val === "string" &&
    (val.startsWith("http://") || val.startsWith("https://"))
  );
}

export async function listProjects(): Promise<ProjectSummary[]> {
  const supabase = getSupabaseServerClient();

  const [projectsRes, scenesRes, notesRes] = await Promise.all([
    supabase
      .from("projects")
      .select("*")
      .order("updated_at", { ascending: false }),
    supabase.from("scenes").select("project_id"),
    supabase.from("review_notes").select("project_id").eq("resolved", false),
  ]);

  if (projectsRes.error) {
    throw new Error(projectsRes.error.message);
  }
  if (scenesRes.error) {
    throw new Error(scenesRes.error.message);
  }
  if (notesRes.error) {
    throw new Error(notesRes.error.message);
  }

  const sceneCounts = new Map<string, number>();
  for (const row of scenesRes.data ?? []) {
    const pid = String(row.project_id);
    sceneCounts.set(pid, (sceneCounts.get(pid) ?? 0) + 1);
  }

  const pendingNoteCounts = new Map<string, number>();
  for (const row of notesRes.data ?? []) {
    const pid = String(row.project_id);
    pendingNoteCounts.set(pid, (pendingNoteCounts.get(pid) ?? 0) + 1);
  }

  return ((projectsRes.data ?? []) as ProjectRecord[]).map((project) => {
    const dbSceneCount = sceneCounts.get(project.id) ?? 0;
    const localScenes =
      dbSceneCount === 0
        ? readProjectJsonFile<SceneRecord[]>(project.slug, "scenes.json")
        : null;
    const thumbFs = path.resolve(PROJECTS_PUBLIC_ROOT, project.slug, "thumbnail.png");
    const hasThumb =
      thumbFs.startsWith(PROJECTS_PUBLIC_ROOT + path.sep) && fs.existsSync(thumbFs);
    const remoteThumb = isRemoteUrl(project.thumbnail_path)
      ? project.thumbnail_path
      : isRemoteUrl(project.metadata_json?.thumbnail_url)
        ? project.metadata_json.thumbnail_url
        : null;

    return {
      ...project,
      scene_count: dbSceneCount > 0 ? dbSceneCount : (localScenes?.length ?? 0),
      pending_notes_count: pendingNoteCounts.get(project.id) ?? 0,
      thumbnail_url: hasThumb
        ? `/proyectos/${project.slug}/thumbnail.png`
        : remoteThumb,
    };
  });
}

export async function getProjectBundle(
  id: string
): Promise<ProjectBundle | null> {
  const supabase = getSupabaseServerClient();

  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (projectError) {
    throw new Error(projectError.message);
  }
  if (!project) {
    return null;
  }

  const [scenesRes, notesRes, jobsRes] = await Promise.all([
    supabase
      .from("scenes")
      .select("*")
      .eq("project_id", id)
      .order("scene_order", { ascending: true }),
    supabase
      .from("review_notes")
      .select("*")
      .eq("project_id", id)
      .order("created_at", { ascending: false }),
    supabase
      .from("render_jobs")
      .select("*")
      .eq("project_id", id)
      .order("created_at", { ascending: false })
      .limit(10),
  ]);

  if (scenesRes.error) {
    throw new Error(scenesRes.error.message);
  }
  if (notesRes.error) {
    throw new Error(notesRes.error.message);
  }
  if (jobsRes.error) {
    throw new Error(jobsRes.error.message);
  }

  const typedProject = project as ProjectRecord;
  const dbScenes = (scenesRes.data ?? []) as SceneRecord[];
  let scenes = dbScenes;
  let scenesFromLocalFallback = false;
  if (dbScenes.length === 0) {
    const localScenes = readProjectJsonFile<SceneRecord[]>(
      typedProject.slug,
      "scenes.json"
    );
    if (Array.isArray(localScenes) && localScenes.length > 0) {
      scenes = localScenes;
      scenesFromLocalFallback = true;
    }
  }
  const review_notes = (notesRes.data ?? []) as ReviewNoteRecord[];
  const render_jobs = (jobsRes.data ?? []) as RenderJobRecord[];

  const localVideoFs = path.resolve(
    PROJECTS_PUBLIC_ROOT,
    typedProject.slug,
    "final.mp4"
  );
  if (
    !typedProject.video_path &&
    localVideoFs.startsWith(PROJECTS_PUBLIC_ROOT + path.sep) &&
    fs.existsSync(localVideoFs)
  ) {
    typedProject.video_path = `/proyectos/${typedProject.slug}/final.mp4`;
  }

  const thumbFs = path.resolve(
    PROJECTS_PUBLIC_ROOT,
    typedProject.slug,
    "thumbnail.png"
  );
  const remoteThumb = isRemoteUrl(typedProject.thumbnail_path)
    ? typedProject.thumbnail_path
    : isRemoteUrl(typedProject.metadata_json?.thumbnail_url)
      ? typedProject.metadata_json.thumbnail_url
      : null;
  const thumbnailUrl =
    thumbFs.startsWith(PROJECTS_PUBLIC_ROOT + path.sep) && fs.existsSync(thumbFs)
      ? `/proyectos/${typedProject.slug}/thumbnail.png`
      : remoteThumb;

  const { captions, durationMs: fileDurationMs } = await loadCaptions(
    typedProject.captions_path,
    typedProject.slug
  );
  const metadataDurationMs = Number(typedProject.metadata_json?.duration_ms) || 0;
  const durationMs = Math.max(fileDurationMs, metadataDurationMs);
  const durationInFrames = computeDurationInFrames(durationMs, scenes, 30);

  const pipelineState = readProjectJsonFile<PipelineState>(
    typedProject.slug,
    "pipeline_state.json"
  );
  const qcReport =
    readProjectJsonFile<QualityControlReport>(
      typedProject.slug,
      "qc_report.json"
    ) ??
    ((typedProject.qc_report_json as QualityControlReport | null) ?? null);
  const publishingPackage =
    readProjectJsonFile<PublishingPackage>(
      typedProject.slug,
      "publishing_package.json"
    ) ??
    ((typedProject.publishing_package_json as PublishingPackage | null) ?? null);
  const audioReport =
    readProjectJsonFile<AudioReport>(typedProject.slug, "audio_report.json") ??
    ((typedProject.metadata_json?.audio_report as AudioReport | undefined) ??
      null);
  const contactSheetFs = path.resolve(
    PROJECTS_PUBLIC_ROOT,
    typedProject.slug,
    "contact_sheet.png"
  );
  const contactSheetPath = fs.existsSync(contactSheetFs)
    ? `/proyectos/${typedProject.slug}/contact_sheet.png`
    : isRemoteUrl(typedProject.metadata_json?.contact_sheet_url)
      ? typedProject.metadata_json.contact_sheet_url
      : null;

  return {
    project: typedProject,
    scenes,
    scenesFromLocalFallback,
    review_notes,
    render_jobs,
    captions,
    durationMs,
    durationInFrames,
    pipelineState,
    qcReport,
    publishingPackage,
    audioReport,
    contactSheetPath,
    thumbnailUrl,
  };
}
