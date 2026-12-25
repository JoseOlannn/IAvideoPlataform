# Contrato Visual Único — IAvideo Studio (`STYLE.md` v4.0 · Escala Grande)

> **Regla absoluta**: Todo skill, componente Remotion, compilador compacto (`scripts/compile_storyboard.mjs`) y validador (`scripts/validate_scenes.mjs`) **cumple estas reglas de escala de alto impacto**. Prohibidos personajes pequeños, props flotando chiquitos o espacio muerto.

---

## 1. Reglas de Escala Obligatorias (`1080 × 1920`, `30 fps`)

| Elemento | Regla 4.0 | Implementación real en Remotion |
| --- | --- | --- |
| **Sujeto principal** | **55 – 75 %** del alto de pantalla | `scale: 1.08–1.35` con `characterScaleMultiplier = 2.45×` |
| **Personaje que habla** | **≥ 50 %** del alto (`≥ 960 px`) | `scale >= 0.98` (a `1.0` mide `980 px` = `51.0 %`) |
| **Prop clave** (`tierra`, `cerebro`, `reloj`, etc.) | **≥ 60 %** del ancho (`≥ 648 px`) | `PropsLibrary` normaliza `scale: 1.0` a **`64 %`** del ancho (`691 px`); válido recortar por bordes |
| **Elementos por escena** | **Máximo 3** | `personajes + props + banner + tarjeta ≤ 3` (ej. personaje + prop clave + banner) |
| **Fondo** | Capas desenfocadas y atenuadas | `blur(3px) brightness(0.76) saturate(0.92)` para que el sujeto resalte |
| **Banners y tarjetas** | **90 %** del ancho (`972 px`) | Padding lateral `54 px` (`TopBanner`), `width: "90%"` (`MotionGraphics`) |
| **Subtítulos** | Gigantes, palabra activa `#FACC15` | `72 px`, `2–3` palabras en mayúsculas, `bottom: 220 px` sin tapar rostro |
| **Prueba de miniatura** | Legible en tamaño celular | Si reducido no se entiende qué pasa, se hace más grande y simple |

### Formatos y zonas seguras (`30 fps`)

| Formato | Resolución | Composición | `TopBanner` (`top`) | `AnimatedCaptions` (`bottom`) | Fuente subtítulo | Multiplicador rig |
| --- | --- | --- | --- | --- | --- | --- |
| **`9:16`** | `1080 × 1920` | `MainVideo` | `118 px` | `220 px` | `72 px` | `2.45×` |
| **`16:9`** | `1920 × 1080` | `MainVideoLandscape` | `52 px` | `68 px` | `58 px` | `1.38×` |
| **`1:1`** | `1080 × 1080` | `MainVideoSquare` | `54 px` | `74 px` | `54 px` | `1.32×` |

---

## 2. Cámara, Ritmo y Cortes a Detalle

- **Push-in constante por defecto**: `static` y `push_in_lento` acercan continuamente (`1.0 → 1.08`).
- **Alternar planos**: `medium` (`1.14×`), `closeup` (`1.26×`), `extreme_closeup` (`1.40×`, foco en rostro/torso).
- **Límite de plano lejano**: `wide` y `establishing` **nunca `> 2 000 ms`**.
- **Cadencia de corte**: cambio visual o corte a detalle cada **2 – 3 s** (máximo **`3 200 ms`** en `--strict-rhythm`).
- **Continuidad temporal**: `0 ms` → `durationMs` (±500 ms), sin huecos ni traslapes.

---

## 3. Paleta, Tipografía y Directivas de Guion

- **Tinta**: `#111827` (contorno `9 px`) · **Relleno**: `#FFFFFF` · **Acento viral**: `#FACC15`.
- **Estilos de banner (`banner_style`)**: `default` | `info` | `alert` | `money` | `time`. **Máximo 6 palabras**, `90 %` de ancho.
- **Tarjetas de datos (`motion_graphic`)**: **`90 %` de ancho**, números enormes (`counter` `112 px`, `comparison` `60 px`), **máximo 2 datos/pasos**.
- **Directivas en `script.txt`**: `[PAUSA]`, `[PAUSA: Nms]`, `[BANNER: texto]`, `[SFX: nombre]`, `[MUSICA: tension|calma|epica|curiosidad]`.

---

## 4. Catálogo Cerrado (v4.0)

### 4.1 Locaciones (`background_id`, 14 canónicas + alias)
`hospital_exterior_noche`, `urgencias`, `quirofano`, `casa_cocina`, `recamara`, `clinica_rural`, `oficina`, `calle_noche`, `espacio`, `ciudad`, `oceano`, `sala_juntas`, `aula`, `rancho` (+ `room`, `hospital`, `office`, `street_night`, `classroom`, `rancho_exterior`, `space_lab`, `chalk_physics`, `earth_space_spin`, `earth_sudden_brake`, `earth_oceans_poles`, `earth_day_night_split`, `city_inertia_storm`).

### 4.2 Props SVG Héroe (`props_json[].id`, 26 cerrados — normalizados a ≥ 64 % del ancho)
`tierra`, `cerebro`, `camilla`, `monitor_ecg`, `reloj`, `calendario`, `telefono`, `laptop`, `escritorio`, `lampara`, `puerta`, `ventana`, `ventana_barrotes`, `camioneta`, `helicoptero`, `avion`, `cama`, `mesa`, `titulo_enmarcado`, `frascos`, `frascos_rx`, `jeringa`, `letreros`, `letrero_hospital`, `autos`, `olas`, `mapa`.

- Escala válida en validación 4.0: **`scale >= 0.94`** (`≥ 60 %` del ancho).
- Permitido recortar por los bordes (`x: 0..100`, `y: 14..86`) para encuadres dramáticos.

### 4.3 Personajes (`characters_json[]`)
- **Expresiones (9)**: `neutral` | `happy` | `angry` | `shocked` | `sad` | `thinking` | `tired` | `scared` | `proud`.
- **Poses (10)**: `idle` | `pointing` | `walking` | `hands_up` | `sitting` | `lying` | `operating` | `phone_call` | `typing` | `arms_crossed`.
- **Outfits (4)**: `casual` | `doctor` | `suit` | `street`. **Accesorios (5)**: `none` | `glasses` | `hat` | `chain` | `stethoscope`. **Edades**: `young` | `adult` | `senior`.
- **Escala mínima parlante**: **`scale >= 0.98`** (`≥ 50 %` de altura en `9:16`).

### 4.4 Cámara, Transiciones, Efectos y Audio
- **Cámara (8)**: `static` (push-in `1.0 → 1.08`), `zoom_in`, `zoom_out`, `pan_left`, `pan_right`, `push_in_lento`, `shake_suave`, `orbit_drift`.
- **Transiciones (6)**: `fade`, `cross_dissolve`, `slide_left`, `zoom_in`, `hard_cut`, `flash_white`.
- **Efectos (5)**: `none`, `floating_particles`, `speed_lines`, `grid_pulse`, `spotlight`.
- **Moods**: `none`, `tension`/`suspense`, `calma`/`ambient`, `epica`/`cinematic`, `curiosidad`/`science_doc`, `emotional`, `energetic`.
- **SFX (12 + alias ES/EN)**: `whoosh`, `impact`, `riser`, `heartbeat`/`latido`, `ecg_beep`/`monitor_ecg`, `door`/`puerta`, `ui_pop`, `wind_gust`/`viento`, `frenazo`, `alarma`, `notificacion`, `golpe_banner`.
