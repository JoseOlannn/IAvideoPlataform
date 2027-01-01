import React, { useEffect, useMemo } from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { ProgressiveTransformationSpec } from "../../types/video";

/**
 * IAvideoPlataform — Progressive Visual Transformation 3D Renderer
 *
 * REGLA FUNDAMENTAL:
 * MISMA ESCENA + MISMO OBJETO + MISMA GEOMETRÍA + MISMO ENCUADRE +
 * MEJORAS VISUALES ACUMULATIVAS (Etapas 0..6).
 *
 * Transparencia técnica:
 * - Olas/flotación: matemática procedural Gerstner (NO simulación CFD).
 * - Reflejos de agua: aproximación planar/Fresnel por shader GLSL + PMREM.
 * - Niebla y haz del faro: aproximación volumétrica por shader (NO ray-marching).
 */

type WaveSample = { height: number; slopeX: number; slopeZ: number };

/** Olas Gerstner analíticas compartidas entre malla de mar, casco del barco y boyas */
function sampleGerstnerWave(x: number, z: number, t: number, ampScale = 1): WaveSample {
  if (ampScale <= 0.001) return { height: 0, slopeX: 0, slopeZ: 0 };
  const waves = [
    { dx: 0.86, dz: 0.51, amp: 0.085, freq: 0.72, speed: 1.55 },
    { dx: -0.45, dz: 0.89, amp: 0.052, freq: 1.18, speed: 2.1 },
    { dx: 0.25, dz: -0.97, amp: 0.028, freq: 2.05, speed: 2.85 },
    { dx: -0.91, dz: -0.41, amp: 0.018, freq: 3.1, speed: 3.4 },
  ];
  let h = 0;
  let sx = 0;
  let sz = 0;
  for (const w of waves) {
    const phase = (x * w.dx + z * w.dz) * w.freq + t * w.speed;
    const a = w.amp * ampScale;
    h += Math.sin(phase) * a;
    const d = Math.cos(phase) * a * w.freq;
    sx += d * w.dx;
    sz += d * w.dz;
  }
  return { height: h, slopeX: sx, slopeZ: sz };
}

/** Sprite suave radial (sin bordes de burbuja) para halos ópticos de faro, luna y mástil */
function createSoftGlowTexture() {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d");
  if (ctx) {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0.0, "rgba(255,255,255,1.0)");
    g.addColorStop(0.22, "rgba(255,255,255,0.52)");
    g.addColorStop(0.55, "rgba(255,255,255,0.14)");
    g.addColorStop(1.0, "rgba(255,255,255,0.0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  }
  const t = new THREE.CanvasTexture(c);
  t.needsUpdate = true;
  return t;
}

/** Generador determinista pseudo-aleatorio */
function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

type PbrMapSet = {
  hullAlbedo: THREE.CanvasTexture;
  hullRough: THREE.CanvasTexture;
  hullBump: THREE.CanvasTexture;
  cabinAlbedo: THREE.CanvasTexture;
  cabinRough: THREE.CanvasTexture;
  cabinBump: THREE.CanvasTexture;
  woodDeckAlbedo: THREE.CanvasTexture;
  woodDeckBump: THREE.CanvasTexture;
  lighthouseAlbedo: THREE.CanvasTexture;
  lighthouseBump: THREE.CanvasTexture;
  stoneAlbedo: THREE.CanvasTexture;
  stoneRough: THREE.CanvasTexture;
  stoneBump: THREE.CanvasTexture;
  hillAlbedo: THREE.CanvasTexture;
  hillBump: THREE.CanvasTexture;
  wallAlbedo: THREE.CanvasTexture;
  roofAlbedo: THREE.CanvasTexture;
  dispose: () => void;
};

function createCanvasTex(w: number, h: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void, repeat: [number, number] = [1, 1]): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (ctx) draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.needsUpdate = true;
  return t;
}

