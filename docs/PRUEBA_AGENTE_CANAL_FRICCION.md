# Prueba Real — Módulo "Agente Canal" en `sin-friccion-25d`

> **Video probado:** `¿Y si no hubiera fricción?` (`public/proyectos/sin-friccion-25d/final.mp4`, **63.77 s**, **157 palabras**, **26 escenas**).  
> **Animación:** Remotion local · **Publicación:** manual/autorizada · **Costo externo:** `$0.00`.  
> **Aviso honesto:** El Paso 4 usa los timestamps y escenas **reales** del video; el Paso 5 usa un **CSV de ejemplo** para validar el cruce exacto por segundo contra `timestamps.json` (no son métricas reales exportadas de YouTube Studio).

---

## Paso 1 — Ideas ganadoras (entrada manual, sin scraping)

| # | Tema | Gancho | Vistas pegadas | Por qué funcionó |
|---:|---|---|---:|---|
| 1 | Y si no hubiera fricción | ¿Y si no hubiera fricción? | 950000 | premisa contraintuitiva '¿Y si...?' con consecuencia inmediata + validado por alto volumen de vistas reportadas manualmente. |
| 2 | Qué pasaría si la Tierra deja de girar 1 segundo | ¿Qué pasaría si la Tierra deja de girar 1 segundo? | 1400000 | premisa contraintuitiva '¿Y si...?' con consecuencia inmediata + cifra concreta que ancla credibilidad y escala visual. |
| 3 | Los 3 fareros que desaparecieron con la puerta cerrada | Los 3 fareros que desaparecieron con la puerta cerrada | 610000 | cifra concreta que ancla credibilidad y escala visual + bucle abierto de misterio que obliga a esperar el desenlace. |
| 4 | Por qué los gatos caen de pie en 0.3 segundos | ¿Por qué los gatos caen de pie en 0.3 segundos? | — | cifra concreta que ancla credibilidad y escala visual + sujeto animal visualizable al instante en los primeros 2 s. |
| 5 | Stickman explica: 24 horas sin gravedad | Stickman explica: 24 horas sin gravedad | 420000 | premisa contraintuitiva '¿Y si...?' con consecuencia inmediata + cifra concreta que ancla credibilidad y escala visual. |

---

## Paso 2 — 5 ganchos de ~2 s + guion (62.6 s / máx 179 s)

| # | Ángulo | Gancho | Palabras | Est. |
|---:|---|---|---:|---:|
| 1 | Choque | Y si no hubiera fricción: fallaría en 3 segundos. | 9 | 2.4s |
| 2 | Contradicción | Lo que crees de la fricción está al revés. | 9 | 2.4s |
| 3 | Misterio | Nadie vio venir esto con la fricción. | 7 | 2.1s |
| 4 | Consecuencia | Sin este detalle, todo se detiene al instante. | 8 | 2.4s |
| 5 | Pregunta | ¿Y si la fricción fallara hoy mismo? | 7 | 2.1s |

- **Guion generado:** 166 palabras (~62.6s, límite `2:59`).
- **Cierre con follow + promesa de mañana:** *Sígueme ahora porque mañana te muestro qué pasaría si la gravedad se apaga 5 segundos.*

---

## Paso 3 — 3 títulos con número grande + portada vertical

| # | Número | Título |
|---:|---:|---|
| 1 | `10X` | 10X más caos: Y si no hubiera fricción |
| 2 | `0` | Con 0 frenos: Y si no hubiera fricción |
| 3 | `100%` | 100% real: lo que nadie nota en Y si no hubiera fricción |

- **Texto de miniatura:** `CERO FRICCIÓN` (2/3 palabras)
- **Portada vertical:** `1080×1920`, `fontSizeMobilePx=132`, fondo real `/proyectos/sin-friccion-25d/thumbnail.png`, motor `remotion_local`.

---

## Paso 4 — Dónde cortar (datos REALES de `sin-friccion-25d`)

- **Totales:** **15** marcadores · **12** pausas `> 0.4 s` · **3** frases largas · **0** escenas estáticas/largas.

