import fs from "node:fs";
import path from "node:path";
import type { SupabaseClient } from "@supabase/supabase-js";
import { PROJECTS_PUBLIC_ROOT } from "@/lib/projects";
import type { PlatformId, PlatformReadiness } from "@/types/factory";
import {
  assertPublishingAuthorized,
  buildOfficialOAuthUrl,
  buildTikTokInitPayload,
  computeTikTokUploadPlan,
  evaluatePlatformReadiness,
  PLATFORM_SPECS,
} from "./core.mjs";

export const ALL_PLATFORMS: PlatformId[] = [
  "youtube",
  "tiktok",
  "instagram",
  "facebook",
];

const MAX_VIDEO_UPLOAD_BYTES = 100 * 1024 * 1024; // 100 MB guard

export {
  assertPublishingAuthorized,
  buildOfficialOAuthUrl,
  buildTikTokInitPayload,
  computeTikTokUploadPlan,
  PLATFORM_SPECS,
};

export function getAllPlatformsReadiness(): PlatformReadiness[] {
  return ALL_PLATFORMS.map((platform) =>
    evaluatePlatformReadiness(platform, process.env) as PlatformReadiness
  );
}

/**
 * Carga el MP4 del proyecto desde disco local (PC) o desde Supabase Storage HTTPS (Vercel).
 * Lanza error claro si no existe en ninguno de los dos orígenes.
 */
export async function loadProjectVideoBuffer(project: {
  slug: string;
  video_path?: string | null;
}): Promise<{ buffer: Buffer; source: "local" | "cloud"; byteLength: number }> {
  const localPath = path.resolve(PROJECTS_PUBLIC_ROOT, project.slug, "final.mp4");
  const relative = path.relative(PROJECTS_PUBLIC_ROOT, localPath);
  const safeLocal =
    !relative.startsWith("..") && !path.isAbsolute(relative) && fs.existsSync(localPath);

  if (safeLocal) {
    const buffer = fs.readFileSync(localPath);
    if (buffer.byteLength === 0) {
      throw new Error(`El archivo local ${project.slug}/final.mp4 está vacío.`);
    }
    if (buffer.byteLength > MAX_VIDEO_UPLOAD_BYTES) {
      throw new Error(
        `El archivo local (${Math.round(buffer.byteLength / (1024 * 1024))} MB) excede el límite de 100 MB para subida API.`
      );
    }
    return { buffer, source: "local", byteLength: buffer.byteLength };
  }

  const remoteUrl = String(project.video_path ?? "").trim();
  if (remoteUrl.startsWith("https://") || remoteUrl.startsWith("http://")) {
    const res = await fetch(remoteUrl);
    if (!res.ok) {
      throw new Error(
        `No se pudo descargar el MP4 en la nube (${res.status}). Actualízalo en nube desde tu PC.`
      );
    }
    const contentLength = Number(res.headers.get("content-length") ?? 0);
    if (contentLength > MAX_VIDEO_UPLOAD_BYTES) {
      throw new Error(
        `El video en la nube (${Math.round(contentLength / (1024 * 1024))} MB) excede el límite de 100 MB.`
      );
    }
    const arrayBuf = await res.arrayBuffer();
    const buffer = Buffer.from(arrayBuf);
    if (buffer.byteLength === 0) {
      throw new Error("El video descargado de la nube está vacío.");
    }
    if (buffer.byteLength > MAX_VIDEO_UPLOAD_BYTES) {
      throw new Error(
        `El video descargado (${Math.round(buffer.byteLength / (1024 * 1024))} MB) excede el límite de 100 MB.`
      );
    }
    return { buffer, source: "cloud", byteLength: buffer.byteLength };
  }

  throw new Error(
    "No hay MP4 disponible para este proyecto. Renderízalo localmente y pulsa 'Actualizar nube (720p)' para publicarlo desde Vercel."
  );
}

/**
 * Subida real a YouTube Data API v3 (resumable upload) cuando existe
 * token OAuth válido y autorización explícita del propietario.
 * Nunca simula éxito.
 */
