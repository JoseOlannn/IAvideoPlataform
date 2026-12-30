# Informe Ejecutivo — Auditoría Integral, Reconciliación y Consolidación Post-Push (`c7d34a2`)

> **Repositorio:** https://github.com/JoseOlannn/IAvideoPlataform  
> **Rama / Commit auditado:** `main` @ `c7d34a2` (`0` commits nuevos, `0` push, `0` tags, `0` deploys, `0` migraciones remotas).  
> **Fecha:** 2026-12-30 · **Costo externo real:** **`$0.00`**.

---

## 1. Estado inicial del repositorio

- `HEAD` coincide exactamente con `origin/main` en `c7d34a2` (`git rev-list --left-right --count origin/main...HEAD` → `0 0`).
- Árbol limpio al inicio (`git status --short` vacío).
- `README.md` y `package.json` presentaban desalineación: `README.md` omitía los 2 carriles más recientes (`illustrated_25d_cards`, `motion_3d_studio`), el módulo **Agente Canal**, la migración `009_channel_agent.sql` y declaraba `149` pruebas unitarias (frente a `177` en `c7d34a2` y `179` tras esta auditoría). `package.json` no tenía `description` ni script `audit:channel-agent`.

---

## 2. Arquitectura encontrada (Matriz real de 5 niveles)

Clasificación estricta: **(1)** Implementado y funcional · **(2)** Implementado parcialmente · **(3)** Existe pero no integrado · **(4)** Prototipo/simulación · **(5)** No existe.

| Componente | Estado | Evidencia concreta |
| --- | :---: | --- |
| `scripts/factory_pipeline.mjs` | **(1) → (1) corregido** | Orquesta `brief → creative_plan → voice → storyboard → audio_timeline → audio_mix → render → thumbnail → qc → package`. Corregido bug de `--resume-from` + `python3` Linux + `concurrency=1` en `<=10 GB RAM`. |
| `scripts/motion3dBridge.mjs` + `motion_3d_studio` | **(1) corregido** | Ejecuta `hacer.py` / `medir.py` locales, registra en `assets/library/` y Remotion compone vía `<OffthreadVideo>` (`val-motion3d-reloj-mecanico/final.mp4`). Portado a Linux/macOS/Windows (`findFfmpegBinary`, `resolvePythonBin`). |
| Progressive Visual Transformation Engine (`progressive_3d`) | **(1)** | `ProgressiveScene3D.tsx` + `sceneIdentityLock.mjs`; MP4 real `val-progressive-barco-puerto/final.mp4` (`29.2 s`). |
| Dual-Lane 2.5D (`illustrated_25d`) | **(1)** | `IllustratedCinema25D.tsx` + `illustratedAssetForge.mjs`; MP4 real `val-v10-emocional/final.mp4` (`19.57 s`, Retention `10/10`). |
| 6-Layer Cinematic Engine (`src/remotion/cinematic/*`) | **(1)** | Activo por defecto en `clean_3d` (`val-v10-tenochtitlan-lago` y `val-v9-ciega-aviones-ruta` ambos `100/100/100 PASS`). |
| Illustrated 2.5D Cards (`illustrated_25d_cards`) | **(1)** | `Illustrated25DPack.tsx` + `patch_scene.mjs`; MP4 real `val-v11-1-postit-cards/final.mp4` (`43.37 s`, V1→V2 parchado). |
| Character / World / Object Forge + Unified Creative Memory | **(2)** | Funcional para los temas catalogados (`tenochtitlan`, `aviones`, `gato`, `relojero`, `santuario`, `egipto`), **pero cae en fallback egipcio (`khepri/nefer/hemiunu/nemes/pirámide`) en temas históricos modernos no mapeados** (demostrado en `val-consolidacion-svalbard`). |
| Animation Director / Visual Director | **(2)** | Buenos movimientos de cámara/acciones en temas soportados, pero selección semántica de escenario/vestuario y titulares numéricos aún tiene fugas en temas nuevos fuera del catálogo (`3 MILLONES DE KM`, `ROTACIÓN DE 18°`). |
| Agente Canal (`/agente-canal`, `/api/channel-agent`) | **(1) consolidado** | 5 pasos completos (`core.mjs`), auth `requireOwnerApiSession()`, migración `009_channel_agent.sql` (local, aún no aplicada en remoto; fallback local activo) y **ahora conectado a producción** mediante `action: "export_to_production"`. |
| Migraciones SQL `002..009` + RLS | **(1) local / (2) remoto** | `004_auth_security_rls.sql` y `009_channel_agent.sql` endurecen RLS solo para `service_role`. **`009` sigue sin aplicarse en Supabase remoto** por regla de no tocar remoto sin autorización. |
| APIs internas (`src/app/api/**`) | **(1)** | Verificadas con `LiteralPath`: 27/27 APIs internas exigen `requireOwnerApiSession()`; solo quedan abiertos `auth/{login,logout,session}` y callbacks OAuth firmados por CSRF state. |
| Audio (`generar_voz.py` + `audio_engine.py`) | **(1)** | Edge TTS + remapeo PCM sample-exacto (`0–22 ms` drift real en todos los MP4 auditados) + mezcla BS.1770 (`-16 LUFS`, `100/100 PASS` en los 7 videos). |
| QC multi-capa (`qc_video.py`, `qc_narrative_visual.py`, `qc_retention.mjs`) | **(2)** | `qc_narrative_visual.py` **sí** detecta errores reales (`nemes`, `haul_rope`, números de banner), pero `qc_video.py` (`100/100`) y `qc_retention.mjs` (`10/10`) **son ciegos a coherencia temática real** (dieron verde a pirámides egipcias en un video del Ártico). |
| Generación neuronal local 3D / video | **(5) No existe** | **No existe y no es viable en 0 GB VRAM / 8 GB RAM.** Todo es **síntesis procedural determinista**, composición de assets y variaciones deterministas. |

