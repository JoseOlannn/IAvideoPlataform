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

const TIKTOK_SINGLE_CHUNK_MAX_BYTES = 64 * 1024 * 1024;
const TIKTOK_DEFAULT_CHUNK_BYTES = 10 * 1024 * 1024;

/**
 * Calcula el plan de subida binaria FILE_UPLOAD para TikTok Content Posting API v2.
 * - <= 64 MB: 1 solo chunk.
 * - > 64 MB: chunks de 10 MB donde el último absorbe el residuo para evitar
 *   fragmentos finales menores a 5 MB (límite permitido por TikTok: hasta 128 MB).
 */
export function computeTikTokUploadPlan(videoSizeBytes) {
  const size = Number(videoSizeBytes);
  if (!Number.isFinite(size) || size <= 0 || !Number.isInteger(size)) {
    throw new Error("videoSizeBytes debe ser un entero positivo mayor a 0.");
  }

  if (size <= TIKTOK_SINGLE_CHUNK_MAX_BYTES) {
    return {
      video_size: size,
      chunk_size: size,
      total_chunk_count: 1,
      chunks: [{ start: 0, end: size - 1, size }],
    };
  }

  const chunkSize = TIKTOK_DEFAULT_CHUNK_BYTES;
  const totalChunkCount = Math.floor(size / chunkSize);
  const chunks = [];
  for (let i = 0; i < totalChunkCount; i += 1) {
    const start = i * chunkSize;
    const isLast = i === totalChunkCount - 1;
    const end = isLast ? size - 1 : start + chunkSize - 1;
    chunks.push({
      start,
      end,
      size: end - start + 1,
    });
  }

  return {
    video_size: size,
    chunk_size: chunkSize,
    total_chunk_count: totalChunkCount,
    chunks,
  };
}

/**
 * Construye el endpoint oficial y el body JSON para iniciar una subida de video
 * en TikTok Content Posting API v2:
 * - mode "inbox" (scope video.upload): /v2/post/publish/inbox/video/init/
 * - mode "direct" (scope video.publish): /v2/post/publish/video/init/
 */
export function buildTikTokInitPayload({
  mode,
  videoSizeBytes,
  title,
  privacyLevel,
  disableComment = true,
  disableDuet = true,
  disableStitch = true,
  brandContentToggle = false,
  brandOrganicToggle = false,
}) {
  if (mode !== "inbox" && mode !== "direct") {
    throw new Error(`Modo de publicación TikTok inválido: ${String(mode)}. Usa "inbox" o "direct".`);
  }

  const plan = computeTikTokUploadPlan(videoSizeBytes);
  const source_info = {
    source: "FILE_UPLOAD",
    video_size: plan.video_size,
    chunk_size: plan.chunk_size,
    total_chunk_count: plan.total_chunk_count,
  };

  if (mode === "inbox") {
    return {
      endpoint: "https://open.tiktokapis.com/v2/post/publish/inbox/video/init/",
      body: { source_info },
      plan,
    };
  }

  const privacy = String(privacyLevel ?? "").trim();
  if (!privacy) {
    throw new Error(
      "Debes seleccionar un nivel de privacidad (privacy_level) antes de publicar directamente en TikTok."
    );
  }

  const post_info = {
    title: String(title ?? "").trim().slice(0, 2200),
    privacy_level: privacy,
    disable_duet: Boolean(disableDuet),
    disable_comment: Boolean(disableComment),
    disable_stitch: Boolean(disableStitch),
    video_cover_timestamp_ms: 1000,
    ...(brandContentToggle ? { brand_content_toggle: true } : {}),
    ...(brandOrganicToggle ? { brand_organic_toggle: true } : {}),
  };

  return {
    endpoint: "https://open.tiktokapis.com/v2/post/publish/video/init/",
    body: { post_info, source_info },
    plan,
  };
}
