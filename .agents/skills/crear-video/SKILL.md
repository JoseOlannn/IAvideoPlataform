---
name: crear-video
description: Coordinador maestro IAvideo Platform 4.0 + Command Center 6.0 (COSTO $0): soporta 13 tipos, modo auto, lenguaje natural, duración personalizada, 14 estilos visuales, múltiples formatos, Thumbnail Studio y QC 12D.
---

# Skill Coordinador: `crear-video` (IAvideo Platform 4.0 + Command Center 6.0 · COSTO \$0)

## Comandos Soportados
```bash
/crear-video "<tema>" <short|short-extendido|story|story-long|documentary|documentary-long|educational|explainer|cinematic|mystery|facts|news|podcast|auto>
/crear-video "<tema>" --type story --duration 10m --style storytime-cartoon --aspect 9:16
/crear-video "<tema>" --type documentary --duration 12m --style cinematic-3d --aspect 16:9
```
También acepta **solicitudes en lenguaje natural** (ej. *"Quiero una historia animada de 10 minutos sobre un misterio en un hospital, con personajes caricaturescos, narrador y subtítulos amarillos"*).

Ver referencia completa de los 13 tipos, 14 estilos visuales y 7 presets de distribución en [`docs/COMMAND_CENTER_6_0.md`](../../../docs/COMMAND_CENTER_6_0.md).

## Flujo Completo (COSTO \$0)
1. **Resolver configuración estructurada:**
   ```bash
   node scripts/create_video_command.mjs --topic "<tema>" --type <tipo> --duration <dur> --style <estilo> --aspect <9:16|16:9|1:1>
   # o desde texto natural:
   node scripts/create_video_command.mjs --prompt "<solicitud natural>"
   ```
   Guarda `public/proyectos/<slug>/video_config.json` y `config_history.json`.
2. **Redactar `script.txt` y `storyboard.compact.json`** activando **solo** los skills listados en `video_config.activatedSkills`.
   - En `news` / `documentary` / `facts`: verificar datos y fuentes reales; prohibido inventar hechos o citas.
   - En `podcast`: usar marcas `[VOZ: es-MX-JorgeNeural]` / `[VOZ: es-MX-DaliaNeural]` (activa visualizador de audio).
3. **Ejecutar fábrica local:**
   ```bash
   node scripts/produce_video.mjs --slug <slug> [--segmented] [--sync-cloud]
   ```
   Produce voz, compilación, validación pre-render, mezcla multicapa, render (segmentado con checkpoints si `> 95 s`), 3 portadas en `thumbnails/`, `retention_report.json` (`isEstimate: true`), `qc_report.json` (12D) y `production_metrics.json`.
4. **Ciclo obligatorio:** `RENDER → INSPECT (read_file contact_sheet.png + thumbnails/) → FIX → RENDER AGAIN → VERIFY`.
5. Entrega `http://localhost:3000/proyecto/<id>` y `https://iavideo-plataform.vercel.app/proyecto/<id>`.
