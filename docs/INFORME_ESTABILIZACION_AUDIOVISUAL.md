# Informe Ejecutivo — Audiovisual Quality Stabilization (IAvideoPlataform)

> **Repositorio:** https://github.com/JoseOlannn/IAvideoPlataform  
> **Rama base:** `main` @ `b0ef805` (CI GitHub Actions `SUCCESS` · Vercel `READY`).  
> **Alcance:** estabilización local con **5 MP4 nuevos generados sobre un tema común** (**"El faro de lente Fresnel: cómo una sola lámpara guía barcos a 40 kilómetros en la niebla"**). **`0` `git commit`, `0` `push`, `0` tags, `0` deploys, `0` cambios en Supabase.**  
> **Fecha:** 2026-12-30 · **Costo externo real:** **`$0.00`**.

---

## 1. Resumen ejecutivo y clasificación real por motor

> **Criterio estricto:** ningún motor se marca `PASS` si la inspección visual real revela incoherencia semántica, contaminación de guion o defectos bloqueantes de ritmo/encuadre, aunque los checks técnicos automáticos marquen `100/100`.

| Motor | Proyecto nuevo (`public/proyectos/...`) | Audio / TTS / Sync | Gates técnicos / NV QC | Revisión visual real (`contact_sheet.png`) | Clasificación |
| --- | --- | :---: | :---: | --- | :---: |
| **Motion 3D** (`motion_3d_studio`) | `stab-faro-motion3d/final.mp4` | `100` · `65 ms` · `10/13 ms` | Video `100` · NV `86 FAIL` (`edge=0.0283`) · Ret `9/11` | **Cinematográfico y fiel al tema:** faro a franjas, anillos Fresnel luminosos girando (`00:10`), haz doble y barco rojo en mar nocturno. `0` desfase corte/audio. Pulir titulares (`40 KM MENOS`, `RAYOS HACIA`). | **CONDITIONAL** |
| **Progressive 3D** (`progressive_3d`) | `stab-faro-progressive3d/final.mp4` | `100` · `65 ms` · `10/13 ms` | Video `89` · NV `72 FAIL` (`sc1=5.00s`) · Ret `7/11` | **Visualmente fiel y progresivo:** mismo barco rojo, faro, boyas y pueblo a través de 6 capas reales (`pHash=0`). Defectos menores: apertura `5.00 s` y leve desfase de 1 frase en etiquetas intermedias. | **CONDITIONAL** |
| **Clean 3D** (`clean_3d`) | `stab-faro-clean3d/final.mp4` | `100` · `65 ms` · `10/13 ms` | Video `100` · NV **`100 PASS`** · Ret **`11/11`** | **Técnica impecable, semántica genérica:** mostró laboratorio genérico con pizarra `F1·d1 = F2·d2`, banner `40 KM MENOS`, año `1,822` con coma y palanca cerca de cabeza. Sin faro ni océano. | **CONDITIONAL** |
| **Illustrated 2.5D** (`illustrated_25d`) | `stab-faro-ill25d/final.mp4` | `100` · `65 ms` · `10/13 ms` | Video `97` · NV `86 FAIL` (`1` fondo `100%`) · Ret `11/11` | **Fallo temático real:** `illustratedAssetForge` cayó en la misma escalera de templo fantástico y sello turquesa (`avgColorHistogramDiversity: 0.001`), sin faro ni mar. | **FAIL** |
| **Illustrated Cards** (`illustrated_25d_cards`) | `stab-faro-cards25d/final.mp4` | `100` · `360 ms` · `10/6 ms` | Video `100` · NV `72 FAIL` (`26` pal. + cronología) · Ret `8/11` | **Fallo de guion y encuadre:** `story_5_acts_viral` reescribió la historia con frases genéricas (`"TRES SOCIOS"`, `"CERRARON DOS PUERTAS"`), prop `glue_beaker`, y recortó personajes en los bordes (`z=3.28–3.95`). | **FAIL** |

---

## 2. Defectos encontrados y causas raíz

