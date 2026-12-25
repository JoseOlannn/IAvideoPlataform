# Guía Completa de Operación y Referencia Técnica — IAvideoPlataform

Manual de referencia actualizado al estado actual del repositorio (Motor Cinemático 3D + Sistema 4.0 + QC Real de 7 Ejes + Seguridad de Propietario + Supabase Storage 720p).

---

## 1. Arquitectura y flujo de datos

IAvideoPlataform separa **cómputo pesado (local, costo $0)** de **gestión y revisión (Next.js + Supabase + Vercel)**:

1. **Producción local**: Python (`edge-tts`, `numpy`, `Pillow`), FFmpeg/FFprobe y Remotion CLI generan audio, mezcla, video `1080×1920 @ 30 fps`, miniatura y hoja de contacto dentro de `public/proyectos/<slug>/`.
2. **Persistencia ligera**: Supabase PostgreSQL almacena el estado del proyecto, guion, escenas JSON, notas de revisión, jobs de render, paquete de publicación y reporte QC de 7 ejes.
3. **Sincronización web opcional**: [`scripts/sync_media.mjs`](../scripts/sync_media.mjs) comprime `final.mp4` a 720p (`CRF 25`, `+faststart`, ~75% menos peso) y sube `final.mp4`, `thumbnail.png`, `audio_mix.mp3`, `timestamps.json` y `contact_sheet.png` al bucket público `iavideo-media` de Supabase Free Storage (1 GB).
4. **Revisión y control**: el panel en `http://localhost:3000` o `https://iavideo-plataform.vercel.app/` lee siempre de Supabase; si un proyecto no se ha subido a Storage, aparece marcado como **Solo texto en nube / Local** (para no gastar cuota gratis innecesariamente).

---

## 2. Base de datos Supabase y migraciones

Ejecutar en orden dentro del **SQL Editor** de Supabase:

| Archivo | Propósito |
| --- | --- |
| `supabase/schema.sql` | Tablas base: `projects`, `scenes`, `review_notes`, `render_jobs` + trigger `updated_at` + RLS + `GRANT` a `service_role` |
| `supabase/migrations/002_content_factory.sql` | Estrategia (`content_ideas`), cuentas/publicación (`platform_accounts`, `publishing_records`), analítica real (`analytics_snapshots`, `production_costs`), columnas QC/paquete en `projects` |
| `supabase/migrations/003_cinematic_v2.sql` | Campos cinemáticos de escenas (`transition`, `effect_id`, `banner_style`, `props_json`, `motion_graphic`, `sfx_cue`, `lighting`, `shot_type`) |
| `supabase/migrations/004_auth_security_rls.sql` | Endurecimiento de políticas RLS para entorno con autenticación exclusiva del propietario |

### Gestión de espacio en Supabase Storage
- El Dashboard muestra el total en MB usados por los proyectos sincronizados (`Nube Free`).
- **Liberar nube** (`DELETE /api/projects/[id]?mode=storage`): borra solo los archivos pesados del bucket `iavideo-media` y limpia las URLs remotas, conservando intactos el guion, las escenas, las notas y el historial QC.
- **Eliminar** (`DELETE /api/projects/[id]?mode=all`): elimina el proyecto completo (DB + Storage).

---

## 3. Autenticación, seguridad y rotación de secretos

- **Archivo de protección global**: [`src/proxy.ts`](../src/proxy.ts) (convención Proxy de Next.js 16).
  - Rutas públicas: `/login`, `/terminos`, `/privacidad`, `/api/auth/*`.
  - Callbacks OAuth (`/api/oauth/{youtube,tiktok,meta}/callback`): accesibles para completar el flujo iniciado por el dueño validando **sesión activa** y **cookie HMAC-SHA256 `state`** contra CSRF.
  - Resto de rutas de UI sin sesión → **`307 Redirect`** a `/login?next=<ruta>`.
  - Resto de rutas `/api/*` sin sesión → **`401 Unauthorized`**.
- **Sesión del dueño**: [`src/lib/auth/session.ts`](../src/lib/auth/session.ts).
  - Usa exclusivamente `ALLOWED_OWNER_EMAIL` (ej. `olanj3531@gmail.com`).
  - Acepta **`NEXT_PUBLIC_SUPABASE_ANON_KEY`** o **`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`**.
  - Emite cookies `HttpOnly`, `SameSite=Lax`, `Secure` (en producción): `iav_at` (1 hora) e `iav_rt` (7 días) con auto-refresco.
