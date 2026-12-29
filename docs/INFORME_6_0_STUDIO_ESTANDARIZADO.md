# Informe Ejecutivo — IAvideoPlataform 6.0 / v5.1 · Estandarización Total del Motor

> **Fecha:** 2026-12-29 · **Punto de partida:** commit `933c0de` (AI Character Forge 5.0) · **Costo real:** `$0.00` (100 % local, cero APIs pagadas) · **Estado Git / Nube:** Árbol local sin `git commit`, sin `git push`, sin tags y sin sincronización a Supabase ni Vercel (pendiente de aprobación del dueño).

---

## 1. Arquitectura estandarizada y refactorización modular

| Área | Archivos | Mejora raíz (cero hardcoding) |
| --- | --- | --- |
| **Fuente única de colisiones** | [stageColliders.json](file:///c:/Users/jose.olan/Documents/IAvideo/src/remotion/sets/stageColliders.json) | AABBs, `childrenOffsetZ`, `safeZones` y `heroProps` consumidos simultáneamente por Three.js, Node y Python. |
| **Escenarios modulares** | [EgyptSets.tsx](file:///c:/Users/jose.olan/Documents/IAvideo/src/remotion/sets/EgyptSets.tsx) · [NoirSets.tsx](file:///c:/Users/jose.olan/Documents/IAvideo/src/remotion/sets/NoirSets.tsx) · [EduSets.tsx](file:///c:/Users/jose.olan/Documents/IAvideo/src/remotion/sets/EduSets.tsx) · [GenericSets.tsx](file:///c:/Users/jose.olan/Documents/IAvideo/src/remotion/sets/GenericSets.tsx) · [shared.tsx](file:///c:/Users/jose.olan/Documents/IAvideo/src/remotion/sets/shared.tsx) · [index.tsx](file:///c:/Users/jose.olan/Documents/IAvideo/src/remotion/sets/index.tsx) | Reemplaza el monolito `DioramaSetsNarrative3D.tsx` (ahora re-export ligero). Pirámide retrasada a `z = -9.6` y rampa a `z = -4.3` para eliminar de raíz el clipping de `00:26`. Incluye `LivingExtra3D` (ningún extra estático ni mirando a cámara) y el **AI Environment Generator 6.0** (`ancient_roman`, `stone_quarry`, `historical_plaza`, `space_cosmos`, `science_observatory`). |
| **Auto-Placement Solver** | [autoPlacementSolver.mjs](file:///c:/Users/jose.olan/Documents/IAvideo/src/lib/director/autoPlacementSolver.mjs) | Reubica automáticamente actores fuera de obstáculos (`margen >= 0.45`), mantiene separación inter-actor (`>= 0.72`), verifica línea de visión (`verifyHeroPropSightline`) y activa `crowd_count >= 8` cuando el guion menciona escala masiva (`applyUniversalCrowdScaleRule`). |
| **Personajes orgánicos 6.0** | [ModularActor3D.tsx](file:///c:/Users/jose.olan/Documents/IAvideo/src/remotion/three/ModularActor3D.tsx) · [characterForge.mjs](file:///c:/Users/jose.olan/Documents/IAvideo/src/lib/character/characterForge.mjs) | Torso `LatheGeometry` por `bodyType`, puente de clavícula/hombros, cuello engrosado (`r = 0.118–0.148`), manos con pulgar, calzado/sandalias con suela, puntera redondeada y correas, PBR diferenciado, **lip-sync UV `+35 %`** y épocas nuevas (`ancient_roman`, `space_cosmos`). `GltfActor3D` queda aislado exclusivamente a `fantasy`. |
| **Story-to-Action & Cámara 6.0** | [visualSceneDirector.mjs](file:///c:/Users/jose.olan/Documents/IAvideo/src/lib/director/visualSceneDirector.mjs) · [Stage3D.tsx](file:///c:/Users/jose.olan/Documents/IAvideo/src/remotion/three/Stage3D.tsx) | `generateScenesFromScriptAndTimestamps()` convierte cualquier guion + timestamps TTS en escenas 3D (`<= 3.35 s`, `hard_cut`). Añade `crane_up`, `crane_down`, `dolly_track` y `orbit_hero`. |
| **Continuidad UI (`TopBanner`)** | [bannerContinuity.mjs](file:///c:/Users/jose.olan/Documents/IAvideo/src/lib/video/bannerContinuity.mjs) · [TopBanner.tsx](file:///c:/Users/jose.olan/Documents/IAvideo/src/remotion/components/TopBanner.tsx) · [MainVideo.tsx](file:///c:/Users/jose.olan/Documents/IAvideo/src/remotion/MainVideo.tsx) | Si la escena `N` y `N+1` comparten el mismo texto normalizado, el banner se mantiene fijo (`opacity: 1`, sin reiniciar spring ni fade). |
| **Audio modular y fonética** | [tts_pronunciation.json](file:///c:/Users/jose.olan/Documents/IAvideo/config/tts_pronunciation.json) · [pronunciation.py](file:///c:/Users/jose.olan/Documents/IAvideo/scripts/audio/pronunciation.py) · [music_composer.py](file:///c:/Users/jose.olan/Documents/IAvideo/scripts/audio/music_composer.py) · [mastering.py](file:///c:/Users/jose.olan/Documents/IAvideo/scripts/audio/mastering.py) · [generar_voz.py](file:///c:/Users/jose.olan/Documents/IAvideo/scripts/generar_voz.py) · [audio_engine.py](file:///c:/Users/jose.olan/Documents/IAvideo/scripts/audio_engine.py) | Acentuación fonética automática (`Hemiunu → Hemiúnu`, `Guiza → Guíza`, `Vitruvio → Vitrúvio`) **sin alterar subtítulos visibles**. Música procedural diferenciada por familia (`historical_ancient`, `noir_thriller`, `science_edu`, `documentary`) + reverb contextual + `-16 LUFS`. |
| **Proveedores 7 dominios** | [registry.mjs](file:///c:/Users/jose.olan/Documents/IAvideo/src/lib/providers/registry.mjs) | `image`, `video`, `animation`, `models_3d`, `voice`, `music`, `sfx` (100 % locales `$0.00` por defecto; cero llamadas pagadas simuladas). |
| **Pipeline unificado & QC v6.0** | [factory_pipeline.mjs](file:///c:/Users/jose.olan/Documents/IAvideo/scripts/factory_pipeline.mjs) · [qc_narrative_visual.py](file:///c:/Users/jose.olan/Documents/IAvideo/scripts/qc_narrative_visual.py) | Mismo motor en producción y pruebas. QC v6.0 añade `actor_obstacle_collision_check` (sobre `stageColliders.json`), `prop_sightline_check`, `crowd_scale_alignment_check` y `artisticQuality`. |

---

## 2. Resultados verificados — Prueba ciega + 3 regresiones (`4/4` en `100/100 PASS`)

| Video | Rol | Tamaño | Duración | Códecs / Res | QC 7 ejes | QC v6.0 | Colisiones / Sightline / Crowd | Sets únicos | Acciones | Familia musical · Audio (LUFS / SNR / Ducking / Reverb / Clipping) |
| --- | --- | ---: | ---: | --- | ---: | ---: | --- | ---: | ---: | --- |
| `ciega-acueductos-romanos` | **Prueba ciega** (0 edición manual) | `11.85 MB` | `30.57 s` | `1080×1920` · `30 fps` · `h264/aac` | **99/100** | **100/100 PASS** | `0 / 0 / 0` | `3` | `5` | `historical_ancient` · `-16.5` / `17.4 dB` / `5.7 dB` / `stone_hall` / `0` |
| `val-v6-egipto-piramides` | Regresión A | `13.88 MB` | `32.10 s` | `1080×1920` · `30 fps` · `h264/aac` | **99/100** | **100/100 PASS** | `0 / 0 / 0` | `3` | `5` | `historical_ancient` · `-16.5` / `17.4 dB` / `5.5 dB` / `stone_hall` / `0` |
| `val-v6-suspenso-reloj-medianoche` | Regresión B | `11.83 MB` | `33.37 s` | `1080×1920` · `30 fps` · `h264/aac` | **99/100** | **100/100 PASS** | `0 / 0 / 0` | `3` | `6` | `noir_thriller` · `-16.6` / `15.4 dB` / `5.5 dB` / `noir_corridor` / `0` |
| `val-v6-educativo-palanca-arquimedes` | Regresión C | `10.32 MB` | `31.77 s` | `1080×1920` · `30 fps` · `h264/aac` | **99/100** | **100/100 PASS** | `0 / 0 / 0` | `5` | `4` | `science_edu` · `-16.6` / `18.4 dB` / `5.3 dB` / `lab_room` / `0` |

### Detalle de la prueba ciega (`ciega-acueductos-romanos`)
- **Entradas creadas:** únicamente `video_config.json` + `script.txt` (cero `scenes.json`, cero `character_blueprints.json`, cero ajustes manuales).
- **Salidas autogeneradas:** elenco romano (`marcus` con toga y papiro, `gaius` con cinta y mazo, `livia` con toga azul y puntero), 3 escenarios modulares únicos (`stage3d_modular_ancient_roman`, `stage3d_modular_stone_quarry`, `stage3d_modular_historical_plaza`), extras vivos trabajando desde el segundo 0, normalización fonética (`Vitruvio → Vitrúvio`) preservando subtítulos y música `historical_ancient` (`darbuka` + escala frigia modal).
- **Hallazgos reales corregidos durante la auditoría (NO maquillados):**
  1. Test unitario en `autoPlacementSolver.mjs`: `wasAdjusted` se sobrescribía al resolver separación entre dos actores. Corregido.
  2. Primera corrida ciega detectó `uniqueBackgrounds: 2` en `ancient_roman`: se añadió genéricamente `ModularStoneQuarrySet3D` a `GenericSets.tsx` + `stageColliders.json` + `stagePool`.
  3. Regresión en `NoirSets.tsx` al modularizar (`flat_background_ratio_35 = 0.222`): se restauraron brillos de ladrillo/adoquín, parteluces de ventanas, divisores de estanterías, luces de pared, tubería aérea, remaches y viga horizontal del corredor, bajando a **`0.111` (PASS)**.

---

## 3. Evidencia visual

- **Auditoría 2×2 estandarizada (4 videos):** [phase5_1_standardized_audit.png](file:///c:/Users/jose.olan/Documents/IAvideo/public/proyectos/phase5_1_standardized_audit.png)
- **Hojas de contacto 3×3:**
  - Prueba ciega (Roma): [ciega-acueductos-romanos/contact_sheet.png](file:///c:/Users/jose.olan/Documents/IAvideo/public/proyectos/ciega-acueductos-romanos/contact_sheet.png)
  - Regresión A (Egipto sin clipping `00:26`): [val-v6-egipto-piramides/contact_sheet.png](file:///c:/Users/jose.olan/Documents/IAvideo/public/proyectos/val-v6-egipto-piramides/contact_sheet.png)
  - Regresión B (Noir): [val-v6-suspenso-reloj-medianoche/contact_sheet.png](file:///c:/Users/jose.olan/Documents/IAvideo/public/proyectos/val-v6-suspenso-reloj-medianoche/contact_sheet.png)
  - Regresión C (Educativo): [val-v6-educativo-palanca-arquimedes/contact_sheet.png](file:///c:/Users/jose.olan/Documents/IAvideo/public/proyectos/val-v6-educativo-palanca-arquimedes/contact_sheet.png)

---

## 4. Limitaciones honestas y próximos pasos

1. **`validate_scenes.mjs` (legado v4.0):** sigue emitiendo advertencias no bloqueantes para IDs `stage3d_*`, `ribbon_*` y nuevos outfits.
2. **Transición única (`hard_cut`):** `qc_report.json` puntúa `99/100` (no `100/100`) por usar únicamente cortes directos para evitar frames fantasma de crossfade.
3. **`sfx_synth.py` aún en `audio_engine.py`:** la música (`music_composer.py`), fonética (`pronunciation.py`) y masterización/reverb (`mastering.py`) ya están modularizadas en `scripts/audio/`; extraer los 40+ SFX a `scripts/audio/sfx_synth.py` es una limpieza opcional futura.
4. **Aviso moderado de pie en Noir (`qc_animation.py`):** `maxFootSlipPxPerFrame: 15.0` en escena de carrera (`run`); `limbIntegrity`, `motionSmoothness` y `narrativeContinuity` quedaron en `100`.

---

## 5. Confirmación de restricciones

- **Costo real de APIs externas:** `$0.00`.
- **Acciones Git / Nube:** **Ninguna ejecutada** (sin `commit`, `push`, `tag`, sync a Supabase ni deploy a Vercel).
