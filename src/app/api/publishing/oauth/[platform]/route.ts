import crypto from "node:crypto";
import { NextResponse } from "next/server";
import {
  ALL_PLATFORMS,
  buildOfficialOAuthUrl,
  getAllPlatformsReadiness,
} from "@/lib/publishing/platforms";
import { signOAuthState } from "@/lib/auth/core.mjs";
import {
  applySessionCookies,
  getOAuthStateCookieName,
  getOAuthStateSecret,
  isCookieSecure,
  requireOwnerApiSession,
} from "@/lib/auth/session";
import type { PlatformId } from "@/types/factory";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ platform: string }> }
) {
  const auth = await requireOwnerApiSession();
  if (!auth.ok) return auth.response;

  const { platform } = await context.params;
  if (!ALL_PLATFORMS.includes(platform as PlatformId)) {
    return NextResponse.json(
      { error: `Plataforma no soportada: ${platform}` },
      { status: 400 }
    );
  }

  const readiness = getAllPlatformsReadiness().find((p) => p.platform === platform)!;
  if (!readiness.configured) {
    return NextResponse.json(
      {
        error: `Faltan credenciales OAuth oficiales para ${readiness.label}.`,
        missingEnvVars: readiness.missingEnvVars,
        developerPortalUrl: readiness.developerPortalUrl,
        requiredScopes: readiness.requiredScopes,
      },
      { status: 503 }
    );
  }

  const stateToken = crypto.randomBytes(24).toString("hex");
  const signedState = signOAuthState(stateToken, auth.email, getOAuthStateSecret());
  const authorizeUrl = buildOfficialOAuthUrl(platform, stateToken, process.env);
  const res = NextResponse.json({ platform, authorizeUrl, stateToken });
  res.cookies.set(getOAuthStateCookieName(platform), signedState, {
    httpOnly: true,
    sameSite: "lax",
    secure: isCookieSecure(),
    path: "/",
    maxAge: 600,
  });
  if (auth.refreshed) applySessionCookies(res, auth.refreshed);
  return res;
}
