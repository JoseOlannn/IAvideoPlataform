import React from "react";
import type { SceneActionSpec, SceneCharacter } from "../../types/video";
import { GltfActor3D } from "./GltfActor3D";
import { ModularActor3D } from "./ModularActor3D";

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
};

/**
 * Enruta personajes 3D a AI Character Forge (`ModularActor3D`) por defecto.
 * Los modelos KayKit RPG (`GltfActor3D`) quedan ESTRICTAMENTE restringidos a género `fantasy`.
 */
export const CartoonActor3D: React.FC<CartoonActor3DProps> = ({ genre, ...rest }) => {
  const isFantasy =
    String(genre || "").toLowerCase() === "fantasy" ||
    rest.character.era === "fantasy";
  if (isFantasy && rest.character.rig_type === "gltf_cc0") {
    return <GltfActor3D {...rest} />;
  }
  return <ModularActor3D {...rest} genre={genre} />;
};
