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

## 5. Fronteras de seguridad y datos

- **Navegador (Client Components)**: nunca recibe `SUPABASE_SERVICE_ROLE_KEY`, tokens OAuth ni secretos. Toda mutación pasa por Route Handlers de Next.js.
- **Servidor (Next.js Route Handlers + scripts CLI)**: utiliza `SUPABASE_SERVICE_ROLE_KEY` con `persistSession: false` y `auth.autoRefreshToken: false`.
- **Supabase PostgreSQL**: RLS habilitado en todas las tablas (`projects`, `scenes`, `review_notes`, `render_jobs` y las 10 nuevas tablas de `002_content_factory.sql`) con permisos `GRANT` explícitos para `service_role`.
- **Publicación oficial**: `assertPublishingAuthorized` bloquea cualquier subida si `user_authorized !== true` y `auto_publish_enabled !== true`. Las integraciones solo usan OAuth y APIs oficiales (YouTube Data API v3, TikTok Content Posting API v2, Meta Graph API).
- **Analítica honesta**: distingue explícitamente `actual_revenue_usd` de `estimated_revenue_usd` y nunca fabrica vistas, retención ni ingresos.

---

## 6. Estrategia de almacenamiento

- **Por defecto (Costo $0)**: activos pesados (`.mp3`, `.mp4`, `thumbnail.png`, `timestamps.json`, `subtitles.srt`, `qc_report.json`) viven en `public/proyectos/<slug>/` (ignorado en Git).
- **Opcional persistente**: `src/lib/supabase/storage.ts` permite subir activos a un bucket privado de Supabase Storage (`SUPABASE_STORAGE_BUCKET`, ej. `iavideo-assets`) y generar URLs firmadas cuando el usuario decida habilitarlo.

---

## 7. Evolución IAvideoPlataform 9.0 — AI Viral Hook & Audience Retention Engine

Evolución universal (costo **`$0.00`**, 100% local, determinista, retrocompatible con v1–v8) integrada dentro de `scripts/factory_pipeline.mjs`:

- **Viral Hook Engine (`src/lib/retention/viralHookEngine.mjs`)**: 7 estrategias de apertura (`curiosity_hook`, `shock_hook`, `mystery_hook`, `action_hook`, `emotional_hook`, `contradiction_hook`, `outcome_hook`), detección de aperturas prohibidas (saludos genéricos, pantalla negra/fade inicial, cámara estática, personaje `idle`, narración lenta), coreografía obligatoria de los primeros 5 segundos (`0–1 s` impacto · `1–3 s` conflicto · `3–5 s` promesa) y banner de gancho complementario.
- **AI Script Analyzer (`src/lib/retention/scriptAnalyzer.mjs`)**: analiza guion completo antes de renderizar (`script_analysis.json`) generando hook principal/alternativo, conflicto central, promesa narrativa verificada (anti-clickbait), momentos de tensión, revelaciones, clímax, resolución, riesgos de caída de retención, reconstrucción automática preservando hechos/cifras y `script_directed.txt` con directivas `[EMOCION]`/`[SFX]` por cambio de bloque.
- **Intelligent Storytelling Engine (`src/lib/retention/storytellingEngine.mjs`)**: genera `storytelling_arc.json` implementando los 6 mecanismos psicológicos (`openLoops` cerrados, `patternInterrupts`, `informationGaps`, `visualPayoffs`, `narrativeTensionCurve`, `delayedReveal`) e inyecta `retention_meta` en cada escena (preservado sin pérdida en `src/lib/supabase/sceneSyncCodec.mjs`).
- **Retention Pacing Engine (`src/lib/retention/pacingEngine.mjs`)**: audita y optimiza ritmo (`retention_pacing_report.json`) garantizando >=2–3 beats visuales distintos en los primeros 5 s, cortes anclados a frontera de palabra (`alignScenesToTimestamps` con expansión de tokens multipalabra como `"las 3"`), cero cámaras estáticas y cero actores pasivos.
- **Visual Storytelling & Audio 9.0**: 4 nuevas acciones 3D expresivas en `actionEngine3d.mjs` (`react_fear`, `discover_eureka`, `duck_explosion`, `heartfelt_gesture`) con Foley diegético, soporte de primera clase para géneros `curiosidades` y `emocional`, familia musical `emotional_cinematic` en `scripts/audio/music_composer.py`, `classifySpanishPhonemeViseme` + micro-señales faciales en `ModularActor3D.tsx`, pulso de iluminación por tensión/impacto en `Stage3D.tsx`, `TopBanner` con acento `isHookBanner` y `AnimatedCaptions` con zona segura móvil (`paddingRight: 108` en `9:16`) y resaltado de palabras clave.
- **Retention Quality Control (`src/lib/retention/retentionQc.mjs` + `scripts/qc_retention.mjs`)**: **11 checks bloqueantes** (`slow_opening_check`, `first_3s_action_check`, `hook_content_relevance_check`, `repetitive_scenes_check`, `narration_visual_representation_check`, `narrative_progression_check`, `mobile_subtitles_readability_check`, `audio_music_sfx_sync_check`, `hook_promise_fulfillment_check`, `thematic_visual_coherence_check` / guarda anti-Egipto y consistencia de sujeto) que escriben `retention_qc_report.json`.
- **Política estricta de honestidad de métricas**: `estimatedMetrics` siempre lleva `isEstimate: true` y `provenance` explícita; `realPlatformMetrics` (`tiktok`, `youtubeShorts`, `instagramReels`) permanece estrictamente en `null` (`isEstimate: false`) hasta conectar métricas reales.

