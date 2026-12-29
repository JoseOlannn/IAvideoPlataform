# IAvideoPlataform 6.0 — Estudio de Animación IA Estandarizado ($0 en APIs)

Plataforma full-stack para producir, revisar, auditar con **QC bloqueante v6.0 (4 capas + colisiones compartidas + calidad artística)** + **QC técnico de 7 ejes** y preparar para distribución videos verticales (**`9:16` · `1080×1920` · `30 fps` nativo `social_1080p`**), horizontales (`16:9`) y cuadrados (`1:1`), combinando **AI Character Forge 6.0 (`ModularActor3D` orgánico)**, **escenarios modulares (`src/remotion/sets/` + `stageColliders.json`)**, **Story-to-Action Engine**, **Auto-Placement Solver**, **`TopBanner` sin parpadeo**, **normalización fonética para Edge TTS**, **música procedural diferenciada por género** y **reverb de sala contextual** — todo con **costo $0.00 en APIs externas**.

- **Producción (Vercel):** https://iavideo-plataform.vercel.app/
- **Repositorio:** https://github.com/JoseOlannn/IAvideoPlataform
- **Contrato visual y audiovisual 6.0:** [STYLE.md](STYLE.md)
- **Informe 6.0 (Estandarización Total + Prueba Ciega):** [docs/INFORME_6_0_STUDIO_ESTANDARIZADO.md](docs/INFORME_6_0_STUDIO_ESTANDARIZADO.md)
- **Informe AI Character Forge 5.0:** [docs/INFORME_5_0_CHARACTER_FORGE.md](docs/INFORME_5_0_CHARACTER_FORGE.md)
- **Manual operativo detallado:** [docs/GUIA_COMPLETA_OPERACION.md](docs/GUIA_COMPLETA_OPERACION.md)
- **Auditoría y Matriz 4.0:** [docs/AUDIT_4_0.md](docs/AUDIT_4_0.md)
- **Guía de Thumbnail & Cover Studio:** [docs/THUMBNAIL_STUDIO_GUIDE.md](docs/THUMBNAIL_STUDIO_GUIDE.md)

> **Novedades 6.0 / v5.1 (Estandarización Total · Cero Hardcoding):** escenarios refactorizados en `src/remotion/sets/` con fuente única de colisiones (`stageColliders.json`), `Auto-Placement Solver`, `ModularActor3D` orgánico (`LatheGeometry`, cuello/hombros continuos, manos/sandalias esculpidas, lip-sync `+35 %`), `LivingExtra3D`, continuidad sin parpadeo en `TopBanner`, pronunciación fonética (`config/tts_pronunciation.json`), `scripts/audio/` modular con música diferenciada por familia (`historical_ancient`, `noir_thriller`, `science_edu`, `documentary`), registro de **7 dominios** de proveedores y **QC v6.0** validado con prueba ciega autónoma (`ciega-acueductos-romanos`).

---

## Principios del proyecto

- **Costo $0 en APIs**: prohibido usar OpenAI, ElevenLabs, Anthropic, Remotion Lambda o APIs de video de pago. Toda la inteligencia creativa corre mediante **16 Agent Skills** en `.agents/skills/`.
- **Seguridad privada del dueño**: login obligatorio con Supabase Auth (correo + contraseña), registro público desactivado, cookies `HttpOnly`, guard `401` en todas las APIs internas y validación HMAC-SHA256 `state` contra CSRF en callbacks OAuth.
- **Almacenamiento híbrido eficiente**: Supabase PostgreSQL guarda metadatos, guiones, escenas, notas y reportes QC; los archivos pesados viven en `public/proyectos/<slug>/` y opcionalmente se optimizan con el perfil **`social_1080p`** (default `1080×1920`, `preview_720p` opt-in) para subirlos a Supabase Free Storage (`iavideo-media`) con botón **Liberar nube**.

---

## Arquitectura general

```mermaid
flowchart LR
  A["/crear-video (Agent Skills)"] --> B["generar_voz.py<br/>edge-tts + timestamps.json"]
  B --> C["compile_storyboard.mjs<br/>multi-estilo 3D + 4.0"]
  C --> D["validate_scenes.mjs<br/>Gate pre-render"]
  D --> E["audio_engine.py<br/>Música + 15 SFX + ducking -16 LUFS"]
  E --> F["Remotion Render<br/>CinematicCanvas3D + StickCharacter"]
  F --> G["qc_video.py<br/>QC Real 7 ejes + contact_sheet.png"]
  G --> H["Supabase DB + Storage<br/>Panel Next.js 16 + Revisión QC"]
```

