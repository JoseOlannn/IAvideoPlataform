import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";
import { cancelRender, continueRender, delayRender, staticFile, useVideoConfig } from "remotion";
import type { CharacterBodyType, SceneActionSpec, SceneCharacter } from "../../types/video";
import { mapPoseToAction3D } from "../../lib/animation/actionEngine3d.mjs";
import { classifyMouthViseme } from "../../lib/character/performance.mjs";

export type GltfActor3DProps = {
  character: SceneCharacter;
  sceneFrame: number;
  sceneDurationFrames: number;
  isSpeaking: boolean;
  activeWord?: string | null;
  wordProgress?: number;
  position?: [number, number, number];
  sceneAction?: SceneActionSpec | null;
  singleActor?: boolean;
  /** Permite renderizar extras ligeros de fondo sin props interactivos ni lip-sync */
  isBackgroundWorker?: boolean;
  /** Desplazamiento coordinado en X/Z local del trineo (si se controla desde la escena) */
  haulAdvance?: number;
  /** Desactiva el bloque/cuerda propios cuando un actor secundario comparte la cuerda del equipo */
  suppressActionProps?: boolean;
};

type ModelName = "Barbarian" | "Rogue" | "Mage" | "Knight" | "Rogue_Hooded";

const MODEL_CACHE = new Map<string, Promise<GLTF>>();

function loadGltfCached(modelName: ModelName): Promise<GLTF> {
  const url = staticFile(`assets/models/kaykit/${modelName}.glb`);
  const existing = MODEL_CACHE.get(url);
  if (existing) return existing;
  const loader = new GLTFLoader();
  const promise = new Promise<GLTF>((resolve, reject) => {
    loader.load(url, resolve, undefined, reject);
  });
  MODEL_CACHE.set(url, promise);
  return promise;
}

const FANTASY_GEAR_NAMES = new Set<string>([
  "1H_Axe_Offhand",
  "Barbarian_Round_Shield",
  "1H_Axe",
  "2H_Axe",
  "Mug",
  "Barbarian_Hat",
  "Barbarian_Cape",
  "Knife_Offhand",
  "1H_Crossbow",
  "2H_Crossbow",
  "Knife",
  "Throwable",
  "Rogue_Cape",
  "Spellbook",
  "Spellbook_open",
  "1H_Wand",
  "2H_Staff",
  "Mage_Hat",
  "Mage_Cape",
  "1H_Sword_Offhand",
  "Badge_Shield",
  "Rectangle_Shield",
  "Round_Shield",
  "Spike_Shield",
  "1H_Sword",
  "2H_Sword",
  "Knight_Helmet",
  "Knight_Cape",
]);

function pickModelForCharacter(character: SceneCharacter): ModelName {
  if (character.gltf_model) {
    const clean = character.gltf_model.replace(/\.glb$/i, "") as ModelName;
    if (["Barbarian", "Rogue", "Mage", "Knight", "Rogue_Hooded"].includes(clean)) {
      return clean;
    }
  }
  const outfit = character.outfit || "casual";
  const body = character.body_type || "average";
  if (outfit === "egyptian_architect" || outfit === "scientist" || outfit === "doctor") return "Mage";
  if (outfit === "detective" && character.id?.includes("sombra")) return "Rogue_Hooded";
  if (outfit === "egyptian_worker") {
    if (character.gender === "female" || body === "slim") return "Rogue";
    return "Barbarian";
  }
  if (body === "muscular" || body === "stocky") return "Barbarian";
  if (character.gender === "female" || body === "slim") return "Rogue";
  if (outfit === "engineer" || outfit === "suit") return "Knight";
  return "Barbarian";
}

function getBodyScale(bodyType?: CharacterBodyType): [number, number, number] {
  switch (bodyType) {
    case "muscular":
      return [1.08, 1.02, 1.08];
    case "stocky":
      return [1.08, 0.94, 1.08];
    case "slim":
      return [0.92, 1.04, 0.92];
    case "tall":
      return [0.96, 1.1, 0.96];
    case "child":
      return [0.82, 0.78, 0.82];
    case "elder":
      return [0.96, 0.95, 0.96];
    default:
      return [1.0, 1.0, 1.0];
  }
}

/**
 * Recolorea celdas específicas del atlas 8×4 de KayKit conservando el degradado vertical de sombreado.
 * Verificado en Barbarian.glb y Rogue.glb:
 *   (0,0) = piel · (1,0) = cabello/barba · (0,1)/(1,1) = túnica · (2,1) = ribete/falda · (3,0) = cinturón/cuero
 */
