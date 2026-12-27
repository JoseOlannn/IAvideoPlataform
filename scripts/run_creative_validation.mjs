#!/usr/bin/env node
/**
 * Validación real del Creative Evolution Engine:
 * Genera 3 videos completos compartiendo una misma StoryMemory:
 *   1. Historia científica (`ce-ciencia-prisma-cuantico`)
 *   2. Historia de aventura (`ce-aventura-templo-nubes`)
 *   3. Historia educativa (`ce-educativa-maquina-palancas`)
 * Renderiza sus MP4 reales, ejecuta QC de animación y crea `creative_3videos_comparison.png`.
 */

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { compareVideosDiversity } from "../src/lib/creative/antiRepetition.mjs";
import { buildCreativePlan } from "../src/lib/creative/planner.mjs";
import { createStoryMemory } from "../src/lib/creative/storyMemory.mjs";

const ROOT = path.resolve(".");
const PROJECTS = path.join(ROOT, "public", "proyectos");

const VIDEO_SPECS = [
  {
    slug: "ce-ciencia-prisma-cuantico",
    title: "El experimento del prisma cuántico",
    genre: "science",
    subtitleStyle: "neon_cyan",
    musicMood: "science_doc",
    protagonist: { id: "dra_luz", outfit: "scientist", accessory: "glasses", age_stage: "adult", hair_style: "long" },
    script: `[MUSICA: curiosidad]
[BANNER: PRISMA CUÁNTICO]
Nuestra científica descubre un prisma capaz de separar partículas de luz.
Al enfocar el haz, los átomos comienzan a vibrar en órbita.
Observa el espectro que nunca había visto en el laboratorio.
Ajusta la bobina magnética y lanza un pulso de energía pura.
El destello ilumina todo el observatorio en colores nuevos.
Así un solo cristal reveló una puerta a la física moderna.`,
    events: [
      { text: "descubre prisma cuantico luz laboratorio", banner: "DESCUBRE EL PRISMA", sfx: "ui_pop" },
      { text: "examina atomo orbital energia vibrando", banner: "ÁTOMOS EN ÓRBITA", sfx: "whoosh" },
      { text: "observa espectro prisma luz colores", banner: "ESPECTRO CUÁNTICO", sfx: "electric_zap" },
      { text: "lanza pulso energia transformacion bobina", banner: "PULSO DE ENERGÍA", sfx: "impact" },
      { text: "explora observatorio estrella constelacion", banner: "NUEVA FÍSICA", sfx: "notificacion" },
    ],
  },
  {
    slug: "ce-aventura-templo-nubes",
    title: "El rescate en el templo de las nubes",
    genre: "adventure",
    subtitleStyle: "viral_yellow",
    musicMood: "energetic",
    protagonist: { id: "kai", outfit: "street", accessory: "hat", age_stage: "young", hair_style: "short" },
    script: `[MUSICA: epica]
[BANNER: TEMPLO EN LAS NUBES]
El explorador trepa por la ladera hacia el templo oculto entre nubes.
Un viento helado golpea el puente colgante mientras esquiva rocas.
Corre a toda velocidad por el pasillo antiguo antes del derrumbe.
¡Salta justo cuando aparece el dirigible de rescate en el cielo!
Con la brújula dorada en mano, logra aterrizar a salvo.
Una aventura donde cada segundo cambió el destino.`,
    events: [
      { text: "trepa escala templo nubes altura", banner: "TREPA AL TEMPLO", sfx: "whoosh" },
      { text: "esquiva desliza viento trampa puente", banner: "ESQUIVA EL DERRUMBE", sfx: "impact" },
      { text: "escapa corre urgente tormenta", banner: "CARRERA CONTRA EL TIEMPO", actionArcId: "escape_arc", sfx: "viento" },
      { text: "salta dirigible rescate nube cielo", banner: "SALTO AL DIRIGIBLE", continueFromPrev: true, actionArcId: "escape_arc", sfx: "impact" },
      { text: "rescate logra celebra brújula final", banner: "¡RESCATE COMPLETADO!", sfx: "notificacion" },
    ],
  },
  {
    slug: "ce-educativa-maquina-palancas",
    title: "Cómo una sola palanca mueve el mundo",
    genre: "educational",
    subtitleStyle: "editorial_clean",
    musicMood: "ambient",
    protagonist: { id: "profe_max", outfit: "casual", accessory: "glasses", age_stage: "adult", hair_style: "spiky" },
    script: `[MUSICA: calma]
[BANNER: EL PODER DE LA PALANCA]
Hoy construimos una palanca simple para mover un peso enorme.
El secreto está en el fulcro: el punto donde se apoya la barra.
Si aumentas la distancia, necesitas mucha menos fuerza física.
Combina esa palanca con engranajes y nace una máquina real.
Así la ingeniería multiplica lo que una persona puede lograr.
¿Qué mecanismo usas todos los días sin darte cuenta?`,
    events: [
      { text: "construye palanca maquina taller", banner: "CONSTRUYE LA PALANCA", sfx: "ui_pop" },
      { text: "equilibrio fulcro punto distancia peso", banner: "EL FULCRO CLAVE", sfx: "whoosh" },
      { text: "calcula fuerza distancia fisica", banner: "MENOS FUERZA", sfx: "ui_pop" },
      { text: "engranajes maquina construye diseña", banner: "ENGRANAJES EN ACCIÓN", sfx: "notificacion" },
      { text: "explica mundo celebra final", banner: "INGENIERÍA SIMPLE", sfx: "notificacion" },
    ],
  },
];

