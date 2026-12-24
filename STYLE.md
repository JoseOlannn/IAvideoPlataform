# Contrato Visual Único — IAvideo Studio (`STYLE.md` v3.0)

> **Regla absoluta**: Todo skill (`.agents/skills/*`), componente Remotion (`src/remotion/*`), mezclador (`scripts/audio_engine.py`) y validador (`src/lib/validation/scenes.mjs`, `scripts/validate_scenes.mjs`) **lee y respeta este contrato cerrado**. Nada fuera de catálogo pasa el gate pre-render.

---

## 1. Formatos y Zonas Seguras (`30 fps`)

| Formato | Resolución | Composición | `TopBanner` (`top`) | `AnimatedCaptions` (`bottom`) | Fuente subtítulo | Multiplicador rig | Destino |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **`9:16`** | `1080 × 1920` | `MainVideo` | `130 px` | `240 px` | `64 px` | `1.72×` | TikTok, Reels, YouTube Shorts |
| **`16:9`** | `1920 × 1080` | `MainVideoLandscape` | `52 px` | `68 px` | `52 px` | `1.15×` | YouTube estándar |
| **`1:1`** | `1080 × 1080` | `MainVideoSquare` | `54 px` | `74 px` | `48 px` | `1.10×` | Feed cuadrado |

### Mapa vertical `9:16` (`1080 × 1920`)

| Zona | Rango `y` (px) | Regla |
| --- | --- | --- |
| UI superior de plataforma | `0 – 120` | Vacía (reservada para iconos de TikTok/Reels/Shorts). |
| **TopBanner** | `130 – 330` | Dato clave, **máximo 6 palabras**, entrada/salida `spring`. |
| **Escenario central y props** | `340 – 1480` | Props seguros dentro de **`x: 6..94 %`**, **`y: 12..88 %`**. |
| **Personaje parlante** | Alto ≥ **35 %** (`≥ 672 px`) | `scale >= 0.98` (recomendado `1.05–1.35` para sujeto 40–60 %). |
| **AnimatedCaptions** | `1440 – 1680` | `2–3` palabras por golpe, mayúsculas, activa `#FACC15`. |
| UI inferior de plataforma | `1720 – 1920` | Vacía (reservada para descripción y botones). |

---

## 2. Ritmo y Narrativa Visual

- **Gancho (< 3 s)**: golpe o consecuencia inmediata. Prohibidos saludos y `"¿Alguna vez pensaste...?"`.
- **Cambio visual**: cada **2 000 a 3 500 ms** (escena, banner, expresión, prop, cámara o tarjeta de datos).
- **Límite estático**: ninguna escena **`> 3 000 ms`** sin cambio visual (movimiento de cámara distinto de `static`, `move_to_x`/`move_to_y`, prop animado, `motion_graphic` o `banner_text`).
- **Duración máxima de escena**: `6 000 ms` estándar (`4 500 ms` en modo `--strict-rhythm`).
- **Continuidad temporal**: primera escena en `0 ms`, **cero huecos ni traslapes**, fin final a `±500 ms` de `timestamps.json`.
- **Regla de oro**: cada escena se entiende en silencio.
- **Continuidad de protagonista**: outfit, pelo, piel y edad coherentes entre escenas vecinas; secundarios solo si el guion los introduce.

---

## 3. Paleta, Tipografía y Tarjetas de Datos

- **Tinta principal**: `#111827` (contornos gruesos `9 px`, `strokeLinecap="round"`).
- **Relleno base**: `#FFFFFF`.
- **Acento viral**: `#FACC15` (amarillo alto contraste para palabra activa y banner `time`/`default`).
- **Familia tipográfica**: `"Inter", "Segoe UI", system-ui, sans-serif`, `fontWeight: 900` en banners y subtítulos.
- **Estilos de banner (`banner_style`)**: `default` (blanco + amarillo) | `info` (azul) | `alert` (rojo) | `money` (verde) | `time` (amarillo). **Máximo 6 palabras**.
- **Tarjetas de datos (`motion_graphic`)**: ancho **85 % del lienzo**, números grandes, **máximo 2 datos** (en `bar_chart` y `timeline` máximo 2 items/steps; `comparison` siempre enfrenta 2 lados), conteo o barras animadas.
- **Estilos de subtítulos (`subtitle_style`)**: `viral_yellow` (default) | `cinematic_glow` | `neon_cyan` | `editorial_clean`.

---

## 4. Directivas en el Guion (`script.txt`)

El script `scripts/generar_voz.py` extrae estas marcas **antes de locutar** (nunca se leen en voz alta):

