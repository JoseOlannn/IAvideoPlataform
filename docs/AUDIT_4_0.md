# Auditoría Técnica y Comparativa — IAVideo Platform 4.0

**Fecha:** 2026-12-25  
**Alcance:** Repositorio `JoseOlannn/IAvideoPlataform`, los 4 repositorios externos de skills, el catálogo actual en `.agents/skills/`, el motor Remotion, el pipeline audiovisual, el dashboard SaaS y el sistema de portadas.  
**Restricción clave:** Costo \$0 en APIs, sin Ollama obligatorio, render pesado siempre local, Vercel como consola remota, Supabase para datos y Storage, sin publicación automática ni comandos `git` no autorizados.

---

## 1. Arquitectura Actual Verificada

- **Frontend / Consola remota:** Next.js 16.5.3 (App Router) + React 19 + TypeScript + Tailwind CSS.
- **Autenticación y Seguridad:** Supabase Auth (solo dueño `olanj3531@gmail.com`, sin registro público), `requireOwnerApiSession()` en APIs internas, `src/proxy.ts` y estado CSRF firmado para OAuth (`youtube`, `tiktok`, `meta`).
- **Motor visual:** Remotion 4.0.551 (`9:16`, `16:9`, `1:1`), `SceneEnvironment.tsx` (fondos 2D + parallax + DOF), `CinematicCanvas3D.tsx` + `SpecializedWorlds.tsx` (24 mundos `sim_*`, incluidos los 6 navideños), `StickCharacter.tsx` (rig articulado con visemas en español, 15 poses, 9 expresiones, 6 outfits), `PropsLibrary.tsx` (26 props), `MotionGraphics.tsx`, `ProceduralEffects.tsx`, `ColorGradeLayer.tsx`, `AnimatedCaptions.tsx`.
- **Motor de audio:** `scripts/generar_voz.py` (`edge-tts` local con `WordBoundary`, pausas `[PAUSA]`, cues `[SFX]`/`[MUSICA]`/`[BANNER]`) y `scripts/audio_engine.py` (música por mood, 7 camas de ambiente estéreo, foley/SFX, ducking, normalización `-16 LUFS`).
- **Orquestación y render:** `scripts/produce_video.mjs`, `scripts/compile_storyboard.mjs`, `scripts/render_long.mjs` (segmentos con checkpoints SHA-256 y `--resume`), `scripts/sync_media.mjs` (compresión FFmpeg CRF 25 + subida a `iavideo-media`).
- **Base de datos y almacenamiento:** Supabase Free (`projects`, `scenes`, `review_notes`, `render_jobs`, `workflow_runs`, `content_ideas`, `publications`, `metrics_snapshots`, RLS activo) + bucket `iavideo-media`.
- **Fortalezas comprobadas:** pipeline real extremo a extremo (\$0), `31/31` tests unitarios en verde, renderizado local estable y reproducción remota desde Vercel vía Supabase Storage.

### Brechas y Oportunidades Detectadas (antes de 4.0)
1. **Sin Thumbnail & Cover Studio:** solo se generaba un `still` único (`--frame=45`) sin variantes, sin editor visual, sin formatos `1280×720` / `1080×1080`, sin protección contra sobrescritura y sin sincronización independiente del MP4.
2. **Sin Creative Brief ni Retention Reviewer estructurados:** el guion saltaba directo a `storyboard.compact.json` sin plan creativo formal por categoría ni auditoría de retención con timestamps `MM:SS`.
3. **Subtítulos limitados a 4 presets:** faltaban `minimalist`, `podcast` y `kinetic`, así como validación ortográfica determinista en español.
4. **Cámaras y FX cinematográficos incompletos:** faltaban `handheld`, `whip_pan`, `rack_focus`, `dolly_out`, `film_grain`, `bloom`, `rain` y `electricity`.
5. **QC de 7 ejes sin dimensiones de portada, retención estimada ni consistencia de grado numérico.**
6. **Dashboard sin Biblioteca audiovisual (`/biblioteca`)** y `ProjectStudio` agrupado en solo 6 pestañas en lugar de 12 secciones claras.
7. **Visual Asset Engine offline:** `scripts/fetch_assets.mjs` no integraba búsqueda/caché verificada en NASA Images API / Wikimedia Commons con filtro estricto de licencias libres.

