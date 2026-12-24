import assert from "node:assert/strict";
import test from "node:test";
import {
  assertPublishingAuthorized,
  buildOfficialOAuthUrl,
  evaluatePlatformReadiness,
} from "../../src/lib/publishing/core.mjs";

test("assertPublishingAuthorized bloquea publicación sin autorización explícita", () => {
  assert.throws(
    () => assertPublishingAuthorized({ user_authorized: false }, { auto_publish_enabled: false }),
    /autorización explícita/
  );
  assert.equal(
    assertPublishingAuthorized({ user_authorized: true }, { auto_publish_enabled: false }),
    true
  );
  assert.equal(
    assertPublishingAuthorized({ user_authorized: false }, { auto_publish_enabled: true }),
    true
  );
});

test("evaluatePlatformReadiness reporta variables faltantes sin simular", () => {
  const ytMissing = evaluatePlatformReadiness("youtube", {});
  assert.equal(ytMissing.configured, false);
  assert.equal(ytMissing.missingEnvVars.length, 3);
  assert.equal(buildOfficialOAuthUrl("youtube", "abc", {}), null);

  const ytReadyEnv = {
    YOUTUBE_CLIENT_ID: "cid",
    YOUTUBE_CLIENT_SECRET: "csec",
    YOUTUBE_REDIRECT_URI: "http://localhost:3000/api/publishing/oauth/youtube/callback",
  };
  const ytReady = evaluatePlatformReadiness("youtube", ytReadyEnv);
  assert.equal(ytReady.configured, true);
  const url = buildOfficialOAuthUrl("youtube", "state123", ytReadyEnv);
  assert.ok(url && url.startsWith("https://accounts.google.com/o/oauth2/v2/auth"));
  assert.ok(url.includes("state=state123"));
});
