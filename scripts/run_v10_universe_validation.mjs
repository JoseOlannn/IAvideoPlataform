#!/usr/bin/env node
/**
 * IAvideoPlataform 10.0 — Validación real de 8 videos (7 géneros + 1 reuso deliberado).
 * 100% local, $0.00, SIN --sync-cloud, SIN git commit/push/deploy.
 */

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const PROJECTS_ROOT = path.join(ROOT, "public", "proyectos");

const BASE_VIDEOS = [
  {
    slug: "val-v10-medieval",
    title: "La espada que cambió la fortaleza",
    topic: "Historia medieval en una fortaleza con herrero y espada forjada",
    genre: "historia",
    artStyle: "cinematic",
    voiceId: "es-ES-AlvaroNeural",
    script:
      "¿Cómo una sola espada decidió el asedio del castillo? Al amanecer, el maestro herrero caminó hacia la fragua con hierro rojo. Golpeó el acero sin descanso hasta templar una hoja invencible. La capitana de guardia subió las escaleras de la muralla y levantó la espada. Cuando cayó la noche, el portón cedió, pero la fortaleza resistió.",
  },
  {
    slug: "val-v10-suspenso",
    title: "El dispositivo en las ruinas",
    topic: "Suspenso nocturno en ruinas bajo tormenta con dispositivo de rastreo",
    genre: "misterio",
    artStyle: "realistic",
    voiceId: "es-MX-DaliaNeural",
    script:
      "¿Por qué el dispositivo seguía emitiendo una señal entre las ruinas? Bajo la tormenta, la investigadora avanzó en silencio hacia los arcos rotos. Su detector marcó una vibración imposible detrás del muro húmedo. Se agachó para manipular el aparato y la pantalla parpadeó tres veces. La señal no venía del suelo, venía de su propia mochila.",
  },
  {
    slug: "val-v10-scifi",
    title: "Señal en la estación orbital",
    topic: "Ciencia ficción con robot y alienígena en estación espacial y núcleo cuántico",
    genre: "scifi",
    artStyle: "anime",
    voiceId: "es-US-AlonsoNeural",
    script:
      "¿Qué ocurrió cuando la estación orbital captó una señal viva? El robot navegante avanzó rápido hacia el mirador central mientras el núcleo cuántico pulsaba. Al otro lado, un custodio alienígena observó la compuerta en silencio. Ambos manipularon los controles al mismo tiempo para sincronizar la frecuencia. En un instante, el mapa estelar reveló un segundo planeta oculto.",
  },
  {
    slug: "val-v10-comedia",
    title: "La máquina que desordenó la aldea",
    topic: "Comedia con inventor y compañero animal probando una máquina loca en el pueblo",
    genre: "comedia",
    artStyle: "stop_motion",
    voiceId: "es-CO-GonzaloNeural",
    script:
      "¿Por qué nadie dejó al inventor probar su máquina en la plaza? Con una sonrisa, activó el engranaje para preparar cien panes en diez segundos. Su compañero animal miró el botón rojo y lo presionó antes de tiempo. La máquina vibró, saltó y lanzó burbujas doradas por todo el pueblo. Al final, hasta los vecinos aplaudieron el desayuno más caótico del año.",
  },
  {
    slug: "val-v10-educativo",
    title: "El secreto del abismo oceánico",
    topic: "Historia educativa sobre oceanógrafa explorando el océano en vehículo submarino",
    genre: "educacion",
    artStyle: "documentary",
    voiceId: "es-ES-ElviraNeural",
    script:
      "¿Cómo logran investigar el fondo del océano sin luz solar? La oceanógrafa ajustó el vehículo explorador junto al faro del atolón. Cada sensor mide presión, temperatura y corrientes profundas en tiempo real. Al descender bajo la superficie, los paneles iluminan fauna bioluminiscente única. Así descubrimos ecosistemas completos donde parecía imposible vivir.",
  },
  {
    slug: "val-v10-fantasia",
    title: "La puerta de Ciudad Perdida",
    topic: "Aventura fantástica con explorador, criatura guardiana, puerta monumental y reliquia",
    genre: "fantasia",
    artStyle: "stylized",
    voiceId: "es-MX-JorgeNeural",
    script:
      "¿Qué ocultaba la puerta monumental de la ciudad perdida? El explorador recorrió las escaleras de piedra junto a una criatura alada brillante. Ante ellos, una reliquia antigua flotaba frente al arco dorado del templo. Al acercar la mano, el sello giró lentamente y desprendió luz turquesa. El santuario oculto llevaba siglos esperando a alguien capaz de despertarlo.",
  },
  {
    slug: "val-v10-emocional",
    title: "El último reloj de la cumbre",
    topic: "Narrativa emocional con artesano mayor, montaña y reliquia antigua",
    genre: "emocional",
    artStyle: "cinematic",
    voiceId: "es-AR-ElenaNeural",
    script:
      "¿Por qué el artesano mayor guardó ese reloj antiguo durante tantos años? En la cumbre silenciosa de la montaña, limpió con calma cada pieza de bronce. No lo reparaba para medir el tiempo, sino para recordar una promesa. Cuando el engranaje volvió a girar, una luz cálida iluminó el atardecer. Algunas promesas siguen latiendo aunque pasen décadas.",
  },
];

