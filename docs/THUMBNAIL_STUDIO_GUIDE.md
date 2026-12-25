# Guía de Operación — Thumbnail & Cover Studio 4.0

**Costo:** \$0 (100 % local con Remotion `Still` + almacenamiento opcional en Supabase Free Storage).

---

## 1. Cómo generar 3 propuestas automáticas

### Desde terminal (CLI local)
```bash
node scripts/generate_thumbnails.mjs --slug <slug> --format 1080x1920 --category science
```
Formatos disponibles:
- `1080x1920` (`ThumbnailVertical` — Shorts / Reels / TikTok)
- `1280x720` (`ThumbnailYouTube` — YouTube horizontal)
- `1080x1080` (`ThumbnailSquare` — Instagram / Feed cuadrado)

Categorías soportadas: `science`, `mystery`, `documentary`, `history`, `educational`, `viral`.

Esto crea:
- `public/proyectos/<slug>/thumbnails/thumbnails.json`
- `public/proyectos/<slug>/thumbnails/var-1.png`, `var-2.png`, `var-3.png`
- `public/proyectos/<slug>/thumbnail.png` (copia de la variante activa/favorita).

### Desde la consola web
1. Abre un proyecto en `/proyecto/<id>`.
2. Entra a la pestaña **Portadas**.
3. Pulsa **Regenerar 3 propuestas** (si ya fijaste una favorita, pedirá confirmación antes de reemplazarla).

---

## 2. Cómo editar una portada
En la pestaña **Portadas**:
- Edita **Titular corto** (recomendado ≤ 5 palabras) y **Kicker** (≤ 3 palabras).
- Selecciona cualquiera de los **11 estilos**: `cinematic`, `mystery`, `science`, `documentary`, `educational`, `history`, `viral`, `minimalist`, `realistic`, `3d_illustration`, `editorial`.
- Ajusta **Layout** (`center_hero`, `bold_left`, `split_dramatic`), **Escena de fondo**, **Pos X / Pos Y / Escala**, **colores**, **personaje** y **logotipo**.
- Activa/desactiva **Zonas seguras** para comprobar que nada quede tapado por la UI de YouTube/TikTok/Reels.
- Puedes **subir una imagen propia** (`PNG`/`JPG`/`WEBP` ≤ 4 MB) o **duplicar** una variante.
- Pulsa **Guardar versión** y luego **Renderizar PNG local** (`localhost:3000`).

---

## 3. Cómo elegir favorita sin sobrescribir por accidente
- Pulsa **★ Fijar favorita**.
- Esto guarda `lockedFavoriteId` en `thumbnails.json` y en `projects.metadata_json.thumbnails`.
- Si después intentas regenerar o cambiar la favorita, el sistema devuelve **`409 Conflict`** y exige confirmación explícita (`confirmOverwrite: true` o `--force`).

---

## 4. Cómo sincronizar portadas a la nube sin tocar el MP4
- Pulsa **Sincronizar portada a nube** en la pestaña **Portadas**.
- Ejecuta `POST /api/projects/[id]/thumbnails/sync` (protegido con `requireOwnerApiSession()`).
- Sube **únicamente** los PNG de portadas a `iavideo-media/proyectos/<slug>/thumbnails/` y `thumbnail.png`, actualizando `projects.thumbnail_path` sin re-codificar ni duplicar `final.mp4`.
- Se refleja inmediatamente en el **Dashboard**, la **Biblioteca (`/biblioteca`)** y **Vercel**.

---

## 5. Tabla SQL opcional (RLS activo)
El estudio ya funciona de inmediato usando `projects.metadata_json.thumbnails`. Si deseas historial relacional adicional, aplica:
`supabase/migrations/20261225_thumbnail_studio.sql`