---

## 2. Matriz Comparativa de los 4 Repositorios Investigados

> **Licencias verificadas:** los 4 repositorios son **MIT** (según sus archivos `LICENSE` y metadatos de GitHub). No se copian archivos completos: únicamente se adaptan conceptos, reglas de craft y patrones arquitectónicos con atribución explícita.

| Área | `Felo-Inc/agent-video-skills` (MIT, 55 archivos) | `haidrrrry/claude-remotion-skill` (MIT, 34 archivos) | `imtamiliniyan/claude-video-skills` (MIT, 395 archivos) | `askitar/claude-skills` (MIT, 17 archivos) | Qué tenemos hoy | Qué falta | Acción |
|---|---|---|---|---|---|---|---|
| **Portadas / Thumbnails** | `thumbnail-video`: genera 3 variantes distintas (`1280×720`, < 2 MB, estilos `bold-left`, etc.) con frames reales | No especializado en miniaturas | No incluye estudio de portadas | No incluye estudio de portadas | Solo 1 `still` automático (`frame=45`) | Estudio completo (11 estilos, 3+ variantes, editor, 3 formatos, sync independiente) | **ADAPT** (`thumbnail-art-director` + `ThumbnailCover.tsx` + `StudioThumbnailsTab`) |
| **Dirección creativa / Shots** | `cinematic-shot-list`: reemplaza "sopa de adjetivos" por acción física observable, anclas de continuidad y cobertura | `design-rules.md`: arquitectura de escenas para Reels | `motion-design-edit`: bloques sincronizados a beats y `paper_style.md` | `guionista.md` e `investigador-temas.md` en español | `director-visual` y `compiler.mjs` básicos | Brief creativo formal por categoría y guía anti-adjetivos | **ADAPT** (`creative-director` + `src/lib/creative/brief.mjs`) |
| **Motion Graphics / Remotion craft** | `remotion-best-practices`, `kinetic-typography` | Reglas clave: **cero interpolación lineal**, entradas de 2–3 propiedades, **60/30/10**, **single-hero glow**, `tabular-nums`, grain procedural | Catálogo enorme de plantillas `Hf*`/`Pr*` (redundante con nuestros componentes) | `animador-remotion.md` (reusar componentes previos, fluidez) | `MotionGraphics.tsx`, `PropsLibrary.tsx`, `ColorGradeLayer.tsx` | Formalizar craft 60/30/10, grain, bloom, nuevas cámaras/FX | **ADAPT** (`remotion-production` + upgrades en `SceneEnvironment`/`ProceduralEffects`) |
| **Retención pre-publicación** | `retention-oracle`: señales 0–1s, planos muertos, exceso de texto, UI safe zones, fixes con timestamps | Estructura temporal de 30s Reel | Sin analizador explícito | Sin analizador explícito | Gate de ritmo pre-render en `validate_scenes.mjs` | Scorecard heurístico con `MM:SS` separado de analítica real | **ADAPT** (`retention-reviewer` + `src/lib/retention/analyzer.mjs`) |
| **QC y Color Grading** | `video-qc-gate` (contact sheet + safe zones) y `grade-critic` (luma, clipping, saturación numérica) | Checklist final en `design-rules.md` | Sin QC cuantitativo | `revisor-video.md`: revisor **solo lectura** en español con timestamps | `qc_video.py` (7 ejes + contact sheet) | 12 dimensiones incl. portada, retención y scopes numéricos | **ADAPT** (ampliar `qc_video.py` a 12 dimensiones + `validacion-qc`) |
| **Audio y Diseño Sonoro** | `sound-design`: matriz de 8 tipos de audio por momento | `gen-sfx.mjs` / `gen-track.mjs` sintéticos | Score integrado | Reglas de LUFS y voz limpia | `audio_engine.py` (2 voces, música, ambiente, 33+ SFX, ducking, `-16 LUFS`) | Formalizar chequeo de silencio/clipping/sync | **INSPIRE** (ya superamos la base local) |
| **Visual Assets / B-roll** | Referencias externas y `delivery-fit` | No aplica | B-roll de apoyo | `sourcing.md`: verificación de fuentes | `src/lib/assets/registry.mjs` + `fetch_assets.mjs` | Integrar NASA/Wikimedia con filtro estricto de licencias libres | **ADAPT** (ampliar `fetch_assets.mjs` con caché + SHA-256) |
| **Subtítulos / SEO** | `video-subtitle`, `video-seo` | Captions sincronizados por palabra | Subtítulos dinámicos | `make_ass.py` | 4 estilos + `publishing_package.json` | 7 presets + chequeo ortográfico ES | **ADAPT** (`AnimatedCaptions.tsx` + `orthography.mjs`) |
| **APIs de pago / Otros** | `openrouter-video-gen`, `seedance-video`, `ai-avatar`, `lipsync` | — | `transcribe_assemblyai_bridge.py` (AssemblyAI pago) | `editor-premiere.md` (Adobe Premiere) | `edge-tts` + Remotion local \$0 | No requeridos | **BLOCKED / SKIP** (violan regla \$0 o duplican stack) |

