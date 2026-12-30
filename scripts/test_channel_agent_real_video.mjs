#!/usr/bin/env node
/**
 * Prueba real de los 5 pasos del módulo "Agente Canal" sobre el video `sin-friccion-25d`.
 * Guarda `public/proyectos/sin-friccion-25d/channel_agent_state.json` para precargar /agente-canal
 * y genera el informe legible `docs/PRUEBA_AGENTE_CANAL_FRICCION.md`.
 * Costo: $0.00 · Sin scraping · Sin APIs pagadas.
 */

import fs from "node:fs";
import path from "node:path";
import {
  analyzeRetentionCsv,
  analyzeWhereToCut,
  analyzeWinningIdeas,
  generateScriptWithFiveHooks,
  generateTitlesAndVerticalCover,
} from "../src/lib/channelAgent/core.mjs";

const SLUG = "sin-friccion-25d";
const PDIR = path.resolve(process.cwd(), "public", "proyectos", SLUG);
const scriptText = fs.readFileSync(path.join(PDIR, "script.txt"), "utf8");
const ts = JSON.parse(fs.readFileSync(path.join(PDIR, "timestamps.json"), "utf8"));
const scenes = JSON.parse(fs.readFileSync(path.join(PDIR, "scenes.json"), "utf8"));
const qcReport = JSON.parse(fs.readFileSync(path.join(PDIR, "qc_report.json"), "utf8"));
const cfg = JSON.parse(fs.readFileSync(path.join(PDIR, "video_config.json"), "utf8"));
const durationSec = Number((ts.durationMs / 1000).toFixed(2));

// Paso 1: Ideas ganadoras (entrada manual de ejemplo del nicho)
const step1 = analyzeWinningIdeas({
  niche: "que_pasaria_si",
  rawInput: [
    "¿Y si no hubiera fricción? | https://www.youtube.com/shorts/demo-friccion | 950K",
    "¿Qué pasaría si la Tierra deja de girar 1 segundo? | 1.4M",
    "Los 3 fareros que desaparecieron con la puerta cerrada | 610K",
    "¿Por qué los gatos caen de pie en 0.3 segundos?",
    "Stickman explica: 24 horas sin gravedad | 420K",
  ].join("\n"),
});

// Paso 2: Guion con 5 ganchos de 2s (reutilizando tema real de fricción)
const step2 = generateScriptWithFiveHooks({
  topic: cfg.title || "¿Y si no hubiera fricción?",
  niche: "que_pasaria_si",
  selectedHookIndex: 0,
  targetDurationSec: 60,
  tomorrowTopic: "qué pasaría si la gravedad se apaga 5 segundos",
  existingScript: scriptText,
});

// Paso 3: 3 títulos con número grande + portada vertical máx 3 palabras
const step3 = generateTitlesAndVerticalCover({
  topic: cfg.title || "¿Y si no hubiera fricción?",
  niche: "que_pasaria_si",
  scriptText,
  selectedTitleIndex: 0,
  customThumbnailText: "CERO FRICCIÓN",
  existingThumbnailPath: `/proyectos/${SLUG}/thumbnail.png`,
});

// Paso 4: Dónde cortar (datos REALES de timestamps.json, scenes.json y qc_report.json)
const step4 = analyzeWhereToCut({
  words: ts.words,
  scenes,
  scriptText,
  qcReport,
});

// Paso 5: Retención (CSV de EJEMPLO para validar cruce exacto por segundo contra el guion real)
const sampleCsv = [
  "Posición del video (%),Retención de la audiencia (%)",
  "0,100",
  "8,86",
  "20,76",
  "38,61",
  "55,54",
  "74,47",
  "90,39",
  "100,31",
].join("\n");

const step5 = analyzeRetentionCsv({
  csvText: sampleCsv,
  words: ts.words,
  scriptText,
  durationSec,
});

const now = new Date().toISOString();
const state = {
  projectSlug: SLUG,
  projectId: null,
  storage: "local_fallback",
  migrationRequired: true,
  winningIdeas: step1.rows,
  updatedAt: now,
  steps: {
    winning_ideas: {
      stepNumber: 1,
      stepKey: "winning_ideas",
      payload: step1,
      summary: `${step1.totalEntries} ideas analizadas sin scraping.`,
      updatedAt: now,
    },
    script_5_hooks: {
      stepNumber: 2,
      stepKey: "script_5_hooks",
      payload: step2,
      summary: `5 ganchos de 2s + guion ~${step2.estimatedDurationSec}s (${step2.wordCount} pal.).`,
      updatedAt: now,
    },
    title_thumbnail: {
      stepNumber: 3,
      stepKey: "title_thumbnail",
      payload: step3,
      summary: `3 títulos con número grande + portada "${step3.thumbnailText}".`,
      updatedAt: now,
    },
    where_to_cut: {
      stepNumber: 4,
      stepKey: "where_to_cut",
      payload: step4,
      summary: `${step4.counts.total} marcadores (${step4.counts.pauses} pausas >0.4s, ${step4.counts.longSentences} frases largas, ${step4.counts.staticScenes} escenas lentas).`,
      updatedAt: now,
    },
    retention_csv: {
      stepNumber: 5,
      stepKey: "retention_csv",
      payload: step5,
      summary: `CSV muestra: mayor caída -${step5.worstDrop.dropPct}% en ${step5.worstDrop.timecode} · 3 arreglos.`,
      updatedAt: now,
    },
  },
};