function writeProject(def) {
  const dir = path.join(PROJECTS_ROOT, def.slug);
  fs.mkdirSync(dir, { recursive: true });
  const cfg = {
    slug: def.slug,
    title: def.title,
    topic: def.topic,
    genre: def.genre,
    musicMood: def.genre === "fantasia" ? "aventura" : def.genre,
    visualStyle: def.artStyle,
    artStyle: def.artStyle,
    subtitleStyle: "viral_yellow",
    format: "short",
    aspectRatio: "9:16",
    voiceId: def.voiceId,
    universeMode: true,
    ...(def.reuseConfig ? { reuseConfig: def.reuseConfig } : {}),
  };
  fs.writeFileSync(path.join(dir, "video_config.json"), JSON.stringify(cfg, null, 2), "utf8");
  fs.writeFileSync(path.join(dir, "script.txt"), def.script, "utf8");
  return dir;
}

function runPipeline(slug) {
  console.log(`\n==================== RENDER ${slug} ====================`);
  const res = spawnSync(
    "node",
    ["scripts/factory_pipeline.mjs", "--slug", slug, "--gl", "angle", "--crf", "24", "--concurrency", "2", "--force"],
    { cwd: ROOT, stdio: "inherit", windowsHide: true }
  );
  if (res.status !== 0) {
    throw new Error(`factory_pipeline failed for ${slug} (exit ${res.status})`);
  }
}

for (const v of BASE_VIDEOS) {
  writeProject(v);
  runPipeline(v.slug);
}

// 8. Proyecto de REUSO DELIBERADO (reutiliza explorador + mundo de val-v10-fantasia por UUID)
const fantasiaManifest = JSON.parse(
  fs.readFileSync(path.join(PROJECTS_ROOT, "val-v10-fantasia", "universe_manifest.json"), "utf8")
);
const reuseDef = {
  slug: "val-v10-reuso-continuacion",
  title: "Regreso nocturno a Ciudad Perdida",
  topic: "Continuación nocturna bajo lluvia reutilizando el explorador y Ciudad Perdida",
  genre: "fantasia",
  artStyle: "cinematic",
  voiceId: "es-MX-JorgeNeural",
  script:
    "¿Qué cambió en Ciudad Perdida cuando volvió la tormenta nocturna? El mismo explorador regresó con su capa oscura a la zona del santuario. Bajo la lluvia, subió las escaleras mojadas y observó la puerta abierta. La energía cambió de tono y reveló un corredor secreto en lo alto. La historia apenas comenzaba bajo las nubes.",
  reuseConfig: {
    sourceSlug: "val-v10-fantasia",
    characterUuids: fantasiaManifest.characters.map((c) => c.uuid),
    worldUuid: fantasiaManifest.worlds[0].uuid,
    zoneId: "sanctum_vista",
    weather: "rain",
    timeOfDay: "night",
    outfitReason: "Capa nocturna impermeable para la tormenta en el regreso al santuario.",
    newActions: ["climb_stairs", "open_door", "manipulate_object", "express_emotion"],
  },
};
writeProject(reuseDef);
runPipeline(reuseDef.slug);

console.log("\n✅ Validación Creative Universe 10.0 completa: 8/8 videos renderizados ($0.00).");
