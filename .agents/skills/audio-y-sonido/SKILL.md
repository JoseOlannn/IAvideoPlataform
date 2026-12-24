---
name: audio-y-sonido
description: Produce narración con edge-tts respetando marcas [PAUSA], música local por mood (-22 dB aprox. con ducking), SFX locales por marca [SFX: ...] y mezcla normalizada a -16 LUFS.
---

# Skill: `audio-y-sonido`

## Entradas
- `public/proyectos/<slug>/script.txt` (con marcas `[PAUSA]`, `[BANNER: ...]`, `[SFX: ...]`, `[MUSICA: ...]`).
- `public/proyectos/<slug>/scenes.json` (con `sfx_cue`, `banner_text`, `transition`).

## Salidas
- `audio.mp3`, `timestamps.json`, `subtitles.srt`, `script_cues.json` (`generar_voz.py`).
- `audio_mix.mp3`, `audio_report.json` (`audio_engine.py`).

## Procedimiento
1. **Narración (`scripts/generar_voz.py`)**:
   - Extrae y limpia las directivas `[PAUSA]`, `[BANNER: ...]`, `[SFX: ...]` y `[MUSICA: ...]` antes de sintetizar para que **nunca se lean en voz alta**.
   - Inserta silencios exactos en WAV intermedio para cada `[PAUSA]` (default `450 ms`) y desplaza los timestamps `WordBoundary` sin deriva.
   - Normaliza a `-16 LUFS` y guarda `script_cues.json`.
2. **Música por mood (`scripts/audio_engine.py`)**:
   - Moods soportados: `tension` (`suspense`), `calma` (`ambient`), `epica` (`cinematic`), `curiosidad` (`science_doc`), `emotional`, `energetic`, `none`.
   - Volumen bajo controlado (`--music-db -14.5`, ducking `-5.5 dB` bajo voz → aprox. `-21` a `-25 dB` RMS).
   - Fundido de entrada (`1.2 s`) y salida (`1.5 s`), sin silencios muertos entre escenas.
3. **Efectos de sonido locales (`synth_sfx`, costo $0)**:
   - `frenazo`, `alarma`, `viento` (`wind_gust`), `latido` (`heartbeat`), `monitor_ecg` (`ecg_beep`), `puerta` (`door`), `notificacion`, `whoosh`, `golpe_banner`, `impact`, `riser`, `ui_pop`.
   - Aplica automáticamente `sfx_cue` de `scenes.json`, cues de `script_cues.json`, `whoosh`/`impact` en cortes y `golpe_banner` en apariciones de banner.
4. **Mezcla final**: limitador soft-knee + `loudnorm=I=-16:TP=-1.5:LRA=11`. Valida que `audio_report.json` devuelva `passed: true`.

## Checklist de calidad
- [ ] ¿Ninguna marca `[...]` fue pronunciada en `audio.mp3`?
- [ ] ¿La música es claramente audible bajo la voz sin taparla (`musicRmsDb` entre `-34` y `-18 dB`)?
- [ ] ¿Hay SFX sincronizados en giros, banners y marcas `[SFX: ...]`?
- [ ] ¿`audio_report.json` marca `passed: true` y pico `<= 0.5 dBFS`?
