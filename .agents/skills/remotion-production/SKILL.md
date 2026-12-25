---
name: remotion-production
description: Reglas de craft profesional para composiciones Remotion (easing no lineal, entradas multi-propiedad, 60/30/10, single-hero glow, tabular-nums, grano procedural y render segmentado con checkpoints).
---

# Skill: `remotion-production` (IAVideo Platform 4.0)

> Inspiración conceptual: `remotion-motion-graphics` de `haidrrrry/claude-remotion-skill` (MIT) y `animador-remotion.md` de `askitar/claude-skills` (MIT).

## Reglas No Negociables de Craft
1. **Cero interpolación lineal en entradas:** toda `interpolate()` usa `Easing.*` con `extrapolateLeft: "clamp"` y `extrapolateRight: "clamp"`. Toda entrada prefiere `spring()`.
2. **Entradas multi-propiedad:** animar 2–3 propiedades juntas (`opacity` + `translateY` + `scale`). Prohibidos fades planos solitarios.
3. **Sistema de color 60/30/10:** 60 % base, 30 % superficies secundarias, 10 % color héroe.
4. **Single-hero glow:** máximo **un** elemento con glow intenso por fotograma para guiar la mirada.
5. **Tipografía de datos:** contadores y cifras con `fontVariantNumeric: "tabular-nums"` y ancho suficiente para no saltar.
6. **Atmósfera sin ruido excesivo:** `film_grain`, `bloom` y `vignette` sutiles, motivados por la historia.
7. **Reutilización primero:** inspeccionar componentes existentes en `src/remotion/components/` antes de crear duplicados.
8. **Render sostenible:** videos `> 95 s` siempre con `scripts/render_long.mjs` (checkpoints SHA-256 + `--resume`).

## Checklist
- [ ] Sin interpolaciones lineales sin easing en animaciones de entrada/salida.
- [ ] Sin duplicar composiciones o motores existentes.
- [ ] `npx tsc --noEmit` y `npm test` pasan tras cada cambio.
