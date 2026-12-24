/**
 * Lógica pura de autorización y estado de publicación oficial (sin secretos).
 */

export const PLATFORM_SPECS = {
  youtube: {
    platform: "youtube",
    label: "YouTube",
    apiName: "YouTube Data API v3",
    envKeys: ["YOUTUBE_CLIENT_ID", "YOUTUBE_CLIENT_SECRET", "YOUTUBE_REDIRECT_URI"],
    requiredScopes: [
      "https://www.googleapis.com/auth/youtube.upload",
      "https://www.googleapis.com/auth/yt-analytics.readonly",
    ],
    developerPortalUrl: "https://console.cloud.google.com/apis/library/youtube.googleapis.com",
    supportsDirectUpload: true,
    requiresAppReview: true,
    notes: "Requiere proyecto en Google Cloud con OAuth 2.0 y YouTube Data API v3 habilitada.",
  },
  tiktok: {
    platform: "tiktok",
    label: "TikTok",
    apiName: "TikTok Content Posting API v2",
    envKeys: ["TIKTOK_CLIENT_KEY", "TIKTOK_CLIENT_SECRET", "TIKTOK_REDIRECT_URI"],
    requiredScopes: ["user.info.basic", "video.publish", "video.upload"],
    developerPortalUrl: "https://developers.tiktok.com/",
    supportsDirectUpload: true,
    requiresAppReview: true,
    notes: "Requiere aprobación de app en TikTok for Developers para publicación directa.",
  },
  instagram: {
    platform: "instagram",
    label: "Instagram Reels",
    apiName: "Meta Graph API (Instagram Content Publishing)",
    envKeys: ["META_APP_ID", "META_APP_SECRET", "META_REDIRECT_URI"],
    requiredScopes: ["instagram_basic", "instagram_content_publish", "pages_show_list"],
    developerPortalUrl: "https://developers.facebook.com/",
    supportsDirectUpload: true,
    requiresAppReview: true,
    notes: "Requiere cuenta profesional vinculada a una Página de Facebook y revisión Meta.",
  },
  facebook: {
    platform: "facebook",
    label: "Facebook Reels",
    apiName: "Meta Graph API (Video Reels)",
    envKeys: ["META_APP_ID", "META_APP_SECRET", "META_REDIRECT_URI"],
    requiredScopes: ["pages_show_list", "pages_manage_posts", "publish_video"],
    developerPortalUrl: "https://developers.facebook.com/",
    supportsDirectUpload: true,
    requiresAppReview: true,
    notes: "Requiere Página de Facebook y revisión de permisos en Meta for Developers.",
  },
};

export function evaluatePlatformReadiness(platform, env = process.env) {
  const spec = PLATFORM_SPECS[platform];
  if (!spec) {
    throw new Error(`Plataforma no soportada: ${platform}`);
  }
  const missingEnvVars = spec.envKeys.filter((key) => !String(env[key] ?? "").trim());
  return {
    platform: spec.platform,
    label: spec.label,
    configured: missingEnvVars.length === 0,
    apiName: spec.apiName,
    missingEnvVars,
    requiredScopes: spec.requiredScopes,
    developerPortalUrl: spec.developerPortalUrl,
    supportsDirectUpload: spec.supportsDirectUpload,
    requiresAppReview: spec.requiresAppReview,
    notes: spec.notes,
  };
}

export function buildOfficialOAuthUrl(platform, stateToken, env = process.env) {
  const readiness = evaluatePlatformReadiness(platform, env);
  if (!readiness.configured) {
    return null;
  }

  if (platform === "youtube") {
    const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    url.searchParams.set("client_id", String(env.YOUTUBE_CLIENT_ID));
    url.searchParams.set("redirect_uri", String(env.YOUTUBE_REDIRECT_URI));
    url.searchParams.set("response_type", "code");
    url.searchParams.set("access_type", "offline");
    url.searchParams.set("prompt", "consent");
    url.searchParams.set("scope", readiness.requiredScopes.join(" "));
    url.searchParams.set("state", stateToken);
    return url.toString();
  }

  if (platform === "tiktok") {
    const url = new URL("https://www.tiktok.com/v2/auth/authorize/");
    url.searchParams.set("client_key", String(env.TIKTOK_CLIENT_KEY));
    url.searchParams.set("redirect_uri", String(env.TIKTOK_REDIRECT_URI));
    url.searchParams.set("response_type", "code");
    url.searchParams.set("scope", readiness.requiredScopes.join(","));
    url.searchParams.set("state", stateToken);
    return url.toString();
  }

  const url = new URL("https://www.facebook.com/v21.0/dialog/oauth");
  url.searchParams.set("client_id", String(env.META_APP_ID));
  url.searchParams.set("redirect_uri", String(env.META_REDIRECT_URI));
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", readiness.requiredScopes.join(","));
  url.searchParams.set("state", stateToken);
  return url.toString();
}

export function assertPublishingAuthorized(record, userPolicy = { auto_publish_enabled: false }) {
  const explicitlyAuthorized = Boolean(record?.user_authorized);
  const autoPolicyEnabled = Boolean(userPolicy?.auto_publish_enabled);
  if (!explicitlyAuthorized && !autoPolicyEnabled) {
    throw new Error(
      "Publicación bloqueada: requiere autorización explícita del usuario (user_authorized = true) o activar auto_publish_enabled."
    );
  }
  return true;
}
