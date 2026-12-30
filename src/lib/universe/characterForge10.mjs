/**
 * IAvideoPlataform 10.0 — Autonomous Character Forge.
 * Inventa personajes originales desde cero en 7 especies/morfologías distintas:
 *   human | animal | creature | robot | alien | historical | fantasy
 *
 * Cada personaje tiene: nombre original, historia, personalidad, edad narrativa,
 * estructura facial única, proporciones corporales distintas, vestuario/calzado/accesorios,
 * materiales PBR, voz real de Edge TTS, expresiones, rig esquelético, repertorio de
 * movimientos, identityHash y exportación real `.glb` registrada en la memoria persistente.
 */

import crypto from "node:crypto";
import path from "node:path";
import { SPANISH_VOICE_CATALOG } from "../audiovisual/voiceDirector.mjs";
import { pickDiverseCreationSeed } from "./creativeDiversityEngine.mjs";
import {
  DEFAULT_UNIVERSE_ROOT,
  registerCharacterAsset,
  reuseCharacterWithVariation,
} from "./creativeUniverseMemory.mjs";
import { traceGenerativeAssetRun } from "./generativePipeline.mjs";
import { buildCharacterGlb, validateGlbBinary } from "./glbBuilder.mjs";

export const CHARACTER_SPECIES_10 = [
  "human",
  "animal",
  "creature",
  "robot",
  "alien",
  "historical",
  "fantasy",
];

function hashNum(seed) {
  const h = crypto.createHash("sha256").update(String(seed)).digest();
  return (offset = 0) => h[offset % h.length] / 255;
}

const NAME_BANKS = {
  human: ["Mateo", "Valeria", "Renata", "Tomás", "Nadia", "Damián", "Lucía", "Hugo", "Inés", "Nicolás"],
  historical: ["Rodrigo", "Aldara", "Bernardo", "Jimena", "Gonzalo", "Elvira", "Aurelio", "Livia", "Tadeo", "Celia"],
  robot: ["KRON-7", "AURA-3", "VEX-9", "NORA-4", "TITAN-2", "ZETA-6", "MIRA-8", "ORION-5"],
  alien: ["Xylar", "Nyxara", "Vaelor", "Zyra", "Kaelith", "Orixa", "Saelon", "Thalira"],
  animal: ["Bruma", "Zarpas", "Nube", "Roco", "Lince", "Canela", "Sombra", "Tizón"],
  creature: ["Drako", "Glim", "Bramble", "Vesper", "Umbra", "Cinder", "Quill", "Pebble"],
  fantasy: ["Aelric", "Lyraea", "Theron", "Sylva", "Caelum", "Isolde", "Faelar", "Seraphina"],
};

const EPITHETS = {
  human: ["del Observatorio", "de la Costa", "el Explorador", "la Cartógrafa", "del Laboratorio", "de Montaña"],
  historical: ["el Herrero", "de la Guardia", "la Cronista", "del Castillo", "la Alquimista", "del Puente"],
  robot: ["Unidad Táctica", "Módulo Científico", "Centinela Orbital", "Asistente Cuántico"],
  alien: ["Vigilante Estelar", "Navegante del Vacío", "Custodio de Cristal", "Botánico Lunar"],
  animal: ["el Curioso", "del Bosque", "la Mensajera", "del Valle"],
  creature: ["de las Ruinas", "Luminoso", "del Abismo", "Guardián"],
  fantasy: ["Portador de Runas", "de Ciudad Perdida", "la Guardiana del Alba", "el Errante"],
};

const PERSONALITIES = [
  "curioso e impulsivo",
  "metódico y protector",
  "ingenioso y optimista",
  "cauteloso y observador",
  "valiente y empático",
  "excéntrico pero brillante",
];

const FACE_SHAPES = ["oval", "square", "heart", "angular", "round", "diamond"];
const EYE_SHAPES = ["almond", "round", "narrow", "wide", "slanted"];
const HAIR_STYLES = ["short", "long", "ponytail", "bun", "curly", "braided", "mohawk", "bald_sides", "nemes"];
const FOOTWEAR_BY_SPECIES = {
  human: "hiking_boots",
  historical: "leather_greaves",
  robot: "mag_lock_boots",
  alien: "grav_claws",
  animal: "padded_paws",
  creature: "stone_talons",
  fantasy: "runic_boots",
};

