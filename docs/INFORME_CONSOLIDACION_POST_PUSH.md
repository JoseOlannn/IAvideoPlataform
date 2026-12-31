# Informe Ejecutivo — Auditoría Integral y Cierre de P0/P1/P2 (`b992251` + ajustes locales)

> **Repositorio:** https://github.com/JoseOlannn/IAvideoPlataform  
> **Base en GitHub:** `main` @ `b992251` (secuencia reciente: `c7d34a2` motores/Agente Canal → `a2c0ff2` P0 inicial/Linux/TTS → `b992251` README/branding/metadatos).  
> **Estado local:** cambios de cierre de auditoría **NO commiteados, NO pusheados, NO desplegados y sin migraciones remotas**.  
> **Fecha:** 2026-12-30 · **Costo externo real:** **`$0.00`**.

---

## 1. Hallazgos cerrados en esta intervención (local)

1. **P0 — Fallback egipcio eliminado por completo (`src/lib/director/visualSceneDirector.mjs`)**:
   - `CAST_TEMPLATES.historia` ahora usa elenco documental neutro (`elena_cronista`, `tomas_archivista`, `lucas_explorador`), `CAST_TEMPLATES.naturaleza` cubre expediciones/Ártico (`dra_iris`, `curioso_alex`, `guia_mateo`), y `CAST_TEMPLATES.historia_egipto` (`hemiunu`, `nefer`, `khepri`) queda estrictamente restringido a `isEgyptTopicText(...)` (con normalización NFD de tildes: `"Gran Pirámide"` / `"Faraón"` / `"Guiza"`).
   - `CAST_TEMPLATES.educacion.arquimedes` cambió `outfit: "egyptian_architect"` → `"suit"` (su himatión griego ya lo gestiona `characterForge.mjs`).
   - `directNarrativeScenes()` ya no selecciona `stage3d_egypt_*`, `pyramid_model`, `haul_rope` ni `build_chisel` fuera de temas egipcios.
   - `generateScenesFromScriptAndTimestamps()` ahora deduplica cifras entre `TopBanner` y `kinetic_overlay.counter` y rompe secuencias `A → B → A → B` (`breakBackgroundPingPong` verificando también que no choque con la escena siguiente `i + 1`).
2. **P1 — QC multi-carril real sin falsos positivos (`scripts/qc_narrative_visual.py` · `narrative-visual-qc-v11-multilane`)**:
   - Corregido `extract_numbers()` para miles españoles (`28 800`, `28.800`, `28,800` → `28800.0`), sufijos pegados (`1.3M` → `1.3`) y temperaturas (`-18 °C` → `18.0`).
   - Añadido `detect_render_lane(scenes)` + `QC_LANE_PROFILES` (`clean_3d_strict`, `progressive_3d_identity_locked`, `motion_3d_studio_cyclorama`, `illustrated_25d_cards_narrative`, `illustrated_25d_parallax`), emitiendo `renderLane` y `qcProfile` en cada reporte.
   - Nuevos checks bloqueantes: `progressive_stage_progression_check` (`>=5` etapas + delta de histograma real) y `cards_25d_motion_check` (cámara en movimiento + `>=3` expresiones).
   - La coherencia temática universal (anti-Egipto, anti-cocina, anti-RPG fuera de fantasy, anti-aviación) se exige en **todos los carriles**.
3. **P1 — CI completo (`.github/workflows/ci.yml`)**:
   - Reemplazada la lista parcial de 5 archivos por `npm ci`, `npm run typecheck`, `npm test` (toda la suite unitaria) y `npm run build`, instalando `numpy` y `pillow` para los checks Python de QC.
