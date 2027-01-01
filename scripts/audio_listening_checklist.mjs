#!/usr/bin/env node
/**
 * IAvideoPlataform V5 — Generador del Kit de Validación Auditiva Humana.
 * Recolecta mediciones reales PCM/FFprobe/VAD sobre los 5 MP4 PASS de referencia (V2/V3/V4)
 * y genera `docs/AUDIO_LISTENING_VALIDATION.md` con checklist y comandos de reproducción local.
 *
 * IMPORTANTE: Este script NUNCA afirma que se realizó escucha humana.
 * El campo `HUMAN_LISTENING` permanece `PENDING` hasta confirmación explícita del usuario.
 */

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { findFfmpegBinary, resolvePythonBin } from "./motion3dBridge.mjs";

const REFERENCE_MP4S = [
  { engine: "illustrated_25d", slug: "stab-faro-v2-ill25d" },
  { engine: "motion_3d_studio", slug: "stab-faro-v3-motion3d" },
  { engine: "illustrated_25d_cards", slug: "stab-faro-v3-cards25d" },
  { engine: "progressive_3d", slug: "stab-faro-v4-progressive3d" },
  { engine: "clean_3d", slug: "stab-faro-v4-clean3d" },
];

function readJson(p) {
  try {
    return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, "utf8")) : null;
  } catch {
    return null;
  }
}

function measureVadDrift(ffmpegBin, pyBin, mp3Path, tsPath) {
  const py = `
import json, subprocess, numpy as np, wave, tempfile, os
ffmpeg, mp3, ts_path = ${JSON.stringify(ffmpegBin)}, ${JSON.stringify(mp3Path)}, ${JSON.stringify(tsPath)}
ts = json.load(open(ts_path, encoding="utf-8"))
words = ts if isinstance(ts, list) else (ts.get("words") or ts.get("captions") or [])
with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tf: wp = tf.name
try:
    subprocess.run([ffmpeg, "-y", "-v", "error", "-i", mp3, "-ac", "1", "-ar", "16000", wp], check=True)
    with wave.open(wp, "rb") as wf: raw = wf.readframes(wf.getnframes())
finally:
    if os.path.exists(wp): os.remove(wp)
x = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
n = len(x) // 160
rms = np.sqrt(np.mean(x[:n*160].reshape(n, 160)**2, axis=1))
act = np.where(rms > 0.015)[0]
vad_s, vad_e = int(act[0]*10), int((act[-1]+1)*10)
w_s, w_e = int(words[0].get("startMs", 0)), int(words[-1].get("endMs", 0))
quiet = rms <= 0.015
mg = cur = 0
for i in range(act[0], act[-1]+1):
    if quiet[i]: cur += 10
    else: mg = max(mg, cur); cur = 0
print(json.dumps({"startDriftMs": abs(w_s-vad_s), "endDriftMs": abs(w_e-vad_e), "maxInnerGapMs": mg, "audioMs": int(len(x)*1000/16000)}))
`;
  const r = spawnSync(pyBin, ["-c", py], { encoding: "utf8", windowsHide: true });
  if (r.status !== 0) return { startDriftMs: null, endDriftMs: null, maxInnerGapMs: null, audioMs: null };
  try {
    return JSON.parse(r.stdout.trim());
  } catch {
    return { startDriftMs: null, endDriftMs: null, maxInnerGapMs: null, audioMs: null };
  }
}

const ffmpegBin = findFfmpegBinary();
const pyBin = resolvePythonBin();
const rows = [];

for (const item of REFERENCE_MP4S) {
  const dir = path.resolve(process.cwd(), "public", "proyectos", item.slug);
  const mp4 = path.join(dir, "final.mp4");
  const mp3 = path.join(dir, "audio.mp3");
  const tsPath = path.join(dir, "timestamps.json");
  const aqc = readJson(path.join(dir, "audio_report.json")) || {};
  const vqc = readJson(path.join(dir, "qc_report.json")) || {};
  const vad = fs.existsSync(mp3) && fs.existsSync(tsPath) ? measureVadDrift(ffmpegBin, pyBin, mp3, tsPath) : {};
  const sfxList = Array.isArray(aqc.sfxEvents) ? aqc.sfxEvents.slice(0, 6).map((e) => `${e.sfx}@${(e.atMs / 1000).toFixed(2)}s`).join(", ") : "—";
  rows.push({
    ...item,
    mp4,
    exists: fs.existsSync(mp4),
    durSec: vqc?.ffprobe?.durationSec ?? null,
    lufs: aqc.integratedLufs ?? null,
    peak: aqc.truePeakDbtp ?? null,
    snr: aqc.voiceToMusicSnrDb ?? null,
    ducking: aqc.duckingApplied ?? null,
    deadSil: aqc.involuntaryDeadSilences ?? null,
    scriptPauseMs: aqc.totalScriptPauseMs ?? null,
    sfxCount: aqc.sfxCount ?? 0,
    sfxSample: sfxList,
    ...vad,
  });
}