const PALETTES_BY_SPECIES = {
  human: [
    { primary: "#1E40AF", secondary: "#334155", accent: "#F59E0B", trim: "#FDE68A", leather: "#78350F" },
    { primary: "#0F766E", secondary: "#1E293B", accent: "#F97316", trim: "#FED7AA", leather: "#57534E" },
    { primary: "#7C2D12", secondary: "#292524", accent: "#38BDF8", trim: "#E0F2FE", leather: "#451A03" },
    { primary: "#4338CA", secondary: "#0F172A", accent: "#22C55E", trim: "#BBF7D0", leather: "#1E293B" },
  ],
  historical: [
    { primary: "#44403C", secondary: "#7F1D1D", accent: "#D97706", trim: "#FDE68A", leather: "#451A03" },
    { primary: "#1E293B", secondary: "#3F3F46", accent: "#F59E0B", trim: "#E2E8F0", leather: "#57534E" },
    { primary: "#365314", secondary: "#78350F", accent: "#EAB308", trim: "#FEF3C7", leather: "#292524" },
  ],
  robot: [
    { primary: "#94A3B8", secondary: "#1E293B", accent: "#22D3EE", trim: "#38BDF8", leather: "#0F172A" },
    { primary: "#E2E8F0", secondary: "#334155", accent: "#F97316", trim: "#FACC15", leather: "#1E293B" },
    { primary: "#38BDF8", secondary: "#0F172A", accent: "#A855F7", trim: "#F0ABFC", leather: "#020617" },
  ],
  alien: [
    { primary: "#312E81", secondary: "#0F172A", accent: "#2DD4BF", trim: "#99F6E4", leather: "#1E1B4B" },
    { primary: "#064E3B", secondary: "#134E4A", accent: "#F472B6", trim: "#FBCFE8", leather: "#022C22" },
    { primary: "#4C1D95", secondary: "#1E1B4B", accent: "#38BDF8", trim: "#BAE6FD", leather: "#0F172A" },
  ],
  animal: [
    { primary: "#EA8C35", secondary: "#7C2D12", accent: "#FDE047", trim: "#FFF7ED", leather: "#451A03" },
    { primary: "#64748B", secondary: "#334155", accent: "#38BDF8", trim: "#F8FAFC", leather: "#1E293B" },
  ],
  creature: [
    { primary: "#0F766E", secondary: "#115E59", accent: "#A3E635", trim: "#ECFCCB", leather: "#134E4A" },
    { primary: "#6D28D9", secondary: "#3B0764", accent: "#F59E0B", trim: "#FEF08A", leather: "#2E1065" },
  ],
  fantasy: [
    { primary: "#0E7490", secondary: "#1E293B", accent: "#FACC15", trim: "#FEF08A", leather: "#78350F" },
    { primary: "#991B1B", secondary: "#1C1917", accent: "#38BDF8", trim: "#BAE6FD", leather: "#44403C" },
  ],
};

const SKIN_BY_SPECIES = {
  human: ["#F1C27D", "#E8B896", "#C68642", "#A96E38", "#8D5524", "#E8BEAC"],
  historical: ["#E8BEAC", "#D4A373", "#C68642", "#B07C56"],
  robot: ["#CBD5E1", "#94A3B8", "#E2E8F0"],
  alien: ["#5EEAD4", "#93C5FD", "#C4B5FD", "#6EE7B7"],
  animal: ["#EA8C35", "#94A3B8", "#D97706"],
  creature: ["#2DD4BF", "#A78BFA", "#34D399"],
  fantasy: ["#F1C27D", "#BAE6FD", "#E8BEAC", "#C68642"],
};

const RIG_BONES_HUMAN = [
  "root", "pelvis", "spine", "chest", "neck", "head",
  "shoulder_L", "elbow_L", "hand_L", "shoulder_R", "elbow_R", "hand_R",
  "hip_L", "knee_L", "foot_L", "hip_R", "knee_R", "foot_R",
];

const RIG_BONES_CREATURE = [
  "root", "pelvis", "spine_rear", "spine_front", "neck", "head", "jaw",
  "tail_01", "tail_02", "wing_L", "wing_R",
  "front_leg_L", "front_leg_R", "back_leg_L", "back_leg_R",
];

/**
 * Mapea una especie/morfología a un cuerpo y outfit compatible con `ModularActor3D` / `UniverseActor3D`.
 */