function run(cmd, args, label) {
  console.log(`\n▶ ${label}`);
  const res = spawnSync(cmd, args, {
    cwd: ROOT,
    stdio: "inherit",
    shell: process.platform === "win32" && cmd === "npx",
  });
  if (res.status !== 0) {
    throw new Error(`Fallo en '${label}' (exit ${res.status})`);
  }
}

function main() {
  const sharedMemory = createStoryMemory();
  const plans = [];

  for (const spec of VIDEO_SPECS) {
    const dir = path.join(PROJECTS, spec.slug);
    fs.mkdirSync(dir, { recursive: true });
    const scriptPath = path.join(dir, "script.txt");
    fs.writeFileSync(scriptPath, spec.script, "utf8");

    // 1. Voz real edge-tts
    run("python", ["scripts/generar_voz.py", "--slug", spec.slug, "--text-file", scriptPath, "--rate=+6%"], `${spec.slug}: voz edge-tts`);
    const ts = JSON.parse(fs.readFileSync(path.join(dir, "timestamps.json"), "utf8"));
    const durationMs = Number(ts.durationMs) || 18000;

    // 2. Plan creativo congelado usando StoryMemory compartida
    const plan = buildCreativePlan({
      slug: spec.slug,
      title: spec.title,
      genre: spec.genre,
      events: spec.events,
      durationMs,
      protagonist: spec.protagonist,
      sharedMemory,
      seed: spec.slug,
    });
    plans.push(plan);

    fs.writeFileSync(path.join(dir, "creative_plan.frozen.json"), JSON.stringify(plan, null, 2), "utf8");
    fs.writeFileSync(path.join(dir, "scenes.json"), JSON.stringify(plan.scenes, null, 2), "utf8");
    fs.writeFileSync(path.join(dir, "diversity_report.json"), JSON.stringify(plan.diversity, null, 2), "utf8");
    fs.writeFileSync(path.join(dir, "story_memory.json"), JSON.stringify(sharedMemory.toJSON(), null, 2), "utf8");

    // 3. Mezcla de audio profesional
    run("python", ["scripts/audio_engine.py", "--slug", spec.slug, "--music-mood", spec.musicMood, "--scenes-file", path.join(dir, "scenes.json")], `${spec.slug}: audio_engine`);

    // 4. Props de render Remotion
    const durationInFrames = Math.max(90, Math.ceil((durationMs / 1000) * 30));
    const renderProps = {
      scenes: plan.scenes,
      audioUrl: `/proyectos/${spec.slug}/audio_mix.mp3`,
      captions: ts.words ?? [],
      durationInFrames,
      aspectRatio: "9:16",
      subtitleStyle: spec.subtitleStyle,
    };
    const propsPath = path.join(dir, "_render_props.json");
    fs.writeFileSync(propsPath, JSON.stringify(renderProps, null, 2), "utf8");

    // 5. Render MP4 real
    run(
      "npx",
      [
        "remotion", "render", "src/remotion/index.ts", "MainVideo",
        path.join(dir, "final.mp4"),
        `--props=${propsPath}`,
        "--codec=h264", "--crf=24", "--pixel-format=yuv420p", "--concurrency=4",
      ],
      `${spec.slug}: render MP4 (${durationInFrames} frames)`
    );

    // 6. QC especializado de animación
    run("python", ["scripts/qc_animation.py", "--slug", spec.slug], `${spec.slug}: qc_animation.py`);
  }

  // 7. Métricas comparativas inter-video
  const cross = compareVideosDiversity(plans);
  const fullReport = {
    generatedAt: new Date().toISOString(),
    videos: plans.map((p) => ({
      slug: p.slug,
      genre: p.genre,
      planHash: p.planHash,
      overallCreativityScore: p.diversity.overallCreativityScore,
      metrics: p.diversity.metrics,
      violationsCount: p.diversity.violations.length,
    })),
    crossVideoDiversity: cross,
    sharedMemorySummary: sharedMemory.getSummary(),
  };
  fs.writeFileSync(path.join(PROJECTS, "creative_evolution_report.json"), JSON.stringify(fullReport, null, 2), "utf8");

  // 8. Rejilla comparativa visual 3 filas x 4 columnas con Python + PIL
  const pyGrid = `
from pathlib import Path
import sys
sys.path.insert(0, "scripts")
from qc_video import find_remotion_binary, extract_frame_rgb
from qc_animation import probe_duration
import tempfile, shutil
from PIL import Image, ImageDraw

ff = find_remotion_binary("ffmpeg")
fp = find_remotion_binary("ffprobe")
specs = [
  ("ce-ciencia-prisma-cuantico", "CIENCIA · PRISMA CUÁNTICO"),
  ("ce-aventura-templo-nubes", "AVENTURA · TEMPLO EN NUBES"),
  ("ce-educativa-maquina-palancas", "EDUCATIVA · PALANCA"),
]
tw, th, hdr = 270, 480, 40
canvas = Image.new("RGB", (tw * 4, (th + hdr) * 3), (8, 12, 24))
draw = ImageDraw.Draw(canvas)
tmp = tempfile.mkdtemp(prefix="ce_grid_")
try:
  for r, (slug, label) in enumerate(specs):
    mp4 = Path("public/proyectos") / slug / "final.mp4"
    dur = probe_duration(fp, mp4)
    y = r * (th + hdr)
    draw.rectangle([0, y, tw * 4, y + hdr], fill=(15, 23, 42))
    draw.text((14, y + 12), label, fill=(250, 204, 21))
    for c, frac in enumerate([0.12, 0.36, 0.62, 0.86]):
      ts = max(0.2, min(max(0.3, dur - 0.2), dur * frac))
      img = extract_frame_rgb(ff, mp4, ts, Path(tmp) / f"{r}_{c}.png")
      if img is not None:
        canvas.paste(img.resize((tw, th)), (c * tw, y + hdr))
        draw.rectangle([c * tw + 6, y + hdr + 6, c * tw + 74, y + hdr + 28], fill=(15, 23, 42))
        draw.text((c * tw + 12, y + hdr + 11), f"{ts:04.1f}s", fill=(255, 255, 255))
  canvas.save("public/proyectos/creative_3videos_comparison.png")
finally:
  shutil.rmtree(tmp, ignore_errors=True)
print("Saved public/proyectos/creative_3videos_comparison.png")
`;
  run("python", ["-c", pyGrid], "Generar creative_3videos_comparison.png (3x4)");
  console.log("\n✅ Creative Evolution Validation completada:");
  console.log(JSON.stringify(fullReport, null, 2));
}

try {
  main();
} catch (err) {
  console.error(`\n❌ ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
}
