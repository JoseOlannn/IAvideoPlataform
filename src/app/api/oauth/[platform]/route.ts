import crypto from "node:crypto";
import { NextResponse } from "next/server";
import {
  buildOfficialOAuthUrl,
  PLATFORM_SPECS,
} from "@/lib/publishing/platforms";
import { evaluatePlatformReadiness } from "@/lib/publishing/core.mjs";
import { signOAuthState } from "@/lib/auth/core.mjs";
import {
  applySessionCookies,
  getOAuthStateCookieName,
  getOAuthStateSecret,
  isCookieSecure,
  requireOwnerApiSession,
} from "@/lib/auth/session";

export const dynamic = "force-dynamic";

const ALLOWED = new Set(["youtube", "tiktok", "meta", "instagram", "facebook"]);

export async function GET(
  req: Request,
  context: { params: Promise<{ platform: string }> }
) {
  const auth = await requireOwnerApiSession();
  if (!auth.ok) return auth.response;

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

  const stateToken = crypto.randomBytes(24).toString("hex");
  const signedState = signOAuthState(stateToken, auth.email, getOAuthStateSecret());
  const authorizeUrl = buildOfficialOAuthUrl(
    normalized,
    stateToken,
    envWithDefaultRedirect
  );

  const res = NextResponse.json({
    platform,
    callbackUrl: envWithDefaultRedirect[redirectEnvKey],
    authorizeUrl,
    stateToken,
  });
  res.cookies.set(getOAuthStateCookieName(callbackSlug), signedState, {
    httpOnly: true,
    sameSite: "lax",
    secure: isCookieSecure(),
    path: "/",
    maxAge: 600, // 10 min
  });
  if (auth.refreshed) applySessionCookies(res, auth.refreshed);
  return res;
}
