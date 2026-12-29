# Informe Ejecutivo — IAvideoPlataform 5.0 · AI Character Forge

> **Fecha:** 2026-12-29 · **Costo real:** `$0.00` (100 % local, cero APIs pagadas, `BLENDER=NOT_INSTALLED`) · **Estado Git / Nube:** Árbol de trabajo local sin `git commit`, sin `git push`, sin tags y sin sincronización a Supabase/Vercel (a la espera de autorización explícita del dueño).

---

## 1. Problema raíz resuelto

1. **Incompatibilidad temática de modelos RPG KayKit:** Los modelos `Barbarian.glb`, `Rogue.glb`, `Mage.glb`, `Knight.glb` y `Rogue_Hooded.glb` conservaban siluetas vikingas/medievales/RPG incluso recoloreados (bárbaro en Guiza, caballero medieval en un laboratorio de física, mago con frascos en un caso noir).
2. **Discrepancia `720×1280` vs `1080×1920`:** Remotion renderizaba `final.mp4` a `1080×1920 @ 30 fps`, pero `scripts/sync_media.mjs` degradaba `final_web.mp4` por defecto a `maxWidth = 720` (`CRF 28`).
3. **QC insuficiente para contacto real y RPG:** `qc_narrative_visual.py` v3 confiaba en la bandera `hand_contact_verified=true` sin analizar bordes en la zona de interacción ni prohibir modelos RPG fuera de `fantasy`.
4. **Falta de continuidad persistente, reverb de sala y personaje ficticio:** `CAST_TEMPLATES.historia` aún contenía a `"merit"`, faltaba `ContinuityMemory` y el audio no aplicaba reverberación acústica contextual por entorno.

---

## 2. Arquitectura implementada (5.0)

