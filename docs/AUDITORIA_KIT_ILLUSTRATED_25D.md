# Auditoría Técnica — Kit "Illustrated 2.5D Viral Shorts" (`kit-animacion-es.zip`)

**Fecha:** 2026-12-30  
**Origen:** Google Drive público (`1zhlthIHTBDlui4pUS3EErq90hCsXMO2_`, 301,661 bytes)  
**Ubicación local:** `assets/kits/illustrated_25d_kit/` (**excluido de Git en `.gitignore`**)  
**Costo de adquisición / operación:** `$0.00` (100% local)

---

## 1. Inventario de archivos y licencia

| Archivo | Tamaño | Rol |
| --- | ---: | --- |
| `kit-animacion-es/kit_animacion.html` | 135,817 B (2,352 líneas) | Motor completo (secciones 1–8) + ejemplo de 5 s (sección 9) |
| `kit-animacion-es/HISTORIA_Y_CAMARA.md` | 3,389 B (53 líneas) | Fórmula narrativa viral de 5 pasos, ritmo en español y reglas de cámara |
| `kit-animacion-es/PROMPT_MAESTRO.md` | 4,958 B (67 líneas) | Prompt maestro y flujo iterativo V1 → V6 |
| `kit-animacion-es/LEEME.md` | 1,838 B (28 líneas) | Guía rápida de uso con Gemini gratis en AI Studio |
| `kit-animacion-es/referencias/frame_0.8.jpg` | 55,991 B | Hero close-up del carrito cromado dentro del almacén |
| `kit-animacion-es/referencias/frame_2.2.jpg` | 57,616 B | Plano picado revelando carrito + puerta/ventana y ciudad exterior |
| `kit-animacion-es/referencias/frame_3.4.jpg` | 52,090 B | Personaje 2D de perfil (`shopper`/`woman`) con canasta caminando en el set 3D |
| `kit-animacion-es/referencias/frame_4.3.jpg` | 48,687 B | Fachada exterior `GROCERY` con toldo a rayas y ladrillo cálido |
| `kit-animacion-es/referencias/frame_5.4.jpg` | 49,016 B | Fachada exterior con cartel diegético `OKLAHOMA CITY 1937` |

**Licencia y créditos:** El paquete **no incluye archivo `LICENSE` ni declaración explícita de licencia open-source**. Cita el estilo visual de referencia ("estilo de Ricks Clips") y se distribuye como kit educativo en español. Por respeto a derechos de terceros:
- Todos los archivos descargados viven únicamente en `assets/kits/illustrated_25d_kit/`, ignorados por `.gitignore`.
- En IAvideoPlataform implementaremos nuestra **propia versión limpia, modular y determinista** en TypeScript/React Three Fiber (`src/remotion/stylePacks/Illustrated25DPack.tsx`), absorbiendo la técnica y reglas sin redistribuir el HTML original.

---

## 2. Arquitectura y tecnología exacta de `kit_animacion.html`

El HTML **no es SVG ni un juego 2D puro**: es una **escena híbrida 3D + tarjetas 2D** construida sobre **Three.js `0.170.0`** (cargado por CDN `jsdelivr`):

1. **Sección 1 — Módulo de dibujo procedural (`Draw`, L98–424):** Genera texturas `CanvasTexture` en memoria (color SRGB, `anisotropy: 4`, `RepeatWrapping`) para pisos, maderas, ladrillos, carteles diegéticos, bombilla y moneda.
2. **Sección 2 — Piezas de personajes (`Parts`, L426–870):** Genera tarjetas 2D de alta resolución (`ppm: 900–1300`) en `Canvas` con sombreado cel (`multiply` con `#cfc3d6`) y contornos de tinta redondeados (`#241726`, `OUT = 0.0115`).
3. **Sección 3 — Renderizador Toon + Contornos de Tinta (L872–954):**
   - `WebGLRenderer` con `PCFSoftShadowMap`, `ACESFilmicToneMapping` (`exposure: 1.05`).
   - `MeshToonMaterial` alimentado por una `DataTexture` de **3 tonos** (`178, 228, 255` con `NearestFilter`).
   - **Contornos de tinta mediante casco invertido (`BackSide`):** Calcula normales suavizadas (`aSmoothNormal`) promediando vértices compartidos para evitar cortes en esquinas de cajas/tubos, y desplaza `position + aSmoothNormal * uWidth` (default `0.008`, color `#241726`).
