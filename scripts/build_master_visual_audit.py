#!/usr/bin/env python3
"""Genera auditoría visual y comparativa antes/después de la Misión Maestra:
- contact_sheet.png para los 6 videos `val-master-*`
- public/proyectos/master_before_after_comparison.png (antes v10 vs después Misión Maestra)
- public/proyectos/master_validation_audit.json
"""

from __future__ import annotations

import io
import json
import subprocess
import wave
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

from qc_video import find_remotion_binary

ROOT = Path(__file__).resolve().parent.parent
PROJECTS = ROOT / "public" / "proyectos"
MASTER_SLUGS = [
    "val-master-ciudad-oceano",
    "val-master-ciencia-fusion",
    "val-master-suspenso-faro",
    "val-master-fantasia-guardian",
    "val-master-emocional-cartas",
    "val-master-fantasia-secuela",
]
BEFORE_AFTER_PAIRS = [
    ("val-v10-fantasia", "val-master-fantasia-guardian", "Fantasía: cuadrúpedo negro -> héroe bípedo + dragón cristal"),
    ("val-v10-scifi", "val-master-ciencia-fusion", "Ciencia: cajas/puerta café -> tokamak + científica"),
    ("val-v10-suspenso", "val-master-suspenso-faro", "Suspenso: piso damero/GIRO HIST -> lajas + faro + linterna"),
    ("val-v10-medieval", "val-master-ciudad-oceano", "Historia: clones -> buzo oceánico + ruinas sumergidas"),
]


def extract_frame(ffmpeg: str, mp4: Path, t_sec: float, size: tuple[int, int] = (270, 480)) -> Image.Image:
    proc = subprocess.run(
        [
            ffmpeg,
            "-v",
            "error",
            "-ss",
            f"{max(0.0, t_sec):.3f}",
            "-i",
            str(mp4),
            "-frames:v",
            "1",
            "-f",
            "image2pipe",
            "-vcodec",
            "png",
            "pipe:1",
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
    audit: dict[str, dict] = {}

    # 1. Contact sheets para los 6 nuevos MP4
    for slug in MASTER_SLUGS:
        pdir = PROJECTS / slug
        mp4 = pdir / "final.mp4"
        ts = read_json(pdir / "timestamps.json")
        if not mp4.is_file():
            continue
        dur_sec = max(1.0, float(ts.get("durationMs") or 20000) / 1000.0)
        sheet = Image.new("RGB", (4 * 270 + 25, 2 * 480 + 50), (9, 14, 26))
        draw = ImageDraw.Draw(sheet)
        draw.text((10, 8), f"{slug} ({dur_sec:.1f}s)", fill=(248, 250, 252))
        for i in range(8):
            r, c = divmod(i, 4)
            t = (i + 0.35) / 8.0 * dur_sec
            img = extract_frame(ffmpeg, mp4, t, (270, 480))
            sheet.paste(img, (5 + c * 275, 32 + r * 485))
            draw.text((11 + c * 275, 38 + r * 485), f"{t:.1f}s", fill=(250, 204, 21))
        sheet.save(pdir / "contact_sheet.png")

        # Sync check
        audio_mp3 = pdir / "audio.mp3"
        words = ts.get("words") or []
        sync = {}
        if audio_mp3.is_file() and words:
            vf, vl, tot = measure_wav_vad(ffmpeg, audio_mp3)
            sync = {
                "startDriftMs": int(words[0].get("startMs") or 0) - vf,
                "endDriftMs": int(words[-1].get("endMs") or 0) - vl,
                "audioDurationMs": tot,
            }

        qc_m = read_json(pdir / "qc_master_report.json")
        qc_nv = read_json(pdir / "narrative_visual_qc.json")
        qc_u = read_json(pdir / "universe_qc_report.json")
        manifest = read_json(pdir / "universe_manifest.json")
        scenes = read_json(pdir / "scenes.json")
        audit[slug] = {
            "mp4Bytes": mp4.stat().st_size,
            "mp4SizeMb": round(mp4.stat().st_size / (1024 * 1024), 2),
            "durationSec": round(dur_sec, 2),
            "sync": sync,
            "videoScore": qc_m.get("videoScore"),
            "audioScore": qc_m.get("audioScore"),
            "animationScore": qc_m.get("animationScore"),
            "realAnimationScore": qc_m.get("realAnimationScore"),
            "pHashDuplicates": qc_m.get("pHashDuplicates"),
            "narrativeVisualScore": qc_nv.get("score"),
            "narrativeVisualPassed": qc_nv.get("passed"),
            "retentionPassed": qc_m.get("retentionPassed"),
            "retentionEstimatedScore": qc_m.get("retentionEstimatedScore"),
            "universePassed": qc_u.get("passed"),
            "universeChecksPassed": qc_u.get("checksPassed"),
            "artStyle": manifest.get("artStyleDirection"),
            "characters": [
                {"name": c.get("displayName"), "species": c.get("species"), "bodyPlan": c.get("bodyPlan"), "uuid": c.get("uuid"), "identityHash": c.get("identityHash")}
                for c in (manifest.get("characters") or [])
            ],
            "reusedWorldUuid": (manifest.get("reuseSummary") or {}).get("reusedWorldUuid"),
            "uniqueShotTypes": sorted({str(s.get("shot_type")) for s in scenes}) if isinstance(scenes, list) else [],
            "uniqueCameras": sorted({str(s.get("camera_motion")) for s in scenes}) if isinstance(scenes, list) else [],
            "externalCostUsd": 0.0,
        }

    # 2. Comparativa lado a lado ANTES vs DESPUÉS
    fw, fh = 260, 462
    comp = Image.new("RGB", (2 * (fw + 12) + 32, len(BEFORE_AFTER_PAIRS) * (fh + 54) + 50), (11, 16, 28))
    cd = ImageDraw.Draw(comp)
    cd.text((16, 14), "IAvideoPlataform — Comparativa Visual ANTES (v10 anterior) vs DESPUES (Mision Maestra)", fill=(250, 204, 21))
    for i, (old_slug, new_slug, label) in enumerate(BEFORE_AFTER_PAIRS):
        y = 50 + i * (fh + 54)
        cd.text((16, y), label, fill=(226, 232, 240))
        old_mp4 = PROJECTS / old_slug / "final.mp4"
        new_mp4 = PROJECTS / new_slug / "final.mp4"
        img_old = extract_frame(ffmpeg, old_mp4, 4.5, (fw, fh)) if old_mp4.is_file() else Image.new("RGB", (fw, fh), (30, 41, 59))
        img_new = extract_frame(ffmpeg, new_mp4, 4.5, (fw, fh)) if new_mp4.is_file() else Image.new("RGB", (fw, fh), (30, 41, 59))
        comp.paste(img_old, (16, y + 22))
        comp.paste(img_new, (16 + fw + 16, y + 22))
        cd.text((22, y + 28), f"ANTES: {old_slug}", fill=(248, 113, 113))
        cd.text((22 + fw + 16, y + 28), f"DESPUES: {new_slug}", fill=(74, 222, 128))
    comp.save(PROJECTS / "master_before_after_comparison.png")

    (PROJECTS / "master_validation_audit.json").write_text(json.dumps(audit, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(audit, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
