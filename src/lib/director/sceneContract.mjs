/**
 * Contrato Estructurado de Escenas & Validador Anti-Clon (Hito 3).
 * Bloquea ANTES del render videos que repiten un solo muñeco frontal en todas las escenas,
 * reciclan el mismo fondo/plano, carecen de acciones reales, mutan vestuario sin razón
 * o tienen objetos 3D flotando.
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
 * Valida un arreglo de escenas contra el contrato narrativo-visual.
 * @param {Array<Record<string, any>>} scenes
 * @param {{ strict?: boolean }} [options]
 */
export function validateSceneContract(scenes, options = {}) {
  const strict = options.strict !== false;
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

  let prevKey = "";

  for (let i = 0; i < total; i += 1) {
    const sc = scenes[i];
    const order = sc.scene_order ?? i + 1;

    // 1. Campos obligatorios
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

    // 2. Fondos y planos
    const bg = String(sc.background_id || "");
    if (bg) bgs.set(bg, (bgs.get(bg) || 0) + 1);
    if (sc.shot_type) shots.add(String(sc.shot_type));
    if (sc.render_mode) renderModes.add(String(sc.render_mode));

    // 3. Clon frontal
    if (isFrontFacingSingleClone(sc)) frontCloneCount += 1;

    // 4. Cobertura de acciones o prop 3D animado
    const hasSceneActions = Array.isArray(sc.scene_actions) && sc.scene_actions.some((a) => a && a.action && a.action !== "idle");
    const hasCharAction = Array.isArray(sc.characters_json) && sc.characters_json.some((c) => c && c.action_name && c.action_name !== "idle");
    const hasAnimatedProp = Array.isArray(sc.interactive_props_3d) && sc.interactive_props_3d.some((p) => p && p.animate && p.animate !== "none");
    if (hasSceneActions || hasCharAction || hasAnimatedProp || sc.shot_type === "prop_focus") {
      actionsCovered += 1;
    }

    // 5. Props flotantes injustificados
    if (Array.isArray(sc.interactive_props_3d)) {
      for (const p of sc.interactive_props_3d) {
        if (p && typeof p.y === "number" && p.y > 0.05 && p.flying !== true) {
          floatingPropViolations += 1;
          errors.push(`Escena ${order}: prop '${p.id}' en y=${p.y} sin flying=true.`);
        }
      }
    }

    // 6. Consistencia de vestuario por character.id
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

    // 7. Duplicado consecutivo de composición
    const compKey = `${bg}|${sc.shot_type || ""}|${sortedIds}`;
    if (i > 0 && compKey === prevKey) {
      consecutiveDuplicates += 1;
      errors.push(`Escena ${order}: composición consecutiva duplicada (${compKey}).`);
    }
    prevKey = compKey;
  }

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
    },
    errors,
    warnings,
  };
}