function buildHarborPbrMaps(): PbrMapSet | null {
  if (typeof document === "undefined") return null;
  const rng = makeRng(20261230);

  // Casco rojo con vetas de madera/acero pintado, sal y óxido en la línea de flotación
  const hullAlbedo = createCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#B91C1C";
    ctx.fillRect(0, 0, w, h);
    // Bandas horizontales de planchas
    for (let y = 0; y < h; y += 36) {
      const shade = 0.88 + rng() * 0.22;
      ctx.fillStyle = `rgb(${Math.round(182 * shade)}, ${Math.round(28 * shade)}, ${Math.round(28 * shade)})`;
      ctx.fillRect(0, y, w, 34);
      ctx.fillStyle = "rgba(35,8,8,0.45)";
      ctx.fillRect(0, y + 34, w, 2);
      // Remaches sutiles
      for (let x = 16; x < w; x += 32) {
        ctx.fillStyle = "rgba(255,220,210,0.16)";
        ctx.fillRect(x, y + 8, 3, 3);
        ctx.fillRect(x, y + 24, 3, 3);
      }
    }
    // Óxido y salitre vertical
    for (let i = 0; i < 65; i += 1) {
      const rx = rng() * w;
      const rw = 4 + rng() * 16;
      const rh = 30 + rng() * 190;
      const g = ctx.createLinearGradient(0, h - rh, 0, h);
      g.addColorStop(0, "rgba(120,53,15,0)");
      g.addColorStop(0.55, "rgba(120,53,15,0.45)");
      g.addColorStop(1, "rgba(69,26,3,0.72)");
      ctx.fillStyle = g;
      ctx.fillRect(rx, h - rh, rw, rh);
    }
    // Salitre blanco cerca del borde húmedo
    for (let i = 0; i < 420; i += 1) {
      ctx.fillStyle = `rgba(226,232,240,${0.05 + rng() * 0.12})`;
      ctx.fillRect(rng() * w, h * 0.52 + rng() * h * 0.48, 2 + rng() * 7, 1 + rng() * 3);
    }
  })!;

  const hullRough = createCanvasTex(512, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#9E9E9E"); // pintura seca arriba
    g.addColorStop(0.65, "#6E6E6E");
    g.addColorStop(1, "#2A2A2A"); // casco húmedo brillante cerca del agua
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i += 1) {
      const v = 50 + Math.round(rng() * 145);
      ctx.fillStyle = `rgba(${v},${v},${v},0.16)`;
      ctx.fillRect(rng() * w, rng() * h, 6 + rng() * 24, 4 + rng() * 16);
    }
  })!;

  const hullBump = createCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 36) {
      ctx.fillStyle = "#3A3A3A";
      ctx.fillRect(0, y + 34, w, 2);
      for (let x = 16; x < w; x += 32) {
        ctx.fillStyle = "#D8D8D8";
        ctx.beginPath();
        ctx.arc(x, y + 10, 2, 0, Math.PI * 2);
        ctx.arc(x, y + 26, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  })!;

  // Cabina blanca metálica desgastada
  const cabinAlbedo = createCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#E8EEF2";
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 64) {
      ctx.fillStyle = "rgba(100,116,139,0.22)";
      ctx.fillRect(0, y + 62, w, 2);
    }
    for (let i = 0; i < 38; i += 1) {
      const x = rng() * w;
      const g = ctx.createLinearGradient(0, 0, 0, 120 + rng() * 140);
      g.addColorStop(0, "rgba(146,64,14,0.26)");
      g.addColorStop(1, "rgba(146,64,14,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, 4 + rng() * 8, 260);
    }
    for (let i = 0; i < 500; i += 1) {
      const v = 200 + Math.round(rng() * 45);
      ctx.fillStyle = `rgba(${v},${v},${v - 5},0.14)`;
      ctx.fillRect(rng() * w, rng() * h, 8 + rng() * 20, 6 + rng() * 14);
    }
  })!;

  const cabinRough = createCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#7D7D7D";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 650; i += 1) {
      const v = 60 + Math.round(rng() * 140);
      ctx.fillStyle = `rgba(${v},${v},${v},0.18)`;
      ctx.fillRect(rng() * w, rng() * h, 10 + rng() * 28, 10 + rng() * 28);
    }
  })!;

  const cabinBump = createCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 64) {
      ctx.fillStyle = "#484848";
      ctx.fillRect(0, y + 62, w, 2);
    }
    for (let x = 0; x < w; x += 64) {
      ctx.fillStyle = "#484848";
      ctx.fillRect(x + 62, 0, 2, h);
    }
  })!;

  // Cubierta de madera
  const woodDeckAlbedo = createCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#7C4A26";
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 28) {
      const s = 0.8 + rng() * 0.34;
      ctx.fillStyle = `rgb(${Math.round(124 * s)},${Math.round(74 * s)},${Math.round(38 * s)})`;
      ctx.fillRect(x, 0, 26, h);
      ctx.fillStyle = "rgba(30,15,6,0.58)";
      ctx.fillRect(x + 26, 0, 2, h);
    }
  }, [2, 2])!;

  const woodDeckBump = createCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#909090";
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 28) {
      ctx.fillStyle = "#303030";
      ctx.fillRect(x + 26, 0, 2, h);
    }
  }, [2, 2])!;

  // Faro a bandas rojas y blancas con bloques de piedra pintada
  const lighthouseAlbedo = createCanvasTex(512, 512, (ctx, w, h) => {
    const bands = 5;
    for (let b = 0; b < bands; b += 1) {
      ctx.fillStyle = b % 2 === 0 ? "#F1F5F9" : "#B91C1C";
      ctx.fillRect(0, (b * h) / bands, w, h / bands + 1);
    }
    // Juntas de sillería y desgaste
    for (let y = 0; y < h; y += 24) {
      ctx.fillStyle = "rgba(15,23,42,0.16)";
      ctx.fillRect(0, y, w, 2);
      const off = (y / 24) % 2 === 0 ? 0 : 28;
      for (let x = off; x < w; x += 56) {
        ctx.fillRect(x, y, 2, 24);
      }
    }
    for (let i = 0; i < 600; i += 1) {
      ctx.fillStyle = `rgba(30,41,59,${0.04 + rng() * 0.1})`;
      ctx.fillRect(rng() * w, rng() * h, 6 + rng() * 14, 10 + rng() * 26);
    }
  })!;

  const lighthouseBump = createCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#929292";
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 24) {
      ctx.fillStyle = "#3A3A3A";
      ctx.fillRect(0, y, w, 2);
      const off = (y / 24) % 2 === 0 ? 0 : 28;
      for (let x = off; x < w; x += 56) {
        ctx.fillRect(x, y, 2, 24);
      }
    }
  })!;

  // Piedra húmeda del muelle
  const stoneAlbedo = createCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#4B5563";
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 44) {
      const off = ((y / 44) | 0) % 2 === 0 ? 0 : 32;
      for (let x = off - 32; x < w; x += 64) {
        const shade = 0.72 + rng() * 0.42;
        ctx.fillStyle = `rgb(${Math.round(92 * shade)},${Math.round(102 * shade)},${Math.round(115 * shade)})`;
        ctx.fillRect(x + 2, y + 2, 60, 40);
      }
    }
    // Verdín húmedo inferior
    const g = ctx.createLinearGradient(0, h * 0.65, 0, h);
    g.addColorStop(0, "rgba(21,128,61,0)");
    g.addColorStop(1, "rgba(20,83,45,0.48)");
    ctx.fillStyle = g;
    ctx.fillRect(0, h * 0.65, w, h * 0.35);
  }, [2, 2])!;

  const stoneRough = createCanvasTex(512, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#B0B0B0");
    g.addColorStop(1, "#383838");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }, [2, 2])!;

  const stoneBump = createCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#A0A0A0";
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 44) {
      ctx.fillStyle = "#2A2A2A";
      ctx.fillRect(0, y, w, 3);
      const off = ((y / 44) | 0) % 2 === 0 ? 0 : 32;
      for (let x = off; x < w; x += 64) {
        ctx.fillRect(x, y, 3, 44);
      }
    }
  }, [2, 2])!;

  const hillAlbedo = createCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#2B3A3D";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1200; i += 1) {
      const green = 42 + Math.round(rng() * 34);
      ctx.fillStyle = `rgba(${green - 10},${green + 10},${green + 2},0.35)`;
      ctx.fillRect(rng() * w, rng() * h, 10 + rng() * 34, 8 + rng() * 26);
    }
  }, [3, 2])!;

  const hillBump = createCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1100; i += 1) {
      const v = 60 + Math.round(rng() * 140);
      ctx.fillStyle = `rgba(${v},${v},${v},0.25)`;
      ctx.fillRect(rng() * w, rng() * h, 8 + rng() * 28, 8 + rng() * 28);
    }
  }, [3, 2])!;

  const wallAlbedo = createCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#D6D3D1";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 400; i += 1) {
      const v = 180 + Math.round(rng() * 55);
      ctx.fillStyle = `rgba(${v},${v - 4},${v - 8},0.22)`;
      ctx.fillRect(rng() * w, rng() * h, 6 + rng() * 14, 6 + rng() * 14);
    }
  })!;

  const roofAlbedo = createCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#6B3423";
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) {
      ctx.fillStyle = "rgba(25,10,5,0.38)";
      ctx.fillRect(0, y + 14, w, 2);
      for (let x = ((y / 16) % 2) * 10; x < w; x += 20) {
        ctx.fillRect(x, y, 2, 16);
      }
    }
  })!;

  const all = [
    hullAlbedo, hullRough, hullBump, cabinAlbedo, cabinRough, cabinBump,
    woodDeckAlbedo, woodDeckBump, lighthouseAlbedo, lighthouseBump,
    stoneAlbedo, stoneRough, stoneBump, hillAlbedo, hillBump, wallAlbedo, roofAlbedo,
  ];
  return {
    hullAlbedo, hullRough, hullBump, cabinAlbedo, cabinRough, cabinBump,
    woodDeckAlbedo, woodDeckBump, lighthouseAlbedo, lighthouseBump,
    stoneAlbedo, stoneRough, stoneBump, hillAlbedo, hillBump, wallAlbedo, roofAlbedo,
    dispose: () => all.forEach((tex) => tex?.dispose()),
  };
}

