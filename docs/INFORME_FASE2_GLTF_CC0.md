# Informe Ejecutivo — IAvideoPlataform (Fase 2 · glTF CC0, Contacto Real, Cortes Directos y QC v3)

- **Costo total en APIs externas:** `$0.00` (100% local: KayKit CC0, Three.js, Remotion SwiftShader, Edge TTS, FFmpeg local, síntesis procedural de audio/SFX y Supabase Plan Free).
- **Licencia 3D verificada:** *KayKit: Adventurers Character Pack (1.0)* de Kay Lousberg — **CC0 1.0 Universal (Dominio Público)**. Inventario completo y hashes SHA-256 en [public/assets/models/LICENSES.md](../public/assets/models/LICENSES.md).

## 1. Cambios técnicos principales

1. **Sustitución total de primitivas por modelos glTF riggeados CC0 (`GltfActor3D.tsx` + `CartoonActor3D.tsx`):**
   - Carga determinista con caché global y `delayRender`/`continueRender`/`cancelRender` en `src/remotion/three/GltfActor3D.tsx`.
   - Instanciación independiente con `SkeletonUtils.clone` + clips reales de KayKit (`1H_Melee_Attack_Chop`, `Walking_A`, `Running_A`, `Interact`, `PickUp`, `Hit_A`, `Idle`).
   - Corrección crítica de nombres de huesos sanitizados por `GLTFLoader` (`handslotr`/`handslotl` en lugar de `handslot.r`/`handslot.l`) y cálculo local por acumulación de matrices hasta `root`.
   - Eliminación del disco facial 2D flotante: la cabeza esculpida de KayKit es sólida desde frente, 3/4 y perfil, con *lip-sync* 3D discreto.
   - Recoloración del atlas 8×4 conservando el sombreado vertical para `egyptian_worker`, `egyptian_architect`, `detective`, `engineer` y `student`.
   - Eliminación de *shadow acne* con `shadow-bias={-0.0006}`, `shadow-normalBias={0.045}` y `receiveShadow={false}` en meshes del personaje.

2. **Acciones con contacto real mano ↔ objeto:**
   - **`build_chisel`:** mazo anclado a `handslotr`, cincel continuo desde `handslotl` hasta la cara superior del bloque de caliza situado frente al obrero (`z=1.05`), y 16 fragmentos/chispas parabólicas al impacto.
   - **`haul_rope`:** cuerda continua (`TubeGeometry` sobre `CatmullRomCurve3`) desde el amarre del trineo hasta ambas manos (`handslotl`/`handslotr`); avance real coordinado del actor, cuerda, trineo sobre rodillos giratorios y bloque de **2.5 toneladas**.
   - **Props adicionales verificados:** linterna con haz volumétrico (`flashlight`), lupa dorada (`magnifying_glass`), pergamino (`papyrus_scroll`), puntero técnico (`pointer`) y tableta (`tablet`).

3. **Escenarios en 3 planos, cortes directos `<= 3.5s` y eliminación de planos de relleno:**
   - `MainVideo.tsx` usa `hard_cut` por defecto y **elimina el solapamiento `CROSSFADE_FRAMES`** en cortes duros (cero imágenes fantasma).
   - `EgyptQuarryWorkshop3D` reconstruido con primer plano (escombros, rodillo, vasija), plano medio (pista de arena húmeda, gradas rocosas, andamio con polea, mesa de papiro) y fondo (5 trabajadores glTF CC0 animados, Gran Pirámide de 7 niveles con sillares y `SkyDome3D` `1024×512`).
   - Eliminada la caja negra de relleno en `EgyptPalaceHall3D` y reemplazada por mesa de piedra arenisca con planos + Hemiunu activo.
   - Texturas procedurales con `RepeatWrapping` en todos los pisos de Noir (`adoquín húmedo`, `madera de archivo`, `rejilla metálica`) y Educativo (`mosaico de laboratorio`, `piso industrial`, consola metálica en `LabTechSet3D`).

4. **Corrección factual verificada y subtítulos numéricos:**
   - **Peso promedio de bloques:** `2.5 TONELADAS` en banner y narración (`dos toneladas y media`), acorde a *Smithsonian* / *PBS NOVA* (~2.3 t métricas promedio).
   - **Antigüedad de la Gran Pirámide:** `4,500 AÑOS EN PIE` (`cuatro mil quinientos años`, c. 2560 a. C.), acorde a *Britannica* / *Smithsonian Magazine*.
   - **Arena húmeda bajo trineos:** estudio de la Universidad de Ámsterdam (*Physical Review Letters*, 2014).
   - **Personajes:** **Hemiunu** conservado (visir histórico de Keops); la escriba ficticia **"Merit"** fue eliminada.
   - `numberFormatter.mjs` y `sceneContract.mjs` actualizados para convertir `"cuatro mil quinientos"` → `4,500` y `"dos toneladas y media"` → `2.5 TONELADAS`.

