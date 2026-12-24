import crypto from "node:crypto";
import { NextResponse } from "next/server";
import {
  buildOfficialOAuthUrl,
  PLATFORM_SPECS,
} from "@/lib/publishing/platforms";
import { evaluatePlatformReadiness } from "@/lib/publishing/core.mjs";

export const dynamic = "force-dynamic";

const ALLOWED = new Set(["youtube", "tiktok", "meta", "instagram", "facebook"]);

export async function GET(
  req: Request,
  context: { params: Promise<{ platform: string }> }
) {
  const { platform } = await context.params;
  if (!ALLOWED.has(platform)) {
    return NextResponse.json(
      { error: `Plataforma no soportada: ${platform}` },
      { status: 400 }
    );
  }

  const normalized = platform === "meta" ? "instagram" : platform;
  const callbackSlug =
    platform === "instagram" || platform === "facebook" ? "meta" : platform;
  const origin = new URL(req.url).origin;
  const redirectEnvKey =
    callbackSlug === "youtube"
      ? "YOUTUBE_REDIRECT_URI"
      : callbackSlug === "tiktok"
        ? "TIKTOK_REDIRECT_URI"
        : "META_REDIRECT_URI";

  const envWithDefaultRedirect: NodeJS.ProcessEnv = {
    ...process.env,
    [redirectEnvKey]:
      process.env[redirectEnvKey]?.trim() ||
      `${origin}/api/oauth/${callbackSlug}/callback`,
  };

  const readiness = evaluatePlatformReadiness(
    normalized,
    envWithDefaultRedirect
  );

  if (!readiness.configured) {
    const spec = PLATFORM_SPECS[normalized as keyof typeof PLATFORM_SPECS];
    return NextResponse.json(
      {
        error: `Faltan credenciales OAuth oficiales para ${spec.label}.`,
        missingEnvVars: readiness.missingEnvVars,
        callbackUrl: envWithDefaultRedirect[redirectEnvKey],
        developerPortalUrl: readiness.developerPortalUrl,
        requiredScopes: readiness.requiredScopes,
      },
      { status: 503 }
    );
  }

  const stateToken = crypto.randomBytes(16).toString("hex");
  const authorizeUrl = buildOfficialOAuthUrl(
    normalized,
    stateToken,
    envWithDefaultRedirect
  );

  return NextResponse.json({
    platform,
    callbackUrl: envWithDefaultRedirect[redirectEnvKey],
    authorizeUrl,
    stateToken,
  });
}