| Segundo | Tipo | Detalle | Recomendación Remotion |
|---|---|---|---|
| `00:04.6` | pause | Pausa de 1.27s entre "frenar" y "Al". | Recortar silencio a <=0.18s o meter hit SFX/corte de plano en Remotion. |
| `00:09.5` | pause | Pausa de 0.81s entre "instante" y "Y". | Recortar silencio a <=0.18s o meter hit SFX/corte de plano en Remotion. |
| `00:13.8` | pause | Pausa de 1.21s entre "jamás" y "En". | Recortar silencio a <=0.18s o meter hit SFX/corte de plano en Remotion. |
| `00:19.5` | pause | Pausa de 0.81s entre "obedecen" y "Un". | Recortar silencio a <=0.18s o meter hit SFX/corte de plano en Remotion. |
| `00:23.3` | pause | Pausa de 1.27s entre "eterno" y "Y". | Recortar silencio a <=0.18s o meter hit SFX/corte de plano en Remotion. |
| `00:25.6` | pause | Pausa de 0.82s entre "peor" y "Sin". | Recortar silencio a <=0.18s o meter hit SFX/corte de plano en Remotion. |
| `00:26.4` | long_sentence | Frase larga (20 palabras, 7.0s): "Sin rozamiento no podrías sostener tu teléfono, abrir..." | Dividir en 2 frases cortas (<=12 palabras) con cambio de plano a la mitad. |
| `00:33.4` | pause | Pausa de 1.23s entre "solo" y "Los". | Recortar silencio a <=0.18s o meter hit SFX/corte de plano en Remotion. |
| `00:37.4` | pause | Pausa de 0.81s entre "madera" y "Incluso". | Recortar silencio a <=0.18s o meter hit SFX/corte de plano en Remotion. |
| `00:42.6` | pause | Pausa de 1.27s entre "ceder" y "Tampoco". | Recortar silencio a <=0.18s o meter hit SFX/corte de plano en Remotion. |
| `00:43.9` | long_sentence | Frase larga (22 palabras, 6.4s): "Tampoco habría fricción en el aire para frenar..." | Dividir en 2 frases cortas (<=12 palabras) con cambio de plano a la mitad. |
| `00:50.3` | pause | Pausa de 1.27s entre "planeta" y "La". | Recortar silencio a <=0.18s o meter hit SFX/corte de plano en Remotion. |

---

## Paso 5 — Retención CSV cruzada por segundo (*CSV de ejemplo*)

- **Mayor caída:** `-15%` en `00:24.2` (76% → 61%) mientras sonaba: *"hockey eterno Y se pone peor"*

| Segundo | Caída | Qué se estaba diciendo |
|---|---|---|
| `00:05.0` | 100% → 86% (-14%) | "deslizando sin poder frenar Al intentar pararte de" |
| `00:12.7` | 86% → 76% (-10%) | "persigue patinando por la calle sin detenerse jamás" |
| `00:24.2` | 76% → 61% (-15%) | "hockey eterno Y se pone peor" |
| `00:35.0` | 61% → 54% (-7%) | "Los clavos y tornillos saldrían resbalando de la madera" |
| `00:47.1` | 54% → 47% (-7%) | "para frenar las gotas de lluvia y el viento soplaría sin parar dando" |
| `00:57.3` | 47% → 39% (-8%) | "invisible que sostiene tu mundo Qué sería lo primero que saldría" |
| `01:03.7` | 39% → 31% (-8%) | "comentarios" |

### 3 arreglos concretos para el siguiente video
1. **`00:24.2`** — Mayor caída (-15%) en 00:24.2 mientras suena "hockey eterno Y se pone peor". **→ Partir ese tramo en 2 frases cortas, eliminar pausas >0.4s y meter un giro visual + SFX antes de ese segundo.**
2. **`00:05.0`** — Segunda fuga (-14%) en 00:05.0 ("deslizando sin poder frenar Al intentar pararte de"). **→ Introducir un re-enganche verbal ('Pero aquí se pone peor...') acompañado de cambio de plano y dato en banner de 2-3 palabras.**
3. **`00:57.3`** — Retención final en 31% (salida temprana antes del cierre). **→ Cambiar despedidas genéricas por un cierre seco de 1 frase que pida follow prometiendo el video de mañana.**