5. **QC bloqueante v3 (`scripts/qc_narrative_visual.py`):**
   - Nuevas compuertas obligatorias (cualquiera en FAIL devuelve `exit 2`): `narrated_action_object_visible`, `hand_object_contact_verified`, `flat_background_ratio_35`, `max_cut_duration_3_5s` y `historical_fact_guard`.
   - Verificado que el antiguo `val-v6-egipto-piramides` **reprobó** con `passed: false`, `score: 0` (`exit 2`).

## 2. Resultados QC verificados y sincronización en Supabase (`iavideo-media`)

| Slug | Duración | Cortes | QC Video | QC Audio | QC Anim | QC v3 | `flatBgShare` (máx `0.20`) | Orig → Web (MB) | Compresión |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `prueba-cantera-8s` | `9.20s` | 3 (`<=3.21s`) | `90 PASS`* | `100 PASS` | — | **`100 PASS`** | `0.000` | `10.96 → 1.31` | `88%` |
| `val-v6-egipto-piramides` | `32.10s` | 14 (`<=3.4s`) | `99 PASS`* | `100 PASS` | `97 PASS` | **`100 PASS`** | `0.000` | `15.27 → 4.11` | `73%` |
| `val-v6-suspenso-reloj-medianoche` | `33.37s` | 13 (`<=3.4s`) | `99 PASS`* | `100 PASS` | `94 PASS` | **`100 PASS`** | `0.000` | `12.85 → 3.88` | `70%` |
| `val-v6-educativo-palanca-arquimedes` | `31.77s` | 13 (`<=3.4s`) | `99 PASS`* | `100 PASS` | `97 PASS` | **`100 PASS`** | `0.111` | `11.94 → 3.53` | `70%` |

- **Almacenamiento total en Supabase Free (4 MP4 web):** **`12.83 MB`** (reducción del **75%** desde `51.02 MB`).
- *Nota sobre `qc_video.py`:* las únicas observaciones no bloqueantes en `prueba-cantera-8s` y `val-v6-suspenso-reloj-medianoche` provienen del requisito deliberado de usar `hard_cut` en todas las escenas (1 tipo de transición) y la duración de prueba de 9.2 s.

### URLs públicas en Supabase Storage (`iavideo-media`)
- **`prueba-cantera-8s`** (`id: 26da5a63-1bc5-46a7-98ba-5f55e90bf9a3`):
  `https://ujoxxrnmltdpyakxkqiw.supabase.co/storage/v1/object/public/iavideo-media/proyectos/prueba-cantera-8s/final.mp4`
- **`val-v6-egipto-piramides`** (`id: 6c683d3a-5bc3-4e13-ac1d-a9b0a59b2f4b`):
  `https://ujoxxrnmltdpyakxkqiw.supabase.co/storage/v1/object/public/iavideo-media/proyectos/val-v6-egipto-piramides/final.mp4`
- **`val-v6-suspenso-reloj-medianoche`** (`id: 70013a7e-6035-4a2b-becc-0bb1d18182f3`):
  `https://ujoxxrnmltdpyakxkqiw.supabase.co/storage/v1/object/public/iavideo-media/proyectos/val-v6-suspenso-reloj-medianoche/final.mp4`
- **`val-v6-educativo-palanca-arquimedes`** (`id: f51a35f4-01a0-497b-a618-3619297fca6d`):
  `https://ujoxxrnmltdpyakxkqiw.supabase.co/storage/v1/object/public/iavideo-media/proyectos/val-v6-educativo-palanca-arquimedes/final.mp4`

## 3. Notas honestas / oportunidades futuras
- Aunque recoloreados a tonos tierra/lino/técnicos, los modelos KayKit `Barbarian.glb`/`Rogue.glb`/`Knight.glb` conservan su silueta base de aventurero (brazaletes/cinturón), y el *lip-sync* 3D queda cubierto por la barba completa de `Barbarian`.
- En el video Noir (`val-v6-suspenso-reloj-medianoche`), `animation_qc` marcó un aviso leve de deslizamiento de pie (`15.0 px/frame` durante el clip `open_door`/`run` en cámara en movimiento).
- Los 4 videos subidos ya pueden reproducirse directamente en `https://iavideo-plataform.vercel.app/`.