fs.writeFileSync(path.join(PDIR, "channel_agent_state.json"), JSON.stringify(state, null, 2), "utf8");

const md = `# Prueba Real — Módulo "Agente Canal" en \`${SLUG}\`

> **Video probado:** \`${cfg.title}\` (\`public/proyectos/${SLUG}/final.mp4\`, **${durationSec} s**, **${ts.words.length} palabras**, **${scenes.length} escenas**).  
> **Animación:** Remotion local · **Publicación:** manual/autorizada · **Costo externo:** \`$0.00\`.  
> **Aviso honesto:** El Paso 4 usa los timestamps y escenas **reales** del video; el Paso 5 usa un **CSV de ejemplo** para validar el cruce exacto por segundo contra \`timestamps.json\` (no son métricas reales exportadas de YouTube Studio).

---

## Paso 1 — Ideas ganadoras (entrada manual, sin scraping)

| # | Tema | Gancho | Vistas pegadas | Por qué funcionó |
|---:|---|---|---:|---|
${step1.rows.map((r) => `| ${r.index} | ${r.topic} | ${r.extracted_hook} | ${r.views_reported ?? "—"} | ${r.why_it_worked} |`).join("\n")}

---

## Paso 2 — 5 ganchos de ~2 s + guion (${step2.estimatedDurationSec} s / máx 179 s)

| # | Ángulo | Gancho | Palabras | Est. |
|---:|---|---|---:|---:|
${step2.hooks.map((h) => `| ${h.index + 1} | ${h.angleLabel} | ${h.text} | ${h.wordCount} | ${h.estSeconds}s |`).join("\n")}

- **Guion generado:** ${step2.wordCount} palabras (~${step2.estimatedDurationSec}s, límite \`2:59\`).
- **Cierre con follow + promesa de mañana:** *${step2.tomorrowPromise}*

---

## Paso 3 — 3 títulos con número grande + portada vertical

| # | Número | Título |
|---:|---:|---|
${step3.titles.map((t) => `| ${t.index + 1} | \`${t.bigNumber}\` | ${t.title} |`).join("\n")}

- **Texto de miniatura:** \`${step3.thumbnailText}\` (${step3.verticalCover.wordCount}/3 palabras)
- **Portada vertical:** \`1080×1920\`, \`fontSizeMobilePx=${step3.verticalCover.fontSizeMobilePx}\`, fondo real \`${step3.verticalCover.backgroundImageUrl}\`, motor \`${step3.verticalCover.engine}\`.

---

## Paso 4 — Dónde cortar (datos REALES de \`${SLUG}\`)

- **Totales:** **${step4.counts.total}** marcadores · **${step4.counts.pauses}** pausas \`> 0.4 s\` · **${step4.counts.longSentences}** frases largas · **${step4.counts.staticScenes}** escenas estáticas/largas.

| Segundo | Tipo | Detalle | Recomendación Remotion |
|---|---|---|---|
${step4.markers.slice(0, 12).map((m) => `| \`${m.timecode}\` | ${m.kind} | ${m.detail} | ${m.recommendation} |`).join("\n")}

---

## Paso 5 — Retención CSV cruzada por segundo (*CSV de ejemplo*)

- **Mayor caída:** \`-${step5.worstDrop.dropPct}%\` en \`${step5.worstDrop.timecode}\` (${step5.worstDrop.fromPct}% → ${step5.worstDrop.toPct}%) mientras sonaba: *"${step5.worstDrop.spokenText}"*

| Segundo | Caída | Qué se estaba diciendo |
|---|---|---|
${step5.dropPoints.map((d) => `| \`${d.timecode}\` | ${d.fromPct}% → ${d.toPct}% (-${d.dropPct}%) | "${d.spokenText}" |`).join("\n")}

### 3 arreglos concretos para el siguiente video
${step5.fixes.map((f) => `${f.order}. **\`${f.timecode}\`** — ${f.problem} **→ ${f.fixForNextVideo}**`).join("\n")}
`;

fs.writeFileSync(path.resolve(process.cwd(), "docs", "PRUEBA_AGENTE_CANAL_FRICCION.md"), md, "utf8");
console.log(JSON.stringify({
  slug: SLUG,
  durationSec,
  step1Rows: step1.totalEntries,
  step2Hooks: step2.hooks.length,
  step2EstSec: step2.estimatedDurationSec,
  step3ThumbWords: step3.verticalCover.wordCount,
  step4Counts: step4.counts,
  step5WorstDrop: step5.worstDrop,
  stateSaved: `public/proyectos/${SLUG}/channel_agent_state.json`,
  reportSaved: "docs/PRUEBA_AGENTE_CANAL_FRICCION.md",
}, null, 2));
