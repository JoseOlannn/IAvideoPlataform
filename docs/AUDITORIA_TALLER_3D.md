# Auditoría Técnica — `taller-3d` (`motion-3d`) en IAvideoPlataform

> **Fecha:** 2026-12-30  
> **Entorno medido:** Windows · CPU local sin GPU dedicada (`Microsoft Basic Display Adapter`, WebGL `ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)`, `gpu: false`, `por_cpu: true`) · Navegador detectado por `preparar.py`: **Google Chrome** · Costo externo: **`$0.00`**.

---

## 1. Arquitectura real de render (`hacer.py` + `motor.js`)

- **Orquestador (`motor/hacer.py`)**: lanza Chromium/Chrome headless vía Playwright, sirve el motor desde el origen virtual `http://motion3d.local` (sin descargas de internet en tiempo de render), llama `window.cargar(datos)` y captura cada fotograma invocando `window.captura(t, 0.93)` (JPEG `image2pipe`) hacia `ffmpeg` (`libx264`, `yuv420p`, `+faststart`, `bt709`, sin audio).
- **Determinismo**: `pintar(t)` depende exclusivamente de `t` (segundos), permitiendo renderizar cualquier frame en cualquier orden y en 1–2 pestañas paralelas (`--pestanas 2`).
- **Auto-instalación (`motor/preparar.py`)**: creó `motor/../.venv` e instaló `playwright`, `imageio-ffmpeg`, `pillow` y `numpy` en **18 s**, detectando Chrome local y escribiendo `motor/entorno.json`.
- **Tiempos reales medidos en CPU local** (escena de referencia `04-vista-explotada/escena.js`, **`1080×1920 @ 30 fps`**, `--tramo 0 1` = 30 frames, `--pestanas 2`):

| Perfil | Resolución interna 3D (`escala`) | MSAA | AO (`GTAOPass`) | Motion blur | `pasoDof` | `Reflector` | Tiempo 30 frames | `s/frame` dibujando | Est. video 27 s (`810 f`) | Peso 1 s |
|---|---:|---:|:---:|:---:|---:|---:|---:|---:|---:|---:|
| **Rápido (`boceto`)** | `540×960` (`0.50`) | `0` | Off | Off | `2.4` | `0.20` (MSAA 0) | **58 s** | **`1.79 s`** | **~24 min** | `4.5 MB` |
| **Calidad (`final` CPU)** | `724×1286` (`0.67`) | `2` | Off | Off | `2.0` | `0.25` (MSAA 0) | **111.8 s** | **`3.62 s`** | **~49 min** | `4.54 MB` |
| **Referencia GPU** (según `REFERENCIA.md`) | `1080×1920` (`1.00`) | `4` | On | 8 subf. | `0.5` | `0.60` (MSAA 4) | — | *~0.05–0.15 s* | *~1–2 min* | — |

> *Nota:* La capa 2D (títulos y rótulos de `motor.js`) se dibuja siempre a `1080×1920` completo, incluso en `boceto`. El tiempo de `04-vista-explotada` en CPU está dominado por la transmisión real del vidrio (`MeshPhysicalMaterial`) y el bucle DOF en espiral (`cuadDof`).

- **Medidor nativo (`motor/medir.py`)**: validado sobre `_bench_final.mp4` -> `medidas.json` + `hoja.jpg` (`Brillo 169.2`, `Contraste 51.6`, `Temperatura +67.9 cálido`, `Saturación 35.2%`, `100.0%` frames con movimiento, `0` tramos quietos, `0` frames vacíos).

---

## 2. Pases de post-procesado reales en `motor/pagina/motor.js`

Conviene distinguir lo que existe en `motor/three/addons/` frente a lo que **realmente importa y ejecuta `motor.js`**:

