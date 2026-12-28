#!/usr/bin/env node
/**
 * Validación Real P1-polish + P2 (Comic+3D híbrido + AI Creative Director v6 + BudgetGuard $0).
 * 1. Re-renderiza `p1-historia-clinica-3d` (verifica centrado, letrero HOSPITAL GENERAL, grietas y animationScore).
 * 2. Produce `p2-comic-misterio-reloj` (stage3d_dark_street con lluvia + rim light + ComicPanelLayer + onomatopeya).
 * 3. Genera `public/proyectos/p1_p2_final_comparison.png` (2 filas x 4 frames).
 */

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, "..");
const PROJECTS_ROOT = path.join(PROJECT_ROOT, "public", "proyectos");

function run(cmd, args, label) {
  console.log(`\n▶ ${label}`);
  const res = spawnSync(cmd, args, {
    cwd: PROJECT_ROOT,
    stdio: "inherit",
    windowsHide: true,
  });
  if (res.status !== 0) {
    throw new Error(`Falló '${label}' (exit ${res.status})`);
  }
}

function setupComicDemo() {
  const slug = "p2-comic-misterio-reloj";
  const dir = path.join(PROJECTS_ROOT, slug);
  fs.mkdirSync(dir, { recursive: true });
  const cfg = {
    title: "El reloj que retrocede a las 3:00 A. M.",
    topic: "Misterio estilo novela gráfica cómic con escenarios 3D, lluvia y luz de farol",
    format: "short",
    aspectRatio: "9:16",
    genre: "misterio",
    musicMood: "terror",
    ambientBed: "estacion_abandonada",
    visualStyle: "2.5d-animation",
    subtitleStyle: "clean_storytelling",
    voiceId: "es-AR-TomasNeural",
    voiceRate: "+2%",
    maxBudgetUsd: 0,
    preferredOpening: "mystery_tease",
    preferredEnding: "cliffhanger_suspense",
    thumbnailSeekSec: 1.5,
  };
  const script = `[MUSICA: terror] [AMBIENTE: estacion_abandonada] [EMOCION: suspenso] Cada madrugada, bajo la lluvia, el reloj del callejón marca un segundo hacia atrás. [PAUSA: 350ms] [SFX: clock_tick] Al acercarme, la luz parpadeó sobre la puerta del laboratorio. [PAUSA: 320ms] [EMOCION: sorpresa] [SFX: metal_creak] Alguien acababa de abrir desde adentro.`;
  fs.writeFileSync(path.join(dir, "video_config.json"), JSON.stringify(cfg, null, 2), "utf8");
  fs.writeFileSync(path.join(dir, "script.txt"), script, "utf8");

  run(
    "python",
    ["scripts/generar_voz.py", "--slug", slug, "--text-file", path.join(dir, "script.txt"), "--voice", cfg.voiceId, `--rate=${cfg.voiceRate}`],
    `Voz previa ${slug}`
  );
  const ts = JSON.parse(fs.readFileSync(path.join(dir, "timestamps.json"), "utf8"));
  const d = ts.durationMs;
  const scenes = [
    {
      scene_order: 1,
      start_ms: 0,
      end_ms: Math.round(d * 0.36),
      background_id: "stage3d_dark_street",
      camera_motion: "dolly_in",
      shot_type: "wide",
      transition: "hard_cut",
      banner_text: null,
      comic_panel: { layout: "single_splash", caption_box: "3:00 A. M. · BAJO LA LLUVIA", onomatopoeia: "¡TIC-TAC!" },
      characters_json: [{ id: "detective", archetype: "cartoon_capsule", x: 50, y: 0, scale: 1.0, pose: "walking", expression: "scared", outfit: "street", outfit_color: "#475569", hair_color: "#111827", accessory: "glasses", speaking: true }],
      is_approved: true,
    },
    {
      scene_order: 2,
      start_ms: Math.round(d * 0.36),
      end_ms: Math.round(d * 0.72),
      background_id: "stage3d_lab_tech",
      camera_motion: "orbit_drift",
      shot_type: "medium",
      transition: "flash_white",
      banner_text: null,
      comic_panel: { layout: "split_diagonal", caption_box: "LA SEÑAL SUBTERRÁNEA", onomatopoeia: "¡ZAP!" },
      characters_json: [{ id: "detective", archetype: "cartoon_capsule", x: 46, y: 0, scale: 1.05, pose: "pointing", expression: "shocked", outfit: "street", outfit_color: "#475569", hair_color: "#111827", accessory: "glasses", speaking: true }],
      is_approved: true,
    },
    {
      scene_order: 3,
      start_ms: Math.round(d * 0.72),
      end_ms: d,
      background_id: "stage3d_dark_street",
      camera_motion: "shake_suave",
      shot_type: "closeup",
      transition: "hard_cut",
      banner_text: null,
      comic_panel: { layout: "single_splash", caption_box: "DESDE ADENTRO...", onomatopoeia: "¡CRACK!" },
      characters_json: [{ id: "detective", archetype: "cartoon_capsule", x: 50, y: 0, scale: 1.12, pose: "hands_up", expression: "scared", outfit: "street", outfit_color: "#475569", hair_color: "#111827", accessory: "glasses", speaking: true }],
      is_approved: true,
    },
  ];
  fs.writeFileSync(path.join(dir, "scenes.json"), JSON.stringify(scenes, null, 2), "utf8");
  return slug;
}

