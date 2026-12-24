---
name: publicar
description: Genera el paquete de publicación por plataforma (TikTok, YouTube Shorts, Facebook/Instagram Reels) con miniatura still de Remotion, copy y hashtags, bajo autorización explícita del dueño.
---

# Skill: `publicar`

## Entradas
- Proyecto aprobado y renderizado (`public/proyectos/<slug>/final.mp4` + `qc_report.json` con `passed: true`).
- `metadata_json`, `script.txt` y `timestamps.json`.

## Salidas
- `public/proyectos/<slug>/thumbnail.png` (still real de Remotion).
- `public/proyectos/<slug>/publishing_package.json` (título, descripción, hashtags, texto de portada para **TikTok**, **YouTube Shorts**, **Facebook Reels** e **Instagram Reels**).

## Procedimiento
1. **Verifica QC previo**: no generes paquete si `qc_report.json` no marca `passed: true`.
2. **Genera miniatura y paquete** desde el pipeline o el endpoint `/api/projects/[id]/package`:
   ```bash
   node scripts/pipeline_runner.mjs run --slug <slug> --from package
   ```
   (o `npx remotion still src/remotion/index.ts MainVideo public/proyectos/<slug>/thumbnail.png --frame 30 --props public/proyectos/<slug>/_render_props.json`).
3. **Copy adaptado por plataforma**:
   - **TikTok**: título gancho corto + descripción directa + 5 hashtags relevantes.
   - **YouTube Shorts**: título SEO (≤ 70 caracteres) + resumen + `#Shorts` y etiquetas.
   - **Instagram / Facebook Reels**: gancho + llamado a comentar + hashtags limpios.
   - **Texto de portada**: 3–5 palabras de alto contraste.
4. **Modo manual asistido primero**: copia y pega desde la pestaña **Paquete** del estudio (`/proyecto/[id]`).
5. **Seguridad y OAuth oficial**: prohibida toda automatización no oficial o scraping. Cualquier publicación automática vía API oficial (YouTube Data API, TikTok Content Posting API, Meta Graph API) requiere credenciales configuradas y **autorización explícita del usuario**.

## Checklist de calidad
- [ ] ¿Existe `thumbnail.png` nítida (still real de Remotion)?
- [ ] ¿`publishing_package.json` cubre TikTok, YouTube Shorts, Facebook e Instagram Reels?
- [ ] ¿No se publicó nada sin autorización explícita del dueño?
