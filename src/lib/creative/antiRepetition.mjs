/**
 * Creative Evolution Engine — 6. Anti-Repetition Engine.
 * Mide similitud entre escenas (intra-video e inter-video), detecta repeticiones
 * injustificadas y exonera escenas enlazadas por continuidad narrativa.
 */

function clampScore(v) {
  return Math.max(0, Math.min(100, Math.round(v)));
}

function jaccard(setA, setB) {
  if (setA.size === 0 && setB.size === 0) return 0;
  let inter = 0;
  for (const x of setA) {
    if (setB.has(x)) inter += 1;
  }
  const union = setA.size + setB.size - inter;
  return union === 0 ? 0 : inter / union;
}

function sceneActions(scene) {
  const s = new Set();
  for (const ch of scene?.characters_json || []) {
    if (Array.isArray(ch.action_sequence) && ch.action_sequence.length > 0) {
      for (const seg of ch.action_sequence) s.add(String(seg.pose || seg.action || "idle"));
    } else if (ch.action_name) {
      s.add(String(ch.action_name));
    } else if (ch.pose) {
      s.add(String(ch.pose));
    }
  }
  return s;
}

function sceneAssetArchetypes(scene) {
  const s = new Set();
  for (const a of scene?.procedural_assets_json || []) {
    s.add(`${a.category}:${a.archetype}`);
  }
  return s;
}

/**
 * Calcula similitud ponderada [0..1] entre dos escenas en 6 ejes.
 * @param {Record<string, any>} sceneA
 * @param {Record<string, any>} sceneB
 */
export function computeScenePairSimilarity(sceneA, sceneB) {
  const actionSim = jaccard(sceneActions(sceneA), sceneActions(sceneB));
  const compA = sceneA?.composition_spec?.layout || `${sceneA?.shot_type || ""}:${sceneA?.characters_json?.[0]?.x ?? 50}`;
  const compB = sceneB?.composition_spec?.layout || `${sceneB?.shot_type || ""}:${sceneB?.characters_json?.[0]?.x ?? 50}`;
  const compositionSim = compA === compB ? 1 : 0;
  const cameraSim = sceneA?.camera_motion === sceneB?.camera_motion ? 1 : 0;
  const backgroundSim = sceneA?.background_id === sceneB?.background_id ? 1 : 0;
  const effectSim = (sceneA?.effect_id || "none") === (sceneB?.effect_id || "none") ? 1 : 0;
  const assetsSim = jaccard(sceneAssetArchetypes(sceneA), sceneAssetArchetypes(sceneB));

  const weighted =
    actionSim * 0.24 +
    compositionSim * 0.2 +
    cameraSim * 0.16 +
    backgroundSim * 0.16 +
    effectSim * 0.12 +
    assetsSim * 0.12;

  return {
    total: Number(weighted.toFixed(3)),
    axes: {
      action: Number(actionSim.toFixed(2)),
      composition: compositionSim,
      camera: cameraSim,
      background: backgroundSim,
      effect: effectSim,
      assets: Number(assetsSim.toFixed(2)),
    },
  };
}

/**
 * Audita diversidad intra-video y penaliza únicamente repeticiones injustificadas.
 * @param {Record<string, any>[]} scenes
 */
