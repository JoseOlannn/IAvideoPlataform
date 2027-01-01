# Guía de Instalación Limpia — Fedora 44 (8 GB RAM · Intel UHD)

> **Estado de validación en hardware real:** **`NOT VALIDATED ON FEDORA 44`**.  
> Esta guía refleja las dependencias reales del repositorio y las salvaguardas implementadas en V5 (`npm run doctor`, `resourceGuard.mjs`, `validate_fedora_v5.mjs`). Debe confirmarse ejecutando el paso 6 en un equipo Fedora 44 real.

## 1. Requisitos previos
- **SO:** Fedora 44 x86_64 (kernel reciente)
- **CPU / RAM / GPU:** Intel Core i7-1255U (o equivalente x86_64), **8 GB RAM** + **>= 4–8 GB Swap recomendado** (zram/swapfile), Intel UHD integrada (sin VRAM dedicada; render vía SwiftShader CPU).
- **Disco libre:** mínimo `2 GB`, recomendado `>= 10 GB` (dependencias Node + Chromium + renders temporales).
- **Red:** necesaria solo para `npm ci`, `pip install` y síntesis gratuita `edge-tts`.

## 2. Paquetes del sistema operativo
```bash
sudo dnf install -y nodejs npm python3 python3-pip python3-devel ffmpeg mpv \
  nss atk at-spi2-atk cups-libs libdrm libxkbcommon libXcomposite libXdamage \
  libXrandr mesa-libgbm alsa-lib pango cairo
```
Verifica versiones:
```bash
node -v        # >= 20 LTS
python3 --version
ffmpeg -version | head -n 1
free -h && swapon --show
df -h .
```

## 3. Clonar e instalar dependencias del proyecto
```bash
git clone https://github.com/JoseOlannn/IAvideoPlataform.git
cd IAvideoPlataform
npm ci
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

## 4. Variables de entorno (opcional para modo 100 % local)
- Para renderizado CLI local (`factory_pipeline.mjs`) **no se requieren claves externas ni pagos** (`$0.00`).
- Para el panel web/Supabase:
  ```bash
  cp .env.example .env.local
  # Edita .env.local con tus propias credenciales (nunca subas .env.local a Git).
  ```

## 5. Kit opcional `taller-3d` (solo necesario para `motion_3d_studio`)
El kit `assets/kits/taller-3d/` está ignorado por Git y **no es redistribuible** según su `LICENCIAS.md`.
- Los otros 4 motores (`illustrated_25d`, `illustrated_25d_cards`, `progressive_3d`, `clean_3d`) **no lo necesitan**.
- Si posees una copia autorizada del kit:
  1. Descomprímelo en `assets/kits/taller-3d/`.
  2. Configura su entorno Linux (regenerará `motor/entorno.json` para Fedora):
     ```bash
     cd assets/kits/taller-3d/taller-3d/.agents/skills/motion-3d
     python3 motor/preparar.py
     cd -
     ```
  3. Verifica hashes SHA-256:
     ```bash
     node scripts/assetManifest.mjs
     ```

## 6. Diagnóstico y smoke check (`npm run doctor`)
```bash
npm run doctor
node scripts/validate_fedora_v5.mjs
```
- `READY`: los 5 carriles operativos.
- `READY WITH WARNINGS`: operativo (ej. host de 8 GB con `concurrency=1` o `taller-3d` ausente dejando `motion_3d_studio` en `BLOCKED`).
- `BLOCKED`: falta alguna dependencia crítica (Node `< 20`, Python, FFmpeg, paquetes o RAM libre `< 900 MB`).

## 7. Primer arranque y primer render secuencial seguro
```bash
# Panel web local
npm run dev

# Render secuencial seguro en 8 GB RAM (nunca lanzar múltiples renders en paralelo)
node scripts/factory_pipeline.mjs --slug mi-prueba --clean --gl swiftshader --crf 24 --concurrency 1
```
Opcional — ejecutar el runner de validación completa en Fedora 44 (escribe `docs/fedora_v5_runtime_report.json`):
```bash
node scripts/validate_fedora_v5.mjs --render
```

## 8. Diagnóstico de errores comunes
- **`Render detenido por seguridad de recursos (freeRamMb < 900)`**: cierra pestañas/apps pesadas, confirma swap activo (`swapon --show`) y vuelve a ejecutar.
- **`motion_3d_studio: BLOCKED`**: confirma que `assets/kits/taller-3d/` exista y ejecuta `python3 motor/preparar.py` dentro del kit.
- **Errores de Chromium headless en Fedora**: verifica que `nss`, `libgbm`, `mesa-libgbm` y `libdrm` estén instalados y usa siempre `--gl swiftshader`.
- **Temporales acumulados**: `scripts/resourceGuard.mjs` limpia automáticamente directorios huérfanos antiguos (`> 6 h`) en `/tmp` sin tocar `public/proyectos/`.