4. **P1 — Preflight de portabilidad para `motion_3d_studio` (`scripts/motion3dBridge.mjs`)**:
   - Añadido `checkMotion3DEnvironment()` y modo CLI `node scripts/motion3dBridge.mjs --check`, reportando estado real de `assets/kits/taller-3d/`, `motor/hacer.py`, `motor/medir.py`, Python, FFmpeg, Playwright, RAM total y concurrencia recomendada.
   - Resultado medido en este host Windows (`31.54 GB RAM`): `kitPresent: true`, `hacerPyExists: true`, `medirPyExists: true`, `pythonAvailable: true` (`Python 3.14.6`), `ffmpegAvailable: true`, **`playwrightAvailable: false`** (requiere `python -m pip install playwright && python -m playwright install chromium` en este intérprete global).
5. **P2 — Reconciliación documental**: este informe y `README.md` ahora reflejan `b992251` + los ajustes locales y separan explícitamente las cuatro clases de evidencia.

---

## 2. Separación estricta de evidencia

### (A) Pruebas unitarias automatizadas (no equivalen a calidad audiovisual)
- Comando: `npm test` (`node --test tests/unit/*.test.mjs`) → **`185/185 PASS, 0 FAIL`** (incluye nuevos tests en `tests/unit/narrative_visual_engine.test.mjs`, `tests/unit/qc_multilane.test.mjs` y `tests/unit/motion_3d_studio_bridge.test.mjs`).
- `npx tsc --noEmit` (`exit 0`) y `npm run build` (`exit 0`).
- **Nota honesta:** las pruebas unitarias validan lógica, contratos, regex y gates CLI; **no** garantizan estética ni retención real de audiencia.

### (B) Renders locales reales medidos (FFprobe + VAD + `narrative-visual-qc-v11-multilane`)

| Proyecto (`public/proyectos/.../final.mp4`) | Carril (`qcProfile`) | Video QC | Audio QC | NV QC antes → ahora | Defectos reales pendientes | Sync inicio / fin |
| --- | --- | :---: | :---: | :---: | --- | :---: |
| `val-consolidacion-svalbard` *(regenerado hoy, `696f`, `6m34s`)* | `clean_3d` (`clean_3d_strict`) | **`100`** | **`100`** | `16` → `44` → **`86 FAIL`** | `1`: pausa TTS `331 ms` (`>150 ms`) antes de `"es"` en `0–5 s` | `10 / 2 ms` |
| `val-v10-emocional` | `illustrated_25d` (`illustrated_25d_parallax`) | `100` | `100` | `58 FAIL` → **`100 PASS`** | `0` | `10 / 2 ms` |
| `val-motion3d-reloj-mecanico` | `motion_3d_studio` (`motion_3d_studio_cyclorama`) | `97` | `100` | `30 FAIL` → **`86 FAIL`** | `1`: `cut_audio_alignment_check` (`840 ms` / `154 ms` en el MP4 anterior; `28 800` ya concuerda con `28.800`) | `10 / 22 ms` |
| `val-progressive-barco-puerto` | `progressive_3d` (`progressive_3d_identity_locked`) | `89` | `100` | `2 FAIL` → **`86 FAIL`** | `1`: `viral_hook_script_check` (Frase 1 sin tensión/cifra; identity lock y progresión OK) | `10 / 7 ms` |
| `val-v11-1-postit-cards` | `illustrated_25d_cards` (`illustrated_25d_cards_narrative`) | `97` | `100` | `0 FAIL` → **`58 FAIL`** | `4`: Frase 1 de `17` palabras, Escena 1 de `5.26 s`, `1` tipo de cámara en cartas | `10 / 18 ms` |

**Inspección visual de `val-consolidacion-svalbard/contact_sheet.png` (render regenerado hoy):**
- **Confirmado visualmente:** `0` pirámides, `0` `nemes`, `0` `haul_rope`, `0` duplicados contador/banner (`120 METROS` solo en `00:09`, `100` solo en `00:16`/`00:19`), `0` ping-pong (`mountain → laboratory → ocean`), `0` `pHashDuplicatePairs`, `0.0%` pared vacía arriba, `11.1%` fondo plano, `avgInteractionEdgeDensity: 0.1097`.
- **Observaciones honestas pendientes (calidad artística):** en `00:16`–`00:21` aún aparecen titulares algo telegráficos (`PAÍSES GUARDAN`, `GUARDAN COPIAS`, `ABIERTO TRES`) y dos genéricos (`GIRO INESPERADO`, `DETALLE CRUCIAL`); además los avatares en la escena `ocean` se sitúan sobre el plano de agua azul.