1. **Pausas TTS de ~331 ms en `0–5 s` (`scripts/generar_voz.py`):** `trim_pcm_and_shift_words()` cancelaba todo el recorte si un solo frame de `10 ms` tenía `rms > 0.015` (respiración leve en borde). **SOLUCIONADO y verificado en 4/5 MP4 nuevos (`totalPauseMs = 65 ms`, `sync = 10/13 ms`, `Audio QC = 100/100`).**
2. **Desfase corte/audio `840 ms` / `154 ms` en Motion 3D (`src/lib/motion3d/motion3dDirector.mjs`):** `buildBeatSegments()` alineaba a `w.endMs` y `splitSafe` cortaba linealmente. **SOLUCIONADO y verificado (`cutAudioAlignmentViolationCount = 0`).**
3. **Detección errónea de Python/Playwright (`scripts/motion3dBridge.mjs`):** miraba Python global en vez de `.venv` de `taller-3d`. **SOLUCIONADO (`--check` → `ready: true`, `Python 3.12.15`, `playwrightAvailable: true`).**
4. **Gancho `progressive_3d` débil (`src/lib/progressive/progressiveTimelineBuilder.mjs`):** `viral_hook_script_check` **ahora PASS**, pero la Escena 1 quedó en `5.00 s` por `endMarker: "capas"` al final de la Frase 1.
5. **Banners numéricos y genéricos (`src/lib/creative/creativeDirector7.mjs`):** `40 kilómetros` disparó `40 KM MENOS`, el año `1822` recibió coma de miles (`1,822`), y pares de verbos/sustantivos (`TRUCO CONCENTRÓ`, `RAYOS HACIA`, `VECES LEJOS`) requieren mejora.
6. **Contaminación de plantilla en `illustrated_25d_cards`:** `viralScriptWriter.mjs` (modo `story_5_acts_viral`) reescribió el guion factual del faro Fresnel en una plantilla de 5 pasos con `"TRES SOCIOS"` / `glue_beaker` (`111` palabras / `34.2 s` en vez de `62` / `20.4 s`), y `CARD_CAM_VECTORS` con `z=3.28–3.95` recortó actores en bordes.
7. **Fallback visual en `illustrated_25d` y `clean_3d`:** temas nuevos no catalogados (`faro` / `Fresnel`) caen en `stage3d_edu_physics_lab` (`F1·d1 = F2·d2`) en `clean_3d` y en la escalera de templo/sello turquesa en `illustrated_25d`.

---

## 3. Archivos modificados (11 archivos locales, sin commit ni push)

- `scripts/generar_voz.py` — recorte PCM por sub-corrida silenciosa contigua (`rms <= 0.020`), tope `pre_ms <= 65 ms` en `< 5 s` y recorte/VAD en guiones sin directivas.
- `scripts/motion3dBridge.mjs` — `resolveMotion3DPythonBin(kitRoot)` priorizando `.venv` local de `taller-3d`.
- `scripts/factory_pipeline.mjs` — `pestanas` ligado a `lowRamDefaultConcurrency`, propagación de `topic`/`scriptText` a Progressive 3D y Illustrated Cards.
- `scripts/qc_narrative_visual.py` — `defectDiagnostics` estructurado en 8 ejes (`check`, `axis`, `layer`, `sceneOrder`, `evidence`, `probableCause`) sin bajar umbrales.
- `src/lib/motion3d/motion3dDirector.mjs` — anclaje exacto de cortes a `words[k].startMs` (incluido `splitSafe`), titulares por tema y nueva escena nocturna 3D de faro de lente Fresnel.
- `src/lib/progressive/progressiveTimelineBuilder.mjs` — gancho con `6 capas` y cortes anclados a `nextWord.startMs`.
- `src/lib/stylePacks/cards25dTimelineBuilder.mjs` — segmentación universal con 2 cortes en `0–3 s` y variedad de `camera_motion`, `shot_type` y `transition`.
- `src/lib/creative/creativeDirector7.mjs` — reglas semánticas para faro/Fresnel.
- `src/lib/director/visualSceneDirector.mjs` — `usedHeadlines` compartido entre escenas.
- `tests/unit/qc_multilane.test.mjs` — test de `defectDiagnostics`.
- `tests/unit/v10_viral_design_asset_sync.test.mjs` — test de recorte PCM de pausa de `340 ms` con ruido leve de respiración en borde.

---

## 4. Pruebas automatizadas y portabilidad verificadas

