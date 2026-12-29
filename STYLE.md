# Contrato Visual y Audiovisual — IAvideoPlataform 6.0 (`STYLE.md` v6.0 · Estandarización Total)

> **Regla absoluta:** Costo `$0.00`, 100 % local (Three.js procedural + Remotion + Edge TTS + FFmpeg/Python). Cero hardcoding por video de prueba: todo video futuro generado desde un simple prompt utiliza exactamente el mismo motor estandarizado (`factory_pipeline.mjs`).

---

## 1. Arquitectura Modular de Escenarios y Colisiones (Fuente Única de Verdad)

- **Registro compartido:** [`src/remotion/sets/stageColliders.json`](src/remotion/sets/stageColliders.json) — consumido simultáneamente por TypeScript/Three.js, Node (`autoPlacementSolver.mjs`) y Python (`qc_narrative_visual.py` v6.0).
- **Módulos por género (`src/remotion/sets/`):**
  - `EgyptSets.tsx`: `stage3d_egypt_pyramid_site` (pirámide retrasada a `z = -9.6`, rampa a `z = -4.3`), `stage3d_egypt_quarry_workshop`, `stage3d_egypt_palace_hall`.
  - `NoirSets.tsx`: `stage3d_noir_rainy_alley`, `stage3d_noir_archive_room`, `stage3d_noir_corridor`.
  - `EduSets.tsx`: `stage3d_edu_physics_lab`, `stage3d_edu_hologram_stage`, `stage3d_edu_workshop_studio`.
  - `GenericSets.tsx` (**AI Environment Generator 6.0**): `stage3d_modular_ancient_roman`, `stage3d_modular_stone_quarry`, `stage3d_modular_historical_plaza`, `stage3d_modular_space_cosmos`, `stage3d_modular_science_observatory`.
  - `shared.tsx`: `LivingExtra3D` (ningún extra de fondo puede quedar estático ni mirando de frente a cámara).
- **Auto-Placement Solver (`src/lib/director/autoPlacementSolver.mjs`):**
  - Garantiza margen de seguridad **`>= 0.45`** respecto a cualquier obstáculo sólido, **`>= 0.72`** entre actores y línea de visión limpia hacia props protagonistas (`verifyHeroPropSightline`).
  - **Regla universal de escala en multitudes (`applyUniversalCrowdScaleRule`):** cualquier escena que mencione cifras `>= 50`, "miles", "obreros", "multitud", "romanos", "ejército" o "ciudad" activa `crowd_count >= 8` desde esa misma escena (incluyendo el segundo 0).

---

## 2. Motor de Personajes Orgánico — AI Character Forge 6.0 (`ModularActor3D.tsx`)

- **Silueta orgánica:** torso esculpido con `LatheGeometry` adaptado a `bodyType`, puente anatómico de clavícula y hombros, cuello engrosado (`r = 0.118–0.148`), articulaciones redondeadas, manos con palma + pulgar y calzado/sandalias con suela, puntera redondeada y correas.
- **Diferenciación PBR:** piel mate cálida (`roughness: 0.56`), telas tejidas (`roughness: 0.88`), metales (`metalness: 0.78–0.82`, `roughness: 0.22–0.28`).
- **Lip-sync móvil:** apertura bucal ampliada (`+35 %`) en textura UV `512×512` sobre `SphereGeometry` rotada `-π/2` → `+Z`, con parpadeo determinista, respiración e inclinación sutil al hablar.
- **Épocas soportadas:** `historical_egypt`, `historical_greece`, `ancient_roman`, `space_cosmos`, `noir_1940s`, `modern_lab`, `contemporary`, `fantasy` (KayKit RPG restringido **exclusivamente** a `fantasy`).

---

## 3. Story-to-Action Engine, Cámara 6.0 y Continuidad UI

- **Story-to-Action (`visualSceneDirector.mjs`):** transforma cualquier `script.txt` + `timestamps.json` en escenas 3D ejecutables (`generateScenesFromScriptAndTimestamps`) alineadas a palabras reales (`<= 3.35 s` por corte, `hard_cut` por defecto).
- **Cámara Cinematográfica 6.0 (`Stage3D.tsx`):** `establishing`, `wide`, `medium`, `closeup`, `extreme_closeup`, `over_the_shoulder`, `low_angle`, `high_angle`, `prop_focus` + movimientos `dolly_in`, `dolly_out`, `dolly_track`, `orbit_hero`, `crane_up`, `crane_down`, `pan_left`, `pan_right`, `tracking`, `tilt_up`, `tilt_down`, `whip_pan`.
- **Continuidad `TopBanner` sin parpadeos (`src/lib/video/bannerContinuity.mjs`):** si dos escenas consecutivas comparten el mismo texto normalizado, el banner permanece fijo en `opacity: 1` sin reiniciar spring ni fade de salida.

---

## 4. Audio Modular, Pronunciación Fonética y Música por Familia de Género

- **Pronunciación fonética (`config/tts_pronunciation.json` + `scripts/audio/pronunciation.py`):** acentúa nombres propios/técnicos para Edge TTS (`Hemiunu → Hemiúnu`, `Guiza → Guíza`, `Vitruvio → Vitrúvio`) **sin alterar la ortografía visible** en subtítulos.
- **Música procedural diferenciada (`scripts/audio/music_composer.py`):**
  - `historical_ancient`: *frame drum* / darbuka suave + escala frigia modal y cuerda punteada.
  - `noir_thriller`: pulso de contrabajo + piano menor disperso.
  - `science_edu`: pulso ligero de marimba / pluck pentatónico.
  - `documentary`: cama de cuerdas cálidas con crescendo.
- **Masterización (`scripts/audio/mastering.py`):** reverb de sala contextual (`stone_hall`, `noir_corridor`, `lab_room`), sidechain ducking y normalización `-16 LUFS`.

---

## 5. Proveedores Intercambiables (7 Dominios) y Perfil `social_1080p`

- `src/lib/providers/registry.mjs`: `image`, `video`, `animation`, `models_3d`, `voice`, `music`, `sfx` (100 % locales `$0.00` por defecto; cero llamadas pagadas simuladas).
- `src/lib/video/exportProfiles.mjs`: `social_1080p` por defecto (`1080×1920`, `30 fps`, H.264 `yuv420p` `+faststart`, AAC `128k`, CRF `25`).

---

## 6. QC Bloqueante v6.0 (`scripts/qc_narrative_visual.py`)

4 capas independientes bloqueantes (`technicalQc`, `visualQc`, `temporalQc`, `narrativeAndAudioQc`) + `artisticQuality` (`technicalQuality`, `visualQuality`, `narrativeQuality`, `scenarioDiversity`, `actionDiversity`):
- `actor_obstacle_collision_check` (validado contra `stageColliders.json`, margen `0.45`).
- `prop_sightline_check` (línea de visión limpia hacia prop protagonista en `prop_focus`).
- `crowd_scale_alignment_check` (`crowd_count >= 6` cuando narra escala masiva).
- `no_rpg_models_in_non_fantasy`, `character_blueprints_verified`, `rendered_hand_object_contact_check`, `flat_background_ratio_35`, `max_cut_duration_3_5s`, `banner_script_number_consistency`, `historical_fact_guard`.
