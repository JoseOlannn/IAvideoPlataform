---
name: audio-y-sonido
description: Produce narración con edge-tts respetando marcas [PAUSA], [EMOCION], [ENFASIS], música procedural evolutiva en 9 géneros con ducking, 40+ SFX estéreo en 12 categorías y QC real (LUFS/dBTP/SNR/evolución).
---

# Audio y Sonido — Audiovisual Experience 2.0 ($0)

## Capacidades reales (100% local, costo $0)
1. **Voice Performance Director (`src/lib/audiovisual/voiceDirector.mjs` + `scripts/generar_voz.py`):**
   - Catálogo curado de 14 voces reales en español (MX, ES, CO, AR, US, CL, PE; masc. y fem.).
   - Consistencia de voz bloqueada por defecto (`--allow-multi-voice` solo para podcast).
   - Directivas inline nunca leídas en voz alta: `[PAUSA: 450ms]`, `[EMOCION: curiosidad|sorpresa|suspenso|entusiasmo|tranquilidad|tristeza|urgencia|autoridad]`, `[ENFASIS: frase]`, `[SFX: ...]`, `[MUSICA: ...]`, `[AMBIENTE: ...]`.
   - **Nota honesta:** Edge TTS gratuito no soporta estilos emocionales SSML (`mstts:express-as`) en español; la interpretación se logra combinando selección de voz, redacción, pausas dramáticas y ajustes sutiles de `rate`/`pitch`.
2. **Adaptive Music Composer (`scripts/audio_engine.py`):**
   - 9 identidades musicales procedurales distintas con 3 stems (`base`, `rhythm`, `lead`) controlados por `audio_timeline.json`:
     `ciencia`, `misterio`, `terror`, `aventura`, `tecnologia`, `documental`, `historia`, `motivacion`, `educacion`.
   - Evolución real por actos (descubrimiento → baja música y sube ambiente; clímax → entran percusión + lead; cierre contextual `resolve_swell`, `abrupt_cut`, `warm_fade`).
3. **Cinematic Sound Design (12 categorías, paneo estéreo espacial):**
   - `naturaleza`, `ciudades`, `espacio`, `tecnologia`, `ciencia`, `movimiento`, `impactos`, `explosiones`, `objetos`, `criaturas`, `maquinas`, `ambientes_interiores`.
   - Sin spam automático de `whoosh` en cada corte ni `golpe_banner` en cada banner cuando se usa `audio_timeline.json`.
   - Cooldown anti-repetición de `2.4 s` y variación determinista de pitch y paneo estéreo de potencia constante (`-1..+1`).
4. **Audio QC Real (`audio_report.json`):**
   - `ffmpeg ebur128` (LUFS integrado, LRA, True Peak `dBTP`), SNR voz/música, profundidad real de ducking, clipping, silencios muertos involuntarios (`>2.2 s`), repetición de SFX, sincronía, evolución musical (`dB`), claridad vocal (300–3400 Hz) y detección de corte brusco de voz final.

## Uso
```powershell
python scripts/generar_voz.py --slug <slug> --text-file public/proyectos/<slug>/script.txt --voice es-ES-AlvaroNeural
python scripts/audio_engine.py --slug <slug> --music-mood ciencia --ambient laboratorio --timeline-file public/proyectos/<slug>/audio_timeline.json
```
