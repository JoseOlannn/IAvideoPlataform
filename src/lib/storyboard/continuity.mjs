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

/**
 * Propaga estado narrativo y cinemático entre escenas (Motor 5.0 — Hito 5):
 * conserva posición final, dirección (`flipX`), expresión previa (`expression_from`),
 * fase de zancada y estado inicial de objetos físicos en arcos de acción (`action_arc_id`).
 */
export function propagateNarrativeContinuity(scenes) {
  const ordered = [...(Array.isArray(scenes) ? scenes : [])].sort(
    (a, b) => Number(a.scene_order ?? 0) - Number(b.scene_order ?? 0)
  );
  const lastCharState = new Map();
  const lastPhysicsByArc = new Map();

  return ordered.map((scene, idx) => {
    const prev = idx > 0 ? ordered[idx - 1] : null;
    const sameLocation = prev && prev.background_id === scene.background_id;
    const continueFlag = Boolean(scene.continue_from_prev || sameLocation);

    const nextChars = (Array.isArray(scene.characters_json) ? scene.characters_json : []).map((ch) => {
      const cid = String(ch.id || "char");
      const prevState = lastCharState.get(cid);
      let enriched = { ...ch };

      if (prevState && continueFlag) {
        if (ch.expression_from === undefined && prevState.expression && prevState.expression !== ch.expression) {
          enriched.expression_from = prevState.expression;
        }
        if (ch.initial_stride_phase === undefined && prevState.stridePhase !== undefined) {
          enriched.initial_stride_phase = prevState.stridePhase;
        }
        if (scene.continue_from_prev && ch.x === undefined && prevState.endX !== undefined) {
          enriched.x = prevState.endX;
        }
      }

      // Calcular estado final para la siguiente escena
      const seq = Array.isArray(enriched.action_sequence) ? enriched.action_sequence : [];
      const lastSeg = seq.length > 0 ? seq[seq.length - 1] : null;
      const endX = lastSeg?.move_to_x ?? enriched.move_to_x ?? enriched.x;
      const endY = lastSeg?.move_to_y ?? enriched.move_to_y ?? enriched.y;
      const distApprox = Math.abs(Number(endX ?? 50) - Number(enriched.x ?? 50));
      const nextPhase = Number(enriched.initial_stride_phase ?? 0) + (distApprox / 5) * 0.4;

      lastCharState.set(cid, {
        scene_order: scene.scene_order,
        endX,
        endY,
        flipX: enriched.flipX,
        expression: enriched.expression,
        stridePhase: Number(nextPhase.toFixed(3)),
      });

      return enriched;
    });

    let nextPhysics = Array.isArray(scene.physics_objects_json)
      ? scene.physics_objects_json.map((p) => ({ ...p }))
      : undefined;

    if (scene.action_arc_id && lastPhysicsByArc.has(scene.action_arc_id) && nextPhysics) {
      const inherited = lastPhysicsByArc.get(scene.action_arc_id);
      nextPhysics = nextPhysics.map((obj) =>
        obj.id === inherited.id && obj.continue_state !== false
          ? {
              ...obj,
              x: obj.x ?? inherited.x,
              y: obj.y ?? inherited.y,
              vx: obj.vx ?? inherited.vx,
              vy: obj.vy ?? inherited.vy,
            }
          : obj
      );
    }

    if (scene.action_arc_id && Array.isArray(nextPhysics) && nextPhysics.length > 0) {
      lastPhysicsByArc.set(scene.action_arc_id, { ...nextPhysics[0] });
    }

    return {
      ...scene,
      characters_json: nextChars,
      ...(nextPhysics ? { physics_objects_json: nextPhysics } : {}),
    };
  });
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

