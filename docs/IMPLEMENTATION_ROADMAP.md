# Hoja de Ruta de Implementación — IAvideoPlataform

| Fase | Alcance | Entregables principales | Criterio de verificación |
| --- | --- | --- | --- |
| **1. Auditoría y docs** | Inspección real del código, dependencias y binarios locales | `docs/TECHNICAL_AUDIT.md`, `docs/ARCHITECTURE.md`, `docs/IMPLEMENTATION_ROADMAP.md` | Evidencia citada de archivos y comandos reales |
| **2. Pipeline autónomo** | Flujo de 12 etapas con checkpoints y recuperación | `src/lib/pipeline/state.ts`, `scripts/pipeline_runner.mjs`, Skills actualizados (`crear-video`, `corregir-video`) | Tests unitarios de checkpoint, fallo y reanudación |
| **3. Calidad de video** | Multi-formato (`9:16`, `16:9`, `1:1`), efectos procedurales, nuevos fondos, `loudnorm`, `.srt` y QC `ffprobe` | `src/remotion/formats.ts`, `ProceduralEffects.tsx`, `MotionGraphicOverlay.tsx`, `SceneEnvironment.tsx`, `generar_voz.py`, `qc_video.py` | Render real MP4 + `qc_video.py` PASS con `ffprobe` |
| **4. Estrategia de contenido** | 8 categorías, scoring determinista, detección de duplicados y promoción a proyecto | `src/lib/strategy/scoring.ts`, `/api/ideas`, `/estrategia` | Tests unitarios de originalidad y prioridad |
| **5. Publicación oficial** | Adaptadores OAuth oficiales (YouTube, TikTok, Instagram/Facebook Reels), autorización explícita y paquetes | `src/lib/publishing/platforms.ts`, `/api/publishing/*`, `/publicacion`, `.env.example` | Tests de bloqueo sin autorización + estado honesto |
| **6. Analítica y monetización** | KPIs reales, ingresos reales vs estimados, comparación categoría/formato, calendario y costos | `src/lib/analytics/summary.ts`, `/api/analytics`, `/analitica` | Tests de agregación con cero datos e ingresos separados |
| **7. Supabase e infraestructura** | Migración aditiva idempotente (10 tablas + columnas), compatibilidad sin ruptura y helper Storage | `supabase/migrations/002_content_factory.sql`, `schemaCompat.ts`, `storage.ts` | RLS, FK indexes, `GRANT service_role`, integración real |
| **8. Fiabilidad y pruebas** | Pruebas unitarias, integración Supabase y E2E real (voz + render MP4 + thumbnail + `ffprobe` QC) | `tests/unit/*.test.mjs`, `tests/integration/supabase.test.mjs`, `tests/e2e/media_pipeline.test.mjs` | `tsc`, `build`, `npm test`, integración y E2E PASS |
