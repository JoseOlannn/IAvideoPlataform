import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { isAllowedOwnerEmail } from "./core.mjs";

export const ACCESS_COOKIE = "iav_at";
export const REFRESH_COOKIE = "iav_rt";
export const ACCESS_MAX_AGE = 60 * 60; // 1 hora
export const REFRESH_MAX_AGE = 60 * 60 * 24 * 7; // 7 días

export type RefreshedTokens = {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
};

export type OwnerSessionResult =
  | {
      authenticated: true;
      email: string;
      userId: string;
      refreshed?: RefreshedTokens;
    }
  | {
      authenticated: false;
    };

export function isCookieSecure(): boolean {
  return process.env.NODE_ENV === "production";
}

export function createSupabaseAuthClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !anonKey) {
    throw new Error(
      "Faltan NEXT_PUBLIC_SUPABASE_URL o NEXT_PUBLIC_SUPABASE_ANON_KEY / NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY en las variables de entorno."
    );
  }
  return createClient(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

export function getOAuthStateSecret(): string {
  const secret =
    process.env.OAUTH_STATE_SECRET?.trim() ||
    process.env.PUBLISHING_TOKEN_SECRET?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    "";
  if (!secret) {
    throw new Error(
      "Falta OAUTH_STATE_SECRET (o SUPABASE_SERVICE_ROLE_KEY) para firmar el estado CSRF de OAuth."
    );
  }
  return secret;
}

export function getOAuthStateCookieName(provider: string): string {
  const clean =
    provider === "instagram" || provider === "facebook" ? "meta" : provider;
  return `iav_oauth_state_${clean}`;
}

export function applySessionCookies(
  res: NextResponse,
  tokens: { accessToken: string; refreshToken: string; expiresIn?: number }
): void {
  const secure = isCookieSecure();
  res.cookies.set(ACCESS_COOKIE, tokens.accessToken, {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: tokens.expiresIn && tokens.expiresIn > 0 ? Math.min(tokens.expiresIn, ACCESS_MAX_AGE) : ACCESS_MAX_AGE,
  });
  res.cookies.set(REFRESH_COOKIE, tokens.refreshToken, {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: REFRESH_MAX_AGE,
  });
}

export function clearSessionCookies(res: NextResponse): void {
  const secure = isCookieSecure();
  const clearOpts = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure,
    path: "/",
    maxAge: 0,
  };
  res.cookies.set(ACCESS_COOKIE, "", clearOpts);
  res.cookies.set(REFRESH_COOKIE, "", clearOpts);
  res.cookies.set("iav_oauth_state_youtube", "", clearOpts);
  res.cookies.set("iav_oauth_state_tiktok", "", clearOpts);
  res.cookies.set("iav_oauth_state_meta", "", clearOpts);
}

export async function verifyOwnerTokens(
  accessToken: string | undefined | null,
  refreshToken: string | undefined | null
): Promise<OwnerSessionResult> {
  if (!accessToken && !refreshToken) {
    return { authenticated: false };
  }

  let authClient;
  try {
    authClient = createSupabaseAuthClient();
  } catch {
    return { authenticated: false };
  }

  if (accessToken) {
    const { data, error } = await authClient.auth.getUser(accessToken);
    if (!error && data?.user && isAllowedOwnerEmail(data.user.email)) {
      return {
        authenticated: true,
        email: String(data.user.email).toLowerCase(),
        userId: data.user.id,
      };
    }
  }

  if (refreshToken) {
    const { data, error } = await authClient.auth.refreshSession({
      refresh_token: refreshToken,
    });
    if (
      !error &&
      data?.session &&
      data?.user &&
      isAllowedOwnerEmail(data.user.email)
    ) {
      return {
        authenticated: true,
        email: String(data.user.email).toLowerCase(),
        userId: data.user.id,
        refreshed: {
          accessToken: data.session.access_token,
          refreshToken: data.session.refresh_token,
          expiresIn: data.session.expires_in ?? ACCESS_MAX_AGE,
        },
      };
    }
  }

  return { authenticated: false };
}

export async function getServerOwnerSession(): Promise<OwnerSessionResult> {
  const store = await cookies();
  const accessToken = store.get(ACCESS_COOKIE)?.value;
  const refreshToken = store.get(REFRESH_COOKIE)?.value;
  return verifyOwnerTokens(accessToken, refreshToken);
}

export async function requireOwnerApiSession(): Promise<
  | {
      ok: true;
      email: string;
      userId: string;
      refreshed?: RefreshedTokens;
    }
  | {
      ok: false;
      response: NextResponse;
    }
> {
  const session = await getServerOwnerSession();
  if (!session.authenticated) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "No autorizado. Inicia sesión como propietario." },
        { status: 401 }
      ),
    };
  }
  return {
    ok: true,
    email: session.email,
    userId: session.userId,
    refreshed: session.refreshed,
  };
}
