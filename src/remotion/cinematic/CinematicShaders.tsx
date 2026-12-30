import React, { useEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { CinematicAtmospherePreset, CinematicProfileSpec } from "../../types/video";

/**
 * IAvideoPlataform v11.0 — Shaders Cinematográficos Universales (Capas 1, 3 y 5).
 * 100% deterministas (derivan exclusivamente de `t = frame / fps`).
 * Ligeros para CPU / ANGLE headless Chromium (cero raymarching, cero FBO extra).
 */

/** Capa 1 — Viento procedural determinista para vegetación, telas y banderas */
export function computeDeterministicWindSway(
  t: number,
  x: number,
  z: number,
  strength = 1.0
): number {
  const phase = x * 0.73 + z * 0.41;
  return (
    (Math.sin(t * 1.45 + phase) * 0.042 +
      Math.sin(t * 2.85 + phase * 1.7) * 0.016) *
    strength
  );
}

/** Cache global de PMREM por renderer + preset atmosférico (sin fugas WebGL) */
const envCacheByRenderer = new WeakMap<THREE.WebGLRenderer, Map<string, THREE.Texture>>();

function presetGradientColors(preset: CinematicAtmospherePreset): [string, string, string, string] {
  switch (preset) {
    case "golden_historical":
      return ["#1E4B7A", "#6BA3C7", "#F6C87E", "#4A321F"];
    case "noir_suspense":
      return ["#050A14", "#11223B", "#38BDF8", "#070C14"];
    case "scifi_cool":
      return ["#020617", "#0C2D52", "#22D3EE", "#081426"];
    case "nature_organic":
      return ["#1D4E89", "#69A9B8", "#D9EFA8", "#1F3B2C"];
    case "comedy_warm":
      return ["#2563EB", "#7DD3FC", "#FEF08A", "#574330"];
    case "emotional_dusk":
      return ["#1A1633", "#6B3E52", "#F59E0B", "#221626"];
    default:
      return ["#0F172A", "#334155", "#BAE6FD", "#1E293B"];
  }
}

/** Capa 3 — PMREM equirectangular procedural ajustado a la atmósfera del video */
export const CinematicAtmosphereEnv3D: React.FC<{
  preset: CinematicAtmospherePreset;
  enabled: boolean;
  intensity: number;
}> = ({ preset, enabled, intensity }) => {
  const { gl, scene } = useThree();

  useEffect(() => {
    if (!enabled || typeof document === "undefined") {
      scene.environment = null;
      return;
    }
    let perPreset = envCacheByRenderer.get(gl);
    if (!perPreset) {
      perPreset = new Map<string, THREE.Texture>();
      envCacheByRenderer.set(gl, perPreset);
    }
    let tex = perPreset.get(preset);
    if (!tex) {
      const [top, mid, hor, ground] = presetGradientColors(preset);
      const c = document.createElement("canvas");
      c.width = 256;
      c.height = 128;
      const ctx = c.getContext("2d");
      if (ctx) {
        const g = ctx.createLinearGradient(0, 0, 0, 128);
        g.addColorStop(0.0, top);
        g.addColorStop(0.38, mid);
        g.addColorStop(0.54, hor);
        g.addColorStop(1.0, ground);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 256, 128);
        ctx.fillStyle = "rgba(255,248,224,0.82)";
        ctx.beginPath();
        ctx.arc(168, 46, 14, 0, Math.PI * 2);
        ctx.fill();
      }
      const eq = new THREE.CanvasTexture(c);
      eq.mapping = THREE.EquirectangularReflectionMapping;
      eq.colorSpace = THREE.SRGBColorSpace;
      const pmrem = new THREE.PMREMGenerator(gl);
      const rt = pmrem.fromEquirectangular(eq);
      tex = rt.texture;
      perPreset.set(preset, tex);
      eq.dispose();
      pmrem.dispose();
    }
    scene.environment = tex;
    scene.environmentIntensity = intensity;
    return () => {
      if (scene.environment === tex) {
        scene.environment = null;
      }
    };
  }, [gl, scene, preset, enabled, intensity]);

  return null;
};

/**
 * Capas 1 + 3 — Agua cinematográfica ligera por shader GLSL:
 * 3 ondas Gerstner analíticas + normales por onda + Fresnel Schlick reflejando cielo/horizonte.
 */
