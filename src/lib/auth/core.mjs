import crypto from "node:crypto";

export const DEFAULT_OWNER_EMAIL = "olanj3531@gmail.com";
export const OAUTH_STATE_TTL_MS = 10 * 60 * 1000; // 10 minutos

export function getAllowedOwnerEmail(env = process.env) {
  const configured = String(env?.ALLOWED_OWNER_EMAIL ?? "").trim().toLowerCase();
  return configured || DEFAULT_OWNER_EMAIL;
}

export function isAllowedOwnerEmail(email, env = process.env) {
  if (typeof email !== "string") return false;
  const normalized = email.trim().toLowerCase();
  if (!normalized) return false;
  return normalized === getAllowedOwnerEmail(env);
}

export function sanitizeNextPath(nextPath) {
  if (typeof nextPath !== "string") return "/";
  const trimmed = nextPath.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/login")) {
    return "/";
  }
  return trimmed;
}

export function signOAuthState(stateToken, ownerEmail, secret, nowMs = Date.now()) {
  if (!stateToken || !ownerEmail || !secret) {
    throw new Error("Faltan parámetros para firmar state OAuth.");
  }
  const email = ownerEmail.trim().toLowerCase();
  const expMs = Math.floor(nowMs + OAUTH_STATE_TTL_MS);
  const payload = `${stateToken}|${email}|${expMs}`;
  const sig = crypto.createHmac("sha256", secret).update(payload).digest("hex");
  return `${payload}|${sig}`;
}

export function verifyOAuthStateCookie(
  cookieValue,
  expectedState,
  ownerEmail,
  secret,
  nowMs = Date.now()
) {
  if (!cookieValue || !expectedState || !ownerEmail || !secret) {
    return { valid: false, reason: "missing_params" };
  }
  const parts = String(cookieValue).split("|");
  if (parts.length !== 4) {
    return { valid: false, reason: "invalid_format" };
  }
  const [stateToken, cookieEmail, expRaw, providedSig] = parts;
  const expMs = Number(expRaw);
  if (!Number.isFinite(expMs) || nowMs > expMs) {
    return { valid: false, reason: "expired" };
  }

  const normalizedEmail = ownerEmail.trim().toLowerCase();
  if (cookieEmail !== normalizedEmail) {
    return { valid: false, reason: "email_mismatch" };
  }

  const payload = `${stateToken}|${cookieEmail}|${expRaw}`;
  const expectedSig = crypto.createHmac("sha256", secret).update(payload).digest("hex");

  const bufProvided = Buffer.from(providedSig, "utf8");
  const bufExpected = Buffer.from(expectedSig, "utf8");
  if (bufProvided.length !== bufExpected.length || !crypto.timingSafeEqual(bufProvided, bufExpected)) {
    return { valid: false, reason: "bad_signature" };
  }

  const bufStateCookie = Buffer.from(stateToken, "utf8");
  const bufStateQuery = Buffer.from(String(expectedState), "utf8");
  if (bufStateCookie.length !== bufStateQuery.length || !crypto.timingSafeEqual(bufStateCookie, bufStateQuery)) {
    return { valid: false, reason: "state_mismatch" };
  }

  return { valid: true };
}

export function isPublicPagePath(pathname) {
  return pathname === "/login" || pathname === "/terminos" || pathname === "/privacidad";
}

export function isAuthApiPath(pathname) {
  return (
    pathname === "/api/auth/login" ||
    pathname === "/api/auth/logout" ||
    pathname === "/api/auth/session"
  );
}

export function isOAuthCallbackPath(pathname) {
  return (
    /^\/api\/oauth\/(youtube|tiktok|meta)\/callback$/.test(pathname) ||
    /^\/api\/publishing\/oauth\/[^/]+\/callback$/.test(pathname)
  );
}
