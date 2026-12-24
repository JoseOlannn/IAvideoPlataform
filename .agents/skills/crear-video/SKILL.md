---
name: crear-video
description: "Crea un video narrativo vertical 9:16 estilo stickman con subtítulos sincronizados a COSTO $0 usando guion generado por el agente, edge-tts local, JSON de escenas sincronizado con timestamps.json y persistencia en Supabase."
---

# Skill: `/crear-video "<tema>" [short|long]`

Produce de principio a fin un proyecto de video listo para revisar en `http://localhost:3000` sin gastar $1 en APIs externas.

## Regla crítica de costo $0

- **PROHIBIDO** usar APIs de pago (NO OpenAI, NO ElevenLabs, NO Anthropic, NO Remotion Lambda, NO Gemini API de pago).
- Toda la creatividad (título, gancho, guion, dirección de escenas y metadatos) la generas **TÚ** directamente.
- El audio y `timestamps.json` se generan localmente con `scripts/generar_voz.py` (`edge-tts`, gratis).
- Los archivos pesados (`.mp3`, `timestamps.json`, `.mp4`) viven únicamente en `public/proyectos/<slug>/`.
- Supabase solo almacena texto, estado, notas y el JSON de escenas mediante `scripts/db_helper.mjs`.

---

## Formato de invocación

`/crear-video "<tema>" [short|long]`

- Si el usuario omite el formato, usar **`short`** por defecto.
- **`short`**: ~35–55 s (~90–145 palabras).
- **`long`**: ~90–180 s (~230–420 palabras).

---

## Procedimiento obligatorio (5 pasos)

### Paso 1: Generar guion, título y metadatos

1. Define un `slug` único en minúsculas cumpliendo `^[a-z0-9][a-z0-9_-]*$` (ej. `cerebro-decisiones-rapidas`).
2. Crea un **título atractivo** y un **gancho fuerte en los primeros 5 segundos** (máximo 15 palabras directas, sin saludos tipo "Hola amigos").
3. Escribe el guion completo con ritmo narrativo viral:
   - Gancho (0–5 s)
   - Desarrollo claro en bloques de 1–2 frases cortas
   - Giro o dato impactante
   - Remate / cierre memorable
4. Prepara `metadata_json`:
   - `social_title`: título optimizado para Shorts/Reels/TikTok
   - `social_description`: descripción breve con llamado a la acción
   - `hashtags`: arreglo de 3–5 hashtags relevantes
   - `voice`: `"es-MX-JorgeNeural"` (o la voz que pida el usuario)
5. Guarda **únicamente el texto hablado** (sin acotaciones `[música]`, sin emojis, sin encabezados) en `public/proyectos/<slug>/guion.txt` usando UTF-8.

### Paso 2: Generar audio y timestamps palabra por palabra (`edge-tts`)

Ejecuta en terminal desde la raíz del proyecto:

```powershell
python scripts/generar_voz.py --slug <slug> --text-file public/proyectos/<slug>/guion.txt --voice es-MX-JorgeNeural
```

Verifica que el comando termine con código `0`, imprima el JSON con `audioPath`, `captionsPath`, `durationMs` y `wordCount`, y que existan:
- `public/proyectos/<slug>/audio.mp3`
- `public/proyectos/<slug>/timestamps.json`

### Paso 3: Diseñar el JSON de escenas sincronizado al milisegundo

1. Lee [STYLE.md](../../../STYLE.md) y `public/proyectos/<slug>/timestamps.json`.
2. Divide el video en escenas contiguas (`scene_order`: `0, 1, 2, ...`):
   - La primera escena empieza en `start_ms: 0`.
   - Cada escena siguiente empieza exactamente en el `end_ms` de la anterior (sin huecos negros).
   - La última escena termina en `end_ms: durationMs` (valor exacto de `timestamps.json`).
   - **Regla de retención**: cambia de escena, fondo, emoción, pose o `banner_text` cada **3 000 a 6 000 ms**, alineando los cortes a los inicios de frase reales en `timestamps.json`.
3. Usa únicamente los valores soportados por la librería Remotion:
   - `background_id`: `"room"` | `"hospital"` | `"street_night"` | `"office"` | `"classroom"`
   - `camera_motion`: `"static"` | `"zoom_in"` | `"zoom_out"` | `"pan_left"` | `"pan_right"`
   - `expression`: `"neutral"` | `"happy"` | `"angry"` | `"shocked"` | `"sad"` | `"thinking"`
   - `pose`: `"idle"` | `"pointing"` | `"walking"` | `"hands_up"` | `"sitting"`
   - `outfit`: `"casual"` | `"doctor"` | `"suit"` | `"street"`
   - `accessory`: `"none"` | `"glasses"` | `"hat"` | `"chain"` | `"stethoscope"`
   - Coordenadas `x`, `y` en porcentaje (`0–100`): piso estándar `y: 72`; un personaje `x: 50`; dos personajes `x: 32` y `x: 68` (el de la derecha con `"flipX": true`).
   - Mantén coherencia visual del personaje principal entre escenas (mismo `id`, `outfit` y `accessory`, variando `expression`, `pose` y `camera_motion`).
   - Usa `banner_text` corto y de impacto (máx. 6 palabras) y `speech_bubble` opcional (solo cuando refuerce la escena).
4. Escribe los archivos temporales:
   - `public/proyectos/<slug>/_project.json`:
     ```json
     {
       "slug": "<slug>",
       "title": "<título>",
       "topic": "<tema original>",
       "format": "short",
       "status": "en_revision",
       "script_text": "<guion completo>",
       "audio_path": "/proyectos/<slug>/audio.mp3",
       "captions_path": "/proyectos/<slug>/timestamps.json",
       "metadata_json": {
         "social_title": "<título redes>",
         "social_description": "<descripción redes>",
         "hashtags": ["#tag1", "#tag2"],
         "voice": "es-MX-JorgeNeural",
         "duration_ms": 42150
       }
     }
     ```
   - `public/proyectos/<slug>/_scenes.json`: arreglo JSON de escenas.

### Paso 4: Guardar proyecto y escenas en Supabase (`en_revision`)

Ejecuta ambos comandos y guarda el `id` UUID devuelto por `upsert-project`:

```powershell
node scripts/db_helper.mjs upsert-project --file public/proyectos/<slug>/_project.json
node scripts/db_helper.mjs replace-scenes --slug <slug> --file public/proyectos/<slug>/_scenes.json
```

Elimina los archivos temporales `_project.json` y `_scenes.json` una vez confirmada la inserción (conserva `audio.mp3`, `timestamps.json` y `guion.txt`).

### Paso 5: Entregar enlace de revisión

Responde de forma breve con:
- Enlace directo: `http://localhost:3000/proyecto/<id>` (usando el `id` real devuelto por `upsert-project`).
- Resumen: título, `slug`, duración (`durationMs`), cantidad de palabras y número de escenas.
- Recordatorio breve de ejecutar `npm run dev` si la mini plataforma no está levantada en `localhost:3000`.