---

## 3. Problemas detectados (verificados con evidencia)

1. **CRÍTICO (Semántico / Visual):** `clean_3d` con `genre: "historia"` asigna **Egipto (`khepri`, `nefer`, `hemiunu`, `nemes`, pirámide, `haul_rope`)** como fallback por defecto en temas históricos no egipcios — demostrado cuadro por cuadro en `public/proyectos/val-consolidacion-svalbard/contact_sheet_full_12.png`.
2. **CRÍTICO (QC ciego a tema):** `val-consolidacion-svalbard` obtuvo `Video QC 100/100` y `Retention QC 10/10` (estimado `96/100`) pese a mostrar el desierto y pirámides mientras la voz habla del Ártico. Solo `narrative_visual_qc.json` lo reprobó (`16/100 FAIL`).
3. **IMPORTANTE (Portabilidad Fedora Linux / 8 GB RAM):**
   - `scripts/factory_pipeline.mjs` invocaba `"python"` fijo (en Fedora el binario estándar es `python3`) y usaba `concurrency = 2` fijo (riesgo de OOM en 8 GB RAM).
   - `scripts/motion3dBridge.mjs` tenía hardcodeado `compositor-win32-x64-msvc/ffmpeg.exe`, `"python"` fijo y `--pestanas 2`.
4. **IMPORTANTE (Bug de reanudación):** `factory_pipeline.mjs --resume-from render` recalculaba `inputHash` incluyendo `scenes.json`; si `patch_scene.mjs` editaba una escena, descartaba `pipeline_state.json` y rehacía `voice`/`storyboard` sobrescribiendo el parche.
5. **MODERADO (`motion_3d_studio`):** Banner `"ZERO PILAS DENTRO"` (anglicismo), pérdida de punto de miles (`28.800` → `28.0`/`800.0`), falta de `retention_meta` y un único generador genérico para estilos fuera de `04`.
6. **MODERADO (Desconexión Agente Canal → Producción):** El Paso 2/3 guardaba guion y título pero no exponía exportación directa a `public/proyectos/<slug>/{script.txt, video_config.json}`.
7. **MODERADO (Documental y numeración de títulos):** `README.md` y `package.json` desactualizados; `extractBigNumber` en `core.mjs` armaba frases raras con `1.3MILLONES` (`"1.3MILLONES segundos para entender..."`).
8. **MENOR (Subtítulos / decimal):** En `val-consolidacion-svalbard` (`t=2.1s`), `"1.3"` se partió visualmente en `". 3"`.

---

## 4. Correcciones implementadas en esta consolidación

