---
name: director-visual
description: Convierte un guion con marcas en un storyboard plano por plano siguiendo STYLE.md v3.0: regla del silencio, cambio visual cada 2-3 s, protagonista consistente y continuidad de color.
---

# Skill: `director-visual`

## Entradas
- `public/proyectos/<slug>/script.txt`
- `public/proyectos/<slug>/timestamps.json` y `script_cues.json`
- Contrato visual `STYLE.md` v3.0.

## Salidas
- Plan de storyboard escena por escena (listo para materializar en `public/proyectos/<slug>/scenes.json` junto con `disenador-escenas`, `personajes`, `subtitulos-y-banners` y `camara-y-transiciones`).

## Procedimiento
1. **Regla de oro**: cada escena **debe entenderse con el audio silenciado**. Si al mutear el video no se entiende qué pasa, falta una locación clara, un prop, un banner o una emoción evidente.
2. **Cadencia de corte (`2–3.5 s`)**: divide `timestamps.json` alineando cada cambio de escena con pausas o inicios de frase.
   - Objetivo: cambio visual cada `2 000–3 500 ms`.
   - Prohibida cualquier escena estática `> 3 000 ms`.
   - Ninguna escena supera `4 500 ms` en modo `--strict-rhythm` (o `6 000 ms` estándar).
3. **Ficha obligatoria por escena**:
   - `background_id` (del catálogo cerrado de `STYLE.md`).
   - `props_json` (capas `back`/`mid`/`front`, animaciones y zonas seguras).
   - `characters_json` (outfit fijo del protagonista, edad, expresión, pose, `scale >= 0.98`).
   - `banner_text` (≤ 6 palabras) + `banner_style` (`default|info|alert|money|time`).
   - `motion_graphic` opcional (tarjeta 85 % ancho, máximo 2 datos).
   - `camera_motion`, `transition`, `effect_id`, `lighting`, `shot_type`.
   - `sfx_cue` alineado a `[SFX: ...]` o al corte.
4. **Continuidad de personajes**:
   - Define **un solo protagonista** (mismo `id`, `outfit`, `hair_style`, `hair_color`, `age_stage`, `accessory`) para todo el video.
   - Solo agrega personajes secundarios si el guion los menciona o la acción exige interacción.
5. **Continuidad cromática**: mantén coherencia de `lighting` (`cold`, `warm`, `dramatic`, `alert`, `neutral`) entre escenas vecinas y reserva cambios bruscos (`flash_white` / `hard_cut` / `alert`) para giros narrativos.

## Checklist de calidad
- [ ] ¿Cada escena se entiende sin escuchar la voz?
- [ ] ¿Hay un cambio visual cada `2–3 s` sin planos muertos?
- [ ] ¿La duración va de `0 ms` a `durationMs` (±500 ms) sin huecos ni traslapes?
- [ ] ¿El protagonista mantiene apariencia consistente en todo el video?
- [ ] ¿Cada escena usa una combinación distinta de locación/ángulo/prop/emoción (sin sensación de diapositiva repetida)?
