---
name: validacion-qc
description: Valida escenas contra Sistema 4.0 (personaje >=50%, prop >=60%, <=3 elementos, plano lejano <=2s, ritmo <=3.2s, banners <=6 palabras, tarjetas <=2 datos) y el MP4 final con ffprobe.
---

# Skill: `validacion-qc` (Sistema 4.0)

## Gates Obligatorios
1. **Pre-render (`exit 0` obligatorio)**:
   ```bash
   node scripts/validate_scenes.mjs --slug <slug> --strict-rhythm
   ```
   Rechaza escenas con:
   - Huecos/traslapes de tiempo o desfase `> 500 ms` del audio.
   - Valores fuera del catálogo cerrado `STYLE.md` v4.0 (incluyendo 26 props con `tierra` y `cerebro`).
   - Personaje parlante **`< 50 %` del alto** (`scale < 0.98`).
   - Prop clave **`< 60 %` del ancho** (`scale < 0.94`).
   - **Más de 3 elementos visuales** (`personajes + props + banner + tarjeta > 3`).
   - Plano `wide`/`establishing` **`> 2 000 ms`** (`--strict-rhythm`).
   - Escena **`> 3 200 ms`** (`--strict-rhythm`) o escena estática `> 3 000 ms`.
   - Banner `> 6` palabras o tarjeta `> 2` datos/pasos.
2. **Post-render (`exit 0` obligatorio)**:
   ```bash
   python scripts/qc_video.py --slug <slug> --aspect-ratio 9:16
   ```
   Inspecciona `contact_sheet.png` con `read_file`: prueba de miniatura móvil (sujeto gigante, prop claro, cero espacio muerto).
