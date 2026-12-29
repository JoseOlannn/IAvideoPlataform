#!/usr/bin/env node
/**
 * IAvideoPlataform 7.0 — Runner reproducible de las 5 producciones reales de validación (1080×1920 @ 30 fps, $0.00).
 * NO realiza git commit, git push, sync a Supabase ni deploy en Vercel.
 *
 * Videos:
 * 1. val-v7-historia-castillo      (Histórica / medieval_castle)
 * 2. val-v7-suspenso-hospital      (Suspenso / urban_modern)
 * 3. val-v7-educativo-fabrica-chips (Educativa / modern_lab)
 * 4. val-v7-comedia-cocina         (Comedia / comedy_suburban)
 * 5. val-v7-scifi-estacion-europa  (Ciencia ficción / sci_fi_future)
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
    slug: "val-v7-historia-castillo",
    title: "Cómo resistía un castillo medieval un asedio de 6 meses",
    topic: "Cómo resistía un castillo medieval un asedio de seis meses",
    genre: "historia",
    voiceId: "es-MX-JorgeNeural",
    voiceRate: "+8%",
    ambientBed: "bosque",
    tags: ["historia", "castillos", "medieval"],
    script:
      "Un castillo medieval no resistía por el grosor de sus muros. Resistía por el agua escondida bajo la montaña. Durante 6 meses de asedio, los canteros reparaban cada grieta con mazos y cinceles sin descanso. En la aldea vecina, los cronistas ocultaban sacos de grano antes de cerrar la gran puerta. Cuando el invierno llegaba, el hambre derrotaba primero a quien atacaba afuera. ¿Habrías aguantado medio año encerrado en una torre de piedra?",
  },
  {
    slug: "val-v7-suspenso-hospital",
    title: "El piso cuatro del hospital que no figura en los planos",
    topic: "El piso cuatro del hospital que no figura en los planos",
    genre: "misterio",
    voiceId: "es-MX-DaliaNeural",
    voiceRate: "+6%",
    ambientBed: "hospital",
    tags: ["misterio", "suspenso", "hospital"],
    script:
      "A las 3 de la madrugada, la inspectora Vera descubrió un ascensor con un botón borrado. El plano oficial del hospital solo marca tres pisos, pero los cables siguen subiendo. En la calle vacía, el vigilante Cruz le entrega una llave vieja que nadie reclama. Al abrir la puerta metálica, su linterna ilumina un cuarto lleno de camas intactas y un reloj detenido. Quien borró ese piso no quería ocultarlo del público. ¿Te atreverías a bajar por las escaleras?",
  },
  {
    slug: "val-v7-educativo-fabrica-chips",
    title: "Cómo un grano de arena se transforma en un microchip",
    topic: "Cómo un grano de arena se transforma en un microchip",
    genre: "educacion",
    voiceId: "es-ES-AlvaroNeural",
    voiceRate: "+8%",
    ambientBed: "laboratorio",
    tags: ["educacion", "tecnologia", "microchip"],
    script:
      "Tu teléfono piensa gracias a simple arena del desierto purificada al extremo. En la fábrica, ese silicio se funde en cilindros perfectos y se corta en discos más finos que una moneda. Luego un haz de luz dibuja millones de circuitos invisibles en el laboratorio. La profesora Nora y Lucas revisan en la consola que una sola mota de polvo arruinaría toda la pieza. Así un puñado de arena termina guiando satélites enteros. ¿Imaginabas que algo tan común tuviera ese poder?",
  },
  {
    slug: "val-v7-comedia-cocina",
    title: "El chef que confundió la sal con levadura en la final",
    topic: "El chef que confundió la sal con levadura en plena final",
    genre: "comedia",
    voiceId: "es-US-AlonsoNeural",
    voiceRate: "+10%",
    ambientBed: "ciudad",
    tags: ["comedia", "cocina", "humor"],
    script:
      "En plena final de cocina, el chef Pepe agarró el frasco equivocado sin mirar la etiqueta. En lugar de sal, echó tres cucharadas gigantes de levadura dentro de la sartén. Mientras la jueza Lola sorbía su café confiada, la masa empezó a crecer como un globo loco. Pepe corrió por toda la casa tratando de atrapar el pan que ya tocaba el techo. Cuando por fin explotó en espuma blanca, la ciudad entera soltó la carcajada. ¿Qué fue lo peor que se te quemó cocinando?",
  },
  {
    slug: "val-v7-scifi-estacion-europa",
    title: "La señal imposible bajo el hielo de la luna Europa",
    topic: "La señal imposible bajo el hielo de la luna Europa",
    genre: "scifi",
    voiceId: "es-AR-ElenaNeural",
    voiceRate: "+8%",
    ambientBed: "espacio",
    tags: ["scifi", "espacio", "europa"],
    script:
      "A 600 millones de kilómetros, la comandante Aria captó un pulso exacto bajo la corteza helada de Europa. No era ruido solar ni un fallo de la estación futurista. En el laboratorio criogénico, el técnico Kael ajustó la consola y proyectó un mapa del océano oculto. Cada 40 segundos, la señal respondía exactamente con el doble de intensidad. Orión calculó que no provenía de ninguna roca muerta en el espacio. ¿Responderías el mensaje o apagarías el transmisor?",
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
    // Limpiar scenes.json antiguo solo si se pasa --clean
    if (process.argv.includes("--clean")) {
      for (const f of ["scenes.json", "pipeline_state.json", "final.mp4"]) {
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
          voiceId: spec.voiceId,
          voiceRate: spec.voiceRate,
          ambientBed: spec.ambientBed,
          subtitleStyle: "viral_yellow",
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
      ],
      `Pipeline 7.0: ${spec.slug}`
    );
  }

  // Calcular resumen real y diversidad inter-video de los 5 proyectos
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
    const audio = readJson("audio_report.json");
    const perf = readJson("performance_metrics.json");
    const costs = readJson("production_costs.json");

    diversityInputs.push({ slug: spec.slug, genre: spec.genre, scenes });
    summaryRows.push({
      slug: spec.slug,
      genre: spec.genre,
      sceneCount: scenes.length,
      backgrounds: [...new Set(scenes.map((s) => s.background_id))],
      cameras: [...new Set(scenes.map((s) => s.camera_motion))],
      cast: [...new Set(scenes.flatMap((s) => (s.characters_json || []).map((c) => c.id)))],
      videoPassed: qc?.passed ?? null,
      videoScore: qc?.overallScore ?? null,
      nvPassed: nv?.passed ?? null,
      nvScore: nv?.score ?? null,
      dimensions: nv?.dimensions ?? null,
      audioPassed: audio?.passed ?? null,
      audioLufs: audio?.loudnessLufs ?? audio?.integratedLufs ?? null,
      musicFamily: audio?.musicFamily ?? null,
      renderDurationSec: perf ? Number((perf.renderDurationMs / 1000).toFixed(1)) : null,
      mp4Mb: perf ? Number((perf.mp4Bytes / (1024 * 1024)).toFixed(2)) : null,
      costUsd: costs?.totalUsd ?? 0,
    });
  }

  const interVideoDiversity = compareVideosDiversity(diversityInputs);
  const out = {
    version: "v7-validation-summary",
    generatedAt: new Date().toISOString(),
    videos: summaryRows,
    interVideoDiversity,
    totalCostUsd: summaryRows.reduce((a, r) => a + Number(r.costUsd || 0), 0),
  };
  fs.writeFileSync(path.join(PROJECTS_ROOT, "v7_validation_summary.json"), JSON.stringify(out, null, 2), "utf8");
  console.log("\n✅ Resumen guardado en public/proyectos/v7_validation_summary.json");
}

main();