| Check | Resultado |
| --- | --- |
| `npx tsc --noEmit` | **`exit 0`** |
| `python -m py_compile scripts/generar_voz.py scripts/qc_narrative_visual.py` | **`exit 0`** |
| `node scripts/motion3dBridge.mjs --check` | **`ready: true`** (`Python 3.12.15`, `ffmpeg.exe`, `playwrightAvailable: true`, `remediation: []`) |
| `npm test` (`node --test tests/unit/*.test.mjs`) | **`186/186 pass, 0 fail`** (`14.67 s`) |
| `npm run build` (Next.js 16.5.3 Turbopack) | **`exit 0`** |
| `git status -sb` | `## main...origin/main` (11 archivos modificados; `0` commits/pushes/deploys) |

---

## 5. Tabla comparativa detallada de los cinco MP4 nuevos (FFprobe + QC real)

| # | Motor | Ruta MP4 | Res / FPS / Códecs | Duración | Tamaño | Render Wall | Video QC | Audio QC (LUFS / SNR) | Anim | Retención (`isEstimate` separado) | NV QC (`qcProfile`) | Sync inicio / fin |
| :-: | --- | --- | --- | ---: | ---: | ---: | :---: | :---: | :---: | :---: | :---: | :---: |
| 1 | Clean 3D | `public/proyectos/stab-faro-clean3d/final.mp4` | `1080×1920` · `30 fps` · `h264/aac` | `20.43 s` | `7.49 MB` | `7m48s` | `100` (`True`) | `100` (`-16.3` / `17.0 dB`) | `PASS` | `11/11` (`True`) | **`100 PASS`** (`clean_3d_strict`) | `10 / 13 ms` |
| 2 | Illustrated 2.5D | `public/proyectos/stab-faro-ill25d/final.mp4` | `1080×1920` · `30 fps` · `h264/aac` | `21.40 s` | `4.85 MB` | `2m27s` | `97` (`True`) | `100` (`-16.3` / `16.4 dB`) | `PASS` | `11/11` (`True`) | `86 FAIL` (`illustrated_25d_parallax`) | `10 / 13 ms` |
| 3 | Progressive 3D | `public/proyectos/stab-faro-progressive3d/final.mp4` | `1080×1920` · `30 fps` · `h264/aac` | `25.20 s` | `6.01 MB` | `5m02s` | `89` (`False`) | `100` (`-16.0` / `17.6 dB`) | `PASS` | `7/11` (`False`) | `72 FAIL` (`progressive_3d_identity_locked`) | `10 / 13 ms` |
| 4 | Illustrated Cards | `public/proyectos/stab-faro-cards25d/final.mp4` | `1080×1920` · `30 fps` · `h264/aac` | `34.20 s` | `9.19 MB` | `5m12s` | `100` (`True`) | `100` (`-16.0` / `17.2 dB`) | `PASS` | `8/11` (`False`) | `72 FAIL` (`illustrated_25d_cards_narrative`) | `10 / 6 ms` |
| 5 | Motion 3D | `public/proyectos/stab-faro-motion3d/final.mp4` | `1080×1920` · `30 fps` · `h264/aac` | `20.43 s` | `6.86 MB` | `9m54s` (`343s` 3D) | `100` (`True`) | `100` (`-16.3` / `17.0 dB`) | `PASS` | `9/11` (`False`) | `86 FAIL` (`motion_3d_studio_cyclorama`) | `10 / 13 ms` |

---

## 6. Evidencia de `defectDiagnostics` (muestra real)

- **`stab-faro-clean3d`**: `0` defectos bloqueantes en `narrative_visual_qc.json` (fallos visuales detectados en inspección humana de `contact_sheet.png`: pizarra `F1·d1 = F2·d2`, `40 KM MENOS`, `1,822`).
- **`stab-faro-ill25d`**: `[visual_variety]` `Poca variedad de escenarios: 1 (mínimo 2)`, `[scene_repetition]` `Un escenario domina 100% del video (>65%)`.
- **`stab-faro-progressive3d`**: `[edit_pacing]` `max_cut_duration_3_5s FAIL: Escena 1: 5.00s (>4.50s)`, `[narrative_quality]` `hook_3s_velocity_check FAIL: Escena 1 dura 5.00s (>2.20s)`.
- **`stab-faro-cards25d`**: `[narrative_quality]` `viral_hook_script_check FAIL: Frase 1 muy larga (26 palabras > 14)`, `[semantic_coherence]` `prop_scale_and_chronology_check FAIL: Escena 2: prop 'glue_beaker' aparece antes de ser mencionado ('lampara')`.
- **`stab-faro-motion3d`**: `[real_motion]` `rendered_hand_object_contact_check FAIL: densidad de bordes baja (0.0283)` (sensibilidad de escena nocturna con bloom suave sobre mar oscuro).

