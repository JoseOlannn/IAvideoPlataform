---
name: crear-video
description: "Ejecuta la fábrica autónoma de 12 etapas a COSTO $0 para crear un video narrativo completo (9:16, 16:9 o 1:1) con investigación, guion, storyboard, voz normalizada edge-tts, subtítulos .srt/JSON, render Remotion, QC con ffprobe, paquete de publicación y persistencia en Supabase."
---

# Skill: `/crear-video "<tema>" [short|long] [9:16|16:9|1:1]`

Orquesta las **12 etapas con checkpoints reanudables** en `public/proyectos/<slug>/pipeline_state.json`.

## Regla crítica de costo $0

- **PROHIBIDO** usar APIs de pago (NO OpenAI, NO ElevenLabs, NO Anthropic, NO Remotion Lambda, NO Gemini API de pago).
- Nunca simules resultados ni inventes métricas, fuentes ni publicaciones.

---

## Flujo de 12 etapas con recuperación por checkpoint

### 1. Inicializar pipeline (`idea_intake`)

Define un `slug` válido (`^[a-z0-9][a-z0-9_-]*$`) y ejecuta:

```powershell
node scripts/pipeline_runner.mjs init --slug <slug> --topic "<tema>" --format short --aspect-ratio 9:16 --category science_technology
```

### 2. Investigación verificada (`research`)

- Cuando el tema tenga hechos científicos, históricos o técnicos, verifica los datos clave con `search_web` y marca el checkpoint:
```powershell
node scripts/pipeline_runner.mjs mark --slug <slug> --stage research --status completed --artifact "hechos verificados"
```

### 3. Guion original (`script_generation`)

- Gancho fuerte en los primeros 5 segundos (máx. 15 palabras).
- Sin saludos genéricos, sin acotaciones ni emojis.
- `short`: 90–145 palabras (~35–55 s) · `long`: 230–420 palabras (~90–180 s).
- Guarda texto hablado en `public/proyectos/<slug>/guion.txt` (UTF-8) y marca `script_generation` como `completed`.

### 4–6. Storyboard, desglose y dirección visual (`storyboard`, `scene_breakdown`, `visual_config`)

- Lee [STYLE.md](../../../STYLE.md).
- Tras generar la voz (etapa 7), alinea `start_ms`/`end_ms` contiguos al milisegundo desde `timestamps.json` (cambios cada 3–6 s).
- Valores válidos:
  - `background_id`: `room` | `hospital` | `street_night` | `office` | `classroom` | `space_lab` | `chalk_physics`
  - `camera_motion`: `static` | `zoom_in` | `zoom_out` | `pan_left` | `pan_right`
  - `transition`: `fade` | `slide_left` | `zoom_in`
  - `effect_id`: `none` | `floating_particles` | `speed_lines` | `grid_pulse` | `spotlight`
  - `expression`: `neutral` | `happy` | `angry` | `shocked` | `sad` | `thinking`
  - `pose`: `idle` | `pointing` | `walking` | `hands_up` | `sitting`
  - `outfit`: `casual` | `doctor` | `suit` | `street`
  - `accessory`: `none` | `glasses` | `hat` | `chain` | `stethoscope`
- Guarda `public/proyectos/<slug>/_project.json` y `public/proyectos/<slug>/_scenes.json` y marca las etapas 4–6 como `completed`.

### 7–12. Ejecución determinista y reanudable

```powershell
python scripts/generar_voz.py --slug <slug> --text-file public/proyectos/<slug>/guion.txt --voice es-MX-JorgeNeural
# (Alinea _scenes.json con timestamps.json si aún no lo estaba)
node scripts/pipeline_runner.mjs resume --slug <slug>
```

`resume` ejecuta y guarda checkpoint automáticamente para:
- `voice_narration` (`audio.mp3` normalizado a `-16 LUFS` con `loudnorm`)
- `subtitle_sync` (`timestamps.json` + `subtitles.srt`)
- `video_render` (`final.mp4` con composición `MainVideo` / `MainVideoLandscape` / `MainVideoSquare`)
- `quality_control` (`qc_report.json` real con `ffprobe` + `volumedetect`)
- `publishing_package` (`thumbnail.png` + `publishing_package.json`)
- `ready_for_analytics`

Si una etapa falla, corrige el problema y vuelve a ejecutar `node scripts/pipeline_runner.mjs resume --slug <slug>` — retomará **exactamente desde la etapa fallida**.

### Persistir en Supabase

```powershell
node scripts/db_helper.mjs upsert-project --file public/proyectos/<slug>/_project.json
node scripts/db_helper.mjs replace-scenes --slug <slug> --file public/proyectos/<slug>/_scenes.json
```

Entrega el enlace directo `http://localhost:3000/proyecto/<id>` junto con el resultado real de QC y la ruta de `final.mp4`, `thumbnail.png` y `publishing_package.json`.
