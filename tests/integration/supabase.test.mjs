import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  for (const raw of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    const k = line.slice(0, eq).trim();
    const v = line.slice(eq + 1).trim();
    if (!(k in process.env)) process.env[k] = v;
  }
}

test("Supabase round-trip CRUD (project, scenes, review_notes) con limpieza", async () => {
  loadEnvLocal();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  assert.ok(url && key, "Faltan credenciales de Supabase en .env.local");

  const supabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const slug = `integration-test-${Date.now()}`;

  let createdProjectId = null;
  try {
    const { data: proj, error: pErr } = await supabase
      .from("projects")
      .insert({
        slug,
        title: "Test Integración",
        topic: "Prueba automática",
        format: "short",
        status: "borrador",
        script_text: "Guion de prueba.",
      })
      .select("*")
      .single();
    assert.equal(pErr, null, pErr?.message);
    createdProjectId = proj.id;

    const { data: scene, error: sErr } = await supabase
      .from("scenes")
      .insert({
        project_id: createdProjectId,
        scene_order: 0,
        start_ms: 0,
        end_ms: 3000,
        background_id: "space_lab",
        camera_motion: "zoom_in",
        banner_text: "PRUEBA",
        characters_json: [],
        is_approved: false,
      })
      .select("*")
      .single();
    assert.equal(sErr, null, sErr?.message);
    assert.equal(scene.background_id, "space_lab");

    const { data: note, error: nErr } = await supabase
      .from("review_notes")
      .insert({
        project_id: createdProjectId,
        scene_order: 0,
        note: "Ajustar zoom",
        resolved: false,
      })
      .select("*")
      .single();
    assert.equal(nErr, null, nErr?.message);

    const { data: resolved, error: rErr } = await supabase
      .from("review_notes")
      .update({ resolved: true })
      .eq("id", note.id)
      .select("*")
      .single();
    assert.equal(rErr, null, rErr?.message);
    assert.equal(resolved.resolved, true);
  } finally {
    if (createdProjectId) {
      await supabase.from("projects").delete().eq("id", createdProjectId);
    }
  }
});