Hojas de contacto inspeccionadas visualmente:
- `public/proyectos/stab-faro-clean3d/contact_sheet.png`
- `public/proyectos/stab-faro-ill25d/contact_sheet.png`
- `public/proyectos/stab-faro-progressive3d/contact_sheet.png`
- `public/proyectos/stab-faro-cards25d/contact_sheet.png`
- `public/proyectos/stab-faro-motion3d/contact_sheet.png`

---

## 7. Problemas restantes prioritarios (para siguiente ronda, sin crear v12)

1. **`illustrated_25d_cards`**: impedir que `story_5_acts_viral` reescriba guiones factuales con plantillas `"TRES SOCIOS"` / `glue_beaker`, y alejar `CARD_CAM_VECTORS` a `z >= 4.45` en escenas de 2 actores para eliminar recortes laterales.
2. **`illustrated_25d`**: añadir arquetipos costeros/marítimos/científicos en `illustratedAssetForge.mjs` (hoy un tema costero cae en escalera de templo/sello turquesa) para no repetir el mismo escenario en `100%` del video.
3. **`clean_3d`**: mapear temas de óptica/faros/mar a `stage3d_world_ocean` / `stage3d_progressive_harbor` en lugar de `stage3d_edu_physics_lab` (`F1·d1 = F2·d2`).
4. **Banners y contadores (`creativeDirector7.mjs` / `cinematicDirector.mjs`)**: no añadir `MENOS` a distancias absolutas (`a 40 kilómetros`), no formatear años (`1822`–`2099`) con coma de miles (`1,822`), y mejorar el fallback de 2 palabras.
5. **`progressive_3d`**: dividir el hook en 2 beats cortos (`<= 2.2 s`) antes de bajar a `BASE SIN VIDA` y ajustar `endMarker` para eliminar el desfase de 1 frase en los rótulos medios.
6. **`motion_3d_studio` QC**: usar umbral/métrica de actividad temporal (flujo/delta entre frames) en vez de densidad de bordes estática cuando `is_dark_atm_scene` sea `true` en `motion_3d_studio_cyclorama`.
7. **Portabilidad real**: no se probó directamente sobre **Fedora Linux (`i7-1255U / 8 GB RAM / Intel UHD`)**; el host de esta sesión fue `Windows Server 2025 Datacenter` (`Intel Xeon Platinum 8259CL`, `31.54 GB RAM`, `0 GB VRAM`). No se ejecutó `npm ci` limpio en esta ronda ni se midió RSS pico por proceso.

---

## 8. Consumo de recursos y costo

- **Costo externo real:** **`$0.00`**.
- **Tiempos reales medidos (`--concurrency 1`, `--gl swiftshader`, CPU):** `2m27s` (`ill25d`), `5m02s` (`progressive3d`), `5m12s` (`cards25d`), `7m48s` (`clean3d`), `9m54s` (`motion3d`, `343 s` en `taller-3d` calidad `boceto`).
- **Sync audio/video medido en los 5 MP4:** **`10 / 6–13 ms`** (todos muy por debajo del umbral de `60 ms`).

---

## 9. Estado de preparación para producción

- **Audio / TTS / Sync en los 5 motores:** **PASS** (`100/100` en 5/5, `65 ms` en 4/5, `10/6–13 ms` de deriva).
- **Motor más sólido visualmente en el tema faro Fresnel:** **Motion 3D** (`CONDITIONAL` — escena 3D real fiel al guion, `0` desfase corte/audio) y **Progressive 3D** (`CONDITIONAL` — 6 capas reales fieles al faro/barco).
- **Motores con bloqueo semántico/plantilla pendiente antes de producción autónoma en temas inéditos:** **Clean 3D** (`CONDITIONAL`), **Illustrated 2.5D** (`FAIL`) e **Illustrated Cards** (`FAIL`).
- **Hardware destino Fedora Linux / 8 GB RAM:** **`NOT VALIDATED`** (pendiente en la laptop destino).
