# Matriz de Compatibilidad de Hardware — IAvideoPlataform V5

> **Principio de evidencia:** únicamente se marcan como validados los entornos donde se ejecutaron pruebas y renders reales.

## 1. Entornos comparados

| Entorno | CPU / GPU | RAM / Disco | Estado de validación | Evidencia |
| :--- | :--- | :--- | :--- | :--- |
| **Windows Server 2025 (Host actual)** | Intel Xeon Platinum 8259CL (8 vCPU) / SwiftShader CPU (0 GB VRAM) | `31.54 GB` RAM (`8.86 GB` libre al medir) / `379.27 GB` disco libre | **VALIDADO** (`5/5` motores `PASS`, `npm run doctor = READY`) | Renders V2/V3/V4 reales (`1080×1920 @ 30 fps`), `206/206` tests* |
| **Fedora 44 (Equipo objetivo)** | Intel Core i7-1255U / Intel UHD integrada (0 GB VRAM dedicada) | `8 GB` RAM + swap recomendado | **`NOT VALIDATED`** (sin ejecución real en ese hardware) | Salvaguardas implementadas (`resourceGuard.mjs`, `doctor.mjs`, `validate_fedora_v5.mjs`) |

## 2. Tiempos reales medidos en Windows Server 2025 (CPU SwiftShader, `--concurrency 1`, `--crf 24`)

| Motor | Short de referencia | Duración | Tamaño MP4 | Tiempo total pipeline | Pico / Nota |
| :--- | :--- | ---: | ---: | ---: | :--- |
| `illustrated_25d` | `stab-faro-v2-ill25d` | `21.40 s` | `5.60 MB` | **`2m35s`** | SVG/Canvas 2.5D en Remotion (menor carga CPU) |
| `illustrated_25d_cards` | `stab-faro-v3-cards25d` | `20.43 s` | `7.17 MB` | **`3m30s`** | Three.js toon + CanvasTexture |
| `progressive_3d` | `stab-faro-v4-progressive3d` | `25.20 s` | `5.79 MB` | **`4m48s`** | Three.js shaders Gerstner/Fresnel/volumétricos |
| `clean_3d` | `stab-faro-v4-clean3d` | `20.43 s` | `8.30 MB` | **`7m39s`** | Three.js mundos + personajes 3D |
| `motion_3d_studio` | `stab-faro-v3-motion3d` | `20.43 s` | `8.39 MB` | **`10m16s`** (`354 s` en `taller-3d`) | Perfil `boceto`; Playwright + Chrome + Bloom/DOF espiral |

## 3. Política de recursos y prevención OOM para 8 GB RAM (`scripts/resourceGuard.mjs`)

| Condición | Estado | Acción automática |
| :--- | :--- | :--- |
| `freeRamMb < 900` o `freeDiskGb < 0.5` | `BLOCKED` | Aborta antes de lanzar Chromium para evitar congelar el SO |
| `totalRamGb <= 10` o `freeRamMb < 2500` | `READY WITH WARNINGS` | Clampa `concurrency = 1`, `pestanas = 1`, `--gl swiftshader` sin bajar resolución, FPS ni calidad |
| `freeDiskGb < 2.0` | `READY WITH WARNINGS` | Advierte espacio ajustado antes de renderizar |
| Temporales antiguos en `tmpdir` (`remotion-*`, `puppeteer_dev_chrome_profile-*`, `motion3d-*`) | Limpieza segura | `cleanupStaleRemotionTemp()` elimina solo carpetas antiguas sin tocar `public/proyectos/` |

## 4. Riesgos específicos pendientes de medir en Fedora 44
- **Consumo pico de RAM de Chromium + SwiftShader** durante `clean_3d` y `motion_3d_studio` (posible uso de swap en 8 GB).
- **Térmicas y throttling sostenido** en Intel i7-1255U durante renders de 4–12 minutos.
- **Ausencia de `motor/entorno.json` Linux**: requiere ejecutar `python3 motor/preparar.py` en Fedora si se instala `taller-3d`.
- **Procesos huérfanos**: `validate_fedora_v5.mjs` audita `pgrep -af "chromium|chrome|ffmpeg"` al cierre.
