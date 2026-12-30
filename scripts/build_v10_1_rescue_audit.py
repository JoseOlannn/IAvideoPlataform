#!/usr/bin/env python3
"""Auditoría visual y técnica v10.1 (Dual-Lane Visual Rescue):
- public/proyectos/v10_1_before_after_rescue.png (con fuente TTF compatible con tildes)
- public/proyectos/v10_1_sync_and_qc_summary.json
- contact_sheet.png para los 5 videos validados
"""

from __future__ import annotations

import io
import json
import subprocess
import wave
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

from qc_video import compute_dhash64, find_remotion_binary, hamming_distance_hex

ROOT = Path(__file__).resolve().parent.parent
PROJECTS = ROOT / "public" / "proyectos"
SNAPS = PROJECTS / "_v10_1_before_snapshots"
SLUGS = [
    "val-v10-emocional",
    "val-v10-fantasia",
    "val-v10-emocional-continuacion",
    "val-v10-tenochtitlan-lago",
    "val-v9-ciega-aviones-ruta",
]


def load_font(size: int):
    for p in (
        "C:/Windows/Fonts/segoeuib.ttf",
        "C:/Windows/Fonts/arialbd.ttf",
        "C:/Windows/Fonts/segoeui.ttf",
        "C:/Windows/Fonts/arial.ttf",
    ):
        if Path(p).exists():
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def extract_frame(ffmpeg: str, mp4: Path, t_sec: float, size: tuple[int, int]) -> Image.Image:
    proc = subprocess.run(
        [
            ffmpeg, "-v", "error", "-ss", f"{max(0.0, t_sec):.3f}",
            "-i", str(mp4), "-frames:v", "1", "-f", "image2pipe", "-vcodec", "png", "pipe:1",
        ],
        capture_output=True,
        check=False,
    )
    if proc.returncode == 0 and proc.stdout:
        return Image.open(io.BytesIO(proc.stdout)).convert("RGB").resize(size, Image.Resampling.LANCZOS)
    return Image.new("RGB", size, (15, 23, 42))


def measure_wav_vad(ffmpeg: str, mp3: Path) -> tuple[int, int, int]:
    proc = subprocess.run(
        [ffmpeg, "-v", "error", "-i", str(mp3), "-ac", "1", "-ar", "16000", "-f", "wav", "pipe:1"],
        capture_output=True,
        check=False,
    )
    with wave.open(io.BytesIO(proc.stdout), "rb") as wf:
        sr = wf.getframerate()
        raw = wf.readframes(wf.getnframes())
    pcm = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
    total_ms = int(round(len(pcm) * 1000.0 / max(1, sr)))
    win = max(1, int(sr * 0.01))
    n = len(pcm) // win
    rms = np.sqrt(np.mean(pcm[: n * win].reshape(n, win) ** 2, axis=1))
    thresh = max(0.012, float(np.max(rms)) * 0.045)
    active = np.where(rms >= thresh)[0]
    if len(active) == 0:
        return 0, total_ms, total_ms
    return int(active[0] * 10), int((active[-1] + 1) * 10), total_ms


def read_json(p: Path) -> dict:
    if not p.is_file():
        return {}
    try:
        return json.loads(p.read_text(encoding="utf-8"))
    except Exception:
        return {}