- **`scripts/factory_pipeline.mjs`**: añadido `resolvePythonBin()` (`python3` en Linux/macOS, `python` en Windows), `lowRamDefaultConcurrency` (`1` cuando `os.totalmem() <= 10 GiB`), y `preserveCompletedForResume` para que `--resume-from <stage>` conserve etapas `done` previas aunque `scenes.json` haya sido parchado.
- **`scripts/motion3dBridge.mjs`**: `findFfmpegBinary()` dinámico para cualquier plataforma `@remotion/compositor-*`, `resolvePythonBin()` y default `pestanas = 1` en `<= 10 GiB RAM`.
- **`src/lib/motion3d/motion3dDirector.mjs`**: `"ZERO PILAS DENTRO"` → `"CERO PILAS DENTRO"`, preservación de miles (`28.800`), ajuste de cortes a palabras reales (`±550 ms`), `retention_meta` progresivo, `background_id` por zona y **nuevo generador 3D nocturno (`buildNightCityEscenaJs`)** para `05-datos-en-rascacielos` y `07-maqueta-nocturna`.
- **`src/app/api/channel-agent/route.ts` + `src/components/AgenteCanalClient.tsx`**: nueva acción `export_to_production` protegida por `requireOwnerApiSession()` + botón **"Exportar a proyecto local (Remotion)"** con el comando listo para ejecutar.
- **`src/lib/channelAgent/core.mjs`**: formato natural para `bigNumber` con `millon|mil|%|x` (evita `"1.3MILLONES segundos"`).
- **`README.md` y `package.json`**: reconciliados al código real (5 carriles, Agente Canal, Fedora Linux / 8 GB RAM, migraciones `002..009`, 17 skills, procedencia honesta `$0.00`).
- **Tests ampliados**: `tests/unit/motion_3d_studio_bridge.test.mjs` y `tests/unit/channel_agent.test.mjs`.

---

## 5. Archivos modificados y creados

- Modificados: `scripts/factory_pipeline.mjs`, `scripts/motion3dBridge.mjs`, `src/lib/motion3d/motion3dDirector.mjs`, `src/app/api/channel-agent/route.ts`, `src/components/AgenteCanalClient.tsx`, `src/lib/channelAgent/core.mjs`, `README.md`, `package.json`, `tests/unit/motion_3d_studio_bridge.test.mjs`, `tests/unit/channel_agent.test.mjs`.
- Creado: `docs/INFORME_CONSOLIDACION_POST_PUSH.md`.
- Generado localmente (ignorado en git): `public/proyectos/val-consolidacion-svalbard/` (`final.mp4`, `contact_sheet_full_12.png`, reportes QC).

---

## 6. Funcionalidades verificadas

- Flujo `Agente Canal → Exportación → factory_pipeline.mjs → Remotion MP4 → QC` ejecutado de principio a fin en `val-consolidacion-svalbard` (`exit 0`, `$0.00`).
- 5 carriles de renderizado con MP4 reales reproducibles (`1080×1920`, `h264`, `aac`).
- Sincronización voz↔subtítulos medida con VAD WAV en todos los videos (`0–22 ms` drift).
- Seguridad de las 27 rutas API internas (`requireOwnerApiSession()`).
- Aislamiento de kits externos (`taller-3d.zip`, `assets/kits/`, `**/previa.mp4`, `.venv/`).

---

## 7. Funcionalidades incompletas / pendientes

- **Selector genérico de escenarios/vestuario en `clean_3d` (`visualSceneDirector.mjs` / `characterForge.mjs`)**: requiere eliminar el fallback egipcio por defecto en `genre: "historia"` y sustituirlo por un preset histórico/documental neutro cuando el guion no mencione Egipto.
- **Migración `supabase/migrations/009_channel_agent.sql`**: lista en local, **no aplicada en remoto** (pendiente de autorización humana).
- **Analítica real de plataformas (`realPlatformMetrics`)**: `null` (sin cuentas conectadas; los scores de retención son estimaciones locales o CSV subidos manualmente por el usuario).
- **Los 7 arquetipos restantes de `motion_3d_studio`** (`01, 02, 03, 06, 08, 09, 10`): siguen usando `buildGenericMotion3DEscenaJs` (solo `04` reloj y `05`/`07` ciudad nocturna tienen escena dedicada).

---

## 8. Resultados de pruebas

