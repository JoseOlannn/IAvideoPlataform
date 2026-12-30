"""Renderiza una tarjeta preview.png estilizada para un blueprint de assets/library/ ($0.00)."""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont


def hex_rgb(value: str, fallback=(56, 189, 248)):
    s = str(value or "").strip().lstrip("#")
    if len(s) == 6:
        try:
            return tuple(int(s[i : i + 2], 16) for i in (0, 2, 4))
        except ValueError:
            return fallback
    return fallback


def load_font(size: int):
    for p in (
        "C:/Windows/Fonts/segoeuib.ttf",
        "C:/Windows/Fonts/arialbd.ttf",
        "C:/Windows/Fonts/segoeui.ttf",
        "C:/Windows/Fonts/arial.ttf",
        "C:/Windows/Fonts/calibrib.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    ):
        if Path(p).exists():
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--blueprint", required=True)
    ap.add_argument("--out", required=True)
    args = ap.parse_args()

    bp = json.loads(Path(args.blueprint).read_text(encoding="utf-8"))
    pal = bp.get("palette", {})
    bg60 = hex_rgb(pal.get("bg60", "#0F172A"), (15, 23, 42))
    mid30 = hex_rgb(pal.get("mid30", "#334155"), (51, 65, 85))
    acc10 = hex_rgb(pal.get("accent10", "#F59E0B"), (245, 158, 11))

    w, h = 480, 320
    img = Image.new("RGB", (w, h), bg60)
    dr = ImageDraw.Draw(img)

    # Gradiente de fondo sutil
    for y in range(h):
        k = y / max(1, h - 1)
        col = tuple(int(bg60[i] * (1 - k * 0.35) + mid30[i] * (k * 0.35)) for i in range(3))
        dr.line([(0, y), (w, y)], fill=col)

    # Ilustración de silueta según tipo de blueprint
    btype = bp.get("type", "prop_subject")
    if btype == "world":
        # Horizonte + agua + pirámides/estructuras
        dr.rectangle([0, 190, w, h], fill=mid30)
        for prim in bp.get("primitives", [])[:8]:
            px = int(w * 0.5 + float(prim.get("pos", [0, 0, 0])[0]) * 38)
            ps = prim.get("size", [1, 1, 1])
            pw = max(16, int(float(ps[0]) * 26))
            ph = max(18, int(float(ps[1]) * 26))
            py = 215 - ph
            col = hex_rgb(prim.get("color", pal.get("mid30", "#475569")), mid30)
            if prim.get("kind") == "stepped_pyramid":
                for st in range(3):
                    sw = int(pw * (1 - st * 0.25))
                    sh = max(8, ph // 3)
                    dr.rectangle([px - sw // 2, 215 - (st + 1) * sh, px + sw // 2, 215 - st * sh], fill=col)
            elif prim.get("kind") == "water_plane":
                dr.rectangle([0, 212, w, 260], fill=col)
            else:
                dr.rectangle([px - pw // 2, py, px + pw // 2, 215], fill=col, outline=acc10, width=1)
    elif btype == "character":
        dr.ellipse([w // 2 - 42, 72, w // 2 + 42, 156], fill=hex_rgb(bp.get("skinTone", "#C68642")), outline=acc10, width=2)
        dr.rounded_rectangle([w // 2 - 52, 158, w // 2 + 52, 244], radius=18, fill=mid30, outline=acc10, width=2)
    else:
        for i, prim in enumerate(bp.get("primitives", [])[:5]):
            col = hex_rgb(prim.get("color", pal.get("accent10", "#F59E0B")), acc10)
            ox = w // 2 - 70 + i * 32
            dr.rounded_rectangle([ox, 118, ox + 52, 206], radius=10, fill=col, outline=(248, 250, 252), width=2)

    # Barra superior y etiquetas
    dr.rectangle([0, 0, w, 44], fill=(11, 18, 32))
    dr.text((14, 12), f"{btype.upper()}  ·  {str(bp.get('name', bp.get('id', '')))[:28]}", fill=(248, 250, 252), font=load_font(16))
    # Muestras de paleta 60-30-10
    for idx, c in enumerate((bg60, mid30, acc10)):
        dr.rectangle([14 + idx * 36, h - 38, 42 + idx * 36, h - 14], fill=c, outline=(248, 250, 252), width=1)
    tags_txt = ", ".join(bp.get("tags", [])[:4])
    dr.text((130, h - 34), f"Tags: {tags_txt}", fill=(203, 213, 225), font=load_font(13))

    out_path = Path(args.out)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    img.save(out_path)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