function buildRecoloredAtlasTexture(
  baseTex: THREE.Texture,
  modelName: ModelName,
  character: SceneCharacter
): THREE.CanvasTexture | null {
  const img = baseTex.image as HTMLImageElement | HTMLCanvasElement | ImageBitmap | undefined;
  if (!img || typeof document === "undefined") return null;
  const w = (img as HTMLImageElement).width || 512;
  const h = (img as HTMLImageElement).height || 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.drawImage(img as CanvasImageSource, 0, 0, w, h);

  const cellW = w / 8;
  const cellH = h / 4;
  const tintCell = (col: number, row: number, hex: string, alpha = 0.78) => {
    ctx.save();
    ctx.globalCompositeOperation = "color";
    ctx.globalAlpha = alpha;
    ctx.fillStyle = hex;
    ctx.fillRect(col * cellW, row * cellH, cellW, cellH);
    ctx.restore();
  };

  if (character.skin_tone) {
    tintCell(0, 0, character.skin_tone, 0.72);
  }
  if (character.hair_color) {
    tintCell(1, 0, character.hair_color, 0.75);
  }
  if (character.outfit === "egyptian_worker") {
    // Lino crudo / ocre / arena con faldellín claro (cero armadura azul/verde medieval)
    const linen = character.outfit_color || "#E8D7B0";
    if (modelName === "Barbarian") {
      tintCell(0, 1, linen, 0.88);
      tintCell(1, 1, "#D6B27A", 0.85);
      tintCell(2, 1, "#F5EFE0", 0.9);
      tintCell(3, 1, "#B47A42", 0.82);
    } else if (modelName === "Rogue") {
      tintCell(0, 1, linen, 0.88);
      tintCell(1, 1, "#C99A5B", 0.86);
      tintCell(2, 1, "#F5EFE0", 0.86);
      tintCell(5, 0, "#B47A42", 0.8);
    }
  } else if (character.outfit === "egyptian_architect") {
    tintCell(0, 1, "#F5EFE0", 0.9);
    tintCell(1, 1, "#F5EFE0", 0.88);
    tintCell(2, 1, "#D97706", 0.88);
    tintCell(3, 1, "#EAB308", 0.85);
  } else if (character.outfit === "detective") {
    const coat = character.outfit_color || "#1E293B";
    tintCell(0, 1, coat, 0.86);
    tintCell(1, 1, "#334155", 0.82);
    tintCell(2, 1, "#0F172A", 0.84);
  } else if (character.outfit === "engineer") {
    tintCell(0, 1, "#0284C7", 0.86);
    tintCell(1, 1, "#FACC15", 0.82);
    tintCell(2, 1, "#E0F2FE", 0.78);
  } else if (character.outfit === "student") {
    tintCell(0, 1, "#10B981", 0.86);
    tintCell(1, 1, "#047857", 0.84);
    tintCell(2, 1, "#ECFDF5", 0.8);
  } else if (character.outfit_color) {
    tintCell(0, 1, character.outfit_color, 0.75);
    tintCell(1, 1, character.outfit_color, 0.75);
  }

  const out = new THREE.CanvasTexture(canvas);
  out.colorSpace = THREE.SRGBColorSpace;
  out.flipY = baseTex.flipY;
  out.needsUpdate = true;
  return out;
}

function selectClipName(actionName: string, clips: THREE.AnimationClip[]): string {
  const names = new Set(clips.map((c) => c.name));
  const prefer = (candidates: string[]) => candidates.find((c) => names.has(c)) ?? clips[0]?.name ?? "Idle";
  switch (actionName) {
    case "build_chisel":
      return prefer(["1H_Melee_Attack_Chop", "Interact", "Idle"]);
    case "haul_rope":
      return prefer(["Walking_A", "Walking_B", "Idle"]);
    case "walk":
      return prefer(["Walking_A", "Walking_B", "Idle"]);
    case "run":
      return prefer(["Running_A", "Walking_A", "Idle"]);
    case "converse":
    case "point_explain":
      return prefer(["Interact", "Use_Item", "Idle"]);
    case "lift_heavy":
      return prefer(["PickUp", "2H_Melee_Idle", "Idle"]);
    case "react_shock":
      return prefer(["Hit_A", "Idle"]);
    default:
      return prefer(["Idle", "Unarmed_Idle"]);
  }
}