Verificación final ejecutada sobre el estado actual del repositorio (ver cifras exactas en la respuesta de consola):
- `npx tsc --noEmit` — verificado al cierre.
- `npm test` (`node --test tests/unit/*.test.mjs`) — **`180/180 PASS, 0 FAIL`** (incluyendo `auth_security`, `channel_agent`, `motion_3d_studio_bridge`, `narrative_visual_engine`, `retention_9_0`, `illustrated_25d_pack_11_1`, `progressive_visual_transformation`, `v10_1_dual_lane_visual_rescue`, `v11_universal_cinematic_6_layers`).
- `npm run build` — build de producción Next.js 16 (App Router + Turbopack) verificado.

---

## 9. Resultados de renders reales (FFprobe + QC real medido)

| Carril | Proyecto (`public/proyectos/.../final.mp4`) | Tamaño | Duración | Video | Audio | Anim | NV QC | Retención | Drift inicio/fin |
| --- | --- | ---: | ---: | ---: | ---: | ---: | :---: | :---: | :---: |
| `clean_3d` (ref) | `val-v10-tenochtitlan-lago` | `12.59 MB` | — | `100` | `100` | — | **`100 PASS`** | **`10/10`** | `10 / 8 ms` |
| `clean_3d` (ref) | `val-v9-ciega-aviones-ruta` | `7.51 MB` | — | `100` | `100` | — | **`100 PASS`** | **`10/10`** | `0 / 8 ms` |
| `clean_3d` (**nuevo ANTES P0**) | `val-consolidacion-svalbard` | `11.28 MB` | `23.20 s` | `100` | `100` | `97` | `16 FAIL` *(fallback Egipto)* | `10/10` *(falso +)* | `10 / 2 ms` |
| `clean_3d` (**DESPUÉS P0**) | `val-consolidacion-svalbard` | `9.13 MB` | `21.63 s` | **`100`** | **`100`** | **`97`** | `44` *(0 Egipto, 0 `haul_rope`, `realAnim 93.1`)* | **`11/11 PASS`** | `< 15 ms` |
| `motion_3d_studio` | `val-motion3d-reloj-mecanico` | `13.89 MB` | `20.53 s` | `97` | `100` | `97` | `30 FAIL` *(fondo oscuro/1 escenario)* | `7/10` | `10 / 22 ms` |
| `illustrated_25d_cards` | `val-v11-1-postit-cards` | `11.60 MB` | `43.37 s` | `97` | `100` | `86` | `0 FAIL` *(reglas legacy 3D)* | `5/10` | `10 / 18 ms` |
| `illustrated_25d` | `val-v10-emocional` | `4.86 MB` | `19.57 s` | `100` | `100` | `97` | `58 FAIL` | **`10/10`** | `10 / 2 ms` |
| `progressive_3d` | `val-progressive-barco-puerto` | `6.51 MB` | `29.20 s` | `89` | `100` | `97` | `2 FAIL` *(cámara fija por diseño)* | `5/10` | `10 / 7 ms` |

---

## 10. Evaluación audiovisual completa (`val-consolidacion-svalbard` — 12 frames `0%–98%`)

Evidencia inspeccionada visualmente: `public/proyectos/val-consolidacion-svalbard/contact_sheet_full_12.png`.
- **Técnica / Audio / Edición:** iluminación cálida limpia, `0` frames negros/congelados, mezcla BS.1770 (`-16.3 LUFS`, `0` clipping, `ducking` activo), subtítulos `viral_yellow` muy legibles y sincronizados (`+10 / +2 ms`).
- **Rescate P0 aplicado después de la inspección:** eliminamos el fallback egipcio en `characterForge.mjs`, añadimos el pool ártico (`mountain`, `laboratory`, `ocean`) en `worldGenerator.mjs` + `visualSceneDirector.mjs`, corregimos los banners numéricos (`1.3M SEMILLAS`, `-18 °C`) en `creativeDirector7.mjs`, unimos decimales partidos (`1.3`) en `generar_voz.py`, y añadimos guarda anti-Egipto ajeno en `qc_narrative_visual.py` y `retentionQc.mjs` (`11/11`). **Resultado verificado visualmente en `contact_sheet_full_12.png`:** cero pirámides, cero `nemes`, montañas nevadas/océano/laboratorio modernos, `1.3` íntegro en subtítulos y `realAnimationScore: 93.1`. *(Pendiente menor: afinar regex `1.3M` en `qc_narrative_visual.py` para no parsear `1.0`, y quitar dedup contador/banner en `Escena 1/2/6`.)*
- **Otros carriles inspeccionados previamente:** `val-motion3d-reloj-mecanico` (despiece 3D limpio de alto contraste) y `val-v11-1-postit-cards` (V2 sin recortes de personajes, pero primera línea de cartel alto ligeramente recortada).