export async function uploadVideoToYouTube(params: {
  accessToken: string;
  videoFilePath?: string;
  videoBuffer?: Buffer;
  title: string;
  description: string;
  tags: string[];
  privacyStatus?: "private" | "unlisted" | "public";
}): Promise<{ externalPostId: string; externalUrl: string }> {
  let videoBuffer: Buffer;
  if (params.videoBuffer) {
    videoBuffer = params.videoBuffer;
  } else if (params.videoFilePath) {
    if (!fs.existsSync(params.videoFilePath)) {
      throw new Error(`No existe el MP4 local: ${params.videoFilePath}`);
    }
    videoBuffer = fs.readFileSync(params.videoFilePath);
  } else {
    throw new Error("Se requiere videoBuffer o videoFilePath para subir a YouTube.");
  }

  const initRes = await fetch(
    "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${params.accessToken}`,
        "Content-Type": "application/json; charset=UTF-8",
        "X-Upload-Content-Length": String(videoBuffer.byteLength),
        "X-Upload-Content-Type": "video/mp4",
      },
      body: JSON.stringify({
        snippet: {
          title: params.title.slice(0, 100),
          description: params.description.slice(0, 5000),
          tags: params.tags.map((t) => t.replace(/^#/, "")).slice(0, 15),
        },
        status: {
          privacyStatus: params.privacyStatus ?? "private",
          selfDeclaredMadeForKids: false,
        },
      }),
    }
  );

  if (!initRes.ok) {
    const errText = await initRes.text();
    throw new Error(`YouTube resumable init falló (${initRes.status}): ${errText}`);
  }

  const uploadUrl = initRes.headers.get("location");
  if (!uploadUrl) {
    throw new Error("YouTube no devolvió header Location para subida resumable.");
  }

  const uploadRes = await fetch(uploadUrl, {
    method: "PUT",
    headers: {
      "Content-Type": "video/mp4",
      "Content-Length": String(videoBuffer.byteLength),
    },
    body: new Uint8Array(videoBuffer),
  });

  if (!uploadRes.ok) {
    const errText = await uploadRes.text();
    throw new Error(`YouTube upload falló (${uploadRes.status}): ${errText}`);
  }

  const data = (await uploadRes.json()) as { id?: string };
  if (!data.id) {
    throw new Error("YouTube no devolvió ID de video tras la subida.");
  }

  return {
    externalPostId: data.id,
    externalUrl: `https://www.youtube.com/watch?v=${data.id}`,
  };
}

type TikTokErrorPayload = {
  code?: string;
  message?: string;
  log_id?: string;
};

function assertTikTokOk(
  context: string,
  httpStatus: number,
  ok: boolean,
  error?: TikTokErrorPayload
): void {
  if (!ok) {
    const detail = error?.message || error?.code || `HTTP ${httpStatus}`;
    const code = error?.code ? ` [${error.code}]` : "";
    throw new Error(`TikTok ${context} falló (${httpStatus})${code}: ${detail}`);
  }
  if (error?.code && error.code !== "ok") {
    throw new Error(
      `TikTok ${context} rechazó la solicitud [${error.code}]: ${error.message ?? "sin detalle"}`
    );
  }
}

export type TikTokUserInfo = {
  openId: string | null;
  unionId: string | null;
  displayName: string;
  avatarUrl: string | null;
};

export type TikTokCreatorInfo = {
  creatorAvatarUrl: string | null;
  creatorUsername: string | null;
  creatorNickname: string | null;
  privacyLevelOptions: string[];
  commentDisabled: boolean;
  duetDisabled: boolean;
  stitchDisabled: boolean;
  maxVideoPostDurationSec: number | null;
};

export type TikTokPublishStatusResult = {
  status: string;
  failReason: string | null;
  publiclyAvailablePostIds: string[];
  uploadedBytes: number | null;
};

/**
 * Renueva el access_token de TikTok usando el refresh_token almacenado en servidor.
 */
export async function refreshTikTokAccessToken(refreshToken: string): Promise<{
  accessToken: string;
  refreshToken: string | null;
  expiresIn: number | null;
  openId: string | null;
  scope: string | null;
}> {
  const clientKey = String(process.env.TIKTOK_CLIENT_KEY ?? "").trim();
  const clientSecret = String(process.env.TIKTOK_CLIENT_SECRET ?? "").trim();
  if (!clientKey || !clientSecret) {
    throw new Error("Faltan TIKTOK_CLIENT_KEY o TIKTOK_CLIENT_SECRET para renovar token.");
  }

  const res = await fetch("https://open.tiktokapis.com/v2/oauth/token/", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "Cache-Control": "no-cache",
    },
    body: new URLSearchParams({
      client_key: clientKey,
      client_secret: clientSecret,
      grant_type: "refresh_token",
      refresh_token: refreshToken,
    }),
  });

  const data = (await res.json().catch(() => ({}))) as {
    access_token?: string;
    refresh_token?: string;
    expires_in?: number;
    open_id?: string;
    scope?: string;
    error?: string;
    error_description?: string;
  };

  if (!res.ok || !data.access_token) {
    throw new Error(
      `No se pudo renovar el token de TikTok (${res.status}): ${data.error_description || data.error || "sin detalle"}`
    );
  }

  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token ?? null,
    expiresIn: typeof data.expires_in === "number" ? data.expires_in : null,
    openId: data.open_id ?? null,
    scope: data.scope ?? null,
  };
}

