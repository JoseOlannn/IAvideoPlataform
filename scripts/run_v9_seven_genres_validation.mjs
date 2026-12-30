#!/usr/bin/env node
/**
 * IAvideoPlataform 9.0 — Runner reproducible de los 7 videos reales de validación
 * (1080×1920 @ 30 fps, costo real $0.00, 100% local).
 * NO realiza git commit, git push, sync a Supabase ni deploy en Vercel.
 *
 * 7 géneros y 7 aperturas distintas:
 *   1. val-v9-historia-misterio        (Historia — outcome_hook)
 *   2. val-v9-suspenso-hospital        (Suspenso — mystery_hook)
 *   3. val-v9-educativo-fabrica-chips  (Educativo — curiosity_hook)
 *   4. val-v9-comedia-cocina           (Comedia — action_hook)
 *   5. val-v9-scifi-estacion-espacial  (Ciencia ficción — shock_hook)
 *   6. val-v9-curiosidades-dato        (Curiosidades — contradiction_hook)
 *   7. val-v9-emocional-giro           (Narrativa emocional — emotional_hook)
 */

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { compareVideosDiversity } from "../src/lib/creative/antiRepetition.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, "..");
const PROJECTS_ROOT = path.join(PROJECT_ROOT, "public", "proyectos");

const VALIDATION_SPECS = [
  {
    slug: "val-v9-historia-misterio",
    title: "Por qué un castillo medieval resistió 6 meses sin agua visible",
    topic: "Castillo medieval que resistió 6 meses de asedio sin agua visible",
    genre: "historia",
    preferredHookStrategy: "outcome_hook",
    voiceId: "es-MX-JorgeNeural",
    voiceRate: "+8%",
    ambientBed: "bosque",
    tags: ["historia", "castillos", "misterio"],
    script:
      "Este castillo medieval resistió 6 meses de asedio sin una sola fuente de agua visible. El ejército invasor creyó que la torre caería de sed en pocos días. Pero bajo la montaña los canteros habían tallado una cisterna oculta con mazos y cinceles. Cada noche la cronista Beatriz medía las reservas mientras el invierno golpeaba afuera. Cuando por fin se acabó la comida del enemigo, el agua secreta ya había salvado la fortaleza. ¿Habrías soportado medio año encerrado bajo tierra?",
  },
  {
    slug: "val-v9-suspenso-hospital",
    title: "El piso cuatro del hospital abandonado que no existe en los planos",
    topic: "El piso cuatro del hospital abandonado que no figura en los planos",
    genre: "misterio",
    preferredHookStrategy: "mystery_hook",
    voiceId: "es-MX-DaliaNeural",
    voiceRate: "+6%",
    ambientBed: "hospital",
    tags: ["suspenso", "misterio", "hospital"],
    script:
      "El piso cuatro del hospital abandonado no existe en los planos oficiales. A las 3 de la madrugada la inspectora Vera descubrió un ascensor con el botón borrado. En la calle fría el vigilante Cruz le entregó una llave vieja que nadie reclama. Al abrir la puerta metálica, su linterna iluminó camas intactas y un reloj detenido. El miedo la congeló al descubrir su propio nombre escrito en la pizarra. Quien borró ese piso no quería ocultarlo del público. ¿Te atreverías a bajar por las escaleras?",
  },
  {
    slug: "val-v9-educativo-fabrica-chips",
    title: "Cómo un grano de arena hace pensar a tu teléfono",
    topic: "Cómo una fábrica convierte arena en microchips",
    genre: "educacion",
    preferredHookStrategy: "curiosity_hook",
    voiceId: "es-ES-AlvaroNeural",
    voiceRate: "+8%",
    ambientBed: "laboratorio",
    tags: ["educacion", "tecnologia", "microchips"],
    script:
      "¿Cómo un simple grano de arena logra hacer pensar a tu teléfono? En el desierto parece polvo común, pero es silicio casi puro. En la fábrica se funde a más de 1,400 grados y se corta en discos más finos que una moneda. Luego un haz de luz dibuja millones de circuitos invisibles dentro del laboratorio. La profesora Nora y Lucas descubren que una sola mota de polvo arruinaría toda la pieza. Así un puñado de arena termina guiando satélites enteros. ¿Imaginabas que algo tan simple tuviera ese poder?",
  },
  {
    slug: "val-v9-comedia-cocina",
    title: "La masa explotó hasta el techo en plena final de cocina",
    topic: "Situación inesperada con levadura en una cocina",
    genre: "comedia",
    preferredHookStrategy: "action_hook",
    voiceId: "es-US-AlonsoNeural",
    voiceRate: "+10%",
    ambientBed: "ciudad",
    tags: ["comedia", "cocina", "humor"],
    script:
      "¡La masa explotó hasta el techo en plena final de cocina! El chef Pepe confundió el frasco de sal con tres cucharadas gigantes de levadura. Mientras la jueza Lola sorbía su café confiada, la sartén empezó a crecer como un globo loco. Pepe corrió por toda la casa esquivando la explosión de espuma blanca. Cuando el jurado se agachó de golpe, el pastel terminó adornando la lámpara del comedor. Todos soltaron la carcajada y le dieron el premio al desastre más creativo. ¿Qué fue lo peor que te pasó cocinando?",
  },
  {
    slug: "val-v9-scifi-estacion-espacial",
    title: "La estación espacial recibió una respuesta imposible",
    topic: "Descubrimiento en una estación espacial bajo hielo de Europa",
    genre: "scifi",
    preferredHookStrategy: "shock_hook",
    voiceId: "es-AR-ElenaNeural",
    voiceRate: "+8%",
    ambientBed: "espacio",
    tags: ["scifi", "espacio", "europa"],
    script:
      "A 600 millones de kilómetros, la estación espacial recibió una respuesta imposible. La comandante Aria detectó un pulso exacto que no venía de ninguna estrella. En el laboratorio criogénico, el técnico Kael proyectó el mapa del océano oculto bajo Europa. Cada 40 segundos la señal devolvía exactamente el doble de intensidad. Justo antes del apagón total, Orión descubrió un patrón matemático oculto en la frecuencia. No era ruido solar ni una roca muerta en el espacio. ¿Responderías el mensaje o apagarías el transmisor?",
  },
  {
    slug: "val-v9-curiosidades-dato",
    title: "Tu cuerpo brilla de verdad cada noche",
    topic: "Bioluminiscencia humana invisible a simple vista",
    genre: "curiosidades",
    preferredHookStrategy: "contradiction_hook",
    voiceId: "es-CO-GonzaloNeural",
    voiceRate: "+8%",
    ambientBed: "laboratorio",
    tags: ["curiosidades", "ciencia", "cuerpo"],
    script:
      "No estás a oscuras: tu cuerpo brilla de verdad cada noche, pero tus ojos son incapaces de verlo. En un laboratorio totalmente oscuro, cámaras ultrasensibles registraron una luz real saliendo de la piel humana. Esa luz es mil veces más débil de lo que nuestra vista alcanza a detectar. La doctora Iris y Alex descubren que el brillo sube por la tarde cuando el metabolismo trabaja más rápido. Hasta tu rostro emite pequeñas ondas luminosas como una luciérnaga invisible. ¿Te imaginabas que brillabas en plena oscuridad?",
  },
  {
    slug: "val-v9-emocional-giro",
    title: "El relojero que reparó el mismo reloj durante veinte años",
    topic: "Historia emocional de un relojero con giro final",
    genre: "emocional",
    preferredHookStrategy: "emotional_hook",
    voiceId: "es-ES-ElviraNeural",
    voiceRate: "+3%",
    ambientBed: "ciudad",
    tags: ["emocional", "historia", "girofinal"],
    script:
      "Durante veinte años, el viejo relojero reparó cada noche el mismo reloj roto que nadie venía a recoger. En la casa silenciosa guardaba la promesa de devolverlo en perfecto estado. Cada tarde miraba la calle con tristeza esperando reconocer unos pasos conocidos. Una noche lluviosa, Clara tocó la puerta con una carta vieja entre las manos. Al escuchar el tic-tac exacto, ambos descubrieron que era el reloj que su padre dejó antes de partir. El viejo Mateo no solo arreglaba engranajes: estaba guardando un recuerdo vivo. ¿Qué objeto guarda tu historia más querida?",
  },
];

