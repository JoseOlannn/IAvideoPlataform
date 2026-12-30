#!/usr/bin/env python3
"""Auditoría visual v11.1 — Style Pack `illustrated_25d_cards` (V1 vs V2)."""

from __future__ import annotations

import io
import json
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

from qc_video import find_remotion_binary

ROOT = Path(__file__).resolve().parent.parent
SLUG = "val-v11-1-postit-cards"
PDIR = ROOT / "public" / "proyectos" / SLUG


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
    return Image.new("RGB", size, (36, 23, 38))


def measure_wav_vad(ffmpeg: str, mp3: Path) -> tuple[int, int]:
    proc = subprocess.run(
        [ffmpeg, "-v", "error", "-i", str(mp3), "-ac", "1", "-ar", "16000", "-f", "wav", "pipe:1"],
        capture_output=True,
        check=False,
    )
    with wave.open(io.BytesIO(proc.stdout), "rb") as wf:
        sr = wf.getframerate()
        raw = wf.readframes(wf.getnframes())
    pcm = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
    win = max(1, int(sr * 0.01))
    n = len(pcm) // win
    rms = np.sqrt(np.mean(pcm[: n * win].reshape(n, win) ** 2, axis=1))
    thresh = max(0.012, float(np.max(rms)) * 0.045)
    active = np.where(rms >= thresh)[0]
    if len(active) == 0:
        return 0, int(round(len(pcm) * 1000.0 / max(1, sr)))
    return int(active[0] * 10), int((active[-1] + 1) * 10)


def read_json(p: Path):
    return json.loads(p.read_text(encoding="utf-8")) if p.is_file() else {}


def make_contact_sheet(ffmpeg: str, mp4: Path, out_png: Path, title: str, dur_sec: float) -> None:
    f_sub = load_font(16)
    f_small = load_font(13)
    sheet = Image.new("RGB", (4 * 270 + 25, 2 * 480 + 54), (24, 15, 28))
    sd = ImageDraw.Draw(sheet)
    sd.text((12, 10), f"{title} ({dur_sec:.1f}s)", fill=(242, 227, 192), font=f_sub)
    for i in range(8):
        r, c = divmod(i, 4)
        t = (i + 0.35) / 8.0 * dur_sec
        img = extract_frame(ffmpeg, mp4, t, (270, 480))
        sheet.paste(img, (5 + c * 275, 36 + r * 485))
        sd.text((11 + c * 275, 42 + r * 485), f"{t:.1f}s", fill=(242, 178, 52), font=f_small)
    sheet.save(out_png)


def main() -> None:
    mode = sys.argv[1] if len(sys.argv) > 1 else "v2"
    ffmpeg = find_remotion_binary("ffmpeg")
    ts = read_json(PDIR / "timestamps.json")
    dur_sec = max(1.0, float(ts.get("durationMs") or 40000) / 1000.0)

    if mode == "v1":
        make_contact_sheet(ffmpeg, PDIR / "final.mp4", PDIR / "contact_sheet_v1.png", f"{SLUG} V1", dur_sec)
        print("Saved contact_sheet_v1.png", f"({dur_sec:.2f}s)")
        return

    make_contact_sheet(ffmpeg, PDIR / "final.mp4", PDIR / "contact_sheet_v2.png", f"{SLUG} V2 (final)", dur_sec)

    # Side-by-side V1 vs V2 on patched timestamps
    hist = read_json(PDIR / "patch_history.json")
    patched = []
    if isinstance(hist, list) and hist:
        patched = hist[-1].get("patches") or []
    if not patched:
        patched = [{"atSec": 10.0, "note": "ajuste puntual"}]

    v1_mp4 = PDIR / "final.v1.mp4"
    v2_mp4 = PDIR / "final.mp4"
    f_title = load_font(20)
    f_sub = load_font(15)
    f_small = load_font(13)
    fw, fh = 320, 568
    comp = Image.new("RGB", (fw * 2 + 64, len(patched) * (fh + 62) + 68), (24, 15, 28))
    cd = ImageDraw.Draw(comp)
    cd.text((20, 18), "Illustrated 2.5D Cards — Comparativa V1 vs V2", fill=(242, 178, 52), font=f_title)
    for i, p in enumerate(patched):
        t_sec = float(p.get("atSec") or 0)
        note = str(p.get("note") or "")[:64]
        y = 66 + i * (fh + 62)
        cd.text((20, y), f"t={t_sec:.1f}s · Escena {p.get('sceneOrder')} · {note}", fill=(242, 227, 192), font=f_sub)
        i1 = extract_frame(ffmpeg, v1_mp4, t_sec, (fw, fh))
        i2 = extract_frame(ffmpeg, v2_mp4, t_sec, (fw, fh))
        comp.paste(i1, (20, y + 26))
        comp.paste(i2, (44 + fw, y + 26))
        cd.rectangle([20, y + 26, 20 + fw, y + 26 + fh], outline=(208, 83, 47), width=3)
        cd.rectangle([44 + fw, y + 26, 44 + fw * 2, y + 26 + fh], outline=(63, 154, 140), width=3)
        cd.text((28, y + 32), f"V1 · t={t_sec:.1f}s", fill=(254, 202, 202), font=f_small)
        cd.text((52 + fw, y + 32), f"V2 (parchada) · t={t_sec:.1f}s", fill=(191, 227, 216), font=f_small)
    comp.save(PDIR / "v1_vs_v2_illustrated_25d.png")

    words = ts.get("words") or []
    sd_ms = ed_ms = 0
    if (PDIR / "audio.mp3").is_file() and words:
        vf, vl = measure_wav_vad(ffmpeg, PDIR / "audio.mp3")
        sd_ms = int(words[0].get("startMs") or 0) - vf
        ed_ms = int(words[-1].get("endMs") or 0) - vl

    qm = read_json(PDIR / "qc_master_report.json")
    qn = read_json(PDIR / "narrative_visual_qc.json")
    summary = {
        "slug": SLUG,
        "durationSec": round(dur_sec, 2),
        "mp4SizeMb": round(v2_mp4.stat().st_size / (1024 * 1024), 2) if v2_mp4.is_file() else 0,
        "start_drift_ms": sd_ms,
        "end_drift_ms": ed_ms,
        "syncUnder60ms": abs(sd_ms) < 60 and abs(ed_ms) < 60,
        "videoScore": qm.get("videoScore"),
        "audioScore": qm.get("audioScore"),
        "animationScore": qm.get("animationScore"),
        "nvScore": qn.get("score"),
        "nvPassed": qn.get("passed"),
        "nvDefects": qn.get("blockingDefects") or [],
        "patchesApplied": patched,
        "externalCostUsd": 0.0,
    }
    (PDIR / "v11_1_audit_summary.json").write_text(json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(summary, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
