---
name: retention-reviewer
description: Auditoría de retención pre-publicación en solo lectura que evalúa 12 señales (hook <3s, ritmo, repetición, subtítulos, cierre, audio) y entrega correcciones con timestamps MM:SS sin inventar métricas reales.
---

# Skill: `retention-reviewer` (IAVideo Platform 4.0)

> Inspiración conceptual: `retention-oracle` de `Felo-Inc/agent-video-skills` (MIT) y `revisor-video.md` de `askitar/claude-skills` (MIT).

## Entradas
- `scenes.json`, `timestamps.json`, `script.txt`, `audio_report.json`, `qc_report.json`, `format`.

## Salidas
- `public/proyectos/<slug>/retention_report.json` (`estimatedScore`, `isEstimate: true`, `provenance: "heuristic_model_estimate"`, `observations[]` ordenadas por severidad con `timestamp: "MM:SS"`).

## Reglas de Honestidad
- **PROHIBIDO** presentar `estimatedScore` como retención real de audiencia. Siempre etiquetarlo como **estimación heurística pre-publicación**.
- **Un score sin lista de correcciones con timestamps es una revisión incompleta.**

## Señales Evaluadas
1. Fuerza y claridad del hook (`00:00–00:03`).
2. Presencia de movimiento en el primer frame.
3. Cambios visuales y duración máxima de escenas según perfil (`short` / `story` / `documentary`).
4. Repetición consecutiva de fondos o composiciones.
5. Densidad verbal (palabras/segundo).
6. Posición de subtítulos y posibles solapamientos con sujeto/banner.
7. Silencios accidentales o pausas excesivas.
8. Presencia de música/ambiente/SFX y ducking.
9. Calidad del cierre y CTA natural.
10. Consistencia visual de personaje y vestuario.
11. Ortografía española de subtítulos y banners.
12. Presencia y legibilidad de portada.

## Checklist
- [ ] Cada hallazgo incluye `MM:SS`, severidad (`high`/`medium`/`low`) y acción sugerida concreta.
- [ ] Hallazgos `high` corregidos antes de aprobar publicación.