export const CinematicWater3D: React.FC<{
  position: [number, number, number];
  width: number;
  depth: number;
  t: number;
  deepColor?: string;
  shallowColor?: string;
  skyTop?: string;
  skyHorizon?: string;
  motionEnabled?: boolean;
  fresnelEnabled?: boolean;
  opacity?: number;
}> = ({
  position,
  width,
  depth,
  t,
  deepColor = "#0D354F",
  shallowColor = "#1E6F8C",
  skyTop = "#1E4B7A",
  skyHorizon = "#F3C685",
  motionEnabled = true,
  fresnelEnabled = true,
  opacity = 0.94,
}) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(width, depth, 36, 36);
    g.rotateX(-Math.PI / 2);
    return g;
  }, [width, depth]);

  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: opacity < 0.99,
        uniforms: {
          uTime: { value: 0 },
          uWaveAmp: { value: 1.0 },
          uFresnel: { value: 1.0 },
          uDeep: { value: new THREE.Color(deepColor) },
          uShallow: { value: new THREE.Color(shallowColor) },
          uSkyTop: { value: new THREE.Color(skyTop) },
          uSkyHor: { value: new THREE.Color(skyHorizon) },
          uOpacity: { value: opacity },
        },
        vertexShader: /* glsl */ `
          uniform float uTime;
          uniform float uWaveAmp;
          varying vec3 vWorldPos;
          varying vec3 vNormalW;
          void main() {
            vec3 p = position;
            float p1 = (p.x * 0.8 + p.z * 0.6) * 0.65 + uTime * 1.45;
            float p2 = (p.x * -0.52 + p.z * 0.85) * 1.25 + uTime * 2.05;
            float p3 = (p.x * 0.35 + p.z * -0.94) * 2.4 + uTime * 2.8;
            float h = (sin(p1)*0.045 + sin(p2)*0.024 + sin(p3)*0.012) * uWaveAmp;
            float sx = (cos(p1)*0.045*0.65*0.8 + cos(p2)*0.024*1.25*(-0.52) + cos(p3)*0.012*2.4*0.35) * uWaveAmp;
            float sz = (cos(p1)*0.045*0.65*0.6 + cos(p2)*0.024*1.25*0.85 + cos(p3)*0.012*2.4*(-0.94)) * uWaveAmp;
            p.y += h;
            vec4 wp = modelMatrix * vec4(p, 1.0);
            vWorldPos = wp.xyz;
            vNormalW = normalize(vec3(-sx, 1.0, -sz));
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          uniform float uFresnel;
          uniform vec3 uDeep;
          uniform vec3 uShallow;
          uniform vec3 uSkyTop;
          uniform vec3 uSkyHor;
          uniform float uOpacity;
          varying vec3 vWorldPos;
          varying vec3 vNormalW;
          void main() {
            vec3 N = normalize(vNormalW);
            vec3 V = normalize(cameraPosition - vWorldPos);
            float ndotv = max(dot(N, V), 0.0);
            float fresnel = (0.04 + 0.96 * pow(1.0 - ndotv, 3.8)) * uFresnel;

            vec3 R = reflect(-V, N);
            float rElev = clamp(R.y * 2.1, 0.0, 1.0);
            vec3 skyRefl = mix(uSkyHor, uSkyTop, rElev);

            float ripple = sin(vWorldPos.x * 9.0 + uTime * 2.2) * sin(vWorldPos.z * 7.5 - uTime * 1.6) * 0.5 + 0.5;
            vec3 base = mix(uDeep, uShallow, clamp(N.y * 0.5 + ripple * 0.14, 0.0, 1.0));
            vec3 L = normalize(vec3(0.45, 0.72, -0.55));
            vec3 H = normalize(L + V);
            float glint = pow(max(dot(N, H), 0.0), 110.0) * (0.45 + 0.55 * ripple);

            vec3 col = mix(base, skyRefl, clamp(fresnel * 0.72, 0.06, 0.74));
            col += mix(uSkyHor, vec3(1.0), 0.55) * glint * 0.85;
            gl_FragColor = vec4(col, uOpacity);
          }
        `,
      }),
    []
  );

  useEffect(() => {
    mat.uniforms.uTime.value = t;
    mat.uniforms.uWaveAmp.value = motionEnabled ? 1.0 : 0.0;
    mat.uniforms.uFresnel.value = fresnelEnabled ? 1.0 : 0.15;
    mat.uniforms.uDeep.value.set(deepColor);
    mat.uniforms.uShallow.value.set(shallowColor);
    mat.uniforms.uSkyTop.value.set(skyTop);
    mat.uniforms.uSkyHor.value.set(skyHorizon);
    mat.uniforms.uOpacity.value = opacity;
  }, [mat, t, motionEnabled, fresnelEnabled, deepColor, shallowColor, skyTop, skyHorizon, opacity]);

  useEffect(() => () => {
    geo.dispose();
    mat.dispose();
  }, [geo, mat]);

  return <mesh position={position} geometry={geo} material={mat} />;
};

/** Capa 5 — Haces de luz volumétricos ligeros por shader aditivo (sin bordes duros) */
export const CinematicVolumetricBeams3D: React.FC<{
  profile: CinematicProfileSpec;
  t: number;
}> = ({ profile, t }) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        uniforms: {
          uColor: { value: new THREE.Color(profile.volumetricRayColor) },
          uOpacity: { value: profile.volumetricRayOpacity },
          uTime: { value: 0 },
        },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          varying vec3 vN;
          varying vec3 vV;
          void main() {
            vUv = uv;
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vN = normalize(mat3(modelMatrix) * normal);
            vV = normalize(cameraPosition - wp.xyz);
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uColor;
          uniform float uOpacity;
          uniform float uTime;
          varying vec2 vUv;
          varying vec3 vN;
          varying vec3 vV;
          void main() {
            float axial = smoothstep(0.0, 0.2, vUv.y) * pow(1.0 - vUv.y, 1.45);
            float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.9);
            float shimmer = 0.88 + 0.12 * sin(vUv.y * 8.0 - uTime * 0.9);
            gl_FragColor = vec4(uColor, axial * edge * uOpacity * shimmer);
          }
        `,
      }),
    []
  );

  useEffect(() => {
    mat.uniforms.uColor.value.set(profile.volumetricRayColor);
    mat.uniforms.uOpacity.value = profile.volumetricRayOpacity;
    mat.uniforms.uTime.value = t;
  }, [mat, profile.volumetricRayColor, profile.volumetricRayOpacity, t]);

  useEffect(() => () => mat.dispose(), [mat]);

  if (!profile.layers.volumetricLight || profile.volumetricRayOpacity <= 0.01) return null;

  return (
    <group>
      <mesh position={[-2.2, 4.4, -3.0]} rotation={[0.15, 0, -0.34]}>
        <coneGeometry args={[1.65, 9.6, 18, 1, true]} />
        <primitive object={mat} attach="material" />
      </mesh>
      <mesh position={[1.9, 4.8, -3.8]} rotation={[0.1, 0, -0.28]}>
        <coneGeometry args={[1.95, 10.2, 18, 1, true]} />
        <primitive object={mat} attach="material" />
      </mesh>
    </group>
  );
};
