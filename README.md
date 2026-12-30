# IAvideoPlataform — Estudio Audiovisual Local ($0.00 en APIs externas)

Plataforma full-stack para planificar, producir, auditar con **QC bloqueante** y preparar para publicación manual videos verticales (**`9:16` · `1080×1920` · `30 fps`**), horizontales (`16:9`) y cuadrados (`1:1`).

- **Repositorio:** https://github.com/JoseOlannn/IAvideoPlataform
- **Panel web (Vercel):** https://iavideo-plataform.vercel.app/
- **Auditoría consolidada post-push (`c7d34a2`):** [docs/INFORME_CONSOLIDACION_POST_PUSH.md](docs/INFORME_CONSOLIDACION_POST_PUSH.md)
- **Auditorías por motor:** [docs/AUDITORIA_TALLER_3D.md](docs/AUDITORIA_TALLER_3D.md) · [docs/AUDITORIA_KIT_ILLUSTRATED_25D.md](docs/AUDITORIA_KIT_ILLUSTRATED_25D.md) · [docs/AUDIT_MAESTRA.md](docs/AUDIT_MAESTRA.md)
- **Prueba real Agente Canal:** [docs/PRUEBA_AGENTE_CANAL_FRICCION.md](docs/PRUEBA_AGENTE_CANAL_FRICCION.md)
- **Contrato visual:** [STYLE.md](STYLE.md)

> **Transparencia de procedencia (cero humo):** IAvideoPlataform **NO** ejecuta modelos neuronales generativos de video ni de 3D en local (`0 GB VRAM` dedicada). Todo recurso visual se construye mediante **síntesis procedural determinista** (Three.js, SVG/Canvas, PBR procedural en CPU), **composición de assets persistidos** y **variaciones deterministas** a partir de guiones y marcas de tiempo reales.

---

## Arquitectura actual (5 carriles + Agente Canal)

```mermaid
flowchart LR
  AC["Agente Canal (/agente-canal)<br/>5 pasos: Ideas · 5 Ganchos · Portada · Cortes · CSV"] --> FP["factory_pipeline.mjs<br/>Guion viral + edge-tts PCM + Audio BS.1770"]
  FP --> R{"visualStyleRouter.mjs"}
  R --> C3["clean_3d<br/>Stage3D + 6-Layer Cinematic"]
  R --> I25["illustrated_25d<br/>IllustratedCinema25D (parallax)"]
  R --> P3["progressive_3d<br/>ProgressiveScene3D (7 etapas)"]
  R --> IC["illustrated_25d_cards<br/>Illustrated25DPack (contornos tinta)"]
  R --> M3["motion_3d_studio<br/>taller-3d / hacer.py -> OffthreadVideo"]
  C3 & I25 & P3 & IC & M3 --> RM["Remotion 4.0.551<br/>TopBanner + AnimatedCaptions + audio_mix.mp3"]
  RM --> QC["QC multi-capa<br/>Video · Audio · Animación · NV · Retención"]
```

### Carriles de renderizado integrados

| Carril | Archivo principal | Cuándo se usa |
| --- | --- | --- |
| `clean_3d` | `src/remotion/three/Stage3D.tsx` + `src/remotion/cinematic/*` | Ciencia, historia, explicativos, rutas y sujetos 3D con pila cinematográfica de 6 capas |
| `illustrated_25d` | `src/remotion/IllustratedCinema25D.tsx` | Fantasía, emocional, misterio y biografías con 5 capas de paralaje SVG/Canvas |
| `progressive_3d` | `src/remotion/three/ProgressiveScene3D.tsx` | Formato educativo de 7 etapas acumulativas con `sceneIdentityHash` |
| `illustrated_25d_cards` | `src/remotion/stylePacks/Illustrated25DPack.tsx` | Historias cortas estilo tarjetas pintadas 2.5D (contornos `#241726`, 9 roles, 13 expresiones) |
| `motion_3d_studio` | `scripts/motion3dBridge.mjs` + `src/lib/motion3d/motion3dDirector.mjs` | Arquetipos `taller-3d` (requiere kit local ignorado en `assets/kits/taller-3d/`) |

### Módulo «Agente Canal» (`/agente-canal`)

Flujo propio de 5 pasos (**$0.00**, sin scraping automático, sin APIs pagadas, publicación manual/autorizada):
1. **Ideas ganadoras:** entrada manual de 5–10 links/títulos (`stickman`, `que_pasaria_si`, `misterio`, `dato_animal`).
2. **Guion con 5 ganchos:** 5 ganchos de ~2 s + guion de `45–90 s` (clamp estricto `<= 179 s` / `2:59`) con cierre que pide follow prometiendo el video de mañana + botón **exportar a proyecto local**.
3. **Título + miniatura:** 3 títulos con número grande + texto `<= 3` palabras + vista previa vertical `9:16`.
4. **Dónde cortar:** pausas `> 0.4 s`, frases largas y escenas estáticas/largas con segundo exacto (`timestamps.json` + `scenes.json`).
5. **Retención CSV:** carga/pegado de CSV de YouTube Studio cruzado con el guion por segundo y 3 arreglos concretos (`dataSource: "user_csv"`).

