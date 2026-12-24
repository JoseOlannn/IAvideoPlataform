# IAvideo Studio — Plataforma Local de Videos Stickman ($0 Extras)

Mini plataforma local para producir videos narrativos verticales (`9:16`, `1080×1920`, `30 fps`) estilo **stickman 2.5D** con subtítulos sincronizados palabra por palabra y **costo $0 en APIs externas**.

---

## Regla de costo $0

- **Sin APIs de pago**: no usa OpenAI, ElevenLabs, Anthropic, Remotion Lambda ni Gemini API de pago.
- **IA en Antigravity**: la generación de ideas, guiones, dirección de escenas y correcciones se ejecuta mediante Agent Skills en `.agents/skills/`.
- **Voz y sincronización local**: Python + `edge-tts` (extrae eventos `WordBoundary` para `timestamps.json`).
- **Renderizado local**: Remotion CLI ejecuta el render final en tu máquina (`public/proyectos/<slug>/final.mp4`).
- **Supabase (Plan Free)**: almacena únicamente texto, estados, notas de revisión y JSON de escenas. Todos los archivos pesados (`.mp3`, `.mp4`, `timestamps.json`) permanecen en local dentro de `public/proyectos/<slug>/`.

---

## Stack técnico

- **Frontend y plataforma**: Next.js `16.5.3` (App Router) + React `19.3.1` + TypeScript strict + Tailwind CSS `v4`
- **Motor de video**: Remotion `4.0.551` (`remotion`, `@remotion/player`, `@remotion/cli`, `@remotion/captions`)
- **Base de datos**: Supabase PostgreSQL (`@supabase/supabase-js`)
- **Voz y timestamps**: Python (`edge-tts` + `mutagen`)

---

## Estructura del proyecto

```text
.
├── .agents/skills/
│   ├── crear-video/SKILL.md       # Automatización /crear-video "<tema>" [short|long]
│   └── corregir-video/SKILL.md    # Automatización /corregir-video <slug>
├── public/proyectos/              # Assets pesados locales (ignorado en Git salvo .gitkeep)
│   └── <slug>/
│       ├── guion.txt
│       ├── audio.mp3
│       ├── timestamps.json
│       └── final.mp4
├── scripts/
│   ├── generar_voz.py             # Genera audio.mp3 + timestamps.json (WordBoundary)
│   └── db_helper.mjs              # Helper CLI para operar sobre Supabase desde los Skills
├── src/
│   ├── app/
│   │   ├── page.tsx               # Dashboard principal (Kanban / Pestañas)
│   │   ├── proyecto/[id]/page.tsx # Estudio con @remotion/player y editor de escenas
│   │   └── api/
│   │       ├── projects/[id]/     # GET/PATCH proyecto, escenas y notas
│   │       └── render/route.ts    # POST/GET renderizado local con Remotion CLI
│   ├── components/                # DashboardClient, ProjectStudio y statusConfig
│   ├── lib/
│   │   ├── projects.ts            # Consultas servidor y lectura local de timestamps
│   │   └── supabase/              # Clientes browser y server (service role)
│   ├── remotion/
│   │   ├── MainVideo.tsx          # Composición principal (cross-dissolve + audio)
│   │   ├── Root.tsx               # Registro de composición 1080x1920 @ 30fps
│   │   ├── demoProps.ts           # Props de demostración para Remotion Studio
│   │   └── components/            # StickCharacter, SceneEnvironment, TopBanner, SpeechBubble, AnimatedCaptions
│   └── types/video.ts             # Tipos TypeScript compartidos
├── supabase/schema.sql            # Tablas, índices, trigger, RLS y GRANTs service_role
├── STYLE.md                       # Guía de identidad visual y contrato JSON
├── requirements.txt               # Dependencias Python (edge-tts, mutagen)
└── .env.example                   # Plantilla de variables de entorno
```

---

## Instalación y configuración

### 1. Requisitos previos

- Node.js `>= 20` y `npm`
- Python `>= 3.10`
- Proyecto gratuito en [Supabase](https://supabase.com/dashboard)

### 2. Instalar dependencias

```powershell
npm install
python -m pip install -r requirements.txt
```

### 3. Configurar base de datos en Supabase

1. Abre el **SQL Editor** en tu proyecto de Supabase.
2. Pega y ejecuta el contenido completo de [`supabase/schema.sql`](supabase/schema.sql).
   - Crea las tablas `projects`, `scenes`, `review_notes` y `render_jobs`.
   - Configura índices, trigger `updated_at`, RLS y permisos `GRANT` explícitos para `service_role`.

### 4. Variables de entorno

Copia `.env.example` a `.env.local` y completa tus credenciales (nunca subas `.env.local` a Git):

```env
NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=tu-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=tu-supabase-service-role-key
```

---

## Uso

### Levantar la mini plataforma web

```powershell
npm run dev
```

Abre `http://localhost:3000`:

- **Dashboard (`/`)**: organiza tus proyectos en **Columnas (Kanban)** o **Pestañas** por estado (`borrador`, `en_revision`, `correccion`, `aprobado`, `renderizado`).
- **Estudio (`/proyecto/[id]`)**:
  - Reproductor en vivo con `@remotion/player`.
  - Pestañas **Guion**, **Escenas** (editor rápido de banner, globo, fondo, movimiento de cámara, tiempos y personajes) y **Notas de Revisión**.
  - Acciones **Enviar a Corrección**, **Aprobar** y **Renderizar MP4** (ejecuta Remotion CLI local y muestra el progreso desde `render_jobs`).

### Previsualizar componentes en Remotion Studio

```powershell
npm run remotion:studio
```

### Automatización con Agent Skills en Antigravity

- **Crear un video completo**:
  ```text
  /crear-video "<tema>" short
  /crear-video "<tema>" long
  ```
- **Aplicar notas pendientes de revisión**:
  ```text
  /corregir-video <slug>
  ```

---

## Scripts CLI

### `scripts/generar_voz.py`

Genera `audio.mp3` y `timestamps.json` en `public/proyectos/<slug>/`:

```powershell
python scripts/generar_voz.py --slug mi-video --text-file public/proyectos/mi-video/guion.txt --voice es-MX-JorgeNeural
```

### `scripts/db_helper.mjs`

```powershell
node scripts/db_helper.mjs help
node scripts/db_helper.mjs list-projects
node scripts/db_helper.mjs get-project --slug mi-video
node scripts/db_helper.mjs get-notes --slug mi-video --pending-only
```

---

## Identidad visual

Consulta [`STYLE.md`](STYLE.md) para ver zonas seguras (`1080×1920`), estilos del personaje stickman, tipografía y todos los valores válidos del contrato JSON (`background_id`, `camera_motion`, `expression`, `pose`, `outfit`, `accessory`).