export function auditVideoDiversity(scenes) {
  const ordered = [...(Array.isArray(scenes) ? scenes : [])].sort(
    (a, b) => Number(a.scene_order ?? 0) - Number(b.scene_order ?? 0)
  );
  const n = Math.max(1, ordered.length);

  const actionKeys = new Set();
  const compKeys = new Set();
  const cameraKeys = new Set();
  const effectKeys = new Set();
  const bgKeys = new Set();
  const assetSigs = new Set();
  const assetArchs = new Set();

  let repeatedConsecutive = 0;
  let justifiedContinuityLinks = 0;
  const violations = [];
  let penalty = 0;

  for (let i = 0; i < ordered.length; i += 1) {
    const sc = ordered[i];
    const acts = [...sceneActions(sc)].join("->");
    if (acts) actionKeys.add(acts);
    compKeys.add(sc.composition_spec?.layout || `${sc.shot_type || "medium"}:${sc.characters_json?.[0]?.x ?? 50}`);
    cameraKeys.add(sc.camera_motion || "static");
    effectKeys.add(sc.effect_id || "none");
    bgKeys.add(sc.background_id || "room");
    for (const a of sc.procedural_assets_json || []) {
      assetArchs.add(`${a.category}:${a.archetype}`);
      if (a.signature) assetSigs.add(a.signature);
    }

    if (i > 0) {
      const prev = ordered[i - 1];
      const isJustified =
        Boolean(sc.continue_from_prev) ||
        (sc.action_arc_id && prev.action_arc_id && sc.action_arc_id === prev.action_arc_id);

      if (isJustified) {
        justifiedContinuityLinks += 1;
        continue;
      }

      const sim = computeScenePairSimilarity(prev, sc);
      if (sim.axes.action >= 0.99) {
        violations.push({ sceneOrder: sc.scene_order, type: "same_action", withScene: prev.scene_order, severity: 10 });
        penalty += 10;
        repeatedConsecutive += 1;
      }
      if (sim.axes.composition === 1) {
        violations.push({ sceneOrder: sc.scene_order, type: "same_composition", withScene: prev.scene_order, severity: 8 });
        penalty += 8;
        repeatedConsecutive += 1;
      }
      if (sim.axes.camera === 1) {
        violations.push({ sceneOrder: sc.scene_order, type: "same_camera", withScene: prev.scene_order, severity: 7 });
        penalty += 7;
        repeatedConsecutive += 1;
      }
      if (sim.axes.effect === 1 && (sc.effect_id || "none") !== "none") {
        violations.push({ sceneOrder: sc.scene_order, type: "same_effect", withScene: prev.scene_order, severity: 6 });
        penalty += 6;
        repeatedConsecutive += 1;
      }
      if (sim.axes.background === 1) {
        violations.push({ sceneOrder: sc.scene_order, type: "same_background", withScene: prev.scene_order, severity: 9 });
        penalty += 9;
        repeatedConsecutive += 1;
      }
      if (sim.total >= 0.58) {
        violations.push({ sceneOrder: sc.scene_order, type: "high_similarity", withScene: prev.scene_order, similarity: sim.total, severity: 14 });
        penalty += 14;
      }
    }
  }

  const ratio = (setObj) => Math.min(1, setObj.size / n);
  const metrics = {
    sceneCount: ordered.length,
    actionDiversityPct: clampScore(ratio(actionKeys) * 100),
    compositionDiversityPct: clampScore(ratio(compKeys) * 100),
    cameraDiversityPct: clampScore(ratio(cameraKeys) * 100),
    effectDiversityPct: clampScore(ratio(effectKeys) * 100),
    backgroundReusePct: clampScore((1 - Math.min(1, bgKeys.size / n)) * 100),
    uniqueBackgrounds: bgKeys.size,
    uniqueProceduralArchetypes: assetArchs.size,
    uniqueAssetSignatures: assetSigs.size,
    justifiedContinuityLinks,
    repeatedConsecutive,
    repetitionPenalty: penalty,
  };

  const rawScore =
    metrics.actionDiversityPct * 0.25 +
    metrics.compositionDiversityPct * 0.2 +
    metrics.cameraDiversityPct * 0.2 +
    metrics.effectDiversityPct * 0.15 +
    (100 - metrics.backgroundReusePct) * 0.2 -
    penalty;

  const overallCreativityScore = clampScore(rawScore);

  return {
    overallCreativityScore,
    metrics,
    violations,
    passed: overallCreativityScore >= 72 && violations.filter((v) => v.type === "high_similarity").length === 0,
  };
}

/**
 * Compara múltiples planes de video para medir unicidad inter-video (cero reciclaje).
 * @param {Array<{ slug: string, genre?: string, scenes: Record<string, any>[] }>} videos
 */
export function compareVideosDiversity(videos) {
  const pairs = [];
  for (let i = 0; i < videos.length; i += 1) {
    for (let j = i + 1; j < videos.length; j += 1) {
      const a = videos[i];
      const b = videos[j];
      const sigsA = new Set(a.scenes.flatMap((s) => (s.procedural_assets_json || []).map((x) => x.signature)));
      const sigsB = new Set(b.scenes.flatMap((s) => (s.procedural_assets_json || []).map((x) => x.signature)));
      const actsA = new Set(a.scenes.flatMap((s) => [...sceneActions(s)]));
      const actsB = new Set(b.scenes.flatMap((s) => [...sceneActions(s)]));
      const archA = new Set(a.scenes.flatMap((s) => [...sceneAssetArchetypes(s)]));
      const archB = new Set(b.scenes.flatMap((s) => [...sceneAssetArchetypes(s)]));
      const palA = new Set(a.scenes.map((s) => s.composition_spec?.palette).filter(Boolean));
      const palB = new Set(b.scenes.map((s) => s.composition_spec?.palette).filter(Boolean));

      const signatureOverlap = jaccard(sigsA, sigsB);
      const archetypeOverlap = jaccard(archA, archB);
      const actionOverlap = jaccard(actsA, actsB);
      const paletteOverlap = jaccard(palA, palB);
      const avgSimilarity = (signatureOverlap + archetypeOverlap + actionOverlap + paletteOverlap) / 4;

      pairs.push({
        videoA: a.slug,
        videoB: b.slug,
        signatureOverlapPct: clampScore(signatureOverlap * 100),
        archetypeOverlapPct: clampScore(archetypeOverlap * 100),
        actionOverlapPct: clampScore(actionOverlap * 100),
        paletteOverlapPct: clampScore(paletteOverlap * 100),
        uniquenessPct: clampScore((1 - avgSimilarity) * 100),
      });
    }
  }
  const avgUniqueness =
    pairs.length > 0
      ? clampScore(pairs.reduce((acc, p) => acc + p.uniquenessPct, 0) / pairs.length)
      : 100;
  return { pairs, averageInterVideoUniquenessPct: avgUniqueness };
}