function main() {
  const comicSlug = setupComicDemo();
  for (const slug of ["p1-historia-clinica-3d", comicSlug]) {
    run(
      process.execPath,
      [
        "scripts/factory_pipeline.mjs",
        "--slug",
        slug,
        "--gl",
        "swiftshader",
        "--concurrency",
        "2",
        "--crf",
        "25",
        "--skip-validate",
        "--force",
      ],
      `Factory Pipeline (${slug})`
    );
  }

  run(
    "python",
    [
      "-c",
      `
import json, os, subprocess, sys, tempfile
from pathlib import Path
from PIL import Image, ImageDraw
sys.path.insert(0, "scripts")
import audio_engine as ae
ff = ae.find_ffmpeg_binary()
root = Path("public/proyectos")
rows = [
    ("P1 PULIDO · p1-historia-clinica-3d (centrado + letrero + grietas)", root / "p1-historia-clinica-3d" / "final.mp4", [1.5, 5.8, 11.2, 15.8]),
    ("P2 CÓMIC+3D · p2-comic-misterio-reloj (lluvia + rim light + viñetas)", root / "p2-comic-misterio-reloj" / "final.mp4", [1.4, 5.6, 8.8, 12.2]),
]
tw, th, ph = 270, 480, 34
canvas = Image.new("RGB", (tw * 4, (th + ph) * 2), (8, 12, 22))
draw = ImageDraw.Draw(canvas)
for r, (label, mp4, times) in enumerate(rows):
    y0 = r * (th + ph)
    draw.rectangle([0, y0, tw * 4, y0 + ph], fill=(15, 23, 42))
    m = json.loads((mp4.parent / "qc_master_report.json").read_text(encoding="utf-8"))
    draw.text((12, y0 + 10), f"{label} | Anim {m.get('animationScore')} | Audio {m.get('audioScore')} | Video {m.get('videoScore')}", fill=(248, 250, 252))
    for c, t in enumerate(times):
        with tempfile.NamedTemporaryFile(suffix=".png", delete=False) as tf:
            tmp = tf.name
        try:
            subprocess.run([ff, "-y", "-v", "error", "-ss", f"{t:.2f}", "-i", str(mp4), "-frames:v", "1", "-vf", f"scale={tw}:{th}", tmp], check=True)
            canvas.paste(Image.open(tmp).convert("RGB"), (c * tw, y0 + ph))
        finally:
            if os.path.exists(tmp): os.unlink(tmp)
out = root / "p1_p2_final_comparison.png"
canvas.save(out)
print("OK", out)
`,
    ],
    "Comparativa P1 pulido + P2 Cómic+3D"
  );
}

main();
