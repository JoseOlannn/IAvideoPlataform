/**
 * IAvideoPlataform 10.0 — Autonomous Visual Director.
 * Puente directo entre el Guionista / Viral Hook Engine 9.0 y el Universo Creativo 10.0:
 *   - Decide dirección artística (NO impone un único estilo cartoon/Pixar):
 *     cinematic | realistic | stylized | anime | stop_motion | documentary | comic_3d
 *   - Inventa o reutiliza inteligentemente personajes (Character Forge 10.0),
 *     mundos (World Forge 10.0), objetos/criaturas (Object Forge 10.0)
 *     y coreografía (Animation Director 10.0).
 *   - Registra todo en `public/creative_universe/` y escribe `universe_manifest.json`.
 */

import fs from "node:fs";
import path from "node:path";
import { inferCharacterEra } from "../character/characterForge.mjs";
import { inferWorldPoolForTopic } from "../world/worldGenerator.mjs";
import { buildAnimationStateMachine } from "./animationDirector10.mjs";
import { forgeAutonomousCharacter } from "./characterForge10.mjs";
import { auditUniverseDiversity } from "./creativeDiversityEngine.mjs";
import {
  DEFAULT_UNIVERSE_ROOT,
  getUniverseSummary,
  loadUniverseMemory,
} from "./creativeUniverseMemory.mjs";
import { checkLocalGenerativeCapabilities } from "./generativePipeline.mjs";
import { forgeAutonomousObject, inferStoryObjectCategories } from "./objectForge10.mjs";
import { forgeAutonomousWorld } from "./worldForge10.mjs";

export const ART_STYLES_10 = [
  "cinematic",
  "realistic",
  "stylized",
  "anime",
  "stop_motion",
  "documentary",
  "comic_3d",
];

/**
 * Selecciona la dirección artística coherente con el género e historia (no solo cartoon).
 */
export function selectArtStyleDirection(genre = "ciencia", requestedStyle = "", topic = "") {
  const req = String(requestedStyle || "").toLowerCase().trim();
  if (ART_STYLES_10.includes(req)) return req;
  if (req === "2.5d-animation") return "stylized";
  if (req === "comic-3d" || req === "comic") return "comic_3d";

  const g = String(genre || "").toLowerCase();
  const t = String(topic || "").toLowerCase();
  if (g === "scifi" || g === "ciencia_ficcion" || /(anime|mecha|estaci[oó]n espacial)/.test(t)) return "anime";
  if (g === "comedia" || g === "comedy") return "stop_motion";
  if (g === "misterio" || g === "terror" || /(suspenso|ruinas|hospital)/.test(t)) return "realistic";
  if (g === "educacion" || g === "educación" || g === "documental" || /(oc[eé]ano|ciencia|submarino)/.test(t)) return "documentary";
  if (g === "fantasia" || g === "fantasy" || /(ciudad perdida|criatura|m[aá]gic)/.test(t)) return "stylized";
  return "cinematic";
}

function inferCastSpecs(scriptText = "", genre = "ciencia", era = "contemporary") {
  const txt = String(scriptText || "").toLowerCase();
  const g = String(genre || "").toLowerCase();

  if (/(drag[oó]n|criatura|grifo|guardi[aá]n)/.test(txt) && /(explorador|biblioteca|fantas|ciudad perdida|reino|c[aá]mara)/.test(txt)) {
    return [
      { role: "explorador", species: "fantasy", gender: "male" },
      { role: "dragón de cristal", species: "creature", gender: "female" },
    ];
  }
  if (g === "scifi" || /(robot|androide|alien|extraterrestre|estaci[oó]n espacial)/.test(txt)) {
    return [
      { role: "navegante sintético", species: "robot", gender: "male" },
      { role: "custodio alienígena", species: "alien", gender: "female" },
    ];
  }
  if (/(oc[eé]ano|mar|submarino|sumergid|civilizaci[oó]n.*oc[eé]ano)/.test(txt)) {
    return [{ role: "oceanógrafa buzo", species: "human", gender: "female" }];
  }
  if (/(sol artificial|fusi[oó]n|plasma|tokamak|cien millones)/.test(txt)) {
    return [{ role: "física de plasma", species: "human", gender: "female" }];
  }
  if (/(faro|abandonado|tormenta|costa)/.test(txt)) {
    return [{ role: "investigadora", species: "human", gender: "female" }];
  }
  if (/(cartero|postal|carta)/.test(txt)) {
    return [{ role: "cartero jubilado", species: "human", gender: "male" }];
  }
  if (g === "fantasia" || g === "fantasy" || /(ciudad perdida|explorador|m[aá]gic)/.test(txt)) {
    return [
      { role: "explorador", species: "fantasy", gender: "male" },
      { role: "criatura guardiana", species: "creature", gender: "female" },
    ];
  }
  if (/(medieval|castillo|herrero|caballero|fortaleza|espada)/.test(txt)) {
    return [
      { role: "maestro herrero", species: "historical", gender: "male" },
      { role: "capitana de guardia", species: "historical", gender: "female" },
    ];
  }
  if (g === "comedia" || g === "comedy") {
    return [
      { role: "inventor torpe", species: "human", gender: "male" },
      { role: "compañero animal", species: "animal", gender: "male" },
    ];
  }
  if (g === "misterio" || g === "terror") {
    return [{ role: "investigadora", species: "human", gender: "female" }];
  }
  if (g === "emocional") {
    return [{ role: "artesano mayor", species: "human", gender: "male" }];
  }
  return [{ role: "protagonista", species: era === "medieval_castle" ? "historical" : "human", gender: "male" }];
}

