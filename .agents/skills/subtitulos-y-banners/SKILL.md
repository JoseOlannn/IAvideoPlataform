---
name: subtitulos-y-banners
description: Configura banners/tarjetas gigantes (90% ancho), 7 presets de subtítulos (viral_yellow, cinematic_glow, neon_cyan, editorial_clean, minimalist, podcast, kinetic) y chequeo ortográfico en español.
---

# Skill: `subtitulos-y-banners` (IAVideo Platform 4.0)

## 7 Presets de Subtítulos
- `viral_yellow`: píldora amarilla de alto contraste para Shorts/TikTok.
- `cinematic_glow`: brillo cinematográfico sutil para historias y ciencia épica.
- `neon_cyan`: estética tecnológica / física / IA.
- `editorial_clean`: fondo oscuro limpio tipo documental editorial.
- `minimalist`: tipografía blanca fina con sombra suave, cero caja saturada.
- `podcast`: bloques limpios centrados de alta legibilidad con acento cálido.
- `kinetic`: escala y entrada elástica por palabra para ganchos de impacto.

## Reglas Obligatorias
1. **Nunca partir palabras largas:** usar `whiteSpace: "nowrap"`, `wordBreak: "keep-all"` y ajuste automático de tamaño para palabras `>= 11` caracteres.
2. **Banners gigantes (`90 %` de ancho, máximo 6 palabras)** con entrada `spring`.
3. **Tarjetas de datos (`90 %` de ancho, máximo 2 datos)** con `tabular-nums`.
4. **Ortografía en español:** validar signos `¿?` / `¡!` abiertos, sin dobles espacios ni guiones largos (`—`) en pantalla (`src/lib/validation/orthography.mjs`).
5. **Safe areas por formato:** `9:16`, `16:9` y `1:1` sin tapar el rostro del personaje.
