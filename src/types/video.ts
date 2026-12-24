export type ProjectFormat = "short" | "long";

export type AspectRatio = "9:16" | "16:9" | "1:1";

export type ProjectStatus =
  | "borrador"
  | "en_revision"
  | "correccion"
  | "aprobado"
  | "renderizado";

export type CameraMotion =
  | "static"
  | "zoom_in"
  | "zoom_out"
  | "pan_left"
  | "pan_right";

export type SceneTransition = "fade" | "slide_left" | "zoom_in";

export type SceneEffect =
  | "none"
  | "floating_particles"
  | "speed_lines"
  | "grid_pulse"
  | "spotlight";

export type CharacterExpression =
  | "neutral"
  | "happy"
  | "angry"
  | "shocked"
  | "sad"
  | "thinking";

export type CharacterPose =
  | "idle"
  | "pointing"
  | "walking"
  | "hands_up"
  | "sitting";

export type CharacterOutfit = "casual" | "doctor" | "suit" | "street";

export type CharacterAccessory =
  | "none"
  | "glasses"
  | "hat"
  | "chain"
  | "stethoscope";

export type BackgroundId =
  | "room"
  | "hospital"
  | "street_night"
  | "office"
  | "classroom"
  | "space_lab"
  | "chalk_physics"
  | (string & {});

export type SceneCharacter = {
  id: string;
  x: number;
  y: number;
  scale: number;
  pose: CharacterPose;
  expression: CharacterExpression;
  outfit: CharacterOutfit;
  accessory: CharacterAccessory;
  flipX?: boolean;
  speaking?: boolean;
};

export type SceneRecord = {
  id?: string;
  project_id?: string;
  scene_order: number;
  start_ms: number;
  end_ms: number;
  background_id: BackgroundId;
  camera_motion: CameraMotion;
  banner_text: string | null;
  speech_bubble: string | null;
  characters_json: SceneCharacter[];
  is_approved: boolean;
  transition?: SceneTransition;
  effect_id?: SceneEffect;
  callout_text?: string | null;
};

export type ProjectMetadata = {
  social_title?: string;
  social_description?: string;
  hashtags?: string[];
  voice?: string;
  duration_ms?: number;
  aspect_ratio?: AspectRatio;
  category?: string;
  [key: string]: unknown;
};

export type ProjectRecord = {
  id: string;
  slug: string;
  title: string;
  topic: string;
  format: ProjectFormat;
  status: ProjectStatus;
  script_text: string;
  audio_path: string | null;
  captions_path: string | null;
  video_path: string | null;
  metadata_json: ProjectMetadata;
  created_at: string;
  updated_at: string;
  aspect_ratio?: AspectRatio;
  category?: string;
  thumbnail_path?: string | null;
  subtitles_srt_path?: string | null;
  qc_status?: "passed" | "failed" | "pending" | null;
  qc_report_json?: Record<string, unknown> | null;
  publishing_package_json?: Record<string, unknown> | null;
};

export type ReviewNoteRecord = {
  id: string;
  project_id: string;
  scene_order: number | null;
  note: string;
  resolved: boolean;
  created_at: string;
};

export type RenderJobStatus = "queued" | "rendering" | "done" | "failed";

export type RenderJobRecord = {
  id: string;
  project_id: string;
  status: RenderJobStatus;
  progress: number;
  output_path: string | null;
  error_log: string | null;
  created_at: string;
};

export type WordTimestamp = {
  word: string;
  startMs: number;
  endMs: number;
};

export type TimestampsFile = {
  slug: string;
  voice: string;
  durationMs: number;
  wordCount: number;
  words: WordTimestamp[];
};

export type MainVideoProps = {
  scenes: SceneRecord[];
  audioUrl: string | null;
  captions: WordTimestamp[];
  durationInFrames: number;
  aspectRatio?: AspectRatio;
};