---

## 3. Inventario y Evolución de Skills (`.agents/skills/`)

Se evita crear 40 skills redundantes. El ecosistema evoluciona de **12 → 16 skills enfocados** coordinados por `crear-video`:

| Skill | Estado en 4.0 | Dominio / Rol |
|---|---|---|
| `crear-video` | **Actualizado** | Coordinador maestro 4.0 (activa solo los skills necesarios por formato/categoría) |
| `creative-director` | **Nuevo** | Brief creativo (`creative_brief.json`), dirección artística por categoría, uso inteligente de 3D/personaje/B-roll |
| `guionista-viral` | Preservado | Guiones de alta retención con marcas `[PAUSA]`, `[BANNER]`, `[SFX]`, `[MUSICA]` |
| `director-visual` | Preservado | Storyboard compacto 4.0, continuidad y legibilidad de miniatura |
| `disenador-escenas` | Preservado | Catálogo cerrado de locaciones, props héroe y mundos `sim_*` |
| `personajes` | Preservado | Rig Stickman 2.5D articulado con visemas en español |
| `camara-y-transiciones` | **Actualizado** | Cámaras 4.0 (`handheld`, `whip_pan`, `rack_focus`, `dolly_out`) y FX (`film_grain`, `bloom`, `rain`, `electricity`) |
| `remotion-production` | **Nuevo** | Craft Remotion (MIT inspired): easing no lineal, 60/30/10, single-hero glow, `tabular-nums`, checkpoints |
| `subtitulos-y-banners` | **Actualizado** | 7 presets de subtítulos + ortografía determinista en español |
| `audio-y-sonido` | Preservado | Narración `edge-tts`, música por mood, ambiente, foley/SFX, ducking, `-16 LUFS` |
| `thumbnail-art-director` | **Nuevo** | Thumbnail & Cover Studio: 3+ variantes, 11 estilos, 3 formatos, zonas seguras, sin sobrescribir favorita |
| `retention-reviewer` | **Nuevo** | Auditoría de retención pre-publicación con timestamps `MM:SS` (`isEstimate: true`) |
| `validacion-qc` | **Actualizado** | QC de 12 dimensiones + ciclo obligatorio `RENDER → INSPECT → FIX → VERIFY` |
| `corregir-video` | Preservado | Aplicación de notas pendientes desde `review_notes` |
| `publicar` | Preservado | Paquete por plataforma bajo autorización explícita del dueño |
| `analizar` | Preservado | Registro honesto de métricas reales sin inventar datos |

---

## 4. Créditos y Atribuciones (MIT)
- `Felo-Inc/agent-video-skills` — MIT License (referencia conceptual para thumbnails multi-variante, retención con timestamps, QC gate y scopes numéricos).
- `haidrrrry/claude-remotion-skill` — MIT License (referencia conceptual para reglas de color 60/30/10, single-hero glow, easing no lineal y grano procedural).
- `imtamiliniyan/claude-video-skills` — MIT License (referencia conceptual para estructuración de bloques gráficos por beat).
- `askitar/claude-skills` — MIT License (referencia conceptual para revisor final en español de solo lectura y checklist de licencias).