| Componente | Archivo | Responsabilidad |
| --- | --- | --- |
| **Contratos TS 5.0** | [src/types/video.ts](file:///c:/Users/jose.olan/Documents/IAvideo/src/types/video.ts) | `CharacterEra`, `HeadwearType`, `CharacterBlueprint`, `ContinuityState`, `ExportProfileId`, `rig_type: "modular_forge_3d"`. |
| **AI Character Forge** | [src/lib/character/characterForge.mjs](file:///c:/Users/jose.olan/Documents/IAvideo/src/lib/character/characterForge.mjs) · [scripts/characterForge.mjs](file:///c:/Users/jose.olan/Documents/IAvideo/scripts/characterForge.mjs) | Generador declarativo local de `character_blueprints.json` (`historical_egypt`, `historical_greece`, `noir_1940s`, `modern_lab`, `contemporary`, `fantasy`) + guardia `assertNoRpgModelsInNonFantasy()`. |
| **Cinematic Director 5.0** | [src/lib/director/cinematicDirector.mjs](file:///c:/Users/jose.olan/Documents/IAvideo/src/lib/director/cinematicDirector.mjs) | Envuelve dirección creativa + blueprints + `ContinuityMemory` (posición, orientación, vestuario, prop sostenido, avance de trineo y puerta) + anti-repetición. |
| **Motor 3D Paramétrico** | [src/remotion/three/ModularActor3D.tsx](file:///c:/Users/jose.olan/Documents/IAvideo/src/remotion/three/ModularActor3D.tsx) | Rig humanoide 2 segmentos con articulaciones redondeadas (hombros, codos, cadera, rodillas), rostro UV `512×512` (`SphereGeometry` rotada `-π/2` → `+Z`), lip-sync por visemas en español, tocados y vestuario fieles a época, props FK anclados a mano y `receiveShadow={false}`. |
| **Restricción KayKit** | [src/remotion/three/CartoonActor3D.tsx](file:///c:/Users/jose.olan/Documents/IAvideo/src/remotion/three/CartoonActor3D.tsx) · [public/assets/models/LICENSES.md](file:///c:/Users/jose.olan/Documents/IAvideo/public/assets/models/LICENSES.md) | `GltfActor3D` queda restringido **exclusivamente** a `genre === "fantasy"` / `era === "fantasy"`; todos los demás géneros usan `ModularActor3D`. |
| **Extras egipcios** | [src/remotion/three/DioramaSetsNarrative3D.tsx](file:///c:/Users/jose.olan/Documents/IAvideo/src/remotion/three/DioramaSetsNarrative3D.tsx) | Los 5 trabajadores de fondo de `EgyptQuarryWorkshop3D` pasan de `GltfActor3D` a `ModularActor3D` (*shendyt* + cinta de lino). |
| **Audio + Reverb contextual** | [scripts/audio_engine.py](file:///c:/Users/jose.olan/Documents/IAvideo/scripts/audio_engine.py) | `--room-reverb auto\|dry\|stone_hall\|noir_corridor\|lab_room` procedural en NumPy (multi-tap estéreo, `$0.00`, voz 78 % directa / 22 % sala). |
| **Perfiles de exportación** | [src/lib/video/exportProfiles.mjs](file:///c:/Users/jose.olan/Documents/IAvideo/src/lib/video/exportProfiles.mjs) · [scripts/sync_media.mjs](file:///c:/Users/jose.olan/Documents/IAvideo/scripts/sync_media.mjs) | `social_1080p` por defecto (`1080×1920`, `30 fps`, H.264 `yuv420p` `+faststart`, AAC `128k`, CRF `25`); `preview_720p` opt-in; registro real de dimensiones `ffprobe`. |
| **QC Bloqueante v4 (4 capas)** | [scripts/qc_narrative_visual.py](file:///c:/Users/jose.olan/Documents/IAvideo/scripts/qc_narrative_visual.py) | 4 capas bloqueantes (`technicalQc`, `visualQc`, `temporalQc`, `narrativeAndAudioQc`) con `no_rpg_models_in_non_fantasy`, `character_blueprints_verified` y `rendered_hand_object_contact_check`. |
| **Pipeline y limpieza** | [scripts/factory_pipeline.mjs](file:///c:/Users/jose.olan/Documents/IAvideo/scripts/factory_pipeline.mjs) · [src/lib/director/visualSceneDirector.mjs](file:///c:/Users/jose.olan/Documents/IAvideo/src/lib/director/visualSceneDirector.mjs) | Emite `character_blueprints.json` automáticamente en `creative_plan`; se eliminó el personaje ficticio `"merit"`. |

---

## 3. Métricas reales verificadas (3 géneros, `1080×1920 @ 30 fps`)

| Video | Tamaño | Duración | Códecs | QC 7 ejes | QC v4 (4 capas) | `flatBg` | `edgeDensity` | Audio (LUFS / SNR / Ducking / Reverb / Clipping / SFX) |
| --- | ---: | ---: | --- | ---: | --- | ---: | ---: | --- |
| `val-v6-egipto-piramides` | `14.00 MB` | `32.10 s` | `h264`/`aac` | **99/100 PASS** | **100/100 PASS** (`T/V/Tm/N&A` ✅) | `0.197` (share `0.0`) | `0.1385` | `-16.5 LUFS` / `16.5 dB` / `5.6 dB` / `stone_hall` / `0` / `10` |
| `val-v6-suspenso-reloj-medianoche` | `12.18 MB` | `33.37 s` | `h264`/`aac` | **99/100 PASS** | **100/100 PASS** (`T/V/Tm/N&A` ✅) | `0.187` (share `0.0`) | `0.0984` | `-16.4 LUFS` / `17.4 dB` / `5.5 dB` / `noir_corridor` / `0` / `9` |
| `val-v6-educativo-palanca-arquimedes` | `10.59 MB` | `31.77 s` | `h264`/`aac` | **99/100 PASS** | **100/100 PASS** (`T/V/Tm/N&A` ✅) | `0.267` (share `0.111`) | `0.0982` | `-16.5 LUFS` / `19.2 dB` / `5.3 dB` / `lab_room` / `0` / `9` |

*En los 3 videos:* `noRpgModelsInNonFantasyPassed: true`, `characterBlueprintsVerifiedPassed: true`, `renderedHandObjectContactPassed: true`, `maxCutDuration3_5sPassed: true`, `historicalFactGuardPassed: true`, `frontFacingCloneRatio: 0.0`, `pHashDuplicatePairs: 0`, `blockingDefects: []`.

---

## 4. Correcciones aplicadas tras inspección visual cuadro a cuadro

En la primera pasada de inspección visual de las hojas de contacto se detectaron 3 defectos reales en `ModularActor3D.tsx` y se corrigieron antes del re-render final:

1. **Color inconsistente de pantalón (Tomás/Mateo/Sofía):** `upperLeg` usaba `leatherCol` mientras `lowerLeg` usaba `secondaryCol` (causando piernas blancas en Tomás por `#F1F5F9`). Corregido a un color de pantalón unificado (`#3F3A36` Tomás, `#1E293B` Mateo, `#1E3A5F` Sofía).
2. **Huecos en hombros, rodillas, codos y cadera:** Añadidas esferas de unión (`shoulder`, `elbow`, `knee`, `hip`) y acercamiento de `armAttachX` al `88 %` de `shoulderW`.
3. **Proporción facial y colisión de props:** Cabeza ajustada de `r = 0.32` → `0.29`, ojos bajados (`eyeY: 236 → 246`), gafete de Sofía ajustado al pecho y puntero inclinado hacia fuera para no cruzar frente al rostro.

---

## 5. Evidencia visual (local)

- **Comparativa Antes (KayKit RPG v2) vs Después (AI Character Forge 5.0):** [before_after_reconstruction_v3.png](file:///c:/Users/jose.olan/Documents/IAvideo/public/proyectos/before_after_reconstruction_v3.png)
- **Cuadros clave (`build_chisel`, Hemiunu, arrastre, Clara/Tomás, Arquímedes, Sofía/Mateo):** [keyframes_grid_v3.png](file:///c:/Users/jose.olan/Documents/IAvideo/public/proyectos/_v3_inspection/keyframes_grid_v3.png)
- **Hojas de contacto 3×3 finales:**
  - [val-v6-egipto-piramides/contact_sheet.png](file:///c:/Users/jose.olan/Documents/IAvideo/public/proyectos/val-v6-egipto-piramides/contact_sheet.png)
  - [val-v6-suspenso-reloj-medianoche/contact_sheet.png](file:///c:/Users/jose.olan/Documents/IAvideo/public/proyectos/val-v6-suspenso-reloj-medianoche/contact_sheet.png)
  - [val-v6-educativo-palanca-arquimedes/contact_sheet.png](file:///c:/Users/jose.olan/Documents/IAvideo/public/proyectos/val-v6-educativo-palanca-arquimedes/contact_sheet.png)

---

## 6. Documentación y pruebas actualizadas

- Actualizados: [STYLE.md](file:///c:/Users/jose.olan/Documents/IAvideo/STYLE.md) (`v5.0`), [README.md](file:///c:/Users/jose.olan/Documents/IAvideo/README.md), [public/assets/models/LICENSES.md](file:///c:/Users/jose.olan/Documents/IAvideo/public/assets/models/LICENSES.md).
- Pruebas añadidas en [tests/unit/narrative_visual_engine.test.mjs](file:///c:/Users/jose.olan/Documents/IAvideo/tests/unit/narrative_visual_engine.test.mjs) (AI Character Forge, `ContinuityMemory`, `ExportProfiles` y bloqueo `Barbarian/gltf_cc0` en QC v4).

---

## 7. Limitaciones honestas y próximos pasos sugeridos

1. **`validate_scenes.mjs` sigue validando enums v4.0:** Emite advertencias no bloqueantes para escenas 3D `stage3d_*` y outfits nuevos (`egyptian_worker`, `egyptian_architect`, `ribbon_*`). Conviene actualizar su catálogo en una siguiente iteración.
2. **Transición única (`hard_cut`):** `qc_report.json` marca `99/100` (y no `100/100`) por usar exclusivamente `hard_cut` (decisión deliberada para eliminar frames fantasma de crossfade).
3. **Geometría estilizada procedural:** Al no haber Blender instalado localmente, `ModularActor3D.tsx` produce personajes estilizados limpios tipo animación 3D ligera (`Lathe`/`Capsule`/`Sphere` + UV `512×512`). Para calidad tipo estudio AAA con *blendshapes* faciales habría que modelar o importar una base neutra CC0 externa.
4. **Entorno de Arquímedes:** El cameo griego reutiliza `stage3d_edu_workshop_studio`; un set dedicado de Siracusa elevaría aún más la ambientación histórica.

---

## 8. Confirmación de restricciones

- **Costo total de APIs externas:** `$0.00`.
- **KayKit RPG fuera de `fantasy`:** **0 apariciones** (verificado en escenas, blueprints, extras de fondo y QC v4).
- **Acciones Git / Nube:** **Ninguna ejecutada** (sin `commit`, `push`, `tag`, sync a Supabase ni deploy a Vercel).