/** Mazo de madera 3D cuyo mango se ancla exactamente en el origen del socket `handslot.r` */
const MalletPropMesh: React.FC = () => (
  <group>
    {/* Mango agarrado por el puño en y=0 */}
    <mesh position={[0, 0.24, 0]} castShadow>
      <cylinderGeometry args={[0.042, 0.036, 0.62, 10]} />
      <meshStandardMaterial color="#7C3F19" roughness={0.78} />
    </mesh>
    {/* Anilla metálica de unión */}
    <mesh position={[0, 0.5, 0]} castShadow>
      <cylinderGeometry args={[0.052, 0.052, 0.07, 10]} />
      <meshStandardMaterial color="#475569" metalness={0.72} roughness={0.32} />
    </mesh>
    {/* Cabeza de mazo perpendicular al mango */}
    <mesh position={[0, 0.57, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
      <cylinderGeometry args={[0.135, 0.135, 0.36, 12]} />
      <meshStandardMaterial color="#A16207" roughness={0.72} />
    </mesh>
    <mesh position={[0, 0.57, 0.18]} rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[0.14, 0.14, 0.04, 12]} />
      <meshStandardMaterial color="#6B3E17" roughness={0.62} />
    </mesh>
  </group>
);

/** Cincel de bronce 3D cuyo mango se ancla exactamente en el origen del socket `handslot.l` */
const ChiselPropMesh: React.FC = () => (
  <group>
    {/* Mango/cuerpo del cincel sostenido en la mano */}
    <mesh position={[0, -0.02, 0]} castShadow>
      <cylinderGeometry args={[0.038, 0.034, 0.36, 8]} />
      <meshStandardMaterial color="#B45309" metalness={0.75} roughness={0.28} />
    </mesh>
    {/* Cabeza plana superior donde golpea el mazo */}
    <mesh position={[0, 0.17, 0]} castShadow>
      <cylinderGeometry args={[0.055, 0.042, 0.06, 8]} />
      <meshStandardMaterial color="#D97706" metalness={0.82} roughness={0.24} />
    </mesh>
    {/* Punta biselada inferior que toca la piedra caliza */}
    <mesh position={[0, -0.25, 0]} rotation={[Math.PI, 0, 0]} castShadow>
      <coneGeometry args={[0.036, 0.13, 4]} />
      <meshStandardMaterial color="#94A3B8" metalness={0.88} roughness={0.2} />
    </mesh>
  </group>
);

/** Bloque de caliza esculpido + fragmentos/chispas reales que salen del punto exacto de impacto */
const QuarryChiselBlockFX: React.FC<{
  contactX: number;
  contactY: number;
  contactZ: number;
  impactPhase: number;
  t: number;
}> = ({ contactX, contactY, contactZ, impactPhase, t }) => {
  // La cara superior del bloque descansa exactamente bajo la punta del cincel
  const blockH = Math.max(0.55, Math.min(1.45, contactY));
  const burstActive = impactPhase > 0.02;
  const burstT = impactPhase;

  return (
    <group>
      {/* Bloque de caliza asentado en el suelo y=0 con tope tocando la punta del cincel */}
      <mesh position={[contactX, blockH * 0.5, contactZ]} castShadow receiveShadow>
        <boxGeometry args={[1.28, blockH, 0.96]} />
        <meshStandardMaterial color="#DFBF82" roughness={0.92} />
      </mesh>
      {/* Hendidura tallada donde se clava el cincel */}
      <mesh position={[contactX, blockH + 0.008, contactZ]}>
        <boxGeometry args={[0.16, 0.025, 0.09]} />
        <meshStandardMaterial color="#6B4F24" roughness={0.95} />
      </mesh>
      {/* Base de madera (patín de trabajo) */}
      <mesh position={[contactX, 0.055, contactZ]} receiveShadow castShadow>
        <boxGeometry args={[1.42, 0.11, 1.08]} />
        <meshStandardMaterial color="#78350F" roughness={0.86} />
      </mesh>

      {/* Fragmentos de piedra caliza 3D y chispas en trayectoria parabólica determinista */}
      {burstActive
        ? Array.from({ length: 16 }, (_, i) => {
            const ang = (i / 16) * Math.PI * 2 + Math.floor(t * 2.2) * 0.65;
            const speed = 0.55 + (i % 4) * 0.32;
            const vx = Math.cos(ang) * speed;
            const vz = Math.sin(ang) * speed;
            const vy = 1.45 + (i % 3) * 0.62;
            const life = burstT * 0.55;
            const px = contactX + vx * life;
            const py = Math.max(0.06, blockH + 0.04 + vy * life - 3.6 * life * life);
            const pz = contactZ + vz * life;
            const s = (i % 5 === 0 ? 0.095 : 0.062) * (1 - burstT * 0.45);
            return (
              <mesh key={i} position={[px, py, pz]} rotation={[life * 9 + i, life * 7, i]}>
                <dodecahedronGeometry args={[Math.max(0.022, s), 0]} />
                <meshStandardMaterial
                  color={i % 4 === 0 ? "#FEF08A" : i % 2 === 0 ? "#F5E2B8" : "#C69C53"}
                  emissive={i % 4 === 0 ? "#F59E0B" : "#000000"}
                  emissiveIntensity={i % 4 === 0 ? 0.9 : 0}
                  roughness={0.8}
                />
              </mesh>
            );
          })
        : null}

      {/* Nube de polvo de piedra al golpear */}
      {burstActive ? (
        <mesh position={[contactX, blockH + 0.16 + burstT * 0.25, contactZ]} scale={[1 + burstT * 1.6, 0.7 + burstT * 0.6, 1 + burstT * 1.6]}>
          <sphereGeometry args={[0.24, 10, 8]} />
          <meshBasicMaterial color="#FEF3C7" transparent opacity={Math.max(0, 0.48 * (1 - burstT))} depthWrite={false} />
        </mesh>
      ) : null}
    </group>
  );
};

/** Cuerda trenzada real (TubeGeometry) conectando AMBAS manos exactas al trineo con bloque de 2 toneladas */
const HaulRopeAndSledRig: React.FC<{
  leftHand: THREE.Vector3;
  rightHand: THREE.Vector3;
  sledLocalZ: number;
  advance: number;
}> = ({ leftHand, rightHand, sledLocalZ, advance }) => {
  const sledCenter = useMemo(() => new THREE.Vector3(0, 0, sledLocalZ), [sledLocalZ]);
  const ropeAnchorLeft = useMemo(() => new THREE.Vector3(-0.34, 0.56, sledLocalZ + 0.52), [sledLocalZ]);
  const ropeAnchorRight = useMemo(() => new THREE.Vector3(0.34, 0.56, sledLocalZ + 0.52), [sledLocalZ]);

  const ropeGeo = useMemo(() => {
    const midLeft = new THREE.Vector3(
      (leftHand.x + ropeAnchorLeft.x) * 0.5,
      (leftHand.y + ropeAnchorLeft.y) * 0.5 - 0.05,
      (leftHand.z + ropeAnchorLeft.z) * 0.5
    );
    const midRight = new THREE.Vector3(
      (rightHand.x + ropeAnchorRight.x) * 0.5,
      (rightHand.y + ropeAnchorRight.y) * 0.5 - 0.05,
      (rightHand.z + ropeAnchorRight.z) * 0.5
    );
    const curve = new THREE.CatmullRomCurve3([
      ropeAnchorLeft,
      midLeft,
      leftHand.clone(),
      rightHand.clone(),
      midRight,
      ropeAnchorRight,
    ]);
    return new THREE.TubeGeometry(curve, 32, 0.048, 8, false);
  }, [leftHand.x, leftHand.y, leftHand.z, rightHand.x, rightHand.y, rightHand.z, ropeAnchorLeft, ropeAnchorRight]);

  useEffect(() => () => ropeGeo.dispose(), [ropeGeo]);

  // Rodillos de madera girando conforme avanza el trineo
  const rollerRot = advance * 6.5;

  return (
    <group>
      {/* Cuerda real continua de bloque -> manos -> bloque */}
      <mesh geometry={ropeGeo} castShadow>
        <meshStandardMaterial color="#A67438" roughness={0.92} />
      </mesh>

      {/* Nudos/amarres sobre las manos para reforzar visualmente el agarre */}
      <mesh position={[leftHand.x, leftHand.y, leftHand.z]}>
        <torusGeometry args={[0.062, 0.025, 6, 12]} />
        <meshStandardMaterial color="#6D411A" roughness={0.92} />
      </mesh>
      <mesh position={[rightHand.x, rightHand.y, rightHand.z]}>
        <torusGeometry args={[0.062, 0.025, 6, 12]} />
        <meshStandardMaterial color="#6D411A" roughness={0.92} />
      </mesh>

      {/* Trineo de madera egipcio + bloque de 2 toneladas sobre rodillos */}
      <group position={[sledCenter.x, 0, sledCenter.z]}>
        {/* Rodillos cilíndricos girando bajo los patines */}
        {[-0.65, 0.0, 0.65].map((rz, idx) => (
          <mesh key={idx} position={[0, 0.085, rz]} rotation={[rollerRot, 0, Math.PI / 2]} castShadow receiveShadow>
            <cylinderGeometry args={[0.085, 0.085, 1.85, 10]} />
            <meshStandardMaterial color="#6B3E17" roughness={0.88} />
          </mesh>
        ))}
        {/* Patines curvos de madera */}
        {[-0.58, 0.58].map((rx, idx) => (
          <mesh key={idx} position={[rx, 0.22, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.16, 0.14, 1.92]} />
            <meshStandardMaterial color="#78350F" roughness={0.85} />
          </mesh>
        ))}
        {/* Travesaños */}
        {[-0.55, 0, 0.55].map((tz, idx) => (
          <mesh key={idx} position={[0, 0.31, tz]} castShadow>
            <boxGeometry args={[1.4, 0.08, 0.18]} />
            <meshStandardMaterial color="#92400E" roughness={0.84} />
          </mesh>
        ))}
        {/* Bloque monumental de caliza (2 toneladas) */}
        <mesh position={[0, 0.86, -0.05]} castShadow receiveShadow>
          <boxGeometry args={[1.36, 1.04, 1.18]} />
          <meshStandardMaterial color="#E2C384" roughness={0.9} />
        </mesh>
        {/* Cincho de cuerda alrededor del bloque */}
        <mesh position={[0, 0.6, -0.05]}>
          <boxGeometry args={[1.42, 0.09, 1.24]} />
          <meshStandardMaterial color="#7C4D22" roughness={0.95} />
        </mesh>
      </group>
    </group>
  );
};

export const GltfActor3D: React.FC<GltfActor3DProps> = ({
  character,
  sceneFrame,
  sceneDurationFrames,
  isSpeaking,
  activeWord = null,
  wordProgress = 0.5,
  position,
  sceneAction = null,
  singleActor = false,
  isBackgroundWorker = false,
  haulAdvance,
  suppressActionProps = false,
}) => {
  const { fps } = useVideoConfig();
  const modelName = pickModelForCharacter(character);
  const [gltf, setGltf] = useState<GLTF | null>(null);
  const handleRef = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    const handle = delayRender(`Loading KayKit CC0 model ${modelName}.glb`);
    handleRef.current = handle;
    loadGltfCached(modelName)
      .then((loaded) => {
        if (!active) return;
        setGltf(loaded);
        continueRender(handle);
        handleRef.current = null;
      })
      .catch((err) => {
        if (!active) return;
        cancelRender(err instanceof Error ? err : new Error(String(err)));
        handleRef.current = null;
      });
    return () => {
      active = false;
      if (handleRef.current !== null) {
        try {
          continueRender(handleRef.current);
        } catch {
          // handle ya liberado
        }
        handleRef.current = null;
      }
    };
  }, [modelName]);

  const actionName = sceneAction?.action || character.action_name || mapPoseToAction3D(character.pose);
  const t = sceneFrame / Math.max(1, fps);
  const progress = Math.min(1, Math.max(0, sceneFrame / Math.max(1, sceneDurationFrames)));

  const clonedBundle = useMemo(() => {
    if (!gltf) return null;
    const root = SkeletonUtils.clone(gltf.scene);
    const recoloredTextures: THREE.Texture[] = [];

    root.traverse((obj) => {
      if (FANTASY_GEAR_NAMES.has(obj.name)) {
        obj.visible = false;
        return;
      }
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = true;
        // Evita auto-sombreado rayado (shadow acne) en cabezas low-poly
        mesh.receiveShadow = false;
        const mat = mesh.material as THREE.MeshStandardMaterial;
        if (mat && mat.map) {
          const clonedMat = mat.clone();
          const recolored = buildRecoloredAtlasTexture(mat.map, modelName, character);
          if (recolored) {
            clonedMat.map = recolored;
            recoloredTextures.push(recolored);
          }
          clonedMat.roughness = Math.max(0.58, clonedMat.roughness ?? 0.75);
          mesh.material = clonedMat;
        }
      }
    });

    const mixer = new THREE.AnimationMixer(root);
    const clipName = selectClipName(actionName, gltf.animations);
    const clip = gltf.animations.find((c) => c.name === clipName) ?? gltf.animations[0];
    const animAction = clip ? mixer.clipAction(clip) : null;

    const getBone = (...names: string[]): THREE.Object3D | null => {
      const normalized = new Set(names.map((n) => n.replace(/\./g, "").toLowerCase()));
      let found: THREE.Object3D | null = null;
      root.traverse((o) => {
        if (!found && normalized.has(o.name.replace(/\./g, "").toLowerCase())) {
          found = o;
        }
      });
      return found;
    };

    const handR = getBone("handslotr", "handslot.r", "handr", "hand.r");
    const handL = getBone("handslotl", "handslot.l", "handl", "hand.l");
    const head = getBone("head");
    const spine = getBone("spine");
    const chest = getBone("chest");
    const upperArmR = getBone("upperarmr", "upperarm.r");
    const lowerArmR = getBone("lowerarmr", "lowerarm.r");
    const upperArmL = getBone("upperarml", "upperarm.l");
    const lowerArmL = getBone("lowerarml", "lowerarm.l");

    return {
      root,
      mixer,
      clip,
      animAction,
      handR,
      handL,
      head,
      spine,
      chest,
      upperArmR,
      lowerArmR,
      upperArmL,
      lowerArmL,
      recoloredTextures,
    };
  }, [gltf, modelName, actionName, character.outfit, character.outfit_color, character.skin_tone, character.hair_color]);

  useEffect(() => {
    return () => {
      if (clonedBundle) {
        clonedBundle.mixer.stopAllAction();
        clonedBundle.recoloredTextures.forEach((tex) => tex.dispose());
      }
    };
  }, [clonedBundle]);

  // Evaluar animación determinista y extraer sockets exactos tras updateMatrixWorld(true)
  const poseMetrics = useMemo(() => {
    if (!clonedBundle || !clonedBundle.clip || !clonedBundle.animAction) {
      return {
        handRPos: new THREE.Vector3(0.45, 1.0, 0.45),
        handRQuat: new THREE.Quaternion(),
        handLPos: new THREE.Vector3(-0.32, 0.92, 0.52),
        handLQuat: new THREE.Quaternion(),
        headPos: new THREE.Vector3(0, 1.55, 0.25),
        headQuat: new THREE.Quaternion(),
        impactPhase: 0,
      };
    }

    const { root, mixer, clip, animAction, handR, handL, head, spine, chest, upperArmR, lowerArmR, upperArmL, lowerArmL } =
      clonedBundle;
    const phaseOffset = Number(character.action_phase || 0);
    const clipDur = Math.max(0.25, clip.duration);

    let speed = 1.0;
    if (actionName === "build_chisel") speed = 0.92;
    if (actionName === "haul_rope") speed = 1.15;
    if (actionName === "run") speed = 1.25;

    const clipTime = (t * speed + phaseOffset * 0.43) % clipDur;
    const cyclePhase = clipTime / clipDur;

    animAction.reset().play();
    mixer.setTime(clipTime);

    let impactPhase = 0;

    // Usamos los clips originales de KayKit (cero sobreescritura Euler que rompa hombros o columna)
    if (actionName === "build_chisel") {
      if (cyclePhase >= 0.5 && cyclePhase <= 0.96) {
        impactPhase = (cyclePhase - 0.5) / 0.46;
      }
      if (head) head.rotation.x += 0.14;
    } else if (actionName === "haul_rope") {
      // Ligera inclinación natural de tracción desde la cadera/torso sin mirar al cielo
      if (spine) spine.rotation.x += 0.08;
    } else if (isSpeaking && head) {
      head.rotation.x += Math.sin(t * 8.5) * 0.03;
    }

    root.updateMatrixWorld(true);

    // Extrae posición/cuaternión local respecto a `root` acumulando matrices locales
    // (100% inmune a la transformación del <group> padre en la escena).
    const getLocalTransform = (bone: THREE.Object3D | null, fallbackPos: [number, number, number]) => {
      const pos = new THREE.Vector3(...fallbackPos);
      const quat = new THREE.Quaternion();
      const scl = new THREE.Vector3();
      if (!bone) return { pos, quat };
      const localMat = new THREE.Matrix4().identity();
      let cur: THREE.Object3D | null = bone;
      while (cur && cur !== root) {
        localMat.premultiply(cur.matrix);
        cur = cur.parent;
      }
      localMat.decompose(pos, quat, scl);
      return { pos, quat };
    };

    const handRTx = getLocalTransform(handR, [0.45, 0.95, 0.35]);
    const handLTx = getLocalTransform(handL, [-0.45, 0.95, 0.35]);
    const headTx = getLocalTransform(head, [0, 1.35, 0.0]);

    return {
      handRPos: handRTx.pos,
      handRQuat: handRTx.quat,
      handLPos: handLTx.pos,
      handLQuat: handLTx.quat,
      headPos: headTx.pos,
      headQuat: headTx.quat,
      impactPhase,
    };
  }, [clonedBundle, actionName, t, character.action_phase, isSpeaking]);

  if (!clonedBundle) return null;

  const baseX = position
    ? position[0]
    : (() => {
        const startX = ((character.x ?? 50) - 50) * 0.048;
        const endX = character.move_to_x !== undefined ? ((character.move_to_x - 50) * 0.048) : startX;
        const maxX = singleActor ? 0.95 : 1.55;
        return Math.max(-maxX, Math.min(maxX, startX + (endX - startX) * progress));
      })();

  const baseZ = position
    ? position[2]
    : (character.z_depth ?? 0) +
      ((character.move_to_z ?? character.z_depth ?? 0) - (character.z_depth ?? 0)) * progress;

  const baseY = position ? position[1] : 0;

  // Avance real del tirón en haul_rope (visible dentro del encuadre 9:16 sin salir de cuadro)
  const localHaulAdvance =
    haulAdvance !== undefined
      ? haulAdvance
      : actionName === "haul_rope"
        ? -0.3 + progress * 0.8 + Math.sin(progress * Math.PI * 2) * 0.03
        : 0;

  const facingDeg = Number(character.facing_deg ?? 0);
  const facingRad = (facingDeg * Math.PI) / 180;
  const dxAdv = Math.sin(facingRad) * localHaulAdvance;
  const dzAdv = Math.cos(facingRad) * localHaulAdvance;

  const [bx, by, bz] = getBodyScale(character.body_type);
  const totalScale = (character.scale ?? 1.0) * 1.02;

  // Lip-sync 3D sencillo integrado en la cabeza (NUNCA disco flotante)
  const viseme = isSpeaking ? classifyMouthViseme(activeWord || "", wordProgress) : "closed";
  const mouth =
    viseme === "wide_a"
      ? { open: 0.85, width: 0.72 }
      : viseme === "round_o"
        ? { open: 0.75, width: 0.35 }
        : viseme === "smile_e"
          ? { open: 0.44, width: 0.88 }
          : viseme === "narrow_f"
            ? { open: 0.26, width: 0.6 }
            : { open: 0, width: 0.45 };
  const mouthOpen = isSpeaking && !isBackgroundWorker ? mouth.open : 0;

  // Geometría exacta de trabajo (build_chisel): bloque SIEMPRE delante del trabajador (sin clipping con piernas/torso)
  const blockX = 0.08;
  const blockYTop = 0.86;
  const blockZ = 1.05;
  // El cincel va desde handL hasta el punto de tallado sobre el bloque
  const chiselTarget = new THREE.Vector3(blockX, blockYTop + 0.02, blockZ - 0.14);
  const chiselCenter = poseMetrics.handLPos.clone().lerp(chiselTarget, 0.52);
  const chiselDir = chiselTarget.clone().sub(poseMetrics.handLPos);
  const chiselLen = Math.max(0.45, Math.min(0.95, chiselDir.length()));
  const chiselQuat = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, -1, 0),
    chiselDir.clone().normalize()
  );

  // El mazo va agarrado exactamente en handR y apunta hacia la cabeza del cincel durante el golpe
  const malletImpactPhase = poseMetrics.impactPhase;
  const malletStrikeLerp = malletImpactPhase > 0 ? Math.sin(Math.min(1, malletImpactPhase * 2.1) * (Math.PI / 2)) : 0;
  const malletPitch = -0.85 + malletStrikeLerp * 1.15;

  // Trineo detrás del actor en espacio local (+Z es frente, -Z es detrás)
  const sledLocalZ = -1.48;

  return (
    <group
      position={[baseX + dxAdv, baseY, baseZ + dzAdv]}
      rotation={[0, facingRad, 0]}
      scale={[totalScale * bx, totalScale * by, totalScale * bz]}
    >
      <primitive object={clonedBundle.root} />

      {/* Lip-sync 3D minimalista al ras del rostro inferior de KayKit */}
      {mouthOpen > 0.06 ? (
        <group position={[poseMetrics.headPos.x, poseMetrics.headPos.y, poseMetrics.headPos.z]} quaternion={poseMetrics.headQuat}>
          <mesh position={[0, 0.25, 0.345]} scale={[0.9 + mouth.width * 0.4, 0.42 + mouthOpen * 0.85, 0.42]}>
            <sphereGeometry args={[0.048, 8, 6]} />
            <meshStandardMaterial color="#4C1D24" roughness={0.68} />
          </mesh>
        </group>
      ) : null}

      {/* Props anclados directamente al socket real de la mano (CERO flotación, CERO clipping con cuerpo) */}
      {!isBackgroundWorker && actionName === "build_chisel" ? (
        <>
          {/* Mazo agarrado en handR (orientado hacia delante/arriba para ser 100% legible en 3/4) */}
          <group position={poseMetrics.handRPos} rotation={[malletPitch, -0.18, -0.12]}>
            <MalletPropMesh />
          </group>
          {/* Cincel continuo desde handL hasta la superficie exacta del bloque de caliza */}
          <group position={chiselCenter} quaternion={chiselQuat} scale={[1, chiselLen / 0.56, 1]}>
            <ChiselPropMesh />
          </group>
          {!suppressActionProps ? (
            <QuarryChiselBlockFX
              contactX={blockX}
              contactY={blockYTop}
              contactZ={blockZ}
              impactPhase={poseMetrics.impactPhase}
              t={t}
            />
          ) : null}
        </>
      ) : null}

      {!isBackgroundWorker && actionName === "haul_rope" && !suppressActionProps ? (
        <HaulRopeAndSledRig
          leftHand={poseMetrics.handLPos}
          rightHand={poseMetrics.handRPos}
          sledLocalZ={sledLocalZ}
          advance={localHaulAdvance}
        />
      ) : null}

      {/* Props de mano reales para Noir, Historia y Educativo (anclados a handRPos / handLPos) */}
      {!isBackgroundWorker && actionName !== "build_chisel" && actionName !== "haul_rope" ? (
        <>
          {(character.held_prop === "flashlight" || actionName === "inspect_flashlight") ? (
            <group position={poseMetrics.handRPos} rotation={[0.18, 0, 0]}>
              <mesh position={[0, 0, 0.14]} rotation={[Math.PI / 2, 0, 0]} castShadow>
                <cylinderGeometry args={[0.055, 0.042, 0.3, 10]} />
                <meshStandardMaterial color="#1E293B" metalness={0.72} roughness={0.3} />
              </mesh>
              <mesh position={[0, 0, 0.29]}>
                <sphereGeometry args={[0.05, 8, 8]} />
                <meshBasicMaterial color="#FEF08A" />
              </mesh>
              <mesh position={[0, -0.05, 1.35]} rotation={[-Math.PI / 2, 0, 0]}>
                <coneGeometry args={[0.62, 2.2, 14, 1, true]} />
                <meshBasicMaterial
                  color="#FEF08A"
                  transparent
                  opacity={0.18}
                  side={THREE.DoubleSide}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                />
              </mesh>
            </group>
          ) : null}

          {character.held_prop === "magnifying_glass" ? (
            <group position={poseMetrics.handRPos} rotation={[0.15, 0, 0]}>
              <mesh position={[0, 0.12, 0.06]} castShadow>
                <cylinderGeometry args={[0.025, 0.025, 0.28, 8]} />
                <meshStandardMaterial color="#78350F" roughness={0.65} />
              </mesh>
              <mesh position={[0, 0.35, 0.06]} rotation={[0.1, 0, 0]}>
                <torusGeometry args={[0.13, 0.024, 8, 18]} />
                <meshStandardMaterial color="#FACC15" metalness={0.8} roughness={0.24} />
              </mesh>
              <mesh position={[0, 0.35, 0.06]}>
                <circleGeometry args={[0.12, 16]} />
                <meshBasicMaterial color="#BAE6FD" transparent opacity={0.42} side={THREE.DoubleSide} />
              </mesh>
            </group>
          ) : null}

          {character.held_prop === "papyrus_scroll" ? (
            <group position={poseMetrics.handLPos} rotation={[0.25, 0.2, -0.3]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.068, 0.068, 0.56, 12]} />
                <meshStandardMaterial color="#FEF3C7" roughness={0.85} />
              </mesh>
              <mesh position={[0, 0.28, 0]}>
                <cylinderGeometry args={[0.074, 0.074, 0.06, 10]} />
                <meshStandardMaterial color="#B45309" roughness={0.6} />
              </mesh>
              <mesh position={[0, -0.28, 0]}>
                <cylinderGeometry args={[0.074, 0.074, 0.06, 10]} />
                <meshStandardMaterial color="#B45309" roughness={0.6} />
              </mesh>
            </group>
          ) : null}

          {character.held_prop === "pointer" ? (
            <group position={poseMetrics.handRPos} rotation={[0.35, 0, -0.18]}>
              <mesh position={[0, 0.32, 0.1]} castShadow>
                <cylinderGeometry args={[0.018, 0.024, 0.72, 8]} />
                <meshStandardMaterial color="#E2E8F0" metalness={0.68} roughness={0.28} />
              </mesh>
              <mesh position={[0, 0.68, 0.1]}>
                <sphereGeometry args={[0.042, 8, 8]} />
                <meshBasicMaterial color="#EF4444" />
              </mesh>
            </group>
          ) : null}

          {character.held_prop === "tablet" ? (
            <group position={poseMetrics.handLPos} rotation={[-0.45, 0.25, 0]}>
              <mesh castShadow>
                <boxGeometry args={[0.38, 0.28, 0.032]} />
                <meshStandardMaterial color="#0F172A" roughness={0.35} metalness={0.45} />
              </mesh>
              <mesh position={[0, 0, 0.02]}>
                <planeGeometry args={[0.32, 0.22]} />
                <meshBasicMaterial color="#38BDF8" />
              </mesh>
            </group>
          ) : null}
        </>
      ) : null}
    </group>
  );
};
