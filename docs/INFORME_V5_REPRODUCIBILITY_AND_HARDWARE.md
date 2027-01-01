# Informe Final — Misión V5: Reproducibility, Hardware Validation & Production Readiness

- **Repositorio:** `https://github.com/JoseOlannn/IAvideoPlataform`
- **Base `HEAD`:** `b0ef805` (sin `git add`, `commit`, `push`, `tag`, releases, deploys ni cambios en Supabase/Vercel)
- **Fecha:** 2027-01-01
- **Costo externo real:** **`$0.00`**

---

## 1. Resumen Ejecutivo

IAvideoPlataform ahora cuenta con un entorno reproducible, verificable por SHA-256 (`assets/asset-manifest.json`), diagnóstico automatizado **`npm run doctor`**, protección anti-OOM/bajos recursos (`scripts/resourceGuard.mjs`), runner ejecutable para Fedora 44 (`scripts/validate_fedora_v5.mjs`) y kit de escucha humana (`npm run audit:audio-listen`), **sin alterar la calidad visual ni reducir ningún umbral de QC** y **preservando intactos los 16 MP4 históricos (5 V1 + 5 V2 + 4 V3 + 2 V4)**.

**Honestidad estricta de validación (separación explícita):**
- **Validación real en Windows Server 2025 (Host actual):** **`5/5` motores `PASS`** (evidencia MP4 V2/V3/V4), **`npm run doctor = READY`**, **`206/206` tests PASS**, `tsc 0`, `build 0`.
- **Validación real en Fedora 44 / i7-1255U / 8 GB RAM / Intel UHD:** **`NOT EXECUTED / NOT VALIDATED ON REAL HARDWARE`** (este entorno es Windows Server 2025; queda listo `scripts/validate_fedora_v5.mjs --render` + `docs/INSTALLATION_FEDORA.md`).
- **Validación auditiva humana por altavoces:** **`HUMAN_LISTENING: PENDING`** (entorno headless sin salida de audio; queda listo `docs/AUDIO_LISTENING_VALIDATION.md` con comandos `Start-Process` / `mpv` / `vlc` y checklist manual).

---

## 2. Estado Inicial

- Baseline V4: `5/5` motores en `PASS` (`V=100P`, `A=100P`, `Ret=11/11P`, `NV=100P blk=0`), `202/202` tests, `tsc 0`, `build 0`.
- Brechas detectadas al iniciar V5:
  1. Ausencia de `npm run doctor` y de un manifiesto SHA-256 verificable para `assets/kits/taller-3d/`.
  2. Sin guardia explícita de RAM/disco (`< 900 MB` libres / `< 0.5 GB` disco) antes de lanzar Chromium en `factory_pipeline.mjs`.
  3. Sin kit reproducible de validación auditiva humana ni runner automatizado para Fedora 44.
  4. `314` carpetas temporales antiguas acumuladas en `Temp` (limpiadas automáticamente por `cleanupStaleRemotionTemp()`).

---

## 3. Auditoría de Dependencias (6 Categorías)

