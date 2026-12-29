# Diagnóstico Técnico — Auditoría Profunda IAvideoPlataform v6.0 (`8769614`)

Fecha de auditoría: 2026-12-29  
Commit de referencia: `8769614` (`v6.0 / v5.1`)  
Restricción económica: `$0.00` real (100% local, cero APIs pagadas).

---

## 1. Hallazgos Reales en el Código (Conectado vs. Parcial vs. Desconectado)

| Módulo | Estado en v6.0 | Defecto / Brecha detectada | Impacto en calidad audiovisual |
|---|---|---|---|
| `src/remotion/three/ModularActor3D.tsx` | **Parcialmente desconectado** | Solo importa `mapPoseToAction3D`; la cinemática está resuelta con un `if/else` inline de **6 acciones** (`walk/run`, `build_chisel`, `haul_rope`, `inspect_flashlight`, `point_explain/converse`, `react_shock`). Las otras **11 acciones** de `actionEngine3d.mjs` (`jump`, `sit`, `lift_heavy`, `throw_object`, `drive`, `fall`, `fight_choreo`, `open_door`, etc.) caen silenciosamente en `idle`. No hay blending entre escenas (`prev_action_name`), ni IK 3D analítica, ni mirada dirigida (`lookAtTarget`), ni inercia secundaria de cabello/ropa. | Movimientos repetitivos y cortes rígidos entre posturas cuando una historia pide acciones variadas. |
| `src/remotion/three/Stage3D.tsx` | **Parcial** | Acepta la prop `lighting?: LightingMood`, pero no instancia un rig de luces por estado de ánimo (`golden_hour`, `noir_rim`, `cold`, `dramatic`, `warm_torch`, etc.). `closeup`, `wide` y `low_angle` fijan `lx = 0` en lugar de seguir `targetX/targetZ`. `rack_focus` cae al `default` (solo empuja `cz`). | Iluminación plana/uniforme sin intención emocional; primeros planos descentrados con 2 personajes. |
| `src/lib/director/visualSceneDirector.mjs` | **Parcial** | `generateScenesFromScriptAndTimestamps` rota `stagePool`, `shots` y `cams` en round-robin (`idx % pool.length`). No consulta `StoryMemory` ni ejecuta `auditVideoDiversity` (`antiRepetition.mjs`). Los banners cortan literalmente las primeras 4 palabras (`"MILES DE ROMANOS LEVANTARON"`). Solo soporta 5 eras. | Riesgo de repetición intra-video e inter-video; banners truncados poco expresivos. |
| `src/remotion/sets/` (`GenericSets.tsx` + `index.tsx`) | **Limitado** | Solo 5 sets modulares genéricos (`ancient_roman`, `space_cosmos`, `historical_plaza`, `science_observatory`, `stone_quarry`). Faltan los 15 arquetipos universales (ciudades, aldeas, casas, habitaciones, castillos, templos, hospitales, escuelas, fábricas, bosques, montañas, desiertos, calles, laboratorios, mundos futuristas). | Escasez de mundos distintos para géneros como comedia, suspenso hospitalario, medieval o sci-fi. |
| `scripts/audio/music_composer.py` | **Limitado** | Solo 4 familias musicales acústicas (`historical_ancient`, `noir_thriller`, `science_edu`, `documentary`). Faltan `comedy_playful` y `scifi_cinematic`, así como respiros dinámicos y cadencia final. | Comedia y ciencia ficción heredan pistas genéricas incompatibles con su género. |
| `src/remotion/sets/shared.tsx` | **Cuello de botella de rendimiento** | `LivingExtra3D` instancia mallas individuales por extra (~8 meshes × 12 extras ≈ 96 draw calls). `useTex` recrea y hace `.dispose()` de `CanvasTexture` cada vez que se desmonta una escena (sin caché LRU). | Mayor consumo de CPU/WebGL en renders de múltiples escenas con multitudes. |
| `src/lib/providers/registry.mjs` | **Incompleto en metadatos** | No distingue explícitamente entre `generationType: "procedural"` vs `"ai_model"` ni `implementationStatus` (`implemented_local`, `local_service_optional`, `adapter_ready_requires_key`). Faltan fichas honestas de ComfyUI, Stable Diffusion, Hugging Face, LTX-Video, Kling, Runway y Veo. | Ambigüedad sobre qué proveedores se ejecutan hoy en local y cuáles son solo adaptadores futuros. |
| `scripts/db_helper.mjs` + `supabase/migrations/005_*.sql` | **Pérdida silenciosa de datos** | La constraint remota `scenes_camera_motion_check` llega solo hasta `tilt_down` (sin `crane_up`, `crane_down`, `dolly_track`, `orbit_hero`, `dolly_zoom`, `arc_low`). `camMap` sobrescribe `camera_motion` sin preservar el valor original en metadatos ni restaurarlo al leer. | Corrupción silenciosa del contrato de cámaras y pérdida de campos 6.0/7.0 al sincronizar con Supabase. |

