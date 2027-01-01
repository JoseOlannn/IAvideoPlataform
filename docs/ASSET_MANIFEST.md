# Manifiesto de Assets y Dependencias — IAvideoPlataform V5

- **Archivo máquina verificable:** [asset-manifest.json](file:///c:/Users/jose.olan/Documents/IAvideo/assets/asset-manifest.json)
- **Script generador/verificador:** [assetManifest.mjs](file:///c:/Users/jose.olan/Documents/IAvideo/scripts/assetManifest.mjs) (`node scripts/assetManifest.mjs` / `--write`)
- **Costo externo:** **`$0.00`**

## 1. Inventario en 6 categorías

### 1. Dependencias obligatorias (runtime)
- **Node.js `>= 20 LTS`** y `npm` (`package.json`: `next 16.5.3`, `react 19.3.1`, `remotion 4.0.551`, `@remotion/cli`, `@remotion/three`, `@react-three/fiber`, `three ^0.188.0`, `@supabase/supabase-js`).
- **Python `>= 3.10`** (`requirements.txt`: `edge-tts>=7.0.0`, `mutagen>=1.47.0`, `numpy>=1.26.0`, `Pillow>=10.0.0`).
- **FFmpeg + FFprobe** (incluido vía `@remotion/compositor-*` al hacer `npm ci`, o binario del sistema en `PATH`).
- **Chromium headless + SwiftShader** (gestionado por Remotion para `--gl swiftshader`).

### 2. Dependencias opcionales
- **Supabase (`@supabase/supabase-js` + `.env.local`)**: solo necesario para panel web en la nube, autenticación y `Agente Canal` remoto. El pipeline CLI funciona 100 % local sin credenciales.
- **Playwright + venv del kit `taller-3d`**: solo requerido por el carril `motion_3d_studio`.
- **`mpv` / `vlc`**: recomendados en Linux para reproducción local y escucha humana.

### 3. Recursos descargables gratuitamente
- **Edge TTS** (servicio gratuito de síntesis de voz de Microsoft usado por `generar_voz.py`, sin clave API; sujeto a disponibilidad de red).
- **Playwright Chromium** (`python3 -m playwright install chromium`, licencia Apache-2.0 / Chromium).
- **Audio procedural (música y SFX)**: sintetizado 100 % localmente en `scripts/audio_engine.py` con NumPy (cero samples con copyright).

### 4. Recursos que acompañan al repositorio (versionados)
- `package.json`, `requirements.txt`, `assets/library/catalog.json`, `src/remotion/sets/stageColliders.json`, código fuente `src/`, scripts `scripts/`, tests `tests/unit/`.
- Assets reutilizables generados en `assets/library/{characters,props,worlds}/` (`world_25d_faro_costero`, `char_25d_ingeniero_faro`, `prop_25d_lente_fresnel`, `world_cards25d_*`, etc.).

### 5. Recursos NO redistribuibles por licencia (`local_only_not_redistributable`)
- **`assets/kits/taller-3d/`** (ignorado en `.gitignore`): contiene `motor/hacer.py`, `motor/medir.py`, `motor/preparar.py`, `motor/pagina/motor.js`, `estilos/*`, `previa.mp4` y `historias-reales.txt` (CC BY-SA 4.0). Según `LICENCIAS.md`, el código propio de `taller-3d` **no tiene licencia OSI explícita**, por lo que **NO se versiona en Git**.
- **`assets/kits/illustrated_25d_kit/`** (ignorado en `.gitignore`): kit de referencia descargado localmente; el motor `illustrated_25d_cards` en `src/remotion/stylePacks/Illustrated25DPack.tsx` es una implementación propia limpia.
- **`public/proyectos/*`** (ignorado en `.gitignore`): renders MP4, mezclas de audio y reportes generados localmente.

### 6. Recursos exclusivos de desarrollo
- `typescript`, `@types/*`, `tailwindcss`, `postcss` (`devDependencies`), `.agents/`, `harness/`.

## 2. Hashes SHA-256 verificados (`assets/asset-manifest.json`)

| Archivo | Categoría | Tamaño (bytes) | SHA-256 (primeros 16 hex) |
| :--- | :--- | ---: | :--- |
| `package.json` | `repo_versioned` | `1396` | `8bd88a23f1cf68b8` |
| `requirements.txt` | `repo_versioned` | `61` | `4b0ee4c00ae7859b` |
| `assets/library/catalog.json` | `repo_versioned` | `32031` | `3dcec980ad5769e7` |
| `src/remotion/sets/stageColliders.json` | `repo_versioned` | `18874` | `f50cf2c5d64d2dcd` |
| `taller-3d/LICENCIAS.md` | `local_only_not_redistributable` | `1763` | `56955889772026e6` |
| `taller-3d/SKILL.md` | `local_only_not_redistributable` | `20985` | `98ea7bdea3bbec56` |
| `taller-3d/REFERENCIA.md` | `local_only_not_redistributable` | `14180` | `cfbd22e72babae8e` |
| `taller-3d/motor/hacer.py` | `local_only_not_redistributable` | `34797` | `3cb0b7fa0e4c917a` |
| `taller-3d/motor/medir.py` | `local_only_not_redistributable` | `11663` | `e2d992d0a26c6bfd` |
| `taller-3d/motor/preparar.py` | `local_only_not_redistributable` | `10377` | `5501852fdc53fdff` |
| `taller-3d/motor/pagina/motor.js` | `local_only_not_redistributable` | `98077` | `352b9cb0b9974ae4` |
| `taller-3d/motor/pagina/index.html` | `local_only_not_redistributable` | `608` | `218f51dca62e5146` |

## 3. Política de ausencia de `taller-3d`
Si `assets/kits/taller-3d/` no está presente en una instalación limpia:
- **`motion_3d_studio` reporta `BLOCKED` explícitamente** (`degradedFallback: false`; nunca simula un `PASS` degradado).
- Los otros 4 carriles permanecen `READY` y `npm run doctor` reporta **`READY WITH WARNINGS`**.

## 4. Auditoría de rutas locales y fuentes
- Escaneo ejecutado sobre `src/` y `scripts/`: **0 rutas absolutas `C:\Users\...` ni `jose.olan`**, **0 cargas externas `fonts.googleapis` / CDN**.
- Nota: `motor/entorno.json` dentro de `taller-3d` es específico de cada SO; en una máquina nueva (ej. Fedora 44) debe regenerarse con `python3 motor/preparar.py`.
