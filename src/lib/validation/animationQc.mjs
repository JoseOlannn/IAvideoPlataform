/**
 * IAvideoPlataform Motor 5.0 — Hito 6: Animation Quality Control Engine.
 * Audita cinemática real (IK, foot planting, suavidad, lip-sync fonético, física,
 * interacciones y continuidad narrativa) sin depender solo de ffprobe.
 */

import { evaluateFacialRig } from "../animation/facialPerformance.mjs";
import { computeCharacterRigPose, RIG_SPACE } from "../animation/ikRig.mjs";
import { evaluateSceneInteractions } from "../animation/interactions.mjs";
import { validateStoryboardContinuity } from "../storyboard/continuity.mjs";

function clampScore(v) {
  return Math.max(0, Math.min(100, Math.round(v)));
}

export function runAnimationQc({
  scenes = [],
  captions = [],
  fps = 30,
  canvasW = 1080,
  canvasH = 1920,
}) {
  const ordered = [...(Array.isArray(scenes) ? scenes : [])].sort(
    (a, b) => Number(a.scene_order ?? 0) - Number(b.scene_order ?? 0)
  );
  const defects = [];
  const warnings = [];

  let maxBoneErrorPx = 0;
  let maxFootSlipPxPerFrame = 0;
  let footSamples = 0;
  let teleportCount = 0;
  let lipActiveHits = 0;
  let lipActiveTotal = 0;
  let lipSilenceClosedHits = 0;
  let lipSilenceTotal = 0;
  let interactionsEvaluated = 0;
  let physicsImpactsDetected = 0;

  const sampleStepFrames = 3; // 10 muestras por segundo

  for (const scene of ordered) {
    const durMs = Math.max(100, Number(scene.end_ms || 0) - Number(scene.start_ms || 0));
    const durFrames = Math.max(3, Math.round((durMs / 1000) * fps));
    const chars = Array.isArray(scene.characters_json) ? scene.characters_json : [];

    const prevFootWorld = new Map();
    const prevWorldPos = new Map();

    for (let f = 0; f <= durFrames; f += sampleStepFrames) {
      const globalMs = Number(scene.start_ms || 0) + (f / fps) * 1000;
      const activeWordObj =
        captions.length > 0
          ? captions.find((w) => globalMs >= w.startMs - 20 && globalMs <= w.endMs + 40) ?? null
          : null;
      const isSpeakingNow = Boolean(activeWordObj);
      const wordProgress = activeWordObj
        ? Math.max(
            0,
            Math.min(1, (globalMs - activeWordObj.startMs) / Math.max(1, activeWordObj.endMs - activeWordObj.startMs))
          )
        : 0.5;

      const charStates = {};
      for (const ch of chars) {
        const rig = computeCharacterRigPose({
          character: ch,
          sceneFrame: f,
          sceneDurationFrames: durFrames,
          fps,
          canvasW,
          canvasH,
          isSpeaking: isSpeakingNow,
          scaleMultiplier: 1.0,
        });
        charStates[ch.id] = { ...rig, flipX: ch.flipX };

        // 1. Integridad de huesos IK (cero deformación)
        const expected = [
          [rig.bones.leftLeg.upperLength, RIG_SPACE.upperLegLen],
          [rig.bones.leftLeg.lowerLength, RIG_SPACE.lowerLegLen],
          [rig.bones.rightLeg.upperLength, RIG_SPACE.upperLegLen],
          [rig.bones.rightLeg.lowerLength, RIG_SPACE.lowerLegLen],
          [rig.bones.leftArm.upperLength, RIG_SPACE.upperArmLen],
          [rig.bones.leftArm.lowerLength, RIG_SPACE.lowerArmLen],
          [rig.bones.rightArm.upperLength, RIG_SPACE.upperArmLen],
          [rig.bones.rightArm.lowerLength, RIG_SPACE.lowerArmLen],
        ];
        for (const [actual, target] of expected) {
          const err = Math.abs(actual - target);
          if (err > maxBoneErrorPx) maxBoneErrorPx = err;
        }

        // 2. Foot planting (evitar deslizamientos cuando el pie está apoyado)
        if ((rig.pose === "walking" || rig.pose === "running") && !rig.isAirborne) {
          const s = rig.effectiveScale || 1;
          const feet = [
            ["L", rig.footLeft],
            ["R", rig.footRight],
          ];
          for (const [side, foot] of feet) {
            const key = `${ch.id}_${side}`;
            const fx = rig.worldX + (foot.x - RIG_SPACE.centerX) * s;
            const prev = prevFootWorld.get(key);
            if (prev && prev.planted && foot.planted && f - prev.frame === sampleStepFrames) {
              const slipPerFrame = Math.abs(fx - prev.x) / sampleStepFrames;
              footSamples += 1;
              if (slipPerFrame > maxFootSlipPxPerFrame) {
                maxFootSlipPxPerFrame = slipPerFrame;
              }
            }
            prevFootWorld.set(key, { x: fx, planted: foot.planted, frame: f });
          }
        }

        // 3. Suavidad de desplazamiento (sin teletransportaciones internas)
        const prevPos = prevWorldPos.get(ch.id);
        if (prevPos && f - prevPos.frame === sampleStepFrames) {
          const jumpDist = Math.hypot(rig.worldX - prevPos.x, rig.worldY - prevPos.y);
          if (jumpDist > 260) {
            teleportCount += 1;
            defects.push(
              `Escena ${scene.scene_order} (${ch.id}): salto brusco de ${Math.round(jumpDist)} px en ${sampleStepFrames} frames.`
            );
          }
        }
        prevWorldPos.set(ch.id, { x: rig.worldX, y: rig.worldY, frame: f });

        // 4. Lip-sync fonético (habla abierta en palabras vs cerrada en silencios)
        if (captions.length > 0 && ch.speaking !== false) {
          const face = evaluateFacialRig({
            expression: ch.expression || "neutral",
            expressionFrom: ch.expression_from || null,
            transitionFrames: ch.expression_transition_frames ?? 10,
            sceneFrame: f,
            seed: rig.seed,
            isSpeaking: isSpeakingNow,
            activeWord: activeWordObj?.word ?? null,
            wordProgress,
          });
          if (isSpeakingNow) {
            lipActiveTotal += 1;
            if (face.mouthOpen >= 0.04) lipActiveHits += 1;
          } else {
            lipSilenceTotal += 1;
            if (face.mouthOpen <= 0.25 || ch.expression === "shocked") {
              lipSilenceClosedHits += 1;
            }
          }
        }
      }

      // 5. Interacciones y física
      if (
        (Array.isArray(scene.interactions_json) && scene.interactions_json.length > 0) ||
        (Array.isArray(scene.physics_objects_json) && scene.physics_objects_json.length > 0)
      ) {
        const inter = evaluateSceneInteractions({
          scene,
          sceneFrame: f,
          sceneDurationFrames: durFrames,
          fps,
          canvasW,
          canvasH,
          characterStates: charStates,
        });
        interactionsEvaluated += 1;
        if (inter.impactEvents.length > physicsImpactsDetected) {
          physicsImpactsDetected = inter.impactEvents.length;
        }
      }
    }
  }

  // 6. Continuidad narrativa entre escenas
  const continuity = validateStoryboardContinuity(ordered);
  if (!continuity.valid) {
    defects.push(...continuity.errors);
  }
  warnings.push(...continuity.warnings);

  if (maxBoneErrorPx > 0.5) {
    defects.push(`Extremidad deformada detectada por IK: error máximo ${maxBoneErrorPx.toFixed(2)} px (> 0.5 px).`);
  }
  // En modo v4 explicitamente se permite reportar deslizamiento como defecto informativo
  const hasV4Only = ordered.every((s) =>
    (s.characters_json || []).every((c) => c.rig_mode === "v4")
  );
  if (!hasV4Only && footSamples > 0 && maxFootSlipPxPerFrame > 14) {
    warnings.push(
      `Deslizamiento moderado de pie detectado: ${maxFootSlipPxPerFrame.toFixed(1)} px/frame (muestras=${footSamples}).`
    );
  }

  const lipCoveragePct =
    lipActiveTotal > 0 ? clampScore((lipActiveHits / lipActiveTotal) * 100) : 100;
  const lipSilencePct =
    lipSilenceTotal > 0 ? clampScore((lipSilenceClosedHits / lipSilenceTotal) * 100) : 100;
  const limbScore = maxBoneErrorPx <= 0.5 ? 100 : clampScore(100 - maxBoneErrorPx * 10);
  const smoothnessScore = clampScore(100 - teleportCount * 20);
  const lipSyncScore = clampScore(lipCoveragePct * 0.65 + lipSilencePct * 0.35);

  const overallAnimationScore = clampScore(
    limbScore * 0.25 +
      smoothnessScore * 0.2 +
      lipSyncScore * 0.2 +
      continuity.score * 0.2 +
      (interactionsEvaluated > 0 ? 100 : 80) * 0.15
  );

  return {
    passed: defects.length === 0 && overallAnimationScore >= 75,
    overallAnimationScore,
    metrics: {
      sceneCount: ordered.length,
      maxBoneErrorPx: Number(maxBoneErrorPx.toFixed(4)),
      maxFootSlipPxPerFrame: Number(maxFootSlipPxPerFrame.toFixed(2)),
      footSamples,
      teleportCount,
      lipSyncCoveragePct: lipCoveragePct,
      lipSyncSilencePct: lipSilencePct,
      continuityScore: continuity.score,
      interactionsEvaluated,
      physicsImpactsDetected,
    },
    scores: {
      limbIntegrity: limbScore,
      motionSmoothness: smoothnessScore,
      lipSyncAlignment: lipSyncScore,
      narrativeContinuity: continuity.score,
    },
    defects,
    warnings,
  };
}
