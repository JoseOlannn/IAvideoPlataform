# Informe Final — V4 Final Validation & Quality Closure

- **Repositorio:** `https://github.com/JoseOlannn/IAvideoPlataform`
- **Base `HEAD`:** `b0ef805` (sin `git add`, `commit`, `push`, `tag`, releases, despliegues ni cambios en Supabase/Vercel)
- **Fecha:** 2027-01-01
- **Tema común:** Faro óptico con lente de Fresnel (`1080×1920 @ 30 fps`)
- **Hardware medido:** Windows Server 2025 / Intel Xeon Platinum 8259CL / 31.54 GB RAM / 0 GB VRAM (`--gl swiftshader --crf 24 --concurrency 1`)
- **Nota honesta sobre audio:** en este entorno headless no se realizó escucha humana por altavoces; la validación auditiva se respaldó con mediciones reales PCM/FFmpeg (`LUFS`, `dBTP`, `SNR`, `ducking`, `0` silencios muertos, pausa interna máxima natural `310–320 ms` y drift VAD `start=10 ms / end=13 ms`).

---

## 1. Resumen Ejecutivo

La auditoría y corrección selectiva V4 cerró las causas raíz pendientes de **`progressive_3d`** y **`clean_3d`**, sin modificar ni re-renderizar ninguno de los tres motores ya aprobados en V3 (`illustrated_25d`, `motion_3d_studio`, `illustrated_25d_cards`), sin reducir ningún umbral de calidad y sin borrar ni sobrescribir ninguno de los **14 MP4 históricos** (5 V1 + 5 V2 + 4 V3).

**Los 5 motores alcanzan `PASS` con evidencia real de MP4 (`100P` en Video, `100P` en Audio, `11/11P` en Retención, `100P blk=0` en NV QC y `interColl=false`).**

---

## 2. Estado Inicial V3 vs. Estado Final V4

| Motor | Visual | Audio | Retención | NV QC | Estado |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `illustrated_25d` | V3 preservado (`100P`) | V3 preservado (`100P`) | V3 preservado (`11/11P`) | V3 preservado (`100P blk=0`) | **PASS** |
| `motion_3d_studio` | V3 preservado (`100P`) | V3 preservado (`100P`) | V3 preservado (`11/11P`) | V3 preservado (`100P blk=0`) | **PASS** |
| `illustrated_25d_cards` | V3 preservado (`100P`) | V3 preservado (`100P`) | V3 preservado (`11/11P`) | V3 preservado (`100P blk=0`) | **PASS** |
| `progressive_3d` | **`100P`** (`defects: []`, `coll=[]`, `ratio=1.53`) | **`100P`** (`-16.1 LUFS`, `0` silencios) | **`11/11P`** | **`100P blk=0`** | **PASS** |
| `clean_3d` | **`100P`** (`defects: []`, `pH=0`, `crowd=0`) | **`100P`** (`-16.3 LUFS`, `0` silencios) | **`11/11P`** | **`100P blk=0`** | **PASS** |

---

## 3. Causas Raíz Encontradas

### A. `progressive_3d` (`100F*`, colisión pHash y flash `ANTES · BASELINE`)
1. **Regla exacta de `100F*`:** únicamente el check `no_inter_video_phash_collision` (`passed: false`) en `qc_video.py`.
2. **Causa raíz de la colisión pHash:** NO era un fallo del detector ni una coincidencia de familia: `stab-faro-v3-progressive3d` y `val-progressive-barco-puerto` compartían literalmente la misma cámara fija de barco (`[1.0, 3.85, 15.6] → [0.15, 1.55, -2.2]`) aunque `stab-faro-*` trata del **faro óptico Fresnel** y no de un barco pesquero genérico. Además, `HarborWaterSurface` tenía `uCameraPos` fijado a esa misma posición.
3. **Causa raíz del flash gris de `0.47 s` (`00:23`):** `MainVideo.tsx` activaba `showBaselinePhase = isCompareFinale && localFrame < 14` al inicio de la escena final (`23.58–25.18 s`), mostrando geometría gris plana `ANTES · BASELINE` justo mientras la narración decía `"ACES convierte el bloque en cine"`.