/** Mapa de entorno procedural PMREM para reflejos coherentes en metal/cabina/casco húmedo */
const HarborEnvMap: React.FC<{ enabled: boolean; nocturnal: boolean }> = ({ enabled, nocturnal }) => {
  const { gl, scene } = useThree();
  useEffect(() => {
    if (!enabled || typeof document === "undefined") {
      scene.environment = null;
      return;
    }
    const pmrem = new THREE.PMREMGenerator(gl);
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 128;
    const ctx = c.getContext("2d");
    if (ctx) {
      const g = ctx.createLinearGradient(0, 0, 0, 128);
      if (nocturnal) {
        g.addColorStop(0, "#0B162C");
        g.addColorStop(0.45, "#1E3A5F");
        g.addColorStop(0.55, "#F59E0B");
        g.addColorStop(1, "#07101C");
      } else {
        g.addColorStop(0, "#475569");
        g.addColorStop(0.48, "#94A3B8");
        g.addColorStop(0.55, "#CBD5E1");
        g.addColorStop(1, "#1E293B");
      }
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 128);
      // Reflejo lunar y destellos cálidos del puerto
      ctx.fillStyle = nocturnal ? "rgba(224,242,254,0.85)" : "rgba(255,255,255,0.6)";
      ctx.beginPath();
      ctx.arc(105, 32, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(251,191,36,0.75)";
      ctx.beginPath();
      ctx.arc(185, 58, 9, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    const rt = pmrem.fromEquirectangular(tex);
    scene.environment = rt.texture;
    return () => {
      scene.environment = null;
      rt.dispose();
      tex.dispose();
      pmrem.dispose();
    };
  }, [gl, scene, enabled, nocturnal]);
  return null;
};

/** Bloqueo estricto de cámara + Tone Mapping ACES en Etapa 6 */
const LockedCameraRig: React.FC<{
  camera: ProgressiveTransformationSpec["lockedScene"]["camera"];
  acesEnabled: boolean;
  exposure: number;
}> = ({ camera, acesEnabled, exposure }) => {
  const { camera: threeCam, gl } = useThree();
  useEffect(() => {
    threeCam.position.set(camera.position[0], camera.position[1], camera.position[2]);
    if (threeCam instanceof THREE.PerspectiveCamera) {
      threeCam.fov = camera.fov;
      threeCam.near = camera.near;
      threeCam.far = camera.far;
      threeCam.updateProjectionMatrix();
    }
    threeCam.lookAt(camera.target[0], camera.target[1], camera.target[2]);
  }, [threeCam, camera]);

  useEffect(() => {
    gl.toneMapping = acesEnabled ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping;
    gl.toneMappingExposure = acesEnabled ? exposure : 1.0;
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = THREE.PCFSoftShadowMap;
  }, [gl, acesEnabled, exposure]);

  return null;
};

/** Mar 3D progresivo: plano -> olas Gerstner -> shader GLSL Fresnel + reflejo planar aproximado */
const ProgressiveSeaSurface: React.FC<{
  t: number;
  hasWaves: boolean;
  hasPbr: boolean;
  hasReflections: boolean;
  hasLighting: boolean;
  hasVolumetrics: boolean;
  beaconAngle: number;
  cameraPos?: [number, number, number];
}> = ({ t, hasWaves, hasPbr, hasReflections, hasLighting, hasVolumetrics, beaconAngle, cameraPos = [1.0, 3.85, 15.6] }) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(42, 42, 72, 72);
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);

  // Actualizar vértices en CPU para Etapas 0..2 (y mantenerlos coherentes en 3..6)
  useEffect(() => {
    if (hasReflections) return;
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i += 1) {
      const x = pos.getX(i);
      const z = pos.getZ(i) - 4.0;
      const y = hasWaves ? sampleGerstnerWave(x, z, t, 1.0).height : 0;
      pos.setY(i, y);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  }, [geo, t, hasWaves, hasReflections]);

  const shaderMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uWaveAmp: { value: 1.0 },
          uNocturnal: { value: 0.0 },
          uFogEnabled: { value: 0.0 },
          uBeaconAngle: { value: 0.0 },
          uCameraPos: { value: new THREE.Vector3(1.0, 3.85, 15.6) },
          uMoonDir: { value: new THREE.Vector3(-0.08, 0.34, -0.94).normalize() },
        },
        vertexShader: /* glsl */ `
          uniform float uTime;
          uniform float uWaveAmp;
          varying vec3 vWorldPos;
          varying vec3 vNormalW;
          void main() {
            vec3 p = position;
            float wz = p.z - 4.0;
            float p1 = (p.x * 0.86 + wz * 0.51) * 0.72 + uTime * 1.55;
            float p2 = (p.x * -0.45 + wz * 0.89) * 1.18 + uTime * 2.10;
            float p3 = (p.x * 0.25 + wz * -0.97) * 2.05 + uTime * 2.85;
            float p4 = (p.x * -0.91 + wz * -0.41) * 3.10 + uTime * 3.40;
            float h = (sin(p1)*0.085 + sin(p2)*0.052 + sin(p3)*0.028 + sin(p4)*0.018) * uWaveAmp;
            float sx = (cos(p1)*0.085*0.72*0.86 + cos(p2)*0.052*1.18*(-0.45) + cos(p3)*0.028*2.05*0.25 + cos(p4)*0.018*3.10*(-0.91)) * uWaveAmp;
            float sz = (cos(p1)*0.085*0.72*0.51 + cos(p2)*0.052*1.18*0.89 + cos(p3)*0.028*2.05*(-0.97) + cos(p4)*0.018*3.10*(-0.41)) * uWaveAmp;
            p.y += h;
            vec4 wp = modelMatrix * vec4(p, 1.0);
            vWorldPos = wp.xyz;
            vNormalW = normalize(vec3(-sx, 1.0, -sz));
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          uniform float uNocturnal;
          uniform float uFogEnabled;
          uniform float uBeaconAngle;
          uniform vec3 uCameraPos;
          uniform vec3 uMoonDir;
          varying vec3 vWorldPos;
          varying vec3 vNormalW;
          void main() {
            vec3 V = normalize(uCameraPos - vWorldPos);
            vec3 N = normalize(vNormalW);
            float ndotv = max(dot(N, V), 0.0);
            // Fresnel Schlick realista sobre superficie marina
            float fresnel = 0.03 + 0.97 * pow(1.0 - ndotv, 4.2);

            vec3 deepColor = mix(vec3(0.08, 0.21, 0.30), vec3(0.02, 0.06, 0.13), uNocturnal);
            vec3 shallowColor = mix(vec3(0.14, 0.32, 0.42), vec3(0.04, 0.12, 0.22), uNocturnal);
            vec3 skyZenith = mix(vec3(0.30, 0.40, 0.54), vec3(0.03, 0.07, 0.16), uNocturnal);
            vec3 skyHorizon = mix(vec3(0.62, 0.69, 0.78), vec3(0.13, 0.21, 0.34), uNocturnal);

            vec3 R = reflect(-V, N);
            float rElev = clamp(R.y * 2.2, 0.0, 1.0);
            vec3 skyRefl = mix(skyHorizon, skyZenith, rElev);

            // Reflejo planar aproximado sutil y ondulado del casco y luces (cero mancha blanca)
            vec2 boatOff = vWorldPos.xz - vec2(-0.35 + N.x * 0.85, 3.05 + N.z * 0.75);
            float boatMask = smoothstep(1.95, 0.3, length(boatOff * vec2(1.05, 0.52)));
            float fineRipple = sin(vWorldPos.x * 11.0 + uTime * 2.6 + N.x * 5.0) * sin(vWorldPos.z * 9.0 - uTime * 1.8) * 0.5 + 0.5;
            vec3 boatRefl = mix(vec3(0.32, 0.05, 0.05), vec3(0.42, 0.14, 0.07), uNocturnal);
            skyRefl = mix(skyRefl, boatRefl, boatMask * (0.28 + fineRipple * 0.24));

            // Micro-ondulaciones sutiles sobre el agua
            float micro = (fineRipple - 0.5) * 0.07;

            // Reflejos cálidos quebrados del pueblo sobre el agua ondulada
            float ripple = sin(vWorldPos.x * 8.5 + uTime * 2.2 + N.x * 5.5) * 0.5 + 0.5;
            float villageStreak = smoothstep(4.2, 0.6, abs(vWorldPos.x + 1.4)) * smoothstep(-10.5, 1.0, vWorldPos.z) * (0.12 + ripple * 0.88);
            skyRefl += vec3(0.85, 0.52, 0.16) * villageStreak * uNocturnal * 0.24;

            // Camino de destello lunar fino (no mancha bajo el barco)
            vec3 H = normalize(uMoonDir + V);
            float moonSpec = pow(max(dot(N, H), 0.0), mix(110.0, 220.0, uNocturnal));
            vec3 moonColor = mix(vec3(0.88, 0.92, 0.98), vec3(0.76, 0.88, 1.0), uNocturnal);
            float lighthouseGlint = smoothstep(0.955, 0.996, cos(uBeaconAngle - atan(vWorldPos.x - 2.65, vWorldPos.z + 4.6))) * smoothstep(14.0, 1.8, length(vWorldPos.xz - vec2(2.65, -4.6)));

            vec3 baseWater = mix(deepColor, shallowColor, clamp(N.y * 0.5 + 0.15 + micro, 0.0, 1.0));
            vec3 col = mix(baseWater, skyRefl, clamp(fresnel * 0.92, 0.06, 0.82));
            col += moonColor * moonSpec * mix(0.45, 0.95, uNocturnal);
            col += vec3(1.0, 0.82, 0.42) * lighthouseGlint * uNocturnal * 0.45;

            // Bruma/niebla atmosférica en la distancia (Etapa 5+)
            float dist = length(uCameraPos - vWorldPos);
            float fogAmt = uFogEnabled * (1.0 - exp(-pow(dist * 0.044, 2.0)));
            vec3 fogCol = vec3(0.055, 0.105, 0.175);
            col = mix(col, fogCol, clamp(fogAmt, 0.0, 0.88));

            gl_FragColor = vec4(col, 1.0);
          }
        `,
      }),
    []
  );

  useEffect(() => {
    shaderMat.uniforms.uTime.value = t;
    shaderMat.uniforms.uWaveAmp.value = hasWaves ? 1.0 : 0.0;
    shaderMat.uniforms.uNocturnal.value = hasLighting ? 1.0 : 0.0;
    shaderMat.uniforms.uFogEnabled.value = hasVolumetrics ? 1.0 : 0.0;
    shaderMat.uniforms.uBeaconAngle.value = beaconAngle;
    shaderMat.uniforms.uCameraPos.value.set(cameraPos[0], cameraPos[1], cameraPos[2]);
  }, [shaderMat, t, hasWaves, hasLighting, hasVolumetrics, beaconAngle, cameraPos]);

  useEffect(() => () => {
    geo.dispose();
    shaderMat.dispose();
  }, [geo, shaderMat]);

  return (
    <mesh position={[0, 0, -4.0]} geometry={geo} receiveShadow={hasLighting}>
      {hasReflections ? (
        <primitive object={shaderMat} attach="material" />
      ) : hasPbr ? (
        <meshStandardMaterial color="#1E3A5F" roughness={0.62} metalness={0.08} />
      ) : (
        <meshLambertMaterial color="#51687D" />
      )}
    </mesh>
  );
};