---

## Stack técnico

| Capa | Tecnología |
| --- | --- |
| Frontend & API | Next.js `16.5.3` (App Router + Turbopack), React `19.3.1`, TypeScript strict, Tailwind CSS v4 |
| Motor de video | Remotion `4.0.551` (`remotion`, `@remotion/player`, `@remotion/cli`, `@remotion/captions`) |
| Gráficos 3D y 2.5D | Three.js + `@remotion/three` (`ModularActor3D`, `DioramaSetsNarrative3D`) + `CinematicCanvas3D` + SVG procedural |
| Base de datos / Auth / Storage | Supabase PostgreSQL + Supabase Auth (solo dueño) + Supabase Free Storage (`iavideo-media`) |
| Audio y QC local | Python 3.10+ (`edge-tts`, `numpy`, `Pillow`) + FFmpeg / FFprobe (reverb contextual + QC v4 de 4 capas) |
| Automatización creativa | 16 Agent Skills en `.agents/skills/` |
| Hosting | Vercel (HTTPS para rutas de plataforma y callbacks OAuth) |

---

## Capacidades principales

### 1. Motor audiovisual multi-estilo
El motor permite elegir el lenguaje visual por escena en lugar de forzar un solo estilo:

- **6 mundos 3D deterministas** ([`src/remotion/components/CinematicCanvas3D.tsx`](src/remotion/components/CinematicCanvas3D.tsx)) renderizados sin desenfoque:
  - `sim_earth_3d_orbit` — Tierra 3D en rotación con iluminación solar, brillo especular oceánico, nubes suaves, halo Rayleigh y luces urbanas nocturnas.
  - `sim_earth_brake_shockwave` — Frenazo brusco con grietas incandescentes, ondas expansivas y estelas supersónicas.
  - `sim_supersonic_wind` — Horizonte urbano bajo viento Mach 1.3+, escombros y relámpagos.
  - `sim_ocean_poles_3d` — Migración oceánica hacia ambos polos y supercontinente ecuatorial seco.
  - `sim_thermal_terminator_3d` — Terminador día/noche perpetuo con píldoras de alto contraste (`+60°C` / `-50°C`) y auroras.
  - `sim_magnetic_field_3d` — Núcleo planetario, líneas de campo magnético debilitándose y viento solar.
- **5 efectos cinemáticos nuevos** ([`ProceduralEffects.tsx`](src/remotion/components/ProceduralEffects.tsx)): `volumetric_rays`, `atmospheric_fog`, `shockwave_rings`, `wind_debris`, `ember_storm` (más los 4 clásicos).
- **Personaje articulado opcional** ([`StickCharacter.tsx`](src/remotion/components/StickCharacter.tsx)): 14 poses (incluyendo `running`, `jumping`, `bracing`, `reacting`), 9 expresiones, 6 outfits (incluyendo `scientist` y `astronaut` con visor), halo de contraste para fondos oscuros, y soporte de `noChar: true` en escenas puramente documentales.
- **Subtítulos sincronizados palabra por palabra** ([`AnimatedCaptions.tsx`](src/remotion/components/AnimatedCaptions.tsx)): exactamente **1 palabra activa** a la vez, espaciado limpio y detección automática de `0 palabras`.
- **Motor de audio profesional** ([`scripts/audio_engine.py`](scripts/audio_engine.py)): narración `es-MX-JorgeNeural` con pausas `[PAUSA]`, música por mood (`cinematic`/`epica`, `suspense`/`tension`, `science_doc`/`curiosidad`, `ambient`/`calma`, `emotional`, `energetic`), **15 SFX** (incluyendo `sub_drop`, `rumble`, `electric_zap`, `frenazo`, `alarma`, `golpe_banner`), sidechain ducking y normalización `-16 LUFS`.

