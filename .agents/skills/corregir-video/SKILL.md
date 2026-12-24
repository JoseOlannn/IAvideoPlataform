---
name: corregir-video
description: "Aplica las notas pendientes de review_notes en Supabase para un video existente (<slug>), actualiza escenas, guion/audio o componentes Remotion a COSTO $0, marca las notas como resueltas y devuelve el proyecto a estado en_revision."
---

# Skill: `/corregir-video <slug>`

Atiende las correcciones solicitadas desde la mini plataforma web sin usar APIs de pago.

## Regla crítica de costo $0

- **PROHIBIDO** usar APIs de pago (NO OpenAI, NO ElevenLabs, NO Anthropic, NO Remotion Lambda, NO Gemini API de pago).
- Si hay que cambiar el guion hablado, regenera el audio localmente con `scripts/generar_voz.py` (`edge-tts`).

---

## Procedimiento obligatorio (4 pasos)

### Paso 1: Consultar proyecto y notas pendientes en Supabase

Ejecuta desde la raíz del proyecto:

```powershell
node scripts/db_helper.mjs get-project --slug <slug>
node scripts/db_helper.mjs get-notes --slug <slug> --pending-only
```

- Si `get-notes --pending-only` devuelve `[]`, informa al usuario que no hay notas pendientes y detente sin modificar el estado.
- Conserva el `id` del proyecto para construir el enlace final.

### Paso 2: Aplicar exactamente cada corrección solicitada

> **Atención con la numeración de escenas**: en la base de datos `scene_order` empieza en `0` (`0, 1, 2...`), mientras que en la interfaz web se muestra como `Escena #1`, `Escena #2`, etc. (`scene_order + 1`). Usa siempre el campo exacto `scene_order` que viene en `review_notes`.

Según el tipo de cada nota:

1. **Cambios en una escena puntual** (`banner_text`, `speech_bubble`, `background_id`, `camera_motion`, `characters_json`, emociones, poses, `start_ms`/`end_ms`):
   - Escribe un JSON temporal `public/proyectos/<slug>/_patch_scene_<n>.json` únicamente con los campos modificados (si cambias un personaje dentro de `characters_json`, incluye el arreglo completo actualizado de esa escena).
   - Ejecuta:
     ```powershell
     node scripts/db_helper.mjs update-scene --slug <slug> --scene-order <n> --file public/proyectos/<slug>/_patch_scene_<n>.json
     ```
2. **Cambios estructurales o de ritmo en varias escenas**:
   - Prepara `public/proyectos/<slug>/_scenes.json` completo manteniendo `start_ms` y `end_ms` contiguos sin huecos y ejecuta:
     ```powershell
     node scripts/db_helper.mjs replace-scenes --slug <slug> --file public/proyectos/<slug>/_scenes.json
     ```
3. **Cambios en el guion narrado**:
   - Actualiza `public/proyectos/<slug>/guion.txt`.
   - Regenera audio y `timestamps.json`:
     ```powershell
     python scripts/generar_voz.py --slug <slug> --text-file public/proyectos/<slug>/guion.txt
     ```
   - Reajusta los tiempos de las escenas según el nuevo `timestamps.json`, ejecuta `replace-scenes` y actualiza `script_text` + `metadata_json.duration_ms` con `upsert-project`.
4. **Cambios en la librería visual Remotion** (`src/remotion/`):
   - Edita el componente correspondiente respetando [STYLE.md](../../../STYLE.md) y verifica compilación con:
     ```powershell
     npx tsc --noEmit
     ```

Elimina todos los archivos temporales `_patch_scene_*.json` o `_scenes.json` al terminar.

### Paso 3: Resolver notas y devolver el proyecto a `en_revision`

```powershell
node scripts/db_helper.mjs resolve-notes --slug <slug>
node scripts/db_helper.mjs update-status --slug <slug> --status en_revision
```

*(Si alguna nota no pudo aplicarse por ambigüedad o falta de datos, resuelve solo las aplicadas con `--note-id <uuid>` y explícale al usuario qué quedó pendiente.)*

### Paso 4: Confirmar al usuario

Responde brevemente con:
- Lista de notas atendidas y el cambio exacto aplicado en cada escena o archivo.
- Enlace directo para re-revisar: `http://localhost:3000/proyecto/<id>`.
