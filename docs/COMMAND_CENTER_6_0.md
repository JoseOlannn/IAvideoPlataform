# Multi-Format Video Command Center 6.0

Referencia oficial de comandos, duraciones personalizadas, estilos visuales independientes y workflows adaptativos de **IAVideo Platform**.

> **Costo \$0:** toda la resolución de comandos, guiones, voz, gráficos, portadas y renderizado opera localmente con **Antigravity + Remotion + Python `edge-tts` + FFmpeg**. Vercel solo actúa como consola remota (`/crear`).

---

## 1. Los 13 Tipos de Video (+ `auto`)

| Comando (`--type`) | Duración por defecto | Rango | Formato | Estilo visual base | Workflow / Notas |
| --- | --- | --- | --- | --- | --- |
| `short` | 75 s | 60–90 s | `9:16` | `motion-graphics` | Brief → Hook → Guion → Storyboard → Render → QC |
| `short-extendido` | 120 s | 90–180 s | `9:16` | `2.5d-animation` | Mayor desarrollo en formato vertical, render segmentado |
| `story` | 240 s | 3–5 m | `9:16` | `storytime-cartoon` | Personajes, escenarios, actuaciones, diálogos, actos |
| `story-long` | 600 s | 8–12 m | `9:16` | `storytime-cartoon` | Secuencias largas, continuidad, render por segmentos |
| `documentary` | 420 s | 5–10 m | `16:9` | `realistic-documentary` | Investigación, fuentes, B-roll, gráficos, recreaciones |
| `documentary-long` | 900 s | 10–20 m | `16:9` | `3d-animation` | Capítulos, fuentes y profundidad documental |
| `educational` | 300 s | 3–8 m | `16:9` | `educational-illustration` | Objetivos, estructura didáctica, diagramas |
| `explainer` | 120 s | 1–5 m | `9:16` | `motion-graphics` | Concepto clave, diagramas, animación clara |
| `cinematic` | 150 s | 1–5 m | `16:9` | `3d-animation` | Fotografía, iluminación, cámara dinámica, color |
| `mystery` | 300 s | 3–10 m | `9:16` | `2.5d-animation` | Suspenso, atmósfera oscura, pistas y revelación |
| `facts` | 90 s | 1–3 m | `9:16` | `motion-graphics` | Datos verificados, ritmo ágil |
| `news` | 120 s | 1–5 m | `9:16` | `minimalist` | **Fuentes verificables**, fecha, hechos vs opiniones |
| `podcast` | 300 s | Configurable | `16:9` | `minimalist` | Multi-voz + visualizador de ondas animado |
| `auto` | Calculada | — | Auto | Auto | Deduce tipo, estilo, formato y portada desde el tema o prompt |

---

## 2. Los 14 Estilos Visuales Independientes (`--style`)

`storytime-cartoon`, `2d-animation`, `2.5d-animation`, `3d-animation` (alias: `cinematic-3d`), `cinematic-cartoon`, `semi-realistic`, `realistic-documentary`, `motion-graphics`, `whiteboard-animation`, `anime-inspired-original`, `comic-animation`, `educational-illustration`, `minimalist`, `mixed-media`.

Todos son combinables libremente con cualquier tipo de video y formato (`9:16`, `16:9`, `1:1`, `custom`).

---

## 3. Ejemplos de Comandos Combinados

```bash
# Modo natural (CLI)
node scripts/create_video_command.mjs --prompt "Quiero una historia animada de 10 minutos sobre un misterio en un hospital, con personajes caricaturescos, narrador y subtítulos amarillos"

# Combinación explícita
node scripts/create_video_command.mjs --topic "Una familia descubre un secreto" --type story --duration 10m --style storytime-cartoon --aspect 9:16

# Documental horizontal 3D
node scripts/create_video_command.mjs --topic "El origen del universo" --type documentary --duration 15m --style cinematic-3d --aspect 16:9

# Educativo motion graphics
node scripts/create_video_command.mjs --topic "La inteligencia artificial explicada" --type educational --duration 6m --style motion-graphics --aspect 16:9
```

---

## 4. Interfaz Web `/crear`
Disponible en el menú principal (**Crear video**):
- **Modo rápido:** solo tema + tipo de contenido, o descripción en lenguaje natural.
- **Modo avanzado:** 13 tipos + `auto`, duración personalizada, 14 estilos visuales, formato (`9:16` / `16:9` / `1:1`), 7 presets de distribución, idioma, voz/multi-voz, 7 presets de subtítulos, generación de 3 portadas y CRF.
- Vista previa en vivo con cálculo de palabras, escenas, segmentos, skills activados y comando equivalente.
- Persiste `metadata_json.video_config` y `metadata_json.config_history[]` sin perder versiones previas.
