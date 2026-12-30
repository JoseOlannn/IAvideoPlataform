# INFORME 10.0 — AI Creative Universe (IAvideoPlataform)

Fecha de verificación local: **2026-12-30** · Base: `main` (`cd73346`) · Costo real en APIs externas: **`$0.00`**

> **Regla de honestidad técnica**: en este equipo (`31.5 GB RAM`, `383.4 GB` libres, `0 GB VRAM` / CPU + ANGLE, sin Blender ni PyTorch/Diffusers instalados), **ningún modelo 3D neuronal local está ejecutándose**. Todos los recursos se producen mediante **`procedural_3d_synthesis`** (exportando archivos binarios **glTF 2.0 `.glb` reales** en Node puro) y **`asset_reuse_variation`** (reutilización persistente por UUID), etiquetados explícitamente sin fingir generación neuronal.

## 1. Arquitectura integrada (sin motor paralelo)

Todos los módulos viven bajo `src/lib/universe/` y se integran directamente en `factory_pipeline.mjs`, `Stage3D.tsx`, `MainVideo.tsx`, `sceneSyncCodec.mjs`, `worldGenerator.mjs` y `actionEngine3d.mjs`:

| Módulo | Función real |
| --- | --- |
| `src/lib/universe/glbBuilder.mjs` | Empaquetador binario **glTF 2.0 (`.glb`)** puro en Node (magic `0x46546C67`, versión `2`, chunks `JSON`+`BIN`, posiciones, normales, índices, PBR, `extras.universeMeta`) + `validateGlbBinary`. *(Three.js `GLTFExporter` requiere `FileReader` inexistente en Node `v24.18.0`.)* |
| `src/lib/universe/creativeUniverseMemory.mjs` | Biblioteca persistente en `public/creative_universe/` (`universe_registry.json`, `characters/<uuid>/`, `worlds/<uuid>/`, `objects/<uuid>/`), archivos originales + `.glb`, UUID, SHA-256, versión, dependencias, historial de uso, etiquetas semánticas, espejo en `src/lib/assets/registry.mjs`. |
| `src/lib/universe/creativeDiversityEngine.mjs` | Auditoría y desplazamiento de semillas deterministas en 10 ejes (`characters`, `facialSignatures`, `silhouettes`, `worlds`, `actions`, `poses`, `cameras`, `transitions`, `music`, `sfx`). Respeta reuso justificado (`reusedFromUuid` + `reuseReason`). |
| `src/lib/universe/generativePipeline.mjs` | Pipeline explícito de 9 etapas (`idea` → `conceptual_design` → `construction` → `materials` → `rigging` → `animation` → `validation` → `registry` → `render`) + sonda honesta `checkLocalGenerativeCapabilities()`. |
| `src/lib/universe/characterForge10.mjs` | Forja original en **7 especies** (`human`, `animal`, `creature`, `robot`, `alien`, `historical`, `fantasy`) con nombre, historia, personalidad, edad narrativa, `facialStructure`, `bodyProportions`, vestuario/calzado/materiales, voz española real de Edge TTS, `rigSpec`, repertorio, `identityHash` y `.glb`. |
| `src/lib/universe/worldForge10.mjs` + `worldGenerator.mjs` | **21 arquetipos de mundo** (15 previos + 6 nuevos: `planet`, `space_station`, `ocean`, `ruins`, `ancient_civilization`, `fantasy_realm`) con zonas navegables, `navPoints`, `cameraAnchors`, variaciones climáticas (`clear`, `rain`, `snow`, `fog`, `storm`, `dust`, `aurora`, `zero_g_dust`), AABBs, `architectureHash` y `.glb`. |
| `src/lib/universe/objectForge10.mjs` | **13 categorías** (`sword`, `tool`, `vehicle`, `machine`, `furniture`, `scifi_weapon`, `tech_device`, `animal`, `fantasy_creature`, `plant`, `monumental_door`, `historical_artifact`, `futuristic_tech`) con geometría multi-parte, PBR, escala, AABB, comportamiento animado y `.glb`. |
| `src/lib/universe/animationDirector10.mjs` + `actionEngine3d.mjs` | Máquina de estados determinista + 8 nuevas acciones (`walk_slow`, `walk_fast`, `get_up`, `climb_stairs`, `manipulate_object`, `look_at_object`, `express_emotion`, `interact_character`) con easing, root motion, IK/lookAt, lip-sync y mapa Foley. |
| `src/lib/universe/autonomousVisualDirector.mjs` | Puente entre el Guionista / Viral Hook Engine 9.0 y el Universo 10.0. Elige estilo (`cinematic`, `realistic`, `stylized`, `anime`, `stop_motion`, `documentary`, `comic_3d`), crea o reutiliza personajes/mundos/objetos, escribe `universe_manifest.json` y enriquece `scenes.json` en 3 locaciones cohesivas. |
| `src/remotion/three/UniverseActor3D.tsx` | Renderizado 3D diferenciado para especies no humanas (`robot`, `alien`, `animal`, `creature`, `fantasy`). |
| `src/remotion/three/UniverseObjects3D.tsx` | Renderizado 3D procedural con animación conductual (`hover`, `rotate`, `swing_open`, `pulse_energy`, `breathe`, `wheel_spin`). |
| `src/lib/universe/universeQc.mjs` + `scripts/qc_universe_10.mjs` | QC 10.0 de **7 checks bloqueantes** (geometría `.glb` binaria, consistencia de identidad, rig/vestuario, continuidad mundo/objetos/AABB, píxeles/movimiento MP4 real, procedencia honesta y fidelidad de reuso). |