### 2. Control de calidad real de 7 ejes (0–100)
[`scripts/qc_video.py`](scripts/qc_video.py) evalúa cada MP4 con puntuaciones separadas y bloquea la aprobación si falla algún eje crítico o si `wordCount === 0`:
1. **Calidad técnica** (códec H.264, dimensiones, 30 fps, duración alineada, sin frames negros).
2. **Calidad visual** (variación entre escenas, 0 pares congelados a `0.5 s`, unicidad de encuadres).
3. **Calidad de audio** (pista AAC, niveles RMS/peak sin clipping, música presente, SFX y huecos de silencio).
4. **Calidad narrativa** (continuidad temporal, variedad de locaciones y planos).
5. **Calidad de subtítulos** (`wordCount > 0`, timestamps monotónicos y visibilidad real en píxeles).
6. **Calidad de edición** (transiciones variadas, cámaras dinámicas, ritmo sin planos estáticos largos).
7. **Preparación para redes** (formato `9:16`, duración, miniatura y ausencia de defectos críticos).

Genera automáticamente `qc_report.json` y una hoja de contacto `contact_sheet.png` (3×3).

### 3. Plataforma web (`localhost:3000` y Vercel)
- **Dashboard (`/`)**: vista **Galería** (predeterminada) con tarjetas verticales `4:5` que no recortan miniaturas `9:16`, KPIs de videos/nube/QC/costo, búsqueda instantánea, filtros por estado, insignia QC, vista alternativa **Columnas (Kanban)**, y botones **Liberar nube** / **Eliminar**.
- **Estudio por proyecto (`/proyecto/[id]`)**:
  - Reproductor dual: **MP4 Final** (nube o local) y **Editor en vivo** (`@remotion/player`).
  - Controles de formato (`9:16` / `16:9` / `1:1`), estilo de subtítulos, mood musical y mezcla de audio.
  - 5 pestañas: **Guion**, **Escenas**, **Notas IA**, **Revisión QC** (marcador de 7 ejes, defectos, hoja de contacto, inspector de audio, inspector de subtítulos clicable y comparador de versiones) y **Paquete** (título/descripción/hashtags por plataforma y descarga `.srt`).
- **Estrategia (`/estrategia`)**, **Publicación (`/publicacion`)** y **Analítica (`/analitica`)**.
- **Seguridad y páginas legales**: `/login` (solo dueño), `/terminos`, `/privacidad`.

---

## Estructura del repositorio

```text
.
├── .agents/skills/                 # 12 Agent Skills (guion, dirección, escenas, audio, QC, publicar, analizar)
├── docs/                           # Auditoría, arquitectura, roadmap, comparaciones y guía operativa completa
│   ├── GUIA_COMPLETA_OPERACION.md
│   ├── ARCHITECTURE.md
│   ├── TECHNICAL_AUDIT.md
│   ├── IMPLEMENTATION_ROADMAP.md
│   ├── SYSTEM_4_COMPARISON.md
│   └── MASTER_MISSION_REPORT.md
├── public/proyectos/               # Assets pesados locales (ignorado por Git salvo .gitkeep)
├── scripts/
│   ├── produce_video.mjs           # Pipeline completo en 1 comando (voz -> storyboard -> audio -> render -> QC -> Supabase)
│   ├── generar_voz.py              # edge-tts + WordBoundary timestamps + SRT + cues
│   ├── compile_storyboard.mjs      # Compila storyboard.compact.json -> scenes.json (multi-estilo + Sistema 4.0)
│   ├── validate_scenes.mjs         # Gate pre-render contra STYLE.md
│   ├── audio_engine.py             # Música por mood + 15 SFX + sidechain ducking + loudnorm -16 LUFS
│   ├── qc_video.py                 # QC real de 7 ejes + contact_sheet.png
│   ├── sync_media.mjs              # Compresión 720p web + subida a Supabase Storage
│   ├── db_helper.mjs               # CLI para operar sobre Supabase desde Skills
│   ├── pipeline_runner.mjs         # Orquestación recuperable por etapas
│   └── render_long.mjs             # Render por segmentos para videos largos
├── src/
│   ├── proxy.ts                    # Protección Next.js 16 de rutas (redirect /login y 401 API)
│   ├── app/                        # Páginas App Router + 24 archivos route.ts (auth, projects, qc, render, oauth, etc.)
│   ├── components/                 # DashboardClient, ProjectStudio, AppShell, ThemeProvider, LoginClient, etc.
│   ├── lib/                        # auth, projects, storyboard, validation, pipeline, publishing, supabase, etc.
│   ├── remotion/                   # MainVideo, Root, CinematicCanvas3D, StickCharacter, SceneEnvironment, etc.
│   └── types/                      # Contratos TypeScript (video.ts, factory.ts)
├── supabase/
│   ├── schema.sql
│   └── migrations/                 # 002_content_factory.sql, 003_cinematic_v2.sql, 004_auth_security_rls.sql
├── tests/                          # 27 pruebas unitarias y de seguridad (node --test)
└── STYLE.md                        # Contrato visual v4.0
```

