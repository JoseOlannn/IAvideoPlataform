/**
 * Storyboard & Continuity Engine (Sección C).
 * Enlaza escenas previas/siguientes y valida continuidad narrativa, de personaje e iluminación.
 */

export function enrichStoryboardLinks(scenes) {
  const ordered = [...(Array.isArray(scenes) ? scenes : [])].sort(
    (a, b) => Number(a.scene_order ?? 0) - Number(b.scene_order ?? 0)
  );
  return ordered.map((scene, idx) => ({
    ...scene,
    duration_ms: Math.max(0, Number(scene.end_ms || 0) - Number(scene.start_ms || 0)),
    prev_scene_order: idx > 0 ? ordered[idx - 1].scene_order : null,
    next_scene_order: idx < ordered.length - 1 ? ordered[idx + 1].scene_order : null,
  }));
}

export function validateStoryboardContinuity(scenes, options = {}) {
  const linked = enrichStoryboardLinks(scenes);
  const warnings = [];
  const errors = [];

  if (linked.length === 0) {
    return {
      valid: false,
      score: 0,
      errors: ["Storyboard vacío: se requiere al menos 1 escena."],
      warnings: [],
      characterTracks: {},
      linkedScenes: [],
    };
  }

  const lastAppearanceByChar = new Map();
  const characterTracks = {};

  for (let i = 0; i < linked.length; i += 1) {
    const sc = linked[i];
    const tag = `Escena ${sc.scene_order}`;

    // Continuidad temporal
    if (i > 0) {
      const prev = linked[i - 1];
      if (sc.start_ms !== prev.end_ms) {
        errors.push(`${tag}: discontinuidad temporal (${prev.end_ms} -> ${sc.start_ms} ms).`);
      }

      // Cambio brusco de iluminación dentro de la misma locación
      if (
        prev.background_id === sc.background_id &&
        sc.transition === "hard_cut" &&
        ((prev.lighting === "warm" && sc.lighting === "cold") ||
          (prev.lighting === "cold" && sc.lighting === "warm"))
      ) {
        warnings.push(
          `${tag}: salto brusco de iluminación (${prev.lighting} -> ${sc.lighting}) con corte seco en '${sc.background_id}'.`
        );
      }
    }

    // Continuidad de apariencia por personaje
    const chars = Array.isArray(sc.characters_json) ? sc.characters_json : [];
    for (const ch of chars) {
      const cid = String(ch.id || "char");
      if (!characterTracks[cid]) {
        characterTracks[cid] = { appearances: 0, firstScene: sc.scene_order, lastScene: sc.scene_order, outfits: new Set() };
      }
      characterTracks[cid].appearances += 1;
      characterTracks[cid].lastScene = sc.scene_order;
      characterTracks[cid].outfits.add(ch.outfit || "casual");

      const prev = lastAppearanceByChar.get(cid);
      if (prev && !ch.allow_costume_change) {
        if (prev.outfit !== ch.outfit) {
          warnings.push(
            `${tag}: personaje '${cid}' cambió outfit (${prev.outfit} -> ${ch.outfit}) desde escena ${prev.scene_order}.`
          );
        }
        if (prev.hair_style && ch.hair_style && prev.hair_style !== ch.hair_style) {
          warnings.push(
            `${tag}: personaje '${cid}' cambió peinado (${prev.hair_style} -> ${ch.hair_style}).`
          );
        }
        if (prev.age_stage && ch.age_stage && prev.age_stage !== ch.age_stage) {
          warnings.push(
            `${tag}: personaje '${cid}' cambió edad (${prev.age_stage} -> ${ch.age_stage}).`
          );
        }
      }
      lastAppearanceByChar.set(cid, {
        scene_order: sc.scene_order,
        outfit: ch.outfit || "casual",
        hair_style: ch.hair_style,
        age_stage: ch.age_stage,
      });
    }
  }

  // Serializar sets en tracks
  const tracksOut = {};
  for (const [cid, tr] of Object.entries(characterTracks)) {
    tracksOut[cid] = {
      appearances: tr.appearances,
      firstScene: tr.firstScene,
      lastScene: tr.lastScene,
      outfits: [...tr.outfits],
    };
  }

  const penalty = errors.length * 25 + warnings.length * 5;
  const score = Math.max(0, Math.min(100, 100 - penalty));

  return {
    valid: errors.length === 0,
    score,
    profile: options.profile || "short",
    errors,
    warnings,
    characterTracks: tracksOut,
    linkedScenes: linked,
  };
}

export function buildStoryboardReviewDocument({
  slug,
  title,
  profile,
  scenes,
  continuity,
}) {
  const linked = continuity?.linkedScenes ?? enrichStoryboardLinks(scenes);
  const acts = [...new Set(linked.map((s) => s.act_label).filter(Boolean))];
  return {
    slug,
    title: title || slug,
    generatedAt: new Date().toISOString(),
    editProfile: profile,
    sceneCount: linked.length,
    acts,
    continuityScore: continuity?.score ?? 100,
    continuityValid: continuity?.valid ?? true,
    errors: continuity?.errors ?? [],
    warnings: continuity?.warnings ?? [],
    characterTracks: continuity?.characterTracks ?? {},
    scenes: linked.map((s) => ({
      order: s.scene_order,
      prev: s.prev_scene_order,
      next: s.next_scene_order,
      startMs: s.start_ms,
      endMs: s.end_ms,
      durationMs: s.duration_ms,
      act: s.act_label || null,
      goal: s.narrative_goal || null,
      visualStyle: s.visual_style || null,
      location: s.background_id,
      worldAction: s.world_action || "idle",
      shot: s.shot_type || "medium",
      camera: s.camera_motion,
      lighting: s.lighting || "neutral",
      colorGrade: s.color_grade || "neutral",
      transition: s.transition || "fade",
      sfx: s.sfx_cue || null,
      characters: (s.characters_json || []).map((c) => `${c.id}:${c.outfit}:${c.pose}:${c.expression}`),
      banner: s.banner_text || null,
    })),
  };
}

