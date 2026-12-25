import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { verifyOAuthStateCookie } from "@/lib/auth/core.mjs";
import {
  getOAuthStateCookieName,
  getOAuthStateSecret,
  isCookieSecure,
  requireOwnerApiSession,
} from "@/lib/auth/session";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { fetchTikTokUserInfo } from "./platforms";

export type OAuthProvider = "youtube" | "tiktok" | "meta";

type ProviderConfig = {
  credentialKeys: string[];
  redirectEnvKey: string;
  label: string;
  scopes: string[];
};

const PROVIDER_CONFIG: Record<OAuthProvider, ProviderConfig> = {
  youtube: {
    credentialKeys: ["YOUTUBE_CLIENT_ID", "YOUTUBE_CLIENT_SECRET"],
    redirectEnvKey: "YOUTUBE_REDIRECT_URI",
    label: "YouTube Data API v3",
    scopes: [
      "https://www.googleapis.com/auth/youtube.upload",
      "https://www.googleapis.com/auth/yt-analytics.readonly",
    ],
  },
  tiktok: {
    credentialKeys: ["TIKTOK_CLIENT_KEY", "TIKTOK_CLIENT_SECRET"],
    redirectEnvKey: "TIKTOK_REDIRECT_URI",
    label: "TikTok Content Posting API v2",
    scopes: ["user.info.basic", "video.publish", "video.upload"],
  },
  meta: {
    credentialKeys: ["META_APP_ID", "META_APP_SECRET"],
    redirectEnvKey: "META_REDIRECT_URI",
    label: "Meta Graph API (Instagram / Facebook Reels)",
    scopes: [
      "instagram_basic",
      "instagram_content_publish",
      "pages_show_list",
      "pages_manage_posts",
      "publish_video",
    ],
  },
};

export function resolveCallbackUrl(req: Request, provider: OAuthProvider): string {
  const cfg = PROVIDER_CONFIG[provider];
  const envValue = process.env[cfg.redirectEnvKey]?.trim();
  if (envValue) {
    return envValue;
  }
  const url = new URL(req.url);
  return `${url.origin}/api/oauth/${provider}/callback`;
}

function getMissingCredentials(provider: OAuthProvider): string[] {
  return PROVIDER_CONFIG[provider].credentialKeys.filter(
    (key) => !String(process.env[key] ?? "").trim()
  );
}

async function persistPlatformAccount(params: {
  platform: "youtube" | "tiktok" | "instagram" | "facebook";
  accountName: string;
  externalAccountId?: string | null;
  scopes: string[];
  accessToken: string;
  refreshToken?: string | null;
  expiresIn?: number | null;
}): Promise<{ persisted: boolean; warning?: string }> {
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.SUPABASE_SERVICE_ROLE_KEY
  ) {
    return {
      persisted: false,
      warning:
        "Token obtenido, pero Supabase no está configurado en este entorno para guardarlo.",
    };
  }

  try {
    const supabase = getSupabaseServerClient();
    // Expirar conexiones previas de la misma plataforma para evitar tokens obsoletos
    await supabase
      .from("platform_accounts")
      .update({ status: "expired" })
      .eq("platform", params.platform)
      .eq("status", "connected");

    const { error } = await supabase.from("platform_accounts").insert({
      platform: params.platform,
      account_name: params.accountName,
      external_account_id: params.externalAccountId ?? null,
      scopes: params.scopes,
      token_expires_at: params.expiresIn
        ? new Date(Date.now() + params.expiresIn * 1000).toISOString()
        : null,
      access_token_encrypted: params.accessToken,
      refresh_token_encrypted: params.refreshToken ?? null,
      status: "connected",
    });
    if (error) {
      return { persisted: false, warning: error.message };
    }
    return { persisted: true };
  } catch (err) {
    return {
      persisted: false,
      warning: err instanceof Error ? err.message : "Error al guardar en Supabase.",
    };
  }
}

