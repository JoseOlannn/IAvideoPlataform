---
name: crear-video
description: "Fábrica autónoma IAvideo Studio 2.0 (COSTO $0): genera videos narrativos cinemáticos (9:16, 16:9 o 1:1) con 20 locaciones 2.5D parallax, 18 props animados, motion graphics, rig stickman 2.0, audio_engine.py (música + SFX + ducking), render Remotion, QC con ffprobe + contact_sheet.png y persistencia en Supabase."
---

# Skill: `/crear-video "<tema>" [short|long] [9:16|16:9|1:1]`

Orquesta las **12 etapas con checkpoints reanudables** en `public/proyectos/<slug>/pipeline_state.json`.

## Regla crítica de costo $0

- **PROHIBIDO** usar APIs de pago (NO OpenAI, NO ElevenLabs, NO Anthropic, NO Remotion Lambda, NO Gemini API de pago).
- Toda la dirección audiovisual se genera localmente en Remotion + Python (`edge-tts` + `numpy` + `ffmpeg.exe`).

---

## Flujo de 12 etapas

1. **Inicializar pipeline**:
   ```powershell
   node scripts/pipeline_runner.mjs init --slug <slug> --topic "<tema>" --format short --aspect-ratio 9:16 --category science_technology
   ```
2. **Investigación verificada (`research`)**: valida hechos con `search_web` cuando aplique.
3. **Guion original (`script_generation`)**: gancho fuerte en 5s, texto hablado limpio en `public/proyectos/<slug>/guion.txt`.
4. **Narración normalizada (`voice_narration` + `subtitle_sync`)**:
   ```powershell
   python scripts/generar_voz.py --slug <slug> --text-file public/proyectos/<slug>/guion.txt --voice es-MX-JorgeNeural
   ```
5. **Dirección cinemática (`storyboard`, `scene_breakdown`, `visual_config`)**:
   - Cambios visuales cada **2–5 segundos** alineados al milisegundo con `timestamps.json`.
   - Evita repetir la misma composición consecutiva; combina `shot_type`, `lighting`, `props_json`, `motion_graphic`, `banner_style`, `transition` y `sfx_cue`.
   - **Locaciones (20)**: `earth_space_spin`, `earth_sudden_brake`, `earth_oceans_poles`, `earth_day_night_split`, `city_inertia_storm`, `space_lab`, `chalk_physics`, `hospital_exterior_noche`, `urgencias`, `quirofano`, `clinica_rural`, `casa_cocina`, `recamara`, `rancho_exterior`, `sala_juntas`, `room`, `hospital`, `street_night`, `office`, `classroom`.
   - **Props (18)**: `camilla`, `monitor_ecg`, `reloj`, `calendario`, `telefono`, `laptop`, `escritorio`, `lampara`, `puerta`, `ventana_barrotes`, `camioneta`, `helicoptero`, `mesa`, `cama`, `titulo_enmarcado`, `frascos_rx`, `jeringa`, `letrero_hospital`.
   - **Motion graphics**: `counter`, `comparison`, `bar_chart`, `timeline`, `formula`, `arrow_callout`.
   - **Cámara**: `static`, `zoom_in`, `zoom_out`, `pan_left`, `pan_right`, `push_in_lento`, `shake_suave`, `orbit_drift`.
   - **Transiciones**: `fade`, `cross_dissolve`, `slide_left`, `zoom_in`, `hard_cut`, `flash_white`.
   - **Banners (`banner_style`)**: `default`, `info`, `alert`, `money`, `time`.
   - **Subtítulos (`subtitle_style`)**: `viral_yellow`, `cinematic_glow`, `neon_cyan`, `editorial_clean`.
   - **Personaje rig 2.0**: 9 expresiones (`neutral`, `happy`, `angry`, `shocked`, `sad`, `thinking`, `tired`, `scared`, `proud`), 10 poses (`idle`, `pointing`, `walking`, `hands_up`, `sitting`, `lying`, `operating`, `phone_call`, `typing`, `arms_crossed`), `age_stage` (`young|adult|senior`), `hair_style`, `move_to_x`, `enter_from`.
   - Valida `_scenes.json` contra `src/lib/validation/scenes.mjs` antes de renderizar.
6. **Mezcla de audio profesional + Render + QC con hoja de contacto + Paquete**:
   ```powershell
   python scripts/audio_engine.py --slug <slug> --music-mood science_doc --scenes-file public/proyectos/<slug>/_scenes.json
   node scripts/pipeline_runner.mjs resume --slug <slug>
   ```
   *(Para videos largos de 3–12 min, usa `node scripts/render_long.mjs --slug <slug>` para renderizar por segmentos de 60s.)*
7. **Inspección visual obligatoria**: abre `public/proyectos/<slug>/contact_sheet.png` con `read_file` y verifica los 9 fotogramas reales + `qc_report.json` (`passed: true`) + `audio_report.json` (`passed: true`).
8. **Persistencia en Supabase**: `upsert-project` y `replace-scenes` vía `scripts/db_helper.mjs`. Entrega el enlace `http://localhost:3000/proyecto/<id>`.
