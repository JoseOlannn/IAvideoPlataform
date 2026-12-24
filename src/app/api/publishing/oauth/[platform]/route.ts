import crypto from "node:crypto";
import { NextResponse } from "next/server";
import {
  ALL_PLATFORMS,
  buildOfficialOAuthUrl,
  getAllPlatformsReadiness,
} from "@/lib/publishing/platforms";
import type { PlatformId } from "@/types/factory";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ platform: string }> }
) {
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

  const stateToken = crypto.randomBytes(16).toString("hex");
  const authorizeUrl = buildOfficialOAuthUrl(platform, stateToken, process.env);
  return NextResponse.json({ platform, authorizeUrl, stateToken });
}