function runCmd(cmd, args, label) {
  console.log(`\n=== ${label} ===`);
  const res = spawnSync(cmd, args, {
    cwd: PROJECT_ROOT,
    stdio: "inherit",
    windowsHide: true,
  });
  if (res.status !== 0) {
    throw new Error(`${label} failed (exit ${res.status})`);
  }
}

function main() {
  const onlyArg = process.argv.find((a) => a.startsWith("--only="));
  const onlyList = onlyArg ? new Set(onlyArg.slice(7).split(",").map((s) => s.trim())) : null;
  const targets = onlyList ? VALIDATION_SPECS.filter((s) => onlyList.has(s.slug)) : VALIDATION_SPECS;

  for (const spec of targets) {
    const dir = path.join(PROJECTS_ROOT, spec.slug);
    fs.mkdirSync(dir, { recursive: true });
    if (process.argv.includes("--clean")) {
      for (const f of [
        "scenes.json",
        "pipeline_state.json",
        "final.mp4",
        "script_analysis.json",
        "storytelling_arc.json",
        "retention_pacing_report.json",
        "retention_qc_report.json",
      ]) {
        const fp = path.join(dir, f);
        if (fs.existsSync(fp)) fs.unlinkSync(fp);
      }
    }
    fs.writeFileSync(path.join(dir, "script.txt"), spec.script, "utf8");
    fs.writeFileSync(
      path.join(dir, "video_config.json"),
      JSON.stringify(
        {
          slug: spec.slug,
          title: spec.title,
          topic: spec.topic,
          format: "short",
          aspectRatio: "9:16",
          genre: spec.genre,
          musicMood: spec.genre,
          preferredHookStrategy: spec.preferredHookStrategy,
          voiceId: spec.voiceId,
          voiceRate: spec.voiceRate,
          ambientBed: spec.ambientBed,
          subtitleStyle: spec.genre === "curiosidades" ? "viral_yellow" : "clean_storytelling",
          visualStyle: "3d-animation",
          maxBudgetUsd: 0,
          tags: spec.tags,
        },
        null,
        2
      ),
      "utf8"
    );

    runCmd(
      "node",
      [
        "scripts/factory_pipeline.mjs",
        "--slug",
        spec.slug,
        "--gl",
        "angle",
        "--crf",
        "24",
        "--concurrency",
        "2",
        ...(process.argv.includes("--force") ? ["--force"] : []),
      ],
      `Pipeline 9.0: ${spec.slug} (${spec.preferredHookStrategy})`
    );
  }

  const summaryRows = [];
  const diversityInputs = [];
  for (const spec of VALIDATION_SPECS) {
    const dir = path.join(PROJECTS_ROOT, spec.slug);
    const readJson = (f) => {
      const p = path.join(dir, f);
      return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, "utf8")) : null;
    };
    const scenes = readJson("scenes.json") || [];
    const nv = readJson("narrative_visual_qc.json");
    const qc = readJson("qc_report.json");
    const ret = readJson("retention_qc_report.json");
    const audio = readJson("audio_report.json");
    const perf = readJson("performance_metrics.json");
    const costs = readJson("production_costs.json");
    const pacing = readJson("retention_pacing_report.json");

    diversityInputs.push({ slug: spec.slug, genre: spec.genre, scenes });
    summaryRows.push({
      slug: spec.slug,
      genre: spec.genre,
      hookStrategy: ret?.hookStrategy ?? spec.preferredHookStrategy,
      hookBanner: scenes[0]?.banner_text ?? null,
      first5sBeatCount: pacing?.first5sBeatCount ?? scenes.filter((s) => Number(s.start_ms || 0) < 5000).length,
      sceneCount: scenes.length,
      avgSceneSec: pacing?.avgSceneSec ?? null,
      backgrounds: [...new Set(scenes.map((s) => s.background_id))],
      cameras: [...new Set(scenes.map((s) => s.camera_motion))],
      cast: [...new Set(scenes.flatMap((s) => (s.characters_json || []).map((c) => c.id)))],
      videoPassed: qc?.passed ?? null,
      videoScore: qc?.overallScore ?? null,
      nvPassed: nv?.passed ?? null,
      nvScore: nv?.score ?? null,
      retentionPassed: ret?.passed ?? null,
      retentionChecksPassed: ret?.checksPassed ?? null,
      retentionEstimatedScore: ret?.estimatedMetrics?.estimatedOverallRetentionScore ?? null,
      retentionMetricsIsEstimate: ret?.estimatedMetrics?.isEstimate ?? true,
      realPlatformMetrics: ret?.realPlatformMetrics ?? { isEstimate: false, tiktok: null, youtubeShorts: null, instagramReels: null },
      audioPassed: audio?.passed ?? null,
      audioLufs: audio?.loudnessLufs ?? audio?.integratedLufs ?? null,
      musicFamily: audio?.musicFamily ?? null,
      renderDurationSec: perf ? Number((perf.renderDurationMs / 1000).toFixed(1)) : null,
      mp4Mb: perf ? Number((perf.mp4Bytes / (1024 * 1024)).toFixed(2)) : null,
      costUsd: costs?.totalUsd ?? 0,
    });
  }

  const interVideoDiversity = compareVideosDiversity(diversityInputs);
  const distinctHooks = new Set(summaryRows.map((r) => r.hookStrategy));
  const out = {
    version: "v9-validation-summary",
    generatedAt: new Date().toISOString(),
    distinctHookStrategiesCount: distinctHooks.size,
    metricsDisclaimer:
      "retentionEstimatedScore es una estimación heurística local (isEstimate: true). realPlatformMetrics permanece en null hasta conectar métricas reales de TikTok, YouTube Shorts o Instagram Reels.",
    videos: summaryRows,
    interVideoDiversity,
    totalCostUsd: Number(summaryRows.reduce((acc, r) => acc + Number(r.costUsd || 0), 0).toFixed(4)),
  };
  const outPath = path.join(PROJECTS_ROOT, "v9_validation_summary.json");
  fs.writeFileSync(outPath, JSON.stringify(out, null, 2), "utf8");
  console.log(`\n✅ Resumen guardado en ${outPath}`);
  console.log(`🎯 Estrategias de hook distintas: ${distinctHooks.size}/7`);
  console.log(`💰 Costo real total: $${out.totalCostUsd.toFixed(2)}`);
}

main();