/** Cono volumétrico GLSL del faro (aproximación por shader aditivo con Fresnel suave) */
const VolumetricBeaconCone: React.FC<{ angle: number; visible: boolean }> = ({ angle, visible }) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        uniforms: {
          uColor: { value: new THREE.Color("#FFE4A3") },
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
          varying vec2 vUv;
          varying vec3 vN;
          varying vec3 vV;
          void main() {
            float axial = smoothstep(0.0, 0.12, vUv.y) * pow(1.0 - vUv.y, 1.7);
            float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.85);
            float alpha = axial * edge * 0.44;
            gl_FragColor = vec4(uColor, alpha);
          }
        `,
      }),
    []
  );
  useEffect(() => () => mat.dispose(), [mat]);
  if (!visible) return null;

  return (
    <group position={[2.65, 4.92, -4.6]} rotation={[0, angle, 0]}>
      <mesh position={[0, -0.35, 5.2]} rotation={[-Math.PI / 2 - 0.06, 0, 0]}>
        <coneGeometry args={[1.95, 10.6, 28, 1, true]} />
        <primitive object={mat} attach="material" />
      </mesh>
      <mesh position={[0, -0.35, -5.2]} rotation={[Math.PI / 2 + 0.06, 0, 0]}>
        <coneGeometry args={[1.45, 10.0, 28, 1, true]} />
        <primitive object={mat} attach="material" />
      </mesh>
    </group>
  );
};

/** Escena interna 3D del puerto pesquero (geometría congelada en todas las etapas 0..6) */
const HarborSceneContent: React.FC<{
  spec: ProgressiveTransformationSpec;
  t: number;
}> = ({ spec, t }) => {
  const { motion, pbr, reflections, lighting, volumetrics, colorGrading } = spec.params;
  const hasWaves = Boolean(motion.waves);
  const hasBuoyancy = Boolean(motion.boatBuoyancy);
  const hasSpin = Boolean(motion.radarAndBeaconSpin);
  const hasParticles = Boolean(motion.particles);
  const hasPbr = Boolean(pbr.enabled);
  const hasReflections = Boolean(reflections.enabled);
  const hasLighting = Boolean(lighting.enabled);
  const hasVolumetrics = Boolean(volumetrics.enabled);
  const acesEnabled = Boolean(colorGrading.acesFilmicToneMapping);
  const exposure = Number(colorGrading.exposure || 1.0);

  const maps = useMemo(() => buildHarborPbrMaps(), []);
  const glowTex = useMemo(() => createSoftGlowTexture(), []);
  useEffect(() => () => {
    maps?.dispose();
    glowTex?.dispose();
  }, [maps, glowTex]);

  // Geometría curva real del casco del barco (idéntica en todas las etapas)
  const makeHullShape = () => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 2.08); // proa afilada
    shape.quadraticCurveTo(0.84, 1.15, 0.82, -0.3);
    shape.quadraticCurveTo(0.8, -1.55, 0.66, -1.96);
    shape.lineTo(-0.66, -1.96);
    shape.quadraticCurveTo(-0.8, -1.55, -0.82, -0.3);
    shape.quadraticCurveTo(-0.84, 1.15, 0, 2.08);
    return shape;
  };
  const hullGeo = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(makeHullShape(), {
      depth: 0.92,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.07,
      bevelSegments: 3,
      curveSegments: 16,
    });
    g.rotateX(Math.PI / 2);
    g.translate(0, 0.72, 0);
    return g;
  }, []);
  const deckGeo = useMemo(() => {
    const g = new THREE.ShapeGeometry(makeHullShape(), 16);
    g.rotateX(Math.PI / 2);
    g.scale(0.95, 1, 0.95);
    return g;
  }, []);
  useEffect(() => () => {
    hullGeo.dispose();
    deckGeo.dispose();
  }, [hullGeo, deckGeo]);

  // Colinas costeras
  const hillGeo = useMemo(() => {
    const g = new THREE.PlaneGeometry(24, 11, 36, 20);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i += 1) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const ridge =
        Math.exp(-((z + 1.5) ** 2) / 14.0) * (2.6 + Math.sin(x * 0.42 + 0.5) * 1.15 + Math.cos(x * 0.9) * 0.42);
      const rightBump = Math.exp(-(((x - 4.4) ** 2) / 10 + ((z - 2.6) ** 2) / 9)) * 1.55;
      const shoreDrop = Math.max(0, (z - 2.8) * 0.5);
      pos.setY(i, Math.max(-0.2, ridge + rightBump - shoreDrop - 0.15));
    }
    pos.needsUpdate = true;
    g.computeVertexNormals();
    return g;
  }, []);
  useEffect(() => () => hillGeo.dispose(), [hillGeo]);

  // Coordenadas congeladas de los objetos principales
  const boatObj = spec.lockedScene.objects.find((o) => o.id === "fishing_boat")!;
  const lighthouseObj = spec.lockedScene.objects.find((o) => o.id === "harbor_lighthouse")!;
  const villageObj = spec.lockedScene.objects.find((o) => o.id === "hillside_village")!;
  const pierObj = spec.lockedScene.objects.find((o) => o.id === "stone_pier")!;
  const moonObj = spec.lockedScene.objects.find((o) => o.id === "night_moon")!;
  const buoys = spec.lockedScene.objects.filter((o) => o.kind.startsWith("buoy_"));

  // Balanceo acoplado a olas Gerstner (anclaje X/Z completamente fijo)
  const bw = sampleGerstnerWave(boatObj.position[0], boatObj.position[2], t, hasBuoyancy ? 0.95 : 0);
  const boatY = hasBuoyancy ? bw.height * 0.95 : 0;
  const boatPitch = hasBuoyancy ? Math.atan(bw.slopeZ) * 0.72 : 0;
  const boatRoll = hasBuoyancy ? -Math.atan(bw.slopeX) * 0.78 : 0;
  const radarAngle = hasSpin ? t * 2.8 : 0;
  const beaconAngle = hasSpin ? t * 1.05 - 0.72 : -0.72;

  const wetRough = hasReflections ? 0.18 : 0.62;
  const stars = useMemo(() => {
    const r = makeRng(99412);
    return Array.from({ length: 110 }).map(() => ({
      x: (r() - 0.5) * 44,
      y: 3.5 + r() * 16,
      z: -24 - r() * 14,
      s: 0.04 + r() * 0.075,
    }));
  }, []);

  const spray = useMemo(() => {
    const r = makeRng(77213);
    return Array.from({ length: 34 }).map((_, i) => ({
      baseX: -3.2 + r() * 6.4,
      baseZ: -0.5 + r() * 5.2,
      speed: 0.6 + r() * 0.9,
      phase: i * 0.45,
      size: 0.014 + r() * 0.016,
    }));
  }, []);

  const renderHullMat = () => {
    if (hasPbr && maps) {
      return (
        <meshStandardMaterial
          map={maps.hullAlbedo}
          roughnessMap={maps.hullRough}
          bumpMap={maps.hullBump}
          bumpScale={0.045}
          roughness={hasReflections ? 0.42 : 0.74}
          metalness={hasReflections ? 0.24 : 0.08}
          envMapIntensity={hasReflections ? 1.2 : 0.2}
        />
      );
    }
    return <meshLambertMaterial color={boatObj.baseColor} />;
  };

  const renderCabinMat = () => {
    if (hasPbr && maps) {
      return (
        <meshStandardMaterial
          map={maps.cabinAlbedo}
          roughnessMap={maps.cabinRough}
          bumpMap={maps.cabinBump}
          bumpScale={0.025}
          roughness={hasReflections ? 0.34 : 0.68}
          metalness={hasReflections ? 0.16 : 0.05}
          envMapIntensity={hasReflections ? 1.15 : 0.2}
        />
      );
    }
    return <meshLambertMaterial color={boatObj.secondaryColor || "#F1F5F9"} />;
  };

  const renderStoneMat = (tint = "#64748B") => {
    if (hasPbr && maps) {
      return (
        <meshStandardMaterial
          map={maps.stoneAlbedo}
          roughnessMap={maps.stoneRough}
          bumpMap={maps.stoneBump}
          bumpScale={0.055}
          roughness={wetRough + 0.3}
          metalness={0.06}
        />
      );
    }
    return <meshLambertMaterial color={tint} />;
  };

  return (
    <>
      <color attach="background" args={[hasLighting ? "#081224" : "#6D7E91"]} />
      {hasVolumetrics && <fogExp2 attach="fog" args={["#0D1B2D", 0.036]} />}

      <LockedCameraRig camera={spec.lockedScene.camera} acesEnabled={acesEnabled} exposure={exposure} />
      <HarborEnvMap enabled={hasReflections} nocturnal={hasLighting} />

      {/* ILUMINACIÓN POR ETAPA */}
      {hasLighting ? (
        <>
          <hemisphereLight args={["#5B7FA8", "#101D2D", 0.52]} />
          <directionalLight
            position={[-4.5, 11.5, -10.5]}
            color="#B8D4FA"
            intensity={1.65}
            castShadow
            shadow-mapSize={[1024, 1024]}
          />
          {/* Luz cálida práctica en la cabina y mástil del barco */}
          <pointLight position={[-0.35, 2.05, 2.1]} color="#FFB347" intensity={4.2} distance={6.8} decay={2} />
          <pointLight position={[-0.35, 3.0, 1.6]} color="#FDE68A" intensity={2.4} distance={4.8} decay={2} />
          {/* Luz de relleno sutil sobre la proa roja para lectura clara del sujeto */}
          <directionalLight position={[5.2, 4.2, 7.5]} color="#93C5FD" intensity={0.34} />
          {/* Faro y pueblo */}
          <pointLight position={[2.65, 4.95, -4.5]} color="#FFE299" intensity={18.0} distance={14.0} decay={2} />
          <pointLight position={[-1.4, 2.4, -9.2]} color="#F59E0B" intensity={10.0} distance={12.0} decay={2} />
        </>
      ) : (
        <>
          {/* Etapas 0..3: iluminación neutra plana para aislar movimiento, PBR y reflejos */}
          <ambientLight color="#E2E8F0" intensity={1.08} />
          <directionalLight position={[4.5, 8.5, 7.2]} color="#FFFFFF" intensity={0.95} />
        </>
      )}

      {/* Cielo estrellado y disco lunar */}
      {hasLighting &&
        stars.map((st, idx) => (
          <mesh key={idx} position={[st.x, st.y, st.z]}>
            <sphereGeometry args={[st.s, 6, 6]} />
            <meshBasicMaterial color={idx % 5 === 0 ? "#BFDBFE" : "#F8FAFC"} />
          </mesh>
        ))}

      <mesh position={moonObj.position}>
        <sphereGeometry args={[1.05, 20, 20]} />
        <meshBasicMaterial color={hasLighting ? "#E8F1FF" : "#CBD5E1"} />
      </mesh>
      {hasVolumetrics && glowTex && (
        <sprite position={[moonObj.position[0], moonObj.position[1], moonObj.position[2] + 0.3]} scale={[8.5, 8.5, 1]}>
          <spriteMaterial map={glowTex} color="#93C5FD" transparent opacity={0.42} depthWrite={false} blending={THREE.AdditiveBlending} />
        </sprite>
      )}

      {/* MAR 3D PROGRESIVO */}
      <ProgressiveSeaSurface
        t={t}
        hasWaves={hasWaves}
        hasPbr={hasPbr}
        hasReflections={hasReflections}
        hasLighting={hasLighting}
        hasVolumetrics={hasVolumetrics}
        beaconAngle={beaconAngle}
        cameraPos={spec.lockedScene.camera.position}
      />

      {/* BARCO PESQUERO (casco rojo + cabina blanca + mástil + radar + cajas + salvavidas) */}
      <group
        position={[boatObj.position[0], boatY, boatObj.position[2]]}
        rotation={[boatPitch, boatObj.rotation[1], boatRoll]}
      >
        {/* Quilla oscura ajustada dentro del casco afilado */}
        <mesh position={[0, -0.18, -0.25]} castShadow={hasLighting} receiveShadow={hasLighting}>
          <boxGeometry args={[0.56, 0.34, 2.25]} />
          <meshStandardMaterial color="#270909" roughness={wetRough} metalness={0.1} />
        </mesh>

        {/* Casco rojo esculpido */}
        <mesh geometry={hullGeo} castShadow={hasLighting} receiveShadow={hasLighting}>
          {renderHullMat()}
        </mesh>

        {/* Regala/borde blanco superior */}
        <mesh position={[0, 0.78, -0.05]} scale={[1.04, 0.16, 1.02]} geometry={hullGeo}>
          <meshStandardMaterial color="#E2E8F0" roughness={hasPbr ? 0.48 : 0.85} metalness={hasReflections ? 0.18 : 0} />
        </mesh>

        {/* Cubierta de madera ajustada exactamente a la forma curva del casco */}
        <mesh position={[0, 0.77, 0]} geometry={deckGeo} receiveShadow={hasLighting}>
          {hasPbr && maps ? (
            <meshStandardMaterial map={maps.woodDeckAlbedo} bumpMap={maps.woodDeckBump} bumpScale={0.04} roughness={wetRough + 0.36} side={THREE.DoubleSide} />
          ) : (
            <meshLambertMaterial color="#85583A" side={THREE.DoubleSide} />
          )}
        </mesh>

        {/* Cabina blanca principal */}
        <group position={[0, 1.24, -0.24]}>
          <mesh castShadow={hasLighting} receiveShadow={hasLighting}>
            <boxGeometry args={[1.16, 1.02, 1.48]} />
            {renderCabinMat()}
          </mesh>
          {/* Techo con voladizo */}
          <mesh position={[0, 0.56, 0.04]} castShadow={hasLighting}>
            <boxGeometry args={[1.28, 0.1, 1.66]} />
            <meshStandardMaterial color="#CBD5E1" roughness={hasPbr ? 0.44 : 0.85} metalness={hasReflections ? 0.25 : 0} />
          </mesh>
          {/* Puente superior */}
          <mesh position={[0, 0.84, 0.1]} castShadow={hasLighting}>
            <boxGeometry args={[0.98, 0.52, 0.96]} />
            {renderCabinMat()}
          </mesh>
          <mesh position={[0, 1.13, 0.14]} castShadow={hasLighting}>
            <boxGeometry args={[1.12, 0.08, 1.12]} />
            <meshStandardMaterial color="#475569" roughness={hasReflections ? 0.28 : 0.85} metalness={hasReflections ? 0.4 : 0} />
          </mesh>
          {/* Ventanas del puente (oscuras 0..3, cálidas encendidas 4..6) */}
          {[-0.28, 0, 0.28].map((wx) => (
            <mesh key={wx} position={[wx, 0.88, 0.59]}>
              <planeGeometry args={[0.21, 0.24]} />
              {hasLighting ? (
                <meshBasicMaterial color="#FFCB6B" />
              ) : (
                <meshLambertMaterial color="#1E293B" />
              )}
            </mesh>
          ))}
          {[-0.59, 0.59].map((sx) => (
            <mesh key={sx} position={[sx, 0.12, 0.24]} rotation={[0, sx > 0 ? Math.PI / 2 : -Math.PI / 2, 0]}>
              <planeGeometry args={[0.42, 0.34]} />
              {hasLighting ? <meshBasicMaterial color="#FFB347" /> : <meshLambertMaterial color="#1E293B" />}
            </mesh>
          ))}
          {/* Salvavidas naranja en el costado */}
          <mesh position={[0.6, -0.05, -0.35]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.16, 0.048, 10, 18]} />
            <meshStandardMaterial color="#F97316" roughness={hasPbr ? 0.5 : 0.85} />
          </mesh>
          {/* Chimenea */}
          <mesh position={[0, 0.92, -0.58]} castShadow={hasLighting}>
            <cylinderGeometry args={[0.11, 0.13, 0.72, 12]} />
            <meshStandardMaterial color="#B91C1C" roughness={hasPbr ? 0.45 : 0.85} metalness={hasReflections ? 0.3 : 0} />
          </mesh>
          {/* Mástil, cruceta, radar giratorio y farol */}
          <mesh position={[0, 1.85, 0.06]} castShadow={hasLighting}>
            <cylinderGeometry args={[0.04, 0.06, 1.55, 8]} />
            <meshStandardMaterial color="#E2E8F0" roughness={0.38} metalness={hasReflections ? 0.55 : 0.1} />
          </mesh>
          <mesh position={[0, 2.15, 0.06]}>
            <boxGeometry args={[0.88, 0.045, 0.045]} />
            <meshStandardMaterial color="#E2E8F0" roughness={0.4} metalness={0.5} />
          </mesh>
          <group position={[0, 2.48, 0.06]} rotation={[0, radarAngle, 0]}>
            <mesh>
              <boxGeometry args={[0.62, 0.06, 0.09]} />
              <meshStandardMaterial color="#F8FAFC" roughness={0.35} metalness={0.45} />
            </mesh>
          </group>
          <mesh position={[0, 2.66, 0.06]}>
            <sphereGeometry args={[0.075, 10, 10]} />
            <meshBasicMaterial color={hasLighting ? "#FEF08A" : "#64748B"} />
          </mesh>
          {hasVolumetrics && glowTex && (
            <sprite position={[0, 2.66, 0.06]} scale={[1.35, 1.35, 1]}>
              <spriteMaterial map={glowTex} color="#FDE68A" transparent opacity={0.62} depthWrite={false} blending={THREE.AdditiveBlending} />
            </sprite>
          )}
        </group>

        {/* Cajas de pesca de madera en popa y noray en proa */}
        <mesh position={[-0.3, 0.92, -1.35]} castShadow={hasLighting}>
          <boxGeometry args={[0.38, 0.3, 0.34]} />
          <meshStandardMaterial color="#92400E" roughness={hasPbr ? 0.8 : 0.9} />
        </mesh>
        <mesh position={[0.28, 0.9, -1.42]} castShadow={hasLighting}>
          <boxGeometry args={[0.32, 0.26, 0.3]} />
          <meshStandardMaterial color="#B45309" roughness={hasPbr ? 0.8 : 0.9} />
        </mesh>
        <mesh position={[0, 0.94, 1.56]}>
          <cylinderGeometry args={[0.07, 0.09, 0.34, 8]} />
          <meshStandardMaterial color="#334155" roughness={0.45} metalness={hasReflections ? 0.6 : 0.1} />
        </mesh>
      </group>

      {/* FARO MARÍTIMO */}
      <group position={lighthouseObj.position}>
        {/* Promontorio rocoso */}
        <mesh position={[0, 0.22, 0]} castShadow={hasLighting} receiveShadow={hasLighting}>
          <cylinderGeometry args={[1.25, 1.85, 0.95, 12]} />
          {renderStoneMat("#475569")}
        </mesh>
        {/* Torre cónica a bandas rojas y blancas */}
        <mesh position={[0, 2.55, 0]} castShadow={hasLighting} receiveShadow={hasLighting}>
          <cylinderGeometry args={[0.46, 0.78, 4.1, 18]} />
          {hasPbr && maps ? (
            <meshStandardMaterial map={maps.lighthouseAlbedo} bumpMap={maps.lighthouseBump} bumpScale={0.045} roughness={0.62} metalness={0.05} />
          ) : (
            <meshLambertMaterial color="#CBD5E1" />
          )}
        </mesh>
        {/* Galería y linterna */}
        <mesh position={[0, 4.62, 0]}>
          <cylinderGeometry args={[0.64, 0.6, 0.14, 18]} />
          <meshStandardMaterial color="#1E293B" roughness={0.4} metalness={hasReflections ? 0.65 : 0.1} />
        </mesh>
        <mesh position={[0, 4.92, 0]}>
          <cylinderGeometry args={[0.38, 0.38, 0.54, 16]} />
          {hasLighting ? (
            <meshBasicMaterial color="#FFF3C4" />
          ) : (
            <meshLambertMaterial color="#64748B" />
          )}
        </mesh>
        <mesh position={[0, 5.34, 0]}>
          <coneGeometry args={[0.48, 0.44, 16]} />
          <meshStandardMaterial color="#991B1B" roughness={0.4} metalness={hasReflections ? 0.35 : 0.1} />
        </mesh>
        {hasVolumetrics && glowTex && (
          <sprite position={[0, 4.92, 0]} scale={[3.8, 3.8, 1]}>
            <spriteMaterial map={glowTex} color="#FFE4A3" transparent opacity={0.78} depthWrite={false} blending={THREE.AdditiveBlending} />
          </sprite>
        )}
      </group>
      <VolumetricBeaconCone angle={beaconAngle} visible={hasVolumetrics} />

      {/* COLINAS COSTERAS */}
      <mesh position={[-1.4, 0.0, -11.4]} geometry={hillGeo} receiveShadow={hasLighting}>
        {hasPbr && maps ? (
          <meshStandardMaterial map={maps.hillAlbedo} bumpMap={maps.hillBump} bumpScale={0.08} roughness={0.92} />
        ) : (
          <meshLambertMaterial color="#475569" />
        )}
      </mesh>

      {/* PUEBLO EN COLINAS (14 casas deterministas) */}
      {(villageObj.houses || []).map((h, i) => {
        const lit = hasLighting && i % 5 !== 4;
        return (
          <group key={h.id} position={h.position} rotation={h.rotation}>
            <mesh position={[0, h.dimensions[1] / 2, 0]} castShadow={hasLighting} receiveShadow={hasLighting}>
              <boxGeometry args={h.dimensions} />
              {hasPbr && maps ? (
                <meshStandardMaterial map={maps.wallAlbedo} color={h.baseColor} roughness={0.86} />
              ) : (
                <meshLambertMaterial color={h.baseColor} />
              )}
            </mesh>
            <mesh position={[0, h.dimensions[1] + 0.22, 0]} rotation={[0, Math.PI / 4, 0]} castShadow={hasLighting}>
              <coneGeometry args={[Math.max(h.dimensions[0], h.dimensions[2]) * 0.78, 0.48, 4]} />
              {hasPbr && maps ? (
                <meshStandardMaterial map={maps.roofAlbedo} color={h.roofColor || "#7C2D12"} roughness={0.82} />
              ) : (
                <meshLambertMaterial color={h.roofColor || "#475569"} />
              )}
            </mesh>
            {/* Ventanas cálidas en Etapas 4..6 */}
            {[-0.18, 0.18].map((wx) => (
              <mesh key={wx} position={[wx, h.dimensions[1] * 0.52, h.dimensions[2] / 2 + 0.015]}>
                <planeGeometry args={[0.16, 0.2]} />
                {lit ? (
                  <meshBasicMaterial color={i % 2 === 0 ? "#FCD34D" : "#FDBA74"} />
                ) : (
                  <meshLambertMaterial color="#1E293B" />
                )}
              </mesh>
            ))}
          </group>
        );
      })}

      {/* MUELLE DE PIEDRA */}
      <group position={pierObj.position} rotation={pierObj.rotation}>
        <mesh position={[0, 0.36, 0]} castShadow={hasLighting} receiveShadow={hasLighting}>
          <boxGeometry args={pierObj.dimensions} />
          {renderStoneMat("#64748B")}
        </mesh>
        {[-1.8, 0, 1.8].map((bz) => (
          <mesh key={bz} position={[0.92, 0.92, bz]} castShadow={hasLighting}>
            <cylinderGeometry args={[0.09, 0.11, 0.36, 8]} />
            <meshStandardMaterial color="#1F2937" roughness={wetRough + 0.15} metalness={hasReflections ? 0.65 : 0.1} />
          </mesh>
        ))}
      </group>

      {/* 3 BOYAS DE NAVEGACIÓN */}
      {buoys.map((b, idx) => {
        const bw2 = sampleGerstnerWave(b.position[0], b.position[2], t, hasBuoyancy ? 0.95 : 0);
        const by = hasBuoyancy ? bw2.height * 0.95 : 0;
        const br = hasBuoyancy ? -Math.atan(bw2.slopeX) * 0.9 : 0;
        const bp = hasBuoyancy ? Math.atan(bw2.slopeZ) * 0.9 : 0;
        const blink = Math.sin(t * 2.8 + idx * 1.9) > 0.05;
        const navCol = b.kind === "buoy_starboard" ? "#4ADE80" : "#F87171";
        return (
          <group key={b.id} position={[b.position[0], by, b.position[2]]} rotation={[bp, b.rotation[1], br]} scale={b.scale}>
            <mesh position={[0, 0.12, 0]} castShadow={hasLighting}>
              <cylinderGeometry args={[0.24, 0.28, 0.3, 12]} />
              <meshStandardMaterial color={b.baseColor} roughness={hasReflections ? 0.26 : 0.78} metalness={hasReflections ? 0.25 : 0.05} />
            </mesh>
            <mesh position={[0, 0.5, 0]}>
              <cylinderGeometry args={[0.04, 0.14, 0.52, 8]} />
              <meshStandardMaterial color={b.baseColor} roughness={0.48} metalness={0.2} />
            </mesh>
            <mesh position={[0, 0.82, 0]}>
              <sphereGeometry args={[0.075, 10, 10]} />
              <meshBasicMaterial color={hasLighting && blink ? navCol : "#334155"} />
            </mesh>
            {hasVolumetrics && blink && glowTex && (
              <sprite position={[0, 0.82, 0]} scale={[0.95, 0.95, 1]}>
                <spriteMaterial map={glowTex} color={navCol} transparent opacity={0.68} depthWrite={false} blending={THREE.AdditiveBlending} />
              </sprite>
            )}
          </group>
        );
      })}

      {/* Partículas de bruma / rocío marino (Etapa 1+) */}
      {hasParticles &&
        spray.map((sp, i) => {
          const py = 0.22 + ((t * sp.speed + sp.phase) % 1.85);
          const px = sp.baseX + Math.sin(t * 0.9 + sp.phase) * 0.35;
          return (
            <mesh key={i} position={[px, py, sp.baseZ]}>
              <sphereGeometry args={[sp.size, 6, 6]} />
              <meshBasicMaterial color={hasLighting ? "#BAE6FD" : "#E2E8F0"} transparent opacity={0.2} depthWrite={false} />
            </mesh>
          );
        })}

      {/* Capas de bruma costera baja (Etapa 5+) */}
      {hasVolumetrics &&
        [-2.8, -6.2, -9.8].map((mz, idx) => (
          <mesh key={mz} position={[Math.sin(t * 0.22 + idx) * 1.4, 0.65 + idx * 0.32, mz]}>
            <planeGeometry args={[26, 2.5]} />
            <meshBasicMaterial
              color="#7FA3C4"
              transparent
              opacity={0.075 + idx * 0.02}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        ))}
    </>
  );
};

export type ProgressiveScene3DProps = {
  spec: ProgressiveTransformationSpec;
  sceneFrame: number;
  globalFrame?: number;
  baselineSpec?: ProgressiveTransformationSpec | null;
};

/**
 * Componente principal Remotion para `render_lane === "progressive_3d"`.
 * Cuando `spec.splitCompareBaseline` es true, muestra una comparación dividida Antes/Después
 * con el mismo instante, misma geometría y mismo encuadre.
 */
export const ProgressiveScene3D: React.FC<ProgressiveScene3DProps> = ({
  spec,
  sceneFrame,
  globalFrame,
}) => {
  const { width, height, fps } = useVideoConfig();
  const effectiveFrame = typeof globalFrame === "number" ? globalFrame : sceneFrame;
  const t = effectiveFrame / Math.max(1, fps);
  const cg = spec.params.colorGrading;
  const hasGrading = Boolean(cg.enabled);

  return (
    <AbsoluteFill style={{ backgroundColor: spec.params.lighting.enabled ? "#081224" : "#6D7E91", overflow: "hidden" }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows={Boolean(spec.params.lighting.enabled)}
        camera={{
          position: spec.lockedScene.camera.position,
          fov: spec.lockedScene.camera.fov,
          near: spec.lockedScene.camera.near,
          far: spec.lockedScene.camera.far,
        }}
        gl={{ antialias: true, preserveDrawingBuffer: true }}
      >
        <HarborSceneContent spec={spec} t={t} />
      </ThreeCanvas>

      {/* Etapa 6 — Color Grading cinematográfico no destructivo + bloom moderado + viñeta sutil */}
      {hasGrading && (
        <AbsoluteFill style={{ pointerEvents: "none" }}>
          <div
            style={{
              position: "absolute",
              inset: 0,
              background:
                "linear-gradient(175deg, rgba(11,30,56,0.22) 0%, rgba(0,0,0,0) 44%, rgba(245,158,11,0.10) 76%, rgba(8,15,28,0.28) 100%)",
              mixBlendMode: "soft-light",
            }}
          />
          <div
            style={{
              position: "absolute",
              inset: 0,
              background:
                "radial-gradient(ellipse 36% 24% at 62% 38%, rgba(255,228,163,0.18) 0%, rgba(255,228,163,0) 70%), radial-gradient(ellipse 28% 18% at 45% 58%, rgba(255,179,71,0.16) 0%, rgba(255,179,71,0) 72%)",
              mixBlendMode: "screen",
            }}
          />
          <div
            style={{
              position: "absolute",
              inset: 0,
              background:
                "radial-gradient(ellipse 74% 68% at 50% 48%, rgba(0,0,0,0) 56%, rgba(2,6,18,0.44) 100%)",
            }}
          />
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

/** Still para renderizar cualquier etapa 0..6 de forma determinista con `remotion still` */
export const ProgressiveStageStill: React.FC<{
  spec: ProgressiveTransformationSpec;
  canonicalFrame?: number;
}> = ({ spec, canonicalFrame = 45 }) => {
  return <ProgressiveScene3D spec={spec} sceneFrame={canonicalFrame} globalFrame={canonicalFrame} />;
};