const lines = [
  "# Validación Auditiva Humana — IAvideoPlataform V5",
  "",
  "> **Estado actual:** **`HUMAN_LISTENING: PENDING`**  ",
  "> Este entorno de ejecución es headless y no dispone de salida de altavoces ni escucha humana confirmada. Las métricas automatizadas de abajo **NO sustituyen** la escucha real.",
  "",
  "## 1. Mediciones Automatizadas de Referencia (NO sustituyen escucha humana)",
  "",
  "| Motor | MP4 | Dur. (s) | LUFS | Peak (dBTP) | SNR (dB) | Ducking | Silencios muertos | Pausa script | Pausa máx. | Drift VAD (ini/fin) | Muestra SFX |",
  "| :--- | :--- | ---: | ---: | ---: | ---: | :---: | ---: | ---: | ---: | :---: | :--- |",
  ...rows.map(
    (r) =>
      `| \`${r.engine}\` | [final.mp4](file:///${r.mp4.replace(/\\/g, "/")}) | ${r.durSec ?? "—"} | ${r.lufs ?? "—"} | ${r.peak ?? "—"} | ${r.snr ?? "—"} | ${r.ducking ? "Sí" : "No"} | ${r.deadSil ?? "—"} | ${r.scriptPauseMs ?? "—"} ms | ${r.maxInnerGapMs ?? "—"} ms | ${r.startDriftMs ?? "—"} / ${r.endDriftMs ?? "—"} ms | \`${r.sfxSample}\` |`
  ),
  "",
  "## 2. Cómo reproducir localmente para revisión humana",
  "",
  "### Windows (PowerShell)",
  "```powershell",
  ...rows.map((r) => `Start-Process "${r.mp4}"`),
  "```",
  "",
  "### Fedora 44 / Linux",
  "```bash",
  ...rows.map((r) => `mpv "public/proyectos/${r.slug}/final.mp4"   # o: vlc "public/proyectos/${r.slug}/final.mp4"`),
  "```",
  "",
  "## 3. Checklist de Escucha Humana (marcar manualmente tras oír cada MP4)",
  "",
  "Para cada uno de los 5 videos:",
  "- [ ] **Voz y timbre:** natural, inteligible y sin artefactos metálicos ni saturación.",
  "- [ ] **Pronunciación:** nombres propios (`Fresnel`), años (`1822`) y unidades (`40 kilómetros`) correctos.",
  "- [ ] **Pausas y respiraciones:** sin cortes bruscos ni silencios incómodos.",
  "- [ ] **Música de fondo:** acorde al tono, sin resultar monótona ni tapar la voz.",
  "- [ ] **Ducking:** la música baja suavemente al entrar la voz y sube en pausas/cierre.",
  "- [ ] **Efectos de sonido (SFX):** sincronizados al movimiento/golpe y sin exceso de volumen.",
  "- [ ] **Transiciones y cortes:** limpios, sin clics ni pops audibles.",
  "- [ ] **Sincronización voz ↔ subtítulos:** exacta del segundo 0 al final.",
  "",
  "### Registro manual de aprobación",
  "",
  "| Motor | Escuchado por | Fecha | Resultado (`PASS` / `CON OBSERVACIONES`) | Notas |",
  "| :--- | :--- | :--- | :--- | :--- |",
  ...rows.map((r) => `| \`${r.engine}\` | _pendiente_ | _pendiente_ | \`PENDING\` | |`),
  "",
];

const outPath = path.resolve(process.cwd(), "docs", "AUDIO_LISTENING_VALIDATION.md");
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, lines.join("\n"), "utf8");
console.log(JSON.stringify({ written: outPath, humanListeningStatus: "PENDING", filesChecked: rows.length }, null, 2));