4. **Sección 4 — Objeto protagonista detallado (`buildShoppingCart`, L956–1106):** Usa `MeshMatcapMaterial` (cromo y latón) + mallas de canastas en contraste con los personajes simples.
5. **Sección 5 — Rig articulado de tarjetas 2D (`createRig`, L1108–1284):** Esqueleto jerárquico `THREE.Group` (`root → hips → neck → head`, piernas `hip→knee→ankle`, brazos `sh→el→wr`) usando `PlaneGeometry` + `MeshBasicMaterial({ alphaTest: 0.45, side: DoubleSide })` apilados en micro-profundidad `Z` (`0.004` a `0.014`).
6. **Sección 6 — Escenario interior (`intScene`, L1286–1828):** Luz hemisférica cálida (`#fff2d6` / `#7a5236`, `1.15`), sol direccional (`#ffe4b5`, `1.85`), relleno (`#fff0d2`, `0.55`), fondo `#f2d6a2`.
7. **Sección 7 — Escenario exterior (`extScene`, L1830–2086):** Fachada de ladrillo terracota, toldo a rayas, escaparates con latas/frutas y cartel en la acera.
8. **Sección 8 — Herramientas bloqueadas (L2088–2266):** `setRigExpr`, `setStand`, `setPushPose`, `makeAisleShelf`, `makeFoldingChair`, `makeBulb`, `makeCoin`, `addSweat`, `makeSign`, `setShotCam`, `shotK`, `cast`/`hideCast`, más un reproductor HTML con `requestAnimationFrame`.
9. **Sección 9 — `"Tu película"` (L2268–2352):** Único bloque editable por la IA (`DURATION` + `renderAt(t)`). Ejemplo de 5 s con 3 planos.

---

## 3. Elenco (9 arquetipos) y 13 expresiones faciales

- **9 tipos de personajes (`Parts.LOOKS`):** `goldman` (dueño, fedora + lentes + delantal), `woman` (vestido con puntos + cloche), `man` (overol + bigote + brazos gruesos), `grandma` (moño gris + encaje + lentes), `youngman` (chaleco + canotier), `youngwoman` (vestido turquesa + cabello ondulado), `shopper` (vestido azul + cloche rojo), `shopper2` (traje granate + fedora + bigote), `kid` (gorra + escala `0.64` + cabeza `1.12`).
- **13 expresiones (`Parts.EXPR`):** `neutral`, `happy`, `fake`, `sad`, `smirk`, `worried`, `surprised`, `closed`, `wink`, `angry`, `smug`, `tired`, `proud`.
- **Visemas / lip-sync:** `mouthTex(m, v)` soporta formas `'M'`, `'A'`, `'E'`, `'O'` (boca cerrada/abierta con dientes y lengua).

---

## 4. Análisis visual de las 5 imágenes de referencia

- **Paleta dominante (cálida vintage):**
  - Tinta / contornos: **ciruela muy oscuro** `#241726` (nunca negro puro `#000000`, más orgánico).
  - Fondos / paredes interiores: crema cálida `#f2d6a2`, mostaza vertical `#d69b3a`, madera `#8b4e29`.
  - Piso de contraste: tablero crema `#f4ead6` + turquesa azulado `#2f8a82`.
  - Acentos: rojo terracota `#d0532f`, amarillo ocre `#f2b234`, azul pizarra `#3d4a66`.
  - Exterior: cielo durazno suave al atardecer, ladrillo cálido, verde bosque en marcos/carteles (`GROCERY`, `1937`).
- **Proporciones y silueta:** Personajes muy simples con cabeza grande redondeada, extremidades delgadas (`leg: 0.03`, `arm: 0.026`) y sombrero/accesorio distintivo; **el objeto héroe lleva el 80% del detalle geométrico** (barras cromadas, rejillas de canasta, ruedas).
- **Subtítulos:** 1 a 3 palabras simultáneas, sans-serif ultra-bold blanca con contorno negro grueso, ubicados a **~68–72% de altura** (zona segura móvil).
- **Composición y luz:** Sombras suaves en piso (`PCFSoftShadowMap`), contraste figura-fondo claro, y texto adicional **diegético dentro del escenario** (`OPEN`, `GROCERY`, `SALE 5¢`, `1937`).

---

## 5. Reglas narrativas y de cámara extraídas (`HISTORIA_Y_CAMARA.md` + `PROMPT_MAESTRO.md`)

