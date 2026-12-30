#!/usr/bin/env python3
"""IAvideoPlataform 9.0 — Genera tiras de los primeros 5 segundos, hojas de contacto 3x3,
panel maestro de 7 géneros y comparativa visual Before (v7.0) vs After (v9.0).
"""

from __future__ import annotations

import json
import subprocess
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
PROJECTS = ROOT / "public" / "proyectos"

V9_SPECS = [
    ("val-v9-historia-misterio", "HISTORIA", "outcome_hook"),
    ("val-v9-suspenso-hospital", "SUSPENSO", "mystery_hook"),
    ("val-v9-educativo-fabrica-chips", "EDUCATIVO", "curiosity_hook"),
    ("val-v9-comedia-cocina", "COMEDIA", "action_hook"),
    ("val-v9-scifi-estacion-espacial", "SCI-FI", "shock_hook"),
    ("val-v9-curiosidades-dato", "CURIOSIDADES", "contradiction_hook"),
    ("val-v9-emocional-giro", "EMOCIONAL", "emotional_hook"),
]

BEFORE_AFTER_PAIRS = [
    ("HISTORIA", "val-v7-historia-castillo", "val-v9-historia-misterio"),
    ("SUSPENSO", "val-v7-suspenso-hospital", "val-v9-suspenso-hospital"),
    ("EDUCATIVO", "val-v7-educativo-fabrica-chips", "val-v9-educativo-fabrica-chips"),
    ("COMEDIA", "val-v7-comedia-cocina", "val-v9-comedia-cocina"),
    ("SCI-FI", "val-v7-scifi-estacion-europa", "val-v9-scifi-estacion-espacial"),
]


def find_ffmpeg() -> str:
    remotion = ROOT / "node_modules" / "@remotion"
    if remotion.exists():
        for d in remotion.iterdir():
            if not d.name.startswith("compositor-"):
                continue
            for name in ("ffmpeg.exe", "ffmpeg"):
                cand = d / name
                if cand.is_file():
                    return str(cand)
    return "ffmpeg"


def find_ffprobe() -> str:
    remotion = ROOT / "node_modules" / "@remotion"
    if remotion.exists():
        for d in remotion.iterdir():
            if not d.name.startswith("compositor-"):
                continue
            for name in ("ffprobe.exe", "ffprobe"):
                cand = d / name
                if cand.is_file():
                    return str(cand)
    return "ffprobe"


def load_font(size: int) -> ImageFont.ImageFont:
    for p in (
        "C:/Windows/Fonts/arialbd.ttf",
        "C:/Windows/Fonts/segoeuib.ttf",
        "C:/Windows/Fonts/arial.ttf",
    ):
        if Path(p).is_file():
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                pass
    return ImageFont.load_default()


def get_duration(ffprobe: str, mp4: Path) -> float:
    cmd = [
        ffprobe, "-v", "error", "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1", str(mp4),
    ]
    res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=False)
    try:
        return float(res.stdout.decode("utf-8", errors="replace").strip())
    except Exception:
        return 25.0


def extract_frame(ffmpeg: str, mp4: Path, sec: float, out_png: Path, width: int = 360) -> Image.Image:
    cmd = [
        ffmpeg, "-y", "-v", "error", "-ss", f"{sec:.2f}", "-i", str(mp4),
        "-frames:v", "1", "-vf", f"scale={width}:-1", str(out_png),
    ]
    subprocess.run(cmd, check=False)
    if out_png.is_file():
        return Image.open(out_png).convert("RGB")
    return Image.new("RGB", (width, int(width * 16 / 9)), (15, 23, 42))


