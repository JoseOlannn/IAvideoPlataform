# IAvideoPlataform — Estudio Audiovisual Autónomo ($0.00 en APIs)

Plataforma full-stack para producir, revisar, auditar con **QC bloqueante multi-capa** y preparar para distribución videos verticales (**`9:16` · `1080×1920` · `30 fps`**), horizontales (`16:9`) y cuadrados (`1:1`), combinando **dirección autónoma desde 1 prompt**, **personajes multi-especie diferenciados**, **mundos y objetos procedurales PBR**, **memoria creativa unificada persistente**, **sincronización sample-exacta voz↔subtítulos en PCM lineal** y **audio procedural BS.1770 (`-16 LUFS`)** — todo con **costo `$0.00` en APIs externas**.

- **Producción (Vercel):** https://iavideo-plataform.vercel.app/
- **Repositorio:** https://github.com/JoseOlannn/IAvideoPlataform
- **Auditoría maestra y viabilidad de hardware:** [docs/AUDIT_MAESTRA.md](docs/AUDIT_MAESTRA.md)
- **Informe ejecutivo de la Misión Maestra:** [INFORME_MISION_MAESTRA.md](INFORME_MISION_MAESTRA.md)
- **Contrato visual y audiovisual:** [STYLE.md](STYLE.md)
- **Informes históricos:** [INFORME_10_0_CREATIVE_UNIVERSE.md](INFORME_10_0_CREATIVE_UNIVERSE.md) · [docs/INFORME_6_0_STUDIO_ESTANDARIZADO.md](docs/INFORME_6_0_STUDIO_ESTANDARIZADO.md) · [docs/INFORME_5_0_CHARACTER_FORGE.md](docs/INFORME_5_0_CHARACTER_FORGE.md)

> **Nota honesta de procedencia:** el hardware local disponible tiene **`0 GB VRAM` dedicada** (CPU / ANGLE, `31.5 GB RAM`). La plataforma **NO** usa modelos neuronales de generación 3D ni de video en local; todo recurso visual proviene de **síntesis procedural PBR determinista en Three.js** (`LatheGeometry`, texturas `CanvasTexture`, exportador glTF 2.0 `.glb` puro en Node) y variación trazable de activos persistidos.

---

## Arquitectura actual

```mermaid
flowchart LR
  P["1 Prompt<br/>create_autonomous_video.mjs"] --> W["viralScriptWriter.mjs<br/>Guion 0–3 s + Open Loop"]
  W --> U["unifiedCreativeMemory.mjs<br/>SEARCH → REUSE → ADAPT → GENERATE → REGISTER → VALIDATE"]
  U --> V["generar_voz.py<br/>edge-tts + PCM sample-exacto"]
  V --> D["factory_pipeline.mjs<br/>Escenas, cámaras, vestuario, banners"]
  D --> A["audio_engine.py<br/>9 géneros, 4 actos, ducking -16 LUFS"]
  A --> R["Remotion + Three.js<br/>ModularActor3D / UniverseActor3D / UniversalBlueprint3D / ProceduralWorld3D"]
  R --> Q["QC bloqueante 4 capas + Universe QC + Retention QC<br/>(measured / heuristic / estimated / real)"]
  Q --> S["Panel Next.js 16 + Supabase DB/Storage"]
```

---

## Capacidades principales

1. **Producción autónoma desde 1 prompt (`scripts/create_autonomous_video.mjs`)**:
   - Infiriendo género, estilo artístico (`cinematic`, `realistic`, `stylized`, `anime`, `stop_motion`, `documentary`, `comic_3d`), voz española segura (`edge-tts`), guion viral `0–3 s` y soporte de secuelas con `--reuse-from <slug>`.
2. **Personajes multi-especie diferenciados (`ModularActor3D.tsx` + `UniverseActor3D.tsx`)**:
   - Separación explícita `body_plan` (`biped` vs `quadruped`): héroes `fantasy` bípedos usan `ModularActor3D` con capas/túnicas rúnicas, hombreras y botas; `creature` cuadrúpeda usa `UniverseActor3D` como dragón/grifo con alas de 2 segmentos y nervaduras translúcidas; `animal` no hereda alas; `robot` y `alien` poseen morfologías esculpidas propias.
   - Vestuarios 3D esculpidos por rol (`forged_brigandine`, `runic_cloak_tunic`, `expedition_night_cloak`, `explorer_jacket`, `ocean_dive_suit`, `artisan_apron`, `postal_uniform`, `trench_coat`, `lab_coat`, `shendyt`), nariz/orejas 3D y 9 siluetas de cabello.