export async function handleOAuthCallback(
  req: Request,
  provider: OAuthProvider
): Promise<Response> {
  const { searchParams } = new URL(req.url);
  const cfg = PROVIDER_CONFIG[provider];
  const callbackUrl = resolveCallbackUrl(req, provider);
  const missingEnvVars = getMissingCredentials(provider);

  // Verificación de webhook / dominio de Meta (hub.challenge) — solo con token exacto
  if (provider === "meta") {
    const hubMode = searchParams.get("hub.mode");
    const hubChallenge = searchParams.get("hub.challenge");
    const hubVerifyToken = searchParams.get("hub.verify_token");
    if (hubMode === "subscribe" && hubChallenge) {
      const expectedToken = process.env.META_WEBHOOK_VERIFY_TOKEN?.trim();
      if (!expectedToken || hubVerifyToken !== expectedToken) {
        return NextResponse.json(
          { ok: false, provider, error: "hub.verify_token inválido o no configurado." },
          { status: 403 }
        );
      }
      return new Response(hubChallenge, {
        status: 200,
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      });
    }
  }

  // Exigir sesión válida del dueño para completar/consultar callbacks OAuth
  const auth = await requireOwnerApiSession();
  if (!auth.ok) {
    return auth.response;
  }

  // Error explícito devuelto por el proveedor OAuth
  const oauthError = searchParams.get("error");
  if (oauthError) {
    return NextResponse.json(
      {
        ok: false,
        provider,
        error: oauthError,
        errorDescription:
          searchParams.get("error_description") ??
          "Autorización OAuth cancelada o rechazada por el proveedor.",
      },
      { status: 400 }
    );
  }

  // Health / readiness check (sin ?code) — solo accesible con sesión del dueño
  const code = searchParams.get("code");
  if (!code) {
    return NextResponse.json({
      ok: true,
      provider,
      apiName: cfg.label,
      callbackUrl,
      configured: missingEnvVars.length === 0,
      missingEnvVars,
      requiredScopes: cfg.scopes,
      status: "ready_for_oauth",
    });
  }

  // Protección CSRF obligatoria: validar state contra cookie HttpOnly firmada
  const queryState = searchParams.get("state");
  const cookieStore = await cookies();
  const stateCookieName = getOAuthStateCookieName(provider);
  const stateCookieValue = cookieStore.get(stateCookieName)?.value;
  let stateValid = false;
  let stateReason = "missing_secret";
  try {
    const check = verifyOAuthStateCookie(
      stateCookieValue,
      queryState,
      auth.email,
      getOAuthStateSecret()
    );
    stateValid = check.valid;
    stateReason = check.reason ?? "invalid";
  } catch {
    stateValid = false;
  }
  if (!stateValid) {
    const errRes = NextResponse.json(
      {
        ok: false,
        provider,
        error: "Parámetro state CSRF inválido, expirado o ausente.",
        reason: stateReason,
      },
      { status: 403 }
    );
    errRes.cookies.set(stateCookieName, "", {
      httpOnly: true,
      sameSite: "lax",
      secure: isCookieSecure(),
      path: "/",
      maxAge: 0,
    });
    return errRes;
  }

  if (missingEnvVars.length > 0) {
    return NextResponse.json(
      {
        ok: false,
        provider,
        error: `Faltan credenciales OAuth para ${cfg.label} en las variables de entorno de Vercel.`,
        missingEnvVars,
        callbackUrl,
      },
      { status: 503 }
    );
  }

  try {
    if (provider === "youtube") {
      const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          code,
          client_id: String(process.env.YOUTUBE_CLIENT_ID),
          client_secret: String(process.env.YOUTUBE_CLIENT_SECRET),
          redirect_uri: callbackUrl,
          grant_type: "authorization_code",
        }),
      });
      if (!tokenRes.ok) {
        return NextResponse.json(
          {
            ok: false,
            provider,
            error: "No se pudo intercambiar el código OAuth con Google.",
            upstreamStatus: tokenRes.status,
          },
          { status: 502 }
        );
      }
      const tokenData = (await tokenRes.json()) as {
        access_token?: string;
        refresh_token?: string;
        expires_in?: number;
        scope?: string;
      };
      if (!tokenData.access_token) {
        return NextResponse.json(
          { ok: false, provider, error: "Google no devolvió access_token." },
          { status: 502 }
        );
      }

      const save = await persistPlatformAccount({
        platform: "youtube",
        accountName: "YouTube · Stickman Explica",
        scopes: tokenData.scope ? tokenData.scope.split(" ") : cfg.scopes,
        accessToken: tokenData.access_token,
        refreshToken: tokenData.refresh_token ?? null,
        expiresIn: tokenData.expires_in ?? null,
      });

      const redirectUrl = new URL("/publicacion", req.url);
      redirectUrl.searchParams.set("connected", "youtube");
      if (!save.persisted && save.warning) {
        redirectUrl.searchParams.set("warning", "db_pending");
      }
      const okRes = NextResponse.redirect(redirectUrl);
      okRes.cookies.set(stateCookieName, "", { httpOnly: true, sameSite: "lax", secure: isCookieSecure(), path: "/", maxAge: 0 });
      return okRes;
    }

    if (provider === "tiktok") {
      const body = new URLSearchParams({
        client_key: String(process.env.TIKTOK_CLIENT_KEY),
        client_secret: String(process.env.TIKTOK_CLIENT_SECRET),
        code,
        grant_type: "authorization_code",
        redirect_uri: callbackUrl,
      });
      const codeVerifier = searchParams.get("code_verifier");
      if (codeVerifier) {
        body.set("code_verifier", codeVerifier);
      }

      const tokenRes = await fetch("https://open.tiktokapis.com/v2/oauth/token/", {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          "Cache-Control": "no-cache",
        },
        body,
      });
      if (!tokenRes.ok) {
        return NextResponse.json(
          {
            ok: false,
            provider,
            error: "No se pudo intercambiar el código OAuth con TikTok.",
            upstreamStatus: tokenRes.status,
          },
          { status: 502 }
        );
      }
      const tokenData = (await tokenRes.json()) as {
        access_token?: string;
        refresh_token?: string;
        expires_in?: number;
        open_id?: string;
        scope?: string;
        error?: string;
        error_description?: string;
      };
      if (!tokenData.access_token) {
        return NextResponse.json(
          {
            ok: false,
            provider,
            error:
              tokenData.error_description ??
              tokenData.error ??
              "TikTok no devolvió access_token.",
          },
          { status: 502 }
        );
      }

      let accountName = "TikTok · Stickman Explica";
      let externalAccountId: string | null = tokenData.open_id ?? null;
      try {
        const userInfo = await fetchTikTokUserInfo(tokenData.access_token);
        if (userInfo.displayName) {
          accountName = userInfo.displayName;
        }
        if (userInfo.openId) {
          externalAccountId = userInfo.openId;
        }
      } catch {
        // No bloquear el guardado del token si user/info falla transitoriamente;
        // /api/publishing/tiktok/creator-info permite reintentarlo desde la UI.
      }

      const save = await persistPlatformAccount({
        platform: "tiktok",
        accountName,
        externalAccountId,
        scopes: tokenData.scope
          ? tokenData.scope.split(",").map((s) => s.trim()).filter(Boolean)
          : cfg.scopes,
        accessToken: tokenData.access_token,
        refreshToken: tokenData.refresh_token ?? null,
        expiresIn: tokenData.expires_in ?? null,
      });

      const redirectUrl = new URL("/publicacion", req.url);
      redirectUrl.searchParams.set("connected", "tiktok");
      if (!save.persisted && save.warning) {
        redirectUrl.searchParams.set("warning", "db_pending");
      }
      const okRes = NextResponse.redirect(redirectUrl);
      okRes.cookies.set(stateCookieName, "", { httpOnly: true, sameSite: "lax", secure: isCookieSecure(), path: "/", maxAge: 0 });
      return okRes;
    }

    // meta (Instagram / Facebook Reels)
    const tokenEndpoint = new URL("https://graph.facebook.com/v21.0/oauth/access_token");
    tokenEndpoint.searchParams.set("client_id", String(process.env.META_APP_ID));
    tokenEndpoint.searchParams.set("client_secret", String(process.env.META_APP_SECRET));
    tokenEndpoint.searchParams.set("redirect_uri", callbackUrl);
    tokenEndpoint.searchParams.set("code", code);

    const tokenRes = await fetch(tokenEndpoint.toString(), { method: "GET" });
    if (!tokenRes.ok) {
      return NextResponse.json(
        {
          ok: false,
          provider,
          error: "No se pudo intercambiar el código OAuth con Meta.",
          upstreamStatus: tokenRes.status,
        },
        { status: 502 }
      );
    }
    const tokenData = (await tokenRes.json()) as {
      access_token?: string;
      expires_in?: number;
      error?: { message?: string };
    };
    if (!tokenData.access_token) {
      return NextResponse.json(
        {
          ok: false,
          provider,
          error:
            tokenData.error?.message ?? "Meta no devolvió access_token.",
        },
        { status: 502 }
      );
    }

    const save = await persistPlatformAccount({
      platform: "instagram",
      accountName: "Meta (IG/FB) · Stickman Explica",
      scopes: cfg.scopes,
      accessToken: tokenData.access_token,
      expiresIn: tokenData.expires_in ?? null,
    });

    const redirectUrl = new URL("/publicacion", req.url);
    redirectUrl.searchParams.set("connected", "meta");
    if (!save.persisted && save.warning) {
      redirectUrl.searchParams.set("warning", "db_pending");
    }
    const okRes = NextResponse.redirect(redirectUrl);
    okRes.cookies.set(stateCookieName, "", { httpOnly: true, sameSite: "lax", secure: isCookieSecure(), path: "/", maxAge: 0 });
    return okRes;
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        provider,
        error:
          err instanceof Error
            ? err.message
            : "Error inesperado durante el intercambio OAuth.",
      },
      { status: 500 }
    );
  }
}