1. **`GTAOPass` (Oclusión Ambiental)**: importado y activo **solo en GPU** (`Q.ao = true`). En CPU se desactiva automáticamente (`Q.ao = false`) para evitar bloqueos en SwiftShader.
2. **`UnrealBloomPass` (Resplandor HDR)**: activo siempre; resolución completa en GPU y **media resolución (`Wr/2 × Hr/2`) en CPU**.
3. **DOF Bokeh + Tilt-Shift (`maqueta`)**: **NO usa `BokehPass.js` ni `Horizontal/VerticalTiltShiftShader.js`** (están presentes en `addons/` pero sin importar en `motor.js`). `motor.js` implementa un shader propio en una sola pasada (`cuadDof`, espiral de ángulo áureo basada en Dennis Gustafsson 2018, hasta `900` iteraciones) con `pasoDof = 0.5` (GPU), `2.0` (CPU `final`) o `2.4` (CPU `boceto`).
4. **`Reflector` (`sueloEspejo`)**: `textureWidth/Height` escalado por `Q.reflejo` (`0.60` + `msaa 4` en GPU vs `0.25` + `msaa 0` en CPU `final`, `0.20` en `boceto`).
5. **Motion blur por acumulación (`cuadAcum`)**: `8` subfotogramas; activo **únicamente en GPU `final`**.
6. **Pase final (`cuadFinal`)**: tone mapping (`ACES` / `AgX` / `neutro`), exposición, gradación sombras/luces, aberración cromática, viñeta y grano procedural.

---

## 3. Licencias y política de aislamiento (`LICENCIAS.md`)

| Componente | Licencia | Tratamiento en el repositorio |
|---|---|---|
| `three@0.170.0` + addons oficiales (`GTAOPass`, `UnrealBloomPass`, `Reflector`, etc.) | **MIT** (`motor/three/LICENSE`) | Solo local en `assets/kits/taller-3d/` (`.gitignore`) |
| `opentype.js 1.3.4` | **MIT** | Solo local en `assets/kits/taller-3d/` (`.gitignore`) |
| `Inter.ttf` y `ArchivoBlack.ttf` | **SIL Open Font License 1.1** | Solo local en `assets/kits/taller-3d/` (`.gitignore`) |
| Código propio de `taller-3d` (`hacer.py`, `medir.py`, `preparar.py`, `motor.js`, `SKILL.md`, `REFERENCIA.md`, `estilos/*`, `previa.mp4`) | **Sin licencia OSI explícita** | Runtime y `previa.mp4` aislados exclusivamente en local (`assets/kits/taller-3d/`, `taller-3d.zip` y `**/previa.mp4` en `.gitignore`). En `.agents/skills/motion-3d/` solo se copiaron las guías ligeras y los 10 `ficha.json` con atribución. |
| `historias-reales.txt` (`90.4 KB`) | **CC BY-SA 4.0** (Wikipedia ES: *Artículos peculiares*) | Leído localmente desde el kit; nunca se incluye en el bundle web. |

---

## 4. Aporte de `historias-reales.txt`

- Contiene **`790` curiosidades reales organizadas en `21` categorías** (`Lugares`, `Números y fechas`, `Historia`, `Lenguaje`, `Nombres`, `Ciencia`, `Inventos y objetos`, `Sociedad`, `Informática, Internet y juegos`, `Cultura popular`, `Arte`, `Música`, `Televisión y cine`, `Gastronomía`, `Animales`, `Plantas`, `Deportes`, `Religión y espiritualidad`, `Milicia`, `Muerte`, `Frases y preguntas`).
- Integrado en `src/lib/motion3d/motion3dDirector.mjs` mediante `loadRealStoriesBank()` y `pickRealStory({ category, query, limit })`, conservando `license: "CC BY-SA 4.0"` y URL de atribución.
- **Obligación editorial:** verificar cada dato contra la fuente original antes de publicar y atribuir CC BY-SA 4.0 si se redistribuye texto derivado.

---

## 5. Arquitectura de integración en IAvideoPlataform (`motion_3d_studio`)

- **Router:** `src/lib/visualStyleRouter.mjs` enruta `renderEngine: "motion_3d_studio"` o `motion3dStyle: "01..10"` (y opcionalmente `allowMotion3dAuto: true`) sin romper los 4 carriles existentes.
- **Director:** `src/lib/motion3d/motion3dDirector.mjs` genera únicamente `escena.js` y `ficha.json` ligeros alineados a `timestamps.json` (sin tocar `motor.js`).
- **Puente:** `scripts/motion3dBridge.mjs` ejecuta `hacer.py`, `medir.py`, extrae `preview.png` y registra cada escena reutilizable en `assets/library/worlds/motion3d_<slug>/`.
- **Pipeline:** `scripts/factory_pipeline.mjs` ejecuta `brief → creative_plan → voice (PCM < 60 ms) → storyboard (motion3dBridge) → audio_timeline → audio_mix → render (Remotion OffthreadVideo + TopBanner + AnimatedCaptions) → thumbnail → qc → package`.
