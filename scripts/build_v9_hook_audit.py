#!/usr/bin/env python3
"""IAvideoPlataform v9.0 — Tira de auditoría cuadro por cuadro del gancho (0.0s–2.8s)
y hojas de contacto 3x3 para `val-v9-gato-gravedad` y `val-v9-ciega-aviones-ruta`
comparados contra el baseline `val-v8-comic-gato-gravedad`."""

from __future__ import annotations

import subprocess
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
PROJECTS = ROOT / "public" / "proyectos"
HOOK_TIMES = [0.0, 0.5, 1.2, 2.0, 2.8]
HOOK_ROWS = [
    ("v8 BASELINE (GATO)", "val-v8-comic-gato-gravedad", (248, 113, 113)),
    ("v9.0 GATO (comic_3d)", "val-v9-gato-gravedad", (74, 222, 128)),
    ("v9.0 PRUEBA CIEGA (AVIÓN)", "val-v9-ciega-aviones-ruta", (56, 189, 248)),
]


def find_bin(name: str) -> str:
    rem = ROOT / "node_modules" / "@remotion"
    if rem.exists():
        for d in rem.iterdir():
            if not d.name.startswith("compositor-"):
                continue
            for cand in (f"{name}.exe", name):
                p = d / cand
                if p.is_file():
                    return str(p)
    return name


def load_font(sz: int) -> ImageFont.ImageFont:
    for fp in ("C:/Windows/Fonts/arialbd.ttf", "C:/Windows/Fonts/segoeuib.ttf", "C:/Windows/Fonts/arial.ttf"):
        if Path(fp).is_file():
            try:
                return ImageFont.truetype(fp, sz)
            except Exception:
                pass
    return ImageFont.load_default()


def probe_dur(ffprobe: str, mp4: Path) -> float:
    r = subprocess.run(
        [ffprobe, "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", str(mp4)],
        stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=False,
    )
    try:
        return float(r.stdout.decode("utf-8", errors="replace").strip())
    except Exception:
        return 28.0


def grab(ffmpeg: str, mp4: Path, sec: float, out_png: Path, w: int) -> Image.Image:
    subprocess.run(
        [ffmpeg, "-y", "-v", "error", "-ss", f"{sec:.2f}", "-i", str(mp4), "-frames:v", "1", "-vf", f"scale={w}:-1", str(out_png)],
        check=False,
    )
    if out_png.is_file():
        return Image.open(out_png).convert("RGB")
    return Image.new("RGB", (w, int(w * 16 / 9)), (15, 23, 42))


def main() -> None:
    ffmpeg = find_bin("ffmpeg")
    ffprobe = find_bin("ffprobe")
    tmp = PROJECTS / "_v9_hook_tmp"
    tmp.mkdir(parents=True, exist_ok=True)
    f_title = load_font(26)
    f_sub = load_font(18)
    f_sm = load_font(15)

    tw, th = 220, 391
    canvas = Image.new("RGB", (265 + len(HOOK_TIMES) * (tw + 14) + 20, 96 + len(HOOK_ROWS) * (th + 34)), (8, 12, 24))
    dc = ImageDraw.Draw(canvas)
    dc.text((20, 20), "AUDITORÍA DEL GANCHO 0.0s – 2.8s  |  v8 BASELINE vs v9.0 VISUAL-FIRST", fill=(250, 204, 21), font=f_title)

    for r_idx, (label, slug, color) in enumerate(HOOK_ROWS):
        mp4 = PROJECTS / slug / "final.mp4"
        y = 80 + r_idx * (th + 34)
        dc.text((20, y + 165), label, fill=color, font=f_sub)
        dc.text((20, y + 193), slug, fill=(148, 163, 184), font=f_sm)
        if not mp4.is_file():
            dc.text((265, y + 175), "NO RENDERIZADO", fill=(248, 113, 113), font=f_sub)
            continue
        for c_idx, sec in enumerate(HOOK_TIMES):
            x = 265 + c_idx * (tw + 14)
            fr = grab(ffmpeg, mp4, sec, tmp / f"{slug}_h_{c_idx}.png", tw).resize((tw, th), Image.Resampling.LANCZOS)
            canvas.paste(fr, (x, y))
            dc.rectangle([x, y, x + 78, y + 26], fill=(2, 6, 23))
            dc.text((x + 6, y + 4), f"t={sec:.1f}s", fill=color, font=f_sm)
    canvas.save(PROJECTS / "v9_hook_0_to_3s_audit.png")

    for slug in ("val-v9-gato-gravedad", "val-v9-ciega-aviones-ruta"):
        mp4 = PROJECTS / slug / "final.mp4"
        if not mp4.is_file():
            continue
        dur = probe_dur(ffprobe, mp4)
        cw, ch = 300, 533
        sheet = Image.new("RGB", (cw * 3 + 64, ch * 3 + 110), (10, 15, 30))
        ds = ImageDraw.Draw(sheet)
        ds.text((16, 14), f"HOJA DE CONTACTO 3x3 — {slug} ({dur:.1f}s)", fill=(250, 204, 21), font=f_sub)
        for i in range(9):
            sec = min(max(0.1, (i + 0.25) / 9.1 * dur), max(0.2, dur - 0.25))
            fr = grab(ffmpeg, mp4, sec, tmp / f"{slug}_c_{i}.png", cw).resize((cw, ch), Image.Resampling.LANCZOS)
            x = 16 + (i % 3) * (cw + 16)
            y = 54 + (i // 3) * (ch + 16)
            sheet.paste(fr, (x, y))
            ds.rectangle([x, y, x + 76, y + 26], fill=(2, 6, 23))
            ds.text((x + 6, y + 4), f"{sec:.1f}s", fill=(250, 204, 21), font=f_sm)
        sheet.save(PROJECTS / slug / "contact_sheet.png")

    for f in tmp.glob("*.png"):
        try:
            f.unlink()
        except Exception:
            pass
    try:
        tmp.rmdir()
    except Exception:
        pass
    print("✅ v9_hook_0_to_3s_audit.png y contact_sheet.png generados.")


if __name__ == "__main__":
    main()
