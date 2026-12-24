# Guía de Identidad Visual — IAvideo Studio (`STYLE.md`)

Identidad visual estándar para todos los videos narrativos verticales estilo **stickman 2.5D minimalista** producidos localmente en Remotion.

---

## 1. Especificaciones Técnicas del Lienzo

- **Resolución**: `1080 × 1920` px (formato vertical `9:16`).
- **Frame rate**: `30 fps`.
- **Duración de escena recomendada**: `3 000 ms` a `6 000 ms` (cambios de plano, fondo, emoción o banner para sostener retención).
- **Transición entre escenas**: cross-dissolve suave de `8` frames (`~266 ms`) sin cortes negros.

### Zonas seguras y tipografía por formato (`30 fps`)

| Formato | Resolución | Composición | `TopBanner` (`top`) | `AnimatedCaptions` (`bottom`) | Fuente subtítulo | Destino |
| --- | --- | --- | --- | --- | --- | --- |
| **`9:16`** | `1080 × 1920` | `MainVideo` | `130 px` | `240 px` | `64 px` | TikTok, Reels, YouTube Shorts |
| **`16:9`** | `1920 × 1080` | `MainVideoLandscape` | `52 px` | `68 px` | `52 px` | YouTube estándar |
| **`1:1`** | `1080 × 1080` | `MainVideoSquare` | `54 px` | `74 px` | `48 px` | Feed social cuadrado |

Referencia vertical base (`9:16`, px desde arriba):

| Zona | Rango vertical (`y`) | Uso |
| --- | --- | --- |
| Margen superior UI | `0 – 120` | Reservado para cabecera de TikTok/Reels/Shorts |
| **TopBanner** | `120 – 320` | Letrero narrativo viral con entrada elástica (`spring`) |
| **Escenario central** | `360 – 1440` | Personajes stickman + globo de diálogo (`SpeechBubble`) |
| **AnimatedCaptions** | `1440 – 1700` | Subtítulos dinámicos palabra por palabra (karaoke) |
| Margen inferior UI | `1720 – 1920` | Reservado para descripción y controles de plataforma |

---

## 2. Estética 2.5D Minimalista

- **Fondos limpios y profundos**: gradientes ambientales suaves, luz direccional (haces de ventana o farola), pisos con perspectiva sutil y pocos elementos decorativos para que el personaje destaque de inmediato.
- **Paleta base**:
  - Tinta principal (contornos): `#111827` (casi negro cálido).
  - Relleno de personajes y tarjetas: `#FFFFFF`.
  - Acento viral (resaltado de palabra activa y franja del banner): `#FACC15` (amarillo alto contraste).
  - Sombra de contacto: `rgba(15, 23, 42, 0.20)`.
- **Viñeta sutil**: radial gradient perimetral para dar profundidad cinematográfica 2.5D.

---

## 3. Consistencia del Personaje Stickman

Todos los personajes comparten exactamente la misma silueta base:

- **Cabeza**: círculo puro `#FFFFFF` (`r = 48`), contorno `#111827` de `9 px` con `strokeLinecap="round"` y `strokeLinejoin="round"`.
- **Cuerpo**: óvalo vertical (`rx = 42, ry = 64`), contorno grueso `#111827` de `9 px`.
- **Extremidades**: trazos limpios `#111827` de `9 px` con bordes redondeados.
- **Micro-animaciones deterministas** (dependen solo de `frame` e `id`):
  - Entrada elástica sutil durante los primeros 10 frames.
  - Respiración suave continua.
  - Parpadeo automático cada ~100 frames (desactivado en `shocked`).
  - Animación de boca y ligero balanceo de cabeza cuando el personaje está hablando (`isSpeaking`).

---

## 4. Tipografía y Movimiento

- **Familia**: sans-serif geométrica de alto impacto (`"Inter", "Segoe UI", system-ui, sans-serif`).
- **TopBanner**: `fontWeight: 900`, tarjeta blanca con borde `#111827` de `6 px`, sombra dura `0 10px 0 #111827` y franja superior `#FACC15`.
- **SpeechBubble**: globo blanco con borde `#111827` de `5 px`, punta hacia el personaje hablante y entrada `spring`.
- **AnimatedCaptions**: páginas de 3 a 4 palabras; palabra inactiva en `#FFFFFF` con contorno oscuro grueso y palabra activa en píldora `#FACC15` con texto `#111827` y `spring` scale pop.
- **Movimiento de cámara (`camera_motion`)**: suave e interpolado con `Easing.inOut(Easing.sin)`.

---

## 5. Contrato JSON para Escenas (`characters_json` y escena)

### Valores válidos

- **`background_id`**: `room` | `hospital` | `street_night` | `office` | `classroom` | `space_lab` | `chalk_physics`
- **`camera_motion`**: `static` | `zoom_in` | `zoom_out` | `pan_left` | `pan_right`
- **`transition`**: `fade` | `slide_left` | `zoom_in`
- **`effect_id`**: `none` | `floating_particles` | `speed_lines` | `grid_pulse` | `spotlight`
- **`expression`**: `neutral` | `happy` | `angry` | `shocked` | `sad` | `thinking`
- **`pose`**: `idle` | `pointing` | `walking` | `hands_up` | `sitting`
- **`outfit`**: `casual` | `doctor` | `suit` | `street`
- **`accessory`**: `none` | `glasses` | `hat` | `chain` | `stethoscope`

### Coordenadas de personajes

- `x` e `y` aceptan porcentaje normalizado (`0 – 100`) respecto al lienzo `1080 × 1920`, o píxeles directos si el valor es `> 100`.
- Recomendación estándar de piso: `y: 72` (pies apoyados en el plano del suelo), `scale: 1.0` a `1.35`.
- Un solo personaje: `x: 50, y: 72`.
- Dos personajes conversando: `x: 30, y: 72` (izquierda) y `x: 70, y: 72, flipX: true` (derecha).