function pickVoiceForSpecies(species, gender, rng) {
  const pool = SPANISH_VOICE_CATALOG.filter((v) => v.gender === gender);
  const candidates = pool.length > 0 ? pool : SPANISH_VOICE_CATALOG;
  const idx = Math.floor(rng(7) * candidates.length) % candidates.length;
  return candidates[idx]?.id || "es-MX-JorgeNeural";
}

function buildOutfitForSpecies(species, era, rng, role = "") {
  const r = String(role || "").toLowerCase();
  if (species === "robot") return { top: "armored_chassis", bottom: "servo_legs", material: "brushed_alloy", footwear: FOOTWEAR_BY_SPECIES.robot };
  if (species === "alien") return { top: "bio_suit", bottom: "streamlined_greaves", material: "iridescent_synth", footwear: FOOTWEAR_BY_SPECIES.alien };
  if (species === "animal" || species === "creature") return { top: "natural_coat", bottom: "natural_legs", material: "organic_hide", footwear: FOOTWEAR_BY_SPECIES[species] };
  if (species === "fantasy") return { top: "runic_cloak_tunic", bottom: "explorer_trousers", material: "woven_runic_cloth", footwear: FOOTWEAR_BY_SPECIES.fantasy };
  if (species === "historical" || /medieval|castillo/.test(String(era))) {
    if (/herrero|artesano/.test(r)) return { top: "artisan_apron", bottom: "wool_hose", material: "leather_and_linen", footwear: FOOTWEAR_BY_SPECIES.historical };
    return { top: "forged_brigandine", bottom: "wool_hose", material: "iron_and_linen", footwear: FOOTWEAR_BY_SPECIES.historical };
  }
  if (/ocean|buzo|submarin|mar/.test(r)) return { top: "ocean_dive_suit", bottom: "tailored_trousers", material: "neoprene_alloy", footwear: "mag_lock_boots" };
  if (/cartero|postal/.test(r)) return { top: "postal_uniform", bottom: "tailored_trousers", material: "wool_twill", footwear: "hiking_boots" };
  if (/f[ií]sica|cient|laborator|investigad/.test(r)) return { top: "lab_coat", bottom: "tailored_trousers", material: "cotton_canvas", footwear: "hiking_boots" };
  if (/artesano|relojero/.test(r)) return { top: "artisan_apron", bottom: "tailored_trousers", material: "leather_and_linen", footwear: "hiking_boots" };
  const tops = ["explorer_jacket", "field_vest", "utility_parka", "tailored_coat"];
  return {
    top: tops[Math.floor(rng(11) * tops.length) % tops.length],
    bottom: "tailored_trousers",
    material: "cotton_canvas",
    footwear: FOOTWEAR_BY_SPECIES.human,
  };
}

/**
 * Forja un personaje completamente original (o reutiliza uno existente con variación justificada).
 */
