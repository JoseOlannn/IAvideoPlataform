#!/usr/bin/env python3
"""Construye comparativa visual Fase 1 (ANTES) vs Fase 2 (DESPUÉS) para los 3 videos."""

from __future__ import annotations

import json
from pathlib import Path
from PIL import Image, ImageDraw

PROJECT_ROOT = Path(__file__).resolve().parent.parent
PROY = PROJECT_ROOT / "public" / "proyectos"
BEFORE = PROY / "_v1_before"


def main() -> None:
    rows = [
        ("A · ANTES (Fase 1) — Egipto", BEFORE / "val-v6-egipto-piramides_contact_sheet.png"),
        ("A · DESPUÉS (Fase 2) — Egipto 3D esculpido + brújula + 12 obreros", PROY / "val-v6-egipto-piramides" / "contact_sheet.png"),
        ("B · ANTES (Fase 1) — Suspenso Noir", BEFORE / "val-v6-suspenso-reloj-medianoche_contact_sheet.png"),
        ("B · DESPUÉS (Fase 2) — Suspenso Noir (cortes <=4.1s + cara 3D)", PROY / "val-v6-suspenso-reloj-medianoche" / "contact_sheet.png"),
        ("C · ANTES (Fase 1) — Educativo Física", BEFORE / "val-v6-educativo-palanca-arquimedes_contact_sheet.png"),
        ("C · DESPUÉS (Fase 2) — Educativo Física (cortes <=4.1s + SkyDome)", PROY / "val-v6-educativo-palanca-arquimedes" / "contact_sheet.png"),
    ]

    w, h = 960, 1706
    header = 44
    canvas = Image.new("RGB", (w, (h + header) * len(rows)), (10, 15, 28))
    draw = ImageDraw.Draw(canvas)

    # Compactar a 960x540 por fila usando recorte horizontal de 3 tiles representativos por contact_sheet
    tile_w, tile_h = 320, 568
    sheet = Image.new("RGB", (tile_w * 3, (tile_h + header) * len(rows)), (10, 15, 28))
    sdraw = ImageDraw.Draw(sheet)

    for idx, (label, path) in enumerate(rows):
        y0 = idx * (tile_h + header)
        bg = (69, 26, 3) if "ANTES" in label else (6, 78, 59)
        sdraw.rectangle([0, y0, tile_w * 3, y0 + header], fill=bg)
        sdraw.text((14, y0 + 14), label, fill=(250, 204, 21))
        if not path.is_file():
            sdraw.text((20, y0 + 120), f"Falta: {path}", fill=(248, 113, 113))
            continue
        im = Image.open(path).convert("RGB")
        cw, ch = im.size
        tw, th = cw // 3, ch // 3
        # Seleccionar 3 escenas clave: fila0-col0, fila0-col2, fila2-col0
        picks = [(0, 0), (2, 0), (0, 2)]
        for c_i, (gx, gy) in enumerate(picks):
            crop = im.crop((gx * tw, gy * th, (gx + 1) * tw, (gy + 1) * th)).resize((tile_w, tile_h))
            sheet.paste(crop, (c_i * tile_w, y0 + header))

    out = PROY / "before_after_reconstruction_v2.png"
    sheet.save(out)
    print(json.dumps({"saved": str(out), "size": list(sheet.size)}))


if __name__ == "__main__":
    main()
