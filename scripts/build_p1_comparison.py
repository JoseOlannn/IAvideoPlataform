#!/usr/bin/env python3
"""Construye comparativa visual real: frames de ejemplo/ vs 3 videos 3D reales P1."""

import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path
from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent))
import audio_engine as ae  # noqa: E402


def extract_tile(ff: str, video_path: Path, seek_sec: float, tw: int, th: int) -> Image.Image:
    with tempfile.NamedTemporaryFile(suffix=".png", delete=False) as tf:
        tmp = tf.name
    try:
        subprocess.run(
            [ff, "-y", "-v", "error", "-ss", f"{seek_sec:.2f}", "-i", str(video_path), "-frames:v", "1", "-vf", f"scale={tw}:{th}", tmp],
            check=True,
        )
        return Image.open(tmp).convert("RGB")
    finally:
        if os.path.exists(tmp):
            os.unlink(tmp)


def main() -> int:
    ff = ae.find_ffmpeg_binary()
    if not ff:
        print("Error: falta ffmpeg", file=sys.stderr)
        return 1

    root = Path("public/proyectos")
    tw, th, pad_h = 270, 480, 34
    rows = [
        ("REFERENCIA · ejemplo/1 (@castorai 59s)", Path("ejemplo/WhatsApp Video 2026-12-24 at 7.38.32 PM (1).mp4"), [1.5, 11.5, 26.5, 31.5]),
        ("P1 3D · p1-explainer-estudio-3d (Three.js $0)", root / "p1-explainer-estudio-3d" / "final.mp4", [1.5, 5.2, 10.0, 14.5]),
        ("REFERENCIA · ejemplo/2 (@stickhistory.ia 10m)", Path("ejemplo/WhatsApp Video 2026-12-24 at 7.38.32 PM.mp4"), [5.0, 95.0, 380.0, 560.0]),
        ("P1 3D · p1-historia-clinica-3d (Three.js $0)", root / "p1-historia-clinica-3d" / "final.mp4", [1.8, 6.2, 11.5, 16.0]),
        ("P1 3D · p1-misterio-calle-3d (Three.js $0)", root / "p1-misterio-calle-3d" / "final.mp4", [1.5, 5.5, 9.0, 12.2]),
    ]

    canvas = Image.new("RGB", (tw * 4, (th + pad_h) * len(rows)), (8, 12, 22))
    draw = ImageDraw.Draw(canvas)

    for r, (label, vpath, times) in enumerate(rows):
        y0 = r * (th + pad_h)
        draw.rectangle([0, y0, tw * 4, y0 + pad_h], fill=(15, 23, 42))
        extra = ""
        master_path = vpath.parent / "qc_master_report.json"
        if master_path.is_file():
            m = json.loads(master_path.read_text(encoding="utf-8"))
            extra = f" | Video {m.get('videoScore')}/100 · Audio {m.get('audioScore')}/100 · RealAnim {m.get('realAnimationScore')}"
        draw.text((12, y0 + 10), f"{label}{extra}", fill=(248, 250, 252))
        if not vpath.is_file():
            continue
        for c, t in enumerate(times):
            try:
                tile = extract_tile(ff, vpath, t, tw, th)
                canvas.paste(tile, (c * tw, y0 + pad_h))
            except Exception:
                pass

    out_img = root / "p1_vs_ejemplo_comparison.png"
    canvas.save(out_img)
    print("OK", out_img)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