1. **Gancho en 1 frase con contradicción** (1.7–5 s, sin año ni "había una vez"): acción rara, dato paradójico o promesa condicional.
2. **Arco de 5 pasos:** (1) decisión aparentemente absurda → (2) burlas/desconfianza entre comillas → (3) empeora → (4) giro *"Resulta que…"* → (5) remate contundente (o loop al inicio).
3. **Números pequeños y exactos** (*"cada 4 metros"*, *"tres años"*, *"5 años"*); escalada de tres en tres.
4. **Ritmo español realista:** 2.8–3.2 palabras/s (45–65 s ≈ 130–200 palabras, o 35–50 s ≈ 100–150 palabras), casi sin pausas.
5. **Cámara:** plano promedio ~4 s (mínimo 1.5 s), nunca completamente quieta (empuje suave continuo), ease-in-out de 0.6–1.0 s (pico a ~40%), arcos chicos (`< 35°`).
6. **Flujo iterativo V1 → V6:** correcciones puntuales indicando el segundo exacto sin reescribir las secciones 1–8.

---

## 6. Limitaciones técnicas reales del kit (a resolver en IAvideoPlataform v11.1)

| Limitación en `kit_animacion.html` | Solución nativa en IAvideoPlataform v11.1 |
| --- | --- |
| **Tarjetas pintadas de un solo lado (+Z):** si la cámara gira por detrás o el personaje rota en `Y`, los ojos/rostro desaparecen (`DoubleSide` solo espeja la nuca/plano). | **Guarda `clampFrontFacingYaw`** en `Illustrated25DPack.tsx` (limita arco orbital `< 32°`, prohíbe `rotation.y` en personajes, usa `scale.x = ±1` para mirar izq/der) + check bloqueante `card_backface_visibility_check` en `qc_narrative_visual.py`. |
| **`requestAnimationFrame` + `performance.now()`:** no determinista para renderizado cuadro por cuadro. | Reescrito 100% sobre `frame / fps` de Remotion (`useCurrentFrame()` / `useVideoConfig()`). |
| **Dependencia de CDN (`jsdelivr`) y grabación manual de pantalla:** requiere CapCut y carece de audio/subtítulos integrados. | Integrado con `three` local ya instalado (`0.188.0`), `Edge TTS` + sync PCM sample-exacto (`< 60 ms`), `audio_engine.py` con ducking y Remotion H.264 `1080×1920 @ 30 fps`. |
| **Solo 2 escenarios incluidos (almacén 1937 interior/exterior):** forzar otras historias ahí arruina la narrativa. | Generador de escenarios **en el mismo lenguaje toon + tinta `#241726`** persistidos en `assets/library/worlds/` (ej. laboratorio de oficina de los 70s / sala de juntas / librería). |
| **`setRigExpr` no anima lip-sync:** el HTML dejaba la boca en `'M'` fija. | Conectar `mouthTex(expr.m, viseme)` directamente al `activeWord` y `wordProgress` de `timestamps.json` (`M`, `A`, `E`, `O`). |
| **Sin control de escala/cronología de props.** | Nuevo check bloqueante `prop_scale_and_chronology_check` en `qc_narrative_visual.py`. |

---

## 7. Plan de integración limpio (sin duplicar el pipeline)

1. Crear el nuevo Style Pack bloqueado **`src/remotion/stylePacks/Illustrated25DPack.tsx`** (`render_lane: "illustrated_25d_cards"`), reutilizando `MainVideo.tsx`, `AnimatedCaptions`, `TopBanner`, `generar_voz.py`, `audio_engine.py` y `factory_pipeline.mjs`.
2. Extender **`src/lib/retention/viralScriptWriter.mjs`** con el modo `story_5_acts_viral` (fórmula de 5 pasos + números pequeños exactos).
3. Crear **`scripts/patch_scene.mjs`** para el retoque puntual `V1 → V2` por segundo exacto (`--t 8.5 --patch ...`), versionando `scenes.v1.json` / `scenes.v2.json` sin regenerar el resto del video.
4. Endurecer **`scripts/qc_narrative_visual.py`** con `card_backface_visibility_check`, `prop_scale_and_chronology_check` y `subtitle_audio_sync_check` (`< 60 ms`).
5. Validar de extremo a extremo con 1 Short real (`35–50 s`) con un escenario nuevo en `assets/library/worlds/`, ciclo real **`v1` → inspección visual → `patch_scene.mjs` → `v2`**.
