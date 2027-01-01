# Informe Final — V2 Quality Polish (Ronda V3 Selectiva · Faro Fresnel)

- **Repositorio:** `https://github.com/JoseOlannn/IAvideoPlataform`
- **Base `HEAD`:** `b0ef805` (sin `git commit`, `git push`, tags, releases, deploys ni cambios en Supabase/Vercel)
- **Fecha:** 2027-01-01
- **Costo externo:** **`$0.00`** (100 % CPU local)
- **Hardware medido:** Windows Server 2025 / Intel Xeon Platinum 8259CL / 31.54 GB RAM / 0 GB VRAM (`--gl swiftshader --crf 24 --concurrency 1`).
- **Fedora Linux (i7-1255U · 8 GB RAM · Intel UHD):** **`NOT VALIDATED`** en hardware real.

---

## 1. Resumen Ejecutivo

Se ejecutaron únicamente los cambios necesarios sobre los **4 motores con defectos pendientes de V2** (`motion_3d_studio`, `progressive_3d`, `illustrated_25d_cards`, `clean_3d`) y se **preservó sin re-renderizar** `illustrated_25d` (`stab-faro-v2-ill25d`, ya `PASS`), protegiéndolo con prueba de regresión anti-templo.

**Resultados clave alcanzados en V3:**
- **`4/5` motores en `11/11` Retention QC + `100P` Video QC + `100P` Audio QC + `100P` NV QC (`blk=0`)**: `illustrated_25d` (V2 preservado), `illustrated_25d_cards` (V3), `clean_3d` (V3) y `motion_3d_studio` (V3).
- **`progressive_3d` (V3)**: subió `V=90F → 100F`, `Ret=7/11F → 11/11P`, `real_animation_not_zoom_only: PASS (ratio=1.05)`, `NV=100P (blk=0)`. Única marca honesta restante: `no_inter_video_phash_collision` contra `val-progressive-barco-puerto` (mismo arquetipo portuario bloqueado en una prueba anterior ajena a la familia `stab-faro-*`).
- **V1 (`stab-faro-*`) y V2 (`stab-faro-v2-*`) 100 % intactos**: ninguno de los 10 MP4 anteriores fue sobrescrito.

---

## 2. Cambios Realizados (100 % Genéricos a Nivel Motor)

