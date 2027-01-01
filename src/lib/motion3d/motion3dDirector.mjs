/**
 * IAvideoPlataform — Director nativo de `motion_3d_studio` (`taller-3d`).
 * Genera únicamente `escena.js` y `ficha.json` ligeros por proyecto,
 * manteniendo `motor/pagina/motor.js` completamente bloqueado e intacto.
 * Costo externo: $0.00 · 100% local.
 */

import fs from "node:fs";
import path from "node:path";
import { generateSpanishNaturalHeadline } from "../creative/creativeDirector7.mjs";

export const MOTION3D_STYLES = [
  {
    id: "01-estudio-en-corte",
    label: "Estudio en corte",
    keywords: ["arquitectura", "estudio", "habitacion", "corte", "interior", "oficina", "taller"],
    palette: { bg60: "#1e2433", mid30: "#c9b59c", accent10: "#ff7a3d" },
  },
  {
    id: "02-plano-a-food-truck",
    label: "Plano a Food Truck",
    keywords: ["plano", "construccion", "food truck", "edificio", "blueprint", "obra"],
    palette: { bg60: "#12263f", mid30: "#e8dec8", accent10: "#ff6b35" },
  },
  {
    id: "03-boceto-a-objeto",
    label: "Boceto a objeto",
    keywords: ["boceto", "dibujo", "diseño", "prototipo", "concepto", "invento"],
    palette: { bg60: "#f1e8d8", mid30: "#313644", accent10: "#e05a2b" },
  },
  {
    id: "04-vista-explotada",
    label: "Vista explotada",
    keywords: ["explotada", "despiece", "por dentro", "reloj", "mecanico", "motor", "camara", "satelite", "mecanismo", "engranaje", "resorte", "escape", "volante"],
    palette: { bg60: "#d6bb98", mid30: "#28262b", accent10: "#ff6a2b" },
  },
  {
    id: "05-datos-en-rascacielos",
    label: "Datos en rascacielos",
    keywords: ["datos", "cifras", "estadistica", "rascacielos", "crecimiento", "millones", "ranking", "torres"],
    palette: { bg60: "#0d1b38", mid30: "#273b69", accent10: "#ff7252" },
  },
  {
    id: "06-producto-y-su-mundo",
    label: "Producto y su mundo",
    keywords: ["producto", "marca", "anuncio", "perfume", "botella", "lanzamiento"],
    palette: { bg60: "#161a24", mid30: "#3f4656", accent10: "#f5b041" },
  },
  {
    id: "07-maqueta-nocturna",
    label: "Maqueta nocturna",
    keywords: ["maqueta", "ciudad", "noche", "calle", "barrio", "historia urbana", "neon"],
    palette: { bg60: "#0b1426", mid30: "#2c3448", accent10: "#ffb347" },
  },
  {
    id: "08-circuito-nocturno",
    label: "Circuito nocturno",
    keywords: ["circuito", "chip", "electronica", "placa", "pcb", "energia", "computadora"],
    palette: { bg60: "#091821", mid30: "#173c46", accent10: "#25e5c7" },
  },
  {
    id: "09-viaje-en-miniatura",
    label: "Viaje en miniatura",
    keywords: ["viaje", "mapa", "ruta", "tren", "avion", "miniatura", "mundo"],
    palette: { bg60: "#1c2d42", mid30: "#546e7a", accent10: "#ffd166" },
  },
  {
    id: "10-lata-con-etiqueta",
    label: "Lata con etiqueta",
    keywords: ["lata", "bebida", "etiqueta", "envase", "cafe", "refresco"],
    palette: { bg60: "#1f1d2b", mid30: "#c0c5ce", accent10: "#ff4d5a" },
  },
];

const MOTION3D_STYLE_IDS = new Set(MOTION3D_STYLES.map((s) => s.id));
const ORPHAN_SPANISH_WORDS = new Set([
  "de", "del", "la", "el", "los", "las", "un", "una", "unos", "unas",
  "en", "por", "para", "con", "sin", "sobre", "entre", "a", "al", "y", "o", "que", "qué",
]);

function normalizeText(raw) {
  return String(raw || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

/**
 * Localiza la raíz local de la skill `taller-3d` (excluida de git en `assets/kits/`).
 */
export function resolveMotion3DKitRoot(cwd = process.cwd()) {
  const candidates = [
    path.resolve(cwd, "assets", "kits", "taller-3d", "taller-3d", ".agents", "skills", "motion-3d"),
    path.resolve(cwd, "assets", "kits", "taller-3d", ".agents", "skills", "motion-3d"),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, "motor", "hacer.py"))) {
      return dir;
    }
  }
  return null;
}

/**
 * Selecciona el arquetipo `01`..`10` más adecuado y lee su `ficha.json` si existe.
 */
export function selectMotion3DStyle({ topic = "", genre = "", explicitStyle = "" } = {}, cwd = process.cwd()) {
  const cleanExplicit = String(explicitStyle || "").trim();
  let chosen = MOTION3D_STYLES.find((s) => s.id === cleanExplicit) || null;
  if (!chosen && /^\d{2}$/.test(cleanExplicit)) {
    chosen = MOTION3D_STYLES.find((s) => s.id.startsWith(`${cleanExplicit}-`)) || null;
  }
  if (!chosen) {
    const haystack = normalizeText(`${topic} ${genre}`);
    let bestScore = 0;
    for (const st of MOTION3D_STYLES) {
      let score = 0;
      for (const kw of st.keywords) {
        if (haystack.includes(normalizeText(kw))) score += kw.includes(" ") ? 2 : 1;
      }
      if (score > bestScore) {
        bestScore = score;
        chosen = st;
      }
    }
  }
  if (!chosen) chosen = MOTION3D_STYLES[3]; // 04-vista-explotada como base técnica versátil

  let fichaTemplate = null;
  const fichaCandidates = [
    path.resolve(cwd, ".agents", "skills", "motion-3d", "estilos", chosen.id, "ficha.json"),
    resolveMotion3DKitRoot(cwd)
      ? path.join(resolveMotion3DKitRoot(cwd), "estilos", chosen.id, "ficha.json")
      : null,
  ].filter(Boolean);
  for (const p of fichaCandidates) {
    if (fs.existsSync(p)) {
      try {
        fichaTemplate = JSON.parse(fs.readFileSync(p, "utf8"));
        break;
      } catch {
        // continuar con siguiente candidato
      }
    }
  }

  return {
    styleId: chosen.id,
    label: chosen.label,
    palette: chosen.palette,
    fichaTemplate,
  };
}

/**
 * Carga el banco local de `historias-reales.txt` (Wikipedia ES, CC BY-SA 4.0).
 */
export function loadRealStoriesBank(kitRoot = resolveMotion3DKitRoot()) {
  const fallback = {
    source: "historias-reales.txt (no encontrado localmente)",
    license: "CC BY-SA 4.0",
    attributionUrl: "https://es.wikipedia.org/wiki/Wikipedia:Artículos_peculiares",
    categories: [],
    stories: [],
  };
  if (!kitRoot) return fallback;
  const txtPath = path.resolve(kitRoot, "..", "..", "..", "historias-reales.txt");
  if (!fs.existsSync(txtPath)) return fallback;

  const lines = fs.readFileSync(txtPath, "utf8").split(/\r?\n/);
  const categories = [];
  const stories = [];
  let currentCat = "General";
  for (const raw of lines) {
    const line = raw.trim();
    if (line.startsWith("## ")) {
      currentCat = line.slice(3).trim();
      if (!categories.includes(currentCat)) categories.push(currentCat);
    } else if (line.startsWith("- ")) {
      const body = line.slice(2).trim();
      const colonIdx = body.indexOf(":");
      const title = colonIdx > 0 ? body.slice(0, colonIdx).trim() : body.slice(0, 60).trim();
      const summary = colonIdx > 0 ? body.slice(colonIdx + 1).trim() : body;
      stories.push({ category: currentCat, title, summary, raw: body });
    }
  }
  return {
    source: txtPath,
    license: "CC BY-SA 4.0",
    attributionUrl: "https://es.wikipedia.org/wiki/Wikipedia:Artículos_peculiares",
    categories,
    stories,
  };
}

