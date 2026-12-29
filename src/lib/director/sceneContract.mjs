/**
 * Contrato Estructurado de Escenas & Validador Anti-Clon v2 (Fase 2).
 * Bloquea ANTES del render videos que:
 * - repiten un solo muñeco frontal mirando a cámara
 * - contradicen cifras entre TopBanner y narración ("2.5 TONELADAS" vs "dos toneladas")
 * - desconectan palabras clave del guion del set/props visibles (ej. pozo sin pirámide)
 * - recortan actores en los bordes laterales o solapan actores
 * - carecen de acciones reales, mutan vestuario o tienen objetos flotando.
 */

const REQUIRED_FIELDS = [
  "narrative_goal",
  "narration_excerpt",
  "visual_description",
  "background_id",
  "shot_type",
  "camera_motion",
  "lighting",
  "render_mode",
];

const SPANISH_NUM_WORDS = {
  un: 1,
  uno: 1,
  una: 1,
  dos: 2,
  tres: 3,
  cuatro: 4,
  cinco: 5,
  seis: 6,
  siete: 7,
  ocho: 8,
  nueve: 9,
  diez: 10,
  veinte: 20,
  treinta: 30,
  cien: 100,
  doscientos: 200,
  doscientas: 200,
  mil: 1000,
  millon: 1000000,
  millones: 1000000,
};

