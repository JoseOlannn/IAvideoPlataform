---
name: guionista-viral
description: Redacta guiones originales de alta retención para IAvideo Studio con gancho en <3 s, frases cortas, giros cada 15-20 s, datos verificados y marcas [PAUSA], [BANNER], [SFX] y [MUSICA].
---

# Skill: `guionista-viral`

## Entradas
- `tema`: pregunta o premisa original.
- `formato`: `short` (`45–75 s`), `long` (`90–180 s`) o `historia` (`8–12 min` por actos).
- `tono`: científico, misterio, psicología, historia o suspenso.

## Salidas
- `public/proyectos/<slug>/script.txt` (UTF-8 con marcas inline).
- Metadatos sugeridos: título principal, ángulo de curiosidad y cifras verificadas.

## Procedimiento
1. **Gancho (< 3 segundos)**: abre con una consecuencia física, un peligro o un golpe concreto.
   - **PROHIBIDO**: `"¿Alguna vez pensaste...?"`, `"Hola, hoy te voy a contar..."`, contexto lento o definiciones de diccionario.
2. **Estructura según formato**:
   - `short` (`45–75 s`): gancho (0–3 s) → escalada de hechos (3–35 s) → giro principal (35–55 s) → cierre + pregunta para comentarios (55–75 s).
   - `long` (`90–180 s`): gancho → 3 bloques con mini-giro cada `15–20 s` → conclusión visual → pregunta abierta.
   - `historia` (`8–12 min`): 5 actos (`gancho`, `contexto`, `escalada`, `clímax`, `cierre`).
3. **Ritmo de escritura**:
   - Frases cortas (8–14 palabras por oración).
   - Un solo dato por frase.
   - Giro o revelación cada `15–20 s`.
   - Cierre obligatorio con una pregunta directa que invite a comentar.
4. **Marcas obligatorias** (nunca son leídas por `edge-tts`):
   - `[PAUSA]` o `[PAUSA: 600ms]` antes de revelaciones o golpes.
   - `[BANNER: TEXTO CLAVE]` (máximo 6 palabras, dato de hora/cifra/alerta/giro).
   - `[SFX: frenazo|alarma|viento|latido|monitor_ecg|puerta|notificacion|whoosh|golpe_banner]`
   - `[MUSICA: tension|calma|epica|curiosidad]`
5. **Verificación de datos**: usa cifras reales y redondeadas con criterio (ej. `1,670 km/h` en el ecuador, ciclos de sueño de `~90 minutos`). Prohibido inventar estadísticas de audiencia o promesas virales.
6. **Originalidad**: la referencia es únicamente de ritmo y estilo visual. Nunca copies guiones, nombres de personajes ni marcas de terceros.

## Checklist de calidad
- [ ] ¿El gancho golpea en `< 3 s` sin saludo ni pregunta cliché?
- [ ] ¿Cada oración tiene una sola idea y es fácil de subtitular en bloques de 2–3 palabras?
- [ ] ¿Hay un giro o cambio fuerte cada `15–20 s`?
- [ ] ¿Incluye marcas `[PAUSA]`, `[BANNER: ...]`, `[SFX: ...]` y `[MUSICA: ...]`?
- [ ] ¿Los banners tienen máximo `6` palabras?
- [ ] ¿Termina con una pregunta natural para comentarios?
- [ ] ¿Todas las cifras son reales y verificables?
