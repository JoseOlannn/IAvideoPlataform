import React, { useEffect, useMemo, useState } from "react";
import { continueRender, delayRender, staticFile, useVideoConfig } from "remotion";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import modelRegistry from "../../../public/assets/models/registry.json";
import type { SceneActionSpec, SceneCharacter } from "../../types/video";
import { ModularActor3D } from "./ModularActor3D";

export type SkinnedActor3DProps = {
  character: SceneCharacter;
  sceneFrame: number;
  sceneDurationFrames: number;
  isSpeaking: boolean;
  activeWord?: string | null;
  wordProgress?: number;
  position?: [number, number, number];
  sceneAction?: SceneActionSpec | null;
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

const VALID_LICENSES = new Set(["CC0", "CC0-1.0", "MIT", "CC-BY-4.0"]);

export function validateCustomModelEntry(
  modelUrl: string | null | undefined,
  license: string | null | undefined,
  genre: string | undefined
): { allowed: boolean; reason: string } {
  if (!modelUrl || !String(modelUrl).trim()) {
    return { allowed: false, reason: "no_model_url" };
  }
  const normUrl = String(modelUrl).trim();
  const normLic = String(license || "").trim().toUpperCase();
  const normGenre = String(genre || "").trim().toLowerCase();

  const regEntry = (modelRegistry.models || []).find(
    (m) => m.url === normUrl || m.id === normUrl
  );
  if (regEntry) {
    if (regEntry.blockedOutsideFantasy && normGenre !== "fantasy") {
      return { allowed: false, reason: "rpg_model_blocked_outside_fantasy" };
    }
    if (!VALID_LICENSES.has(String(regEntry.license || "").toUpperCase())) {
      return { allowed: false, reason: "unverified_license" };
    }
    return { allowed: true, reason: "registry_ok" };
  }
  if (/kaykit|barbarian|knight|mage|rogue/i.test(normUrl) && normGenre !== "fantasy") {
    return { allowed: false, reason: "rpg_model_blocked_outside_fantasy" };
  }
  if (!VALID_LICENSES.has(normLic)) {
    return { allowed: false, reason: "missing_cc0_or_mit_license" };
  }
  return { allowed: true, reason: "custom_verified" };
}

/**
 * IAvideoPlataform 8.0 (Fase C) — Cargador híbrido GLTF/VRM determinista.
 * Evalúa `THREE.AnimationMixer` vía `mixer.setTime(sceneFrame / fps)` para render
 * paralelo 100% reproducible en Remotion. Ante modelo ausente o licencia no válida,
 * delega transparentemente a `ModularActor3D v8.0`.
 */
export const SkinnedActor3D: React.FC<SkinnedActor3DProps> = (props) => {
  const { character, sceneFrame, sceneDurationFrames, isSpeaking, genre, speechBeat } = props;
  const { fps } = useVideoConfig();

  const validation = useMemo(
    () =>
      validateCustomModelEntry(
        character.custom_model_url || character.gltf_model,
        character.custom_model_license,
        genre
      ),
    [character.custom_model_url, character.gltf_model, character.custom_model_license, genre]
  );

  const [loaded, setLoaded] = useState<{
    scene: THREE.Group;
    clips: THREE.AnimationClip[];
  } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!validation.allowed) return;
    const rawUrl = String(character.custom_model_url || character.gltf_model || "").trim();
    const resolvedUrl =
      rawUrl.startsWith("http://") || rawUrl.startsWith("https://")
        ? rawUrl
        : staticFile(rawUrl.replace(/^\/+/, ""));

    let cancelled = false;
    const handle = delayRender(`load-skinned-actor-${character.id}`);
    const loader = new GLTFLoader();
    loader.load(
      resolvedUrl,
      (gltf) => {
        if (!cancelled) {
          setLoaded({ scene: gltf.scene.clone(true), clips: gltf.animations || [] });
        }
        continueRender(handle);
      },
      undefined,
      () => {
        if (!cancelled) setFailed(true);
        continueRender(handle);
      }
    );
    return () => {
      cancelled = true;
    };
  }, [validation.allowed, character.custom_model_url, character.gltf_model, character.id]);

  const mixerBundle = useMemo(() => {
    if (!loaded || loaded.clips.length === 0) return null;
    const mixer = new THREE.AnimationMixer(loaded.scene);
    const clip = loaded.clips[0];
    const action = mixer.clipAction(clip);
    action.play();
    return { mixer, clip };
  }, [loaded]);

  useEffect(() => {
    if (!loaded) return;
    const tSec = sceneFrame / Math.max(1, fps);
    if (mixerBundle) {
      mixerBundle.mixer.setTime(tSec % Math.max(0.1, mixerBundle.clip.duration));
    }
    // Morph targets faciales básicos cuando el modelo GLB/VRM los expone
    loaded.scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh & {
        morphTargetDictionary?: Record<string, number>;
        morphTargetInfluences?: number[];
      };
      if (!mesh.morphTargetDictionary || !mesh.morphTargetInfluences) return;
      const dict = mesh.morphTargetDictionary;
      const setMorph = (names: string[], value: number) => {
        for (const n of names) {
          if (dict[n] !== undefined) {
            mesh.morphTargetInfluences![dict[n]] = Math.max(0, Math.min(1, value));
          }
        }
      };
      const mouthVal = isSpeaking ? 0.35 + 0.55 * Math.abs(Math.sin(tSec * 14)) : 0;
      setMorph(["mouthOpen", "viseme_aa", "aa", "jawOpen"], mouthVal);
      setMorph(["blink", "eyeBlinkLeft", "eyeBlinkRight"], speechBeat?.blinkOnBeat ? 1 : 0);
      setMorph(
        ["smile", "happy", "joy"],
        character.expression === "happy" || character.expression === "proud" ? 0.75 : 0
      );
      setMorph(
        ["surprised", "shocked", "oh"],
        character.expression === "shocked" || character.expression === "scared" ? 0.8 : 0
      );
    });
  }, [loaded, mixerBundle, sceneFrame, fps, isSpeaking, speechBeat?.blinkOnBeat, character.expression]);

  if (!validation.allowed || failed || !loaded) {
    return (
      <ModularActor3D
        character={character}
        sceneFrame={sceneFrame}
        sceneDurationFrames={sceneDurationFrames}
        isSpeaking={isSpeaking}
        activeWord={props.activeWord}
        wordProgress={props.wordProgress}
        position={props.position}
        sceneAction={props.sceneAction}
        singleActor={props.singleActor}
        genre={genre}
        lookAtTarget={props.lookAtTarget}
        lod={props.lod}
        renderMode={props.renderMode}
        speechBeat={speechBeat}
      />
    );
  }

  const progress = Math.min(1, Math.max(0, sceneFrame / Math.max(1, sceneDurationFrames)));
  const startX = ((character.x ?? 50) - 50) * 0.048;
  const endX = character.move_to_x !== undefined ? (character.move_to_x - 50) * 0.048 : startX;
  const posX = props.position ? props.position[0] : startX + (endX - startX) * progress;
  const posY = props.position ? props.position[1] : 0;
  const posZ = props.position ? props.position[2] : character.z_depth ?? 0;
  const rotY = (Number(character.facing_deg ?? 0) * Math.PI) / 180;
  const sc = Number(character.scale ?? 1.0);

  return (
    <group position={[posX, posY, posZ]} rotation={[0, rotY, 0]} scale={[sc, sc, sc]}>
      <primitive object={loaded.scene} />
    </group>
  );
};