- **Importante sobre `OAUTH_STATE_SECRET`**:
  - **NO** es la contraseña de login de `/login` (la contraseña es la del usuario en Supabase → *Authentication → Users*).
  - Debe ser una cadena aleatoria larga (32+ caracteres). Si alguna vez se comparte por accidente, genera una nueva y actualízala en `.env.local` y en Vercel → *Settings → Environment Variables*.

---

## 4. Referencia completa de endpoints API

Salvo `/api/auth/*` y los callbacks OAuth (validados por CSRF `state` + sesión), **todas** las rutas exigen `requireOwnerApiSession()` y devuelven `401` sin sesión.

| Ruta | Propósito |
| --- | --- |
| `/api/auth/login` | `POST` login con correo + contraseña contra Supabase Auth |
| `/api/auth/logout` | `POST` cierre de sesión y limpieza de cookies |
| `/api/auth/session` | `GET` estado actual de la sesión del dueño |
| `/api/projects/[id]` | `GET` detalle, `PATCH` actualización de estado/guion/metadata, `DELETE` (`?mode=storage` o `?mode=all`) |
| `/api/projects/[id]/scenes/[sceneId]` | `PATCH` edición rápida de una escena |
| `/api/projects/[id]/notes` | `GET`/`POST`/`PATCH` notas de revisión por escena o generales |
| `/api/projects/[id]/apply-notes` | `POST` aplica ajustes directos de fondo, emoción, pose, cámara, música o subtítulos |
| `/api/projects/[id]/mix-audio` | `POST` ejecuta `scripts/audio_engine.py` con el mood seleccionado |
| `/api/projects/[id]/qc` | `POST` ejecuta `scripts/qc_video.py` (7 ejes), actualiza `qc_status` y `qc_report_json` en Supabase |
| `/api/projects/[id]/package` | `POST` genera/actualiza paquete de publicación y `.srt` |
| `/api/projects/[id]/retry-stage` | `POST` reanuda el pipeline desde la etapa fallida o pendiente |
| `/api/render` | `POST`/`GET` lanza y monitorea render local con Remotion CLI |
| `/api/ideas` · `/api/ideas/[id]` | CRUD y puntuación de ideas en `/estrategia` |
| `/api/analytics` | Métricas reales de rendimiento y costos en `/analitica` |
| `/api/oauth/[platform]` | Inicia flujo OAuth oficial y firma cookie CSRF `state` |
| `/api/oauth/{youtube,tiktok,meta}/callback` | Callbacks HTTPS oficiales para Vercel |
| `/api/publishing/*` | Registros, estado, OAuth y subida autorizada (requiere aprobación de cada plataforma) |

---

## 5. Ciclo de producción CLI paso a paso

```powershell
# 1. Generar voz (edge-tts) + timestamps palabra por palabra + subtitles.srt + script_cues.json
python scripts/generar_voz.py --slug mi-video --text-file public/proyectos/mi-video/script.txt --rate=+6%

# 2. Compilar storyboard compacto (multi-estilo 3D + Sistema 4.0)
node scripts/compile_storyboard.mjs --slug mi-video

# 3. Validación estricta pre-render
node scripts/validate_scenes.mjs --slug mi-video --strict-rhythm

# 4. Mezclar audio (música por mood + 15 SFX + ducking + loudnorm -16 LUFS)
python scripts/audio_engine.py --slug mi-video --music-mood epica --scenes-file public/proyectos/mi-video/scenes.json

# 5. Ejecutar TODO en un solo comando (incluyendo render, miniatura, QC 7 ejes y Supabase)
node scripts/produce_video.mjs --slug mi-video --crf 22

# 6. Subir versión web comprimida (720p) a Supabase Storage para ver en Vercel
node scripts/sync_media.mjs --slug mi-video
```

