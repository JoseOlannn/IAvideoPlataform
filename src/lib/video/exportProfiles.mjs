/**
 * Perfiles de exportación de video ($0, FFmpeg local).
 * Por defecto `social_1080p` conserva nitidez nativa 1080×1920 @ 30 fps para
 * TikTok, YouTube Shorts y Reels; `preview_720p` queda disponible como opt-in.
 */

export const EXPORT_PROFILES = {
  social_1080p: {
    id: "social_1080p",
    label: "Social 1080p (nativo 9:16)",
    maxWidth: 1080,
    width: 1080,
    height: 1920,
    fps: 30,
    crf: 25,
    audioBitrate: "128k",
    codec: "libx264",
    pixelFormat: "yuv420p",
    faststart: true,
  },
  preview_720p: {
    id: "preview_720p",
    label: "Preview ligero 720p",
    maxWidth: 720,
    width: 720,
    height: 1280,
    fps: 30,
    crf: 28,
    audioBitrate: "96k",
    codec: "libx264",
    pixelFormat: "yuv420p",
    faststart: true,
  },
};

/**
 * Resuelve un perfil de exportación seguro (default: `social_1080p`).
 * @param {string | undefined} profileId
 */
export function resolveExportProfile(profileId) {
  const key = String(profileId || "social_1080p").trim().toLowerCase();
  if (key in EXPORT_PROFILES) {
    return EXPORT_PROFILES[/** @type {keyof typeof EXPORT_PROFILES} */ (key)];
  }
  return EXPORT_PROFILES.social_1080p;
}