## 7. AI Creative Universe 10.0 (Generación, Memoria Persistente y Reuso Fiel)

Extiende el motor 9.0 sin duplicar el pipeline (`scripts/factory_pipeline.mjs`), activado por `universeMode: true` en `video_config.json`:

- **Builder binario `.glb` v2 (`src/lib/universe/glbBuilder.mjs`)**: empaqueta mallas reales Three.js (`BufferGeometry` + PBR + `extras.universeMeta`) en Node puro sin depender de `FileReader` ni DOM.
- **Memoria Creativa Persistente (`src/lib/universe/creativeUniverseMemory.mjs`)**: biblioteca en `public/creative_universe/` (`universe_registry.json`, `characters/<uuid>/`, `worlds/<uuid>/`, `objects/<uuid>/`) con archivos originales + `.glb`, UUID, SHA-256, historial de uso y espejo en `src/lib/assets/registry.mjs`.
- **Diversidad (`src/lib/universe/creativeDiversityEngine.mjs`)**: evita colisiones en 10 ejes permitiendo reuso explícito justificado (`reusedFromUuid` + `reuseReason`).
- **Forjas 10.0**: `characterForge10.mjs` (**7 especies**), `worldForge10.mjs` + `worldGenerator.mjs` (**21 arquetipos** con zonas, `navPoints`, `cameraAnchors`, clima y AABB) y `objectForge10.mjs` (**13 categorías** con comportamiento animado).
- **Dirección y animación**: `animationDirector10.mjs` (+8 estados en `actionEngine3d.mjs`), `autonomousVisualDirector.mjs` (puente con Guionista 9.0, 7 estilos artísticos y pool de 3 locaciones) y renderizadores `UniverseActor3D.tsx` / `UniverseObjects3D.tsx`.
- **QC 10.0 (`src/lib/universe/universeQc.mjs` / `scripts/qc_universe_10.mjs`)**: 7 checks bloqueantes que validan binarios `.glb` reales, consistencia de identidad/rig, colisiones AABB, píxeles/animación del MP4 real, procedencia honesta (`procedural_3d_synthesis` vs `neural_ai_local`) y fidelidad de reuso por UUID.

## 8. Carriles v10.1–v11.1, `motion_3d_studio`, Agente Canal y Portabilidad CPU/8 GB

Arquitectura consolidada sobre el mismo `scripts/factory_pipeline.mjs` (enrutada por `src/lib/visualStyleRouter.mjs` / `video_config.json`):

- **`clean_3d` (`src/remotion/three/Stage3D.tsx` + `src/remotion/cinematic/*`)**: pila cinematográfica universal de 6 capas (movimiento procedural, texturas PBR, reflejos Fresnel, bloom emisivo, luz volumétrica y ACES Filmic + grading) segura para CPU sin VRAM dedicada.
- **`illustrated_25d` (`src/remotion/IllustratedCinema25D.tsx`)**: 5 capas de paralaje SVG/Canvas para narrativa emocional, fantasía, misterio y biografías.
- **`progressive_3d` (`src/remotion/three/ProgressiveScene3D.tsx`)**: formato educativo de 7 etapas acumulativas con `sceneIdentityHash`.
- **`illustrated_25d_cards` (`src/remotion/stylePacks/Illustrated25DPack.tsx`)**: style pack bloqueado de tarjetas pintadas 2.5D (contornos `#241726`, 9 roles, 13 expresiones, lip-sync exacto, guarda anti-cámara trasera y retoque puntual V1→V2 vía `scripts/patch_scene.mjs`).
- **`motion_3d_studio` (`scripts/motion3dBridge.mjs` + `src/lib/motion3d/motion3dDirector.mjs`)**: puente determinista hacia `taller-3d` / `hacer.py` (opcional, aislado en `assets/kits/taller-3d/`) que inyecta el render base mediante `<OffthreadVideo>` dentro de Remotion.
- **Agente Canal (`/agente-canal`, `/api/channel-agent`, `src/lib/channelAgent/core.mjs`)**: flujo propio de 5 pasos (Ideas ganadoras · Guion con 5 ganchos · Título + miniatura · Dónde cortar · Retención CSV real) con persistencia en `supabase/migrations/009_channel_agent.sql` (fallback local `channel_agent_state.json`) y exportación directa a proyecto local.
- **Portabilidad Linux / 8 GB RAM**: `factory_pipeline.mjs` y `motion3dBridge.mjs` resuelven automáticamente `python3` en Linux/macOS, `ffmpeg` empaquetado/sistema, `concurrency=1` y `pestanas=1` cuando la RAM total es `<= 10 GiB`.
- **Sincronización e identidad de marca**: `scripts/generar_voz.py` incluye fusión de decimales separados (`merge_split_decimal_words`) y sync PCM sample-exacto; el panel web expone `public/logo.svg`, `src/app/icon.svg`, `src/app/apple-icon.tsx`, `src/app/opengraph-image.tsx` y `src/app/manifest.ts`.