Persistencia en Supabase (`supabase/migrations/009_channel_agent.sql`) con fallback local transparente (`public/proyectos/<slug>/channel_agent_state.json`) si la migración remota aún no está aplicada.

---

## Instalación y ejecución (Windows y Fedora Linux · 8 GB RAM CPU-only)

```bash
# 1. Dependencias Node
npm install

# 2. Dependencias Python locales (Linux/Fedora: python3 -m pip install ...)
pip install edge-tts numpy pillow

# 3. Variables de entorno (copiar plantilla, nunca subir .env.local)
cp .env.example .env.local

# 4. Desarrollo web y verificación
npm run dev
npm run typecheck
npm test
npm run build
```

**Producción local de videos (`$0.00`):**

```bash
# Pipeline estándar (auto-selecciona python3 en Linux/macOS y concurrency=1 en <=10 GB RAM)
node scripts/factory_pipeline.mjs --slug mi-video --clean --gl swiftshader --crf 24

# En equipos con >10 GB RAM o Windows ANGLE
node scripts/factory_pipeline.mjs --slug mi-video --clean --gl angle --crf 24 --concurrency 2

# Reanudar desde render sin regenerar voz ni sobrescribir scenes.json parchado
node scripts/factory_pipeline.mjs --slug mi-video --resume-from render

# Retoque puntual de escena V1 -> V2 (ej. illustrated_25d_cards)
node scripts/patch_scene.mjs --slug mi-video --at 8.5 --note "ajustar encuadre" --set-cam-z 5.3
```

---

## Stack técnico

| Capa | Tecnología |
| --- | --- |
| Frontend & API | Next.js `16.5.3` (App Router + Turbopack), React `19.3.1`, TypeScript `5.8.2`, Tailwind CSS `4.1` |
| Render de video | Remotion `4.0.551` (`remotion`, `@remotion/cli`, `@remotion/player`, `@remotion/three`) |
| Gráficos 3D / 2.5D | Three.js `0.188`, React Three Fiber `9.8.2`, SVG/Canvas procedural, `taller-3d` opcional (Three.js r170 local) |
| Base de datos / Auth / Storage | Supabase PostgreSQL + Supabase Auth (solo dueño) + Storage (`iavideo-media`) |
| Audio y QC local | Python `3` (`edge-tts`, `numpy`, `Pillow`) + FFmpeg/FFprobe empaquetado por Remotion |
| Pruebas | **180 pruebas unitarias** (`node --test tests/unit/*.test.mjs`) |

---

## Migraciones SQL (`supabase/migrations/`)

- `002_content_factory.sql` — Ideas, costos, analítica y publicación.
- `003_cinematic_v2.sql` — Campos cinematográficos v2.
- `004_auth_security_rls.sql` — Endurecimiento RLS (acceso solo `service_role`).
- `005_storytelling_engine_p0.sql` — Storytelling y memoria.
- `006_cinematic_7_0_scene_contract.sql` (+ rollback) — Contrato de 22 cámaras y `scene_metadata_json`.
- `007_animation_8_0_transitions.sql` (+ rollback) — Transiciones v8.0.
- `008_reusable_asset_library.sql` — Catálogo de assets reutilizables.
- `009_channel_agent.sql` — Tablas `channel_agent_step_results` y `channel_agent_winning_ideas` (RLS `service_role`).
- `20261225_platform_4_0_constraints.sql`, `20261225_thumbnail_studio.sql`.

---

## Inventario de skills (`.agents/skills/` — 17 skills)

`analizar` · `audio-y-sonido` · `camara-y-transiciones` · `corregir-video` · `crear-video` · `creative-director` · `director-visual` · `disenador-escenas` · `guionista-viral` · `motion-3d` (guías ligeras; runtime aislado en `assets/kits/taller-3d/`) · `personajes` · `publicar` · `remotion-production` · `retention-reviewer` · `subtitulos-y-banners` · `thumbnail-art-director` · `validacion-qc`.

---

## Seguridad

- Todas las APIs internas (incluidas `/api/assets`, `/api/channel-agent`, `/api/ideas`, `/api/analytics`, `/api/render`) exigen `requireOwnerApiSession()`; solo quedan abiertos login/logout/session y los callbacks OAuth firmados por CSRF state.
- Secrets únicamente en `.env.local` y Vercel. Nunca subir `.env*`, `public/proyectos/*`, `assets/kits/`, `taller-3d.zip`, `**/previa.mp4` ni `.venv/`.
