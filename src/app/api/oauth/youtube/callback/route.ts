import { handleOAuthCallback } from "@/lib/publishing/oauthHandler";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  return handleOAuthCallback(req, "youtube");
}