## 2. Memoria Creativa Persistente real (`public/creative_universe/`)

- **Personajes únicos registrados**: **`12`** (`12` `faceSignatures` distintas, 100% con `blueprint.json` + `model.glb`).
- **Mundos únicos registrados**: **`23`** (todos con `world_spec.json` + `model.glb`).
- **Objetos/criaturas registrados**: **`18`** (todos con `object_spec.json` + `model.glb`).
- **Total archivos `.glb` binarios glTF 2.0 en disco**: **`53`** (**`1003.5 KB`**).

## 3. Verificación técnica

- `npx tsc --noEmit`: **0 errores**
- `npm test`: **134/134 PASS** (incluyendo 5 suites completas en `tests/unit/creative_universe_10_0.test.mjs`)
- `npm run build` (Next.js 16.5.3 Turbopack): **PASS**

## 4. Validación real con 8 videos renderizados (`1080×1920@30fps`, `$0.00`)

| Slug | Estilo | Mundo héroe | Especies | Video QC | Audio QC | NV QC | Retention 9.0* | Universe QC 10.0 | Anim real / pHash dup |
| --- | --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: |
| `val-v10-medieval` | `cinematic` | `castle` | `historical + historical` | **100** | **100** | **100** | **9/9 PASS (97)** | **7/7 PASS** | 97.3 / 0 |
| `val-v10-suspenso` | `realistic` | `ruins` | `human` | **100** | **100** | **100** | **9/9 PASS (96)** | **7/7 PASS** | 95.1 / 0 |
| `val-v10-scifi` | `anime` | `space_station` | `robot + alien` | **100** | **100** | 72 | **9/9 PASS (96)** | 6/7 FAIL† | 96.4 / 0 |
| `val-v10-comedia` | `stop_motion` | `house` | `human + animal` | **100** | **100** | **100** | **9/9 PASS (96)** | **7/7 PASS** | 99.7 / 0 |
| `val-v10-educativo` | `documentary` | `ancient_civilization` | `fantasy + creature` | **100** | **100** | **100** | 8/9 FAIL (86)‡ | **7/7 PASS** | 96.8 / 0 |
| `val-v10-fantasia` | `stylized` | `ancient_civilization` | `fantasy + creature` | **100** | **100** | 86 | **9/9 PASS (96)** | 6/7 FAIL† | 95.3 / 0 |
| `val-v10-emocional` | `cinematic` | `ancient_civilization` | `human` | **100** | **100** | 86 | **9/9 PASS (96)** | 6/7 FAIL† | 94.1 / 0 |
| `val-v10-reuso-continuacion` | `cinematic` | `ancient_civilization` (reuso) | `fantasy + creature` (reuso) | **100** | **100** | **100** | **9/9 PASS (96)** | **7/7 PASS** | 91.5 / 0 |

