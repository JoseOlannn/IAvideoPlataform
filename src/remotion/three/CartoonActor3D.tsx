import React from "react";
import type { SceneActionSpec, SceneCharacter } from "../../types/video";
import { GltfActor3D } from "./GltfActor3D";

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
};

/**
 * Delega todos los personajes 3D al rig glTF CC0 (KayKit) en `GltfActor3D.tsx`
 * con cara sólida integrada, clips embebidos y contacto real mano-objeto.
 */
export const CartoonActor3D: React.FC<CartoonActor3DProps> = (props) => {
  return <GltfActor3D {...props} />;
};