---

## Instalación rápida

### 1. Requisitos
- Node.js `>= 20` y `npm`
- Python `>= 3.10`
- Proyecto gratuito en [Supabase](https://supabase.com/dashboard)

### 2. Dependencias
```powershell
npm install
python -m pip install -r requirements.txt
```

### 3. Base de datos y usuario propietario en Supabase
1. Ejecuta en el **SQL Editor** de Supabase, en orden:
   - [`supabase/schema.sql`](supabase/schema.sql)
   - [`supabase/migrations/002_content_factory.sql`](supabase/migrations/002_content_factory.sql)
   - [`supabase/migrations/003_cinematic_v2.sql`](supabase/migrations/003_cinematic_v2.sql)
   - [`supabase/migrations/004_auth_security_rls.sql`](supabase/migrations/004_auth_security_rls.sql)
2. Crea tu cuenta en **Supabase → Authentication → Users → Add user** con el correo definido en `ALLOWED_OWNER_EMAIL` y marca **Auto Confirm User**. *(Con registro público desactivado, nadie más puede crear cuenta ni iniciar sesión.)*

### 4. Variables de entorno (`.env.local` y Vercel)
Usa [`.env.example`](.env.example) como plantilla. La plataforma acepta tanto `NEXT_PUBLIC_SUPABASE_ANON_KEY` como el nombre moderno **`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`**:

```env
NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
# (o NEXT_PUBLIC_SUPABASE_ANON_KEY=...)
SUPABASE_SERVICE_ROLE_KEY=sb_secret_...
ALLOWED_OWNER_EMAIL=tu-correo@gmail.com
OAUTH_STATE_SECRET=cadena-aleatoria-larga-y-segura
```

> Nunca subas `.env.local` a Git ni expongas `SUPABASE_SERVICE_ROLE_KEY` u `OAUTH_STATE_SECRET`.

### 5. Ejecutar en local
```powershell
npm run dev
```
Abre `http://localhost:3000` (te redirigirá a `/login`).

---

## Flujo de producción de un video

### Vía Agent Skills (en Antigravity)
- `/crear-video "<tema>" short 9:16`
- `/corregir-video <slug>`

### Vía CLI (1 solo comando)
```powershell
# Genera voz, compila storyboard, valida, mezcla audio, sincroniza DB,
# renderiza MP4 + thumbnail, ejecuta QC 7 ejes y persiste el reporte:
node scripts/produce_video.mjs --slug mi-video --crf 22

# Añadir --sync-cloud para comprimir a 720p y subir a Supabase Storage (visible en Vercel):
node scripts/produce_video.mjs --slug mi-video --crf 22 --sync-cloud
```

---

## Los 12 Agent Skills (`.agents/skills/`)

| Skill | Función |
| --- | --- |
| `crear-video` | Orquestador principal de punta a punta |
| `corregir-video` | Aplica notas pendientes de `review_notes` |
| `guionista-viral` | Guion con gancho `<3 s` y marcas `[PAUSA]`, `[BANNER]`, `[SFX]`, `[MUSICA]` |
| `director-visual` | Storyboard por actos, escala grande y ritmo `2–3 s` |
| `disenador-escenas` | Selección de mundos 3D, fondos DOF y props |
| `personajes` | Rig articulado, outfits, expresiones y poses |
| `subtitulos-y-banners` | Banners cortos y subtítulos de alto contraste |
| `audio-y-sonido` | Narración, música por mood, SFX y ducking |
| `camara-y-transiciones` | Push-in, zooms, cortes secos y flashes |
| `validacion-qc` | Validación pre-render y QC real de 7 ejes |
| `publicar` | Paquete de títulos, descripciones, hashtags y miniatura |
| `analizar` | Registro de métricas reales sin datos inventados |

---

## Verificación y pruebas

```powershell
npx tsc --noEmit   # Comprobación estricta de TypeScript
npm test           # 27 pruebas unitarias y de seguridad
npm run build      # Build de producción Next.js 16 (Turbopack)
```
