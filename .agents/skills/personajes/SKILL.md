---
name: personajes
description: Configura el rig stickman 2.5D en Sistema 4.0 (escala >=50% del alto en 9:16, primeros planos rostro/torso en giros, outfit consistente, 9 expresiones y 10 poses).
---

# Skill: `personajes` (Sistema 4.0)

## Reglas 4.0 Obligatorias
1. **Personaje parlante ≥ 50 % del alto (`scale >= 0.98`)**:
   - En `9:16`, el multiplicador del rig es **`2.45×`** (`scale: 1.0` ≈ `51 %` del alto, `1.15–1.30` ≈ `58–67 %`).
   - Usa **`closeup`** / **`extreme_closeup`** (rostro/torso) en momentos de shock, miedo, giro o pregunta final.
2. **Consistencia total**: conserva `id`, `outfit`, `accessory`, `age_stage`, `hair_style`, `hair_color` y `skin_tone` entre todas las escenas.
3. **Catálogo cerrado**:
   - **Expresiones (9)**: `neutral`, `happy`, `angry`, `shocked`, `sad`, `thinking`, `tired`, `scared`, `proud`.
   - **Poses (10)**: `idle`, `pointing`, `walking`, `hands_up`, `sitting`, `lying`, `operating`, `phone_call`, `typing`, `arms_crossed`.
4. **Encuadre**: `y: 78..84` para cuerpo/torso firme en el borde inferior; `x: 28` o `72` si comparte plano con prop héroe, o `50` en primer plano protagonista.

## Checklist
- [ ] ¿El personaje parlante tiene `scale >= 0.98` (`>= 50 %` alto)?
- [ ] ¿Hay primeros planos de rostro/torso en giros y emociones fuertes?
- [ ] ¿Se mantiene apariencia fija en todo el video?