def main() -> None:
    ffmpeg = find_ffmpeg()
    ffprobe = find_ffprobe()
    tmp = PROJECTS / "_v9_tmp_frames"
    tmp.mkdir(parents=True, exist_ok=True)
    f_title = load_font(28)
    f_sub = load_font(18)
    f_small = load_font(15)

    audit_rows: list[tuple[str, str, list[Image.Image]]] = []

    for slug, label, hook in V9_SPECS:
        pdir = PROJECTS / slug
        mp4 = pdir / "final.mp4"
        if not mp4.is_file():
            print(f"Skipping missing {mp4}")
            continue

        # 1. Tira de los primeros 5 segundos (0.2s, 1.2s, 2.4s, 3.6s, 4.8s)
        ts_5s = [0.2, 1.2, 2.4, 3.6, 4.8]
        tw, th = 270, 480
        strip = Image.new("RGB", (tw * len(ts_5s) + 20 * (len(ts_5s) + 1), th + 92), (10, 15, 30))
        d = ImageDraw.Draw(strip)
        d.text((20, 14), f"{label} — {slug}  |  Hook: {hook}  |  PRIMEROS 5 SEGUNDOS", fill=(250, 204, 21), font=f_sub)
        for i, sec in enumerate(ts_5s):
            fr = extract_frame(ffmpeg, mp4, sec, tmp / f"{slug}_5s_{i}.png", width=tw)
            fr = fr.resize((tw, th), Image.Resampling.LANCZOS)
            x = 20 + i * (tw + 20)
            strip.paste(fr, (x, 54))
            d.rectangle([x, 54, x + 84, 82], fill=(2, 6, 23))
            d.text((x + 8, 59), f"{sec:.1f}s", fill=(248, 250, 252), font=f_small)
        strip.save(pdir / "first_5s_strip.png")

        # 2. Hoja de contacto 3x3 de todo el video
        dur = get_duration(ffprobe, mp4)
        cw, ch = 300, 533
        sheet = Image.new("RGB", (cw * 3 + 64, ch * 3 + 120), (10, 15, 30))
        ds = ImageDraw.Draw(sheet)
        ds.text((16, 14), f"CONTINUIDAD 3x3 — {label} ({slug}, {dur:.1f}s, {hook})", fill=(56, 189, 248), font=f_sub)
        rep_frames: list[Image.Image] = []
        for idx in range(9):
            sec = min(max(0.2, (idx + 0.3) / 9.2 * dur), max(0.2, dur - 0.3))
            fr = extract_frame(ffmpeg, mp4, sec, tmp / f"{slug}_cs_{idx}.png", width=cw).resize((cw, ch), Image.Resampling.LANCZOS)
            if idx in (0, 3, 7):
                rep_frames.append(fr.copy())
            col = idx % 3
            row = idx // 3
            x = 16 + col * (cw + 16)
            y = 54 + row * (ch + 16)
            sheet.paste(fr, (x, y))
            ds.rectangle([x, y, x + 82, y + 26], fill=(2, 6, 23))
            ds.text((x + 6, y + 4), f"{sec:.1f}s", fill=(250, 204, 21), font=f_small)
        sheet.save(pdir / "contact_sheet.png")
        audit_rows.append((label, hook, rep_frames))

    # 3. Panel maestro 7 géneros (3 frames por fila)
    if audit_rows:
        aw, ah = 210, 373
        cols = 3
        panel = Image.new("RGB", (260 + cols * (aw + 14) + 20, 80 + len(audit_rows) * (ah + 22)), (8, 12, 24))
        dp = ImageDraw.Draw(panel)
        dp.text((22, 20), "IAvideoPlataform 9.0 — 7 GÉNEROS & 7 ESTRATEGIAS DE HOOK (1080×1920 @ 30fps, $0.00)", fill=(250, 204, 21), font=f_title)
        for r_i, (label, hook, frames) in enumerate(audit_rows):
            y = 76 + r_i * (ah + 22)
            dp.text((22, y + 140), label, fill=(248, 250, 252), font=f_sub)
            dp.text((22, y + 168), hook, fill=(56, 189, 248), font=f_small)
            for c_i, fr in enumerate(frames[:3]):
                x = 260 + c_i * (aw + 14)
                panel.paste(fr.resize((aw, ah), Image.Resampling.LANCZOS), (x, y))
        panel.save(PROJECTS / "v9_seven_genres_audit.png")

    # 4. Comparativa real Before (v7.0) vs After (v9.0) en primeros 5 segundos (0.3s, 2.0s, 4.2s)
    ba_times = [0.3, 2.0, 4.2]
    bw, bh = 185, 329
    row_h = bh + 44
    ba_img = Image.new("RGB", (175 + 6 * (bw + 10) + 50, 110 + len(BEFORE_AFTER_PAIRS) * row_h), (8, 12, 24))
    dba = ImageDraw.Draw(ba_img)
    dba.text((20, 18), "BEFORE (v7.0) vs AFTER (v9.0) — PRIMEROS 5 SEGUNDOS (0.3s · 2.0s · 4.2s)", fill=(250, 204, 21), font=f_title)
    dba.text((195, 62), "BEFORE: Motor 7.0", fill=(248, 113, 113), font=f_sub)
    dba.text((195 + 3 * (bw + 10) + 32, 62), "AFTER: Viral Hook & Retention Engine 9.0", fill=(74, 222, 128), font=f_sub)

    for r_i, (label, v7_slug, v9_slug) in enumerate(BEFORE_AFTER_PAIRS):
        y = 100 + r_i * row_h
        dba.text((20, y + 140), label, fill=(248, 250, 252), font=f_sub)
        mp4_7 = PROJECTS / v7_slug / "final.mp4"
        mp4_9 = PROJECTS / v9_slug / "final.mp4"
        for i, sec in enumerate(ba_times):
            x7 = 175 + i * (bw + 10)
            if mp4_7.is_file():
                f7 = extract_frame(ffmpeg, mp4_7, sec, tmp / f"ba7_{r_i}_{i}.png", width=bw).resize((bw, bh), Image.Resampling.LANCZOS)
                ba_img.paste(f7, (x7, y))
            dba.text((x7 + 6, y + 6), f"v7 {sec:.1f}s", fill=(252, 165, 165), font=f_small)

            x9 = 175 + 3 * (bw + 10) + 32 + i * (bw + 10)
            if mp4_9.is_file():
                f9 = extract_frame(ffmpeg, mp4_9, sec, tmp / f"ba9_{r_i}_{i}.png", width=bw).resize((bw, bh), Image.Resampling.LANCZOS)
                ba_img.paste(f9, (x9, y))
            dba.text((x9 + 6, y + 6), f"v9 {sec:.1f}s", fill=(134, 239, 172), font=f_small)

    ba_img.save(PROJECTS / "v9_before_after_comparison.png")

    # Limpieza de frames temporales
    for f in tmp.glob("*.png"):
        try:
            f.unlink()
        except Exception:
            pass
    try:
        tmp.rmdir()
    except Exception:
        pass
    print("✅ Imágenes de comparación y hojas de contacto v9.0 generadas correctamente.")


if __name__ == "__main__":
    main()