### Estructura de `storyboard.compact.json` (multi-estilo)
Cada `beat` soporta:
- `bg`: mundo 3D (`sim_earth_3d_orbit`, `sim_earth_brake_shockwave`, `sim_supersonic_wind`, `sim_ocean_poles_3d`, `sim_thermal_terminator_3d`, `sim_magnetic_field_3d`) o fondo 2D ilustrado (`space_lab`, `chalk_physics`, `hospital_exterior_noche`, `urgencias`, `quirofano`, `casa_cocina`, `recamara`, `clinica_rural`, `oficina`, `calle_noche`, `rancho_exterior`, `sala_juntas`, `aula`, `ciudad`, `oceano`, `espacio`).
- `visual_style`: `"documentary_3d" | "science_simulation" | "animated_storytelling" | "motion_graphics"`.
- `noChar: true`: omite al personaje en escenas puramente documentales o de simulación física.
- `char`: personalización por escena (`id`, `outfit`: `casual|doctor|scientist|astronaut|suit|street`, `accessory`, `hair_style`, `age_stage`).
- `pose`: `idle|pointing|walking|hands_up|sitting|lying|operating|phone_call|typing|arms_crossed|running|jumping|bracing|reacting`.
- `fx`: `none|floating_particles|speed_lines|grid_pulse|spotlight|volumetric_rays|atmospheric_fog|shockwave_rings|wind_debris|ember_storm`.
- `sfx`: `whoosh|impact|riser|heartbeat|latido|ecg_beep|door|ui_pop|wind_gust|viento|frenazo|alarma|notificacion|golpe_banner|sub_drop|rumble|electric_zap`.
- `mg`: tarjeta de datos (`counter`, `bar_chart`, `comparison`, `timeline`, `formula`).

---

## 6. Interpretación del QC de 7 ejes (`qc_report.json`)

El script [`scripts/qc_video.py`](../scripts/qc_video.py) devuelve código `0` (`passed: true`) **únicamente** si pasan todos los checks duros **y** las puntuaciones mínimas:
- `technical >= 80`
- `visual >= 70`
- `audio >= 70`
- `subtitles >= 70` (y `wordCount > 0`; `0 palabras` es **FAIL** obligatorio)
- `editing >= 65`

Los 7 ejes se muestran con barras de progreso en la pestaña **Revisión QC** de `/proyecto/[id]`, junto con:
- Lista de defectos concretos (`defects[]`).
- Reproductor e inspector de audio (RMS voz/música, cantidad de SFX, cobertura vocal, mayor silencio).
- Hoja de contacto `contact_sheet.png` (9 fotogramas reales).
- Inspector de subtítulos (palabras clicables que mueven el reproductor en vivo).
- Comparador de versiones (duración, escenas y QC de proyectos del mismo tema o recientes).

---

## 7. Solución de problemas frecuentes

| Síntoma | Causa | Solución |
| --- | --- | --- |
| `Faltan NEXT_PUBLIC_SUPABASE_URL o NEXT_PUBLIC_SUPABASE_ANON_KEY` | Falta la variable o versión antigua | Usa `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (ya soportada) o `NEXT_PUBLIC_SUPABASE_ANON_KEY` en `.env.local` y Vercel |
| `Correo o contraseña incorrectos` en `/login` | El usuario aún no existe en Supabase Auth | En Supabase → *Authentication → Users → Add user*, crea `olanj3531@gmail.com` con **Auto Confirm User** |
| `Subtítulos: 0 palabras (alerta)` en Vercel | `captions_path` apunta a una ruta local sin subir a Storage | Ejecuta `node scripts/sync_media.mjs --slug <slug>` para subir `timestamps.json` y el MP4 720p |
| Tarjeta dice `Solo texto en nube` / `Miniatura pendiente` | El video solo vive en tu disco local | Ejecuta `node scripts/sync_media.mjs --slug <slug>` (consume ~4–10 MB del plan Free de 1 GB) |
| Duplicados en `.env.local` (`YOUTUBE_REDIRECT_URI`, `TIKTOK_REDIRECT_URI`) | Se pegaron líneas dos veces | Deja una sola línea por variable apuntando a tu dominio HTTPS de Vercel |
| `render` lento en CPU con mundos 3D | Shaders Canvas 2D por fotograma | Usa `--concurrency=4` (o `--crf=24` para pruebas rápidas) y mantén los `short` en `60–90 s` |
| Rutas OAuth no suben videos aún | Requieren credenciales y App Review oficial | Configura OAuth en Google Cloud, TikTok for Developers y Meta for Developers usando los callbacks HTTPS de Vercel |

---

## 8. Qué está en local vs qué depende de externos

- **Operativo y probado en producción y local**: login exclusivo del dueño, proxy de seguridad Next.js 16, motor 3D `CinematicCanvas3D`, 5 efectos cinemáticos, personaje articulado opcional, audio pro con 15 SFX + ducking + `-16 LUFS`, QC real de 7 ejes, Dashboard Galería/Columnas con tarjetas verticales `4:5`, pestaña **Revisión QC** + comparador de versiones, y sincronización 720p a Supabase Storage.
- **Depende de servicios externos / aprobación**: publicación automática por API oficial en YouTube, TikTok, Instagram y Facebook, y lectura automática de métricas/ingresos reales por OAuth.
