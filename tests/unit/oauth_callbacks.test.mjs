import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { evaluatePlatformReadiness } from "../../src/lib/publishing/core.mjs";

const ROUTES = [
  "src/app/api/oauth/youtube/callback/route.ts",
  "src/app/api/oauth/tiktok/callback/route.ts",
  "src/app/api/oauth/meta/callback/route.ts",
  "src/app/api/oauth/[platform]/route.ts",
];

test("las rutas OAuth exactas existen y exportan GET dinámico", () => {
  for (const rel of ROUTES) {
    const full = path.resolve(rel);
    assert.equal(fs.existsSync(full), true, `Falta ruta ${rel}`);
    const content = fs.readFileSync(full, "utf8");
    assert.match(content, /export async function GET\b/);
    assert.match(content, /export const dynamic = "force-dynamic"/);
  }
});

test("evaluatePlatformReadiness reporta listo cuando hay credenciales HTTPS", () => {
  const ready = evaluatePlatformReadiness("tiktok", {
    TIKTOK_CLIENT_KEY: "test_key",
    TIKTOK_CLIENT_SECRET: "test_secret",
    TIKTOK_REDIRECT_URI: "https://iavideo-plataform.vercel.app/api/oauth/tiktok/callback",
  });
  assert.equal(ready.configured, true);
  assert.equal(ready.missingEnvVars.length, 0);
});
