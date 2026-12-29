# Contrato Visual y Audiovisual — IAvideoPlataform 5.0 (`STYLE.md` v5.0)

> **Regla absoluta:** Costo `$0.00`, 100 % local (Three.js procedural + Remotion + Edge TTS + FFmpeg/Python). Prohibido usar modelos RPG de fantasía (KayKit `Barbarian`, `Rogue`, `Mage`, `Knight`, `Rogue_Hooded`) fuera del género `fantasy`.

---

## 1. Motor de Personajes 3D — AI Character Forge (`5.0`)

- **Generador declarativo:** `src/lib/character/characterForge.mjs` (`scripts/characterForge.mjs` CLI) genera `character_blueprints.json` antes de renderizar, adaptando vestuario, tocados, vello facial y props a la época y género:
  - `historical_egypt` — obreros con torso limpio, *shendyt*, cinta de lino y sandalias; visir Hemiunu con túnica plisada blanca, collar *usekh*, *nemes* rayado y barba ceremonial fina.
  - `noir_1940s` — Clara con gabardina, *fedora* y linterna; Tomás con chaleco de *tweed*, corbata, lentes 3D y lupa; Sombra con abrigo oscuro y sombrero noir.
  - `modern_lab` — Sofía con bata de laboratorio, gafete, lentes 3D, chongo y puntero; Mateo con sudadera, pantalón oscuro, cabello rizado y tableta.
  - `historical_greece` — Arquímedes con *himation* drapeado, cenefa dorada, barba clásica **debajo de la boca** y pergamino.
- **Rig paramétrico (`ModularActor3D.tsx`):**
  - Articulaciones reales en 2 segmentos (`shoulder-elbow-wrist`, `hip-knee-ankle`, `waist-torso-neck-head`).
  - Sockets reales: `headSocket`, `faceRegion`, `neckSocket`, `torsoSocket`, `hipSocket`, `handSlotR`, `handSlotL`.
  - **Rostro UV 3D (`512×512` `CanvasTexture`):** mapeado sobre `SphereGeometry` rotada `[0, -π/2, 0]` (`u = 0.5` al frente `+Z`, costura atrás `-Z`). Ojos con iris y brillo, cejas expresivas, nariz y orejas 3D sutiles, y **lip-sync real por visemas en español** (`closed`, `narrow_f`, `smile_e`, `round_o`, `wide_a`). Cero discos 2D planos flotantes.
  - **Anti-acné de sombras:** `receiveShadow={false}` en mallas de actor; `shadow-bias={-0.0006}` y `shadow-normalBias={0.045}` en luces direccionales.
- **Continuidad (`cinematicDirector.mjs`):** `ContinuityMemory` rastrea posición, orientación, vestuario, prop sostenido, avance de trineo y ángulo de puerta entre escenas.

---

## 2. Escenarios 3D, Cámara y Ritmo

- **Escenarios narrativos de 3 capas (`DioramaSetsNarrative3D.tsx`):**
  - `stage3d_egypt_pyramid_site`, `stage3d_egypt_quarry_workshop` (5 obreros modulares egipcios al fondo), `stage3d_egypt_palace_hall` (sin pedestal negro).
  - `stage3d_noir_rainy_alley`, `stage3d_noir_archive_room`, `stage3d_noir_corridor`.
  - `stage3d_edu_physics_lab`, `stage3d_edu_hologram_stage`, `stage3d_edu_workshop_studio`, `stage3d_lab_tech`.
- **Texturas con `RepeatWrapping`** en pisos grandes para evitar fondos lisos (`flat_background_ratio_35 <= 0.35`).
- **Transición por defecto:** `hard_cut` (corte directo sin fantasma de crossfade).
- **Ritmo de corte:** máximo **`3 500 ms`** por corte en shorts (alineado a `timestamps.json` con `alignScenesToTimestamps`).
- **9 planos cinematográficos:** `establishing`, `wide`, `medium`, `closeup`, `extreme_closeup`, `over_the_shoulder`, `low_angle`, `high_angle`, `prop_focus`.
- **Banners y subtítulos:** `TopBanner` coherente numéricamente con el guion; subtítulos palabra por palabra con formateo numérico en español (`cuatro mil quinientos` → `4,500`, `dos toneladas y media` → `2.5 TONELADAS`).

---

## 3. Audio Procedural y Reverb Contextual

- `scripts/audio_engine.py`: 9 géneros musicales procedurales (3 stems con curva de intensidad), 12 categorías SFX estéreo, sidechain ducking y normalización `loudnorm` (`-16 LUFS`, `TP -1.5 dBTP`).
- **Reverb de sala contextual (`--room-reverb`):** `auto` | `dry` | `stone_hall` | `noir_corridor` | `lab_room` (multi-tap procedural en NumPy, `$0.00`).

---

## 4. Perfiles de Exportación (`src/lib/video/exportProfiles.mjs`)

| Perfil | Resolución | FPS | Códec / Audio | CRF | Uso |
| --- | --- | --- | --- | --- | --- |
| **`social_1080p` (default)** | `1080 × 1920` | `30` | `libx264` (`yuv420p`, `+faststart`) / AAC `128k` | `25` | Entrega nativa TikTok, Shorts y Reels |
| **`preview_720p` (opt-in)** | `720 × 1280` | `30` | `libx264` (`yuv420p`, `+faststart`) / AAC `96k` | `28` | Vista previa ligera para nube Free |

---

## 5. QC Bloqueante de 4 Capas (`scripts/qc_narrative_visual.py` v4)

1. **`technicalQc`**: integridad de `scenes.json`, MP4 legible, `1080×1920 @ 30 fps`, pista de audio presente.
2. **`visualQc`**: `no_rpg_models_in_non_fantasy`, `character_blueprints_verified`, `rendered_hand_object_contact_check` (densidad de bordes real en `y=38%..78%`), `flat_background_ratio_35`, `top_empty_wall_ratio`, `actor_edge_clipping_check`, `floatingObjectsCount`, clon frontal, variedad de planos/escenarios y consistencia de vestuario.
3. **`temporalQc`**: `max_cut_duration_3_5s`, `frozenPairsCount == 0` (`qc_report.json`) y `animation_qc_report.json`.
4. **`narrativeAndAudioQc`**: `narrated_action_object_visible`, `banner_script_number_consistency`, `semantic_scene_alignment`, `historical_fact_guard` y cruce real con `audio_report.json` (`passed`, `clippedSamples <= 10`, `SNR >= 6 dB`, `duckingApplied`).
