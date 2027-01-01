# Informe Ejecutivo — Post-Render Fixes (Ronda 2 · Faro Fresnel)

- **Repositorio:** `https://github.com/JoseOlannn/IAvideoPlataform`
- **Base `HEAD`:** `b0ef805` (sin `git commit`, `git push`, tags, releases, deploys ni cambios remotos en Supabase)
- **Fecha de cierre:** 2027-01-01
- **Tema común de validación:** Faro óptico con lente de Fresnel (`1080×1920 @ 30 fps`, costo externo **`$0.00`**, 100 % local CPU)
- **Hardware medido:** Host de validación local Windows Server 2025 / Intel Xeon Platinum 8259CL / 31.54 GB RAM / 0 GB VRAM (`--gl swiftshader --crf 24 --concurrency 1`).
- **Fedora Linux (i7-1255U · 8 GB RAM · Intel UHD):** **`NOT VALIDATED`** en hardware real (salvaguardas de código presentes: `python3`, `ffmpeg` dinámico, `--concurrency 1`, `pestanas=1` con `<= 10 GiB RAM`, pero sin prueba directa en Fedora).

---

## 1. Resumen Ejecutivo

Los **5 nuevos MP4 (`stab-faro-v2-*`)** fueron generados **sin sobrescribir** los 5 MP4 de referencia de la ronda 1 (`stab-faro-*`). Todos los **5/5** alcanzaron **`NV QC = 100/100 PASS` (`blockingDefects: []`)**, **`Audio QC = 100/100 PASS`**, **`totalScriptPauseMs = 65 ms`**, **`involuntaryDeadSilences = 0`** y **desfase real VAD `< 15 ms`** (`start_drift = 10 ms`, `end_drift = 13 ms`).

Se mantuvieron intactos todos los umbrales de QC y se agregó un bloqueo nuevo real (`banner_unit_and_year_integrity_check` contra `"KM MENOS"` falso y años con coma como `"1,822"`). Durante la corrida real se detectaron y corrigieron **2 defectos adicionales en runtime** que no habían saltado en los tests unitarios aislados:

1. **`illustratedAssetForge.mjs`**: `resolveIllustratedSlot()` reutilizaba los assets obsoletos `world_25d_coastal_mystery` / `char_25d_coastal_mystery` de la ronda 1 en `assets/library/` por coincidencia de *tags*, ocultando el nuevo faro costero. Se añadió filtrado estricto por `requiredTheme` y `requiredArchetype`.
2. **Prefijos huérfanos en banners (`progressive3d` y `cards25d`)**: NV QC bloqueó `'EN 6 CAPAS'` (`progressive3d` escena 2) y `'A 40 KM'` (`cards25d` escena 2). Se actualizaron a `'SEIS CAPAS REALES'` y `` `${kmMatch[1]} KM REALES` `` respectivamente y se re-renderizaron ambos motores.

---

## 2. Tabla Comparativa Antes (`stab-faro-*`) vs. Después (`stab-faro-v2-*`)

