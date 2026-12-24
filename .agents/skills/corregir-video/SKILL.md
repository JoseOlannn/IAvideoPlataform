---
name: corregir-video
description: Aplica las notas pendientes de review_notes en Supabase para un video existente (<slug>) usando los skills especialistas de IAvideo Studio 3.0, re-valida con validacion-qc, re-renderiza (por segmentos si es largo) y devuelve el proyecto a en_revision.
---

# Skill: `corregir-video` (Sistema 3.0 · COSTO $0)

## Uso
```
/corregir-video <slug>
```

## Procedimiento
1. **Leer notas pendientes en Supabase**:
   ```bash
   node scripts/db_helper.mjs get-project --slug <slug>
   node scripts/db_helper.mjs list-notes --slug <slug> --pending
   ```
2. **Enrutar cada nota al skill especialista correspondiente**:
   - Cambios de texto, gancho, frases o ritmo de guion → [`guionista-viral`](../guionista-viral/SKILL.md) (+ regenerar voz con `scripts/generar_voz.py`).
   - Re-planificación de planos o ritmo de cortes → [`director-visual`](../director-visual/SKILL.md).
   - Fondo, iluminación, capas o props → [`disenador-escenas`](../disenador-escenas/SKILL.md).
   - Expresión, pose, escala, outfit o movimiento → [`personajes`](../personajes/SKILL.md).
   - Banner, estilo de subtítulo o tarjeta de datos → [`subtitulos-y-banners`](../subtitulos-y-banners/SKILL.md).
   - Música, volumen, ducking, pausas o SFX → [`audio-y-sonido`](../audio-y-sonido/SKILL.md) (`scripts/audio_engine.py`).
   - Cámara, zoom, shake o transición → [`camara-y-transiciones`](../camara-y-transiciones/SKILL.md).
3. **Re-validar antes de renderizar** (gate obligatorio):
   ```bash
   node scripts/validate_scenes.mjs --slug <slug> --strict-rhythm
   ```
4. **Sincronizar Supabase y re-renderizar**:
   - Actualiza `scenes.json` y Supabase (`replace-scenes`).
   - Si el video es largo (`8–12 min`), usa `node scripts/render_long.mjs` para re-renderizar **solo los segmentos afectados** cuando sea posible.
   - Si es `short` o cambió audio global, re-mezcla `audio_mix.mp3` y renderiza `final.mp4`.
5. **QC post-render**:
   ```bash
   python scripts/qc_video.py --slug <slug> --aspect-ratio <ratio>
   ```
   Inspecciona `contact_sheet.png` con `read_file`.
6. **Cerrar notas y devolver estado**:
   ```bash
   node scripts/db_helper.mjs resolve-notes --slug <slug>
   node scripts/db_helper.mjs update-status --slug <slug> --status en_revision
   ```
   Entrega el resumen de cambios realizados y el enlace `http://localhost:3000/proyecto/<id>`.

## Checklist de calidad
- [ ] ¿Cada nota pendiente se aplicó con su skill especialista (sin parches improvisados)?
- [ ] ¿`validate_scenes.mjs --strict-rhythm` pasó antes del re-render?
- [ ] ¿`qc_video.py` pasó después del re-render?
- [ ] ¿Las notas quedaron marcadas como `resolved = true` y el proyecto volvió a `en_revision`?