### B. `clean_3d` (extras tipo peón en `00:07` y rocas oscuras)
1. **Extras tipo peón (`crowd_count = 8` en escenas 4 y 5):** `applyUniversalCrowdScaleRule()` en `autoPlacementSolver.mjs` usaba `\d{3,}` sin contexto semántico, confundiendo el año **`"1822"`** en `"En 1822, Fresnel cortó un lente grueso..."` con una multitud humana.
2. **Rocas casi negras en `mountain` y `ocean`:** `rockTex` en `ProceduralWorld3D.tsx` pintaba `#475569` y `meshStandardMaterial` lo multiplicaba por `color={st.color}` (`#475569` / `#334155`), oscureciendo el albedo al cuadrado (`~#131A26`).

---

## 4. Archivos Modificados (NO se tocó `qc_video.py` ni los 3 motores protegidos)

- [sceneIdentityLock.mjs](file:///c:/Users/jose.olan/Documents/IAvideo/src/lib/progressive/sceneIdentityLock.mjs): variante determinista `lighthouse_hero` (`camera [-4.2, 3.1, 13.4] → [1.1, 2.25, -2.8]`, `fov: 40`) activada solo en temas de faro/lente Fresnel; conserva bit-a-bit el descriptor `harbor_fishing_boat` por defecto.
- [progressiveDirector.mjs](file:///c:/Users/jose.olan/Documents/IAvideo/src/lib/progressive/progressiveDirector.mjs): propaga `{ topic, scriptText }` a `createLockedSceneDescriptor()`.
- [ProgressiveScene3D.tsx](file:///c:/Users/jose.olan/Documents/IAvideo/src/remotion/three/ProgressiveScene3D.tsx): `uCameraPos` dinámico en el shader Fresnel del agua para cualquier cámara bloqueada.
- [MainVideo.tsx](file:///c:/Users/jose.olan/Documents/IAvideo/src/remotion/MainVideo.tsx): eliminado el flash gris `showBaselinePhase` en `progressive_3d`, conservando el barrido luminoso dorado limpio (`0..18` frames) sobre la escena final `06/06 ACES` y sin alterar duración ni sync.
- [autoPlacementSolver.mjs](file:///c:/Users/jose.olan/Documents/IAvideo/src/lib/director/autoPlacementSolver.mjs): `applyUniversalCrowdScaleRule()` descarta años calendario y magnitudes físicas (`km`, `grados`, `segundos`, etc.) y exige sustantivos humanos para cifras numéricas.
- [ProceduralWorld3D.tsx](file:///c:/Users/jose.olan/Documents/IAvideo/src/remotion/sets/ProceduralWorld3D.tsx): `rockTex` neutral mineral clara (`#DCE3EE`) y tonos de pizarra iluminados (`#6E8299`/`#5A6D84` alpino, `#586E87`/`#465B73` costero) sin tocar el faro de `ocean` ni la supresión de crowd en `water_waves`.
- [v4_closure_regressions.test.mjs](file:///c:/Users/jose.olan/Documents/IAvideo/tests/unit/v4_closure_regressions.test.mjs): 4 pruebas comportamentales de regresión.

---

## 5. Pruebas Nuevas y Resultados

En [v4_closure_regressions.test.mjs](file:///c:/Users/jose.olan/Documents/IAvideo/tests/unit/v4_closure_regressions.test.mjs):
1. `applyUniversalCrowdScaleRule`: `"En 1822..."`, `"400 kilómetros"` y `"180 grados"` devuelven `crowd_count = 0`; `"Miles de obreros"` y `"200 trabajadores"` devuelven `crowd_count >= 6`. (**PASS**)
2. `progressive_3d`: encuadre `lighthouse_hero` distinto al `harbor_default` (`camera.position` y `sceneIdentityHash` diferentes) e invariancia `verifySceneIdentityInvariant` `locked: true` en las 7 etapas `0..6`. (**PASS**)
3. `qc_video.py`: sensibilidad pHash intacta — proyectos de distinta familia con dHashes idénticos siguen disparando `interVideoHashCollision = True`, mientras revisiones `v1/v2/v3/v4` se aislan en `sameFamilyRevisionMatches`. (**PASS**)
4. Motores protegidos (`illustrated_25d`, `cards25d`, `creativeDirector7`): cero regresión. (**PASS**)

---

## 6. Resultados de TypeScript, Suite Completa y Build

- **`npx tsc --noEmit`:** `TSC_RC:0` (0 errores)
- **`npm test`:** **`202/202 pass, 0 fail`** (`14.73 s`)
- **`npm run build`:** `BUILD_RC:0` (Next.js 16.5.3 Turbopack; solo advertencias previas de `fs` dinámico en `assetLibrary.mjs`)

---

## 7. Evidencia de Inspección de los 2 MP4 Nuevos

1. **`stab-faro-v4-progressive3d`** — [final.mp4](file:///c:/Users/jose.olan/Documents/IAvideo/public/proyectos/stab-faro-v4-progressive3d/final.mp4) · [contact_sheet.png](file:///c:/Users/jose.olan/Documents/IAvideo/public/proyectos/stab-faro-v4-progressive3d/contact_sheet.png)
   - `1080×1920 @ 30 fps`, `25.20 s`, `5.79 MB`, render `4m48s`, `hash=ff3c78c32e6c`.
   - **Cierre `t=22.8s, 23.7s, 24.4s, 25.0s` inspeccionado en tira FFmpeg (`prog_finale_strip.png`):** en `t=22.8s` se muestra `6 · COLOR GRADING`; en `t=23.7s` barrido luminoso dorado limpio sobre `06/06 ACES` (`"COLOR GRADING ACES"`, **sin flash gris `ANTES · BASELINE`**); en `t=24.4s` y `t=25.0s` encuadre final `MISMA GEOMETRÍA` estable.
   - **Distancias pHash reales:** vs `val-progressive-barco-puerto` **`hits_le5=0, min_hamming=19`**; vs `stab-faro-v3-progressive3d` **`hits_le5=0, min_hamming=20`**; vs `stab-faro-v3-clean3d` **`hits_le5=0, min_hamming=20`**.
   - **Audio / Sync:** `-16.1 LUFS`, `-3.0 dBTP`, SNR `17.6 dB`, `0` silencios muertos, `totalScriptPauseMs = 65 ms`, pausa interna máxima `320 ms`, drift VAD **`10 ms` inicio / `13 ms` fin**.

2. **`stab-faro-v4-clean3d`** — [final.mp4](file:///c:/Users/jose.olan/Documents/IAvideo/public/proyectos/stab-faro-v4-clean3d/final.mp4) · [contact_sheet.png](file:///c:/Users/jose.olan/Documents/IAvideo/public/proyectos/stab-faro-v4-clean3d/contact_sheet.png)
   - `1080×1920 @ 30 fps`, `20.43 s`, `8.30 MB`, render `7m39s`.
   - **Frames críticos `t=6.5s, 7.5s, 12.5s, 17.5s` inspeccionados en tira FFmpeg (`clean_check_strip.png`):** **`crowdCounts = [0,0,0,0,0,0,0,0,0]`** (cero extras tipo peón en `00:07`); rocas multifaceta de pizarra gris-azulada con lectura clara de planos y grietas minerales tanto en `mountain` como en `ocean`; faro rojo/blanco completo visible dentro del cuadro en `ocean` (`00:10`, `00:17`).
   - **Distancias pHash reales:** vs `val-progressive-barco-puerto` **`hits_le5=0, min_hamming=20`**; vs `stab-faro-v3-progressive3d` **`hits_le5=0, min_hamming=23`**; vs `stab-faro-v3-clean3d` `hits_le5=8, min_hamming=0` (misma familia `sameFamilyRevisionMatches`).
   - **Audio / Sync:** `-16.3 LUFS`, `-3.2 dBTP`, SNR `17.0 dB`, `0` silencios muertos, `totalScriptPauseMs = 65 ms`, pausa interna máxima `310 ms`, drift VAD **`10 ms` inicio / `13 ms` fin**.

---

## 8. Comparación V3 vs. V4

| Métrica | `progressive_3d` V3 | `progressive_3d` V4 | `clean_3d` V3 | `clean_3d` V4 |
| :--- | :--- | :--- | :--- | :--- |
| **Video QC** | `100F` (`coll=[val-prog...]`) | **`100P`** (`coll=[]`) | `100P` | **`100P`** |
| **Animación / Ratio** | `97` / `1.05` (`score=77.1`) | **`97` / `1.53`** (`score=85.7`) | `97` / `1.11` | **`97` / `1.12`** |
| **`uniqueVisualRatio`** | `0.833` | **`0.944`** | — | — |
| **Flash `ANTES · BASELINE` en `00:23`** | Sí (`0.47 s` gris) | **Eliminado** (barrido dorado sobre `06/06 ACES`) | N/A | N/A |
| **`crowd_count` en `"En 1822..."`** | N/A | N/A | `8, 8` (extras tipo peón) | **`0, 0`** |
| **Top empty / flatBg** | `0.510` / `0.375` | `0.628` / `0.436` | `0.198` / `0.266` | **`0.106` / `0.192`** |
| **Audio / Retención / NV** | `100P` / `11/11P` / `100P` | **`100P` / `11/11P` / `100P`** | `100P` / `11/11P` / `100P` | **`100P` / `11/11P` / `100P`** |
| **VAD Drift (ini/fin)** | `10 / 13 ms` | **`10 / 13 ms`** | `10 / 13 ms` | **`10 / 13 ms`** |

**Integridad histórica confirmada:** los **14 MP4** de V1 (`5`), V2 (`5`) y V3 (`4`) siguen presentes con sus tamaños y marcas de tiempo originales.

---

## 9. Estado Individual de los Cinco Motores

1. **`illustrated_25d` (`stab-faro-v2-ill25d`):** **`PASS`** (preservado, sin modificar ni re-renderizar).
2. **`motion_3d_studio` (`stab-faro-v3-motion3d`):** **`PASS`** (preservado, sin modificar ni re-renderizar).
3. **`illustrated_25d_cards` (`stab-faro-v3-cards25d`):** **`PASS`** (preservado, sin modificar ni re-renderizar).
4. **`progressive_3d` (`stab-faro-v4-progressive3d`):** **`PASS`** (cerrados `100F*`, colisión pHash y flash gris).
5. **`clean_3d` (`stab-faro-v4-clean3d`):** **`PASS`** (cerrados extras tipo peón de `"1822"` y rocas oscuras).

---

## 10. Defectos Pendientes y Riesgos (No Bloqueantes)

- En **`clean_3d`**, en las escenas `stage3d_world_ocean` (`00:01`, `00:10`, `00:17`), los personajes siguen parados sobre la superficie del agua estilizada (convención escénica; no bloqueante).
- El badge **`AÑO 1822`** persiste ligeramente en la escena siguiente (`00:10`) tras mencionarse en `00:07` (visible en `clean_3d` e `ill25d`).
- En **`progressive_3d`**, `topEmptyWallRatio` (`0.628`) y `flatBackgroundRatio` (`0.436`) subieron levemente por incluir más cielo nocturno estrellado en el ángulo contrapicado `lighthouse_hero` (visualmente intencional y sin bloqueo).
- **Escucha humana por altavoces** no ejecutada en entorno headless (se validó con métricas acústicas y VAD reales).
- Riesgo operativo: `assets/kits/taller-3d/` sigue ignorado por git (solo afecta a `motion_3d_studio` en máquinas nuevas).

---

## 11. Costo Externo Real

- **`$0.00`** (Edge TTS gratuito, síntesis musical/SFX procedural local en Python, Remotion local CPU con SwiftShader).

---

## 12. Estado de Validación Fedora 44 / 8 GB RAM

- **`NOT VALIDATED`** en hardware real Fedora 44 / Intel i7-1255U / 8 GB RAM / Intel UHD. Las salvaguardas de código (`python3`, `ffmpeg` dinámico, `--concurrency 1`, `pestanas=1` en `<= 10 GiB RAM`) existen, pero no deben declararse validadas hasta ejecutar una corrida real en ese equipo.