### (C) Métricas heurísticas / estimadas (`isEstimate: true`)
- `retention_qc_report.json` de `val-consolidacion-svalbard`: **`11/11 PASS`**, `estimatedOverallRetentionScore: 96` — **estimación heurística local**, **NO** retención real de plataformas.

### (D) Datos de plataformas y Agente Canal (`isEstimate: false`)
- `realPlatformMetrics` (`tiktok`, `youtubeShorts`, `instagramReels`): **`null`** (sin cuentas conectadas).
- **Agente Canal (`/agente-canal`)**: el Paso 5 analiza **CSV aportado manualmente por el usuario** (`dataSource: "user_csv"`). La prueba documentada en `docs/PRUEBA_AGENTE_CANAL_FRICCION.md` utilizó un CSV de ejemplo, no métricas extraídas de YouTube Studio.
- **Persistencia remota vs local**: `supabase/migrations/009_channel_agent.sql` sigue **pendiente de aplicarse en Supabase remoto**. En local funciona el fallback `public/proyectos/<slug>/channel_agent_state.json`, pero **Vercel no tiene acceso a `public/proyectos/*` (ignorado en Git)**; la persistencia y exportación en Vercel deben validarse tras aplicar `009_channel_agent.sql`.

---

## 3. Portabilidad, Hardware y Límites Reales

- **Procedencia tecnológica honesta:** **NO** existe generación neuronal local de video ni de 3D (`0 GB VRAM`). Todo es síntesis procedural determinista (Three.js, SVG/Canvas, PBR CPU), composición de assets persistidos y variaciones deterministas.
- **Host donde se ejecutó esta auditoría:** `Intel Xeon Platinum 8259CL @ 2.50 GHz (4 cores / 8 threads)`, `31.54 GB RAM`, `Windows Server 2025 Datacenter`, `0 GB VRAM` (`swiftshader` CPU).
- **Laptop destino (`Intel Core i7-1255U / 8 GB RAM / Fedora Linux / Intel UHD`):** **NO probada directamente todavía**. Las guardas de código (`python3`, `findFfmpegBinary()` cross-platform, `concurrency=1`, `pestanas=1` en `<= 10 GiB RAM`) existen, pero falta ejecutar un render real completo (incluyendo `motion_3d_studio` con Playwright + `assets/kits/taller-3d/`) sobre ese equipo.
- **Dependencia externa de `motion_3d_studio`:** `assets/kits/taller-3d/` está ignorado por Git. Un clon limpio debe copiar el kit local e instalar Playwright/Chromium; usar `node scripts/motion3dBridge.mjs --check` antes de renderizar.

---

## 4. Próximos pasos recomendados (sin crear v12)

1. Revisar y autorizar commit/push de estos cambios locales de cierre P0/P1/P2.
2. Aplicar `supabase/migrations/009_channel_agent.sql` en Supabase SQL Editor y probar `/agente-canal` en Vercel.
3. Probar un render real completo (incluyendo `motion_3d_studio`) en el equipo **Fedora Linux / 8 GB RAM** ejecutando antes `node scripts/motion3dBridge.mjs --check`.
4. Corregir los 3 defectos reales puntuales en nuevos renders (`pausa TTS 0–5 s`, alineación de corte en `motion_3d_studio` y gancho corto `<=14` palabras en `illustrated_25d_cards` / `progressive_3d`) + pulir banners genéricos (`GIRO INESPERADO`, `DETALLE CRUCIAL`).
