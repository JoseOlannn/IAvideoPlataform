---
name: analizar
description: Registra publicaciones y métricas reales (vistas, retención, likes, comentarios, compartidos) sin inventar datos, y recomienda próximos temas según retención comprobada.
---

# Skill: `analizar`

## Entradas
- Registros reales en `/publicacion` y `/analitica` (tablas `publications`, `metrics_snapshots` de Supabase).
- Datos pegados manualmente por el dueño o recibidos de APIs oficiales.

## Salidas
- Resumen comparativo de rendimiento por tema y formato.
- Propuestas de nuevos temas priorizadas para `/estrategia` (`content_ideas`).

## Procedimiento
1. **Honestidad estricta de datos**:
   - **PROHIBIDO** inventar vistas, retención, CTR o ingresos.
   - Si no existen snapshots todavía, reporta `Sin datos reales` y sugiere qué métricas registrar tras las primeras 48 h y 7 días.
   - Separa siempre **ingresos reales** (reportados por API oficial) de **estimaciones**.
2. **Registro de métricas**: captura por publicación plataforma, URL, fecha, `views`, `likes`, `comments`, `shares`, `avg_watch_time_sec` y `retention_pct` (cuando la plataforma lo provea).
3. **Evaluación comparativa**:
   - Agrupa por **categoría** (ciencia, psicología, historia, etc.) y **formato** (`9:16`, `16:9`, `1:1`).
   - Identifica qué ganchos (`< 3 s`), ritmos de corte y temas sostuvieron mayor retención real.
4. **Ciclo de mejora**: convierte los aprendizajes en nuevas ideas en `content_ideas` (`/estrategia`) con puntaje honesto de originalidad, viabilidad y retención potencial, listas para pasar a `guionista-viral`.

## Checklist de calidad
- [ ] ¿Todos los números citados provienen de registros reales (cero estimaciones presentadas como reales)?
- [ ] ¿Se separan ingresos reales de proyecciones?
- [ ] ¿Las recomendaciones de próximos temas apuntan al gancho, ritmo y categoría con evidencia?
