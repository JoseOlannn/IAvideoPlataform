# Arquitectura — IAvideoPlataform (Fábrica Autónoma de Video IA)

Arquitectura evolutiva sobre la base existente (**Next.js 16 + Remotion 4.0.551 + Supabase + Python `edge-tts`**), costo **$0** en APIs externas.

---

## 1. Flujo autónomo de 12 etapas (con recuperación por checkpoint)

```mermaid
flowchart LR
  S1["1. idea_intake"] --> S2["2. research"]
  S2 --> S3["3. script_generation"]
  S3 --> S4["4. storyboard"]
  S4 --> S5["5. scene_breakdown"]
  S5 --> S6["6. visual_config"]
  S6 --> S7["7. voice_narration"]
  S7 --> S8["8. subtitle_sync"]
  S8 --> S9["9. video_render"]
  S9 --> S10["10. quality_control"]
  S10 --> S11["11. publishing_package"]
  S11 --> S12["12. ready_for_analytics"]
```

- **Persistencia local inmediata**: `public/proyectos/<slug>/pipeline_state.json` guarda el estado exacto de cada etapa (`pending | running | completed | failed | skipped`), marca de tiempo, artefacto generado y último error.
- **Persistencia en Supabase**: tabla `public.pipeline_runs` refleja la misma máquina de estados cuando la migración `002_content_factory.sql` está aplicada.
- **Reanudación**: `node scripts/pipeline_runner.mjs resume --slug <slug>` lee el primer checkpoint no completado y ejecuta solo las etapas deterministas pendientes (`voice_narration` -> `subtitle_sync` -> `video_render` -> `quality_control` -> `publishing_package`). Nunca reinicia ni sobrescribe trabajo ya completado ni simula etapas creativas de IA.

---

## 2. Arquitectura Multi-Formato en Remotion (`9:16`, `16:9`, `1:1`)

| Formato | `aspect_ratio` | Resolución | FPS | Composición Remotion | Destino principal |
| --- | --- | --- | --- | --- | --- |
| Vertical | `9:16` | `1080 × 1920` | `30` | `MainVideo` | TikTok, Reels, YouTube Shorts |
| Horizontal | `16:9` | `1920 × 1080` | `30` | `MainVideoLandscape` | YouTube estándar |
| Cuadrado | `1:1` | `1080 × 1080` | `30` | `MainVideoSquare` | Feeds sociales cuadrados |

`src/remotion/formats.ts` centraliza `getLayoutMetrics(width, height)` para adaptar márgenes seguros, altura de `TopBanner`, zona inferior de `AnimatedCaptions`, tamaño de fuente y escala base de `StickCharacter`.

Todos los SVG de `SceneEnvironment.tsx` usan `preserveAspectRatio="xMidYMid slice"` para evitar deformaciones al cambiar de relación de aspecto.

---

## 3. Pipeline Audiovisual y Control de Calidad (QC)

1. **`scripts/generar_voz.py`**:
   - Genera `audio.mp3` con `edge-tts` (`WordBoundary`).
   - Localiza `ffmpeg.exe` dentro de `@remotion/compositor-*` (o `PATH`) y aplica normalización `loudnorm=I=-16:TP=-1.5:LRA=11` (desactivable con `--no-normalize`).
   - Exporta `timestamps.json` (palabra por palabra) y `subtitles.srt` (bloques legibles de 3–4 palabras).
2. **`/api/render` y `pipeline_runner.mjs`**:
   - Renderizan vía `process.execPath` sobre `node_modules/@remotion/cli/remotion-cli.js` (`shell: false`).
   - Seleccionan la composición correcta según `aspect_ratio`.
   - Generan `thumbnail.png` con `remotion still`.
3. **`scripts/qc_video.py`**:
   - Ejecuta `ffprobe` real (`-show_format -show_streams`) y `ffmpeg -af volumedetect`.
   - Valida: existencia, stream H.264, dimensiones exactas, `30 fps`, pista de audio, niveles saludables (`mean_volume > -60 dB`, `max_volume <= 0.5 dB`), duración alineada con `timestamps.json` y monotonicidad de subtítulos.
   - Guarda `public/proyectos/<slug>/qc_report.json`.

