declare module "@/lib/pipeline/core.mjs" {
  export const PIPELINE_STAGES: string[];
  export const DETERMINISTIC_STAGES: Set<string>;
  export function createInitialPipelineState(input: Record<string, unknown>): Record<string, unknown>;
  export function getNextPendingStage(state: Record<string, unknown>): string | null;
  export function applyStageUpdate(
    state: Record<string, unknown>,
    stage: string,
    update: { status: string; artifact?: string | null; error?: string | null; nowIso?: string }
  ): Record<string, unknown>;
  export function formatSrtTime(ms: number): string;
  export function buildSrtFromWords(words: { word: string; startMs: number; endMs: number }[], maxWordsPerCue?: number): string;
  export function buildPublishingPackage(input: Record<string, unknown>): Record<string, unknown>;
}

declare module "@/lib/strategy/core.mjs" {
  export function tokenizeTopic(text: string): Set<string>;
  export function computeJaccardSimilarity(a: string, b: string): number;
  export function clampScore(value: number): number;
  export function scoreContentIdea(
    idea: Record<string, unknown>,
    existingTopics?: string[]
  ): {
    audience_interest: number;
    production_feasibility: number;
    originality_score: number;
    retention_potential: number;
    priority_score: number;
    duplicateWarning: boolean;
    maxOverlap: number;
    closestTopic: string | null;
  };
}

declare module "@/lib/analytics/core.mjs" {
  export function buildAnalyticsSummary(input: {
    projects?: Record<string, unknown>[];
    renderJobs?: Record<string, unknown>[];
    publishingRecords?: Record<string, unknown>[];
    snapshots?: Record<string, unknown>[];
    costs?: Record<string, unknown>[];
  }): {
    videosProduced: number;
    renderedProjects: number;
    totalRenderJobs: number;
    renderSuccessRate: number | null;
    publicationStatusCounts: Record<string, number>;
    totals: {
      views: number;
      likes: number;
      comments: number;
      shares: number;
      watchTimeSeconds: number;
      followersGained: number;
      avgRetentionPct: number | null;
      snapshotCount: number;
    };
    financials: {
      totalProductionCostUsd: number;
      actualRevenueUsd: number | null;
      estimatedRevenueUsd: number | null;
    };
    byCategory: { key: string; videos: number; views: number; likes: number; comments: number; shares: number }[];
    byFormat: { key: string; videos: number; views: number; likes: number; comments: number; shares: number }[];
    calendar: { id: string; project_id: string; platform: string; title: string; status: string; date: string }[];
  };
}

declare module "@/lib/notes/interpreter.mjs" {
  export function interpretReviewNote(
    noteRecord: { note?: string | null },
    scene?: Record<string, unknown> | null
  ): {
    applied: boolean;
    requiresAgent: boolean;
    scenePatch: Record<string, unknown> | null;
    projectMetaPatch: Record<string, unknown> | null;
    summary: string;
  };
}

declare module "./core.mjs" {
  export const PLATFORM_SPECS: Record<string, Record<string, unknown>>;
  export function evaluatePlatformReadiness(platform: string, env?: NodeJS.ProcessEnv): Record<string, unknown>;
  export function buildOfficialOAuthUrl(platform: string, stateToken: string, env?: NodeJS.ProcessEnv): string | null;
  export function assertPublishingAuthorized(
    record: Record<string, unknown>,
    userPolicy?: { auto_publish_enabled?: boolean }
  ): boolean;
  export const DEFAULT_OWNER_EMAIL: string;
  export const OAUTH_STATE_TTL_MS: number;
  export function getAllowedOwnerEmail(env?: NodeJS.ProcessEnv): string;
  export function isAllowedOwnerEmail(email: unknown, env?: NodeJS.ProcessEnv): boolean;
  export function sanitizeNextPath(nextPath: unknown): string;
  export function signOAuthState(stateToken: string, ownerEmail: string, secret: string, nowMs?: number): string;
  export function verifyOAuthStateCookie(
    cookieValue: unknown,
    expectedState: unknown,
    ownerEmail: string,
    secret: string,
    nowMs?: number
  ): { valid: boolean; reason?: string };
  export function isPublicPagePath(pathname: string): boolean;
  export function isAuthApiPath(pathname: string): boolean;
  export function isOAuthCallbackPath(pathname: string): boolean;
}

declare module "@/lib/auth/core.mjs" {
  export const DEFAULT_OWNER_EMAIL: string;
  export const OAUTH_STATE_TTL_MS: number;
  export function getAllowedOwnerEmail(env?: NodeJS.ProcessEnv): string;
  export function isAllowedOwnerEmail(email: unknown, env?: NodeJS.ProcessEnv): boolean;
  export function sanitizeNextPath(nextPath: unknown): string;
  export function signOAuthState(stateToken: string, ownerEmail: string, secret: string, nowMs?: number): string;
  export function verifyOAuthStateCookie(
    cookieValue: unknown,
    expectedState: unknown,
    ownerEmail: string,
    secret: string,
    nowMs?: number
  ): { valid: boolean; reason?: string };
  export function isPublicPagePath(pathname: string): boolean;
  export function isAuthApiPath(pathname: string): boolean;
  export function isOAuthCallbackPath(pathname: string): boolean;
}
