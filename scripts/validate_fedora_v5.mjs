#!/usr/bin/env node
/**
 * IAvideoPlataform V5 — Validación Reproducible de Fedora 44 / 8 GB RAM y Smoke de 5 Motores.
 * - Modo por defecto (sin --render): telemetría real del SO + doctor + inicialización controlada
 *   y carga de recursos de los 5 motores secuencialmente (NO lanza renders pesados).
 * - Con `--render`: renderiza secuencialmente en `public/proyectos/stab-faro-v5-fedora-<motor>/`
 *   con `--concurrency 1 --gl swiftshader --crf 24` y guarda abortos OOM si `< 900 MB` libres.
 * Costo: $0.00 · 100% local.
 */

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { runDoctor } from "./doctor.mjs";
import { cleanupStaleRemotionTemp, evaluateRenderResourceSafety, getHostResources } from "./resourceGuard.mjs";
import { resolveVisualLane } from "../src/lib/visualStyleRouter.mjs";
import { forgeIllustratedPackForProject } from "../src/lib/illustrated/illustratedAssetForge.mjs";
import { selectCard25DWorldsForTopic } from "../src/lib/stylePacks/cards25dWorldForge.mjs";
import { planProgressiveTransformation } from "../src/lib/progressive/progressiveDirector.mjs";
import { generateWorldSpec } from "../src/lib/world/worldGenerator.mjs";
import { checkMotion3DEnvironment } from "./motion3dBridge.mjs";

const FARO_SCRIPT =
  "Una sola lámpara guía barcos a 40 kilómetros en tormenta. " +
  "Sin espejos gigantes, la luz normal se pierde en la niebla. " +
  "En 1822, Fresnel cortó un lente grueso en anillos escalonados. " +
  "Cada anillo de vidrio desvía los rayos hacia un haz paralelo. " +
  "Ese truco concentró el brillo cuatro veces más lejos sobre el mar. " +
  "Hoy esa misma geometría sigue salvando barcos cada noche.";

function readLinuxOsRelease() {
  if (process.platform !== "linux" || !fs.existsSync("/etc/os-release")) return null;
  const raw = fs.readFileSync("/etc/os-release", "utf8");
  const get = (k) => (raw.match(new RegExp(`^${k}=["']?([^"'\\n]+)["']?`, "m")) || [])[1] || null;
  return { name: get("PRETTY_NAME") || get("NAME"), versionId: get("VERSION_ID"), id: get("ID") };
}

function readLinuxThermals() {
  if (process.platform !== "linux" || !fs.existsSync("/sys/class/thermal")) return [];
  const zones = [];
  try {
    for (const d of fs.readdirSync("/sys/class/thermal")) {
      if (!d.startsWith("thermal_zone")) continue;
      const tPath = path.join("/sys/class/thermal", d, "temp");
      if (fs.existsSync(tPath)) {
        const mc = Number(fs.readFileSync(tPath, "utf8").trim());
        if (Number.isFinite(mc) && mc > 0) zones.push({ zone: d, tempC: Number((mc / 1000).toFixed(1)) });
      }
    }
  } catch {
    return [];
  }
  return zones;
}

function detectOrphanMediaProcesses() {
  if (process.platform === "linux") {
    const r = spawnSync("pgrep", ["-af", "chromium|chrome|ffmpeg"], { encoding: "utf8" });
    if (r.status !== 0 || !r.stdout.trim()) return [];
    return r.stdout.trim().split(/\r?\n/).filter(Boolean);
  }
  return [];
}

