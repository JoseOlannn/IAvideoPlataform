---
name: camara-y-transiciones
description: Define movimientos de cámara (zoom constante por defecto, paneos, push-in y shake en tensión) y transiciones sincronizadas con SFX para sostener retención.
---

# Skill: `camara-y-transiciones`

## Entradas
- Storyboard por escena (`director-visual`).
- Nivel de tensión y marcas `[SFX: ...]` del guion.

## Salidas
- `camera_motion`, `shot_type`, `transition` y `sfx_cue` de transición en `scenes.json`.

## Procedimiento
1. **Movimientos de cámara (`camera_motion`, catálogo cerrado)**:
   - `static` → **zoom lento respiratorio por defecto** (`1.0 → 1.035`); nunca deja la imagen muerta.
   - `push_in_lento` → revela tensión o dato importante (`1.0 → 1.07`).
   - `zoom_in` → énfasis dramático o impacto (`1.0 → 1.12`).
   - `zoom_out` → revelación de escala global (`1.12 → 1.0`).
   - `pan_left` / `pan_right` → recorrido por locación amplia.
   - `shake_suave` → impactos, frenazos, alarmas o picos de tensión.
   - `orbit_drift` → planos espaciales o científicos.
2. **Escala de plano (`shot_type`)**: alterna `establishing`, `wide`, `medium`, `closeup`, `extreme_closeup` entre escenas vecinas para dar sensación de edición real.
3. **Transiciones (`transition`)**:
   - `cross_dissolve` / `fade` (`6–8 frames`): flujo narrativo estándar.
   - `hard_cut`: giros abruptos o impactos.
   - `flash_white`: recuerdos, frenazo o revelación fuerte.
   - `slide_left` / `zoom_in`: saltos de tiempo o cambio de locación.
4. **Audio de corte**: sincroniza `whoosh` en cambios de escena, `impact` en `hard_cut`/`flash_white`, y `golpe_banner` al aparecer cada `TopBanner`.

## Checklist de calidad
- [ ] ¿Ninguna escena queda visualmente congelada por `> 3 s`?
- [ ] ¿Se alternan movimientos de cámara y tipos de plano entre escenas seguidas?
- [ ] ¿Los giros usan `hard_cut` o `flash_white` + `impact`?
- [ ] ¿Cada cambio de locación lleva transición limpia y whoosh sincronizado?