| Motor | Ronda | Archivo | Duración / Tamaño | Video QC | Audio QC / LUFS / Pausa | Anim / RealAnim | Retención QC | NV QC (`blocking`) | `pHash` / `edge` / `flatBg` | VAD Drift (ini/fin) | Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **`clean_3d`** | Antes | [final.mp4](file:///c:/Users/jose.olan/Documents/IAvideo/public/proyectos/stab-faro-clean3d/final.mp4) | `20.43 s` / `7.49 MB` | `100 PASS` | `100 PASS` / `-16.3` / `65 ms` | — | `11/11 PASS` | `100 PASS` (`0`) | `0` / `0.1086` / `0.224` | — | CONDITIONAL |
| **`clean_3d`** | **Después** | [final.mp4](file:///c:/Users/jose.olan/Documents/IAvideo/public/proyectos/stab-faro-v2-clean3d/final.mp4) | `20.43 s` / `8.28 MB` | **`100 PASS`** | **`100 PASS`** / `-16.3` / `65 ms` | `97` / `91.1` | **`11/11 PASS`** | **`100 PASS`** (`0`) | `0` / `0.1196` / `0.156` | **`10 ms / 13 ms`** | **CONDITIONAL** |
| **`illustrated_25d`** | Antes | [final.mp4](file:///c:/Users/jose.olan/Documents/IAvideo/public/proyectos/stab-faro-ill25d/final.mp4) | `21.40 s` / `4.85 MB` | `97 PASS` | `100 PASS` / `-16.3` / `65 ms` | — | `11/11 PASS` | `86 FAIL` (`3`) | `1` / `0.0977` / `0.247` | — | FAIL |
| **`illustrated_25d`** | **Después** | [final.mp4](file:///c:/Users/jose.olan/Documents/IAvideo/public/proyectos/stab-faro-v2-ill25d/final.mp4) | `21.40 s` / `5.60 MB` | **`100 PASS`** | **`100 PASS`** / `-16.3` / `65 ms` | `97` / `96.1` | **`11/11 PASS`** | **`100 PASS`** (`0`) | `3` / `0.1140` / `0.310` | **`10 ms / 13 ms`** | **PASS** |
| **`progressive_3d`** | Antes | [final.mp4](file:///c:/Users/jose.olan/Documents/IAvideo/public/proyectos/stab-faro-progressive3d/final.mp4) | `25.20 s` / `6.01 MB` | `89 FAIL` | `100 PASS` / `-16.0` / `65 ms` | — | `7/11 FAIL` | `72 FAIL` (`2`) | `0` / `0.0757` / `0.321` | — | CONDITIONAL |
| **`progressive_3d`** | **Después** | [final.mp4](file:///c:/Users/jose.olan/Documents/IAvideo/public/proyectos/stab-faro-v2-progressive3d/final.mp4) | `25.20 s` / `5.65 MB` | `90 FAIL`* | **`100 PASS`** / `-16.1` / `65 ms` | `97` / `71.9` | `7/11 FAIL`* | **`100 PASS`** (`0`) | `2` / `0.0740` / `0.379` | **`10 ms / 13 ms`** | **CONDITIONAL** |
| **`illustrated_25d_cards`** | Antes | [final.mp4](file:///c:/Users/jose.olan/Documents/IAvideo/public/proyectos/stab-faro-cards25d/final.mp4) | `34.20 s` / `9.19 MB` | `100 PASS` | `100 PASS` / `-16.0` / `360 ms` | — | `8/11 FAIL` | `72 FAIL` (`2`) | `0` / `0.1004` / `0.211` | — | FAIL |
| **`illustrated_25d_cards`** | **Después** | [final.mp4](file:///c:/Users/jose.olan/Documents/IAvideo/public/proyectos/stab-faro-v2-cards25d/final.mp4) | `20.43 s` / `6.21 MB` | **`100 PASS`** | **`100 PASS`** / `-16.3` / **`65 ms`** | `86` / `91.7` | `9/11 FAIL`* | **`100 PASS`** (`0`) | `0` / `0.1823` / `0.168` | **`10 ms / 13 ms`** | **CONDITIONAL** |
| **`motion_3d_studio`** | Antes | [final.mp4](file:///c:/Users/jose.olan/Documents/IAvideo/public/proyectos/stab-faro-motion3d/final.mp4) | `20.43 s` / `6.86 MB` | `100 PASS` | `100 PASS` / `-16.3` / `65 ms` | — | `9/11 FAIL` | `86 FAIL` (`1`) | `0` / `0.0283` / `0.584` | — | CONDITIONAL |
| **`motion_3d_studio`** | **Después** | [final.mp4](file:///c:/Users/jose.olan/Documents/IAvideo/public/proyectos/stab-faro-v2-motion3d/final.mp4) | `20.43 s` / `8.27 MB` | `100 FAIL`* | **`100 PASS`** / `-16.3` / `65 ms` | `97` / `89.3` | `9/11 FAIL`* | **`100 PASS`** (`0`) | `0` / **`0.0489`** / **`0.412`** | **`10 ms / 13 ms`** | **CONDITIONAL** |

`*` Notas técnicas exactas sobre fallos residuales de Video/Retención QC:
- **`progressive_3d` (`90 FAIL`)**: `real_animation_not_zoom_only` (`score=71.9, ratio=0.76`) y `no_inter_video_phash_collision` (`intra_dups=5`, además de colisión esperada de escena fija bloqueada contra `stab-faro-progressive3d`). Retención `7/11` por regla de cámara `wide` estática y `narration_visual_representation` (0/10 al no usar actores `ModularActor3D`).
- **`illustrated_25d_cards` (`9/11 FAIL`)**: Retención marca `first_3s_action_check` (`idle=true`) y `narration_visual_representation_check` (`0/9`) por desajuste de esquema entre tarjetas 2.5D y acciones 3D.
- **`motion_3d_studio` (`100 FAIL`)**: únicamente `no_inter_video_phash_collision` (`intra_dups=0`, `interColl=true` al compartir la misma silueta nocturna del faro con `stab-faro-motion3d` de la ronda 1). Retención `9/11` por esquema de acciones `0/8`.

### Tiempos de render (`v2`, CPU local `--concurrency 1`)
- `stab-faro-v2-ill25d`: **`2m35s`** (re-render final tras fix de librería)
- `stab-faro-v2-cards25d`: **`3m32s`** (baja desde `5m12s` al eliminar la reescritura de 34 s)
- `stab-faro-v2-progressive3d`: **`4m34s`** (baja desde `5m02s`)
- `stab-faro-v2-clean3d`: **`7m45s`**
- `stab-faro-v2-motion3d`: **`10m16s`** (`352.39 s` en `taller-3d`, perfil `boceto`)

---

## 3. Defectos Corregidos y Causas Raíz

| Prioridad | Área | Causa raíz | Archivo(s) modificado(s) |
| :--- | :--- | :--- | :--- |
| **P0** | `illustrated_25d_cards` | `story_5_acts_viral` reescribía el guion factual de 62 palabras a ficción genérica (`"tres socios / cerraron dos puertas"`), metía `glue_beaker`, `slide_left` y cámaras `z=3.28–3.95` que recortaban personajes. | [viralScriptWriter.mjs](file:///c:/Users/jose.olan/Documents/IAvideo/src/lib/retention/viralScriptWriter.mjs), [factory_pipeline.mjs](file:///c:/Users/jose.olan/Documents/IAvideo/scripts/factory_pipeline.mjs), [cards25dTimelineBuilder.mjs](file:///c:/Users/jose.olan/Documents/IAvideo/src/lib/stylePacks/cards25dTimelineBuilder.mjs), [Illustrated25DPack.tsx](file:///c:/Users/jose.olan/Documents/IAvideo/src/remotion/stylePacks/Illustrated25DPack.tsx), [video.ts](file:///c:/Users/jose.olan/Documents/IAvideo/src/types/video.ts) |
| **P0** | `illustrated_25d` | No existía mundo costero/marítimo (dominaba el fallback de templo). Además, `resolveIllustratedSlot()` no filtraba por `requiredTheme` / `requiredArchetype` y reutilizaba `world_25d_coastal_mystery` de la ronda 1. | [illustratedAssetForge.mjs](file:///c:/Users/jose.olan/Documents/IAvideo/src/lib/illustrated/illustratedAssetForge.mjs), [IllustratedCinema25D.tsx](file:///c:/Users/jose.olan/Documents/IAvideo/src/remotion/IllustratedCinema25D.tsx), [factory_pipeline.mjs](file:///c:/Users/jose.olan/Documents/IAvideo/scripts/factory_pipeline.mjs) |
| **P1** | `clean_3d` | Fallback a `stage3d_edu_physics_lab` (pizarra `F1·d1 = F2·d2` y palanca pegada al actor). | [visualSceneDirector.mjs](file:///c:/Users/jose.olan/Documents/IAvideo/src/lib/director/visualSceneDirector.mjs), [stageColliders.json](file:///c:/Users/jose.olan/Documents/IAvideo/src/remotion/sets/stageColliders.json) |
| **P1** | Banners, unidades, años y QC | `kmMatch` añadía `"MENOS"` aunque el texto no hablase de ahorro; `KineticStageOverlay` formateaba años como `1,822`; `EN 6 CAPAS` y `A 40 KM` iniciaban con palabra huérfana; faltaba guardia bloqueante. | [creativeDirector7.mjs](file:///c:/Users/jose.olan/Documents/IAvideo/src/lib/creative/creativeDirector7.mjs), [cinematicDirector.mjs](file:///c:/Users/jose.olan/Documents/IAvideo/src/lib/director/cinematicDirector.mjs), [KineticStageOverlay.tsx](file:///c:/Users/jose.olan/Documents/IAvideo/src/remotion/components/KineticStageOverlay.tsx), [qc_narrative_visual.py](file:///c:/Users/jose.olan/Documents/IAvideo/scripts/qc_narrative_visual.py) |
| **P1** | `progressive_3d` y `motion_3d_studio` | Hook `progressive_3d` duraba `5.00 s` y usaba `endMarker` (desfasando etiquetas 1 frase). En `motion_3d_studio` el cielo/mar nocturno carecía de detalle (`edge=0.0283`). | [progressiveTimelineBuilder.mjs](file:///c:/Users/jose.olan/Documents/IAvideo/src/lib/progressive/progressiveTimelineBuilder.mjs), [motion3dDirector.mjs](file:///c:/Users/jose.olan/Documents/IAvideo/src/lib/motion3d/motion3dDirector.mjs) |

---

## 4. Inspección Visual y Auditiva Real (por MP4 `v2`)

Todas las hojas de contacto (`contact_sheet.png`) fueron inspeccionadas directamente:

1. **`stab-faro-v2-ill25d` (`PASS`)** — [contact_sheet.png](file:///c:/Users/jose.olan/Documents/IAvideo/public/proyectos/stab-faro-v2-ill25d/contact_sheet.png)
   - Confirmado contexto **100 % costero** en **3 escenarios distintos**: `coastal_lighthouse_cliff` (faro rojo/blanco en acantilado, luna, olas, haz dorado), `fresnel_lens_macro` (anillos escalonados de Fresnel en primer plano) y `stormy_sea_horizon` (horizonte nocturno, faro lejano y barco rojo). Ingeniero con abrigo naval y lentes persistentes en todos los cuadros. Sin templo, sin `40 KM MENOS` ni `1,822`.
   - *Detalles menores:* en `stormy_sea_horizon` la lente héroe flota sobre el casco del barco rojo; el badge `AÑO 1822` sigue visible en `00:10`.
2. **`stab-faro-v2-cards25d` (`CONDITIONAL`)** — [contact_sheet.png](file:///c:/Users/jose.olan/Documents/IAvideo/public/proyectos/stab-faro-v2-cards25d/contact_sheet.png)
   - Guion factual exacto (`20.43 s`, 62 palabras, TTS `65 ms`, cero `"tres socios"`), prop `fresnel_lens` sobre el banco, cero recortes de personajes en planos solo y dúo (`z>=4.45 / 5.25`), cero solapes `slide_left` (`pHash=0`). `TopBanner` de escena 2 actualizado a **`40 KM REALES`**.
   - *Defectos restantes:* la placa pintada en la pared del fondo (`FRESNEL ANILLOS` / `40 KM`) roza el borde superior en varios encuadres y las 3 salas reutilizadas (`lab_office_1974`, `boardroom_1977`, `church_choir_hall`) aún comparten arquitectura de oficina/ventanas (solo varía el piso).
3. **`stab-faro-v2-clean3d` (`CONDITIONAL`)** — [contact_sheet.png](file:///c:/Users/jose.olan/Documents/IAvideo/public/proyectos/stab-faro-v2-clean3d/contact_sheet.png)
   - Eliminados por completo la pizarra `F1·d1 = F2·d2`, el clipping de palanca, `40 KM MENOS` y `1,822`. Banners limpios (`LUZ A 40 KM`, `VENCE LA NIEBLA`, `LENTE EN ANILLOS`, `HAZ PARALELO`, `4X MÁS BRILLO`, `SALVA BARCOS HOY`) y badge **`AÑO 1822`**. Alex e Iris con atuendo de ingeniero y lentes persistentes.
   - *Defectos restantes:* `stage3d_world_ocean` y `stage3d_world_mountain` usan conos rayados estilizados, extras tipo peón y suelo enlosado en vez de un faro 3D dedicado; el badge `AÑO 1822` persiste brevemente en `00:10`.
4. **`stab-faro-v2-progressive3d` (`CONDITIONAL`)** — [contact_sheet.png](file:///c:/Users/jose.olan/Documents/IAvideo/public/proyectos/stab-faro-v2-progressive3d/contact_sheet.png)
   - Hook dividido en 2 beats ágiles (`0–1.37 s`: `LUZ A 40 KM`; `1.37–3.65 s`: **`SEIS CAPAS REALES`**). Etiquetas `1..6` sincronizadas al inicio exacto de `Uno/Dos/Tres/Cuatro/Cinco/Seis` y transformación acumulada real sobre el mismo barco rojo/faro/pueblo/boyas.
   - *Defectos restantes:* la captura `00:23` cae sobre el wipe `splitCompareBaseline` mostrando `ANTES · BASELINE` mientras el subtítulo dice `COLOR GRADING ACES`; fallos esperados de cámara fija en Video QC (`90 FAIL`) y Retención QC (`7/11`).
5. **`stab-faro-v2-motion3d` (`CONDITIONAL`)** — [contact_sheet.png](file:///c:/Users/jose.olan/Documents/IAvideo/public/proyectos/stab-faro-v2-motion3d/contact_sheet.png)
   - Render `taller-3d` notablemente más rico: anillos de espuma oceánica, cielo estrellado (`140` estrellas), rocas en el horizonte, doble haz volumétrico, barco rojo y despiece de linterna en `00:10`. `edge` subió de `0.0283 → 0.0489` y `flatBg` bajó de `0.584 → 0.412`.
   - *Defectos restantes:* el banner de `00:17` dice **`LEJOS MISMA`** por cruce de límite de oración; `interColl=true` contra la ronda 1; render CPU lento (`10m16s`).

### Audio, silencios y sincronización (los 5 `v2`)
- **Loudness:** `-16.1` a `-16.3 LUFS` | **True Peak:** `-2.9` a `-4.0 dBTP` | **SNR voz/música:** `16.4` a `17.6 dB` | **Ducking:** `true` en 5/5.
- **Silencios muertos involuntarios:** `0` en 5/5 | **`totalScriptPauseMs`:** `65 ms` en 5/5 (incluido `cards25d`, que bajó de `360 ms`).
- **Sincronización real VAD (`audio.mp3` vs. `timestamps.json`):** `start_drift = 10 ms`, `end_drift = 13 ms` en 5/5 (`< 60 ms`).
- **Pausa interna máxima natural:** `310–320 ms` (respiración de puntuación entre oraciones, sin cortes de voz).

---

## 5. Pruebas, Build y Verificación de Referencias

- **`npx tsc --noEmit`:** `TSC_RC:0`
- **`npm test`:** **`192/192 pass, 0 fail`** (`12.55 s`, incluye 6 pruebas nuevas en [post_render_fixes.test.mjs](file:///c:/Users/jose.olan/Documents/IAvideo/tests/unit/post_render_fixes.test.mjs))
- **`npm run build`:** `BUILD_RC:0` (Next.js 16.5.3 Turbopack; solo advertencias previas de `fs` dinámico en `assetLibrary.mjs`)
- **`stab-faro-*` de ronda 1 intactos:** los 5 MP4 originales conservan sus tamaños y marcas de tiempo previas (`2026-12-31T00:33Z` – `01:08Z`).

---

## 6. Próximos Pasos Recomendados (fuera de esta ronda)

1. Corregir el cruce de oración que produjo `'LEJOS MISMA'` en `motion_3d_studio` y añadir un mundo exterior marítimo nativo para `illustrated_25d_cards` + reubicar la placa de pared para evitar el roce superior.
2. Ajustar la posición `y` del prop héroe en `stormy_sea_horizon` (`illustrated_25d`) para despejar el casco del barco rojo y limitar la persistencia de badges de año (`AÑO 1822`) a la escena donde se pronuncia.
3. Alinear los esquemas de `Retention QC` y `no_inter_video_phash_collision` para carriles sin `ModularActor3D` y para regeneraciones de la misma escena bloqueada (`progressive_3d`, `motion_3d_studio`).
4. Validar en **Fedora Linux (i7-1255U / 8 GB RAM / Intel UHD)** cuando haya acceso al equipo.