- `[PAUSA]` → silencio dramático de `450 ms` (o `[PAUSA: 600ms]` / `[PAUSA: 0.7s]`).
- `[BANNER: texto corto]` → sugerencia de banner de máximo 6 palabras.
- `[SFX: nombre]` → cue exacto guardado en `script_cues.json` e inyectado por `audio_engine.py`.
- `[MUSICA: tension|calma|epica|curiosidad]` → mood musical base o cambio de mood.

---

## 5. Catálogo Cerrado (100 % válido en Remotion + Validator)

### 5.1 Locaciones (`background_id`) — 14 canónicas + alias compatibles

- **Canónicas (14)**: `hospital_exterior_noche`, `urgencias`, `quirofano`, `casa_cocina`, `recamara`, `clinica_rural`, `oficina`, `calle_noche`, `espacio`, `ciudad`, `oceano`, `sala_juntas`, `aula`, `rancho`.
- **Alias / mundos científicos compatibles**: `room`, `hospital`, `office`, `street_night`, `classroom`, `rancho_exterior`, `space_lab`, `chalk_physics`, `earth_space_spin`, `earth_sudden_brake`, `earth_oceans_poles`, `earth_day_night_split`, `city_inertia_storm`.
- **Prohibido**: fondos vacíos con un único objeto flotando.

### 5.2 Props SVG animados (`props_json[].id`) — 24 cerrados

`camilla`, `monitor_ecg`, `reloj`, `calendario`, `telefono`, `laptop`, `escritorio`, `lampara`, `puerta`, `ventana`, `ventana_barrotes`, `camioneta`, `helicoptero`, `avion`, `cama`, `mesa`, `titulo_enmarcado`, `frascos`, `frascos_rx`, `jeringa`, `letreros`, `letrero_hospital`, `autos`, `olas`, `mapa`.

- Capas (`layer`): `back` | `mid` | `front`.
- Animaciones (`animate`): `none` | `float` | `blink` | `enter_left` | `enter_right` | `pulse`.
- Zona segura: `x` ∈ `[6, 94]`, `y` ∈ `[12, 88]`.

### 5.3 Personajes (`characters_json[]`)

- **Expresiones (9)**: `neutral` | `happy` | `angry` | `shocked` | `sad` | `thinking` | `tired` | `scared` | `proud`.
- **Poses (10)**: `idle` | `pointing` | `walking` | `hands_up` | `sitting` | `lying` | `operating` | `phone_call` | `typing` | `arms_crossed`.
- **Outfits (4)**: `casual` | `doctor` | `suit` | `street`.
- **Accesorios (5)**: `none` | `glasses` | `hat` | `chain` | `stethoscope`.
- **Etapas de edad (`age_stage`)**: `young` | `adult` | `senior`.
- **Tamaño mínimo**: `scale >= 0.98` para el personaje que habla (≥ 35 % de `1920 px` con multiplicador `1.72×`). Recomendado `1.05`–`1.40` (sujeto 40–60 %).
- **Piso estándar**: `y: 74`–`78` (pies apoyados); 1 personaje `x: 50`, 2 personajes `x: 28` y `x: 72, flipX: true`.

### 5.4 Cámara y Transiciones

- **Cámara (`camera_motion`, 8)**: `static` (aplica zoom respiratorio lento `1.0 → 1.035` por defecto) | `zoom_in` | `zoom_out` | `pan_left` | `pan_right` | `push_in_lento` | `shake_suave` | `orbit_drift`.
- **Transiciones (`transition`, 6)**: `fade` | `cross_dissolve` (`6–8` frames) | `slide_left` | `zoom_in` | `hard_cut` (giros) | `flash_white` (recuerdos/impacto).
- **Efectos (`effect_id`, 5)**: `none` | `floating_particles` | `speed_lines` | `grid_pulse` | `spotlight`.

### 5.5 Audio (`scripts/audio_engine.py`)

- **Moods de música**: `none` | `tension` (`suspense`) | `calma` (`ambient`) | `epica` (`cinematic`) | `curiosidad` (`science_doc`) | `emotional` | `energetic`.
- **SFX locales (`sfx_cue`, 12 + alias ES/EN)**: `whoosh`, `impact`, `riser`, `heartbeat` / `latido`, `ecg_beep` / `monitor_ecg`, `door` / `puerta`, `ui_pop`, `wind_gust` / `viento`, `frenazo`, `alarma`, `notificacion`, `golpe_banner`.
- **Mezcla**: narración `loudnorm -16 LUFS`, música bajo voz con sidechain ducking (~`-21` a `-25 dB` RMS), fade-in `1.2 s`, fade-out `1.5 s`, limitador soft-knee, pico `<= 0.5 dBFS`.