/**
 * Consulta el perfil básico de TikTok usando exclusivamente los campos autorizados
 * por el scope `user.info.basic` (open_id, union_id, avatar_url, display_name).
 * NO solicita `username` (que requiere `user.info.profile`).
 */
export async function fetchTikTokUserInfo(accessToken: string): Promise<TikTokUserInfo> {
  const res = await fetch(
    "https://open.tiktokapis.com/v2/user/info/?fields=open_id,union_id,avatar_url,display_name",
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      cache: "no-store",
    }
  );

  const payload = (await res.json().catch(() => ({}))) as {
    data?: {
      user?: {
        open_id?: string;
        union_id?: string;
        avatar_url?: string;
        display_name?: string;
      };
    };
    error?: TikTokErrorPayload;
  };

  assertTikTokOk("user.info.basic", res.status, res.ok, payload.error);

  const user = payload.data?.user;
  return {
    openId: user?.open_id ?? null,
    unionId: user?.union_id ?? null,
    displayName: String(user?.display_name ?? "").trim() || "Usuario de TikTok",
    avatarUrl: user?.avatar_url ?? null,
  };
}

/**
 * Consulta la información obligatoria del creador antes de publicar directamente
 * con TikTok Content Posting API v2 (privacy_level_options, interacciones permitidas,
 * duración máxima).
 */
export async function queryTikTokCreatorInfo(accessToken: string): Promise<TikTokCreatorInfo> {
  const res = await fetch(
    "https://open.tiktokapis.com/v2/post/publish/creator_info/query/",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json; charset=UTF-8",
      },
      body: JSON.stringify({}),
      cache: "no-store",
    }
  );

  const payload = (await res.json().catch(() => ({}))) as {
    data?: {
      creator_avatar_url?: string;
      creator_username?: string;
      creator_nickname?: string;
      privacy_level_options?: string[];
      comment_disabled?: boolean;
      duet_disabled?: boolean;
      stitch_disabled?: boolean;
      max_video_post_duration_sec?: number;
    };
    error?: TikTokErrorPayload;
  };

  assertTikTokOk("creator_info/query", res.status, res.ok, payload.error);

  const d = payload.data ?? {};
  return {
    creatorAvatarUrl: d.creator_avatar_url ?? null,
    creatorUsername: d.creator_username ?? null,
    creatorNickname: d.creator_nickname ?? null,
    privacyLevelOptions: Array.isArray(d.privacy_level_options)
      ? d.privacy_level_options.map(String)
      : [],
    commentDisabled: Boolean(d.comment_disabled),
    duetDisabled: Boolean(d.duet_disabled),
    stitchDisabled: Boolean(d.stitch_disabled),
    maxVideoPostDurationSec:
      typeof d.max_video_post_duration_sec === "number"
        ? d.max_video_post_duration_sec
        : null,
  };
}

/**
 * Subida binaria real a TikTok Content Posting API v2 (FILE_UPLOAD).
 * Soporta:
 * - mode "inbox" (scope `video.upload`): envía el video a borradores/bandeja de TikTok.
 * - mode "direct" (scope `video.publish`): publicación directa con post_info completo.
 */
