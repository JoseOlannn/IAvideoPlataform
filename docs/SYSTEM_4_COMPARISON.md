# Comparativa Sistema 3.0 vs Sistema 4.0 — Escala Visual Grande

Fecha: `2026-12-25`  
Costo total de producción: **$0**  
Regla de ahorro de tokens: **Modo Eco (`storyboard.compact.json` → `compile_storyboard.mjs`) = `-83 %` bytes de entrada**

---

## 1. Salto de Escala y Reglas (Antes vs Después)

| Métrica | Sistema 3.0 | Sistema 4.0 | Mejora |
| --- | --- | --- | --- |
| Multiplicador de rig (`9:16`) | `1.72×` (~36 % alto) | **`2.45×` (51 – 70 % alto)** | **+42 % tamaño de personaje** |
| Tamaño de prop clave | Variable (chiquito ~12–25 % ancho) | **Normalizado `64 %` ancho** (`>= 60 %` validado) | **+2.5× a +4× presencia visual** |
| Props héroe nuevos | 24 props | **26 props (`tierra` y `cerebro` animados)** | Hero visual de ciencia/psicología |
| Elementos máximos por escena | Sin tope estricto | **Máximo 3** (personaje + prop/tarjeta + banner) | Cero ruido visual |
| Fondo | Nítido (compitiendo con sujeto) | **DOF `blur(3px) brightness(0.76)`** | Sujeto resalta al instante |
| Cámara por defecto | Push-in suave `1.0 → 1.035` | **Push-in `1.0 → 1.08` + foco en rostro (`50% 42%`)** | Más energía de edición |
| Límite de plano general | Sin límite estricto | **`wide`/`establishing` ≤ `2 000 ms`** | Cero planos lejanos muertos |
| Cadencia de corte | `<= 4 500 ms` (`16` escenas) | **`<= 3 200 ms` (`29` escenas)** | Casi **el doble** de dinamismo |
| Banners y tarjetas | `85 %` ancho, `46 px` | **`90 %` ancho (`54 px` banner, `112 px` contador)** | Legibles en miniatura móvil |
| Subtítulos | `64 px` | **`72 px`** palabra activa `#FACC15` | Mayor retención en feed |

---

## 2. Resultados Reales de Ambos Videos Re-renderizados (QC `11/11 PASS`)

### `tierra-frena-1-segundo` (`4c57e59f-e90d-44bb-aa75-2b7816c162b8`)
| Métrica | v3.0 | v4.0 |
| --- | --- | --- |
| Escenas (`strictRhythm`) | `16` | **`29`** (auto-compiladas desde `4,548 B` → `27,170 B`, **`-83 %` tokens**) |
| Efectos SFX | `35` | **`47`** |
| Variación visual (`avg_frame_diff`) | `54.4` | **`61.9`** (`+13.8 %` dinamismo) |
| MP4 local `1080×1920` | `28.54 MB` | **`14.40 MB`** |
| MP4 nube `720p` (Supabase Storage) | `10.93 MB` | **`4.84 MB`** (`-56 %` vs v3 nube / **`-83 %`** vs original!) |
| QC `ffprobe` (`1080×1920`, `30 fps`, H.264/AAC) | `11/11 PASS` | **`11/11 PASS`** (`diff=0.01 s`, `-19.5 dB` mean, `-2.3 dB` max) |
| Comparativa visual | [contact_sheet_v3.png](../public/proyectos/tierra-frena-1-segundo/contact_sheet_v3.png) | [contact_sheet.png](../public/proyectos/tierra-frena-1-segundo/contact_sheet.png) |

### `despertar-3-am-cerebro` (`ef4a1872-a3d9-445a-bb27-70cddd572a6a`)
| Métrica | v3.0 | v4.0 |
| --- | --- | --- |
| Escenas (`strictRhythm`) | `16` | **`29`** (auto-compiladas con **Modo Eco**) |
| Efectos SFX | `37` | **`48`** |
| Variación visual (`avg_frame_diff`) | `59.1` | **`64.5`** (`+9.1 %` dinamismo) |
| MP4 local `1080×1920` | `22.65 MB` | **`13.30 MB`** |
| MP4 nube `720p` (Supabase Storage) | `9.07 MB` | **`4.69 MB`** (`-48 %` vs v3 nube / **`-79 %`** vs original!) |
| QC `ffprobe` (`1080×1920`, `30 fps`, H.264/AAC) | `11/11 PASS` | **`11/11 PASS`** (`diff=0.02 s`, `-19.6 dB` mean, `-3.0 dB` max) |
| Comparativa visual | [contact_sheet_v3.png](../public/proyectos/despertar-3-am-cerebro/contact_sheet_v3.png) | [contact_sheet.png](../public/proyectos/despertar-3-am-cerebro/contact_sheet.png) |

---

## 3. Veredicto de Inspección Visual (`read_file`)
- **Tierra 4.0**: `tierra`, `avion`, `autos`, `reloj` y `olas` ahora llenan el encuadre; planos cerrados de rostro/torso en momentos dramáticos; banner `¿TÚ SOBREVIVIRÍAS?` y globo `¡Comenta abajo!` legibles incluso reducidos.
- **Despertar 3 A. M. 4.0**: **`cerebro`** gigante pulsante, **`telefono`** enorme en pantalla, **`reloj`** gigante, **`CLÍNICA`** sin recorte de texto, **`laptop`** y **`cama`** proporcionados con Alex llenando 55–70 % del alto sobre fondos desenfocados.
- **Prueba de miniatura móvil**: **PASS** en ambos videos.

---

## 4. Hitos Locales del Sistema 4.0
- `fbdb221` — `feat(v4-hito-1): contrato visual STYLE.md v4.0 y skills de escala grande`
- `048b3a5` — `feat(v4-hito-2): motor visual 4.0 con rig 2.45x, props >=64% ancho, DOF de fondo y texto 90%`
- `2230b2b` — `feat(v4-hito-3): validador automatico de escala 4.0, compilador eco 4.0 y tests`
- *(actual)* — `feat(v4-hito-4): re-render 4.0 de ambos videos QC PASS y reporte comparativo v3 vs v4`