function normText(s) {
  return String(s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

/**
 * Extrae números presentes en un texto (dígitos con coma/punto y palabras numéricas clave en español).
 * @param {string} raw
 * @returns {number[]}
 */
export function extractNumbersFromText(raw) {
  const txt = normText(raw);
  const found = [];

  // Dígitos tipo "20,000", "2.5", "4000", "3:07"
  for (const m of txt.matchAll(/\b\d{1,3}(?:,\d{3})+(?:\.\d+)?\b|\b\d+(?:\.\d+)?\b/g)) {
    const val = Number(m[0].replace(/,/g, ""));
    if (Number.isFinite(val)) found.push(val);
  }

  // Palabras numéricas compuestas comunes en español
  if (/\bveinte\s+mil\b/.test(txt)) found.push(20000);
  if (/\bcuatro\s+mil\s+quinientos\b/.test(txt)) found.push(4500);
  if (/\bcuatro\s+mil\b(?!\s+quinientos)/.test(txt)) found.push(4000);
  if (/\btres\s+mil\b/.test(txt)) found.push(3000);
  if (/\bdos\s+mil\b/.test(txt)) found.push(2000);
  if (/\bdos\s+millones\b/.test(txt)) found.push(2000000);
  if (/\bdos\s+toneladas\s+y\s+media\b|\bdos\s+y\s+media\b|\b2\.5\b/.test(txt)) found.push(2.5);
  if (/\bdos\s+toneladas\b(?!\s+y\s+media)/.test(txt)) found.push(2);
  if (/\btres\s+y\s+siete\b/.test(txt)) {
    found.push(3);
    found.push(7);
  }
  if (/\bdoscientos?\s+cincuenta\b/.test(txt)) found.push(250);

  // Unidades simples junto a sustantivos cuantificados
  for (const [word, val] of Object.entries(SPANISH_NUM_WORDS)) {
    if (new RegExp(`\\b${word}\\s+(toneladas?|anos?|dias?|horas?|minutos?|veces?|metros?|bloques?)\\b`).test(txt)) {
      found.push(val);
    }
  }

  return Array.from(new Set(found));
}

/**
 * Valida que toda cifra en TopBanner coincida con las cifras de `narration_excerpt`.
 * @param {Array<Record<string, any>>} scenes
 */
export function validateBannerNumberConsistency(scenes) {
  const errors = [];
  for (let i = 0; i < scenes.length; i += 1) {
    const sc = scenes[i];
    const order = sc.scene_order ?? i + 1;
    const banner = String(sc.banner_text || "").trim();
    const excerpt = String(sc.narration_excerpt || "").trim();
    if (!banner || !excerpt) continue;

    // Ignorar años históricos sueltos (ej. "250 A. C.") cuando el guion dice "dos mil años"
    const bannerNums = extractNumbersFromText(banner);
    const scriptNums = extractNumbersFromText(excerpt);
    if (bannerNums.length === 0 || scriptNums.length === 0) continue;

    for (const bNum of bannerNums) {
      if (bNum === 250 && /dos\s+mil\s+anos/.test(normText(excerpt))) continue;
      if (!scriptNums.some((sNum) => Math.abs(sNum - bNum) < 0.001)) {
        errors.push(
          `Escena ${order}: contradicción numérica — banner dice '${bNum}' ("${banner}") pero narración tiene [${scriptNums.join(", ")}] ("${excerpt.slice(0, 60)}").`
        );
      }
    }
  }
  return { passed: errors.length === 0, errors };
}

/**
 * Valida coherencia semántica obligatoria entre guion y set/props/acciones visibles.
 * @param {Array<Record<string, any>>} scenes
 */
export function validateSemanticSceneAlignment(scenes) {
  const errors = [];
  for (let i = 0; i < scenes.length; i += 1) {
    const sc = scenes[i];
    const order = sc.scene_order ?? i + 1;
    const txt = normText(sc.narration_excerpt || "");
    if (!txt) continue;

    const bg = String(sc.background_id || "");
    const propTypes = new Set(
      (Array.isArray(sc.interactive_props_3d) ? sc.interactive_props_3d : []).map((p) => String(p.type || ""))
    );
    const actions = new Set([
      ...(Array.isArray(sc.scene_actions) ? sc.scene_actions.map((a) => String(a.action || "")) : []),
      ...(Array.isArray(sc.characters_json) ? sc.characters_json.map((c) => String(c.action_name || "")) : []),
    ]);

    if (/gran piramide|cuatro mil anos|4,000 anos|4000 anos/.test(txt)) {
      if (bg === "stage3d_egypt_village") {
        errors.push(`Escena ${order}: habla de la Gran Pirámide pero usa 'stage3d_egypt_village' (pozo sin pirámide).`);
      } else if (!/pyramid|quarry|palace/.test(bg) && !propTypes.has("pyramid_model")) {
        errors.push(`Escena ${order}: menciona la Gran Pirámide pero no muestra pirámide en cuadro ('${bg}').`);
      }
    }

    if (/rampa|trineo|cuerda|arrastraban/.test(txt)) {
      if (!actions.has("haul_rope") && bg !== "stage3d_egypt_pyramid_site") {
        errors.push(`Escena ${order}: narra arrastre/rampa/cuerda sin acción 'haul_rope' ni set de rampa ('${bg}').`);
      }
    }

    if (/alinea\w*\s+(la\s+base\s+)?(al|con\s+el)\s+norte|norte\s+verdadero/.test(txt)) {
      if (!propTypes.has("compass_north")) {
        errors.push(`Escena ${order}: menciona alineación al norte pero falta prop 'compass_north'.`);
      }
    }

    if (/veinte\s+mil|20,000|miles\s+de\s+obreros/.test(txt)) {
      const hasCrowdSet = bg === "stage3d_egypt_pyramid_site";
      const charsCount = Array.isArray(sc.characters_json) ? sc.characters_json.length : 0;
      if (!hasCrowdSet && charsCount < 2) {
        errors.push(`Escena ${order}: menciona miles de obreros pero no usa set con multitud ni varios obreros.`);
      }
    }

    if (/engranaje|reloj/.test(txt) && /misterio|archivo/.test(txt)) {
      if (bg !== "stage3d_noir_archive_room" && !propTypes.has("gear_cluster")) {
        errors.push(`Escena ${order}: menciona archivo/reloj/engranajes sin set de archivo ni 'gear_cluster'.`);
      }
    }
  }
  return { passed: errors.length === 0, errors };
}

/**
 * Verifica margen de seguridad lateral (sin actores recortados) y colisiones actor-actor.
 * @param {Array<Record<string, any>>} scenes
 */
export function validateActorEdgeMarginAndCollisions(scenes) {
  const errors = [];
  for (let i = 0; i < scenes.length; i += 1) {
    const sc = scenes[i];
    const order = sc.scene_order ?? i + 1;
    const chars = Array.isArray(sc.characters_json) ? sc.characters_json : [];

    for (const c of chars) {
      const x = Number(c.x ?? 50);
      if (x < 22 || x > 78) {
        errors.push(`Escena ${order}: actor '${c.id}' en x=${x} fuera del margen lateral seguro [22, 78].`);
      }
    }

    for (let a = 0; a < chars.length; a += 1) {
      for (let b = a + 1; b < chars.length; b += 1) {
        const dx = Math.abs(Number(chars[a].x ?? 50) - Number(chars[b].x ?? 50));
        const dz = Math.abs(Number(chars[a].z_depth ?? 0) - Number(chars[b].z_depth ?? 0));
        if (dx < 18 && dz < 0.75) {
          errors.push(
            `Escena ${order}: posible colisión entre '${chars[a].id}' y '${chars[b].id}' (dx=${dx}, dz=${dz.toFixed(2)}).`
          );
        }
      }
    }
  }
  return { passed: errors.length === 0, errors };
}

function isFrontFacingSingleClone(scene) {
  const chars = Array.isArray(scene.characters_json) ? scene.characters_json : [];
  if (chars.length !== 1) return false;
  const c = chars[0];
  const facing = Math.abs(Number(c.facing_deg ?? 0));
  const x = Number(c.x ?? 50);
  const action = String(c.action_name || "");
  const isCentered = x >= 40 && x <= 60;
  const isFrontal = facing <= 18;
  const isPassive = !action || action === "idle" || action === "react_shock";
  return isCentered && isFrontal && isPassive && scene.shot_type !== "prop_focus";
}

/**
 * Valida un arreglo de escenas contra el contrato narrativo-visual v2.
 * @param {Array<Record<string, any>>} scenes
 * @param {{ strict?: boolean, maxSceneMs?: number }} [options]
 */
export function validateSceneContract(scenes, options = {}) {
  const strict = options.strict !== false;
  const maxSceneMs = options.maxSceneMs ?? 0;
  const errors = [];
  const warnings = [];

  if (!Array.isArray(scenes) || scenes.length === 0) {
    return {
      valid: false,
      score: 0,
      metrics: { sceneCount: 0 },
      errors: ["scenes.json vacío o inválido."],
      warnings: [],
    };
  }

  const total = scenes.length;
  const bgs = new Map();
  const shots = new Set();
  const renderModes = new Set();
  const distinctCharIds = new Set();
  const charSignatures = new Map();
  let frontCloneCount = 0;
  let actionsCovered = 0;
  let floatingPropViolations = 0;
  let missingFieldsCount = 0;
  let consecutiveDuplicates = 0;
  let costumeMutations = 0;
  let longSceneCount = 0;

  let prevKey = "";

  for (let i = 0; i < total; i += 1) {
    const sc = scenes[i];
    const order = sc.scene_order ?? i + 1;

    const missing = REQUIRED_FIELDS.filter((f) => {
      const val = sc[f];
      return val === undefined || val === null || String(val).trim() === "";
    });
    if (missing.length > 0) {
      missingFieldsCount += 1;
      const msg = `Escena ${order}: faltan campos de contrato (${missing.join(", ")}).`;
      if (strict) errors.push(msg);
      else warnings.push(msg);
    }

    if (maxSceneMs > 0 && typeof sc.start_ms === "number" && typeof sc.end_ms === "number") {
      if (sc.end_ms - sc.start_ms > maxSceneMs) {
        longSceneCount += 1;
        errors.push(`Escena ${order}: dura ${sc.end_ms - sc.start_ms}ms > máximo ${maxSceneMs}ms.`);
      }
    }

    const bg = String(sc.background_id || "");
    if (bg) bgs.set(bg, (bgs.get(bg) || 0) + 1);
    if (sc.shot_type) shots.add(String(sc.shot_type));
    if (sc.render_mode) renderModes.add(String(sc.render_mode));

    if (isFrontFacingSingleClone(sc)) frontCloneCount += 1;

    const hasSceneActions = Array.isArray(sc.scene_actions) && sc.scene_actions.some((a) => a && a.action && a.action !== "idle");
    const hasCharAction = Array.isArray(sc.characters_json) && sc.characters_json.some((c) => c && c.action_name && c.action_name !== "idle");
    const hasAnimatedProp = Array.isArray(sc.interactive_props_3d) && sc.interactive_props_3d.some((p) => p && p.animate && p.animate !== "none");
    if (hasSceneActions || hasCharAction || hasAnimatedProp || sc.shot_type === "prop_focus") {
      actionsCovered += 1;
    }

    if (Array.isArray(sc.interactive_props_3d)) {
      for (const p of sc.interactive_props_3d) {
        if (p && typeof p.y === "number" && p.y > 0.05 && p.flying !== true) {
          floatingPropViolations += 1;
          errors.push(`Escena ${order}: prop '${p.id}' en y=${p.y} sin flying=true.`);
        }
      }
    }

    const chars = Array.isArray(sc.characters_json) ? sc.characters_json : [];
    const sortedIds = chars.map((c) => String(c.id || "")).sort().join(",");
    for (const c of chars) {
      if (!c || !c.id) continue;
      distinctCharIds.add(String(c.id));
      if (c.allow_costume_change) continue;
      const sig = `${c.outfit || ""}|${c.hair_style || ""}|${c.skin_tone || ""}|${c.gender || ""}`;
      const prevSig = charSignatures.get(String(c.id));
      if (prevSig && prevSig !== sig) {
        costumeMutations += 1;
        errors.push(`Escena ${order}: mutación injustificada en '${c.id}' (${prevSig} -> ${sig}).`);
      } else if (!prevSig) {
        charSignatures.set(String(c.id), sig);
      }
    }

    const compKey = `${bg}|${sc.shot_type || ""}|${sortedIds}`;
    if (i > 0 && compKey === prevKey) {
      consecutiveDuplicates += 1;
      errors.push(`Escena ${order}: composición consecutiva duplicada (${compKey}).`);
    }
    prevKey = compKey;
  }

  // Nuevos checks estrictos Fase 2
  const numCheck = validateBannerNumberConsistency(scenes);
  const semCheck = validateSemanticSceneAlignment(scenes);
  const marginCheck = validateActorEdgeMarginAndCollisions(scenes);
  errors.push(...numCheck.errors, ...semCheck.errors, ...marginCheck.errors);

  const frontFacingCloneRatio = Number((frontCloneCount / total).toFixed(3));
  const actionCoverageRatio = Number((actionsCovered / total).toFixed(3));
  const maxBgCount = Math.max(0, ...Array.from(bgs.values()));
  const backgroundMaxShare = Number((maxBgCount / total).toFixed(3));
  const uniqueBackgrounds = bgs.size;
  const uniqueShotTypes = shots.size;
  const distinctVisualCharacters = distinctCharIds.size;

  if (frontFacingCloneRatio > 0.45) {
    errors.push(
      `Clon frontal excesivo: ${(frontFacingCloneRatio * 100).toFixed(0)}% de las escenas repiten un solo personaje mirando a cámara (máx 45%).`
    );
  }
  if (total >= 6 && uniqueShotTypes < 3) {
    errors.push(`Poca variedad de planos: ${uniqueShotTypes} tipos (mínimo 3).`);
  }
  if (total >= 6 && uniqueBackgrounds < 3) {
    errors.push(`Poca variedad de escenarios: ${uniqueBackgrounds} fondos (mínimo 3).`);
  }
  if (total >= 6 && backgroundMaxShare > 0.45) {
    warnings.push(
      `Un fondo ocupa ${(backgroundMaxShare * 100).toFixed(0)}% del video (recomendado <= 45%).`
    );
  }
  if (actionCoverageRatio < 0.85) {
    errors.push(
      `Cobertura de acciones insuficiente: ${(actionCoverageRatio * 100).toFixed(0)}% (mínimo 85%).`
    );
  }

  let score = 100;
  score -= Math.max(0, Math.round((frontFacingCloneRatio - 0.15) * 80));
  score -= consecutiveDuplicates * 14;
  score -= costumeMutations * 18;
  score -= floatingPropViolations * 15;
  score -= numCheck.errors.length * 14;
  score -= semCheck.errors.length * 14;
  score -= marginCheck.errors.length * 12;
  score -= longSceneCount * 8;
  score -= Math.min(25, missingFieldsCount * 3);
  if (uniqueShotTypes < 3) score -= 18;
  if (uniqueBackgrounds < 3) score -= 18;
  if (actionCoverageRatio < 0.85) score -= Math.round((0.85 - actionCoverageRatio) * 60);
  score = Math.max(0, Math.min(100, score));

  return {
    valid: errors.length === 0,
    score,
    metrics: {
      sceneCount: total,
      frontFacingCloneRatio,
      distinctVisualCharacters,
      uniqueShotTypes,
      uniqueBackgrounds,
      backgroundMaxShare,
      renderModesCount: renderModes.size,
      consecutiveDuplicateCompositions: consecutiveDuplicates,
      actionCoverageRatio,
      costumeConsistencyPassed: costumeMutations === 0,
      costumeMutations,
      floatingPropViolations,
      missingFieldsCount,
      bannerNumberConsistencyPassed: numCheck.passed,
      semanticAlignmentPassed: semCheck.passed,
      actorEdgeMarginPassed: marginCheck.passed,
      longSceneCount,
    },
    errors,
    warnings,
  };
}