---

## 4. Evolución IAvideo Platform 4.0

- **Creative Intelligence Engine (`src/lib/creative/brief.mjs`):** genera `creative_brief.json` antes de producir (dirección artística diferenciada por categoría: `science`, `mystery`, `documentary`, `history`, `educational`, `viral`).
- **Thumbnail & Cover Studio (`src/lib/thumbnails/core.mjs`, `src/remotion/components/ThumbnailCover.tsx`, `scripts/generate_thumbnails.mjs`):** 11 estilos visuales, 3 formatos (`1280×720`, `1080×1920`, `1080×1080`), 3 variantes distintas automáticas, bloqueo de favorita sin confirmación (`409 Conflict`), APIs autenticadas (`/api/projects/[id]/thumbnails` y `/sync`) y sincronización independiente del MP4.
- **Retention & Content Intelligence (`src/lib/retention/analyzer.mjs`):** análisis pre-publicación en solo lectura con observaciones `MM:SS` marcadas explícitamente `isEstimate: true` (nunca se mezclan con métricas reales).
- **Motor Cinemático 4.0:** 25 mundos `sim_*` (incluye 6 navideños y `sim_mystery_lighthouse_3d`), cámaras (`handheld`, `whip_pan`, `rack_focus`, `dolly_out`), efectos (`film_grain`, `bloom`, `rain`, `electricity`, `snowfall`, `snow_sparks`), 7 presets de subtítulos y chequeo ortográfico español (`src/lib/validation/orthography.mjs`).
- **Biblioteca Audiovisual (`/biblioteca`) y Project Studio de 12 secciones:** Resumen, Guion, Storyboard, Escenas, Recursos, Audio, Subtítulos, Video, Portadas, Revisión QC (12 dimensiones), Notas IA y Paquete.
- **Documentación relacionada:** [AUDIT_4_0.md](AUDIT_4_0.md) y [THUMBNAIL_STUDIO_GUIDE.md](THUMBNAIL_STUDIO_GUIDE.md).

## 4. Fronteras de seguridad y datos

- **Navegador (Client Components)**: nunca recibe `SUPABASE_SERVICE_ROLE_KEY`, tokens OAuth ni secretos. Toda mutación pasa por Route Handlers de Next.js.
- **Servidor (Next.js Route Handlers + scripts CLI)**: utiliza `SUPABASE_SERVICE_ROLE_KEY` con `persistSession: false` y `auth.autoRefreshToken: false`.
- **Supabase PostgreSQL**: RLS habilitado en todas las tablas (`projects`, `scenes`, `review_notes`, `render_jobs` y las 10 nuevas tablas de `002_content_factory.sql`) con permisos `GRANT` explícitos para `service_role`.
- **Publicación oficial**: `assertPublishingAuthorized` bloquea cualquier subida si `user_authorized !== true` y `auto_publish_enabled !== true`. Las integraciones solo usan OAuth y APIs oficiales (YouTube Data API v3, TikTok Content Posting API v2, Meta Graph API).
- **Analítica honesta**: distingue explícitamente `actual_revenue_usd` de `estimated_revenue_usd` y nunca fabrica vistas, retención ni ingresos.

---

## 5. Estrategia de almacenamiento

- **Por defecto (Costo $0)**: activos pesados (`.mp3`, `.mp4`, `thumbnail.png`, `timestamps.json`, `subtitles.srt`, `qc_report.json`) viven en `public/proyectos/<slug>/` (ignorado en Git).
- **Opcional persistente**: `src/lib/supabase/storage.ts` permite subir activos a un bucket privado de Supabase Storage (`SUPABASE_STORAGE_BUCKET`, ej. `iavideo-assets`) y generar URLs firmadas cuando el usuario decida habilitarlo.
