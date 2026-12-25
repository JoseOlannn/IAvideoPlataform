import { handleOAuthCallback, type OAuthProvider } from "@/lib/publishing/oauthHandler";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(
  req: Request,
  context: { params: Promise<{ platform: string }> }
) {
  const { platform } = await context.params;
  if (platform === "youtube" || platform === "tiktok" || platform === "meta") {
    return handleOAuthCallback(req, platform as OAuthProvider);
  }
  if (platform === "instagram" || platform === "facebook") {
    return handleOAuthCallback(req, "meta");
  }
  return NextResponse.json({ error: "Plataforma inválida." }, { status: 400 });
}
