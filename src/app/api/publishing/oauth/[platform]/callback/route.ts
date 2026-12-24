import { NextResponse } from "next/server";
import { ALL_PLATFORMS } from "@/lib/publishing/platforms";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import type { PlatformId } from "@/types/factory";

export const dynamic = "force-dynamic";

export async function GET(
  req: Request,
  context: { params: Promise<{ platform: string }> }
) {
  const { platform } = await context.params;
  if (!ALL_PLATFORMS.includes(platform as PlatformId)) {
    return NextResponse.json({ error: "Plataforma inválida." }, { status: 400 });
  }

  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code");
  const oauthError = searchParams.get("error");

  if (oauthError) {
    return NextResponse.json(
      { error: `Autorización OAuth cancelada o rechazada: ${oauthError}` },
      { status: 400 }
    );
  }
  if (!code) {
    return NextResponse.json(
      { error: "Falta el parámetro OAuth 'code'." },
      { status: 400 }
    );
  }

  if (platform === "youtube") {
    const clientId = process.env.YOUTUBE_CLIENT_ID;
    const clientSecret = process.env.YOUTUBE_CLIENT_SECRET;
    const redirectUri = process.env.YOUTUBE_REDIRECT_URI;
    if (!clientId || !clientSecret || !redirectUri) {
      return NextResponse.json(
        { error: "Faltan variables OAuth de YouTube en .env.local." },
        { status: 503 }
      );
    }

    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });
    if (!tokenRes.ok) {
      return NextResponse.json(
        { error: "No se pudo intercambiar el código OAuth con Google." },
        { status: 502 }
      );
    }
    const tokenData = (await tokenRes.json()) as {
      access_token?: string;
      refresh_token?: string;
      expires_in?: number;
      scope?: string;
    };
    const supabase = getSupabaseServerClient();
    await supabase.from("platform_accounts").insert({
      platform: "youtube",
      account_name: "YouTube Channel",
      scopes: tokenData.scope ? tokenData.scope.split(" ") : [],
      token_expires_at: tokenData.expires_in
        ? new Date(Date.now() + tokenData.expires_in * 1000).toISOString()
        : null,
      access_token_encrypted: tokenData.access_token ?? null,
      refresh_token_encrypted: tokenData.refresh_token ?? null,
      status: "connected",
    });

    return NextResponse.redirect(new URL("/publicacion?connected=youtube", req.url));
  }

  return NextResponse.json(
    {
      status: "callback_received",
      platform,
      message:
        "El intercambio de token oficial requiere completar la revisión de app en el portal del proveedor.",
    },
    { status: 501 }
  );
}
