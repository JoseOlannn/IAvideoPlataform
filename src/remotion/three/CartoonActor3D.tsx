import React from "react";
import type { SceneActionSpec, SceneCharacter } from "../../types/video";
import { GltfActor3D } from "./GltfActor3D";
import { ModularActor3D } from "./ModularActor3D";
import { SkinnedActor3D, validateCustomModelEntry } from "./SkinnedActor3D";

export type CartoonActor3DProps = {
  character: SceneCharacter;
  sceneFrame: number;
  sceneDurationFrames: number;
  isSpeaking: boolean;
  activeWord?: string | null;
  wordProgress?: number;
  position?: [number, number, number];
  sceneAction?: SceneActionSpec | null;
  /** Si el escenario solo tiene 1 actor, restringe más X para margen lateral seguro en 9:16 */
  singleActor?: boolean;
  genre?: string;
  lookAtTarget?: [number, number, number] | null;
  lod?: "high" | "medium" | "low";
  renderMode?: string;
  speechBeat?: {
    headNod: number;
    browLift: number;
    handChop: number;
    leanIn: number;
    saccadeX: number;
    saccadeY: number;
    blinkOnBeat: boolean;
  } | null;
};

/**
 * Enruta personajes 3D:
 * 1. `SkinnedActor3D` (Fase C) cuando hay `custom_model_url` CC0/MIT válido para el género.
 * 2. `GltfActor3D` (KayKit RPG) ESTRICTAMENTE restringido a género `fantasy`.
 * 3. `ModularActor3D v8.0` (AI Character Forge) por defecto en todas las épocas.
 */
export const CartoonActor3D: React.FC<CartoonActor3DProps> = ({ genre, ...rest }) => {
  const isFantasy =
    String(genre || "").toLowerCase() === "fantasy" ||
    rest.character.era === "fantasy";

  if (rest.character.custom_model_url) {
    const check = validateCustomModelEntry(
      rest.character.custom_model_url,
      rest.character.custom_model_license,
      genre
    );
    if (check.allowed) {
      return <SkinnedActor3D {...rest} genre={genre} />;
    }
  }

  if (isFantasy && rest.character.rig_type === "gltf_cc0") {
    return <GltfActor3D {...rest} />;
  }
  return <ModularActor3D {...rest} genre={genre} />;
};