Detalle completo y tabla de hashes en [ASSET_MANIFEST.md](file:///c:/Users/jose.olan/Documents/IAvideo/docs/ASSET_MANIFEST.md):
- **Obligatorias:** Node `>= 20` (`v24.18.0`), `next 16.5.3`, `remotion 4.0.551`, `three ^0.188.0`, `@remotion/three`, `@react-three/fiber`, Python `>= 3.10` (`3.14.6` global / `3.12.15` venv `taller-3d`), `edge-tts`, `mutagen`, `numpy`, `Pillow`, FFmpeg/FFprobe (`@remotion/compositor-*`) y Chromium/SwiftShader.
- **Opcionales:** Supabase (`.env.local`), Playwright (solo `motion_3d_studio`), `mpv`/`vlc`.
- **Descargables gratis:** Edge TTS (sin API key), Playwright Chromium, audio procedural local.
- **Versionadas en repo:** `package.json`, `requirements.txt`, `assets/library/catalog.json`, `src/remotion/sets/stageColliders.json`, código fuente y tests.
- **NO redistribuibles por licencia (`local_only_not_redistributable`):** `assets/kits/taller-3d/` (sin licencia OSI explícita), `assets/kits/illustrated_25d_kit/`, `public/proyectos/*`.
- **Solo desarrollo:** `typescript`, `@types/*`, `tailwindcss`, `postcss`, `.agents/`, `harness/`.
- **Rutas fijas / CDNs:** escaneo sobre `src/` y `scripts/` devolvió **`0` rutas `C:\Users` / `jose.olan`** y **`0` CDNs `fonts.googleapis`**.

---

## 4. Estado del Kit `taller-3d`

- Presente en `assets/kits/taller-3d/taller-3d/.agents/skills/motion-3d` (ignorado por Git).
- `8/8` archivos núcleo verificados por SHA-256 en [asset-manifest.json](file:///c:/Users/jose.olan/Documents/IAvideo/assets/asset-manifest.json) (`LICENCIAS.md`, `SKILL.md`, `REFERENCIA.md`, `motor/hacer.py`, `motor/medir.py`, `motor/preparar.py`, `motor/pagina/motor.js`, `motor/pagina/index.html`).
- `motor/entorno.json` actual corresponde a Windows (`SwiftShader`, `por_cpu: true`, `gpu: false`); en Linux debe regenerarse con `python3 motor/preparar.py`.

---

## 5. Solución de Portabilidad

- **`scripts/assetManifest.mjs`**: genera/verifica SHA-256 tanto de archivos versionados como de los 8 componentes núcleo locales de `taller-3d`, **sin redistribuirlos**.
- **`scripts/motion3dBridge.mjs`**: `checkMotion3DEnvironment()` ahora valida `verifyAssetManifest()` y `motor/entorno.json`. Si falta el kit en una instalación limpia, reporta **`ready: false`, `status: "BLOCKED"`, `degradedFallback: false`** (jamás simula un `PASS` degradado) con instrucciones exactas de recuperación.
- **`scripts/doctor.mjs` (`npm run doctor`)**: reporta **`READY`**, **`READY WITH WARNINGS`** (ej. sin `taller-3d` opcional, dejando los otros 4 carriles operativos) o **`BLOCKED`**.

---

## 6. Resultados en Fedora 44

- **`NOT EXECUTED / NOT VALIDATED ON REAL HARDWARE`.**
- El host de ejecución es **Windows Server 2025 (`kernel 10.0.26100`)**.
- Listo para ejecutar en un equipo Fedora 44 real siguiendo [INSTALLATION_FEDORA.md](file:///c:/Users/jose.olan/Documents/IAvideo/docs/INSTALLATION_FEDORA.md):
  ```bash
  npm run doctor
  node scripts/validate_fedora_v5.mjs --render
  ```

---

## 7. Memoria y Rendimiento

- **Windows Server 2025 (medido):** `31.54 GB` RAM (`8.85 GB` libres), `8 vCPU`, `386.67 GB` disco libre, `0` procesos huérfanos, `314` carpetas temporales obsoletas eliminadas por `cleanupStaleRemotionTemp()`.
- **Política 8 GB RAM (`scripts/resourceGuard.mjs`):**
  - Bloquea antes de lanzar Chromium si `freeRamMb < 900` o `freeDiskGb < 0.5`.
  - Clampa automáticamente `concurrency = 1` y `pestanas = 1` cuando `totalRamGb <= 10` o `freeRamMb < 3500`, **sin bajar resolución, FPS ni calidad**.
- **Comparativa de hardware y tiempos reales:** ver [HARDWARE_COMPATIBILITY.md](file:///c:/Users/jose.olan/Documents/IAvideo/docs/HARDWARE_COMPATIBILITY.md).

---

## 8. Resultados por Motor (Separación Estricta de Evidencia)

| Motor | Dependencias | Inicialización (smoke local) | Render (previo Windows V2–V4) | Video QC (previo) | Audio QC (previo) | Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `illustrated_25d` | `READY` | `initOk: true` (`1324 ms`, `world_25d_faro_costero`) | `stab-faro-v2-ill25d` (`2m35s`, `5.60 MB`) | `100P` | `100P` (`-16.3 LUFS`) | **PASS (Win) · Fedora NOT VALIDATED · Escucha PENDING** |
| `motion_3d_studio` | `READY` (`manifestVerified=true`) | `initOk: true` (`230 ms`, `status=READY`) | `stab-faro-v3-motion3d` (`10m16s`, `8.39 MB`) | `100P` | `100P` (`-16.3 LUFS`) | **PASS (Win) · Fedora NOT VALIDATED · Escucha PENDING** |
| `illustrated_25d_cards` | `READY` | `initOk: true` (`0 ms`, 3 mundos marítimos) | `stab-faro-v3-cards25d` (`3m30s`, `7.17 MB`) | `100P` | `100P` (`-16.3 LUFS`) | **PASS (Win) · Fedora NOT VALIDATED · Escucha PENDING** |
| `progressive_3d` | `READY` | `initOk: true` (`7 ms`, `hash=ff3c78c32e6c`) | `stab-faro-v4-progressive3d` (`4m48s`, `5.79 MB`) | `100P` | `100P` (`-16.1 LUFS`) | **PASS (Win) · Fedora NOT VALIDATED · Escucha PENDING** |
| `clean_3d` | `READY` | `initOk: true` (`1 ms`, `ocean`, faro visible) | `stab-faro-v4-clean3d` (`7m39s`, `8.30 MB`) | `100P` | `100P` (`-16.3 LUFS`) | **PASS (Win) · Fedora NOT VALIDATED · Escucha PENDING** |

---

## 9. Inspección de MP4

- **MP4 históricos preservados:** **`16/16` intactos** (5 V1 + 5 V2 + 4 V3 + 2 V4), verificados sin sobrescrituras.
- **Revisión visual V4/V5 (Fase F):**
  - `AÑO 1822` en `00:10` (`clean_3d` e `ill25d`) corresponde legítimamente a la misma oración narrada `"En 1822, Fresnel cortó un lente grueso en anillos escalonados."` (`6.23–10.77 s` en `clean_3d`, `6.43–11.20 s` en `ill25d`).
  - Los personajes sobre el plano de agua estilizada en `clean_3d` y la proporción de cielo nocturno en `lighthouse_hero` (`progressive_3d`) son decisiones escénicas intencionales ya aprobadas en V4; no se realizaron cambios visuales innecesarios.

---

## 10. Validación Auditiva

- **Automatizada (5/5):** `-16.1` a `-16.3 LUFS`, `-3.0` a `-3.9 dBTP`, SNR `16.4–17.6 dB`, `ducking=true`, `0` silencios muertos, `totalScriptPauseMs=65 ms`, pausa interna máxima `310–320 ms`, drift VAD **`10 ms` inicio / `13 ms` fin**.
- **Humana por altavoces:** **`HUMAN_LISTENING: PENDING`**. Se generó [AUDIO_LISTENING_VALIDATION.md](file:///c:/Users/jose.olan/Documents/IAvideo/docs/AUDIO_LISTENING_VALIDATION.md) mediante `npm run audit:audio-listen` con comandos de reproducción local y checklist manual.

---

## 11. Tests y Build

- **`node scripts/assetManifest.mjs`:** `MANIFEST_RC:0` (`status: "READY"`, `tracked=4/4`, `kit_verified=true`)
- **`npm run doctor`:** `DOCTOR_RC:0` (`READY`, `5/5` motores `READY`)
- **`node scripts/validate_fedora_v5.mjs`:** `PREFLIGHT_RC:0` (`5/5` `initOk: true`, `0` procesos huérfanos, [v5_local_preflight_report.json](file:///c:/Users/jose.olan/Documents/IAvideo/docs/v5_local_preflight_report.json))
- **`npx tsc --noEmit`:** `TSC_RC:0`
- **`npm test`:** **`206/206 pass, 0 fail`** (`13.45 s`, incluye 4 pruebas nuevas en [v5_reproducibility_doctor.test.mjs](file:///c:/Users/jose.olan/Documents/IAvideo/tests/unit/v5_reproducibility_doctor.test.mjs))
- **`npm run build`:** `BUILD_RC:0` (Next.js 16.5.3 Turbopack; solo advertencias previas de `fs` dinámico en `assetLibrary.mjs`)

---

## 12. Defectos Pendientes

1. Falta ejecutar `node scripts/validate_fedora_v5.mjs --render` en hardware real **Fedora 44 / 8 GB RAM**.
2. Falta completar la **escucha humana por altavoces** de los 5 MP4 en [AUDIO_LISTENING_VALIDATION.md](file:///c:/Users/jose.olan/Documents/IAvideo/docs/AUDIO_LISTENING_VALIDATION.md).
3. Migración Supabase `009_channel_agent.sql` sigue pendiente de aplicación remota (fuera de alcance).

---

## 13. Riesgos

- **Riesgo de portabilidad `motion_3d_studio`:** clones limpios sin copia local de `taller-3d` tendrán `motion_3d_studio: BLOCKED` (documentado y detectado honestamente por `npm run doctor`).
- **Riesgo térmico / swap en 8 GB RAM:** renders de `clean_3d` y `motion_3d_studio` en portátil i7-1255U podrían usar swap y alargarse respecto a los tiempos de Xeon Server.
- **Dependencia de red para Edge TTS:** servicio gratuito sin SLA; se necesita conexión al sintetizar voces.

---

## 14. Costo Real

- **`$0.00`** en APIs externas, modelos, renders y pruebas.

---

## 15. Archivos Creados / Modificados en V5

- **Nuevos scripts:** [assetManifest.mjs](file:///c:/Users/jose.olan/Documents/IAvideo/scripts/assetManifest.mjs), [resourceGuard.mjs](file:///c:/Users/jose.olan/Documents/IAvideo/scripts/resourceGuard.mjs), [doctor.mjs](file:///c:/Users/jose.olan/Documents/IAvideo/scripts/doctor.mjs), [validate_fedora_v5.mjs](file:///c:/Users/jose.olan/Documents/IAvideo/scripts/validate_fedora_v5.mjs), [audio_listening_checklist.mjs](file:///c:/Users/jose.olan/Documents/IAvideo/scripts/audio_listening_checklist.mjs).
- **Modificados:** [package.json](file:///c:/Users/jose.olan/Documents/IAvideo/package.json) (`doctor`, `audit:audio-listen`), [motion3dBridge.mjs](file:///c:/Users/jose.olan/Documents/IAvideo/scripts/motion3dBridge.mjs), [factory_pipeline.mjs](file:///c:/Users/jose.olan/Documents/IAvideo/scripts/factory_pipeline.mjs).
- **Manifiesto y tests:** [asset-manifest.json](file:///c:/Users/jose.olan/Documents/IAvideo/assets/asset-manifest.json), [v5_reproducibility_doctor.test.mjs](file:///c:/Users/jose.olan/Documents/IAvideo/tests/unit/v5_reproducibility_doctor.test.mjs).
- **Documentación:** [INSTALLATION_FEDORA.md](file:///c:/Users/jose.olan/Documents/IAvideo/docs/INSTALLATION_FEDORA.md), [HARDWARE_COMPATIBILITY.md](file:///c:/Users/jose.olan/Documents/IAvideo/docs/HARDWARE_COMPATIBILITY.md), [ASSET_MANIFEST.md](file:///c:/Users/jose.olan/Documents/IAvideo/docs/ASSET_MANIFEST.md), [PRODUCTION_READINESS_V5.md](file:///c:/Users/jose.olan/Documents/IAvideo/docs/PRODUCTION_READINESS_V5.md), [AUDIO_LISTENING_VALIDATION.md](file:///c:/Users/jose.olan/Documents/IAvideo/docs/AUDIO_LISTENING_VALIDATION.md), [v5_local_preflight_report.json](file:///c:/Users/jose.olan/Documents/IAvideo/docs/v5_local_preflight_report.json) y este informe.

---

## 16. Recomendaciones Finales

1. Escuchar localmente los 5 MP4 listados en [AUDIO_LISTENING_VALIDATION.md](file:///c:/Users/jose.olan/Documents/IAvideo/docs/AUDIO_LISTENING_VALIDATION.md) y registrar tu veredicto humano.
2. En el equipo **Fedora 44 / 8 GB RAM**, ejecutar `npm run doctor` y `node scripts/validate_fedora_v5.mjs --render` (y `python3 motor/preparar.py` si copias `taller-3d`).
3. Una vez aprobadas ambas validaciones, autorizar `git commit` / `git push` y aplicación remota de `009_channel_agent.sql` si deseas activar `Agente Canal` en Vercel/Supabase.
