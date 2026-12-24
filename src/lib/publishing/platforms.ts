import fs from "node:fs";
import type { PlatformId, PlatformReadiness } from "@/types/factory";
import {
  assertPublishingAuthorized,
  buildOfficialOAuthUrl,
  evaluatePlatformReadiness,
  PLATFORM_SPECS,
} from "./core.mjs";

export const ALL_PLATFORMS: PlatformId[] = [
  "youtube",
  "tiktok",
  "instagram",
  "facebook",
];

export { assertPublishingAuthorized, buildOfficialOAuthUrl, PLATFORM_SPECS };

export function getAllPlatformsReadiness(): PlatformReadiness[] {
  return ALL_PLATFORMS.map((platform) =>
    evaluatePlatformReadiness(platform, process.env) as PlatformReadiness
  );
}

/**
 * Subida real a YouTube Data API v3 (resumable upload) cuando existe
 * token OAuth válido y autorización explícita del propietario.
 * Nunca simula éxito.
 */
export async function uploadVideoToYouTube(params: {
  accessToken: string;
  videoFilePath: string;
  title: string;
  description: string;
  tags: string[];
  privacyStatus?: "private" | "unlisted" | "public";
}): Promise<{ externalPostId: string; externalUrl: string }> {
  if (!fs.existsSync(params.videoFilePath)) {
    throw new Error(`No existe el MP4 local: ${params.videoFilePath}`);
  }
  const fileStat = fs.statSync(params.videoFilePath);
  const initRes = await fetch(
    "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${params.accessToken}`,
        "Content-Type": "application/json; charset=UTF-8",
        "X-Upload-Content-Length": String(fileStat.size),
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

  const videoBuffer = fs.readFileSync(params.videoFilePath);
  const uploadRes = await fetch(uploadUrl, {
    method: "PUT",
    headers: {
      "Content-Type": "video/mp4",
      "Content-Length": String(videoBuffer.byteLength),
    },
    body: videoBuffer,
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
