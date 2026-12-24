---
name: subtitulos-y-banners
description: Configura subtítulos palabra por palabra, banners spring por tipo (máximo 6 palabras) y tarjetas de datos animadas al 85% del ancho según STYLE.md v3.0.
---

# Skill: `subtitulos-y-banners`

## Entradas
- `timestamps.json` (sincronización exacta por palabra).
- Marcas `[BANNER: texto]` y datos clave del guion.

## Salidas
- `banner_text`, `banner_style`, `motion_graphic` por escena y `subtitle_style` del proyecto.

## Procedimiento
1. **Subtítulos (`AnimatedCaptions.tsx`)**:
   - **Mayúsculas**, fuente gruesa (`fontWeight: 900`) con contorno oscuro sólido.
   - Palabra activa en **amarillo** `#FACC15` (estilo `viral_yellow` por defecto).
   - **2–3 palabras** por golpe visual, sincronía exacta con `timestamps.json`.
   - Zona segura inferior (`bottom: 240 px` en `9:16`) sin tapar al personaje ni la UI de plataforma.
2. **Banners (`TopBanner.tsx`)**:
   - Entrada elástica `spring` y salida suave antes del cambio de escena.
   - **Máximo 6 palabras** (dato clave: hora, dinero, velocidad, giro o alerta).
   - Estilos por significado (`banner_style`):
     - `info` → azul (dato científico / contexto).
     - `alert` → rojo (peligro / choque / consecuencia).
     - `money` → verde (dinero / costo / impacto económico).
     - `time` → amarillo (hora / cuenta regresiva / duración).
     - `default` → blanco con acento amarillo.
3. **Tarjetas de datos (`MotionGraphics.tsx`)**:
   - Ancho **`85 %` del lienzo** para lectura instantánea en móvil.
   - **Números enormes** + conteo o barras animadas.
   - **Máximo 2 datos** por tarjeta (`bar_chart` ≤ 2 items, `timeline` ≤ 2 pasos, `comparison` siempre 2 lados).

## Checklist de calidad
- [ ] ¿Todos los banners tienen ≤ 6 palabras y usan el `banner_style` adecuado?
- [ ] ¿Las tarjetas de datos miden 85 % de ancho y muestran ≤ 2 datos con comparación/conteo visual?
- [ ] ¿Los subtítulos muestran 2–3 palabras en mayúsculas con la activa en amarillo?
- [ ] ¿Ningún banner o subtítulo invade las zonas prohibidas de plataforma?
