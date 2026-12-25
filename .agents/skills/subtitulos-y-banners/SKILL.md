---
name: subtitulos-y-banners
description: Configura banners y tarjetas de datos gigantes al 90% del ancho y subtítulos de 72 px con palabra activa amarilla sin tapar el rostro (STYLE.md v4.0).
---

# Skill: `subtitulos-y-banners` (Sistema 4.0)

## Reglas 4.0 Obligatorias
1. **Banners gigantes (`90 %` de ancho, máximo 6 palabras)**:
   - Entrada/salida `spring`, `fontSize: 54 px` (`42 px` largos), padding lateral `54 px`.
   - Tipos: `info` (azul), `alert` (rojo), `money` (verde), `time` (amarillo), `default` (blanco + amarillo).
2. **Tarjetas de datos gigantes (`90 %` de ancho, máximo 2 datos)**:
   - `counter` con número de `112 px`, `comparison` de `60 px` por lado, `bar_chart`/`timeline` máximo **2 items/pasos**.
   - Nunca combines tarjeta + prop + banner si supera **3 elementos visuales** en la escena.
3. **Subtítulos (`72 px`, zona segura inferior)**:
   - Mayúsculas, fuente bold `900`, borde negro grueso, `2–3` palabras por golpe, palabra activa `#FACC15`, `bottom: 220 px` sin cubrir el rostro del personaje.

## Checklist
- [ ] ¿Banners y tarjetas miden `90 %` del ancho con ≤ 6 palabras / ≤ 2 datos?
- [ ] ¿Subtítulos legibles incluso en miniatura móvil sin tapar la cara?
