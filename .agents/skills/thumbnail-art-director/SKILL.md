---
name: thumbnail-art-director
description: Diseña 3+ variantes distintas de portada profesional (1280x720, 1080x1920, 1080x1080) con 11 estilos visuales, zonas seguras, contraste y texto corto en español sin sobrescribir una portada elegida.
---

# Skill: `thumbnail-art-director` (Thumbnail & Cover Studio 4.0)

> Inspiración conceptual: `thumbnail-video` de `Felo-Inc/agent-video-skills` (MIT) — generar al menos 3 propuestas genuinamente distintas para comparación y A/B testing local.

## Entradas
- `slug`, `title`, `topic`, `script.txt`, `scenes.json`, `creative_brief.json`.

## Salidas
- `public/proyectos/<slug>/thumbnails/thumbnails.json`
- `public/proyectos/<slug>/thumbnails/var-1.png`, `var-2.png`, `var-3.png`
- `public/proyectos/<slug>/thumbnail.png` (copia de la variante activa/favorita).

## Herramientas Permitidas
- `node scripts/generate_thumbnails.mjs --slug <slug> [--format 1080x1920|1280x720|1080x1080]`
- `src/remotion/components/ThumbnailCover.tsx` (`ThumbnailYouTube`, `ThumbnailVertical`, `ThumbnailSquare`)
- Pestaña **Portadas** del Project Studio (`StudioThumbnailsTab.tsx`).

## Reglas de Composición
1. **3 variantes realmente distintas** en estilo, layout (`bold_left`, `center_hero`, `split_dramatic`), escena origen y ángulo de copy.
2. **Estilos disponibles (11):** `cinematic`, `mystery`, `science`, `documentary`, `educational`, `history`, `viral`, `minimalist`, `realistic`, `3d_illustration`, `editorial`.
3. **Texto corto en español:** titular **≤ 5 palabras** y kicker opcional **≤ 3 palabras**. Sin guiones largos, con signos `¿?` / `¡!` correctos.
4. **Contraste y zonas seguras:** respetar márgenes UI de YouTube (`1280×720`), Shorts/Reels/TikTok (`1080×1920`) e Instagram (`1080×1080`). Sujeto principal legible a tamaño miniatura móvil.
5. **No sobrescribir la elegida:** si existe `lockedFavoriteId`, prohibido reemplazarla sin confirmación explícita (`--force` o `confirmOverwrite: true`).

## Checklist
- [ ] Al menos 3 variantes renderizadas en PNG no vacío y verificadas visualmente con `read_file`.
- [ ] Texto legible, sin recortes y coherente con el gancho real del video.
- [ ] Portada seleccionada sincronizada a Supabase Storage (`POST /api/projects/[id]/thumbnails/sync`).
