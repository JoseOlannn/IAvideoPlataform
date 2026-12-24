import type {
  AspectRatio,
  CameraMotion,
  CharacterAccessory,
  CharacterExpression,
  CharacterOutfit,
  CharacterPose,
  ProjectStatus,
  SceneEffect,
  SceneTransition,
} from "@/types/video";

export type StatusMeta = {
  id: ProjectStatus;
  label: string;
  dotClass: string;
  badgeClass: string;
  columnBorderClass: string;
};

export const STATUS_LIST: ProjectStatus[] = [
  "borrador",
  "en_revision",
  "correccion",
  "aprobado",
  "renderizado",
];

export const STATUS_META: Record<ProjectStatus, StatusMeta> = {
  borrador: {
    id: "borrador",
    label: "Borrador",
    dotClass: "bg-zinc-400",
    badgeClass: "border-zinc-700 bg-zinc-800/80 text-zinc-200",
    columnBorderClass: "border-zinc-800",
  },
  en_revision: {
    id: "en_revision",
    label: "En revisión",
    dotClass: "bg-amber-400",
    badgeClass: "border-amber-500/30 bg-amber-500/10 text-amber-300",
    columnBorderClass: "border-amber-500/25",
  },
  correccion: {
    id: "correccion",
    label: "Corrección",
    dotClass: "bg-rose-400",
    badgeClass: "border-rose-500/30 bg-rose-500/10 text-rose-300",
    columnBorderClass: "border-rose-500/25",
  },
  aprobado: {
    id: "aprobado",
    label: "Aprobado",
    dotClass: "bg-sky-400",
    badgeClass: "border-sky-500/30 bg-sky-500/10 text-sky-300",
    columnBorderClass: "border-sky-500/25",
  },
  renderizado: {
    id: "renderizado",
    label: "Renderizado",
    dotClass: "bg-emerald-400",
    badgeClass: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
    columnBorderClass: "border-emerald-500/25",
  },
};

export const BACKGROUND_OPTIONS: { value: string; label: string }[] = [
  { value: "room", label: "Habitación (room)" },
  { value: "hospital", label: "Hospital (hospital)" },
  { value: "street_night", label: "Calle nocturna (street_night)" },
  { value: "office", label: "Oficina (office)" },
  { value: "classroom", label: "Salón (classroom)" },
  { value: "space_lab", label: "Laboratorio espacial (space_lab)" },
  { value: "chalk_physics", label: "Pizarrón física (chalk_physics)" },
];

export const ASPECT_RATIO_OPTIONS: { value: AspectRatio; label: string }[] = [
  { value: "9:16", label: "9:16 Vertical (Shorts/TikTok/Reels)" },
  { value: "16:9", label: "16:9 Horizontal (YouTube)" },
  { value: "1:1", label: "1:1 Cuadrado (Feed)" },
];

export const TRANSITION_OPTIONS: { value: SceneTransition; label: string }[] = [
  { value: "fade", label: "Fundido (fade)" },
  { value: "slide_left", label: "Deslizar izquierda" },
  { value: "zoom_in", label: "Zoom entrada" },
];

export const EFFECT_OPTIONS: { value: SceneEffect; label: string }[] = [
  { value: "none", label: "Ninguno" },
  { value: "floating_particles", label: "Partículas flotantes" },
  { value: "speed_lines", label: "Líneas de velocidad" },
  { value: "grid_pulse", label: "Rejilla pulsante" },
  { value: "spotlight", label: "Foco dramático" },
];

export const CAMERA_MOTION_OPTIONS: { value: CameraMotion; label: string }[] = [
  { value: "static", label: "Estática" },
  { value: "zoom_in", label: "Zoom In" },
  { value: "zoom_out", label: "Zoom Out" },
  { value: "pan_left", label: "Pan Izquierda" },
  { value: "pan_right", label: "Pan Derecha" },
];

export const EXPRESSION_OPTIONS: { value: CharacterExpression; label: string }[] = [
  { value: "neutral", label: "Neutral" },
  { value: "happy", label: "Feliz" },
  { value: "angry", label: "Enojado" },
  { value: "shocked", label: "Sorprendido" },
  { value: "sad", label: "Triste" },
  { value: "thinking", label: "Pensando" },
];

export const POSE_OPTIONS: { value: CharacterPose; label: string }[] = [
  { value: "idle", label: "Quieto" },
  { value: "pointing", label: "Señalando" },
  { value: "walking", label: "Caminando" },
  { value: "hands_up", label: "Manos arriba" },
  { value: "sitting", label: "Sentado" },
];

export const OUTFIT_OPTIONS: { value: CharacterOutfit; label: string }[] = [
  { value: "casual", label: "Casual" },
  { value: "doctor", label: "Doctor" },
  { value: "suit", label: "Traje" },
  { value: "street", label: "Urbano" },
];

export const ACCESSORY_OPTIONS: { value: CharacterAccessory; label: string }[] = [
  { value: "none", label: "Ninguno" },
  { value: "glasses", label: "Lentes" },
  { value: "hat", label: "Sombrero" },
  { value: "chain", label: "Cadena" },
  { value: "stethoscope", label: "Estetoscopio" },
];
