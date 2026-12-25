---
name: camara-y-transiciones
description: Aplica push-in constante (1.0 -> 1.08), alterna planos medio/closeup/extreme_closeup, limita planos lejanos a <=2 s y sincroniza cortes con SFX (STYLE.md v4.0).
---

# Skill: `camara-y-transiciones` (Sistema 4.0)

## Reglas 4.0 Obligatorias
1. **Push-in constante**: por defecto (`static` o `push_in_lento`) la cámara acerca suavemente (`1.0 → 1.08`) hacia el sujeto.
2. **Escalas de plano (`SHOT_SCALE` 4.0)**:
   - `establishing` (`1.0×`) y `wide` (`1.04×`): **máximo `2 000 ms`**.
   - `medium` (`1.14×`), `closeup` (`1.26×`) y `extreme_closeup` (`1.40×`, foco en rostro/torso): cortes obligatorios cada **2 – 3 s**.
3. **Movimientos y transiciones**: `zoom_in`, `zoom_out`, `pan_left`, `pan_right`, `push_in_lento`, `shake_suave` (en tensión), `orbit_drift`; transiciones `hard_cut` en giros, `flash_white` en impactos, `cross_dissolve` / `slide_left` estándar, con `whoosh`/`impact` sincronizado.

## Checklist
- [ ] ¿Ningún plano `wide`/`establishing` supera `2 000 ms`?
- [ ] ¿Se alterna `medium` / `closeup` / `extreme_closeup` con cortes cada `2–3 s`?
- [ ] ¿Los giros usan `hard_cut`/`flash_white` + `shake_suave` + SFX?
