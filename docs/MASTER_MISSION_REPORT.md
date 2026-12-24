# Reporte Maestro — IAvideoPlataform 3.0 (Costo $0)

Fecha: `2026-12-24`  
Rama local: `main` (commits por hito, **sin `git push`**)  
Regla cumplida: **Costo $0** (cero APIs de pago, cero librerías de audio pagadas, Supabase Free solo para texto/JSON).

---

## 1. Resumen de Hitos (Commits Locales)

| Hito | Commit | Entrega principal | Verificación |
| --- | --- | --- | --- |
| **1** | `29accdf` | Contrato visual único [`STYLE.md`](../STYLE.md) v3.0 + skills `guionista-viral` y `director-visual` + base Studio UI dual-theme y Engine 2.0 | `tsc` exit `0`, `15/15` tests |
| **2** | `5e13fb4` | Skills `disenador-escenas` y `personajes` + 14 locaciones canónicas + 24 props SVG + escala rig `1.72×` en `9:16` (`≥ 35 %` alto) | `tsc` exit `0`, `15/15` tests |
| **3** | `50a3b2d` | Skills `subtitulos-y-banners` y `camara-y-transiciones` + zoom lento respiratorio por defecto (`1.0 → 1.035`) + tarjetas de datos `85 %` | `tsc` exit `0`, `15/15` tests |
| **4** | `3e05ba7` | Skill `audio-y-sonido` + directivas `[PAUSA]`/`[BANNER]`/`[SFX]`/`[MUSICA]` en `scripts/generar_voz.py` + `script_cues.json` + 12 SFX y moods en español en `scripts/audio_engine.py` | `py_compile` + `AUDIO_PY_OK` + `15/15` tests |
| **5** | `814f4d3` | Skill `validacion-qc` + validador estricto `src/lib/validation/scenes.mjs` + CLI `scripts/validate_scenes.mjs` + tests ampliados | `tsc` exit `0`, `17/17` tests |
| **6** | `3996815` | Skills `publicar`, `analizar`, `crear-video` (orquestador 10 etapas) y `corregir-video` (enrutador a especialistas) | `tsc` exit `0`, `17/17` tests, `next build` (22 rutas) |
| **7** | *(actual)* | 2 videos reales renderizados (`9:16`, `1080×1920`, `30 fps`), **QC `11/11 PASS`**, polish sistémico `bubbleOffsetY` + `letrero_hospital`, stills verificados y este reporte | `tsc`, `17/17` tests, `next build`, `qc_video.py` `11/11` ×2 |

---

## 2. Sistema de 12 Skills (`.agents/skills/`)

1. **`crear-video`** — Orquestador de 10 etapas (`idea → guion → voz → storyboard → validacion → escenas → audio → render → qc → paquete`) con estado reanudable (`pipeline_runner.mjs` / `workflow_runs`).
2. **`guionista-viral`** — Gancho `< 3 s`, formatos `short` / `long` / `historia`, frases cortas, giros cada `15–20 s`, marcas `[PAUSA]`, `[BANNER]`, `[SFX]`, `[MUSICA]`, cierre con pregunta y datos verificados.
3. **`director-visual`** — Storyboard comprensible en silencio, cambio visual cada `2–3 s`, continuidad de protagonista y color.
4. **`disenador-escenas`** — 14 locaciones con parallax (`back`/`mid`/`front`) y 24 props SVG animados en zonas seguras (`x: 6..94`, `y: 12..88`).
5. **`personajes`** — Rig stickman consistente (`outfit`, `age_stage`, `accessory`, 9 expresiones, 10 poses, parpadeo, escala `>= 0.98`).
6. **`subtitulos-y-banners`** — Subtítulos palabra por palabra (`2–3` palabras, mayúsculas, activa `#FACC15`), 5 estilos de banner `spring` (`≤ 6` palabras) y tarjetas `85 %` (`≤ 2` datos).
7. **`camara-y-transiciones`** — 8 movimientos de cámara (zoom respiratorio por defecto), 6 transiciones y sincronía de SFX en cortes.
8. **`audio-y-sonido`** — Voz `edge-tts` respetando `[PAUSA]` (sin leer marcas), música por mood (`tension`/`calma`/`epica`/`curiosidad`), 12 SFX locales, ducking automático y `loudnorm -16 LUFS`.
9. **`validacion-qc`** — Gate pre-render (`scripts/validate_scenes.mjs --strict-rhythm`) + gate post-render (`scripts/qc_video.py` con `ffprobe`/`ffmpeg` + `contact_sheet.png`).
10. **`publicar`** — Paquete por plataforma (TikTok, YouTube Shorts, Facebook/Instagram Reels) con miniatura still y autorización explícita del dueño.
11. **`analizar`** — Registro honesto de publicaciones y métricas reales sin inventar datos.
12. **`corregir-video`** — Enruta notas de `review_notes` al skill especialista correspondiente y re-valida/re-renderiza antes de devolver a `en_revision`.

---

## 3. Resultados Reales de los 2 Videos de Prueba (Hito 7)

