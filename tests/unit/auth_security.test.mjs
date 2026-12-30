import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  isAllowedOwnerEmail,
  isAuthApiPath,
  isOAuthCallbackPath,
  isPublicPagePath,
  sanitizeNextPath,
  signOAuthState,
  verifyOAuthStateCookie,
} from "../../src/lib/auth/core.mjs";

const PROTECTED_API_ROUTES = [
  "src/app/api/analytics/route.ts",
  "src/app/api/channel-agent/route.ts",
  "src/app/api/ideas/route.ts",
  "src/app/api/ideas/[id]/route.ts",
  "src/app/api/projects/[id]/route.ts",
  "src/app/api/projects/[id]/apply-notes/route.ts",
  "src/app/api/projects/[id]/mix-audio/route.ts",
  "src/app/api/projects/[id]/notes/route.ts",
  "src/app/api/projects/[id]/package/route.ts",
  "src/app/api/projects/[id]/retry-stage/route.ts",
  "src/app/api/projects/[id]/scenes/[sceneId]/route.ts",
  "src/app/api/publishing/records/route.ts",
  "src/app/api/publishing/status/route.ts",
  "src/app/api/publishing/tiktok/creator-info/route.ts",
  "src/app/api/publishing/tiktok/status/route.ts",
  "src/app/api/publishing/upload/route.ts",
  "src/app/api/render/route.ts",
  "src/app/api/oauth/[platform]/route.ts",
  "src/app/api/publishing/oauth/[platform]/route.ts",
];

test("isAllowedOwnerEmail permite solo al dueño (case-insensitive) y bloquea terceros", () => {
  assert.equal(isAllowedOwnerEmail("olanj3531@gmail.com"), true);
  assert.equal(isAllowedOwnerEmail("  OLANJ3531@GMAIL.COM "), true);
  assert.equal(isAllowedOwnerEmail("intruso@gmail.com"), false);
  assert.equal(isAllowedOwnerEmail(""), false);
  assert.equal(isAllowedOwnerEmail(null), false);
});

test("signOAuthState y verifyOAuthStateCookie protegen contra CSRF, manipulación y expiración", () => {
  const secret = "super-test-secret-key";
  const now = 1_700_000_000_000;
  const signed = signOAuthState("abc123", "olanj3531@gmail.com", secret, now);

  assert.equal(
    verifyOAuthStateCookie(signed, "abc123", "olanj3531@gmail.com", secret, now + 5_000).valid,
    true
  );
  assert.equal(
    verifyOAuthStateCookie(signed, "otro_state", "olanj3531@gmail.com", secret, now + 5_000).valid,
    false
  );
  assert.equal(
    verifyOAuthStateCookie(signed, "abc123", "intruso@gmail.com", secret, now + 5_000).valid,
    false
  );
  assert.equal(
    verifyOAuthStateCookie(signed + "x", "abc123", "olanj3531@gmail.com", secret, now + 5_000).valid,
    false
  );
  assert.equal(
    verifyOAuthStateCookie(signed, "abc123", "olanj3531@gmail.com", secret, now + 11 * 60 * 1000).valid,
    false
  );
});

test("clasificadores de rutas y sanitizeNextPath", () => {
  assert.equal(isPublicPagePath("/login"), true);
  assert.equal(isPublicPagePath("/terminos"), true);
  assert.equal(isPublicPagePath("/privacidad"), true);
  assert.equal(isPublicPagePath("/"), false);

  assert.equal(isAuthApiPath("/api/auth/login"), true);
  assert.equal(isAuthApiPath("/api/projects/123"), false);

  assert.equal(isOAuthCallbackPath("/api/oauth/youtube/callback"), true);
  assert.equal(isOAuthCallbackPath("/api/oauth/tiktok/callback"), true);
  assert.equal(isOAuthCallbackPath("/api/oauth/meta/callback"), true);
  assert.equal(isOAuthCallbackPath("/api/oauth/youtube"), false);

  assert.equal(sanitizeNextPath("/proyecto/123"), "/proyecto/123");
  assert.equal(sanitizeNextPath("//evil.com"), "/");
  assert.equal(sanitizeNextPath("/login"), "/");
});

test("todas las APIs internas exigen requireOwnerApiSession y proxy.ts/oauthHandler protegen CSRF", () => {
  for (const rel of PROTECTED_API_ROUTES) {
    const txt = fs.readFileSync(path.resolve(rel), "utf8");
    const handlers = txt.match(/export async function (?:GET|POST|PATCH|PUT|DELETE)\b/g) ?? [];
    const guards = txt.match(/requireOwnerApiSession\(/g) ?? [];
    assert.ok(handlers.length > 0, `Sin handlers en ${rel}`);
    assert.ok(
      guards.length >= handlers.length,
      `${rel}: ${handlers.length} handlers pero solo ${guards.length} guard(s)`
    );
  }

  const proxyCode = fs.readFileSync(path.resolve("src/proxy.ts"), "utf8");
  assert.match(proxyCode, /export async function proxy\b/);
  assert.match(proxyCode, /verifyOwnerTokens/);

  const oauthCode = fs.readFileSync(path.resolve("src/lib/publishing/oauthHandler.ts"), "utf8");
  assert.match(oauthCode, /requireOwnerApiSession/);
  assert.match(oauthCode, /verifyOAuthStateCookie/);
});
