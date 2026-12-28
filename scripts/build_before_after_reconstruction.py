#!/usr/bin/env python3
"""Construye comparativa visual Antes/Después (6 filas x 4 columnas) para la reconstrucción v6."""

from __future__ import annotations

import json
import shutil
import subprocess
import tempfile
from pathlib import Path

from PIL import Image, ImageDraw
from qc_video import extract_frame_rgb, find_remotion_binary

PROJECT_ROOT = Path(__file__).resolve().parent.parent
PROY = PROJECT_ROOT / "public" / "proyectos"
EJ = PROJECT_ROOT / "ejemplo"


def probe_duration(ffprobe_bin: str, mp4_path: Path) -> float:
    proc = subprocess.run(
        [ffprobe_bin, "-v", "error", "-show_entries", "format=duration",
         "-of", "default=noprint_wrappers=1:nokey=1", str(mp4_path)],
        stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=False, timeout=30,
    )
    try:
        return float(proc.stdout.decode("utf-8", errors="replace").strip())
    except Exception:
        return 10.0


def main() -> None:
    ffmpeg = find_remotion_binary("ffmpeg")
    ffprobe = find_remotion_binary("ffprobe")

    rows_spec = [
        ("REFERENCIA · ejemplo/1 (@castorai)", EJ / "WhatsApp Video 2026-12-24 at 7.38.32 PM (1).mp4"),
        ("REFERENCIA · ejemplo/2 (@stickhistory.ia)", EJ / "WhatsApp Video 2026-12-24 at 7.38.32 PM.mp4"),
        ("ANTES · mamuts-despues-de-guiza (clon frontal)", PROY / "mamuts-despues-de-guiza" / "final.mp4"),
        ("NUEVO A · val-v6-egipto-piramides (Histórico 3D)", PROY / "val-v6-egipto-piramides" / "final.mp4"),
        ("NUEVO B · val-v6-suspenso-reloj-medianoche (Noir + Cómic)", PROY / "val-v6-suspenso-reloj-medianoche" / "final.mp4"),
        ("NUEVO C · val-v6-educativo-palanca-arquimedes (Educativo)", PROY / "val-v6-educativo-palanca-arquimedes" / "final.mp4"),
    ]

    tile_w, tile_h = 270, 480
    cols = 4
    header_h = 34
    row_h = header_h + tile_h
    sheet = Image.new("RGB", (tile_w * cols, row_h * len(rows_spec)), (10, 15, 28))
    draw = ImageDraw.Draw(sheet)

    tmp = tempfile.mkdtemp(prefix="iav_cmp_v6_")
    try:
        for r_idx, (label, mp4) in enumerate(rows_spec):
            y0 = r_idx * row_h
            draw.rectangle([0, y0, tile_w * cols, y0 + header_h], fill=(24, 34, 58))
            draw.text((12, y0 + 10), label, fill=(250, 204, 21))
            if not mp4.is_file():
                draw.text((20, y0 + 200), f"Falta: {mp4.name}", fill=(248, 113, 113))
                continue
            dur = probe_duration(ffprobe, mp4)
            # 4 instantes representativos distribuidos
            fracs = [0.08, 0.34, 0.62, 0.88]
            for c_idx, frac in enumerate(fracs):
                ts = max(0.3, min(max(0.5, dur - 0.4), dur * frac))
                img = extract_frame_rgb(ffmpeg, mp4, ts, Path(tmp) / f"f_{r_idx}_{c_idx}.png")
                if img is None:
                    continue
                tile = img.resize((tile_w, tile_h))
                x0 = c_idx * tile_w
                sheet.paste(tile, (x0, y0 + header_h))
                draw.rectangle([x0 + 6, y0 + header_h + 6, x0 + 68, y0 + header_h + 26], fill=(15, 23, 42))
                draw.text((x0 + 12, y0 + header_h + 10), f"{ts:04.1f}s", fill=(250, 204, 21))
    finally:
        shutil.rmtree(tmp, ignore_errors=True)

    out = PROY / "before_after_reconstruction.png"
    sheet.save(out)
    print(json.dumps({"saved": str(out), "size": list(sheet.size)}))


if __name__ == "__main__":
    main()
