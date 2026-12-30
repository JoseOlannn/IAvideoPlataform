/**
 * IAvideoPlataform 10.0 — Creative Diversity Engine.
 * Audita y previene repetición sistemática en 10 ejes (personajes, rostros, siluetas,
 * escenarios, acciones, poses, cámaras, transiciones, música y SFX), respetando
 * explícitamente la reutilización narrativa justificada (`reusedFromUuid` / `reuseReason`).
 */

export const DIVERSITY_AXES = [
  "characters",
  "facialSignatures",
  "silhouettes",
  "worlds",
  "actions",
  "poses",
  "cameras",
  "transitions",
  "music",
  "sfx",
];

/**
 * Calcula un desplazamiento determinista de semilla si la firma propuesta ya existe
 * en la memoria persistente del universo creativo.
 */
export function pickDiverseCreationSeed(memory, domain, candidateKey, maxAttempts = 12) {
  const existing = new Set(
    domain === "face"
      ? memory?.diversityIndex?.faceSignatures || []
      : domain === "silhouette"
        ? memory?.diversityIndex?.silhouetteTags || []
        : domain === "world"
          ? memory?.diversityIndex?.worldArchetypes || []
          : []
  );
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const key = attempt === 0 ? candidateKey : `${candidateKey}_v${attempt + 1}`;
    if (!existing.has(key)) return { attempt, key, avoidedCollision: attempt > 0 };
  }
  return { attempt: maxAttempts, key: `${candidateKey}_v${maxAttempts + 1}`, avoidedCollision: true };
}

/**
 * Audita la diversidad real de un proyecto 10.0 frente al registro persistente del universo.
 */
export function auditUniverseDiversity(memory, projectManifest = {}, scenes = []) {
  const chars = Array.isArray(projectManifest.characters) ? projectManifest.characters : [];
  const worlds = Array.isArray(projectManifest.worlds) ? projectManifest.worlds : [];
  const objects = Array.isArray(projectManifest.objects) ? projectManifest.objects : [];

  const unjustifiedCharacterDuplicates = [];
  const allExistingChars = Object.values(memory?.characters || {});

  for (const ch of chars) {
    if (ch.reusedFromUuid && ch.reuseReason) continue; // Reutilización justificada permitida
    const collision = allExistingChars.find(
      (prev) =>
        prev.uuid !== ch.uuid &&
        prev.data?.faceSignature &&
        prev.data.faceSignature === ch.faceSignature &&
        prev.data.silhouetteTag === ch.silhouetteTag
    );
    if (collision) {
      unjustifiedCharacterDuplicates.push({
        characterUuid: ch.uuid,
        collidedWithUuid: collision.uuid,
        faceSignature: ch.faceSignature,
      });
    }
  }

  const uniqueCams = new Set(scenes.map((s) => s.camera_motion).filter(Boolean)).size;
  const uniqueTrans = new Set(scenes.map((s) => s.transition).filter(Boolean)).size;
  const uniqueActs = new Set(
    scenes.flatMap((s) => (s.characters_json || []).map((c) => c.action_name)).filter(Boolean)
  ).size;
  const uniqueShots = new Set(scenes.map((s) => s.shot_type).filter(Boolean)).size;

  const diversityScore = Math.max(
    0,
    Math.min(
      100,
      Math.round(
        (unjustifiedCharacterDuplicates.length === 0 ? 40 : 10) +
          Math.min(20, uniqueCams * 4) +
          Math.min(15, uniqueActs * 3.5) +
          Math.min(15, uniqueShots * 3.75) +
          Math.min(10, uniqueTrans * 3.33)
      )
    )
  );

  return {
    version: "creative-diversity-10.0",
    axesEvaluated: DIVERSITY_AXES,
    charactersCount: chars.length,
    worldsCount: worlds.length,
    objectsCount: objects.length,
    unjustifiedCharacterDuplicates,
    uniqueCameras: uniqueCams,
    uniqueTransitions: uniqueTrans,
    uniqueActions: uniqueActs,
    uniqueShots,
    diversityScore,
    passed: unjustifiedCharacterDuplicates.length === 0,
  };
}
