---
name: director-visual
description: Convierte un guion en storyboard 4.0 de escala grande: máximo 3 elementos, sujeto 55-75%, cortes a detalle cada 2-3 s, plano general <=2 s y legibilidad de miniatura.
---

# Skill: `director-visual` (Sistema 4.0)

## Entradas
- `script.txt`, `timestamps.json`, `script_cues.json` y [`STYLE.md`](../../../STYLE.md) v4.0.

## Salidas
- `storyboard.compact.json` (Modo Eco) o `scenes.json` listo para `validate_scenes.mjs --strict-rhythm`.

## Reglas 4.0 Obligatorias
1. **Menos elementos, más grandes (máximo 3 por escena)**:
   - Combinación ideal: **1 personaje + 1 prop héroe gigante + 1 banner** *(o 1 personaje + 1 tarjeta de datos 90 % + 1 banner)*.
   - Si en miniatura de celular no se entiende en 0.5 s qué pasa, **reház la escena más grande y simple**.
2. **Sujeto llena el encuadre**:
   - Personaje parlante **≥ 50 %** del alto (`scale >= 0.98`, ideal `1.08–1.30`).
   - Prop clave (`tierra`, `cerebro`, `reloj`, `camilla`, etc.) **≥ 60 %** del ancho (`scale >= 0.94`), recortado por el borde si aporta drama.
3. **Ritmo rápido y planos cerrados**:
   - Alterna `medium`, `closeup` y `extreme_closeup` cada **2 – 3 s** (`max 3 200 ms` en `--strict-rhythm`).
   - **`wide` / `establishing` nunca `> 2 000 ms`**.
4. **Regla del silencio y continuidad**:
   - Cada escena se entiende muteada.
   - Mismo protagonista (`id`, `outfit`, `accessory`, `age_stage`, `hair_style`) de principio a fin.

## Checklist
- [ ] ¿Ninguna escena supera **3 elementos visuales**?
- [ ] ¿Todo plano `wide`/`establishing` dura `<= 2 000 ms`?
- [ ] ¿Los cortes ocurren cada `2–3 s` (`<= 3 200 ms`)?
- [ ] ¿Se entiende cada escena al verla en miniatura de celular?
