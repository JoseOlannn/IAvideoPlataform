---
name: validacion-qc
description: Valida el JSON de escenas antes de renderizar (catálogo STYLE.md v3.0, zonas seguras, escala >=35%, ritmo <=3s estático, banners <=6 palabras, tarjetas <=2 datos) y el MP4 final con ffprobe.
---

# Skill: `validacion-qc`

## Entradas
- Pre-render: `public/proyectos/<slug>/scenes.json` + `timestamps.json`.
- Post-render: `public/proyectos/<slug>/final.mp4` + `audio_report.json`.

## Salidas
- Pre-render: stdout JSON `{ valid, sceneCount, errors }` (`exit 0` PASS / `exit 2` FAIL).
- Post-render: `public/proyectos/<slug>/qc_report.json` + `contact_sheet.png` (3×3).

## Procedimiento
1. **Gate pre-render obligatorio** (bloquea render si falla):
   ```bash
   node scripts/validate_scenes.mjs --slug <slug> --strict-rhythm
   ```
   Rechaza escenas con:
   - Huecos o traslapes de tiempo, o desfase `> 500 ms` respecto a `timestamps.json`.
   - `background_id`, `camera_motion`, `transition`, `effect_id`, `banner_style`, `expression`, `pose`, `outfit`, `accessory`, `props_json[].id` o `sfx_cue` fuera de `STYLE.md` v3.0.
   - Props fuera de zona segura (`x` fuera de `6..94` o `y` fuera de `12..88`).
   - Personaje parlante con `scale < 0.98` (`< 35 %` del alto en `9:16`).
   - Escena `> 3 000 ms` completamente estática (`static`, sin movimiento, sin prop animado, sin tarjeta ni banner).
   - Escena `> 4 500 ms` (`--strict-rhythm`) o `> 6 000 ms` (estándar).
   - Banner con **`> 6 palabras`**.
   - Tarjeta de datos (`bar_chart` o `timeline`) con **`> 2 datos`**.
2. **Gate post-render obligatorio** (`ffprobe` + `ffmpeg` + hoja de contacto):
   ```bash
   python scripts/qc_video.py --slug <slug> --aspect-ratio 9:16
   ```
   Verifica dimensiones exactas (`1080×1920`, `1920×1080` o `1080×1080`), `30 fps`, códecs H.264/AAC, duración ≈ `timestamps.json`, audio presente y no mudo, pico seguro, ausencia de frames negros y variación visual real.
3. **Inspección visual**: revisa `public/proyectos/<slug>/contact_sheet.png` con `read_file` antes de marcar `renderizado`.

## Checklist de calidad
- [ ] ¿`validate_scenes.mjs --strict-rhythm` devuelve `valid: true` (`exit 0`)?
- [ ] ¿`qc_video.py` devuelve `passed: true` (`exit 0`)?
- [ ] ¿Se inspeccionó `contact_sheet.png` y no hay textos cortados ni fondos vacíos?
- [ ] ¿Ninguna etapa se marca `renderizado` si falla algún gate?