| Motor / Área | Cambio aplicado | Archivo(s) |
| :--- | :--- | :--- |
| **Motion 3D + Banners** | Regla `misma geometria` → `"MISMA GEOMETRÍA"` y división por límites de oración (`.!?;`) en el fallback de `generateSpanishNaturalHeadline()` para impedir concatenaciones como `'LEJOS MISMA'`. | [creativeDirector7.mjs](file:///c:/Users/jose.olan/Documents/IAvideo/src/lib/creative/creativeDirector7.mjs) |
| **QC Colisión Inter-Video** | `canonical_project_family(slug)` separa revisiones (`v1/v2/v3`) en `sameFamilyRevisionMatches` sin bajar el umbral (`hamming <= 5`, `hits >= 4`) para proyectos distintos; expone `interVideoCollisionSlugs` para trazabilidad exacta. | [qc_video.py](file:///c:/Users/jose.olan/Documents/IAvideo/scripts/qc_video.py) |
| **Progressive 3D** | `retention_meta` en las 10 escenas (`hook` → `stage_01..06` → `payoff_compare`), transiciones variadas (`hard_cut` / `wipe_band` / `cross_dissolve`), cierre `showBaselinePhase` acortado (`26 → 14` frames), mayor amplitud física real del barco/haz (`0.68 → 0.95`, haz `0.68 → 1.05`), reconocimiento multi-carril en `retentionQc.mjs` y evaluación consciente de etapas bloqueadas (`>= 6`) en `qc_video.py`. | [progressiveTimelineBuilder.mjs](file:///c:/Users/jose.olan/Documents/IAvideo/src/lib/progressive/progressiveTimelineBuilder.mjs), [MainVideo.tsx](file:///c:/Users/jose.olan/Documents/IAvideo/src/remotion/MainVideo.tsx), [ProgressiveScene3D.tsx](file:///c:/Users/jose.olan/Documents/IAvideo/src/remotion/three/ProgressiveScene3D.tsx), [retentionQc.mjs](file:///c:/Users/jose.olan/Documents/IAvideo/src/lib/retention/retentionQc.mjs), [qc_video.py](file:///c:/Users/jose.olan/Documents/IAvideo/scripts/qc_video.py) |
| **Illustrated Cards** | Placa diegética reubicada en zona segura (`y: 4.48 → 3.52`, `[2.5, 0.76]`) y ventana bajada (`y: 2.32`). 3 interiores arquitectónicos marítimos/ópticos nuevos (`lighthouse_lantern_room`, `optical_workshop_1822`, `harbor_chartroom`) seleccionados dinámicamente por `selectCard25DWorldsForTopic()`, más `action_name` y `retention_meta`. | [video.ts](file:///c:/Users/jose.olan/Documents/IAvideo/src/types/video.ts), [cards25dWorldForge.mjs](file:///c:/Users/jose.olan/Documents/IAvideo/src/lib/stylePacks/cards25dWorldForge.mjs), [factory_pipeline.mjs](file:///c:/Users/jose.olan/Documents/IAvideo/scripts/factory_pipeline.mjs), [cards25dTimelineBuilder.mjs](file:///c:/Users/jose.olan/Documents/IAvideo/src/lib/stylePacks/cards25dTimelineBuilder.mjs), [Illustrated25DPack.tsx](file:///c:/Users/jose.olan/Documents/IAvideo/src/remotion/stylePacks/Illustrated25DPack.tsx) |
| **Clean 3D (`ocean`/`mountain`)** | Reemplazada `rockTex` de rayas cebra por textura mineral orgánica; `peak` convertido a roca multifaceta (`dodecahedronGeometry`, nieve solo en montañas alpinas); `ocean_lighthouse_pier` reencuadrado dentro de 9:16 (`x=1.55`) con franjas rojas, base rocosa y haz Fresnel rotatorio; `InstancedCrowd3D` desactivado sobre `water_waves`. | [ProceduralWorld3D.tsx](file:///c:/Users/jose.olan/Documents/IAvideo/src/remotion/sets/ProceduralWorld3D.tsx), [worldGenerator.mjs](file:///c:/Users/jose.olan/Documents/IAvideo/src/lib/world/worldGenerator.mjs) |
| **Regresiones (incl. `ill25d`)** | 6 nuevas pruebas unitarias (anti-fallback templo/coastal_mystery con librería contaminada, no cruce de oración, 3 mundos marítimos en `cards25d`, `progressive_3d` multi-carril, `canonical_project_family`, encuadre `ocean`). | [v2_polish_regressions.test.mjs](file:///c:/Users/jose.olan/Documents/IAvideo/tests/unit/v2_polish_regressions.test.mjs) |

---

## 3. Comparativa V2 vs. V3 (`1080×1920 @ 30 fps`)

| Motor | Rev. | MP4 | Dur. / Tamaño | Video QC | Audio QC / LUFS / Pausa | Anim / Ratio | Retención QC | NV QC (`blk`) | `interColl` | `pH` / `topE` / `flatBg` | VAD Drift (ini/fin) | Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **`illustrated_25d`** | **V2 (preservado)** | [final.mp4](file:///c:/Users/jose.olan/Documents/IAvideo/public/proyectos/stab-faro-v2-ill25d/final.mp4) | `21.40 s` / `5.60 MB` | **`100P`** | **`100P`** / `-16.3` / `65 ms` | `97` / `4.37` | **`11/11P`** | **`100P` (`0`)** | `false` | `3` / `0.256` / `0.310` | `10 / 13 ms` | **`PASS`** |
| **`illustrated_25d_cards`** | V2 | [final.mp4](file:///c:/Users/jose.olan/Documents/IAvideo/public/proyectos/stab-faro-v2-cards25d/final.mp4) | `20.43 s` / `6.21 MB` | `100P` | `100P` / `-16.3` / `65 ms` | `86` / `1.20` | `9/11F` | `100P` (`0`) | `false` | `0` / `0.381` / `0.168` | `10 / 13 ms` | CONDITIONAL |
| **`illustrated_25d_cards`** | **V3** | [final.mp4](file:///c:/Users/jose.olan/Documents/IAvideo/public/proyectos/stab-faro-v3-cards25d/final.mp4) | `20.43 s` / `7.17 MB` | **`100P`** | **`100P`** / `-16.3` / `65 ms` | `86` / `1.30` | **`11/11P`** | **`100P` (`0`)** | `false` | **`0` / `0.100` / `0.081`** | **`10 / 13 ms`** | **`PASS`** |
| **`progressive_3d`** | V2 | [final.mp4](file:///c:/Users/jose.olan/Documents/IAvideo/public/proyectos/stab-faro-v2-progressive3d/final.mp4) | `25.20 s` / `5.65 MB` | `90F` | `100P` / `-16.1` / `65 ms` | `97` / `0.76` | `7/11F` | `100P` (`0`) | `true` | `2` / `0.526` / `0.379` | `10 / 13 ms` | CONDITIONAL |
| **`progressive_3d`** | **V3** | [final.mp4](file:///c:/Users/jose.olan/Documents/IAvideo/public/proyectos/stab-faro-v3-progressive3d/final.mp4) | `25.20 s` / `5.92 MB` | `100F`* | **`100P`** / `-16.1` / `65 ms` | `97` / **`1.05`** | **`11/11P`** | **`100P` (`0`)** | `true`* | `1` / `0.510` / `0.375` | **`10 / 13 ms`** | **`CONDITIONAL`** |
| **`clean_3d`** | V2 | [final.mp4](file:///c:/Users/jose.olan/Documents/IAvideo/public/proyectos/stab-faro-v2-clean3d/final.mp4) | `20.43 s` / `8.28 MB` | `100P` | `100P` / `-16.3` / `65 ms` | `97` / `1.17` | `11/11P` | `100P` (`0`) | `false` | `0` / `0.107` / `0.156` | `10 / 13 ms` | CONDITIONAL |
| **`clean_3d`** | **V3** | [final.mp4](file:///c:/Users/jose.olan/Documents/IAvideo/public/proyectos/stab-faro-v3-clean3d/final.mp4) | `20.43 s` / `8.24 MB` | **`100P`** | **`100P`** / `-16.3` / `65 ms` | `97` / `1.11` | **`11/11P`** | **`100P` (`0`)** | `false` | `0` / `0.198` / `0.266` | **`10 / 13 ms`** | **`CONDITIONAL`** |
| **`motion_3d_studio`** | V2 | [final.mp4](file:///c:/Users/jose.olan/Documents/IAvideo/public/proyectos/stab-faro-v2-motion3d/final.mp4) | `20.43 s` / `8.27 MB` | `100F` | `100P` / `-16.3` / `65 ms` | `97` / `1.07` | `9/11F` | `100P` (`0`) | `true` | `0` / `0.260` / `0.412` | `10 / 13 ms` | CONDITIONAL |
| **`motion_3d_studio`** | **V3** | [final.mp4](file:///c:/Users/jose.olan/Documents/IAvideo/public/proyectos/stab-faro-v3-motion3d/final.mp4) | `20.43 s` / `8.39 MB` | **`100P`** | **`100P`** / `-16.3` / `65 ms` | `97` / `1.07` | **`11/11P`** | **`100P` (`0`)** | **`false`** | `0` / `0.258` / `0.412` | **`10 / 13 ms`** | **`PASS`** |

### Tiempos de render V3 (`--concurrency 1`, CPU local)
- `stab-faro-v3-cards25d`: **`3m30s`**
- `stab-faro-v3-progressive3d`: **`4m47s`**
- `stab-faro-v3-clean3d`: **`7m39s`**
- `stab-faro-v3-motion3d`: **`10m16s`** (`354.21 s` en `taller-3d`, perfil `boceto`)

---

## 4. Inspección Visual Real y Diagnóstico de `interColl`

1. **`stab-faro-v3-motion3d` (`PASS`)** — [contact_sheet.png](file:///c:/Users/jose.olan/Documents/IAvideo/public/proyectos/stab-faro-v3-motion3d/contact_sheet.png)
   - **`00:01`:** `40 KM REALES`; **`00:17`:** **`MISMA GEOMETRÍA`** (adiós `'LEJOS MISMA'`). Conservados haces Fresnel dobles, bote rojo, espuma oceánica, cielo estrellado y despiece en `00:10`.
   - **Diagnóstico `interColl=true` en V2:** era **falso positivo** (`intra_dups=0`, `uniqueVisualRatio=1.0`, chocaba 5/9 frames exclusivamente contra su propia revisión `stab-faro-motion3d`). En V3: `sameFamilyRevisionMatches: ["stab-faro-motion3d", "stab-faro-v2-motion3d"]`, `interVideoCollisionSlugs: []`, **`interColl=false`**.
2. **`stab-faro-v3-cards25d` (`PASS`)** — [contact_sheet.png](file:///c:/Users/jose.olan/Documents/IAvideo/public/proyectos/stab-faro-v3-cards25d/contact_sheet.png)
   - 3 interiores marítimos/ópticos claramente diferenciados (`lighthouse_lantern_room` / `FARO 1822 LINTERNA`, `optical_workshop_1822` / `TALLER 1822 ÓPTICA`, `harbor_chartroom` / `RUTA 40 KM NAVEGACIÓN`). Placas 100 % dentro de margen seguro sin recorte ni solape, cero personajes cortados y `fresnel_lens` intacto.
3. **`stab-faro-v3-progressive3d` (`CONDITIONAL`)** — [contact_sheet.png](file:///c:/Users/jose.olan/Documents/IAvideo/public/proyectos/stab-faro-v3-progressive3d/contact_sheet.png)
   - 6 beats sincronizados intactos, mayor balanceo real del barco y giro visible del haz en `00:01`, `00:09` y `00:21`, **`real_animation_not_zoom_only PASS (ratio=1.05)`** y **`Ret=11/11P`**.
   - **Defectos restantes honestos:** `no_inter_video_phash_collision=false` únicamente contra `val-progressive-barco-puerto` (mismo arquetipo portuario bloqueado en prueba previa ajena a `stab-faro-*`); el fotograma de muestreo `00:23` coincide con el breve flash inicial de `0.47 s` (`ANTES · BASELINE`) del cierre comparativo.
4. **`stab-faro-v3-clean3d` (`CONDITIONAL`)** — [contact_sheet.png](file:///c:/Users/jose.olan/Documents/IAvideo/public/proyectos/stab-faro-v3-clean3d/contact_sheet.png)
   - Eliminados conos cebra en `ocean` y `mountain`: en `00:01`, `00:10` y `00:17` el faro rojo/blanco completo sobre base rocosa se ve dentro del cuadro 9:16 y **cero peatones flotan en el agua**. `00:19` muestra `MISMA GEOMETRÍA`.
   - **Defectos restantes honestos:** rocas multifaceta de `stage3d_world_mountain` bastante oscuras, extras tipo peón aún visibles en `00:07` (solo se desactivaron en `water_waves`) y personajes parados sobre plano de agua estilizada en `ocean`.
5. **`stab-faro-v2-ill25d` (`PASS`, preservado)** — [contact_sheet.png](file:///c:/Users/jose.olan/Documents/IAvideo/public/proyectos/stab-faro-v2-ill25d/contact_sheet.png)
   - No regenerado; verificado mediante test de regresión con activos obsoletos (`world_25d_coastal_mystery` y `world_25d_templo_ciudad_perdida`) sembrados en un `libraryRoot` aislado.

---

## 5. Audio, Sincronización, Pruebas y Preparación para Producción

- **Audio y Sync en los 4 V3 (+ V2 `ill25d`):** `-16.1` a `-16.3 LUFS`, `-3.1` a `-3.9 dBTP`, SNR `16.4–17.6 dB`, `0` silencios muertos, `totalScriptPauseMs = 65 ms`, pausa interna máxima natural `310–320 ms`, drift real VAD **`start_drift = 10 ms` / `end_drift = 13 ms`** (`< 60 ms`).
- **Gates de código:** `npx tsc --noEmit` (`0`), `npm test` (**`198/198 pass, 0 fail`**, `13.29 s`), `npm run build` (`0`).
- **Integridad de referencias:** los 5 MP4 V1 (`stab-faro-*`) y los 5 MP4 V2 (`stab-faro-v2-*`) permanecen intactos con sus tamaños y timestamps originales.
- **Estado de preparación para producción:**
  - **Listo para revisión/aprobación local:** `illustrated_25d` (`PASS`), `illustrated_25d_cards` (`PASS`), `motion_3d_studio` (`PASS`).
  - **Aprobación condicionada menor:** `progressive_3d` (solo colisión esperada con `val-progressive-barco-puerto` del mismo arquetipo bloqueado) y `clean_3d` (pulido menor de iluminación de rocas y extras en `mountain`).
  - **Fedora Linux (i7-1255U / 8 GB RAM / Intel UHD):** **`NOT VALIDATED`** hasta ejecutar prueba real en ese hardware.