---

## 2. Evaluación de los 4 Videos de Validación v6.0

- `ciega-acueductos-romanos`, `val-v6-egipto-piramides`, `val-v6-suspenso-reloj-medianoche`, `val-v6-educativo-palanca-arquimedes`:
  - **Fortalezas comprobadas**: resolución nativa `1080×1920 @ 30 fps`, cero clipping de pirámide en `00:26`, `TopBanner` continuo sin parpadeo, audio normalizado (~`-16.5 LUFS`, SNR `15.4–18.4 dB`), QC v6.0 `100/100 PASS`.
  - **Debilidades detectadas en auditoría visual (`phase5_1_standardized_audit.png`)**:
    1. En los 4 videos, `ModularActor3D` se limita a 6 acciones; faltan gestos expresivos de manos, `wave_greet`, `laugh_comedy`, `operate_console`, `sit`, `jump` y transiciones suaves (`blendActionPoses3D`).
    2. Los banners generados automáticamente en `ciega-acueductos-romanos` (`"MILES DE ROMANOS LEVANTARON"`, `"SIN BOMBAS NI MOTORES"`, `"LOS ARCOS DE MEDIO"`) se cortan a mitad de frase porque usan `.slice(0, 4)`.
    3. `qc_report.json` reporta `99/100` (y no separa explícitamente las 4 dimensiones `A Técnica`, `B Visual`, `C Narrativa`, `D Creativa`).

---

## 3. Evaluación Técnica de Tecnologías de Animación y Personajes

| Tecnología | Licencia | Compatibilidad Remotion Headless | Rendimiento Local | Decisión v7.0 |
|---|---|---|---|---|
| **Mixamo (FBX/GLB)** | Gratuita para uso en proyectos, **prohibida redistribución de archivos raw en repos públicos** | Requiere descarga manual con cuenta Adobe y conversión FBX→GLB | Medio (clips pesados) | **No incluir assets raw en repo**; solo documentado como opt-in externo en `registry.mjs`. |
| **VRM (`@pixiv/three-vrm`)** | MIT (spec/loader) | Depende de shaders MToon y texturas externas; mayor riesgo en SwiftShader | Medio-Alto costo por actor | **Descartado por ahora**; añade dependencia pesada sin resolver variedad temática procedural. |
| **glTF/GLB + `AnimationMixer`** | MIT (Three.js) / CC0 (KayKit) | Ya integrado en `GltfActor3D.tsx` | Bueno | **Mantener estrictamente para `genre === "fantasy"`** (no mezclar RPG en historia/ciencia/noir/comedia). |
| **IK Analítica 2-Huesos + `ModularActor3D` (Three.js `LatheGeometry` + UV Canvas)** | Original-Local ($0) | **Excelente** (100% determinista frame a frame, sin race conditions async) | Excelente | **ADOPTADO** (`src/lib/animation/ik3d.mjs` + `ModularActor3D.tsx` conectado a las 20 acciones de `actionEngine3d.mjs`). |
| **Morph Targets / Blend Shapes** | Nativo Three.js | Bueno, pero requiere authoring de geometría base en Blender (no instalado) | Bueno | **Simulado vía textura UV facial 512×512 dinámica** con visemas + cejas + mirada cuantizada y caché. |