export function forgeAutonomousCharacter({
  idea = "",
  role = "protagonista",
  species = "human",
  era = "contemporary",
  genre = "ciencia",
  gender = null,
  seedKey = "",
  memory = null,
  rootDir = DEFAULT_UNIVERSE_ROOT,
  projectSlug = "",
  reuseUuid = null,
  reuseOptions = {},
  persist = true,
} = {}) {
  if (reuseUuid && memory) {
    const reused = reuseCharacterWithVariation(rootDir, memory, reuseUuid, {
      projectSlug,
      ...reuseOptions,
    });
    return {
      blueprint: reused,
      glbValidation: reused.uuid && persist
        ? validateGlbBinary(path.join(rootDir, "characters", reused.uuid, "model.glb"))
        : null,
      pipelineTrace: traceGenerativeAssetRun({
        assetKind: "character",
        assetName: reused.displayName,
        generationMethod: "asset_reuse_variation",
      }),
    };
  }

  const sp = CHARACTER_SPECIES_10.includes(species) ? species : "human";
  const baseSeed = `${sp}|${era}|${role}|${idea}|${seedKey}`;
  const div = pickDiverseCreationSeed(memory, "face", `face_${sp}_${role}`);
  const rng = hashNum(`${baseSeed}|attempt=${div.attempt}`);

  const chosenGender = gender || (rng(1) > 0.48 ? "female" : "male");
  const namePool = NAME_BANKS[sp] || NAME_BANKS.human;
  const epPool = EPITHETS[sp] || EPITHETS.human;
  const firstName = namePool[Math.floor(rng(2) * namePool.length) % namePool.length];
  const epithet = epPool[Math.floor(rng(3) * epPool.length) % epPool.length];
  const displayName = sp === "robot" ? `${firstName} ${epithet}` : `${firstName} ${epithet}`;
  const safeId = `${sp}_${firstName.toLowerCase().replace(/[^a-z0-9]/g, "")}_${Math.floor(rng(14) * 900 + 100)}`;

  const faceShape = FACE_SHAPES[Math.floor(rng(4) * FACE_SHAPES.length) % FACE_SHAPES.length];
  const eyeShape = EYE_SHAPES[Math.floor(rng(5) * EYE_SHAPES.length) % EYE_SHAPES.length];
  const eyeColors = sp === "alien" || sp === "robot" ? ["#22D3EE", "#F472B6", "#A3E635", "#FACC15"] : ["#3B82F6", "#16A34A", "#78350F", "#475569", "#92400E"];
  const eyeColor = eyeColors[Math.floor(rng(6) * eyeColors.length) % eyeColors.length];

  const facialStructure = {
    faceShape,
    jawWidth: Number((0.78 + rng(8) * 0.44).toFixed(3)),
    eyeSpacing: Number((0.86 + rng(9) * 0.28).toFixed(3)),
    eyeShape,
    eyeColor,
    noseBridge: Number((0.72 + rng(10) * 0.52).toFixed(3)),
    mouthCurve: Number((-0.2 + rng(12) * 0.5).toFixed(3)),
    browArch: Number((0.8 + rng(13) * 0.4).toFixed(3)),
  };

  const bodyProportions = {
    heightScale: Number((sp === "animal" ? 0.65 : sp === "alien" ? 1.12 + rng(15) * 0.14 : 0.88 + rng(15) * 0.26).toFixed(3)),
    shoulderWidth: Number((sp === "robot" ? 1.18 + rng(16) * 0.16 : sp === "alien" ? 0.78 + rng(16) * 0.16 : 0.86 + rng(16) * 0.32).toFixed(3)),
    torsoRatio: Number((0.9 + rng(17) * 0.24).toFixed(3)),
    limbRatio: Number((sp === "alien" ? 1.16 : 0.9 + rng(18) * 0.22).toFixed(3)),
    headScale: Number((sp === "animal" || sp === "creature" ? 0.92 : 0.88 + rng(19) * 0.22).toFixed(3)),
  };

  const palList = PALETTES_BY_SPECIES[sp] || PALETTES_BY_SPECIES.human;
  const palette = { ...palList[Math.floor((rng(20) + div.attempt * 0.37) * palList.length) % palList.length] };
  const skinList = SKIN_BY_SPECIES[sp] || SKIN_BY_SPECIES.human;
  const skinTone = skinList[Math.floor(rng(21) * skinList.length) % skinList.length];
  const hairColors = ["#111827", "#3B1D0E", "#78350F", "#CBD5E1", "#9A3412", "#1E293B"];
  const hairColor = hairColors[Math.floor(rng(22) * hairColors.length) % hairColors.length];
  const nonEgyptHairStyles = HAIR_STYLES.filter((h) => h !== "nemes");
  const hairStyle =
    sp === "robot" || sp === "alien"
      ? "none"
      : /egypt/.test(String(era))
        ? HAIR_STYLES[Math.floor(rng(23) * HAIR_STYLES.length) % HAIR_STYLES.length]
        : nonEgyptHairStyles[Math.floor(rng(23) * nonEgyptHairStyles.length) % nonEgyptHairStyles.length];
  const outfit = buildOutfitForSpecies(sp, era, rng, role);
  const voiceId = pickVoiceForSpecies(sp, chosenGender, rng);

  const faceSignature = `${sp}:${faceShape}:${eyeShape}:${facialStructure.jawWidth}:${facialStructure.eyeSpacing}`;
  const silhouetteTag = `${sp}_${outfit.top}_${bodyProportions.heightScale}_${bodyProportions.shoulderWidth}`;
  const identityHash = crypto
    .createHash("sha256")
    .update(`${safeId}|${sp}|${JSON.stringify(facialStructure)}|${JSON.stringify(bodyProportions)}`)
    .digest("hex")
    .slice(0, 24);

  const isQuadOrWinged = sp === "animal" || sp === "creature";
  const bodyPlan = isQuadOrWinged ? "quadruped" : "biped";
  const rigSpec = {
    rigType: isQuadOrWinged ? "quadruped_winged_rig" : "biped_humanoid_rig",
    bones: isQuadOrWinged ? RIG_BONES_CREATURE : RIG_BONES_HUMAN,
    handSockets: isQuadOrWinged ? ["jaw", "wing_L", "wing_R"] : ["hand_L", "hand_R"],
    ikChains: isQuadOrWinged ? ["front_legs", "back_legs", "tail"] : ["arm_L", "arm_R", "leg_L", "leg_R"],
  };

  const movementRepertoire = [
    "idle",
    "walk_slow",
    "walk_fast",
    "run",
    "look_at_object",
    "express_emotion",
    ...(isQuadOrWinged ? ["jump", "react_shock"] : ["manipulate_object", "open_door", "climb_stairs", "point_explain", "converse", "interact_character", "sit", "get_up"]),
  ];

  const blueprint = {
    id: safeId,
    displayName,
    species: sp,
    bodyPlan,
    role,
    era,
    genre,
    gender: chosenGender,
    narrativeAge: sp === "robot" ? 3 + Math.floor(rng(24) * 40) : 18 + Math.floor(rng(24) * 48),
    personality: PERSONALITIES[Math.floor(rng(25) * PERSONALITIES.length) % PERSONALITIES.length],
    backstory: `${displayName}, ${role} (${sp}) originario del universo '${idea || genre}'.`,
    skinTone,
    hairColor,
    hairStyle,
    headwear: sp === "historical" ? "none" : sp === "fantasy" ? "none" : "none",
    facialHair: chosenGender === "male" && (sp === "human" || sp === "historical") && rng(26) > 0.55 ? "beard_neat" : "none",
    bodyType: bodyProportions.shoulderWidth > 1.08 ? "muscular" : bodyProportions.heightScale > 1.08 ? "tall" : bodyProportions.heightScale < 0.94 ? "stocky" : "average",
    facialStructure,
    bodyProportions,
    faceSignature,
    silhouetteTag,
    identityHash,
    garmentTop: outfit.top,
    garmentBottom: outfit.bottom,
    footwear: outfit.footwear,
    fabricTexture: outfit.material,
    palette,
    accessories: sp === "robot" ? ["core_emitter", "antenna"] : sp === "alien" ? ["bio_crest"] : sp === "fantasy" ? ["runic_pendant"] : ["utility_belt"],
    voiceId,
    expressions: ["neutral", "happy", "angry", "shocked", "scared", "sad", "thinking", "proud", "curious"],
    rigSpec,
    movementRepertoire,
    generationMethod: "procedural_3d_synthesis",
    version: 1,
    createdFromIdea: idea,
  };

  const glbBuffer = buildCharacterGlb(blueprint);
  let glbValidation = null;
  let registryRecord = null;
  if (persist && memory) {
    registryRecord = registerCharacterAsset(rootDir, memory, blueprint, {
      files: { glbBuffer },
      projectSlug,
      role,
      semanticTags: [sp, role, era, genre],
    });
    glbValidation = validateGlbBinary(path.join(rootDir, registryRecord.originalFiles.glb));
    if (!glbValidation.valid) {
      throw new Error(`GLB de personaje inválido (${safeId}): ${glbValidation.errors.join("; ")}`);
    }
  }

  return {
    blueprint: registryRecord ? registryRecord.data : blueprint,
    record: registryRecord,
    glbBuffer,
    glbValidation,
    pipelineTrace: traceGenerativeAssetRun({
      assetKind: "character",
      assetName: displayName,
      generationMethod: "procedural_3d_synthesis",
      steps: {
        idea: { status: "completed", detail: idea || genre },
        conceptual_design: { status: "completed", detail: `species=${sp}, face=${faceShape}, age=${blueprint.narrativeAge}` },
        construction: { status: "completed", detail: `GLB binary (${glbBuffer.length} bytes)` },
        materials: { status: "completed", detail: `${outfit.material} (${palette.primary}/${palette.accent})` },
        rigging: { status: "completed", detail: `${rigSpec.bones.length} bones (${rigSpec.rigType})` },
        animation: { status: "completed", detail: `${movementRepertoire.length} states mapped` },
        validation: { status: glbValidation?.valid !== false ? "completed" : "failed", detail: glbValidation ? `vertices=${glbValidation.vertexCount}` : "deferred" },
        registry: { status: registryRecord ? "completed" : "skipped", detail: registryRecord?.uuid || "not_persisted" },
        render: { status: "pending", detail: "scheduled in Stage3D / UniverseActor3D" },
      },
    }),
  };
}
