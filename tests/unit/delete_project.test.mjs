import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

test("API projects/[id] exporta DELETE y storage.ts exporta deleteProjectStorageFiles", () => {
  const routePath = path.resolve("src/app/api/projects/[id]/route.ts");
  const storagePath = path.resolve("src/lib/supabase/storage.ts");

  const routeCode = fs.readFileSync(routePath, "utf8");
  const storageCode = fs.readFileSync(storagePath, "utf8");

  assert.match(routeCode, /export async function DELETE\b/);
  assert.match(routeCode, /deleteProjectStorageFiles/);
  assert.match(storageCode, /export async function deleteProjectStorageFiles\b/);
});