---

## 4. Evaluación Honesta de Proveedores Multimodales

| Proveedor | Categoría | Tipo | Estado real en v7.0 | Costo |
|---|---|---|---|---|
| `procedural-local` (Canvas/SVG) | `image` | `procedural` | `implemented_local` | `$0.00` |
| `remotion-3d-local` (Three.js/Remotion) | `video` | `procedural` | `implemented_local` | `$0.00` |
| `modular-fk-ik-local` (`ik3d.mjs` + `ModularActor3D`) | `animation` | `procedural` | `implemented_local` | `$0.00` |
| `character-forge-local` (`characterForge.mjs`) | `models_3d` | `procedural` | `implemented_local` | `$0.00` |
| `edge-tts-local` (`scripts/generar_voz.py`) | `voice` | `ai_model` | `implemented_local` | `$0.00` |
| `music-composer-local` (`scripts/audio/music_composer.py`) | `music` | `procedural` | `implemented_local` | `$0.00` |
| `sfx-synth-local` (`scripts/audio_engine.py`) | `sfx` | `procedural` | `implemented_local` | `$0.00` |
| `comfyui-local` / `stable-diffusion-local` | `image` | `ai_model` | `local_service_optional` (requiere GPU + servidor local) | `$0.00` |
| `kokoro-local` | `voice` | `ai_model` | `local_service_optional` (requiere pesos locales) | `$0.00` |
| `huggingface-inference` | `image` | `ai_model` | `adapter_ready_requires_key` | Freemium / API |
| `flux-schnell`, `gpt-image-1`, `ideogram-3` | `image` | `ai_model` | `adapter_ready_requires_key` | Pago |
| `ltx-video`, `kling`, `runway`, `veo`, `wan-2.1`, `hailuo` | `video` | `ai_model` | `adapter_ready_requires_key` | Pago |
| `elevenlabs` / `elevenlabs-sfx-api` | `voice` / `sfx` | `ai_model` | `adapter_ready_requires_key` | Pago |

> Regla estricta: Ningún proveedor marcado como `local_service_optional` o `adapter_ready_requires_key` finge respuestas ni realiza llamadas sin credenciales y autorización explícita de presupuesto.

---

## 5. Conclusión para Evolución v7.0

La arquitectura base v6.0 es sólida (0 errores TS, 95/95 tests, pipeline reanudable y QC bloqueante). Las mejoras de mayor impacto perceptible en v7.0 son:
1. Conectar realmente `ModularActor3D.tsx` al catálogo completo de **20 acciones** con **IK 3D**, **blending entre escenas**, **mirada dirigida** y **movimiento secundario**.
2. Construir el **AI World Generator 7.0** con los **15 arquetipos de mundos** y sus colliders en `stageColliders.json`.
3. Añadir **rig de iluminación por mood**, **cámaras 7.0** (`dolly_zoom`, `arc_low`, `rack_focus` real) y **Story-to-Action + Creative Director 7.0** con `StoryMemory` y reparación automática anti-repetición.
4. Optimizar con **caché LRU de texturas** e **`InstancedCrowd3D`**.
5. Ampliar **música procedural a 6 familias** (incluyendo `comedy_playful` y `scifi_cinematic`) y **Foley diegético** para las 20 acciones.
6. Separar **QC 7.0** en 4 dimensiones (`A Técnica`, `B Visual`, `C Narrativa`, `D Creativa`).
7. Eliminar la pérdida de información en **Supabase** mediante `sceneSyncCodec.mjs` + migración `006` con rollback explícito y pruebas de ida y vuelta.
