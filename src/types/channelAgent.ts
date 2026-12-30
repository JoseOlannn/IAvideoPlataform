export type ChannelAgentNiche =
  | "stickman"
  | "que_pasaria_si"
  | "misterio"
  | "dato_animal";

export type ChannelAgentStepNumber = 1 | 2 | 3 | 4 | 5;

export type ChannelAgentStepKey =
  | "winning_ideas"
  | "script_5_hooks"
  | "title_thumbnail"
  | "where_to_cut"
  | "retention_csv";

export type WinningIdeaRow = {
  index: number;
  niche: ChannelAgentNiche;
  source_url: string | null;
  raw_title: string;
  topic: string;
  extracted_hook: string;
  views_reported: number | null;
  why_it_worked: string;
};

export type WinningIdeasResult = {
  niche: ChannelAgentNiche;
  totalEntries: number;
  scrapingUsed: false;
  rows: WinningIdeaRow[];
};

export type HookOption = {
  index: number;
  angle: "choque" | "contradiccion" | "misterio" | "consecuencia" | "pregunta_directa";
  angleLabel: string;
  text: string;
  wordCount: number;
  estSeconds: number;
};

export type ScriptSegment = {
  order: number;
  label: string;
  startSec: number;
  endSec: number;
  text: string;
};

export type ScriptFiveHooksResult = {
  topic: string;
  niche: ChannelAgentNiche;
  hooks: HookOption[];
  selectedHookIndex: number;
  targetDurationSec: number;
  estimatedDurationSec: number;
  maxDurationSec: 179;
  wordCount: number;
  tomorrowPromise: string;
  scriptText: string;
  segments: ScriptSegment[];
};

export type TitleOption = {
  index: number;
  bigNumber: string;
  title: string;
  angle: string;
};

export type VerticalCoverSpec = {
  width: 1080;
  height: 1920;
  thumbnailText: string;
  wordCount: number;
  fontSizeMobilePx: number;
  safeZoneMobile: true;
  palette: {
    bg60: string;
    mid30: string;
    accent10: string;
    text: string;
  };
  backgroundImageUrl: string | null;
  engine: "remotion_local";
};

export type TitleThumbnailResult = {
  topic: string;
  niche: ChannelAgentNiche;
  titles: TitleOption[];
  selectedTitleIndex: number;
  thumbnailText: string;
  verticalCover: VerticalCoverSpec;
};

export type CutMarker = {
  kind: "pause" | "long_sentence" | "static_scene";
  atSec: number;
  endSec: number;
  timecode: string;
  durationSec: number;
  severity: "alta" | "media";
  detail: string;
  recommendation: string;
};

export type WhereToCutResult = {
  durationSec: number;
  counts: {
    pauses: number;
    longSentences: number;
    staticScenes: number;
    total: number;
  };
  markers: CutMarker[];
};

export type RetentionPoint = {
  atSec: number;
  timecode: string;
  retentionPct: number;
  spokenText: string;
};

export type RetentionDropPoint = {
  atSec: number;
  timecode: string;
  fromPct: number;
  toPct: number;
  dropPct: number;
  spokenText: string;
};

export type RetentionFix = {
  order: number;
  atSec: number;
  timecode: string;
  problem: string;
  fixForNextVideo: string;
};

export type RetentionAnalysisResult = {
  dataSource: "user_csv";
  rowCount: number;
  durationSec: number;
  startRetentionPct: number;
  endRetentionPct: number;
  avgRetentionPct: number;
  points: RetentionPoint[];
  worstDrop: RetentionDropPoint | null;
  dropPoints: RetentionDropPoint[];
  fixes: RetentionFix[];
};

export type ChannelAgentStepRecord = {
  stepNumber: ChannelAgentStepNumber;
  stepKey: ChannelAgentStepKey;
  payload: unknown;
  summary: string | null;
  updatedAt: string;
};

export type ChannelAgentProjectSummary = {
  id: string | null;
  slug: string;
  title: string;
  topic: string;
  source: "supabase" | "local" | "both";
  hasTimestamps: boolean;
  hasScenes: boolean;
  hasThumbnail: boolean;
  durationSec: number | null;
};

export type ChannelAgentState = {
  projectSlug: string;
  projectId: string | null;
  storage: "supabase" | "local_fallback";
  migrationRequired: boolean;
  steps: Partial<Record<ChannelAgentStepKey, ChannelAgentStepRecord>>;
  winningIdeas: WinningIdeaRow[];
  updatedAt: string | null;
};
