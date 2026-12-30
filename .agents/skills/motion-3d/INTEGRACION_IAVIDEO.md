# Integración de `motion-3d` (`taller-3d`) en IAvideoPlataform

Esta skill instala únicamente la documentación ligera (`SKILL.md`, `REFERENCIA.md`, `LICENCIAS.md`, `prompts/prompts.md`) y los 10 `ficha.json` de referencia para que el agente conozca los arquetipos `01-estudio-en-corte` .. `10-lata-con-etiqueta`.

- **Runtime ejecutable (solo local, excluido de git):** `assets/kits/taller-3d/taller-3d/.agents/skills/motion-3d/motor/` (`hacer.py`, `medir.py`, `preparar.py`, `pagina/motor.js`, `three/`, `fuentes/`, `.venv/`).
- **Puente oficial en el pipeline:** `scripts/motion3dBridge.mjs` + `src/lib/motion3d/motion3dDirector.mjs` + `scripts/factory_pipeline.mjs` con `renderEngine: "motion_3d_studio"`.
- **Regla de arquitectura:** nunca modificar `motor/pagina/motor.js` ni `three/`; cada proyecto genera únicamente su `escena.js` y `ficha.json` en `public/proyectos/<slug>/motion3d/` alineados a `timestamps.json` (sync sample-exacto `< 60 ms`) y los registra en `assets/library/`.
- **Costo:** `$0.00` externo, 100% local.
