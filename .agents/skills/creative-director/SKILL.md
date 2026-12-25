---
name: creative-director
description: Genera el creative_brief.json antes de escribir el guion: audiencia, objetivo, emoción, dirección artística por categoría y proporción inteligente de personaje, mundos 3D, B-roll, gráficos y pausas.
---

# Skill: `creative-director` (IAVideo Platform 4.0)

> Inspiración conceptual: `cinematic-shot-list` de `Felo-Inc/agent-video-skills` (MIT) — sustituir "sopa de adjetivos" por decisiones visuales físicas y medibles.

## Entradas
- `tema`, `formato` (`short` | `long` | `historia` | `documental`), `duración objetivo`, `categoría` (`science` | `mystery` | `documentary` | `history` | `educational` | `viral`).

## Salidas
- `public/proyectos/<slug>/creative_brief.json` (generado vía `src/lib/creative/brief.mjs` o refinado por el agente).

## Procedimiento
1. Define **audiencia, objetivo narrativo y emoción principal** (curiosidad, asombro, tensión, empatía).
2. Selecciona **dirección artística dominante** según categoría (prohibido repetir el mismo estilo en todos los videos):
   - `science` → `science_simulation` + `science_cool` + `neon_cyan`/`cinematic_glow`
   - `mystery` → `documentary_3d` + `noir_suspense` + `cinematic_glow`/`editorial_clean`
   - `documentary` → `documentary_3d` + `documentary_clean` + `editorial_clean`/`minimalist`
   - `history` / `educational` → `animated_storytelling` + `warm_story` + `editorial_clean`
   - `viral` → `motion_graphics` + `cinematic_teal_orange` + `viral_yellow`/`kinetic`
3. Decide **frase por frase** qué recurso visual aporta más información: personaje (`StickCharacter`), mundo 3D (`sim_*`), B-roll libre verificado (`NASA`/`Wikimedia`), gráfico animado (`counter`/`comparison`) o pausa dramática con silencio.
4. Escribe una **tesis visual en una sola oración verificable** y fija las **anclas de continuidad** (outfit, paleta, iluminación, clima).

## Checklist de Calidad
- [ ] `creative_brief.json` creado antes del guion.
- [ ] Cero "sopa de adjetivos" (cada decisión indica plano, acción, luz o dato).
- [ ] Proporción equilibrada entre narrativa, gráficos, mundos 3D y pausas.
- [ ] Identidad visual diferenciada acorde a la categoría.
