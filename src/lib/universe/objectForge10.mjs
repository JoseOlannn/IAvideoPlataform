/**
 * IAvideoPlataform 10.0 — Autonomous Object & Creature Forge.
 * Crea objetos y criaturas originales en las 13 categorías requeridas:
 *   sword | tool | vehicle | machine | furniture | scifi_weapon | tech_device |
 *   animal | fantasy_creature | plant | monumental_door | historical_artifact | futuristic_tech
 *
 * Incluye geometría multi-parte real, materiales PBR, escala, AABB de colisión,
 * comportamiento animado, identityHash y exportación real `.glb`.
 */

import crypto from "node:crypto";
import path from "node:path";
import {
  DEFAULT_UNIVERSE_ROOT,
  registerObjectAsset,
} from "./creativeUniverseMemory.mjs";
import { traceGenerativeAssetRun } from "./generativePipeline.mjs";
import { buildObjectGlb, validateGlbBinary } from "./glbBuilder.mjs";

export const OBJECT_CATEGORIES_10 = [
  "sword",
  "tool",
  "vehicle",
  "machine",
  "furniture",
  "scifi_weapon",
  "tech_device",
  "animal",
  "fantasy_creature",
  "plant",
  "monumental_door",
  "historical_artifact",
  "futuristic_tech",
];

const CATEGORY_DEFAULTS = {
  sword: { label: "Espada Forjada", scale: 1.0, behavior: "hover", materialType: "forged_steel", primary: "#CBD5E1", accent: "#F59E0B", half: [0.28, 0.72, 0.14] },
  tool: { label: "Herramienta Maestra", scale: 0.9, behavior: "rotate", materialType: "iron_wood", primary: "#64748B", accent: "#D97706", half: [0.25, 0.35, 0.25] },
  vehicle: { label: "Vehículo Explorador", scale: 1.15, behavior: "wheel_spin", materialType: "alloy_composite", primary: "#0284C7", accent: "#FACC15", half: [0.9, 0.55, 0.52] },
  machine: { label: "Máquina Mecánica", scale: 1.1, behavior: "pulse_energy", materialType: "industrial_brass", primary: "#475569", accent: "#F97316", half: [0.55, 0.65, 0.55] },
  furniture: { label: "Mesa de Estudio", scale: 1.0, behavior: "static", materialType: "carved_oak", primary: "#78350F", accent: "#D97706", half: [0.7, 0.5, 0.45] },
  scifi_weapon: { label: "Proyector de Pulso", scale: 0.9, behavior: "pulse_energy", materialType: "titanium_plasma", primary: "#334155", accent: "#22D3EE", half: [0.42, 0.25, 0.22] },
  tech_device: { label: "Dispositivo de Rastreo", scale: 0.95, behavior: "rotate", materialType: "anodized_alloy", primary: "#1E293B", accent: "#38BDF8", half: [0.35, 0.45, 0.35] },
  animal: { label: "Compañero Fauna", scale: 0.95, behavior: "breathe", materialType: "organic_fur", primary: "#D97706", accent: "#FEF08A", half: [0.45, 0.42, 0.3] },
  fantasy_creature: { label: "Criatura Alada", scale: 1.1, behavior: "hover", materialType: "iridescent_scales", primary: "#0F766E", accent: "#FACC15", half: [0.55, 0.55, 0.55] },
  plant: { label: "Flora Bioluminiscente", scale: 1.15, behavior: "breathe", materialType: "bioluminescent_bark", primary: "#16A34A", accent: "#22D3EE", half: [0.45, 0.85, 0.45] },
  monumental_door: { label: "Puerta Monumental", scale: 1.25, behavior: "swing_open", materialType: "carved_monolith", primary: "#57534E", accent: "#F59E0B", half: [1.35, 1.85, 0.42] },
  historical_artifact: { label: "Reliquia Antigua", scale: 1.0, behavior: "hover", materialType: "bronze_jade", primary: "#92400E", accent: "#2DD4BF", half: [0.38, 0.48, 0.38] },
  futuristic_tech: { label: "Núcleo Cuántico", scale: 1.05, behavior: "pulse_energy", materialType: "quantum_lattice", primary: "#0F172A", accent: "#A855F7", half: [0.45, 0.55, 0.45] },
};

/**
 * Infiere qué objetos/criaturas originales necesita una historia.
 */
