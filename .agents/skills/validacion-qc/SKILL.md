---
name: validacion-qc
description: QC profesional de 12 dimensiones (integridad, res/FPS, audio, subtítulos, sync, movimiento, composición, consistencia, ritmo, continuidad, portada, retención estimada) + inspección visual obligatoria.
---

# Skill: `validacion-qc` (IAVideo Platform 4.0)

## Ciclo Obligatorio
`RENDER → INSPECT → IDENTIFY ISSUES → FIX → RENDER AGAIN → VERIFY`

Un `PASS` técnico de FFmpeg **NO** equivale a un video profesional.

## Gates Obligatorios
1. **Pre-render (`exit 0` obligatorio):**
   ```bash
   node scripts/validate_scenes.mjs --slug <slug> --strict-rhythm [--profile short|story|documentary]
   ```
2. **Post-render (12 dimensiones + `contact_sheet.png`):**
   ```bash
   python scripts/qc_video.py --slug <slug> --aspect-ratio <9:16|16:9|1:1> [--profile short|story|documentary]
   ```
   Evalúa los 7 ejes históricos (`scores`) más las **12 dimensiones (`dimensions12`)**:
   1. `integrity` (MP4 no vacío, decodificable)
   2. `resolution_fps` (dimensiones exactas + 30 fps)
   3. `audio` (stream AAC, volumen sano, música/ambiente/SFX, sin clipping)
   4. `subtitles` (palabras presentes, monotónicas, píxeles visibles)
   5. `sync` (duración video ≈ audio ±0.5 s)
   6. `motion` (sin cuadros congelados ni fotogramas negros)
   7. `composition` (contraste/exposición/luma, inspirado en `grade-critic`)
   8. `visual_consistency` (variación sin repetición excesiva)
   9. `rhythm` (cortes adaptativos por perfil)
   10. `continuity` (sin huecos temporales ni cambios no justificados)
   11. `thumbnail` (portada `thumbnail.png` presente, no negra y resolución válida)
   12. `retention_estimate` (score heurístico pre-publicación desde `retention_report.json`)
3. **Inspección visual humana/agente:** revisar `contact_sheet.png` y `thumbnails/var-*.png` con `read_file` antes de aprobar.
