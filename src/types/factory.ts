import type { AspectRatio, ProjectFormat } from "./video";

export type ContentCategory =
  | "science_technology"
  | "interesting_facts"
  | "history"
  | "psychology"
  | "educational_storytelling"
  | "futuristic_scenarios"
  | "math_physics_simulations"
  | "programming_ai";

export const CONTENT_CATEGORIES: { id: ContentCategory; label: string }[] = [
  { id: "science_technology", label: "Ciencia y tecnología" },
  { id: "interesting_facts", label: "Datos curiosos" },
  { id: "history", label: "Historia" },
  { id: "psychology", label: "Psicología" },
  { id: "educational_storytelling", label: "Storytelling educativo" },
  { id: "futuristic_scenarios", label: "Escenarios futuristas" },
  { id: "math_physics_simulations", label: "Matemáticas y física" },
  { id: "programming_ai", label: "Programación e IA" },
];

export const PIPELINE_STAGES = [
  "idea_intake",
  "research",
  "script_generation",
  "storyboard",
  "scene_breakdown",
  "visual_config",
  "voice_narration",
  "subtitle_sync",
  "video_render",
  "quality_control",
  "publishing_package",
  "ready_for_analytics",
] as const;

export type PipelineStageName = (typeof PIPELINE_STAGES)[number];

export type PipelineStageStatus =
  | "pending"
  | "running"
  | "completed"
  | "failed"
  | "skipped";

export type PipelineStageEntry = {
  status: PipelineStageStatus;
  updatedAt: string | null;
  artifact?: string | null;
  error?: string | null;
};

export type PipelineState = {
  slug: string;
  topic: string;
  format: ProjectFormat;
  aspectRatio: AspectRatio;
  category: ContentCategory;
  status: "running" | "paused" | "completed" | "failed";
  currentStage: PipelineStageName;
  stages: Record<PipelineStageName, PipelineStageEntry>;
  startedAt: string;
  updatedAt: string;
  completedAt: string | null;
};

export type QualityCheckItem = {
  name: string;
  passed: boolean;
  detail: string;
};

export type QualityScores = {
  technical: number;
  visual: number;
  audio: number;
  narrative: number;
  subtitles: number;
  editing: number;
  social_readiness: number;
};

export type QualityControlReport = {
  slug: string;
  videoPath: string;
  aspectRatio: AspectRatio;
  checkedAt: string;
  passed: boolean;
  overallScore?: number;
  scores?: QualityScores;
  defects?: string[];
  sceneStats?: {
    sceneCount?: number;
    uniqueBackgrounds?: number;
    uniqueShots?: number;
    uniqueTransitions?: number;
    uniqueCameras?: number;
    temporalGaps?: number;
    longScenes?: number;
  };
  ffprobe: {
    codec: string | null;
    width: number | null;
    height: number | null;
    fps: number | null;
    durationSec: number | null;
    audioCodec: string | null;
    meanVolumeDb: number | null;
    maxVolumeDb: number | null;
  };
  visual?: {
    contactSheetPath?: string | null;
    minFrameLuma?: number | null;
    avgFrameDiff?: number | null;
    frozenPairsCount?: number | null;
    minMotionDiff?: number | null;
    repeatedFramePairs?: number | null;
    uniqueVisualRatio?: number | null;
    subtitleVisibleRatio?: number | null;
  };
  checks: QualityCheckItem[];
};

export type PlatformId = "youtube" | "tiktok" | "instagram" | "facebook";

export type PlatformPackageVariant = {
  title: string;
  description: string;
  caption: string;
  hashtags: string[];
  recommendedFormat: AspectRatio;
};

export type PublishingPackage = {
  slug: string;
  generatedAt: string;
  videoPath: string;
  thumbnailPath: string | null;
  subtitlesSrtPath: string | null;
  platforms: Record<PlatformId, PlatformPackageVariant>;
};

export type IdeaStatus =
  | "backlog"
  | "approved"
  | "in_production"
  | "published"
  | "archived";

export type ContentIdeaRecord = {
  id: string;
  title: string;
  topic: string;
  category: ContentCategory;
  format: ProjectFormat;
  aspect_ratio: AspectRatio;
  hook: string;
  audience_interest: number;
  production_feasibility: number;
  originality_score: number;
  retention_potential: number;
  priority_score: number;
  status: IdeaStatus;
  promoted_project_id: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type PlatformReadiness = {
  platform: PlatformId;
  label: string;
  configured: boolean;
  apiName: string;
  missingEnvVars: string[];
  requiredScopes: string[];
  developerPortalUrl: string;
  supportsDirectUpload: boolean;
  requiresAppReview: boolean;
  notes: string;
};

export type PlatformAccountRecord = {
  id: string;
  platform: PlatformId;
  account_name: string;
  external_account_id: string | null;
  scopes: string[];
  token_expires_at: string | null;
  status: "connected" | "expired" | "revoked" | "pending_approval";
  created_at: string;
  updated_at: string;
};

export type PublishingStatus =
  | "draft_package"
  | "pending_approval"
  | "scheduled"
  | "uploading"
  | "published"
  | "failed";

export type PublishingRecord = {
  id: string;
  project_id: string;
  platform_account_id: string | null;
  platform: PlatformId;
  status: PublishingStatus;
  title: string;
  description: string;
  hashtags: string[];
  thumbnail_path: string | null;
  captions_srt_path: string | null;
  scheduled_for: string | null;
  published_at: string | null;
  external_post_id: string | null;
  external_url: string | null;
  user_authorized: boolean;
  error_log: string | null;
  created_at: string;
  updated_at: string;
};

export type AnalyticsSnapshotRecord = {
  id: string;
  project_id: string;
  publishing_record_id: string | null;
  platform: PlatformId;
  snapshot_date: string;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  watch_time_seconds: number;
  avg_retention_pct: number | null;
  followers_gained: number;
  actual_revenue_usd: number | null;
  estimated_revenue_usd: number | null;
  source: "official_api" | "manual_verified";
  created_at: string;
};

export type ProductionCostRecord = {
  id: string;
  project_id: string | null;
  category: "local_compute" | "tts" | "rendering" | "storage" | "api" | "other";
  provider: string;
  amount_usd: number;
  notes: string | null;
  created_at: string;
};
