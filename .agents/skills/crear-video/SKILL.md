---
name: crear-video
description: Fábrica autónoma IAvideo Studio 3.0 (COSTO $0, Modo Eco -80% tokens): genera videos verticales 9:16 con 1 guion + storyboard compacto, render Remotion, QC ffprobe y sync a Supabase Storage para Vercel.
---

# Skill Orquestador: `crear-video` (Sistema 3.0 · Modo Eco · COSTO $0)

## Uso
```
/crear-video "<tema>" [short|long|historia] [9:16|16:9|1:1]
```

## Flujo Rápido Modo Eco (~75–80 % menos tokens, misma calidad visual)

En lugar de escribir un `scenes.json` gigante a mano (miles de tokens) ni correr 8 turnos separados, la IA solo escribe **2 archivos pequeños**:

1. **`public/proyectos/<slug>/script.txt`** (siguiendo [`guionista-viral`](../guionista-viral/SKILL.md)):
   - Gancho `< 3 s`, frases cortas, cierre con pregunta, marcas `[PAUSA]`, `[BANNER]`, `[SFX]`, `[MUSICA]`.
2. **`public/proyectos/<slug>/storyboard.compact.json`** (~30–40 líneas):
   ```json
   {
     "slug": "<slug>",
     "title": "<título>",
     "topic": "<resumen>",
     "mood": "tension",
     "format": "short",
     "aspect_ratio": "9:16",
     "protagonist": { "id": "narrador", "outfit": "casual", "accessory": "glasses", "age_stage": "adult", "hair_style": "short" },
     "beats": [
       { "bg": "espacio", "expr": "shocked", "pose": "hands_up", "banner": "1,670 KM/H", "bStyle": "alert", "sfx": "frenazo", "props": ["reloj@80,32:pulse"] },
       { "bg": "ciudad", "expr": "scared", "weight": 2, "props": ["autos@72,74:enter_right", "avion@70,32:float"] }
     ]
   }
   ```
   El compilador [`scripts/compile_storyboard.mjs`](../../../scripts/compile_storyboard.mjs) expande automáticamente cámara, shot, transiciones, rig consistente `scale >= 1.08`, clamping de props en zona segura y auto-división de beats `> 4.3 s`.
3. **Un solo comando ejecuta TODO** (voz → compilación → validación estricta → audio → Supabase → render → QC → subida a Supabase Storage para Vercel):
   ```bash
   node scripts/produce_video.mjs --slug <slug> --sync-cloud
   ```
4. **Inspección visual**: revisa `public/proyectos/<slug>/contact_sheet.png` con `read_file` y entrega el enlace del estudio (`http://localhost:3000/proyecto/<id>` y `https://iavideo-plataform.vercel.app/proyecto/<id>`).

## Checklist Final
- [ ] `script.txt` con gancho `< 3 s` y marcas `[PAUSA]`/`[BANNER]`/`[SFX]`/`[MUSICA]`.
- [ ] `storyboard.compact.json` solo con claves del catálogo cerrado de [`STYLE.md`](../../../STYLE.md) v3.0.
- [ ] `produce_video.mjs --sync-cloud` termina con `exit 0` (`qc_report.json` → `passed: true`, MP4 comprimido subido a Supabase Storage `iavideo-media`).
- [ ] `contact_sheet.png` inspeccionado visualmente.
