---
name: disenador-escenas
description: Construye locaciones 2.5D por capas con parallax y selecciona props SVG animados del catálogo cerrado de STYLE.md v3.0.
---

# Skill: `disenador-escenas`

## Entradas
- Storyboard por escena (de `director-visual`).
- Catálogo de `STYLE.md` v3.0 (14 locaciones canónicas + 24 props).

## Salidas
- Campos `background_id`, `lighting`, `effect_id` y `props_json` por cada escena en `scenes.json`.

## Procedimiento
1. **Elige la locación del catálogo cerrado** (14 canónicas):
   - Salud/drama: `hospital_exterior_noche`, `urgencias`, `quirofano`, `clinica_rural`.
   - Vida cotidiana/trabajo: `casa_cocina`, `recamara`, `oficina`, `sala_juntas`, `aula`, `rancho`, `calle_noche`.
   - Ciencia/escala global: `espacio`, `ciudad`, `oceano` (más alias científicos `earth_space_spin`, `earth_sudden_brake`, `earth_oceans_poles`, `earth_day_night_split`, `city_inertia_storm`, `space_lab`, `chalk_physics`).
2. **Estructura en 3 capas parallax**:
   - `back` (`0.55×`): ventanas, letreros, reloj, calendario, mapa, avión lejano.
   - `mid` (`1.0×`): camilla, escritorio, mesa, cama, laptop, autos, olas, frascos, monitor ECG.
   - `front` (`1.3×`): elementos de primer plano o atmósfera (`floating_particles`, `speed_lines`).
3. **Props SVG del catálogo (24)**:
   `camilla`, `monitor_ecg`, `reloj`, `calendario`, `telefono`, `laptop`, `escritorio`, `lampara`, `puerta`, `ventana`, `ventana_barrotes`, `camioneta`, `helicoptero`, `avion`, `cama`, `mesa`, `titulo_enmarcado`, `frascos`, `frascos_rx`, `jeringa`, `letreros`, `letrero_hospital`, `autos`, `olas`, `mapa`.
4. **Animación de entrada / vida**: asigna `animate` (`float`, `blink`, `pulse`, `enter_left`, `enter_right`) a los props clave para reforzar el ritmo visual.
5. **Zonas seguras**: todo prop debe ubicarse dentro de **`x: 6..94`**, **`y: 12..88`**, sin tapar subtítulos (`y > 80` centrado) ni la cara del personaje.
6. **Prohibido**: fondos vacíos con un solo objeto flotando. Combina locación + mínimo 1–2 props narrativos coherentes.

## Checklist de calidad
- [ ] ¿Todas las locaciones y props pertenecen al catálogo cerrado de `STYLE.md`?
- [ ] ¿Ningún prop queda fuera de `x: 6..94`, `y: 12..88` ni cortado?
- [ ] ¿Se aprovechan las capas `back`/`mid`/`front` para profundidad 2.5D?
- [ ] ¿No hay escenas vacías o repetitivas consecutivas?