function initEngineSmoke(engineId) {
  const t0 = Date.now();
  try {
    if (engineId === "illustrated_25d") {
      const lane = resolveVisualLane({ renderLane: "illustrated_25d" });
      const tmpLib = fs.mkdtempSync(path.join(os.tmpdir(), "iav-v5-smoke-ill-"));
      try {
        const pack = forgeIllustratedPackForProject({
          slug: "v5-smoke-ill25d",
          topic: "El faro de lente Fresnel",
          scriptText: FARO_SCRIPT,
          genre: "misterio",
          libraryRoot: tmpLib,
        });
        return { engineId, lane, initOk: pack.worldBlueprint.theme === "coastal_lighthouse_cliff", detail: `world=${pack.worldBlueprint.id}`, ms: Date.now() - t0 };
      } finally {
        fs.rmSync(tmpLib, { recursive: true, force: true });
      }
    }
    if (engineId === "illustrated_25d_cards") {
      const lane = resolveVisualLane({ renderLane: "illustrated_25d_cards" });
      const worlds = selectCard25DWorldsForTopic("El faro de lente Fresnel", FARO_SCRIPT);
      return { engineId, lane, initOk: worlds.length === 3, detail: `worlds=${worlds.join(",")}`, ms: Date.now() - t0 };
    }
    if (engineId === "progressive_3d") {
      const lane = resolveVisualLane({ formatMode: "PROGRESSIVE_TRANSFORMATION" });
      const plan = planProgressiveTransformation({ topic: "El faro de lente Fresnel", scriptText: FARO_SCRIPT });
      return { engineId, lane, initOk: plan.stageSpecs.length === 7, detail: `hash=${plan.sceneIdentityHash.slice(0, 12)}, moment=${plan.lockedScene.narrativeMoment}`, ms: Date.now() - t0 };
    }
    if (engineId === "clean_3d") {
      const lane = resolveVisualLane({ renderLane: "clean_3d" });
      const ocean = generateWorldSpec({ archetype: "ocean", topic: "El faro de lente Fresnel" });
      const hasLh = ocean.structures.some((s) => s.kind === "ocean_lighthouse_pier");
      return { engineId, lane, initOk: hasLh, detail: `archetype=ocean, lighthouse=${hasLh}`, ms: Date.now() - t0 };
    }
    if (engineId === "motion_3d_studio") {
      const lane = resolveVisualLane({ renderEngine: "motion_3d_studio" });
      const env = checkMotion3DEnvironment();
      return { engineId, lane, initOk: env.ready, detail: `status=${env.status}, manifestVerified=${env.manifestVerified}`, ms: Date.now() - t0 };
    }
    return { engineId, initOk: false, detail: "Motor desconocido", ms: Date.now() - t0 };
  } catch (err) {
    return { engineId, initOk: false, detail: String(err?.message || err), ms: Date.now() - t0 };
  }
}

const doRender = process.argv.includes("--render");
const isFedora = Boolean(readLinuxOsRelease()?.id?.toLowerCase().includes("fedora"));
const host = getHostResources(process.cwd());
const safety = evaluateRenderResourceSafety({
  totalRamGb: host.totalRamGb,
  freeRamMb: host.freeRamMb,
  freeDiskGb: host.freeDiskGb,
});
const doctor = runDoctor();
const tempCleanup = cleanupStaleRemotionTemp({ maxAgeHours: 24 });
const engines = ["illustrated_25d", "illustrated_25d_cards", "progressive_3d", "clean_3d", "motion_3d_studio"];
const smokeResults = engines.map(initEngineSmoke);
const renderResults = [];

if (doRender && safety.canRender) {
  for (const eng of engines) {
    const nowHost = getHostResources(process.cwd());
    const nowSafety = evaluateRenderResourceSafety({
      totalRamGb: nowHost.totalRamGb,
      freeRamMb: nowHost.freeRamMb,
      freeDiskGb: nowHost.freeDiskGb,
    });
    if (!nowSafety.canRender) {
      renderResults.push({ engineId: eng, rendered: false, abortedReason: nowSafety.blockers.join("; ") });
      break;
    }
    const slug = `stab-faro-v5-fedora-${eng.replace(/[^a-z0-9]/g, "")}`;
    const dst = path.join(process.cwd(), "public", "proyectos", slug);
    fs.mkdirSync(dst, { recursive: true });
    fs.writeFileSync(path.join(dst, "script.txt"), FARO_SCRIPT, "utf8");
    fs.writeFileSync(
      path.join(dst, "video_config.json"),
      JSON.stringify({ slug, title: `V5 Fedora ${eng}`, topic: "El faro de lente Fresnel", genre: "ciencia", format: "short", aspectRatio: "9:16", renderEngine: eng }, null, 2),
      "utf8"
    );
    const proc = spawnSync(
      process.execPath,
      ["scripts/factory_pipeline.mjs", "--slug", slug, "--clean", "--gl", "swiftshader", "--crf", "24", "--concurrency", "1"],
      { stdio: "inherit", cwd: process.cwd() }
    );
    renderResults.push({ engineId: eng, slug, rendered: proc.status === 0, exitCode: proc.status });
  }
}

const report = {
  version: "fedora-v5-validation",
  checkedAt: new Date().toISOString(),
  isFedoraHardware: isFedora,
  osRelease: readLinuxOsRelease(),
  kernel: os.release(),
  host,
  thermals: readLinuxThermals(),
  resourceSafety: safety,
  tempCleanup,
  doctorOverall: doctor.overallStatus,
  smokeResults,
  renderExecuted: doRender && safety.canRender,
  renderResults,
  orphanProcesses: detectOrphanMediaProcesses(),
};

const outPath = path.resolve(process.cwd(), "docs", isFedora ? "fedora_v5_runtime_report.json" : "v5_local_preflight_report.json");
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(report, null, 2), "utf8");
console.log(JSON.stringify(report, null, 2));