### Video 1 — Re-render con sistema nuevo: `tierra-frena-1-segundo`
- **Título**: *¿Y si la Tierra frena 1 segundo? (Sistema 3.0)*
- **Studio**: `http://localhost:3000/proyecto/4c57e59f-e90d-44bb-aa75-2b7816c162b8`
- **Archivos locales**: `public/proyectos/tierra-frena-1-segundo/{script.txt,audio.mp3,audio_mix.mp3,timestamps.json,script_cues.json,scenes.json,final.mp4,thumbnail.png,contact_sheet.png,qc_report.json,publishing_package.json}`
- **Pre-render (`validate_scenes.mjs --strict-rhythm`)**: `valid: true`, `16` escenas, `0` errores (detectó y permitió corregir `pose: "thinking"` antes de renderizar).
- **Audio (`audio_engine.py`)**: `passed: true`, `narrationRmsDb: -20.2 dB`, `musicRmsDb: -31.3 dB`, transición `tension → epica`, **`35` SFX**, `finalMixRmsDb: -19.4 dB`, `finalMixPeakDb: -2.5 dB`.
- **Render y QC (`qc_video.py --aspect-ratio 9:16`)**: **`11/11 PASS`** — `29,928,703 bytes`, `1080×1920`, `30 fps`, `h264/aac`, `54.03 s` (diff `0.01 s`), `min_luma: 44.8`, `avg_frame_diff: 54.4`.

### Video 2 — Tema nuevo: `despertar-3-am-cerebro`
- **Título**: *¿Por qué te despiertas a las 3:00 A. M.?*
- **Studio**: `http://localhost:3000/proyecto/ef4a1872-a3d9-445a-bb27-70cddd572a6a`
- **Archivos locales**: `public/proyectos/despertar-3-am-cerebro/{script.txt,audio.mp3,audio_mix.mp3,timestamps.json,script_cues.json,scenes.json,final.mp4,thumbnail.png,contact_sheet.png,qc_report.json,publishing_package.json}`
- **Pre-render (`validate_scenes.mjs --strict-rhythm`)**: `valid: true`, `16` escenas, `0` errores (detectó y permitió corregir escena 15 de `4782 ms` a `4482 ms`).
- **Audio (`audio_engine.py`)**: `passed: true`, `narrationRmsDb: -20.3 dB`, `musicRmsDb: -30.9 dB`, transiciones `tension → curiosidad → calma`, **`37` SFX**, `finalMixRmsDb: -19.5 dB`, `finalMixPeakDb: -2.6 dB`.
- **Render y QC (`qc_video.py --aspect-ratio 9:16`)**: **`11/11 PASS`** — `23,750,258 bytes`, `1080×1920`, `30 fps`, `h264/aac`, `57.20 s` (diff `0.02 s`), `min_luma: 46.9`, `avg_frame_diff: 59.1`.

### Mejoras sistémicas aplicadas tras inspección visual de `contact_sheet.png`
1. **`src/remotion/formats.ts`**: se elevó `bubbleOffsetY` de `540 px` a `740 px` (`bubbleMinTop: 340`) en `9:16` para que el globo de diálogo quede siempre sobre el cabello/manos del rig `1.72×`.
2. **`src/remotion/components/PropsLibrary.tsx`**: `letrero_hospital` reduce automáticamente la tipografía a `18 px` cuando la etiqueta supera 8 caracteres (ej. `NEUROLOGÍA`).
3. **Verificación visual**: ambos stills (`verify_bubble.png` frame `840` y `verify_sign.png` frame `450`) se inspeccionaron con `read_file` confirmando cero traslapes y cero recortes.

---

## 4. Cómo generar tu primer video publicable (en 1 comando)

En el chat de Antigravity ejecuta:

```text
/crear-video "<Tu tema original>" short 9:16
```

(O `long 9:16` / `historia 9:16` para formatos extensos con `scripts/render_long.mjs`.)

Flujo manual equivalente en terminal:

```bash
# 1. Voz y directivas ([PAUSA], [BANNER], [SFX], [MUSICA])
python scripts/generar_voz.py --slug <slug> --text-file public/proyectos/<slug>/script.txt --rate=+6%

# 2. Gate pre-render estricto (obligatorio)
node scripts/validate_scenes.mjs --slug <slug> --strict-rhythm

# 3. Mezcla profesional ($0)
python scripts/audio_engine.py --slug <slug> --music-mood tension --scenes-file public/proyectos/<slug>/scenes.json

# 4. Sincronizar en Supabase
node scripts/db_helper.mjs upsert-project --file public/proyectos/<slug>/_project.json
node scripts/db_helper.mjs replace-scenes --slug <slug> --file public/proyectos/<slug>/scenes.json

# 5. Render final + miniatura + QC
npx remotion render src/remotion/index.ts MainVideo public/proyectos/<slug>/final.mp4 --props=public/proyectos/<slug>/_render_props.json --codec=h264 --concurrency=2
npx remotion still src/remotion/index.ts MainVideo public/proyectos/<slug>/thumbnail.png --frame=45 --props=public/proyectos/<slug>/_render_props.json
python scripts/qc_video.py --slug <slug> --aspect-ratio 9:16
```

Después abre **`http://localhost:3000/proyecto/<id>`** para revisar el MP4 final, copiar tu paquete desde la pestaña **Paquete** o pedir ajustes desde **Notas** con `/corregir-video <slug>`.
