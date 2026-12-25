import assert from "node:assert/strict";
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
