---
name: personajes
description: Configura el rig stickman 2.5D consistente en IAvideo Studio (outfit fijo, edad, expresiones, poses animadas, parpadeo y tamaño >= 35% de pantalla).
---

# Skill: `personajes`

## Entradas
- Storyboard por escena (`director-visual`).
- Definición del protagonista del proyecto y secundarios (si el guion los exige).

## Salidas
- Arreglo `characters_json` de cada escena en `scenes.json`.

## Procedimiento
1. **Ficha fija del protagonista** (mantén idénticos entre escenas):
   - `id` (ej. `"protagonista"`)
   - `outfit`: `casual` | `doctor` | `suit` | `street`
   - `accessory`: `none` | `glasses` | `hat` | `chain` | `stethoscope`
   - `age_stage`: `young` | `adult` | `senior`
   - `hair_style`, `hair_color`, `skin_tone`
2. **Escala obligatoria (`STYLE.md` v3.0)**:
   - En `9:16` (`1080×1920`), el multiplicador del rig es `1.72×`.
   - **Personaje que habla**: `scale >= 0.98` (≥ **35 %** del alto total). Recomendado `1.05`–`1.35` (sujeto principal `40–60 %`).
3. **Expresiones (9)**: `neutral`, `happy`, `angry`, `shocked`, `sad`, `thinking`, `tired`, `scared`, `proud`.
   - Cambia la expresión según la emoción real de la frase (nunca dejes `neutral` más de 2 escenas seguidas).
4. **Poses (10)**: `idle`, `pointing`, `walking`, `hands_up`, `sitting`, `lying`, `operating`, `phone_call`, `typing`, `arms_crossed`.
   - Prefiere poses activas (`pointing`, `hands_up`, `walking`, `phone_call`, `typing`, `arms_crossed`) y movimiento `move_to_x` / `enter_from` para dar dinamismo.
5. **Secundarios**: agrégalos únicamente si el guion los nombra o requiere diálogo/reacción. Posiciona a la pareja en `x: 28` y `x: 72, flipX: true`.
6. **Piso y encuadre**: apoya los pies cerca de `y: 74..78` (excepto `lying`, `y: 66..72`) sin bloquear `TopBanner` (`y < 18`) ni subtítulos (`y > 82`).

## Checklist de calidad
- [ ] ¿El protagonista mantiene el mismo `outfit`, `age_stage` y `accessory` en todo el video?
- [ ] ¿El personaje parlante tiene `scale >= 0.98` (≥ 35 % de la altura)?
- [ ] ¿Todas las expresiones y poses están en el catálogo cerrado?
- [ ] ¿Las poses y expresiones cambian con la narración (sin rig estático)?
