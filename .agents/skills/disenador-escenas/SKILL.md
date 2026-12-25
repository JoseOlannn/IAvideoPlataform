---
name: disenador-escenas
description: Selecciona locaciones con desenfoque DOF de fondo y 1 prop héroe gigante (>=60% del ancho) del catálogo cerrado de STYLE.md v4.0 (26 props incl. tierra y cerebro).
---

# Skill: `disenador-escenas` (Sistema 4.0)

## Entradas
- Storyboard por escena (`director-visual`).

## Salidas
- `background_id`, `lighting`, `effect_id` y `props_json` (máximo 1 prop héroe cuando acompaña personaje + banner/tarjeta).

## Reglas 4.0 Obligatorias
1. **Prop clave gigante (≥ 60 % del ancho)**:
   - `PropsLibrary` normaliza `scale: 1.0` a **`64 %`** del ancho del lienzo (`691 px` en `1080 px`).
   - Usa **`scale >= 0.94`** (recomendado `1.0–1.25`). Está permitido recortarlo parcialmente en el borde (`x: 0..100`, `y: 14..86`) para composición cinematográfica.
   - Prohibidos objetos chiquitos flotando en el centro.
2. **Fondo desenfocado/atenuado**: `SceneEnvironment` aplica DOF (`blur(3px) brightness(0.76)`) automáticamente al fondo para que el protagonista y el prop héroe destaquen al instante.
3. **Catálogo cerrado (14 locaciones + 26 props)**:
   - Nuevos props héroe 4.0: **`tierra`** (globo animado con nubes y ecuador) y **`cerebro`** (cerebro pulsante con impulsos neuronales).
   - Máximo 1–2 props por escena; respeta siempre el tope de **3 elementos visuales totales**.

## Checklist
- [ ] ¿Todos los props están en el catálogo de `STYLE.md` v4.0?
- [ ] ¿Cada prop héroe tiene `scale >= 0.94` (`>= 60 %` del ancho)?
- [ ] ¿No hay fondos vacíos ni exceso de props compitiendo con el sujeto?