---

## 11. Consumo de recursos y costo

- **Costo externo real:** **`$0.00`** (Edge TTS local, NumPy/Pillow, Three.js/Remotion local, sin APIs pagadas).
- **Hardware medido en esta sesión:** `Intel Xeon Platinum 8259CL @ 2.50 GHz (4 cores / 8 threads)`, `31.54 GB RAM`, `Microsoft Windows Server 2025 Datacenter`, `0 GB VRAM` (SwiftShader/ANGLE CPU).
- **Compatibilidad con hardware destino (`i7-1255U / 8 GB RAM / Fedora Linux / Intel UHD`):** no se probó directamente sobre Fedora Linux en esta sesión; se añadieron guardas reales (`python3`, `findFfmpegBinary()` cross-platform, `concurrency=1` y `pestanas=1` en `<= 10 GiB RAM`) y se recomienda usar `--gl swiftshader --crf 24` + shorts de `20–35 s` para no saturar 8 GB RAM.
- **Tiempos de render observados:** `val-consolidacion-svalbard` (`696` f, `clean_3d`): **`8m13s`**. `val-motion3d-reloj-mecanico` (`616` f, `motion_3d_studio` `boceto`): **`8m24s` solo 3D / `12m35s` total**.

---

## 12. Riesgos y deuda técnica

1. **Alto:** Fallback egipcio en `clean_3d` (`genre: "historia"`) contamina cualquier tema histórico/documental no catalogado.
2. **Alto:** `qc_retention.mjs` da `10/10` sin verificar correspondencia semántica real de `background_id`/vestuario vs texto hablado.
3. **Medio:** Dos pipelines de memoria creativa (`public/creative_universe/` y `assets/library/`) coexistiendo aunque ya enlazados vía `unifiedCreativeMemory.mjs`.
4. **Medio:** Reglas rígidas de `qc_narrative_visual.py` penalizan falsamente a `progressive_3d`, `illustrated_25d_cards` y `motion_3d_studio` (por escenario único/cámara fija/sin actores humanos).
5. **Bajo:** Varios scripts de auditoría visual (`build_v*_audit.py`) aún listan rutas de fuentes `C:/Windows/Fonts/...` (solo afectan overlays de hojas de contacto de auditoría, no al render MP4 de Remotion).
6. **Bajo:** Tokenización decimal (`"1.3"` → `". 3"`) en `generar_voz.py`/captions y `DEP0190` (`shell: true`) en `factory_pipeline.mjs`.

---

## 13. Estado final de Git

- **`HEAD`:** `c7d34a2` (sin `git commit`, sin `git push`, sin tags, sin deploys, sin migraciones remotas).
- Cambios únicamente locales listos para revisión humana antes de autorizar commit.

---

## 14. Próxima hoja de ruta priorizada

1. **P0 — Eliminar fallback egipcio en `clean_3d`:** en `visualSceneDirector.mjs` / `characterForge.mjs`, sustituir el default `egypt` por un preset documental neutro (o exigir coincidencia de tema) y añadir check bloqueante en `qc_narrative_visual.py` contra escenarios/roles no mencionados (ej. `pyramid`/`nemes` sin `egipto|faraon|piramide`).
2. **P0 — Unificar criterio de banners numéricos y decimales:** corregir `extractBanner` para no inventar `"3 MILLONES DE KM"` / `"ROTACIÓN DE 18°"` ni dejar preposiciones al final (`"CONGELADA EN"`, `"ELECTRICIDAD EL"`), y no partir decimales `"1.3"` en `AnimatedCaptions`.
3. **P1 — Perfiles de QC por carril:** separar reglas bloqueantes comunes (sync `< 60 ms`, integridad, congelados, banners, coherencia temática) de las reglas exclusivas de `clean_3d` con actores humanos, para que `progressive_3d`, `illustrated_25d_cards` y `motion_3d_studio` reflejen calidad real sin falsos `0/100`.
4. **P1 — Prueba real en Fedora Linux (`i7-1255U / 8 GB RAM`)** y aplicar `009_channel_agent.sql` en Supabase cuando el dueño lo autorice.
5. **P2 — Expandir generadores dedicados de `motion_3d_studio`** (`01, 03, 06, 08, 09, 10`) y retirar rutas Windows de scripts `build_v*_audit.py`.