*\*Nota honesta: `retentionEstimatedScore` es una estimación heurística local (`isEstimate: true`); `realPlatformMetrics` es `null`.*
*†En `scifi` y `fantasia`, el único check fallido de NV fue `hand_object_contact_verified` sobre escenas de especies no humanas (y `cut_audio_alignment` en Escena 2 de `scifi`); en `emocional`, solo `cut_audio_alignment` en Escena 2 (`1690 ms`).*
*‡En `educativo`, solo `narrative_progression_check` (curva de tensión < 0.85 en el guion).*

## 5. Prueba de Reuso Deliberado (`val-v10-fantasia` → `val-v10-reuso-continuacion`)

- **Personaje UUID idéntico**: `4a579628-2136-4d24-a5e6-cf74e41438a3` (**`true`**)
- **`identityHash` idéntico**: `f94b3a0a7bb9298b5957952e` (**`true`**)
- **Vestuario justificado cambiado**: `#991B1B` (original día) → `#1E1B4B` (capa nocturna impermeable bajo lluvia)
- **Mundo UUID idéntico**: `5fdabfa6-11fd-47a3-a693-e13006dc43ad` (**`true`**) · `architectureHash` idéntico (**`true`**)
- **Zona / clima / iluminación variados**: `entry / dust / golden` → **`sanctum_vista / rain / night`**
- **Universe QC 10.0 (`reuse_fidelity_check`)**: **`7/7 PASS`**

## 6. Evidencias visuales locales

- Showcase 7 géneros: `public/proyectos/v10_universe_showcase.png`
- Comparativa de reuso fiel: `public/proyectos/v10_reuse_comparison.png`
- Hojas de contacto 3×3: `public/proyectos/val-v10-*/contact_sheet.png`
- Videos MP4 locales: `public/proyectos/val-v10-*/final.mp4`

## 7. Limitaciones técnicas reales detectadas (transparencia total)

1. **Hardware y modelos neuronales 3D**: host sin GPU VRAM dedicada (`0 GB VRAM`), sin Blender ni PyTorch/Diffusers. Modelos neuronales locales (TripoSR, InstantMesh, Stable-Fast-3D) requieren `>= 6 GB VRAM NVIDIA/CUDA` (o `>= 16 GB` unificado en Apple Silicon) y `~8–15 GB` de disco.
2. **Enrutado visual de `species: "fantasy"`**: en `UniverseActor3D.tsx`, `"fantasy"` cayó en el bloque de criatura cuadrúpeda alada; conviene añadir morfología bípeda fantástica dedicada para exploradores/magos y separar las reglas léxicas de `inferCastSpecs` (para que `"vehículo explorador"` en `val-v10-educativo` no dispare `"explorador"` → `fantasy` y `"educacion"` / `"emocional"` seleccionen `ocean` / `mountain` antes que `ancient_civilization`).
3. **Banner fallback en `val-v10-*`**: algunos titulares secundarios usaron pares genéricos extraídos del guion (`GOLPEÓ ACERO`, `CAYÓ NOCHE`, `AMBOS MANIPULARON`).
4. **3/8 Universe QC en `6/7`**: `hand_object_contact_verified` en especies no humanas y `cut_audio_alignment` en micro-cortes de escena 2 de `scifi`/`emocional`.
5. **Validación de `scenes.mjs`**: `validate_scenes.mjs` reporta avisos sobre enum de outfits personalizados (`medieval_smith`) y algunos Foley nuevos (`chisel_strike`, `heavy_thud`, `relay_click`), sin bloquear el render.
6. **Sin publicación/subida externa**: no se ejecutó `git commit`, `git push`, migraciones remotas, sincronización a Supabase ni despliegue en Vercel.

## 8. Informe de costos

| Concepto | Costo real |
| --- | :---: |
| Síntesis 3D procedural y exportación `.glb` v2 | **$0.00** |
| Voz TTS (`edge-tts` local) | **$0.00** |
| Música y Foley procedurales (`audio_engine.py`) | **$0.00** |
| Renderizado 8 × `1080×1920@30fps` (Remotion + ANGLE) | **$0.00** |
| QC automatizado (Video, Audio, NV v9, Retención 9.0, Universe 10.0) | **$0.00** |
| **Total APIs externas** | **`$0.00`** |