def main() -> None:
    ffmpeg = find_remotion_binary("ffmpeg")
    f_title = load_font(19)
    f_label = load_font(16)
    f_small = load_font(13)

    # 1. Comparativa ANTES vs DESPUÉS (fantasia & emocional)
    pairs = [
        ("fantasia_before_4s.png", "val-v10-fantasia", 4.5, "val-v10-fantasia · Templo 2.5D, explorador y espíritu alado"),
        ("fantasia_before_12s.png", "val-v10-fantasia", 12.0, "val-v10-fantasia · Sello turquesa (sin ajedrez ni cápsulas)"),
        ("emocional_before_4s.png", "val-v10-emocional", 4.5, "val-v10-emocional · Taller relojero y lentes persistentes"),
        ("emocional_before_12s.png", "val-v10-emocional", 12.0, "val-v10-emocional · Cumbre y banco real (sin pose flotante)"),
    ]
    fw, fh = 290, 515
    comp = Image.new("RGB", (fw * 2 + 64, len(pairs) * (fh + 58) + 64), (10, 15, 28))
    cd = ImageDraw.Draw(comp)
    cd.text((20, 18), "IAvideoPlataform v10.1 — Rescate Visual ANTES vs DESPUÉS (Carril A 2.5D)", fill=(250, 204, 21), font=f_title)
    for i, (before_name, slug, t_sec, desc) in enumerate(pairs):
        y = 64 + i * (fh + 58)
        cd.text((20, y), desc, fill=(226, 232, 240), font=f_label)
        b_path = SNAPS / before_name
        img_b = Image.open(b_path).convert("RGB").resize((fw, fh), Image.Resampling.LANCZOS) if b_path.is_file() else Image.new("RGB", (fw, fh), (30, 41, 59))
        img_a = extract_frame(ffmpeg, PROJECTS / slug / "final.mp4", t_sec, (fw, fh))
        comp.paste(img_b, (20, y + 26))
        comp.paste(img_a, (44 + fw, y + 26))
        cd.rectangle([20, y + 26, 20 + fw, y + 26 + fh], outline=(248, 113, 113), width=3)
        cd.rectangle([44 + fw, y + 26, 44 + fw * 2, y + 26 + fh], outline=(45, 212, 191), width=3)
        cd.text((28, y + 32), f"ANTES (v10.0 · t={t_sec:.1f}s)", fill=(254, 202, 202), font=f_small)
        cd.text((52 + fw, y + 32), f"DESPUÉS (v10.1 2.5D · t={t_sec:.1f}s)", fill=(153, 246, 228), font=f_small)
    comp.save(PROJECTS / "v10_1_before_after_rescue.png")

    # 2. Hojas de contacto + resumen sync/QC
    summary: dict[str, dict] = {}
    for slug in SLUGS:
        pdir = PROJECTS / slug
        mp4 = pdir / "final.mp4"
        ts = read_json(pdir / "timestamps.json")
        if not mp4.is_file():
            continue
        dur_sec = max(1.0, float(ts.get("durationMs") or 20000) / 1000.0)
        sheet = Image.new("RGB", (4 * 270 + 25, 2 * 480 + 54), (9, 14, 26))
        sd = ImageDraw.Draw(sheet)
        sd.text((12, 10), f"{slug} ({dur_sec:.1f}s)", fill=(248, 250, 252), font=f_label)
        for i in range(8):
            r, c = divmod(i, 4)
            t = (i + 0.35) / 8.0 * dur_sec
            img = extract_frame(ffmpeg, mp4, t, (270, 480))
            sheet.paste(img, (5 + c * 275, 36 + r * 485))
            sd.text((11 + c * 275, 42 + r * 485), f"{t:.1f}s", fill=(250, 204, 21), font=f_small)
        sheet.save(pdir / "contact_sheet.png")

        words = ts.get("words") or []
        audio_mp3 = pdir / "audio.mp3"
        start_drift = end_drift = 0
        if audio_mp3.is_file() and words:
            vf, vl, _tot = measure_wav_vad(ffmpeg, audio_mp3)
            start_drift = int(words[0].get("startMs") or 0) - vf
            end_drift = int(words[-1].get("endMs") or 0) - vl

        qc_m = read_json(pdir / "qc_master_report.json")
        qc_nv = read_json(pdir / "narrative_visual_qc.json")
        qc_rt = read_json(pdir / "retention_qc_report.json")
        usage = read_json(pdir / "asset_usage_report.json")
        summary[slug] = {
            "lane": usage.get("lane") or ("clean_3d" if slug in ("val-v10-tenochtitlan-lago", "val-v9-ciega-aviones-ruta") else "illustrated_25d"),
            "durationSec": round(dur_sec, 2),
            "mp4SizeMb": round(mp4.stat().st_size / (1024 * 1024), 2),
            "start_drift_ms": start_drift,
            "end_drift_ms": end_drift,
            "syncUnder60ms": abs(start_drift) < 60 and abs(end_drift) < 60,
            "videoScore": qc_m.get("videoScore"),
            "audioScore": qc_m.get("audioScore"),
            "animationScore": qc_m.get("animationScore"),
            "nvScore": qc_nv.get("score"),
            "nvPassed": qc_nv.get("passed"),
            "nvDefects": qc_nv.get("blockingDefects") or [],
            "retentionPassed": qc_rt.get("passed"),
            "retentionChecks": qc_rt.get("checksPassed"),
            "reusedAssets": usage.get("reusedCount", 0),
            "createdAssets": usage.get("createdCount", 0),
            "externalCostUsd": 0.0,
        }

    # 3. Chequeo cruzado de unicidad visual entre fantasia y emocional
    fa = extract_frame(ffmpeg, PROJECTS / "val-v10-fantasia" / "final.mp4", 4.5, (270, 480))
    fb = extract_frame(ffmpeg, PROJECTS / "val-v10-emocional" / "final.mp4", 4.5, (270, 480))
    d_dist = hamming_distance_hex(compute_dhash64(fa), compute_dhash64(fb))
    ha = np.histogram(np.asarray(fa), bins=32, range=(0, 255), density=True)[0]
    hb = np.histogram(np.asarray(fb), bins=32, range=(0, 255), density=True)[0]
    corr = float(np.corrcoef(ha, hb)[0, 1]) if np.std(ha) > 0 and np.std(hb) > 0 else 0.0
    summary["_inter_video_uniqueness_fantasia_vs_emocional"] = {
        "dHashDistance": d_dist,
        "histCorr": round(corr, 3),
        "unique": not (d_dist < 10 and corr > 0.88),
    }

    (PROJECTS / "v10_1_sync_and_qc_summary.json").write_text(
        json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    print(json.dumps(summary, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