export function inferStoryObjectCategories(scriptText = "", genre = "ciencia") {
  const txt = String(scriptText || "").toLowerCase();
  const out = new Set();
  if (/(espada|hoja|acero|duelo)/.test(txt)) out.add("sword");
  if (/(herramienta|martillo|cincel|llave)/.test(txt)) out.add("tool");
  if (/(veh[ií]culo|nave|submarino|rover|auto|tren)/.test(txt)) out.add("vehicle");
  if (/(m[aá]quina|engranaje|invento|reactor|taller|fabrica|fábrica|fusi[oó]n|tokamak|plasma)/.test(txt)) out.add("machine");
  if (/(mesa|silla|escritorio|armario|banco|biblioteca|estante)/.test(txt)) out.add("furniture");
  if (/(arma|l[aá]ser|bl[aá]ster|ca[ñn][oó]n)/.test(txt)) out.add("scifi_weapon");
  if (/(dispositivo|radar|esc[aá]ner|detector|sensor|pantalla|faro|linterna)/.test(txt)) out.add("tech_device");
  if (/(gato|lobo|perro|ave|animal|zorro|b[uú]ho)/.test(txt)) out.add("animal");
  if (/(criatura|drag[oó]n|guardi[aá]n|esp[ií]ritu|f[eé]nix|grifo)/.test(txt)) out.add("fantasy_creature");
  if (/(planta|flor|[aá]rbol|semilla|flora|bosque)/.test(txt)) out.add("plant");
  // Solo invocar monumental_door cuando el guion trata explícitamente de una puerta/cámara/portal
  if (/(puerta\s+monumental|c[aá]mara\s+secreta|portal\s+antiguo|port[oó]n|compuerta\s+sellada)/.test(txt)) out.add("monumental_door");
  if (/(reliquia|artefacto|amuleto|c[oó]dice|reloj antiguo|corona|vasija|carta|sobre)/.test(txt)) out.add("historical_artifact");
  if (/(cu[aá]ntico|holograma|n[uú]cleo|estaci[oó]n|sol\s+artificial|cristal)/.test(txt)) out.add("futuristic_tech");

  if (out.size === 0) {
    if (genre === "historia") out.add("historical_artifact");
    else if (genre === "fantasia" || genre === "fantasy") out.add("historical_artifact");
    else if (genre === "scifi") out.add("futuristic_tech");
    else if (genre === "comedia") out.add("machine");
    else out.add("tech_device");
  }
  return [...out].slice(0, 2);
}

/**
 * Forja un objeto o criatura original, exporta su `.glb` real y lo registra en memoria persistente.
 */
export function forgeAutonomousObject({
  category = "tech_device",
  name = "",
  idea = "",
  position = [1.35, 0, -1.2],
  scale = null,
  accentColor = null,
  primaryColor = null,
  behavior = null,
  memory = null,
  rootDir = DEFAULT_UNIVERSE_ROOT,
  projectSlug = "",
  persist = true,
} = {}) {
  const cat = OBJECT_CATEGORIES_10.includes(category) ? category : "tech_device";
  const def = CATEGORY_DEFAULTS[cat];
  const s = Number(scale ?? def.scale);
  const objName = name || `${def.label} (${projectSlug || "univ"})`;
  const materials = {
    primary: primaryColor || def.primary,
    accent: accentColor || def.accent,
    roughness: /steel|alloy|titanium/.test(def.materialType) ? 0.28 : 0.65,
    metalness: /steel|alloy|brass|titanium/.test(def.materialType) ? 0.72 : 0.15,
  };
  const identityHash = crypto
    .createHash("sha256")
    .update(`${cat}|${objName}|${materials.primary}|${materials.accent}|${s}`)
    .digest("hex")
    .slice(0, 24);

  const [hx, hy, hz] = def.half.map((v) => Number((v * s).toFixed(3)));
  const [px, py, pz] = position;
  const spec = {
    id: `obj_${cat}_${identityHash.slice(0, 8)}`,
    name: objName,
    category: cat,
    description: `${objName}: ${idea || def.label}`,
    materialType: def.materialType,
    materials,
    scale: s,
    position: [px, py, pz],
    behavior: behavior || def.behavior,
    collisionAabb: {
      minX: Number((px - hx).toFixed(3)),
      maxX: Number((px + hx).toFixed(3)),
      minY: Number(py.toFixed(3)),
      maxY: Number((py + hy * 2).toFixed(3)),
      minZ: Number((pz - hz).toFixed(3)),
      maxZ: Number((pz + hz).toFixed(3)),
    },
    identityHash,
    generationMethod: "procedural_3d_synthesis",
    version: 1,
  };

  const glbBuffer = buildObjectGlb(spec);
  let glbValidation = null;
  let record = null;
  if (persist && memory) {
    record = registerObjectAsset(rootDir, memory, spec, {
      files: { glbBuffer },
      projectSlug,
      semanticTags: [cat, def.materialType, spec.behavior],
    });
    glbValidation = validateGlbBinary(path.join(rootDir, record.originalFiles.glb));
    if (!glbValidation.valid) {
      throw new Error(`GLB de objeto inválido (${objName}): ${glbValidation.errors.join("; ")}`);
    }
  }

  return {
    objectSpec: record ? record.data : spec,
    record,
    glbBuffer,
    glbValidation,
    pipelineTrace: traceGenerativeAssetRun({
      assetKind: "object",
      assetName: objName,
      generationMethod: "procedural_3d_synthesis",
    }),
  };
}
