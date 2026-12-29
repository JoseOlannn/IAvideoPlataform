#!/usr/bin/env node
/**
 * Helper CLI para que los Agent Skills operen sobre Supabase (proyectos, escenas y notas).
 * Carga automáticamente .env.local sin imprimir ni exponer secretos.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, "..");

const VALID_FORMATS = new Set(["short", "long"]);
const VALID_STATUSES = new Set([
  "borrador",
  "en_revision",
  "correccion",
  "aprobado",
  "renderizado",
]);

function loadEnvLocal() {
  const envPath = path.join(PROJECT_ROOT, ".env.local");
  if (!fs.existsSync(envPath)) return;

  const content = fs.readFileSync(envPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex <= 0) continue;

    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = value;
    }
  }
}

function isPlaceholder(value) {
  if (!value) return true;
  return (
    value.includes("tu-proyecto.supabase.co") ||
    value.includes("tu-supabase-") ||
    value.startsWith("<")
  );
}

function getClient() {
  loadEnvLocal();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (isPlaceholder(url) || isPlaceholder(serviceKey)) {
    throw new Error(
      "Configura NEXT_PUBLIC_SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY con valores reales en .env.local."
    );
  }

  return createClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

function parseFlags(argv) {
  const flags = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (!token.startsWith("--")) {
      throw new Error(`Argumento inesperado: ${token}`);
    }
    const key = token.slice(2);
    const next = argv[i + 1];
    if (next === undefined || next.startsWith("--")) {
      flags[key] = true;
    } else {
      flags[key] = next;
      i += 1;
    }
  }
  return flags;
}

function readJsonFile(filePath) {
  const resolved = path.resolve(process.cwd(), filePath);
  if (!fs.existsSync(resolved)) {
    throw new Error(`No existe el archivo JSON: ${resolved}`);
  }
  return JSON.parse(fs.readFileSync(resolved, "utf8"));
}

function printJson(data) {
  console.log(JSON.stringify(data, null, 2));
}

function printHelp() {
  console.log(`Uso: node scripts/db_helper.mjs <comando> [opciones]

Comandos disponibles:
  upsert-project  --file <project.json> | --slug <s> --title <t> --topic <tp> [--format short|long] [--status ...] [--script-file <path>] [--audio-path <p>] [--captions-path <p>] [--video-path <p>] [--metadata <json>]
  get-project     --slug <s> | --id <uuid>
  list-projects   [--status <status>]
  update-status   (--slug <s> | --id <uuid>) --status <status>
  replace-scenes  (--slug <s> | --project-id <uuid>) --file <scenes.json>
  update-scene    (--scene-id <uuid> | (--slug <s> --scene-order <n>)) --file <patch.json>
  get-notes       (--slug <s> | --project-id <uuid>) [--pending-only]
  add-note        (--slug <s> | --project-id <uuid>) --note <text> [--scene-order <n>]
  resolve-notes   (--slug <s> | --project-id <uuid>) [--note-id <uuid>]
  help            Muestra esta ayuda.`);
}

async function resolveProjectId(supabase, flags) {
  if (typeof flags["project-id"] === "string") {
    return flags["project-id"];
  }
  if (typeof flags.id === "string") {
    return flags.id;
  }
  if (typeof flags.slug === "string") {
    const { data, error } = await supabase
      .from("projects")
      .select("id")
      .eq("slug", flags.slug)
      .single();
    if (error || !data) {
      throw new Error(`No se encontró proyecto con slug '${flags.slug}'.`);
    }
    return data.id;
  }
  throw new Error("Debes proporcionar --slug o --project-id (o --id).");
}

async function cmdUpsertProject(flags) {
  const supabase = getClient();
  let payload = {};

  if (typeof flags.file === "string") {
    payload = readJsonFile(flags.file);
  }

  if (typeof flags.slug === "string") payload.slug = flags.slug;
  if (typeof flags.title === "string") payload.title = flags.title;
  if (typeof flags.topic === "string") payload.topic = flags.topic;
  if (typeof flags.format === "string") payload.format = flags.format;
  if (typeof flags.status === "string") payload.status = flags.status;
  if (typeof flags["script-file"] === "string") {
    const scriptPath = path.resolve(process.cwd(), flags["script-file"]);
    payload.script_text = fs.readFileSync(scriptPath, "utf8");
  }
  if (typeof flags["audio-path"] === "string") payload.audio_path = flags["audio-path"];
  if (typeof flags["captions-path"] === "string") payload.captions_path = flags["captions-path"];
  if (typeof flags["video-path"] === "string") payload.video_path = flags["video-path"];
  if (typeof flags.metadata === "string") {
    payload.metadata_json = JSON.parse(flags.metadata);
  }

  if (!payload.slug || !payload.title || !payload.topic) {
    throw new Error("upsert-project requiere slug, title y topic.");
  }
  if (payload.format && !VALID_FORMATS.has(payload.format)) {
    throw new Error(`Formato inválido '${payload.format}'. Usa short o long.`);
  }
  if (payload.status && !VALID_STATUSES.has(payload.status)) {
    throw new Error(`Estado inválido '${payload.status}'.`);
  }

  const { data, error } = await supabase
    .from("projects")
    .upsert(payload, { onConflict: "slug" })
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  printJson(data);
}

async function cmdGetProject(flags) {
  const supabase = getClient();
  let query = supabase.from("projects").select("*");
  if (typeof flags.id === "string") {
    query = query.eq("id", flags.id);
  } else if (typeof flags.slug === "string") {
    query = query.eq("slug", flags.slug);
  } else {
    throw new Error("get-project requiere --slug o --id.");
  }

  const { data: project, error: projectError } = await query.single();
  if (projectError || !project) {
    throw new Error(projectError?.message || "Proyecto no encontrado.");
  }

  const [scenesRes, notesRes, jobsRes] = await Promise.all([
    supabase
      .from("scenes")
      .select("*")
      .eq("project_id", project.id)
      .order("scene_order", { ascending: true }),
    supabase
      .from("review_notes")
      .select("*")
      .eq("project_id", project.id)
      .order("created_at", { ascending: true }),
    supabase
      .from("render_jobs")
      .select("*")
      .eq("project_id", project.id)
      .order("created_at", { ascending: false }),
  ]);

  if (scenesRes.error) throw new Error(scenesRes.error.message);
  if (notesRes.error) throw new Error(notesRes.error.message);
  if (jobsRes.error) throw new Error(jobsRes.error.message);

  printJson({
    project,
    scenes: scenesRes.data ?? [],
    review_notes: notesRes.data ?? [],
    render_jobs: jobsRes.data ?? [],
  });
}

async function cmdListProjects(flags) {
  const supabase = getClient();
  let query = supabase
    .from("projects")
    .select("*")
    .order("created_at", { ascending: false });

  if (typeof flags.status === "string") {
    if (!VALID_STATUSES.has(flags.status)) {
      throw new Error(`Estado inválido '${flags.status}'.`);
    }
    query = query.eq("status", flags.status);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  printJson(data ?? []);
}

async function cmdUpdateStatus(flags) {
  const supabase = getClient();
  if (typeof flags.status !== "string" || !VALID_STATUSES.has(flags.status)) {
    throw new Error("update-status requiere un --status válido.");
  }

  const projectId = await resolveProjectId(supabase, flags);
  const { data, error } = await supabase
    .from("projects")
    .update({ status: flags.status })
    .eq("id", projectId)
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  printJson(data);
}

async function cmdReplaceScenes(flags) {
  const supabase = getClient();
  if (typeof flags.file !== "string") {
    throw new Error("replace-scenes requiere --file <scenes.json>.");
  }

  const rawScenes = readJsonFile(flags.file);
  if (!Array.isArray(rawScenes) || rawScenes.length === 0) {
    throw new Error("El archivo de escenas debe contener un arreglo JSON no vacío.");
  }

  const projectId = await resolveProjectId(supabase, flags);
  const rows = rawScenes
    .map((scene, idx) => ({
      project_id: projectId,
      scene_order:
        typeof scene.scene_order === "number" ? scene.scene_order : idx,
      start_ms: scene.start_ms,
      end_ms: scene.end_ms,
      background_id: scene.background_id ?? "room",
      camera_motion: scene.camera_motion ?? "static",
      banner_text: scene.banner_text ?? null,
      speech_bubble: scene.speech_bubble ?? null,
      characters_json: Array.isArray(scene.characters_json)
        ? scene.characters_json
        : [],
      is_approved: Boolean(scene.is_approved ?? false),
      transition: scene.transition ?? "fade",
      effect_id: scene.effect_id ?? "none",
      callout_text: scene.callout_text ?? null,
      banner_style: scene.banner_style ?? "default",
      props_json: Array.isArray(scene.props_json) ? scene.props_json : [],
      motion_graphic: scene.motion_graphic ?? null,
      sfx_cue: scene.sfx_cue ?? null,
      lighting: scene.lighting ?? "neutral",
      shot_type: scene.shot_type ?? "wide",
    }))
    .sort((a, b) => a.scene_order - b.scene_order);

  for (const row of rows) {
    if (
      typeof row.start_ms !== "number" ||
      typeof row.end_ms !== "number" ||
      row.end_ms <= row.start_ms
    ) {
      throw new Error(
        `Escena ${row.scene_order} inválida: start_ms (${row.start_ms}) y end_ms (${row.end_ms}) deben cumplir end_ms > start_ms.`
      );
    }
  }

  const { error: deleteError } = await supabase
    .from("scenes")
    .delete()
    .eq("project_id", projectId);
  if (deleteError) throw new Error(deleteError.message);

  let { data, error: insertError } = await supabase
    .from("scenes")
    .insert(rows)
    .select("*")
    .order("scene_order", { ascending: true });

  if (insertError && /check constraint/i.test(insertError.message)) {
    const camMap = {
      handheld: "shake_suave",
      whip_pan: "pan_right",
      rack_focus: "zoom_in",
      dolly_out: "zoom_out",
      orbit_drift: "pan_left",
      push_in_lento: "zoom_in",
      shake_suave: "zoom_in",
      dolly_track: "pan_right",
      orbit_hero: "pan_left",
      crane_up: "zoom_in",
      crane_down: "zoom_out",
      dolly_in: "zoom_in",
      tracking: "pan_right",
      tilt_up: "zoom_in",
      tilt_down: "zoom_out",
    };
    const fxMap = {
      film_grain: "none",
      bloom: "spotlight",
      rain: "floating_particles",
      electricity: "speed_lines",
      snowfall: "floating_particles",
      snow_sparks: "speed_lines",
    };
    console.warn(
      "[db_helper] Constraint 4.0 pendiente en Supabase DB — aplicando fallback de enum solo para registro en tabla (aplica supabase/migrations/20261225_platform_4_0_constraints.sql)."
    );
    const compatRows = rows.map((r) => ({
      ...r,
      camera_motion: camMap[r.camera_motion] || r.camera_motion,
      effect_id: fxMap[r.effect_id] || r.effect_id,
    }));
    ({ data, error: insertError } = await supabase
      .from("scenes")
      .insert(compatRows)
      .select("*")
      .order("scene_order", { ascending: true }));
  }

  if (insertError) throw new Error(insertError.message);
  printJson(data ?? []);
}

async function cmdUpdateScene(flags) {
  const supabase = getClient();
  if (typeof flags.file !== "string") {
    throw new Error("update-scene requiere --file <patch.json>.");
  }
  const patch = readJsonFile(flags.file);
  delete patch.id;
  delete patch.project_id;

  let query;
  if (typeof flags["scene-id"] === "string") {
    query = supabase
      .from("scenes")
      .update(patch)
      .eq("id", flags["scene-id"]);
  } else if (
    typeof flags.slug === "string" &&
    typeof flags["scene-order"] === "string"
  ) {
    const projectId = await resolveProjectId(supabase, flags);
    const sceneOrder = Number(flags["scene-order"]);
    if (!Number.isInteger(sceneOrder)) {
      throw new Error("--scene-order debe ser un número entero.");
    }
    query = supabase
      .from("scenes")
      .update(patch)
      .eq("project_id", projectId)
      .eq("scene_order", sceneOrder);
  } else {
    throw new Error(
      "update-scene requiere --scene-id o bien (--slug y --scene-order)."
    );
  }

  const { data, error } = await query.select("*").single();
  if (error) throw new Error(error.message);
  printJson(data);
}

async function cmdGetNotes(flags) {
  const supabase = getClient();
  const projectId = await resolveProjectId(supabase, flags);

  let query = supabase
    .from("review_notes")
    .select("*")
    .eq("project_id", projectId)
    .order("created_at", { ascending: true });

  if (flags["pending-only"]) {
    query = query.eq("resolved", false);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  printJson(data ?? []);
}

async function cmdAddNote(flags) {
  const supabase = getClient();
  if (typeof flags.note !== "string" || !flags.note.trim()) {
    throw new Error("add-note requiere --note <texto>.");
  }
  const projectId = await resolveProjectId(supabase, flags);
  const sceneOrder =
    typeof flags["scene-order"] === "string"
      ? Number(flags["scene-order"])
      : null;

  if (sceneOrder !== null && !Number.isInteger(sceneOrder)) {
    throw new Error("--scene-order debe ser un número entero.");
  }

  const { data, error } = await supabase
    .from("review_notes")
    .insert({
      project_id: projectId,
      scene_order: sceneOrder,
      note: flags.note.trim(),
    })
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  printJson(data);
}

async function cmdResolveNotes(flags) {
  const supabase = getClient();
  const projectId = await resolveProjectId(supabase, flags);

  let query = supabase
    .from("review_notes")
    .update({ resolved: true })
    .eq("project_id", projectId)
    .eq("resolved", false);

  if (typeof flags["note-id"] === "string") {
    query = query.eq("id", flags["note-id"]);
  }

  const { data, error } = await query.select("*");
  if (error) throw new Error(error.message);
  printJson(data ?? []);
}

async function main() {
  const [, , command, ...rest] = process.argv;
  if (!command || command === "help" || command === "--help" || command === "-h") {
    printHelp();
    return;
  }

  const flags = parseFlags(rest);
  switch (command) {
    case "upsert-project":
      await cmdUpsertProject(flags);
      break;
    case "get-project":
      await cmdGetProject(flags);
      break;
    case "list-projects":
      await cmdListProjects(flags);
      break;
    case "update-status":
      await cmdUpdateStatus(flags);
      break;
    case "replace-scenes":
      await cmdReplaceScenes(flags);
      break;
    case "update-scene":
      await cmdUpdateScene(flags);
      break;
    case "get-notes":
      await cmdGetNotes(flags);
      break;
    case "add-note":
      await cmdAddNote(flags);
      break;
    case "resolve-notes":
      await cmdResolveNotes(flags);
      break;
    default:
      throw new Error(`Comando desconocido '${command}'. Usa 'help' para ver opciones.`);
  }
}

main().catch((error) => {
  console.error(`Error: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