export function pickRealStory({ category = "", query = "", limit = 5, kitRoot } = {}) {
  const bank = loadRealStoriesBank(kitRoot);
  const normCat = normalizeText(category);
  const normQ = normalizeText(query);
  let pool = bank.stories;
  if (normCat) {
    pool = pool.filter((s) => normalizeText(s.category).includes(normCat));
  }
  if (normQ) {
    pool = pool.filter(
      (s) => normalizeText(s.title).includes(normQ) || normalizeText(s.summary).includes(normQ)
    );
  }
  return {
    license: bank.license,
    attributionUrl: bank.attributionUrl,
    totalMatches: pool.length,
    items: pool.slice(0, Math.max(1, Number(limit) || 5)),
  };
}

function sanitizeSpanishBanner(text, fallback = "PIEZA CLAVE") {
  const banned = new Set(["DATO CLAVE", "INFO", "HECHO", "DATOS", "CURIOSIDAD"]);
  const words = String(text || "")
    .replace(/(\d)\.(\d{3})\b/g, "$1\u0000$2")
    .replace(/[.,;:!?¿¡"()]+/g, " ")
    .replace(/\u0000/g, ".")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  while (words.length > 0 && ORPHAN_SPANISH_WORDS.has(normalizeText(words[0]))) words.shift();
  while (words.length > 0 && ORPHAN_SPANISH_WORDS.has(normalizeText(words[words.length - 1]))) words.pop();
  const out = words.slice(0, 4).join(" ").toUpperCase();
  if (!out || out.length < 4 || banned.has(out)) return fallback;
  return out;
}

/**
 * Calcula segmentos ágiles alineados a `timestamps.json` con >= 2 cortes en [0.0s, 3.0s].
 */
function buildBeatSegments(words = [], durationMs = 28000, styleId = "04-vista-explotada", topic = "") {
  const durMs = Math.max(6000, Math.round(durationMs));
  const isWatch = /reloj|latid|volante|escape|resorte|mecanico/.test(normalizeText(topic));

  const watchBeats = [
    { targetMs: 0, endMs: 1450, banner: "28.800 LATIDOS/HORA", shot: "closeup", camera: "push_in_lento" },
    { targetMs: 1450, endMs: 2850, banner: "CERO PILAS DENTRO", shot: "detail", camera: "orbit_hero" },
    { targetMs: 2850, endMs: 6200, banner: "RESORTE EN TENSIÓN", shot: "medium", camera: "dolly_out" },
    { targetMs: 6200, endMs: 9600, banner: "ENGRANAJES DE PRECISIÓN", shot: "wide", camera: "arc_low" },
    { targetMs: 9600, endMs: 13200, banner: "RUEDA DE ESCAPE", shot: "closeup", camera: "orbit_drift" },
    { targetMs: 13200, endMs: 16800, banner: "8 GOLPES POR SEGUNDO", shot: "extreme_closeup", camera: "rack_focus" },
    { targetMs: 16800, endMs: 20400, banner: "VOLANTE Y ESPIRAL", shot: "detail", camera: "tracking" },
    { targetMs: 20400, endMs: 24000, banner: "ARMADO MILIMÉTRICO", shot: "medium", camera: "crane_down" },
    { targetMs: 24000, endMs: durMs, banner: "PURO ACERO VIVO", shot: "hero", camera: "dolly_in" },
  ];

  const genericBeats = [
    { targetMs: 0, endMs: 1400, banner: "MIRA POR DENTRO", shot: "closeup", camera: "push_in_lento" },
    { targetMs: 1400, endMs: 2850, banner: "ARQUITECTURA REAL", shot: "detail", camera: "orbit_hero" },
    { targetMs: 2850, endMs: 6200, banner: "CAPA PRINCIPAL", shot: "medium", camera: "dolly_out" },
    { targetMs: 6200, endMs: 9600, banner: "PIEZA CENTRAL", shot: "wide", camera: "arc_low" },
    { targetMs: 9600, endMs: 13200, banner: "MOVIMIENTO EXACTO", shot: "closeup", camera: "orbit_drift" },
    { targetMs: 13200, endMs: 16800, banner: "DETALLE EN MACRO", shot: "extreme_closeup", camera: "rack_focus" },
    { targetMs: 16800, endMs: 20400, banner: "ENSAMBLE FINAL", shot: "medium", camera: "crane_down" },
    { targetMs: 20400, endMs: durMs, banner: "DISEÑO PURO", shot: "hero", camera: "dolly_in" },
  ];

  const rawTemplate = isWatch ? watchBeats : genericBeats;
  const scale = durMs / rawTemplate[rawTemplate.length - 1].endMs;
  const usedHeadlines = new Set();

  const snapToWordStart = (targetMs, minMs, maxMs, windowMs = 650) => {
    if (!words || words.length === 0) return targetMs;
    let best = null;
    let bestDist = windowMs;
    for (const w of words) {
      const ws = Math.round(Number(w.startMs || 0));
      if (ws <= minMs || ws >= maxMs) continue;
      const d = Math.abs(ws - targetMs);
      if (d < bestDist) {
        bestDist = d;
        best = ws;
      }
    }
    return best !== null ? best : targetMs;
  };

  const segments = [];
  let cursorMs = 0;
  for (let i = 0; i < rawTemplate.length; i += 1) {
    const tpl = rawTemplate[i];
    const startMs = i === 0 ? 0 : cursorMs;
    let endMs = i === rawTemplate.length - 1
      ? durMs
      : i === 0
        ? Math.min(1450, Math.round(durMs * 0.06))
        : i === 1
          ? Math.min(2850, Math.round(durMs * 0.12))
          : Math.round(tpl.endMs * scale);

    if (i < rawTemplate.length - 1 && endMs - startMs > 3450) {
      endMs = startMs + 3350;
    }
    if (i < rawTemplate.length - 1) {
      const maxWin = i === 0 ? 450 : i === 1 ? 480 : 720;
      endMs = snapToWordStart(endMs, startMs + 700, durMs - 650, maxWin);
      if (endMs - startMs > 3450) {
        endMs = snapToWordStart(startMs + 3250, startMs + 700, durMs - 650, 550);
      }
    }
    if (i < rawTemplate.length - 1 && endMs <= startMs + 650) {
      endMs = Math.min(durMs - 600, startMs + 1100);
    }
    cursorMs = endMs;

    const excerpt = words
      .filter((w) => Number(w.startMs || 0) >= startMs - 20 && Number(w.startMs || 0) < endMs)
      .map((w) => w.word)
      .join(" ");

    let banner = tpl.banner;
    if (!isWatch && excerpt.length > 0) {
      const smart = generateSpanishNaturalHeadline(excerpt, {
        isHook: i === 0,
        isEnding: i === rawTemplate.length - 1,
        topic,
        usedHeadlines,
      });
      if (smart) banner = smart;
    }
    if (!isWatch && i === 0 && /40|faro|fresnel/.test(normalizeText(topic))) {
      banner = "LUZ A 40 KM";
    }
    banner = sanitizeSpanishBanner(banner, i === 0 ? "LUZ A 40 KM" : "LENTE FRESNEL");
    usedHeadlines.add(banner.toUpperCase().replace(/[¿?¡!.,]/g, "").trim());

    segments.push({
      scene_order: i + 1,
      start_ms: startMs,
      end_ms: endMs,
      banner_text: banner,
      shot_type: tpl.shot,
      camera_motion: tpl.camera,
      transition: i === 0 ? "hard_cut" : i % 3 === 0 ? "wipe_band" : i % 2 === 0 ? "zoom_punch" : "hard_cut",
      sfx_cue: i === 0 ? "reveal_hit" : i === 2 ? "whoosh" : i === 5 ? "impact" : "ui_pop",
      narration_excerpt: excerpt,
    });
  }

  // Asegurar que la última escena cubra exactamente hasta durMs sin huecos
  if (segments.length > 0) {
    segments[segments.length - 1].end_ms = durMs;
  }

  // Añadir cortes intermedios si alguna escena > 3.45 s, SIEMPRE anclados a startMs de palabra
  const splitSafe = [];
  let order = 1;
  for (const seg of segments) {
    const segDur = seg.end_ms - seg.start_ms;
    if (segDur > 3450) {
      const parts = Math.ceil(segDur / 3100);
      const step = Math.round(segDur / parts);
      let sMs = seg.start_ms;
      for (let p = 0; p < parts; p += 1) {
        const rawEnd = p === parts - 1 ? seg.end_ms : seg.start_ms + (p + 1) * step;
        const eMs = p === parts - 1 ? seg.end_ms : snapToWordStart(rawEnd, sMs + 700, seg.end_ms - 650, 650);
        const excerpt = words
          .filter((w) => Number(w.startMs || 0) >= sMs - 20 && Number(w.startMs || 0) < eMs)
          .map((w) => w.word)
          .join(" ");
        splitSafe.push({
          ...seg,
          scene_order: order++,
          start_ms: sMs,
          end_ms: eMs,
          banner_text: p === 0 ? seg.banner_text : sanitizeSpanishBanner(generateSpanishNaturalHeadline(excerpt, { topic, usedHeadlines }) || `${seg.banner_text.split(" ").slice(0, 2).join(" ")} ${p + 1}`, "DETALLE 3D"),
          camera_motion: p % 2 === 1 ? "orbit_drift" : seg.camera_motion,
          shot_type: p % 2 === 1 ? "detail" : seg.shot_type,
          transition: p === 0 ? seg.transition : "hard_cut",
          narration_excerpt: excerpt,
        });
        sMs = eMs;
      }
    } else {
      splitSafe.push({ ...seg, scene_order: order++ });
    }
  }
  return { segments: splitSafe, styleId };
}

function buildWatchExplodedEscenaJs({ durationSec, beats, title, topic }) {
  const bJson = JSON.stringify(beats.map((b) => Number(Number(b).toFixed(2))));
  const safeTitle = JSON.stringify(String(title || "Reloj Mecánico").slice(0, 48));
  const safeTopic = JSON.stringify(String(topic || "Vista explotada 3D").slice(0, 120));
  return `// IAvideoPlataform · motion_3d_studio · Arquetipo 04-vista-explotada
// Tema: ${safeTopic}
// Título: ${safeTitle}
// Generado automáticamente alineado a timestamps.json (motor.js bloqueado e intacto).

const DURACION = ${durationSec.toFixed(2)};
const BEATS = ${bJson};

export const ajustes = {
  duracion: DURACION,
  formato: '9:16',
  fps: 30,
  titulo: ${safeTitle},
  post: {
    tonemap: 'aces',
    exposicion: 1.12,
    bloom: { fuerza: 0.42, radio: 0.55, umbral: 1.65 },
    ao: { fuerza: 1.15, radio: 0.32 },
    dof: { apertura: 0.28, foco: null, max: 14 },
    movimiento: { muestras: 6, obturador: 0.45 },
    grano: 0.03,
    vineta: 0.32,
    aberracion: 0.65,
    grado: { contraste: 1.07, saturacion: 1.08, temperatura: 0.02, sombras: '#1f2b42', luces: '#ffe0b3', mezcla: 0.14 },
  },
};

export function crear(THREE, ctx) {
  const { escena } = ctx;
  const B = (i, fallback) => (BEATS[i] !== undefined ? BEATS[i] : fallback);
  const tOpen0 = B(1, 1.45);
  const tOpen1 = B(2, 2.85);
  const tTrain = B(3, 6.2);
  const tEscape = B(4, 9.6);
  const tMacro = B(5, 13.0);
  const tVol = B(6, 16.4);
  const tClose = B(8, Math.max(tVol + 2.5, DURACION - 5.2));
  const tEnd = DURACION;

  // ---- Plató cálido de estudio con separación figura-fondo (60-30-10) ----
  const ORO = '#e6b85c', ACERO = '#d5dbe4', BRONCE = '#cf8c45', RUBI = '#e82e5c', ACENTO = '#ff6a2b', FRIO = '#8ec5ff';
  ctx.fondo({ tipo: 'radial', centro: '#343d54', medio: '#1c2231', borde: '#090b12', y: 0.48, radio: 0.92 });
  ctx.niebla('#141926', 11, 28);
  ctx.entornoEstudio({
    fondo: '#232b3e',
    suelo: '#151926',
    intensidad: 1.25,
    paneles: [
      { pos: [-5.5, 4.5, 5.2], tam: [4.2, 6.5], color: '#fff0da', fuerza: 4.0 },
      { pos: [6.8, 3.2, 1.4], tam: [1.3, 8.2], color: '#ffffff', fuerza: 4.6 },
      { pos: [0, 3.0, -7.5], tam: [8.5, 2.2], color: FRIO, fuerza: 4.2 },
      { pos: [0, 8.5, 0], tam: [6.0, 6.0], color: '#fff4e4', fuerza: 1.8 },
    ],
  });
  ctx.luces.producto({
    centro: [0, 1.55, 0],
    direccion: [-3.2, 6.2, 4.6],
    fuerzaClave: 5.8,
    fuerzaSombra: 1.6,
    area: 4.4,
    recortes: ['#ffd096', FRIO],
    fuerzaRecorte: 19,
    fuerzaTope: 2.0,
    ambiente: 0.62,
    cielo: '#dbe9ff',
    tierra: '#332920',
  });

  const sueloT = ctx.superficie('cepillado', { color: '#242b3d', repetir: [4, 4], semilla: 5, material: { roughness: 0.44, metalness: 0.85 } });
  ctx.suelo({ material: sueloT });
  if (ctx.gpu && ctx.sueloEspejo) {
    ctx.sueloEspejo({ color: '#121622', rugosidad: 0.56, tam: 26, y: 0.002 });
  }

  // ---- Texturas PBR procedurales ----
  const cepAcero = ctx.texturas.cepillado({ color: ACERO, rugosidad: 0.28, semilla: 2, repetir: [2, 2] });
  const cepOro = ctx.texturas.cepillado({ color: ORO, rugosidad: 0.22, semilla: 7, repetir: [2, 2] });
  const ruidoOsc = ctx.texturas.ruido({ escala: 48, fuerza: 0.14, relieve: 4, color: '#3b4052', semilla: 11, rugosidad: 0.50, repetir: [2, 2] });

  const mAcero = new THREE.MeshPhysicalMaterial({ map: cepAcero.map, roughnessMap: cepAcero.roughnessMap, normalMap: cepAcero.normalMap, metalness: 1, roughness: 1, clearcoat: 0.35, anisotropy: 0.65 });
  const mOro = new THREE.MeshPhysicalMaterial({ map: cepOro.map, roughnessMap: cepOro.roughnessMap, normalMap: cepOro.normalMap, metalness: 1, roughness: 1, clearcoat: 0.25, anisotropy: 0.55 });
  const mBronce = ctx.mat.metal(BRONCE, { roughness: 0.26 });
  const mGrafito = new THREE.MeshStandardMaterial({ map: ruidoOsc.map, normalMap: ruidoOsc.normalMap, roughness: 0.52, metalness: 0.35 });
  const mRubi = ctx.mat.luz(RUBI, 2.8);
  const mLume = ctx.mat.luz('#7fffe0', 2.4);
  const mAcento = ctx.mat.luz(ACENTO, 2.2);
  const mZafiro = ctx.gpu
    ? ctx.mat.vidrio('#e8f2ff', { thickness: 0.12, ior: 1.76, roughness: 0.03, iridescence: 0.75, envMapIntensity: 1.9 })
    : new THREE.MeshPhysicalMaterial({ color: '#dceaff', transparent: true, opacity: 0.22, metalness: 0.15, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 2.0 });
  if (ctx.brilloBorde) ctx.brilloBorde(mZafiro, { color: '#cfe4ff', fuerza: 0.85 });

  // Helper para engranaje 3D con dientes reales (InstancedMesh)
  function crearEngranaje(radio, grosor, dientes, material, centroMaterial) {
    const g = new THREE.Group();
    const aro = new THREE.Mesh(new THREE.TorusGeometry(radio * 0.82, Math.max(0.03, radio * 0.14), 12, 40), material);
    aro.castShadow = true; aro.receiveShadow = true;
    g.add(aro);
    const eje = ctx.cilindroBisel(radio * 0.24, radio * 0.24, grosor * 1.5, material, 0.015, 24);
    eje.rotation.x = Math.PI / 2;
    g.add(eje);
    // 5 radios internos
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const rMesh = ctx.caja(radio * 0.78, radio * 0.09, grosor * 0.65, material, 0.012);
      rMesh.position.set(Math.cos(a) * radio * 0.42, Math.sin(a) * radio * 0.42, 0);
      rMesh.rotation.z = a;
      g.add(rMesh);
    }
    const dW = (2 * Math.PI * radio) / dientes * 0.46;
    const dH = radio * 0.18;
    const inst = ctx.instancias(new THREE.BoxGeometry(dH, dW, grosor * 0.86), material, dientes, (i, o) => {
      const a = (i / dientes) * Math.PI * 2;
      o.pos = [Math.cos(a) * (radio * 0.96), Math.sin(a) * (radio * 0.96), 0];
      o.rot = [0, 0, a];
    });
    g.add(inst);
    if (centroMaterial) {
      const rubi = ctx.cilindroBisel(radio * 0.11, radio * 0.11, grosor * 1.85, centroMaterial, 0.01, 18);
      rubi.rotation.x = Math.PI / 2;
      g.add(rubi);
    }
    return g;
  }

  // ---- Ensamblaje del reloj mecánico (vertical, orientado al lente) ----
  const reloj = new THREE.Group();
  reloj.position.set(0, 1.58, 0);
  escena.add(reloj);

  // Capa 0: Tapa trasera de titanio/grafito
  const tapa = new THREE.Group();
  const tapaDisc = ctx.cilindroBisel(1.06, 1.02, 0.16, mGrafito, 0.04, 56);
  tapaDisc.rotation.x = Math.PI / 2;
  tapa.add(tapaDisc);
  const anilloTras = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.055, 16, 56), mAcero);
  anilloTras.position.z = 0.07;
  tapa.add(anilloTras);
  const tornillos = ctx.instancias(new THREE.CylinderGeometry(0.036, 0.036, 0.05, 12), mOro, 8, (i, o) => {
    const a = (i / 8) * Math.PI * 2;
    o.pos = [Math.cos(a) * 0.92, Math.sin(a) * 0.92, 0.09];
    o.rot = [Math.PI / 2, 0, 0];
  });
  tapa.add(tornillos);
  reloj.add(tapa);

  // Capa 1: Platina principal con barril de resorte real (Mainspring)
  const platina = new THREE.Group();
  const basePlate = ctx.cilindroBisel(0.95, 0.95, 0.09, mAcero, 0.02, 48);
  basePlate.rotation.x = Math.PI / 2;
  platina.add(basePlate);
  // Espiral interna del resorte real
  const barril = new THREE.Group();
  barril.position.set(-0.32, 0.28, 0.12);
  const barrilAro = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.038, 12, 36), mBronce);
  barril.add(barrilAro);
  const springPts = [];
  for (let i = 0; i <= 90; i++) {
    const p = i / 90;
    const ang = p * Math.PI * 8.5;
    const rad = 0.05 + p * 0.24;
    springPts.push(new THREE.Vector3(Math.cos(ang) * rad, Math.sin(ang) * rad, 0.02));
  }
  const springGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(springPts), 140, 0.012, 8, false);
  const springMesh = new THREE.Mesh(springGeo, mAcero);
  barril.add(springMesh);
  platina.add(barril);
  reloj.add(platina);

  // Capa 2: Tren de engranajes de latón/oro
  const tren = new THREE.Group();
  const gearCenter = crearEngranaje(0.38, 0.06, 28, mOro, mRubi);
  gearCenter.position.set(0.02, -0.02, 0);
  const gearThird = crearEngranaje(0.24, 0.05, 18, mBronce, mRubi);
  gearThird.position.set(0.46, 0.28, 0.03);
  const gearFourth = crearEngranaje(0.20, 0.05, 15, mOro, mRubi);
  gearFourth.position.set(0.42, -0.34, 0.04);
  tren.add(gearCenter, gearThird, gearFourth);
  reloj.add(tren);

  // Capa 3: Rueda de escape + Volante regulador con espiral vivo (8 latidos/s)
  const escapeGrp = new THREE.Group();
  const escapeWheel = crearEngranaje(0.22, 0.045, 15, mAcento, mRubi);
  escapeWheel.position.set(-0.34, -0.34, 0);
  escapeGrp.add(escapeWheel);
  const volante = new THREE.Group();
  volante.position.set(0.0, -0.44, 0.09);
  const volAro = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.028, 14, 42), mOro);
  volante.add(volAro);
  const volBar = ctx.caja(0.54, 0.045, 0.025, mOro, 0.008);
  volante.add(volBar);
  const volRubi = ctx.cilindroBisel(0.05, 0.05, 0.07, mRubi, 0.01, 16);
  volRubi.rotation.x = Math.PI / 2;
  volante.add(volRubi);
  const hairPts = [];
  for (let i = 0; i <= 70; i++) {
    const p = i / 70;
    const ang = p * Math.PI * 6;
    const rad = 0.04 + p * 0.17;
    hairPts.push(new THREE.Vector3(Math.cos(ang) * rad, Math.sin(ang) * rad, 0.025));
  }
  const hairMesh = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hairPts), 100, 0.007, 6, false),
    mLume
  );
  volante.add(hairMesh);
  escapeGrp.add(volante);
  reloj.add(escapeGrp);

  // Capa 4: Carátula esqueletada + índices luminosos + manecillas
  const caratula = new THREE.Group();
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(1.03, 0.075, 18, 64), mAcero);
  caratula.add(bezel);
  const indices = ctx.instancias(new THREE.BoxGeometry(0.036, 0.13, 0.035), mLume, 12, (i, o) => {
    const a = (i / 12) * Math.PI * 2;
    o.pos = [Math.cos(a) * 0.85, Math.sin(a) * 0.85, 0.03];
    o.rot = [0, 0, a - Math.PI / 2];
  });
  caratula.add(indices);
  const manHora = new THREE.Group();
  const mh = ctx.caja(0.055, 0.46, 0.028, mAcero, 0.01); mh.position.y = 0.18;
  manHora.add(mh);
  const manMin = new THREE.Group();
  const mm = ctx.caja(0.036, 0.68, 0.028, mLume, 0.008); mm.position.y = 0.28;
  manMin.add(mm);
  const manSeg = new THREE.Group();
  const ms = ctx.caja(0.018, 0.78, 0.022, mAcento, 0.004); ms.position.y = 0.26;
  manSeg.add(ms);
  caratula.add(manHora, manMin, manSeg);
  // Corona lateral
  const corona = ctx.cilindroBisel(0.11, 0.11, 0.18, mOro, 0.02, 20);
  corona.rotation.z = Math.PI / 2;
  corona.position.set(1.12, 0, 0);
  caratula.add(corona);
  reloj.add(caratula);

  // Capa 5: Cristal de zafiro protector
  const cristal = new THREE.Group();
  const zafiro = ctx.cilindroBisel(0.99, 0.99, 0.045, mZafiro, 0.015, 56);
  zafiro.rotation.x = Math.PI / 2;
  cristal.add(zafiro);
  reloj.add(cristal);

  // Líneas guía del eje explotado
  const ejeMat = new THREE.LineDashedMaterial({ color: '#ff9661', dashSize: 0.12, gapSize: 0.08, transparent: true, opacity: 0.65 });
  const ejeGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, -1.6), new THREE.Vector3(0, 0, 1.9)]);
  const ejeLine = new THREE.Line(ejeGeo, ejeMat);
  ejeLine.computeLineDistances();
  reloj.add(ejeLine);

  // Sombra de contacto + motas de luz cálidas para bokeh
  ctx.sombraContacto([0, 0.01, 0], { radio: 1.55, opacidad: 0.68 });
  const motas = ctx.particulas({
    tipo: 'motas', cantidad: 48, centro: [0, 1.8, -1.4], zona: [6.5, 4.5, 3.8],
    colores: ['#ffd096', '#8ec5ff', '#ff7a4d'], tam: 0.055, velocidad: 0.16, intensidad: 1.8, semilla: 21,
  });

  // ---- Cámara dinámica con cortes rápidos en 0–3 s y macro en el volante ----
  const cam = ctx.camaraPorClaves([
    { t: 0, pos: [1.5, 1.8, 4.9], mira: [0, 1.58, 0], fov: 36, apertura: 0.28 },
    { t: tOpen0, pos: [-2.4, 2.0, 5.2], mira: [0, 1.58, 0.2], fov: 35, apertura: 0.34, ease: 'salida' },
    { t: tOpen1, pos: [5.4, 1.9, 4.3], mira: [0, 1.58, 0.2], fov: 37, apertura: 0.32, ease: 'suave' },
    { t: tTrain, pos: [5.3, 2.15, 3.9], mira: [0.05, 1.55, 0.25], fov: 36, apertura: 0.4, ease: 'suave' },
    { t: tEscape, pos: [-2.8, 1.25, 3.3], mira: [-0.2, 1.25, 0.45], fov: 30, apertura: 0.72, ease: 'suave' },
    { t: tMacro, pos: [0.45, 1.22, 2.7], mira: [0.0, 1.18, 0.55], fov: 27, apertura: 0.85, ease: 'suave' },
    { t: tVol, pos: [-3.4, 1.85, 4.2], mira: [0, 1.58, 0.15], fov: 34, apertura: 0.4, ease: 'suave' },
    { t: tClose, pos: [1.8, 1.9, 4.8], mira: [0, 1.58, 0], fov: 35, apertura: 0.28, ease: 'suave' },
    { t: tEnd, pos: [-0.6, 1.72, 4.35], mira: [0, 1.58, 0], fov: 33, apertura: 0.24, ease: 'suave' },
  ], { deriva: 0.045, continuo: false });

  // ---- Rótulos técnicos en banda media segura (nunca chocan con TopBanner ni AnimatedCaptions) ----
  const rResorte = ctx.rotulo({ texto: 'RESORTE REAL', sub: 'energía enrollada', num: 1, en: barril, fijo: [0.30, 0.28], tema: 'oscuro', acento: ACENTO, tam: 25 });
  const rTren = ctx.rotulo({ texto: 'ENGRANAJES', sub: 'reparten la fuerza', num: 2, en: gearThird, fijo: [0.32, 0.28], tema: 'oscuro', acento: ORO, tam: 25 });
  const rEscape = ctx.rotulo({ texto: 'ESCAPE', sub: '8 golpes por seg', num: 3, en: escapeWheel, fijo: [0.28, 0.29], tema: 'oscuro', acento: ACENTO, tam: 25 });
  const rVolante = ctx.rotulo({ texto: 'VOLANTE', sub: '28.800 alt/hora', num: 4, en: volante, fijo: [0.30, 0.28], tema: 'oscuro', acento: '#7fffe0', tam: 25 });

  const momentos = [
    { t: 0.4, nombre: 'Gancho inicial' },
    { t: Math.min(tOpen1 + 0.5, tEnd * 0.25), nombre: 'Despiece por ejes' },
    { t: Math.min(tTrain + 1.0, tEnd * 0.45), nombre: 'Tren de engranajes' },
    { t: Math.min(tMacro + 0.8, tEnd * 0.62), nombre: 'Macro escape/volante' },
    { t: Math.min(tClose + 1.0, tEnd * 0.85), nombre: 'Reensamblaje' },
    { t: Math.max(0.5, tEnd - 0.6), nombre: 'Hero final' },
  ];

  return {
    momentos,
    pintar(t) {
      // Factor de explosión axial: abre tras tOpen0 y se vuelve a ensamblar en tClose
      const open = ctx.entre(t, tOpen0, tOpen1 + 0.45, 'salidaFuerte');
      const close = ctx.entre(t, tClose - 0.5, tClose + 1.6, 'suaveFuerte');
      const exp = Math.max(0, open * (1 - close));

      tapa.position.z = -1.25 * exp - 0.22;
      platina.position.z = -0.52 * exp - 0.08;
      tren.position.z = 0.08 * exp + 0.04;
      escapeGrp.position.z = 0.62 * exp + 0.14;
      caratula.position.z = 1.15 * exp + 0.25;
      cristal.position.z = 1.68 * exp + 0.36;
      ejeMat.opacity = exp * 0.68;

      // Rotación mecánica real (volante oscila a 4 Hz = 8 alternancias/s = 28.800/h)
      reloj.rotation.y = Math.sin(t * 0.35) * 0.14 + ctx.entre(t, 0, tOpen0, 'salida') * -0.18;
      reloj.position.y = 1.58 + Math.sin(t * 1.1) * 0.045;
      gearCenter.rotation.z = -t * 0.72;
      gearThird.rotation.z = t * 1.44;
      gearFourth.rotation.z = -t * 2.16;
      barril.rotation.z = -t * 0.28;
      // Paso discreto de 8 golpes por segundo en rueda de escape y segundero
      const beatStep = Math.floor(t * 8) / 8;
      escapeWheel.rotation.z = -beatStep * (Math.PI * 2 / 15) * 3;
      volante.rotation.z = Math.sin(t * Math.PI * 8) * 1.05;
      manHora.rotation.z = -(t * 0.08 + 0.8);
      manMin.rotation.z = -(t * 0.38 + 2.2);
      manSeg.rotation.z = -beatStep * (Math.PI * 2 / 18);

      motas.pintar(t, 1);
      cam(t);

      // Rótulos técnicos sincronizados a la narración (sin solapar con TopBanner ni captions)
      rResorte.mostrar(ctx.entre(t, tOpen1, tOpen1 + 0.6) - ctx.entre(t, tTrain - 0.3, tTrain + 0.1));
      rTren.mostrar(ctx.entre(t, tTrain, tTrain + 0.6) - ctx.entre(t, tEscape - 0.3, tEscape + 0.1));
      rEscape.mostrar(ctx.entre(t, tEscape, tEscape + 0.6) - ctx.entre(t, tVol - 0.3, tVol + 0.1));
      rVolante.mostrar(ctx.entre(t, tVol, tVol + 0.6) - ctx.entre(t, tClose - 0.4, tClose));
    },
  };
}
`;
}

function buildGenericMotion3DEscenaJs({ durationSec, beats, title, topic, palette, styleId }) {
  const bJson = JSON.stringify(beats.map((b) => Number(Number(b).toFixed(2))));
  const safeTitle = JSON.stringify(String(title || "Motion 3D").slice(0, 48));
  const safeTopic = JSON.stringify(String(topic || styleId).slice(0, 120));
  return `// IAvideoPlataform · motion_3d_studio · Arquetipo ${styleId}
// Tema: ${safeTopic}
const DURACION = ${durationSec.toFixed(2)};
const BEATS = ${bJson};

export const ajustes = {
  duracion: DURACION,
  formato: '9:16',
  fps: 30,
  titulo: ${safeTitle},
  post: {
    tonemap: 'aces',
    exposicion: 1.08,
    bloom: { fuerza: 0.45, radio: 0.55, umbral: 1.5 },
    ao: { fuerza: 1.05, radio: 0.32 },
    dof: { apertura: 0.32, foco: null, max: 14 },
    grano: 0.032,
    vineta: 0.34,
    aberracion: 0.7,
    grado: { contraste: 1.06, saturacion: 1.06, sombras: '#1a2740', luces: '#ffd9ad', mezcla: 0.14 },
  },
};

export function crear(THREE, ctx) {
  const { escena } = ctx;
  const BG = ${JSON.stringify(palette.bg60)}, MID = ${JSON.stringify(palette.mid30)}, ACC = ${JSON.stringify(palette.accent10)};
  ctx.fondo({ tipo: 'radial', centro: '#25314a', medio: BG, borde: '#080b12', y: 0.46, radio: 0.9 });
  ctx.niebla(BG, 11, 28);
  ctx.entornoEstudio({
    fondo: BG, suelo: '#0d1018', intensidad: 1.05,
    paneles: [
      { pos: [-5, 4, 5], tam: [4, 6], color: '#fff2de', fuerza: 3.4 },
      { pos: [6, 3, 1], tam: [1.5, 7], color: '#ffffff', fuerza: 4.0 },
      { pos: [0, 3, -7], tam: [8, 2], color: ACC, fuerza: 3.2 },
    ],
  });
  ctx.luces.producto({ centro: [0, 1.5, 0], direccion: [-3, 6, 4.5], fuerzaClave: 5.2, recortes: [ACC, '#8ec5ff'], fuerzaRecorte: 16 });
  ctx.suelo({ material: ctx.superficie('cepillado', { color: '#1a202e', repetir: [4, 4], semilla: 4, material: { roughness: 0.45, metalness: 0.8 } }) });

  const hero = new THREE.Group();
  hero.position.set(0, 1.5, 0);
  const core = ctx.caja(1.2, 1.2, 1.2, ctx.mat.metal(MID, { roughness: 0.28 }), 0.12);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.08, 16, 48), ctx.mat.luz(ACC, 2.2));
  const orb = ctx.esfera(0.32, ctx.mat.metal('#e6e8ec', { roughness: 0.18 }));
  orb.position.set(0, 0.95, 0);
  hero.add(core, ring, orb);
  escena.add(hero);
  ctx.sombraContacto([0, 0.01, 0], { radio: 1.5, opacidad: 0.65 });
  const motas = ctx.particulas({ tipo: 'motas', cantidad: 36, centro: [0, 1.7, -1.2], zona: [6, 4, 3], color: ACC, tam: 0.055, velocidad: 0.18, intensidad: 1.6, semilla: 9 });

  const cam = ctx.camaraPorClaves([
    { t: 0, pos: [2.2, 2.0, 5.2], mira: [0, 1.5, 0], fov: 36, apertura: 0.3 },
    { t: BEATS[1] ?? 1.45, pos: [-2.6, 1.8, 4.8], mira: [0, 1.5, 0], fov: 34, apertura: 0.35 },
    { t: DURACION * 0.5, pos: [3.2, 2.3, 4.1], mira: [0, 1.55, 0], fov: 33, apertura: 0.45 },
    { t: DURACION, pos: [-1.2, 1.9, 4.7], mira: [0, 1.5, 0], fov: 34, apertura: 0.28 },
  ], { deriva: 0.045, continuo: false });

  return {
    momentos: [
      { t: 0.4, nombre: 'Inicio' },
      { t: DURACION * 0.35, nombre: 'Desarrollo' },
      { t: DURACION * 0.7, nombre: 'Climax' },
      { t: Math.max(0.5, DURACION - 0.6), nombre: 'Cierre' },
    ],
    pintar(t) {
      hero.rotation.y = t * 0.55;
      ring.rotation.x = t * 0.85;
      ring.rotation.y = Math.sin(t * 0.7) * 0.45;
      orb.position.y = 1.05 + Math.sin(t * 2.2) * 0.14;
      motas.pintar(t, 1);
      cam(t);
    },
  };
}
`;
}

function buildNightCityEscenaJs({ durationSec, beats, title, topic, palette, styleId }) {
  const bJson = JSON.stringify(beats.map((b) => Number(Number(b).toFixed(2))));
  const safeTitle = JSON.stringify(String(title || "Ciudad Nocturna").slice(0, 48));
  const safeTopic = JSON.stringify(String(topic || styleId).slice(0, 120));
  const isLighthouse = /faro|fresnel|niebla|lente|barco|tormenta|costa/.test(normalizeText(`${title} ${topic}`));
  if (isLighthouse) {
    return `// IAvideoPlataform · motion_3d_studio · Arquetipo ${styleId} (Faro Fresnel nocturno)
// Tema: ${safeTopic}
const DURACION = ${durationSec.toFixed(2)};
const BEATS = ${bJson};

export const ajustes = {
  duracion: DURACION,
  formato: '9:16',
  fps: 30,
  titulo: ${safeTitle},
  post: {
    tonemap: 'aces',
    exposicion: 1.12,
    bloom: { fuerza: 0.56, radio: 0.62, umbral: 1.15 },
    ao: { fuerza: 1.0, radio: 0.35 },
    dof: { apertura: 0.25, foco: null, max: 12 },
    maqueta: { fuerza: 0.28, foco: 0.52, ancho: 0.26 },
    grano: 0.032,
    vineta: 0.34,
    aberracion: 0.7,
    grado: { contraste: 1.09, saturacion: 1.12, temperatura: -0.08, sombras: '#0d1e3a', luces: '#ffd48a', mezcla: 0.16 },
  },
};

export function crear(THREE, ctx) {
  const { escena } = ctx;
  const BG = ${JSON.stringify(palette.bg60)}, ACC = ${JSON.stringify(palette.accent10)};
  ctx.fondo({ tipo: 'radial', centro: '#1a3460', medio: BG, borde: '#040914', y: 0.44, radio: 0.94 });
  ctx.niebla('#0b162c', 10, 30);
  ctx.luces.noche({ luna: 2.3, ambiente: 0.42, cielo: '#4a70b4', tierra: '#0c1526', direccion: [-4, 7, 4] });
  ctx.entornoEstudio({
    fondo: '#0d1a34', suelo: '#08111f', intensidad: 0.95,
    paneles: [
      { pos: [-5, 3, 5], tam: [4, 5], color: '#ffcb7e', fuerza: 2.8 },
      { pos: [6, 4, 2], tam: [3, 6], color: '#7cc8ff', fuerza: 2.5 },
    ],
  });

  // Mar nocturno con olas/espuma visibles y detalle para textura costera
  const seaMat = new THREE.MeshPhysicalMaterial({
    color: '#0d315c', roughness: 0.24, metalness: 0.35, clearcoat: 0.85,
  });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(42, 42, 24, 24), seaMat);
  sea.rotation.x = -Math.PI / 2;
  escena.add(sea);

  // Anillos de espuma y crestas de ola iluminadas por la luna
  const foamRings = [];
  for (let r = 0; r < 6; r++) {
    const fm = new THREE.Mesh(
      new THREE.TorusGeometry(1.95 + r * 0.95, 0.032 + (r % 2) * 0.015, 8, 48),
      new THREE.MeshBasicMaterial({ color: r % 2 === 0 ? '#7cc4ff' : '#d6e9ff', transparent: true, opacity: 0.38 - r * 0.04 })
    );
    fm.rotation.x = Math.PI / 2;
    fm.position.y = 0.025;
    escena.add(fm);
    foamRings.push(fm);
  }
  // Cielo estrellado discreto para riqueza de textura nocturna
  const starGeo = new THREE.BufferGeometry();
  const starPts = [];
  const starRnd = ctx.azar(42);
  for (let i = 0; i < 140; i++) {
    starPts.push((starRnd() - 0.5) * 28, 3.2 + starRnd() * 11.0, -7.5 - starRnd() * 8.0);
  }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPts, 3));
  escena.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: '#dbeafe', size: 0.09, transparent: true, opacity: 0.82 })));

  // Peñones lejanos en el horizonte
  [[-5.2, -5.8, 1.8], [4.6, -6.2, 2.2], [0.8, -8.5, 2.8]].forEach(([rx, rz, rs]) => {
    const hRock = new THREE.Mesh(
      new THREE.ConeGeometry(rs, rs * 0.85, 7),
      new THREE.MeshStandardMaterial({ color: '#1b2b45', roughness: 0.9 })
    );
    hRock.position.set(rx, rs * 0.3, rz);
    escena.add(hRock);
  });

  // Peñón rocoso
  const rock = new THREE.Mesh(
    new THREE.DodecahedronGeometry(1.55, 1),
    new THREE.MeshStandardMaterial({ color: '#2b3140', roughness: 0.92, metalness: 0.05 })
  );
  rock.scale.set(1.25, 0.55, 1.15);
  rock.position.set(0, 0.28, 0);
  escena.add(rock);

  // Torre del faro (franjas blanco/rojo)
  const lh = new THREE.Group();
  lh.position.set(0, 0.72, 0);
  const segColors = ['#f0eee8', '#c63b32', '#f0eee8', '#c63b32', '#f0eee8'];
  segColors.forEach((col, idx) => {
    const rBot = 0.66 - idx * 0.075;
    const rTop = 0.66 - (idx + 1) * 0.075;
    const seg = new THREE.Mesh(
      new THREE.CylinderGeometry(rTop, rBot, 0.72, 24),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.58 })
    );
    seg.position.y = 0.36 + idx * 0.7;
    lh.add(seg);
  });
  // Balcón y cúpula
  const gallery = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.4, 0.14, 24),
    new THREE.MeshStandardMaterial({ color: '#1b2230', roughness: 0.42, metalness: 0.65 })
  );
  gallery.position.y = 3.92;
  lh.add(gallery);
  const cap = new THREE.Mesh(
    new THREE.ConeGeometry(0.42, 0.48, 24),
    new THREE.MeshStandardMaterial({ color: '#b8322a', roughness: 0.38, metalness: 0.35 })
  );
  cap.position.y = 4.92;
  lh.add(cap);

  // Lente de Fresnel con anillos escalonados giratorios
  const lensGrp = new THREE.Group();
  lensGrp.position.y = 4.35;
  const lamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 16, 16),
    ctx.mat.luz('#fff4c4', 4.6)
  );
  lensGrp.add(lamp);
  for (let r = 0; r < 4; r++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.24 + r * 0.045, 0.025, 10, 28),
      new THREE.MeshStandardMaterial({ color: '#a8e6ff', emissive: '#ffd27d', emissiveIntensity: 0.9, roughness: 0.12, metalness: 0.25 })
    );
    ring.rotation.y = r * 0.18;
    ring.position.z = 0.18;
    lensGrp.add(ring);
  }
  // Haz paralelo doble (cono suave translúcido)
  const beamGeo = new THREE.ConeGeometry(1.15, 7.2, 24, 1, true);
  beamGeo.rotateX(Math.PI / 2);
  beamGeo.translate(0, 0, 3.65);
  const beamMat = new THREE.MeshBasicMaterial({
    color: '#ffe59c', transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const beamA = new THREE.Mesh(beamGeo, beamMat);
  const beamB = new THREE.Mesh(beamGeo, beamMat);
  beamB.rotation.y = Math.PI;
  lensGrp.add(beamA, beamB);
  lh.add(lensGrp);
  ctx.practica([0, 5.05, 0], { color: '#ffd98e', intensidad: 3.4, distancia: 8.5, bombilla: false });
  escena.add(lh);

  // Barco pesquero rojo navegando en el agua
  const boat = new THREE.Group();
  const hull = ctx.caja(1.15, 0.28, 0.48, new THREE.MeshStandardMaterial({ color: '#c43e33', roughness: 0.52 }), 0.06);
  hull.position.y = 0.14;
  const cabin = ctx.caja(0.42, 0.34, 0.36, new THREE.MeshStandardMaterial({ color: '#ece9e2', roughness: 0.6 }), 0.03);
  cabin.position.set(-0.18, 0.42, 0);
  const bowLight = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), ctx.mat.luz('#ffdd8a', 3.4));
  bowLight.position.set(0.55, 0.34, 0);
  boat.add(hull, cabin, bowLight);
  boat.position.set(-2.35, 0.04, 2.05);
  escena.add(boat);

  const motas = ctx.particulas({ tipo: 'motas', cantidad: 52, centro: [0, 3.1, 0], zona: [7, 5.5, 4.5], color: '#d8e8ff', tam: 0.055, velocidad: 0.2, intensidad: 1.5, semilla: 7 });

  const cam = ctx.camaraPorClaves([
    { t: 0, pos: [2.8, 3.0, 7.6], mira: [0, 3.1, 0], fov: 40, apertura: 0.2 },
    { t: BEATS[1] ?? 1.4, pos: [-3.1, 2.4, 7.2], mira: [-0.2, 2.8, 0.4], fov: 39, apertura: 0.25 },
    { t: DURACION * 0.45, pos: [1.65, 4.9, 3.6], mira: [0, 4.95, 0], fov: 34, apertura: 0.38 },
    { t: DURACION * 0.72, pos: [-3.4, 2.0, 6.4], mira: [-0.6, 1.9, 0.8], fov: 40, apertura: 0.22 },
    { t: DURACION, pos: [2.1, 3.4, 8.2], mira: [0, 2.9, 0], fov: 42, apertura: 0.2 },
  ], { deriva: 0.035, continuo: false });

  return {
    momentos: [
      { t: 0.4, nombre: 'Faro en tormenta' },
      { t: DURACION * 0.45, nombre: 'Lente Fresnel' },
      { t: DURACION * 0.72, nombre: 'Barco guiado' },
      { t: Math.max(0.5, DURACION - 0.6), nombre: 'Haz paralelo' },
    ],
    pintar(t) {
      lensGrp.rotation.y = t * 0.95;
      foamRings.forEach((fm, idx) => {
        const s = 1 + ((t * 0.14 + idx * 0.18) % 0.45);
        fm.scale.set(s, s, 1);
      });
      boat.position.y = 0.04 + Math.sin(t * 2.1) * 0.07;
      boat.rotation.z = Math.sin(t * 1.7) * 0.08;
      boat.position.x = -2.55 + Math.sin(t * 0.22) * 0.85;
      motas.pintar(t, 1);
      cam(t);
    },
  };
}
`;
  }
  return `// IAvideoPlataform · motion_3d_studio · Arquetipo ${styleId}
// Tema: ${safeTopic}
const DURACION = ${durationSec.toFixed(2)};
const BEATS = ${bJson};

export const ajustes = {
  duracion: DURACION,
  formato: '9:16',
  fps: 30,
  titulo: ${safeTitle},
  post: {
    tonemap: 'aces',
    exposicion: 1.08,
    bloom: { fuerza: 0.48, radio: 0.58, umbral: 1.35 },
    ao: { fuerza: 1.1, radio: 0.35 },
    dof: { apertura: 0.35, foco: null, max: 14 },
    maqueta: { fuerza: ${styleId === "07-maqueta-nocturna" ? "0.65" : "0.18"}, foco: 0.52, ancho: 0.22 },
    grano: 0.036,
    vineta: 0.38,
    aberracion: 0.85,
    grado: { contraste: 1.08, saturacion: 1.1, temperatura: -0.05, sombras: '#12203e', luces: '#ffca8a', mezcla: 0.16 },
  },
};

export function crear(THREE, ctx) {
  const { escena } = ctx;
  const BG = ${JSON.stringify(palette.bg60)}, ACC = ${JSON.stringify(palette.accent10)};
  ctx.fondo({ tipo: 'radial', centro: '#1e315c', medio: BG, borde: '#050812', y: 0.44, radio: 0.92 });
  ctx.niebla('#0b1428', 9, 26);
  ctx.luces.noche({ luna: 2.2, ambiente: 0.35, cielo: '#4668a8', tierra: '#0e1320', direccion: [-4, 7, 3] });
  ctx.entornoEstudio({
    fondo: '#0d1730', suelo: '#080c16', intensidad: 0.9,
    paneles: [
      { pos: [-6, 2.5, -5], tam: [6, 3], color: '#ff9e64', fuerza: 2.8 },
      { pos: [6, 4, 4], tam: [3, 6], color: '#6ec6ff', fuerza: 2.4 },
    ],
  });
  ctx.suelo({ material: ctx.superficie('asfalto', { color: '#171c29', repetir: [6, 6], semilla: 3, material: { roughness: 0.42 } }) });

  const winTex = ctx.textura2d(128, 256, (g, w, h) => {
    g.fillStyle = '#070b14'; g.fillRect(0, 0, w, h);
    const rnd = ctx.azar(19);
    for (let y = 0; y < 12; y++) for (let x = 0; x < 4; x++) {
      if (rnd() < 0.58) {
        g.fillStyle = rnd() < 0.2 ? '#8ad8ff' : '#ffd28e';
        g.fillRect(x * 32 + 6, y * 21 + 4, 20, 13);
      }
    }
  });
  const towerHeights = [0.95, 1.55, 2.3, 3.15, 4.2];
  const towers = [];
  towerHeights.forEach((th, i) => {
    const grp = new THREE.Group();
    const isHero = i === towerHeights.length - 1;
    const matT = new THREE.MeshPhysicalMaterial({
      color: '#1b2a4a', emissiveMap: winTex, emissive: '#ffffff', emissiveIntensity: isHero ? 1.5 : 1.0,
      metalness: 0.6, roughness: 0.22, clearcoat: 0.7,
    });
    const body = ctx.caja(0.92, th, 0.92, matT, 0.04);
    body.position.y = th / 2;
    const crown = ctx.caja(0.98, 0.06, 0.98, ctx.mat.luz(isHero ? ACC : '#46e2ff', isHero ? 3.2 : 2.1), 0.015);
    crown.position.y = th + 0.03;
    grp.add(body, crown);
    grp.position.set(-2.4 + i * 1.2, 0, -0.4 + (i % 2) * 0.35);
    escena.add(grp);
    towers.push({ grp, th, delay: i * 0.45 });
  });

  // Farolas prácticas con bombillas cálidas
  for (let i = -2; i <= 2; i++) {
    ctx.practica([i * 1.4, 0.85, 1.45], { color: '#ffc987', intensidad: 1.8, distancia: 4.2, bombilla: true, radio: 0.06, brillo: 4 });
  }
  const motas = ctx.particulas({ tipo: 'motas', cantidad: 44, centro: [0, 2.2, -1], zona: [7, 5, 4], color: ACC, tam: 0.06, velocidad: 0.14, intensidad: 1.7, semilla: 12 });

  const cam = ctx.camaraPorClaves([
    { t: 0, pos: [2.8, 1.6, 5.8], mira: [0, 1.6, 0], fov: 36, apertura: 0.3 },
    { t: BEATS[1] ?? 1.45, pos: [-3.2, 2.2, 5.6], mira: [0.3, 1.7, 0], fov: 35, apertura: 0.38 },
    { t: DURACION * 0.52, pos: [4.2, 2.8, 4.9], mira: [1.1, 2.2, -0.2], fov: 34, apertura: 0.46 },
    { t: DURACION, pos: [-1.8, 2.5, 6.2], mira: [0.5, 2.0, 0], fov: 36, apertura: 0.3 },
  ], { deriva: 0.04, continuo: false });

  return {
    momentos: [
      { t: 0.4, nombre: 'Horizonte inicial' },
      { t: DURACION * 0.35, nombre: 'Torre en ascenso' },
      { t: DURACION * 0.7, nombre: 'Skyline iluminado' },
      { t: Math.max(0.5, DURACION - 0.6), nombre: 'Cierre nocturno' },
    ],
    pintar(t) {
      towers.forEach(({ grp, delay }) => {
        const s = Math.max(0.08, ctx.muelle(t, 0.2 + delay, { frecuencia: 1.8, amortigua: 6 }));
        grp.scale.y = s;
      });
      motas.pintar(t, 1);
      cam(t);
    },
  };
}
`;
}

/**
 * Construye `motion3d/escena.js`, `motion3d/ficha.json` y el array `scenes` de Remotion
 * alineados al milisegundo con `timestamps.json`.
 */
export function buildMotion3DStoryboardAndScene({
  slug,
  projectDir,
  styleId = "",
  topic = "",
  title = "",
  genre = "ciencia",
  scriptText = "",
  words = [],
  durationMs = 28000,
  quality = "final",
} = {}) {
  const chosen = selectMotion3DStyle({ topic, genre, explicitStyle: styleId });
  const durationSec = Number(Math.max(4, Number(durationMs || 28000) / 1000).toFixed(2));
  const outDir = path.join(projectDir, "motion3d");
  fs.mkdirSync(outDir, { recursive: true });

  const { segments } = buildBeatSegments(words, durationMs, chosen.styleId, `${topic} ${scriptText}`);
  const beatMarkersSec = segments.map((s) => Number((s.start_ms / 1000).toFixed(2)));

  const isWatch = /reloj|latid|volante|escape|resorte|mecanico/.test(normalizeText(`${topic} ${title} ${scriptText}`));
  const isNightCity = chosen.styleId === "05-datos-en-rascacielos" || chosen.styleId === "07-maqueta-nocturna";
  const escenaCode =
    chosen.styleId === "04-vista-explotada" && isWatch
      ? buildWatchExplodedEscenaJs({ durationSec, beats: beatMarkersSec, title, topic })
      : isNightCity
        ? buildNightCityEscenaJs({ durationSec, beats: beatMarkersSec, title, topic, palette: chosen.palette, styleId: chosen.styleId })
        : buildGenericMotion3DEscenaJs({
            durationSec,
            beats: beatMarkersSec,
            title,
            topic,
            palette: chosen.palette,
            styleId: chosen.styleId,
          });

  const escenaPath = path.join(outDir, "escena.js");
  const fichaPath = path.join(outDir, "ficha.json");
  const baseVideoRel = `/proyectos/${slug}/motion3d/base_3d.mp4`;
  const medirSummaryRel = `/proyectos/${slug}/motion3d/medidas/medidas.json`;

  const fichaData = {
    slug,
    styleId: chosen.styleId,
    label: chosen.label,
    title: title || topic,
    topic,
    genre,
    format: "9:16",
    fps: 30,
    durationSec,
    quality,
    palette: chosen.palette,
    beatMarkersSec,
    engineLocked: "motor/pagina/motor.js",
    createdAt: new Date().toISOString(),
  };

  fs.writeFileSync(escenaPath, escenaCode, "utf8");
  fs.writeFileSync(fichaPath, JSON.stringify(fichaData, null, 2), "utf8");

  const scenes = segments.map((seg, idx) => {
    const progress = segments.length > 1 ? idx / (segments.length - 1) : 1;
    const zoneTag =
      idx <= 1 ? "hero" : progress < 0.45 ? "exploded" : progress < 0.8 ? "macro" : "finale";
    const narrativeRole =
      idx === 0 ? "hook" : idx === 1 ? "hook_escalate" : idx === segments.length - 1 ? "payoff" : progress > 0.65 ? "climax" : "build";
    const tensionLevel = Number((0.68 + Math.sin(progress * Math.PI * 0.85) * 0.28).toFixed(2));
    return {
      scene_order: seg.scene_order,
      start_ms: seg.start_ms,
      end_ms: seg.end_ms,
      render_lane: "motion_3d_studio",
      render_engine: "motion_3d_studio",
      background_id: `motion3d_${chosen.styleId}_${zoneTag}`,
      camera_motion: seg.camera_motion,
      shot_type: seg.shot_type,
      lighting: chosen.styleId.includes("nocturn") || chosen.styleId.includes("rascacielos") ? "night" : "studio",
      transition: seg.transition,
      banner_text: seg.banner_text,
      banner_style: idx === 0 ? "ribbon_yellow" : idx % 2 === 0 ? "ribbon_orange" : "ribbon_blue",
      sfx_cue: seg.sfx_cue,
      narration_excerpt: seg.narration_excerpt,
      retention_meta: { narrativeRole, tensionLevel },
      is_approved: true,
      characters_json: [],
      motion_3d_spec: {
        styleId: MOTION3D_STYLE_IDS.has(chosen.styleId) ? chosen.styleId : "04-vista-explotada",
        baseVideoPath: baseVideoRel,
        escenaPath: `/proyectos/${slug}/motion3d/escena.js`,
        fichaPath: `/proyectos/${slug}/motion3d/ficha.json`,
        assetId: `motion3d_${slug}`,
        quality,
        durationSec,
        beatMarkersSec,
        medirSummaryPath: medirSummaryRel,
      },
    };
  });

  return {
    styleId: chosen.styleId,
    label: chosen.label,
    palette: chosen.palette,
    durationSec,
    beatMarkersSec,
    escenaPath,
    fichaPath,
    scenes,
  };
}
