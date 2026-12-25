/**
 * Adaptive Editing Engine (Sección F).
 * Perfiles de ritmo y edición adaptativos por formato (sin reglas rígidas idénticas).
 */

export const EDIT_PROFILES = {
  short: {
    id: "short",
    label: "Short viral (dinámico)",
    minSceneMs: 1200,
    maxSceneMs: 3600,
    maxWideMs: 2200,
    targetBeatMs: 2600,
    qcMaxLongSceneMs: 4200,
    defaultTransitions: ["hard_cut", "flash_white", "slide_left", "cross_dissolve"],
    defaultCameras: ["push_in_lento", "zoom_in", "pan_right", "pan_left", "orbit_drift"],
    acts: ["hook", "escalation", "twist", "payoff"],
  },
  story: {
    id: "story",
    label: "Historia narrativa (3–12 min)",
    minSceneMs: 1800,
    maxSceneMs: 6500,
    maxWideMs: 4200,
    targetBeatMs: 4200,
    qcMaxLongSceneMs: 7000,
    defaultTransitions: ["cross_dissolve", "fade", "hard_cut", "slide_left"],
    defaultCameras: ["push_in_lento", "pan_right", "zoom_in", "pan_left", "zoom_out"],
    acts: ["setup", "conflict", "escalation", "climax", "resolution"],
  },
  documentary: {
    id: "documentary",
    label: "Documental explicativo (3–10 min)",
    minSceneMs: 2200,
    maxSceneMs: 7500,
    maxWideMs: 5500,
    targetBeatMs: 4800,
    qcMaxLongSceneMs: 8200,
    defaultTransitions: ["cross_dissolve", "fade", "zoom_in"],
    defaultCameras: ["push_in_lento", "orbit_drift", "zoom_in", "pan_right", "zoom_out"],
    acts: ["context", "evidence", "explanation", "recreation", "synthesis"],
  },
};

export function getEditProfile(profileName) {
  const key = String(profileName || "").trim().toLowerCase();
  if (key === "story" || key === "historia") return EDIT_PROFILES.story;
  if (key === "documentary" || key === "documental") return EDIT_PROFILES.documentary;
  return EDIT_PROFILES.short;
}

export function inferEditProfile(format, durationMs = 0) {
  if (format === "documentary" || format === "documental") return EDIT_PROFILES.documentary;
  if (format === "story" || format === "historia") return EDIT_PROFILES.story;
  if (format === "long" || durationMs >= 135000) return EDIT_PROFILES.story;
  return EDIT_PROFILES.short;
}

