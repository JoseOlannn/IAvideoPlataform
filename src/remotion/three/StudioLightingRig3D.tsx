import React, { useEffect, useMemo, useRef } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { CinematicProfileSpec, LightingMood, RenderMode } from "../../types/video";
import { resolveCinematicProfile } from "../../lib/cinematic/cinematicProfileResolver.mjs";
import {
  CinematicAtmosphereEnv3D,
  CinematicVolumetricBeams3D,
} from "../cinematic/CinematicShaders";

export const StudioLightingRig3D: React.FC<{
  lighting?: LightingMood;
  genre?: string;
  renderMode?: RenderMode | string;
  sceneFrame: number;
  backgroundId?: string;
  cinematicProfile?: CinematicProfileSpec | null;
}> = ({
  lighting = "neutral",
  genre = "historia",
  renderMode,
  sceneFrame,
  backgroundId = "",
  cinematicProfile = null,
}) => {
  const { gl } = useThree();
  const meshRef = useRef<THREE.InstancedMesh | null>(null);

  const profile = useMemo<CinematicProfileSpec>(
    () =>
      cinematicProfile ||
      (resolveCinematicProfile({
        genre,
        lighting,
        renderMode,
        backgroundId,
      }) as CinematicProfileSpec),
    [cinematicProfile, genre, lighting, renderMode, backgroundId]
  );

  useEffect(() => {
    gl.toneMapping = profile.layers.colorGrading
      ? THREE.ACESFilmicToneMapping
      : THREE.NoToneMapping;
    gl.toneMappingExposure = profile.layers.colorGrading ? profile.exposure : 1.0;
    gl.outputColorSpace = THREE.SRGBColorSpace;
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = THREE.PCFSoftShadowMap;
  }, [gl, profile.layers.colorGrading, profile.exposure]);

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
  const isRuinsDust = /(egypt|castle|temple|desert|quarry|roman|mountain|village|ruins|canal|plaza)/.test(bgLower);
  const isSpace = /(space_cosmos|futuristic_world|observatory)/.test(bgLower);
  const isFactory = /(factory)/.test(bgLower);
  const showParticles =
    profile.layers.proceduralMotion &&
    !isCleanInterior &&
    (isOutdoorRain || isRuinsDust || isSpace || isFactory);

  const t = sceneFrame / 30;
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
      {/* Capa 3 — PMREM contextual por atmósfera */}
      <CinematicAtmosphereEnv3D
        preset={profile.preset}
        enabled={profile.layers.fresnelReflections}
        intensity={profile.envMapIntensity}
      />

      {/* Capa 5 — Niebla exponencial calibrada (cero en espacio / mínima en interiores limpios) */}
      {profile.layers.volumetricLight && profile.fogDensity > 0.002 && (
        <fogExp2 attach="fog" args={[profile.fogColor, profile.fogDensity]} />
      )}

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

      {/* Capa 5 — Haces de luz volumétricos suaves (shader GLSL aditivo) */}
      {!isComic && !isCleanInterior && (
        <CinematicVolumetricBeams3D profile={profile} t={t} />
      )}
    </group>
  );
};