3. **Mundos y objetos coherentes (`ProceduralWorld3D.tsx` + `UniversalBlueprint3D.tsx` + `UniverseObjects3D.tsx`)**:
   - 21 arquetipos de mundo (incl. `ocean`, `ancient_civilization`, `ruins`, `fantasy_realm`, `space_station`, `planet`, `castle`, `laboratory`, `village`, `city`, `forest`) con texturas de losas multitono, lajas erosionadas y placas metálicas.
   - Objetos diferenciados por época/estilo (compuerta sci-fi LED, rastrillo de castillo, arco rúnico, reactor toroidal de fusión, estantería de libros, pedestal con reliquia, terminal holográfico).
4. **Cámara y retención (`Stage3D.tsx` + `retentionDirector.mjs` + `TopBanner.tsx` + `AnimatedCaptions.tsx`)**:
   - Planos `establishing`, `extreme_wide`, `wide`, `medium`, `closeup`, `extreme_closeup`, `over_the_shoulder`, `low_angle`, `high_angle`, `dutch_angle` y `prop_focus`, con coreografía variada por escena/acto.
   - Banners editoriales en español natural acotados por género (prohibidos `DATO CLAVE`, fugas de aviación fuera de temas aéreos y `GIRO HISTÓRICO` fuera de `historia`) y subtítulos karaoke móviles en zona segura (`9:16`).
5. **Memoria creativa unificada (`src/lib/universe/unifiedCreativeMemory.mjs`)**:
   - Flujo `SEARCH → REUSE → ADAPT → GENERATE → REGISTER → VALIDATE` que integra `public/creative_universe/` (`universe_registry.json` + binarios `.glb` v2) y `assets/library/` (`catalog.json` + `blueprint.json` + `preview.png`).
6. **Sincronización sample-exacta y audio (`scripts/generar_voz.py` + `scripts/audio_engine.py`)**:
   - Remapeo por sample en PCM lineal y compensación VAD de `encoder_delay` (derivas medidas de `0–15 ms` en los videos auditados).
   - Música evolutiva en 4 actos, Foley estéreo sincronizado y masterización BS.1770 (`-16 LUFS`, `0` clipping).
7. **QC honesto con separación de 4 niveles de métricas**:
   - `measuredMetrics` (FFprobe, WAV VAD, pHash, bordes).
   - `heuristicMetrics` (diversidad estructural, reglas narrativas y morfológicas).
   - `estimatedMetrics` (`isEstimate: true`, estimación local, **no** audiencia real).
   - `realPlatformMetrics` (`null` mientras no haya analítica real conectada).
   - Incluye **149 pruebas unitarias** (`node --test tests/unit/*.test.mjs`).

---

## Comandos principales

```powershell
# Verificación técnica completa
npx tsc --noEmit
npm test
npm run build

# Producción autónoma desde 1 prompt ($0.00 local)
node scripts/create_autonomous_video.mjs --prompt "El faro abandonado que volvió a encender su luz sin nadie adentro" --slug mi-faro --gl angle --crf 24 --concurrency 2

# Secuela reutilizando personaje (UUID/identityHash) y mundo persistido
node scripts/create_autonomous_video.mjs --prompt "Regreso nocturno bajo tormenta..." --slug mi-secuela --reuse-from mi-faro --gl angle --crf 24 --concurrency 2

# Auditoría visual y comparativa antes/después
python scripts/build_master_visual_audit.py
```

---

## Stack técnico

| Capa | Tecnología |
| --- | --- |
| Frontend & API | Next.js `16.5.3` (App Router + Turbopack), React `19.3.1`, TypeScript strict, Tailwind CSS v4 |
| Motor de video | Remotion `4.0.551` (`remotion`, `@remotion/player`, `@remotion/cli`, `@remotion/three`) |
| Gráficos 3D | Three.js + React Three Fiber (`ModularActor3D`, `UniverseActor3D`, `UniversalBlueprint3D`, `ProceduralWorld3D`, `UniverseObjects3D`) |
| Base de datos / Auth / Storage | Supabase PostgreSQL + Supabase Auth (solo dueño) + Supabase Free Storage (`iavideo-media`) |
| Audio y QC local | Python `3.14` (`edge-tts`, `numpy`, `Pillow`) + FFmpeg / FFprobe empaquetado |
| Hosting | Vercel (HTTPS para panel y callbacks OAuth) |

---

## Seguridad y configuración

- Copia [`.env.example`](.env.example) a `.env.local` y define `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (o `ANON_KEY`), `SUPABASE_SERVICE_ROLE_KEY`, `ALLOWED_OWNER_EMAIL` y `OAUTH_STATE_SECRET`.
- Todas las APIs internas (incluida `/api/assets`) exigen `requireOwnerApiSession()`.
- Nunca subas `.env.local` ni `public/proyectos/*` a Git.
- Ejecuta las migraciones SQL en `supabase/migrations/` (hasta `008_reusable_asset_library.sql`) cuando autorices actualizar el Postgres remoto.
