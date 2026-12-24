---
name: crear-video
description: Fábrica autónoma IAvideo Studio 3.0 (COSTO $0): orquesta los 12 skills (.agents/skills/) desde idea hasta render Remotion, QC con ffprobe + contact_sheet.png y paquete de publicación con reanudación por etapa.
---

# Skill Orquestador: `crear-video` (Sistema 3.0 · COSTO $0)

## Uso
```
/crear-video "<tema>" [short|long|historia] [9:16|16:9|1:1]
```

## Reglas Innegociables
- **Costo $0**: prohibidas APIs de pago y librerías de audio pagadas.
- **Contrato único**: todo se valida contra [`STYLE.md`](../../../STYLE.md) v3.0.
- **Supabase solo texto/JSON**: archivos pesados (`.mp3`, `.mp4`, `timestamps.json`, `thumbnail.png`, `contact_sheet.png`) viven en `public/proyectos/<slug>/`.
- **Reanudación real**: cada etapa registra estado en `pipeline_state.json` / `workflow_runs` vía `scripts/pipeline_runner.mjs`. Si falla una etapa, se reanuda desde esa etapa, no desde cero.

## Flujo Orquestado (10 Etapas → Skills Especialistas)

| # | Etapa | Skill / Script | Salida |
| --- | --- | --- | --- |
| 1 | `idea` | Análisis de tema + verificación | `slug`, formato (`9:16`/`16:9`/`1:1`), ángulo original |
| 2 | `guion` | [`guionista-viral`](../guionista-viral/SKILL.md) | `script.txt` con gancho `< 3 s` y marcas `[PAUSA]`, `[BANNER]`, `[SFX]`, `[MUSICA]` |
| 3 | `voz` | [`audio-y-sonido`](../audio-y-sonido/SKILL.md) → `scripts/generar_voz.py` | `audio.mp3`, `timestamps.json`, `subtitles.srt`, `script_cues.json` |
| 4 | `storyboard` | [`director-visual`](../director-visual/SKILL.md) + [`disenador-escenas`](../disenador-escenas/SKILL.md) + [`personajes`](../personajes/SKILL.md) + [`subtitulos-y-banners`](../subtitulos-y-banners/SKILL.md) + [`camara-y-transiciones`](../camara-y-transiciones/SKILL.md) | `scenes.json` (cambio visual cada `2–3.5 s`, protagonist fijo `scale >= 0.98`, props seguros, banners ≤ 6 palabras, tarjetas 85 % ≤ 2 datos) |
| 5 | `validacion` | [`validacion-qc`](../validacion-qc/SKILL.md) → `node scripts/validate_scenes.mjs --slug <slug> --strict-rhythm` | Gate pre-render **`exit 0`** (bloquea si falla) |
| 6 | `escenas` | `node scripts/db_helper.mjs` (`upsert-project` + `replace-scenes`) | Proyecto y escenas en Supabase |
| 7 | `audio` | [`audio-y-sonido`](../audio-y-sonido/SKILL.md) → `python scripts/audio_engine.py --slug <slug> --scenes-file ...` | `audio_mix.mp3` + `audio_report.json` (`passed: true`) |
| 8 | `render` | Remotion CLI (`npx remotion render`) o `node scripts/render_long.mjs` (historias `8–12 min` por segmentos) usando **`audioUrl: "/proyectos/<slug>/audio_mix.mp3"`** | `public/proyectos/<slug>/final.mp4` |
| 9 | `qc` | [`validacion-qc`](../validacion-qc/SKILL.md) → `python scripts/qc_video.py --slug <slug> --aspect-ratio <ratio>` + inspección visual `read_file` de `contact_sheet.png` | `qc_report.json` (`passed: true`) + `contact_sheet.png` |
| 10 | `paquete` | [`publicar`](../publicar/SKILL.md) | `thumbnail.png` + `publishing_package.json` + estado `en_revision` o `renderizado` |

*(Después de publicar, usa [`analizar`](../analizar/SKILL.md) para registrar métricas reales sin inventar datos.)*

## Comandos Clave
```bash
# 1. Voz + directivas sin leer marcas
python scripts/generar_voz.py --slug <slug> --text-file public/proyectos/<slug>/script.txt

# 2. Gate pre-render estricto (OBLIGATORIO antes de renderizar)
node scripts/validate_scenes.mjs --slug <slug> --strict-rhythm

# 3. Audio profesional (voz + música por mood + SFX + ducking + loudnorm)
python scripts/audio_engine.py --slug <slug> --music-mood <tension|calma|epica|curiosidad> --scenes-file public/proyectos/<slug>/scenes.json

# 4. Persistencia Supabase
node scripts/db_helper.mjs upsert-project --file public/proyectos/<slug>/_project.json
node scripts/db_helper.mjs replace-scenes --slug <slug> --file public/proyectos/<slug>/scenes.json

# 5. Render final (9:16 = MainVideo, 16:9 = MainVideoLandscape, 1:1 = MainVideoSquare)
npx remotion render src/remotion/index.ts MainVideo public/proyectos/<slug>/final.mp4 --props=public/proyectos/<slug>/_render_props.json --codec=h264 --concurrency=2

# 6. QC post-render + hoja de contacto 3x3
python scripts/qc_video.py --slug <slug> --aspect-ratio 9:16
```

## Checklist Final
- [ ] `validate_scenes.mjs --strict-rhythm` → `valid: true`.
- [ ] `audio_report.json` → `passed: true` con música audible y pico `<= 0.5 dBFS`.
- [ ] `_render_props.json` apunta a **`audio_mix.mp3`**, NO al `audio.mp3` crudo.
- [ ] `qc_report.json` → `passed: true` (dimensiones, 30 fps, H.264/AAC, duración, volumen, sin frames negros, variación visual).
- [ ] `contact_sheet.png` inspeccionado visualmente con `read_file`.
- [ ] Enlace directo entregado: `http://localhost:3000/proyecto/<id>`.