export async function uploadVideoToTikTok(params: {
  accessToken: string;
  videoBuffer: Buffer;
  mode: "inbox" | "direct";
  title?: string;
  privacyLevel?: string;
  disableComment?: boolean;
  disableDuet?: boolean;
  disableStitch?: boolean;
  brandContentToggle?: boolean;
  brandOrganicToggle?: boolean;
}): Promise<{ publishId: string; mode: "inbox" | "direct" }> {
  const { endpoint, body, plan } = buildTikTokInitPayload({
    mode: params.mode,
    videoSizeBytes: params.videoBuffer.byteLength,
    title: params.title,
    privacyLevel: params.privacyLevel,
    disableComment: params.disableComment,
    disableDuet: params.disableDuet,
    disableStitch: params.disableStitch,
    brandContentToggle: params.brandContentToggle,
    brandOrganicToggle: params.brandOrganicToggle,
  });

  const initRes = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${params.accessToken}`,
      "Content-Type": "application/json; charset=UTF-8",
    },
    body: JSON.stringify(body),
  });

  const initPayload = (await initRes.json().catch(() => ({}))) as {
    data?: {
      publish_id?: string;
      upload_url?: string;
    };
    error?: TikTokErrorPayload;
  };

  assertTikTokOk(
    params.mode === "inbox" ? "inbox/video/init" : "video/init",
    initRes.status,
    initRes.ok,
    initPayload.error
  );

  const publishId = initPayload.data?.publish_id;
  const uploadUrl = initPayload.data?.upload_url;
  if (!publishId || !uploadUrl) {
    throw new Error("TikTok no devolvió publish_id o upload_url al iniciar la subida.");
  }

  for (const chunk of plan.chunks) {
    const slice = params.videoBuffer.subarray(chunk.start, chunk.end + 1);
    const putRes = await fetch(uploadUrl, {
      method: "PUT",
      headers: {
        "Content-Type": "video/mp4",
        "Content-Length": String(chunk.size),
        "Content-Range": `bytes ${chunk.start}-${chunk.end}/${plan.video_size}`,
      },
      body: new Uint8Array(slice),
    });

    if (![200, 201, 206].includes(putRes.status)) {
      const errText = await putRes.text().catch(() => "");
      throw new Error(
        `Error subiendo fragmento binario a TikTok (${putRes.status}): ${errText.slice(0, 300)}`
      );
    }
  }

  return { publishId, mode: params.mode };
}

/**
 * Consulta el estado real de publicación/procesamiento de un publish_id en TikTok.
 */
export async function fetchTikTokPublishStatus(
  accessToken: string,
  publishId: string
): Promise<TikTokPublishStatusResult> {
  const res = await fetch(
    "https://open.tiktokapis.com/v2/post/publish/status/fetch/",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json; charset=UTF-8",
      },
      body: JSON.stringify({ publish_id: publishId }),
      cache: "no-store",
    }
  );

  const payload = (await res.json().catch(() => ({}))) as {
    data?: {
      status?: string;
      fail_reason?: string;
      publicaly_available_post_id?: (string | number)[];
      uploaded_bytes?: number;
    };
    error?: TikTokErrorPayload;
  };

  assertTikTokOk("publish/status/fetch", res.status, res.ok, payload.error);

  const d = payload.data ?? {};
  return {
    status: String(d.status ?? "PROCESSING_UPLOAD"),
    failReason: d.fail_reason ?? null,
    publiclyAvailablePostIds: Array.isArray(d.publicaly_available_post_id)
      ? d.publicaly_available_post_id.map(String)
      : [],
    uploadedBytes: typeof d.uploaded_bytes === "number" ? d.uploaded_bytes : null,
  };
}

export type ActiveTikTokAccountRow = {
  id: string;
  account_name: string;
  external_account_id: string | null;
  scopes: string[];
  token_expires_at: string | null;
  access_token_encrypted: string;
  refresh_token_encrypted: string | null;
};

/**
 * Obtiene la cuenta TikTok conectada más reciente y renueva el token si expira en < 60s.
 */
export async function getValidTikTokAccountToken(
  supabase: SupabaseClient
): Promise<{ account: ActiveTikTokAccountRow; accessToken: string } | null> {
  const { data: account, error } = await supabase
    .from("platform_accounts")
    .select(
      "id, account_name, external_account_id, scopes, token_expires_at, access_token_encrypted, refresh_token_encrypted"
    )
    .eq("platform", "tiktok")
    .eq("status", "connected")
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new Error(`No se pudo consultar la cuenta TikTok en Supabase: ${error.message}`);
  }
  if (!account?.access_token_encrypted) {
    return null;
  }

  let accessToken = String(account.access_token_encrypted);
  const expiresAtMs = account.token_expires_at
    ? new Date(String(account.token_expires_at)).getTime()
    : null;
  const expiringSoon =
    expiresAtMs !== null && Number.isFinite(expiresAtMs) && expiresAtMs - Date.now() < 60_000;

  if (expiringSoon && account.refresh_token_encrypted) {
    const refreshed = await refreshTikTokAccessToken(String(account.refresh_token_encrypted));
    accessToken = refreshed.accessToken;
    const newExpiresAt = refreshed.expiresIn
      ? new Date(Date.now() + refreshed.expiresIn * 1000).toISOString()
      : account.token_expires_at;
    const nextScopes = refreshed.scope
      ? refreshed.scope.split(",").map((s) => s.trim()).filter(Boolean)
      : account.scopes;

    await supabase
      .from("platform_accounts")
      .update({
        access_token_encrypted: refreshed.accessToken,
        refresh_token_encrypted: refreshed.refreshToken ?? account.refresh_token_encrypted,
        token_expires_at: newExpiresAt,
        scopes: nextScopes,
      })
      .eq("id", account.id);

    account.access_token_encrypted = refreshed.accessToken;
    account.token_expires_at = newExpiresAt;
    account.scopes = nextScopes;
  }

  return {
    account: account as ActiveTikTokAccountRow,
    accessToken,
  };
}