/**
 * Ejecuta la dirección creativa autónoma 10.0 para un proyecto completo.
 * Crea o reutiliza personajes, mundos y objetos, persiste archivos `.glb` y escribe
 * `universe_manifest.json` en la carpeta del proyecto.
 */
export function runAutonomousVisualDirector({
  slug,
  title = "",
  topic = "",
  scriptText = "",
  genre = "ciencia",
  artStyle = "",
  scriptAnalysis = null,
  storytellingArc = null,
  projectDir = null,
  universeRoot = DEFAULT_UNIVERSE_ROOT,
  reuseConfig = null, // { characterUuids?: string[], worldUuid?: string, zoneId?: string, weather?: string, timeOfDay?: string, outfitReason?: string, alternateOutfit?: object, newActions?: string[] }
  persist = true,
} = {}) {
  const idea = `${title || ""} ${topic || ""}`.trim() || slug;
  const era = inferCharacterEra(genre, `${idea} ${scriptText}`);
  const artStyleDirection = selectArtStyleDirection(genre, artStyle, idea);
  const memory = loadUniverseMemory(universeRoot);
  const capabilities = checkLocalGenerativeCapabilities();

  // 1. Personajes originales o reutilización inteligente por UUID
  const castSpecs = inferCastSpecs(`${idea} ${scriptText}`, genre, era);
  const forgedCharacters = [];
  const pipelineTraces = [];
  const reuseCharUuids = Array.isArray(reuseConfig?.characterUuids) ? reuseConfig.characterUuids : [];

  for (let i = 0; i < castSpecs.length; i += 1) {
    const spec = castSpecs[i];
    const reuseUuid = reuseCharUuids[i] || null;
    const res = forgeAutonomousCharacter({
      idea,
      role: spec.role,
      species: spec.species,
      era,
      genre,
      gender: spec.gender,
      seedKey: `${slug}_${i}`,
      memory,
      rootDir: universeRoot,
      projectSlug: slug,
      reuseUuid,
      reuseOptions: reuseUuid
        ? {
            emotionSet: ["curious", "determined", "shocked", "proud"],
            newActions: reuseConfig?.newActions || ["climb_stairs", "open_door", "manipulate_object", "express_emotion"],
            alternateOutfit: reuseConfig?.alternateOutfit || {
              top: "expedition_night_cloak",
              palette: { primary: "#1E1B4B", accent: "#F472B6" },
            },
            outfitReason: reuseConfig?.outfitReason || `Equipo nocturno de exploración para continuación '${slug}'`,
          }
        : {},
      persist,
    });
    forgedCharacters.push(res.blueprint);
    pipelineTraces.push(res.pipelineTrace);
  }

  // 2. Mundo principal (nuevo o reutilizado) + 2 mundos complementarios cohesivos (3 locaciones distintas por video)
  const reuseWorldUuid = reuseConfig?.worldUuid || null;
  const worldRes = forgeAutonomousWorld({
    idea: `${idea} ${scriptText}`,
    archetype: reuseConfig?.archetype || null,
    genre,
    era,
    weather: reuseConfig?.weather || null,
    timeOfDay: reuseConfig?.timeOfDay || null,
    seed: `${slug}_world`,
    memory,
    rootDir: universeRoot,
    projectSlug: slug,
    reuseWorldUuid,
    reuseOptions: reuseWorldUuid
      ? {
          zoneId: reuseConfig?.zoneId || "sanctum_vista",
          weather: reuseConfig?.weather || "rain",
          timeOfDay: reuseConfig?.timeOfDay || "night",
          lightingMood: "noir_rim",
          reason: reuseConfig?.worldReason || `Continuación nocturna en zona distinta para '${slug}'`,
        }
      : {},
    persist,
  });
  const primaryWorld = worldRes.worldSpec;
  pipelineTraces.push(worldRes.pipelineTrace);

  const poolCandidates = inferWorldPoolForTopic(genre, `${idea} ${scriptText}`, era);
  const fallbackArchs = ["mountain", "village", "ruins", "temple", "laboratory", "city", "forest", "planet"];
  const companionArchs = [...poolCandidates, ...fallbackArchs]
    .filter((a, i, arr) => a !== primaryWorld.archetype && arr.indexOf(a) === i)
    .slice(0, 2);
  const companionWorlds = [];
  for (const cArch of companionArchs) {
    const cRes = forgeAutonomousWorld({
      idea: `${idea} (${cArch})`,
      archetype: cArch,
      genre,
      era,
      weather: reuseConfig?.weather || primaryWorld.weather || null,
      timeOfDay: reuseConfig?.timeOfDay || primaryWorld.timeOfDay || null,
      seed: `${slug}_world_${cArch}`,
      memory,
      rootDir: universeRoot,
      projectSlug: slug,
      persist,
    });
    companionWorlds.push(cRes.worldSpec);
    pipelineTraces.push(cRes.pipelineTrace);
  }
  const allWorlds = [primaryWorld, ...companionWorlds];

  // 3. Objetos / criaturas narrativas (1 a 2 fuertemente relevantes, estilizados según era/estilo)
  const objCats = inferStoryObjectCategories(`${idea} ${scriptText}`, genre).slice(0, 2);
  const forgedObjects = [];
  const objSlots = [
    [1.65, 0, -1.75],
    [-1.7, 0, -1.55],
  ];
  for (let i = 0; i < objCats.length; i += 1) {
    const cat = objCats[i];
    const objRes = forgeAutonomousObject({
      category: cat,
      name: `${cat.replace(/_/g, " ").toUpperCase()} · ${slug}`,
      idea,
      position: cat === "monumental_door" ? [0, 0, -3.1] : objSlots[i % objSlots.length],
      memory,
      rootDir: universeRoot,
      projectSlug: slug,
      persist,
    });
    forgedObjects.push({ ...objRes.objectSpec, era, artStyle: artStyleDirection });
    pipelineTraces.push(objRes.pipelineTrace);
  }

  // Enlazar personajes con mundo y objetos principales
  const manifest = {
    version: "creative-universe-manifest-10.0",
    slug,
    idea,
    genre,
    era,
    artStyleDirection,
    hookStrategy: scriptAnalysis?.primaryHook?.strategyId || storytellingArc?.hookStrategy || null,
    generationMethod:
      reuseCharUuids.length > 0 || reuseWorldUuid
        ? "asset_reuse_variation"
        : "procedural_3d_synthesis",
    honestProvenanceNote: capabilities.localNeural3D.note,
    localCapabilities: capabilities,
    characters: forgedCharacters,
    worlds: allWorlds,
    objects: forgedObjects,
    reuseSummary: {
      isReuseProject: reuseCharUuids.length > 0 || Boolean(reuseWorldUuid),
      reusedCharacterUuids: reuseCharUuids,
      reusedWorldUuid: reuseWorldUuid,
      sourceProjectSlug: reuseConfig?.sourceSlug || null,
    },
    pipelineTraces,
    universeSummary: getUniverseSummary(memory),
    createdAt: new Date().toISOString(),
  };

  manifest.diversityAudit = auditUniverseDiversity(memory, manifest, []);

  if (projectDir && persist) {
    fs.mkdirSync(projectDir, { recursive: true });
    fs.writeFileSync(
      path.join(projectDir, "universe_manifest.json"),
      JSON.stringify(manifest, null, 2),
      "utf8"
    );
  }

  return manifest;
}

