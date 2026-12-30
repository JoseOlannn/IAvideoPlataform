"""Genera hojas de contacto 3x3 y comparativas visuales para IAvideoPlataform 10.0."""

from __future__ import annotations

import json
import subprocess
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
PROJECTS = ROOT / "public" / "proyectos"

def find_ffmpeg() -> str:
    for entry in (ROOT / "node_modules" / "@remotion").glob("compositor-*"):
        for name in ("ffmpeg.exe", "ffmpeg"):
            cand = entry / name
            if cand.exists():
                return str(cand)
    return "ffmpeg"

FFMPEG = find_ffmpeg()

def extract_frame(mp4: Path, t_sec: float, out_path: Path) -> Image.Image:
    subprocess.run(
        [FFMPEG, "-y", "-ss", f"{t_sec:.2f}", "-i", str(mp4), "-frames:v", "1", "-q:v", "2", str(out_path)],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        check=True,
    )
    return Image.open(out_path).convert("RGB")

def load_font(size: int):
    for p in ("C:/Windows/Fonts/arialbd.ttf", "C:/Windows/Fonts/segoeui.ttf"):
        if Path(p).exists():
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()

def build_contact_sheet(slug: str) -> None:
    d = PROJECTS / slug
    mp4 = d / "final.mp4"
    if not mp4.exists():
        return
    qc_nv = json.loads((d / "narrative_visual_qc.json").read_text(encoding="utf-8")) if (d / "narrative_visual_qc.json").exists() else {}
    dur = float(qc_nv.get("dimensions", {}).get("A_technicalQuality", {}).get("videoInfo", {}).get("durationSec", 22.0))
    tmp = d / "_cs_tmp"
    tmp.mkdir(exist_ok=True)
    tw, th, pad, top_h = 270, 480, 12, 56
    canvas = Image.new("RGB", (tw * 3 + pad * 4, th * 3 + pad * 4 + top_h), (12, 17, 29))
    draw = ImageDraw.Draw(canvas)
    f_title = load_font(22)
    f_lbl = load_font(16)
    draw.text((pad, 14), f"CREATIVE UNIVERSE 10.0 — {slug} ({dur:.1f}s)", fill=(250, 204, 21), font=f_title)
    for i in range(9):
        t = min(max(0.2, (i + 0.5) * dur / 9.0), max(0.2, dur - 0.3))
        img = extract_frame(mp4, t, tmp / f"f{i}.jpg").resize((tw, th), Image.Resampling.LANCZOS)
        x = pad + (i % 3) * (tw + pad)
        y = top_h + pad + (i // 3) * (th + pad)
        canvas.paste(img, (x, y))
        draw.rectangle([x, y, x + 78, y + 26], fill=(15, 23, 42))
        draw.text((x + 8, y + 4), f"{t:.1f}s", fill=(248, 250, 252), font=f_lbl)
    canvas.save(d / "contact_sheet.png")
    for p in tmp.glob("*.jpg"):
        p.unlink(missing_ok=True)
    tmp.rmdir()

def build_showcase() -> None:
    items = [
        ("val-v10-medieval", "Medieval (cinematic)"),
        ("val-v10-suspenso", "Suspenso (realistic)"),
        ("val-v10-scifi", "Sci-Fi (anime)"),
        ("val-v10-comedia", "Comedia (stop_motion)"),
        ("val-v10-educativo", "Educativo (documentary)"),
        ("val-v10-fantasia", "Fantasía (stylized)"),
        ("val-v10-emocional", "Emocional (cinematic)"),
    ]
    tw, th, pad, top_h = 250, 444, 14, 72
    cols = 4
    rows = 2
    canvas = Image.new("RGB", (tw * cols + pad * (cols + 1), th * rows + pad * (rows + 1) + top_h), (10, 14, 24))
    draw = ImageDraw.Draw(canvas)
    f_title = load_font(26)
    f_lbl = load_font(16)
    f_sub = load_font(13)
    draw.text((pad, 18), "IAvideoPlataform 10.0 — CREATIVE UNIVERSE SHOWCASE (7 GÉNEROS · $0.00)", fill=(250, 204, 21), font=f_title)
    tmp = PROJECTS / "_v10_tmp"
    tmp.mkdir(exist_ok=True)
    for idx, (slug, label) in enumerate(items):
        mp4 = PROJECTS / slug / "final.mp4"
        if not mp4.exists():
            continue
        img = extract_frame(mp4, 3.2, tmp / f"{slug}.jpg").resize((tw, th), Image.Resampling.LANCZOS)
        x = pad + (idx % cols) * (tw + pad)
        y = top_h + pad + (idx // cols) * (th + pad)
        canvas.paste(img, (x, y))
        draw.rectangle([x, y, x + tw, y + 40], fill=(15, 23, 42))
        draw.text((x + 8, y + 4), label, fill=(56, 189, 248), font=f_lbl)
        man_p = PROJECTS / slug / "universe_manifest.json"
        if man_p.exists():
            man = json.loads(man_p.read_text(encoding="utf-8"))
            wname = man.get("worlds", [{}])[0].get("archetype", "")
            sp = ",".join(c.get("species", "") for c in man.get("characters", []))
            draw.text((x + 8, y + 22), f"{wname} | {sp}", fill=(226, 232, 240), font=f_sub)
    # Panel resumen en celda 8
    x = pad + 3 * (tw + pad)
    y = top_h + pad + 1 * (th + pad)
    draw.rectangle([x, y, x + tw, y + th], fill=(15, 23, 42), outline=(56, 189, 248), width=2)
    draw.text((x + 18, y + 36), "UNIVERSE 10.0", fill=(250, 204, 21), font=load_font(22))
    for li, txt in enumerate([
        "7 especies distintas",
        "21 arquetipos de mundo",
        "13 categorías de objeto",
        "Archivos GLB v2 reales",
        "Memoria persistente",
        "Reuso fiel por UUID",
        "Costo real: $0.00",
        "Sin IA neuronal falsa",
    ]):
        draw.text((x + 18, y + 92 + li * 34), f"• {txt}", fill=(226, 232, 240), font=f_lbl)
    canvas.save(PROJECTS / "v10_universe_showcase.png")
    for p in tmp.glob("*.jpg"):
        p.unlink(missing_ok=True)
    tmp.rmdir()

def build_reuse_comparison() -> None:
    s1 = PROJECTS / "val-v10-fantasia" / "final.mp4"
    s2 = PROJECTS / "val-v10-reuso-continuacion" / "final.mp4"
    if not s1.exists() or not s2.exists():
        return
    tw, th, pad, top_h = 260, 462, 14, 72
    times = [1.5, 4.5, 8.5, 13.0]
    canvas = Image.new("RGB", (tw * len(times) + pad * (len(times) + 1) + 210, th * 2 + pad * 3 + top_h), (10, 14, 24))
    draw = ImageDraw.Draw(canvas)
    f_title = load_font(24)
    f_lbl = load_font(16)
    draw.text((pad, 18), "VERIFICACIÓN DE REUSO DELIBERADO — MISMA IDENTIDAD / NUEVA ZONA, CLIMA Y LUZ", fill=(250, 204, 21), font=f_title)
    tmp = PROJECTS / "_v10_reuse_tmp"
    tmp.mkdir(exist_ok=True)
    for row, (slug, label, color) in enumerate([
        ("val-v10-fantasia", "ORIGINAL\nval-v10-fantasia\n(stylized · día)", (74, 222, 128)),
        ("val-v10-reuso-continuacion", "REUSO FIEL\nreuso-continuacion\n(cinematic · noche/lluvia)", (56, 189, 248)),
    ]):
        y = top_h + pad + row * (th + pad)
        draw.text((pad, y + 18), label, fill=color, font=f_lbl)
        mp4 = PROJECTS / slug / "final.mp4"
        for ci, t in enumerate(times):
            img = extract_frame(mp4, t, tmp / f"{slug}_{ci}.jpg").resize((tw, th), Image.Resampling.LANCZOS)
            x = 210 + pad + ci * (tw + pad)
            canvas.paste(img, (x, y))
            draw.rectangle([x, y, x + 70, y + 26], fill=(15, 23, 42))
            draw.text((x + 8, y + 4), f"{t:.1f}s", fill=(248, 250, 252), font=f_lbl)
    canvas.save(PROJECTS / "v10_reuse_comparison.png")
    for p in tmp.glob("*.jpg"):
        p.unlink(missing_ok=True)
    tmp.rmdir()

def main() -> None:
    for slug in [
        "val-v10-medieval", "val-v10-suspenso", "val-v10-scifi", "val-v10-comedia",
        "val-v10-educativo", "val-v10-fantasia", "val-v10-emocional", "val-v10-reuso-continuacion",
    ]:
        build_contact_sheet(slug)
    build_showcase()
    build_reuse_comparison()
    print("✅ v10_universe_showcase.png, v10_reuse_comparison.png y contact_sheet.png generados.")

if __name__ == "__main__":
    main()
