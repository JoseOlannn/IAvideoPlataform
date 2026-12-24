# Auditoría Técnica — IAvideoPlataform

Fecha: 2026-12-24 · Rama base: `main` (commit `00bacc0`) · Verificación sobre implementación real del repositorio.

---

## 1. Inventario verificado (lo que SÍ funciona hoy)

| Área | Evidencia | Estado |
| --- | --- | --- |
| **Next.js App Router + React 19 + TS strict + Tailwind v4** | `package.json`, `next.config.ts`, `npm run build` EXIT `0`, `npx tsc --noEmit` EXIT `0` | ✅ Funcional |
| **Dashboard (`/`) y Estudio (`/proyecto/[id]`)** | `src/app/page.tsx`, `src/components/DashboardClient.tsx`, `src/app/proyecto/[id]/page.tsx`, `src/components/ProjectStudio.tsx` | ✅ Funcional |
| **Motor Remotion (`4.0.551`) + Chrome Headless Shell** | `src/remotion/MainVideo.tsx`, `Root.tsx`, `components/*.tsx` + render de `still` PNG verificado | ✅ Funcional (solo `9:16`) |
| **FFmpeg / FFprobe integrados en Remotion** | `node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe` y `ffprobe.exe` presentes | ✅ Disponible en local (antes sin usar para QC ni `loudnorm`) |
| **Voz local y sincronización palabra por palabra** | `scripts/generar_voz.py` (`edge-tts 7.4.2` con `boundary="WordBoundary"` + `mutagen 1.48.1`) | ✅ Funcional (`audio.mp3` + `timestamps.json`) |
| **Supabase PostgreSQL** | `supabase/schema.sql` (4 tablas: `projects`, `scenes`, `review_notes`, `render_jobs`), RLS habilitado + `GRANT` explícitos para `service_role`. `node scripts/db_helper.mjs list-projects` EXIT `0` | ✅ Conectado y operativo |
| **APIs internas de servidor** | `/api/projects/[id]`, `/api/projects/[id]/scenes/[sceneId]`, `/api/projects/[id]/notes`, `/api/render` (usa `process.execPath` + `shell: false`) | ✅ Funcional |
| **Agent Skills** | `.agents/skills/crear-video/SKILL.md` y `.agents/skills/corregir-video/SKILL.md` | ✅ Documentados |

---

## 2. Brechas y mejoras necesarias identificadas

1. **Sin pipeline reanudable con checkpoints**: si falla una etapa intermedia (voz, render o empaquetado), no había estado persistente por etapa (`pipeline_state.json` / `pipeline_runs`) para reanudar desde el punto exacto.
2. **Solo formato `9:16` (`1080×1920`)**: coordenadas `1080` / `1920` estaban fijas en `StickCharacter`, `SceneEnvironment`, `TopBanner`, `SpeechBubble` y `AnimatedCaptions`. No existían `16:9` ni `1:1`.
3. **Sin normalización de audio ni exportación `.srt`**: `scripts/generar_voz.py` entregaba MP3 crudo de `edge-tts` sin `loudnorm` ni archivo de subtítulos `.srt` reutilizable para YouTube/TikTok/Reels.
4. **Sin control de calidad automatizado (QC)**: `/api/render` no inspeccionaba el MP4 resultante con `ffprobe`/`ffmpeg` (codec, resolución, FPS, pista de audio, niveles de volumen, monotonicidad de subtítulos) ni generaba `thumbnail.png` o `publishing_package.json`.
5. **Calidad visual limitada**: 5 fondos estáticos/básicos y transición única `fade`; faltaban efectos procedurales, transiciones variadas, barra de progreso, `callout_text` y fondos científicos/físicos para categorías educativas.
6. **Sin módulo de estrategia de contenido**: no había gestión de ideas, categorías ni puntuación de originalidad contra contenido repetitivo.
7. **Sin arquitectura de publicación oficial**: no existían adaptadores OAuth ni cola de publicación con autorización explícita del propietario (`user_authorized`).
8. **Sin analítica ni control de costos/ingresos**: no había vistas, retención, comparación por categoría/formato, calendario de contenido ni separación entre ingresos reales y estimados.
9. **Sin suite de pruebas automatizadas**: no existían pruebas unitarias, de integración con Supabase ni E2E de medios con `ffprobe`.
10. **Esquema Supabase mínimo**: solo 4 tablas; faltaban tablas para perfiles, ideas, versiones de guion, biblioteca de personajes, activos generados, ejecuciones de pipeline, cuentas OAuth, registros de publicación, analítica y costos de producción.

---

## 3. Riesgos y restricciones verificadas

- **Costo $0**: no se pueden usar APIs de pago de IA, voz, imagen o video. Todo corre en Antigravity + `edge-tts` + Remotion local + Supabase Plan Free.
- **No hay `ffmpeg` en el `PATH` global de Windows**, pero SÍ existen `ffmpeg.exe` y `ffprobe.exe` dentro de `node_modules/@remotion/compositor-win32-x64-msvc/`. Los scripts deben priorizar esos binarios y hacer fallback al `PATH`.
- **Migración `002_content_factory.sql` remota**: no existe conexión DDL directa desde la terminal hacia Postgres en Supabase; la migración es 100% aditiva e idempotente y debe ejecutarse una vez en Supabase SQL Editor. Mientras tanto, la web degrada de forma honesta y explícita si detecta tablas nuevas aún no creadas (`42P01` / `PGRST205`).
- **APIs de publicación externas**: YouTube Data API v3, TikTok Content Posting API y Meta Graph API requieren credenciales OAuth oficiales del propietario y revisión de app en cada portal. Sin ellas, el sistema **no simula publicaciones**.