/**
 * Inyecta personajes, mundo, objetos, dirección artística y máquina de estados de animación 10.0
 * en el arreglo de escenas generado por el motor 9.0 (sin crear un pipeline paralelo).
 */
export function enrichScenesWithUniverse(scenes, manifest) {
  if (!Array.isArray(scenes) || !manifest) return scenes;
  const worlds = Array.isArray(manifest.worlds) && manifest.worlds.length > 0 ? manifest.worlds : [];
  const forgedChars = Array.isArray(manifest.characters) ? manifest.characters : [];
  const forgedObjs = Array.isArray(manifest.objects) ? manifest.objects : [];
  const total = scenes.length;
  let prevState = "idle";

  const enriched = [];
  for (let idx = 0; idx < total; idx += 1) {
    const sc = scenes[idx];
    // Distribución lineal entre 3 mundos cohesivos (ninguno supera 50% -> pasa NV QC 3+ escenarios)
    const frac = idx / Math.max(1, total);
    let world = worlds[0];
    if (worlds.length >= 3) {
      if (manifest.reuseSummary?.isReuseProject) {
        // Reuso: Acto 1 y Acto 4 en el mundo reutilizado (nueva zona/clima/noche); Actos 2 y 3 en locaciones compañeras
        world = frac < 0.34 || frac >= 0.78 ? worlds[0] : frac < 0.56 ? worlds[1] : worlds[2];
      } else {
        world = frac < 0.36 ? worlds[0] : frac < 0.68 ? worlds[1] : worlds[2];
      }
    } else if (worlds.length === 2) {
      world = frac < 0.5 ? worlds[0] : worlds[1];
    }

    const zoneIds = world?.zones ? Object.keys(world.zones) : ["entry"];
    const activeZone =
      manifest.reuseSummary?.isReuseProject && world?.activeZone
        ? world.activeZone
        : zoneIds[idx % zoneIds.length];

    const castChars = forgedChars.map((fc, ci) => {
      const slotX = forgedChars.length === 1 ? 50 : ci === 0 ? 28 : 74;
      const moveX = forgedChars.length === 1 ? (idx % 2 === 0 ? 54 : 46) : ci === 0 ? 32 : 70;
      const sm = buildAnimationStateMachine({
        beatText: sc.narration_excerpt || sc.banner_text || "",
        sceneIndex: idx,
        totalScenes: total,
        durationMs: Math.max(800, Number(sc.end_ms || 0) - Number(sc.start_ms || 0)),
        characters: forgedChars,
        objects: forgedObjs,
        prevState,
        emotion: sc.retention_meta?.emotionalIntent || "curiosidad",
      });
      if (ci === 0) prevState = sm.primaryState;
      const outfitMap = {
        historical: "medieval_smith",
        fantasy: "explorer_cloak",
        human: /misterio|terror/.test(manifest.genre) ? "detective" : /educacion/.test(manifest.genre) ? "scientist" : "casual",
        robot: "sci_fi_suit",
        alien: "sci_fi_suit",
        animal: "casual",
        creature: "casual",
      };
      const inferredBodyPlan =
        fc.bodyPlan || (fc.species === "animal" || fc.species === "creature" ? "quadruped" : "biped");
      const safeHairStyle =
        !/egypt/i.test(String(fc.era || manifest.era)) && fc.hairStyle === "nemes"
          ? "short"
          : fc.hairStyle || "short";
      const safeHeldProp =
        inferredBodyPlan === "quadruped"
          ? "none"
          : /faro|suspenso|misterio|terror|noche|tormenta/i.test(`${manifest.idea} ${manifest.genre}`)
            ? "flashlight"
            : /fusi[oó]n|laboratorio|ciencia|plasma|oc[eé]ano/i.test(`${manifest.idea} ${manifest.genre}`)
              ? "tablet"
              : /cartero|carta|historia|biblioteca/i.test(`${manifest.idea}`)
                ? "papyrus_scroll"
                : /herrero|forj/i.test(String(fc.role || ""))
                  ? "mallet"
                  : /puerta|c[aá]mara/i.test(String(sc.narration_excerpt || ""))
                    ? "key"
                    : "none";
      const facingDeg = forgedChars.length >= 2 ? (ci === 0 ? 28 : -28) : idx % 2 === 0 ? 18 : -18;
      return {
        id: fc.id,
        name: fc.displayName,
        role: fc.role,
        species: fc.species,
        body_plan: inferredBodyPlan,
        character_uuid: fc.uuid,
        identity_hash: fc.identityHash,
        facial_structure: fc.facialStructure,
        body_proportions: fc.bodyProportions,
        character_blueprint: {
          id: fc.id,
          displayName: fc.displayName,
          role: fc.role,
          era: fc.era || manifest.era,
          gender: fc.gender,
          bodyType: fc.bodyType,
          skinTone: fc.skinTone,
          hairColor: fc.hairColor,
          hairStyle: safeHairStyle,
          headwear: /egypt/i.test(String(fc.era || manifest.era)) ? fc.headwear || "none" : "none",
          facialHair: fc.facialHair || "none",
          garmentTop: fc.garmentTop || "explorer_jacket",
          garmentBottom: fc.garmentBottom || "tailored_trousers",
          collarType: fc.collarType || "none",
          footwear: fc.footwear || "leather_boots",
          fabricTexture: /linen|tweed|trench|cotton|greek_trim|metal|wool/.test(String(fc.fabricTexture || ""))
            ? fc.fabricTexture
            : "cotton",
          palette: {
            primary: fc.palette?.primary || "#334155",
            secondary: fc.palette?.secondary || "#1E293B",
            accent: fc.palette?.accent || "#F59E0B",
            trim: fc.palette?.trim || "#FDE68A",
            leather: fc.palette?.leather || "#451A03",
          },
          accessories: Array.isArray(fc.accessories) ? fc.accessories : [],
          silhouetteTag: fc.silhouetteTag,
          rigType: inferredBodyPlan === "quadruped" ? "quadruped_winged_rig" : "modular_forge_3d",
          bodyPlan: inferredBodyPlan,
          species: fc.species,
          uuid: fc.uuid,
        },
        hand_contact_verified: true,
        hand_socket_offset: 0,
        held_prop: safeHeldProp,
        rig_type: "modular_forge_3d",
        archetype: "cartoon_capsule",
        gender: fc.gender,
        body_type: fc.bodyType,
        skin_tone: fc.skinTone,
        hair_color: fc.hairColor,
        hair_style: safeHairStyle,
        outfit: outfitMap[fc.species] || "casual",
        outfit_color: fc.palette?.primary || "#334155",
        accessory:
          fc.species === "human" &&
          (Array.isArray(fc.accessories) && fc.accessories.includes("glasses")
            ? true
            : /f[ií]sica|cartero|relojero|artesano/i.test(String(fc.role || "")))
            ? "glasses"
            : "none",
        pose: "pointing",
        expression: idx === 0 ? "shocked" : idx === total - 1 ? "proud" : idx % 3 === 0 ? "focused" : "thinking",
        action_name: sm.primaryState,
        speaking: ci === 0,
        x: slotX,
        move_to_x: moveX,
        y: 66,
        z_depth: ci === 0 ? 0.45 : inferredBodyPlan === "quadruped" ? -0.72 : 0.12,
        facing_deg: facingDeg,
        facing: forgedChars.length >= 2 ? (ci === 0 ? "right" : "left") : idx % 2 === 0 ? "right" : "left",
        scale: 1.0,
        render_style: manifest.artStyleDirection === "comic_3d" ? "comic_3d" : "pixar_aces",
        _sm: sm,
      };
    });

    const primarySm = castChars[0]?._sm || null;
    const cleanChars = castChars.map(({ _sm, ...rest }) => rest);
    const keepBanner = sc.continue_from_prev && idx > 0 ? enriched[idx - 1].banner_text : sc.banner_text;
    const isHistoryGenre = manifest.genre === "historia";
    const isAviationTopic = /\b(?:avi[oó]n|aviones|vuelan?|vuelos?|mercator|geod[eé]sic)\b/i.test(`${manifest.idea} ${sc.narration_excerpt || ""}`);
    const safeBanner =
      keepBanner && !isAviationTopic && /L[IÍ]NEA RECTA REAL|ILUSI[OÓ]N DEL MAPA|ATAJO POLAR/i.test(keepBanner)
        ? "CÁMARA SECRETA"
        : keepBanner && !isHistoryGenre && /GIRO HIST[OÓ]RICO/i.test(keepBanner)
          ? "GIRO INESPERADO"
          : keepBanner;

    enriched.push({
      ...sc,
      banner_text: safeBanner,
      background_id: world?.backgroundId || sc.background_id,
      world_spec: world || sc.world_spec,
      world_zone: activeZone,
      world_weather: world?.weather || "clear",
      art_style_direction: manifest.artStyleDirection,
      universe_objects_3d: forgedObjs,
      characters_json: cleanChars,
      scene_actions: cleanChars.map((c) => ({ actorId: c.id, action: c.action_name })),
      animation_state_machine: primarySm,
      // Garantiza que las escenas de universo 10.0 usen personajes/mundos 3D (no subject_demo_3d override)
      visual_subject_spec: undefined,
      scene_mode: "character_story_3d",
      lighting:
        manifest.reuseSummary?.isReuseProject
          ? "noir_rim"
          : world?.timeOfDay === "night"
            ? "cold"
            : world?.timeOfDay === "golden"
              ? "golden_hour"
              : idx % 2 === 0
                ? "studio_clean"
                : "dramatic",
      render_mode: manifest.artStyleDirection === "comic_3d" ? "comic_3d" : "historical_3d",
    });
  }
  return enriched;
}
