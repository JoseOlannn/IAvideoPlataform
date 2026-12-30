import React, { useEffect, useMemo, useRef } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { LightingMood, RenderMode } from "../../types/video";

/** Cache global de PMREM por mood/renderer para evitar recomputar y fugas WebGL en Remotion */
const pmremCache = new WeakMap<THREE.WebGLRenderer, THREE.Texture>();

export const StudioLightingRig3D: React.FC<{
  lighting?: LightingMood;
  genre?: string;
  renderMode?: RenderMode | string;
  sceneFrame: number;
  backgroundId?: string;
}> = ({ lighting = "neutral", genre = "historia", renderMode, sceneFrame, backgroundId = "" }) => {
  const { gl, scene } = useThree();
  const meshRef = useRef<THREE.InstancedMesh | null>(null);

  useEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure =
      lighting === "noir_rim"
        ? 0.9
        : lighting === "golden_hour"
          ? 0.82
          : lighting === "warm_torch"
            ? 0.86
            : 0.84;
    gl.outputColorSpace = THREE.SRGBColorSpace;
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = THREE.PCFSoftShadowMap;

    let envTex = pmremCache.get(gl);
    if (!envTex) {
      const pmrem = new THREE.PMREMGenerator(gl);
      pmrem.compileEquirectangularShader();
      const room = new RoomEnvironment();
      const rt = pmrem.fromScene(room, 0.04);
      envTex = rt.texture;
      pmremCache.set(gl, envTex);
      room.dispose();
      pmrem.dispose();
    }
    scene.environment = envTex;
    scene.environmentIntensity =
      lighting === "noir_rim"
        ? 0.12
        : lighting === "golden_hour" || lighting === "studio_clean"
          ? 0.16
          : 0.14;

    return () => {
      if (scene.environment === envTex) {
        scene.environment = null;
      }
    };
  }, [gl, scene, lighting]);

  // Motas atmosféricas 3D deterministas (55 partículas en InstancedMesh, costo $0)
  const particleData = useMemo(() => {
    const count = 55;
    const arr: Array<{ x: number; y: number; z: number; s: number; phase: number; speed: number }> = [];
    for (let i = 0; i < count; i += 1) {
      const a = Math.sin(i * 12.9898) * 43758.5453;
      const b = Math.sin(i * 78.233 + 1.3) * 24634.6345;
      const c = Math.sin(i * 39.425 + 2.7) * 19283.4712;
      const ra = a - Math.floor(a);
      const rb = b - Math.floor(b);
      const rc = c - Math.floor(c);
      arr.push({
        x: (ra - 0.5) * 8.6,
        y: 0.4 + rb * 5.2,
        z: -4.2 + rc * 7.2,
        s: 0.02 + (i % 5) * 0.008,
        phase: ra * Math.PI * 2,
        speed: 0.45 + rc * 0.7,
      });
    }
    return arr;
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const bgLower = String(backgroundId || "").toLowerCase();
  const isCleanInterior =
    /(house|room|school|office_desk|boardroom|studio|hospital|rural_clinic|lab_tech|edu_physics_lab|edu_workshop_studio|edu_hologram_stage|laboratory)/.test(
      bgLower
    );
  const isOutdoorRain = /(street|noir_rainy_alley|dark_street|city)/.test(bgLower);
  const isRuinsDust = /(egypt|castle|temple|desert|quarry|roman|mountain|village)/.test(bgLower);
  const isSpace = /(space_cosmos|futuristic_world|observatory)/.test(bgLower);
  const isFactory = /(factory)/.test(bgLower);
  const showParticles = !isCleanInterior && (isOutdoorRain || isRuinsDust || isSpace || isFactory);

  const t = sceneFrame / 30;
  const g = String(genre || "").toLowerCase();
  const isSciFi = isSpace || g === "scifi" || g === "ciencia" || g === "tecnologia";
  const isWarm = isRuinsDust || g === "historia" || lighting === "golden_hour" || lighting === "warm_torch";
  const isNoir = isOutdoorRain || lighting === "noir_rim" || g === "misterio" || g === "terror";
  const isComic = renderMode === "comic_3d";

  const particleColor = isFactory
    ? "#FDBA74"
    : isSpace
      ? "#67E8F9"
      : isRuinsDust
        ? "#FDE68A"
        : isOutdoorRain
          ? "#BAE6FD"
          : "#F8FAFC";

  const rayColor = isSciFi ? "#38BDF8" : isWarm ? "#FDE68A" : "#E2E8F0";
  const showRays = !isComic && !isCleanInterior && (isWarm || isNoir || isSciFi);

  useEffect(() => {
    const inst = meshRef.current;
    if (!inst || !showParticles) return;
    for (let i = 0; i < particleData.length; i += 1) {
      const p = particleData[i];
      const py = ((p.y + t * (isOutdoorRain ? -1.4 : isFactory ? 0.85 : 0.16) * p.speed + 5.6) % 5.4) + 0.2;
      const px = p.x + Math.sin(t * p.speed + p.phase) * (isOutdoorRain ? 0.06 : 0.28);
      const pz = p.z + Math.cos(t * 0.6 * p.speed + p.phase) * 0.15;
      dummy.position.set(px, py, pz);
      if (isOutdoorRain) {
        dummy.scale.set(0.012, 0.16, 0.012);
      } else {
        dummy.scale.setScalar(p.s * 0.72 * (0.75 + 0.25 * Math.sin(t * 2.5 + p.phase)));
      }
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
  }, [particleData, t, dummy, showParticles, isOutdoorRain, isFactory]);

  return (
    <group>
      {showParticles ? (
        <instancedMesh ref={meshRef} args={[undefined, undefined, particleData.length]} frustumCulled={false}>
          <sphereGeometry args={[1, 6, 6]} />
          <meshBasicMaterial
            color={particleColor}
            transparent
            opacity={isOutdoorRain ? 0.34 : isRuinsDust ? 0.22 : 0.32}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </instancedMesh>
      ) : null}

      {showRays ? (
        <group position={[1.4, 4.4, -1.8]} rotation={[0.18, -0.25, 0.32]}>
          <mesh>
            <coneGeometry args={[2.1, 7.6, 16, 1, true]} />
            <meshBasicMaterial
              color={rayColor}
              transparent
              opacity={isNoir ? 0.075 : 0.055}
              side={THREE.DoubleSide}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        </group>
      ) : null}
    </group>
  );
};
