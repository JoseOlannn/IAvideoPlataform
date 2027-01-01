import React, { useEffect, useMemo } from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import type {
  Card25DCharacterContract,
  Card25DCharacterRole,
  Card25DExpression,
  Card25DHeroPropContract,
  Card25DSceneContract,
  Card25DWorldKind,
} from "../../types/video";

/**
 * IAvideoPlataform v11.1 — Locked Style Pack: `illustrated_25d_cards`.
 *
 * Implementación limpia, modular y 100% determinista (`frame / fps`, cero
 * `requestAnimationFrame` ni CDN externos) inspirada en la técnica auditada en
 * `docs/AUDITORIA_KIT_ILLUSTRATED_25D.md`:
 * - Mundo 3D de caricatura con `MeshToonMaterial` (gradiente 3 tonos) +
 *   contornos de tinta `#241726` por casco invertido (`BackSide`, normales suavizadas).
 * - Personajes de tarjetas 2D pintadas (`CanvasTexture` de alta resolución) con
 *   9 arquetipos, 13 expresiones faciales, lip-sync por visemas (`M/A/E/O`) y
 *   guarda anti-cámara trasera (`clampFrontFacingCamera`).
 *
 * Costo: $0.00 · 100% local.
 */

export const CARD25D_INK = "#241726";
export const CARD25D_INK_COLOR = new THREE.Color(CARD25D_INK);

export const CARD25D_ROLES: Record<
  Card25DCharacterRole,
  {
    skin: string;
    hair: string;
    hairStyle: "part" | "bob" | "bun" | "slick" | "wave" | "kid";
    hat?: "fedora" | "cloche" | "cap" | "boater";
    hatCol?: string;
    hatBand?: string;
    outfit: "suit" | "dress" | "overalls" | "vest" | "labcoat" | "kid";
    main: string;
    second: string;
    accent: string;
    glasses?: boolean;
    mustache?: boolean;
    dots?: string;
    scale: number;
  }
> = {
  inventor: {
    skin: "#f7e4d2", hair: "#5a4638", hairStyle: "part",
    hat: "fedora", hatCol: "#6b5240", hatBand: "#d0532f",
    outfit: "labcoat", main: "#f4ead6", second: "#3d4a66", accent: "#f2b234",
    glasses: true, scale: 1.0,
  },
  scientist: {
    skin: "#f2d6bd", hair: "#3a2a22", hairStyle: "slick",
    outfit: "labcoat", main: "#f4ead6", second: "#2f6f73", accent: "#d0532f",
    glasses: true, mustache: true, scale: 1.02,
  },
  executive: {
    skin: "#dcae8c", hair: "#1e1612", hairStyle: "part",
    hat: "fedora", hatCol: "#4a4a58", hatBand: "#d0532f",
    outfit: "suit", main: "#3d4a66", second: "#f4ead6", accent: "#d0532f",
    mustache: true, scale: 1.04,
  },
  woman: {
    skin: "#f8e6d6", hair: "#7a3b22", hairStyle: "bob",
    hat: "cloche", hatCol: "#2f6f73", hatBand: "#f2e3c0",
    outfit: "dress", main: "#d0532f", second: "#f4ead6", accent: "#7a2f1c",
    dots: "#f2e3c0", scale: 0.96,
  },
  man: {
    skin: "#f2d6bd", hair: "#2a1f1a", hairStyle: "part",
    hat: "cap", hatCol: "#5a5866",
    outfit: "overalls", main: "#ece0c6", second: "#4f7fa0", accent: "#f2b234",
    mustache: true, scale: 1.02,
  },
  grandma: {
    skin: "#f8e9dc", hair: "#dedbe4", hairStyle: "bun",
    outfit: "dress", main: "#8f6aa8", second: "#f7f0e2", accent: "#f2b234",
    glasses: true, scale: 0.92,
  },
  youngman: {
    skin: "#f0d2b6", hair: "#2a1f1a", hairStyle: "slick",
    hat: "boater", hatCol: "#e8c878", hatBand: "#d0532f",
    outfit: "vest", main: "#f2b234", second: "#f4ead6", accent: "#2f6f73",
    scale: 0.98,
  },
  youngwoman: {
    skin: "#fbeadb", hair: "#e0a040", hairStyle: "wave",
    outfit: "dress", main: "#3f9a8c", second: "#f4ead6", accent: "#2f6f73",
    dots: "#bfe3d8", scale: 0.96,
  },
  kid: {
    skin: "#f8e6d6", hair: "#7a4a2a", hairStyle: "kid",
    hat: "cap", hatCol: "#2f6f73",
    outfit: "kid", main: "#f2b234", second: "#4a6a9a", accent: "#7a3b22",
    scale: 0.68,
  },
};

export const CARD25D_EXPRESSIONS: Record<
  Card25DExpression,
  { e: string; b: string; m: string }
> = {
  neutral: { e: "dot", b: "flat", m: "line" },
  happy: { e: "happy", b: "up", m: "grin" },
  fake: { e: "wide", b: "high", m: "teeth" },
  sad: { e: "dot", b: "worried", m: "frown" },
  smirk: { e: "half", b: "smirk", m: "smirk" },
  worried: { e: "wide", b: "worried", m: "wavy" },
  surprised: { e: "wide", b: "high", m: "o" },
  closed: { e: "closed", b: "flat", m: "smile" },
  wink: { e: "wink", b: "smirk", m: "smirk" },
  angry: { e: "dot", b: "angry", m: "grit" },
  smug: { e: "half", b: "flat", m: "smile" },
  tired: { e: "tired", b: "worried", m: "pant" },
  proud: { e: "happy", b: "up", m: "smile" },
};

/** Guarda anti-cámara trasera: evita que la cámara cruce detrás de tarjetas pintadas (+Z) */
export function clampFrontFacingCamera(
  pos: [number, number, number],
  look: [number, number, number],
  characters: Array<{ x: number; z: number }>
): { pos: [number, number, number]; look: [number, number, number] } {
  const maxCharZ = characters.length > 0 ? Math.max(...characters.map((c) => c.z)) : 0;
  const meanX = characters.length > 0 ? characters.reduce((a, c) => a + c.x, 0) / characters.length : 0;
  const safeZ = Math.max(pos[2], maxCharZ + 1.55);
  const dz = Math.max(0.8, safeZ - Math.max(look[2], maxCharZ - 0.5));
  const maxDX = Math.tan((30 * Math.PI) / 180) * dz;
  const clampedX = Math.max(meanX - maxDX, Math.min(meanX + maxDX, pos[0]));
  return {
    pos: [clampedX, Math.max(0.65, pos[1]), safeZ],
    look: [look[0], look[1], Math.min(look[2], safeZ - 1.2)],
  };
}

function classifyViseme(word: string | null | undefined, progress: number): "M" | "A" | "E" | "O" {
  if (!word) return "M";
  const clean = word.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  if (!clean) return "M";
  const ch = clean[Math.min(clean.length - 1, Math.floor(Math.max(0, Math.min(0.99, progress)) * clean.length))];
  if ("ao".includes(ch)) return ch === "o" ? "O" : "A";
  if ("eiu".includes(ch)) return ch === "u" ? "O" : "E";
  return "M";
}

function makeToonGradient(): THREE.DataTexture {
  const data = new Uint8Array([178, 178, 178, 255, 228, 228, 228, 255, 255, 255, 255, 255]);
  const grad = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  grad.minFilter = THREE.NearestFilter;
  grad.magFilter = THREE.NearestFilter;
  grad.needsUpdate = true;
  return grad;
}

function buildSmoothOutlineGeometry(src: THREE.BufferGeometry): THREE.BufferGeometry {
  const geo = src.clone();
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  if (!pos || !norm) return geo;
  const accum = new Map<string, THREE.Vector3>();
  const key = (i: number) => `${Math.round(pos.getX(i) * 1e4)},${Math.round(pos.getY(i) * 1e4)},${Math.round(pos.getZ(i) * 1e4)}`;
  for (let i = 0; i < pos.count; i += 1) {
    const k = key(i);
    let v = accum.get(k);
    if (!v) {
      v = new THREE.Vector3();
      accum.set(k, v);
    }
    v.x += norm.getX(i);
    v.y += norm.getY(i);
    v.z += norm.getZ(i);
  }
  const smooth = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i += 1) {
    const v = (accum.get(key(i)) || new THREE.Vector3(0, 1, 0)).clone().normalize();
    smooth[i * 3] = v.x;
    smooth[i * 3 + 1] = v.y;
    smooth[i * 3 + 2] = v.z;
  }
  geo.setAttribute("aSmoothNormal", new THREE.BufferAttribute(smooth, 3));
  return geo;
}

const InkedBox: React.FC<{
  size: [number, number, number];
  position?: [number, number, number];
  rotation?: [number, number, number];
  color: string;
  map?: THREE.Texture | null;
  outlineWidth?: number;
  toonGrad: THREE.DataTexture;
  castShadow?: boolean;
  receiveShadow?: boolean;
}> = ({
  size,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  color,
  map = null,
  outlineWidth = 0.012,
  toonGrad,
  castShadow = true,
  receiveShadow = true,
}) => {
  const { boxGeo, hullGeo, hullMat } = useMemo(() => {
    const bg = new THREE.BoxGeometry(size[0], size[1], size[2]);
    const hg = buildSmoothOutlineGeometry(bg);
    const hm = new THREE.ShaderMaterial({
      uniforms: { uWidth: { value: outlineWidth }, uColor: { value: CARD25D_INK_COLOR } },
      vertexShader: `
        attribute vec3 aSmoothNormal;
        uniform float uWidth;
        void main() {
          vec3 d = position + aSmoothNormal * uWidth;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(d, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        void main() { gl_FragColor = vec4(uColor, 1.0); }
      `,
      side: THREE.BackSide,
    });
    return { boxGeo: bg, hullGeo: hg, hullMat: hm };
  }, [size[0], size[1], size[2], outlineWidth]);

  useEffect(() => () => {
    boxGeo.dispose();
    hullGeo.dispose();
    hullMat.dispose();
  }, [boxGeo, hullGeo, hullMat]);

  return (
    <group position={position} rotation={rotation}>
      <mesh geometry={boxGeo} castShadow={castShadow} receiveShadow={receiveShadow}>
        <meshToonMaterial color={map ? "#FFFFFF" : color} map={map ?? undefined} gradientMap={toonGrad} />
      </mesh>
      <mesh geometry={hullGeo} material={hullMat} />
    </group>
  );
};

function makeCheckerFloorTex(colA = "#f4ead6", colB = "#2f8a82"): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");
  if (ctx) {
    const cells = 4;
    const s = 512 / cells;
    for (let r = 0; r < cells; r += 1) {
      for (let col = 0; col < cells; col += 1) {
        ctx.fillStyle = (r + col) % 2 === 0 ? colA : colB;
        ctx.fillRect(col * s, r * s, s, s);
        ctx.strokeStyle = "rgba(36,23,38,0.22)";
        ctx.lineWidth = 4;
        ctx.strokeRect(col * s, r * s, s, s);
      }
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(5, 5);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeStripedWallTex(base = "#d69b3a", stripe = "#c28629"): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  if (ctx) {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = stripe;
    for (let x = 0; x < 256; x += 32) ctx.fillRect(x, 0, 14, 256);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(4, 2);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeSignTex(lines: string[], bg = "#234a3c", fg = "#f4ead6", border = "#f2b234"): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = 640;
  c.height = 220;
  const ctx = c.getContext("2d");
  if (ctx) {
    ctx.fillStyle = CARD25D_INK;
    ctx.fillRect(0, 0, 640, 220);
    ctx.fillStyle = bg;
    ctx.fillRect(10, 10, 620, 200);
    ctx.strokeStyle = border;
    ctx.lineWidth = 8;
    ctx.strokeRect(22, 22, 596, 176);
    ctx.fillStyle = fg;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const list = lines.length > 0 ? lines : ["ESTUDIO 1974"];
    if (list.length === 1) {
      ctx.font = "900 58px 'Arial Black', 'Segoe UI', sans-serif";
      ctx.fillText(list[0], 320, 112);
    } else {
      ctx.font = "900 50px 'Arial Black', 'Segoe UI', sans-serif";
      ctx.fillText(list[0], 320, 82);
      ctx.font = "700 32px 'Segoe UI', sans-serif";
      ctx.fillStyle = border;
      ctx.fillText(list[1], 320, 146);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Genera la tarjeta pintada 2D de alta resolución del cuerpo + rostro + expresión + visema */
function makeCharacterCardTexture(
  role: Card25DCharacterRole,
  expr: Card25DExpression,
  viseme: "M" | "A" | "E" | "O",
  blink: boolean,
  pose: string
): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const L = CARD25D_ROLES[role] || CARD25D_ROLES.inventor;
  const ex = CARD25D_EXPRESSIONS[expr] || CARD25D_EXPRESSIONS.neutral;
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 768;
  const g = c.getContext("2d");
  if (!g) return null;
  g.lineJoin = "round";
  g.lineCap = "round";

  const drawInk = (lw = 14) => {
    g.lineWidth = lw;
    g.strokeStyle = CARD25D_INK;
    g.stroke();
  };

  // Piernas (detrás del torso)
  const legSpread = pose === "walk" ? 28 : 0;
  g.strokeStyle = CARD25D_INK;
  g.lineWidth = 24;
  g.beginPath();
  g.moveTo(212, 470);
  g.lineTo(208 - legSpread, 690);
  g.moveTo(300, 470);
  g.lineTo(304 + legSpread, 690);
  g.stroke();

  // Zapatos redondeados
  g.fillStyle = "#2a1d1a";
  for (const sx of [212 - legSpread, 308 + legSpread]) {
    g.beginPath();
    g.ellipse(sx + 10, 696, 36, 18, 0, 0, Math.PI * 2);
    g.fill();
    drawInk(9);
  }

  // Torso (traje/vestido/bata) con cel-shade `#cfc3d6`
  g.beginPath();
  if (L.outfit === "dress") {
    g.moveTo(192, 302);
    g.lineTo(320, 302);
    g.lineTo(366, 535);
    g.quadraticCurveTo(256, 558, 146, 535);
    g.closePath();
  } else {
    g.roundRect(172, 298, 168, 224, 52);
  }
  g.fillStyle = L.main;
  g.fill();
  g.save();
  g.clip();
  // Banda de cel-shading lateral
  g.fillStyle = "rgba(36,23,38,0.14)";
  g.fillRect(140, 290, 74, 280);
  if (L.dots) {
    g.fillStyle = L.dots;
    for (let y = 335; y < 530; y += 38) {
      for (let x = 165; x < 355; x += 38) {
        g.beginPath();
        g.arc(x + ((y / 38) % 2) * 16, y, 7, 0, Math.PI * 2);
        g.fill();
      }
    }
  }
  if (L.outfit === "labcoat" || L.outfit === "suit") {
    // Camisa + corbata o solapa
    g.fillStyle = L.second;
    g.beginPath();
    g.moveTo(222, 298);
    g.lineTo(290, 298);
    g.lineTo(256, 405);
    g.closePath();
    g.fill();
    g.fillStyle = L.accent;
    g.beginPath();
    g.moveTo(248, 326);
    g.lineTo(264, 326);
    g.lineTo(268, 412);
    g.lineTo(256, 430);
    g.lineTo(244, 412);
    g.closePath();
    g.fill();
    // Línea de botones
    g.strokeStyle = CARD25D_INK;
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(256, 405);
    g.lineTo(256, 520);
    g.stroke();
  }
  g.restore();
  drawInk(14);

  // Brazos articulados con pose
  const armLift = pose === "point" ? -115 : pose === "hold_prop" ? -42 : pose === "walk" ? 20 : 0;
  g.strokeStyle = CARD25D_INK;
  g.lineWidth = 22;
  g.beginPath();
  g.moveTo(176, 336);
  g.quadraticCurveTo(132, 410, 148, 472);
  g.moveTo(336, 336);
  g.quadraticCurveTo(388, 392 + armLift * 0.4, 408, 444 + armLift);
  g.stroke();
  g.fillStyle = L.skin;
  for (const [hx, hy] of [[148, 472], [408, 444 + armLift]]) {
    g.beginPath();
    g.arc(hx, hy, 22, 0, Math.PI * 2);
    g.fill();
    drawInk(9);
  }

  // Cabeza grande expresiva (estilo exacto de las referencias)
  g.beginPath();
  g.ellipse(256, 206, 118, 108, 0, 0, Math.PI * 2);
  g.fillStyle = L.skin;
  g.fill();
  drawInk(14);

  // Rubor suave
  g.fillStyle = "rgba(232,110,100,0.28)";
  g.beginPath();
  g.ellipse(196, 232, 20, 11, 0, 0, Math.PI * 2);
  g.ellipse(316, 232, 20, 11, 0, 0, Math.PI * 2);
  g.fill();

  // Cabello
  g.fillStyle = L.hair;
  g.beginPath();
  g.ellipse(256, 146, 114, 62, 0, Math.PI, Math.PI * 2);
  g.quadraticCurveTo(340, 165, 366, 198);
  g.quadraticCurveTo(322, 134, 256, 136);
  g.quadraticCurveTo(190, 134, 146, 198);
  g.closePath();
  g.fill();
  drawInk(11);

  // Sombrero característico
  if (L.hat === "fedora" || L.hat === "boater") {
    g.fillStyle = L.hatCol || "#6b5240";
    g.beginPath();
    g.ellipse(256, 126, 148, 28, 0, 0, Math.PI * 2);
    g.fill();
    drawInk(11);
    g.beginPath();
    g.roundRect(178, 56, 156, 72, 24);
    g.fill();
    drawInk(11);
    g.fillStyle = L.hatBand || "#d0532f";
    g.fillRect(184, 102, 144, 18);
  } else if (L.hat === "cloche" || L.hat === "cap") {
    g.fillStyle = L.hatCol || "#2f6f73";
    g.beginPath();
    g.ellipse(256, 118, 124, 52, 0, Math.PI, Math.PI * 2);
    g.closePath();
    g.fill();
    drawInk(11);
    g.fillStyle = L.hatBand || "#f2b234";
    g.fillRect(138, 104, 236, 18);
    g.strokeStyle = CARD25D_INK;
    g.lineWidth = 8;
    g.strokeRect(138, 104, 236, 18);
  }

  // Ojos (13 expresiones + parpadeo)
  const ek = blink ? "blink" : ex.e;
  for (const s of [-1, 1]) {
    const exX = 256 + s * 46;
    const exY = 200;
    const kk = ek === "wink" ? (s > 0 ? "happy" : "dot") : ek;
    g.beginPath();
    if (kk === "dot") {
      g.ellipse(exX, exY, 13, 19, 0, 0, Math.PI * 2);
      g.fillStyle = CARD25D_INK;
      g.fill();
      g.beginPath();
      g.arc(exX - 4, exY - 6, 4.5, 0, Math.PI * 2);
      g.fillStyle = "#FFFFFF";
      g.fill();
    } else if (kk === "wide") {
      g.ellipse(exX, exY, 24, 26, 0, 0, Math.PI * 2);
      g.fillStyle = "#FFFFFF";
      g.fill();
      drawInk(7);
      g.beginPath();
      g.arc(exX, exY + 2, 9, 0, Math.PI * 2);
      g.fillStyle = CARD25D_INK;
      g.fill();
    } else if (kk === "happy") {
      g.arc(exX, exY + 8, 18, Math.PI * 1.1, Math.PI * 1.9);
      drawInk(9);
    } else if (kk === "closed" || kk === "blink") {
      g.arc(exX, exY - 6, 16, Math.PI * 0.15, Math.PI * 0.85);
      drawInk(8);
    } else {
      g.ellipse(exX, exY, 15, 18, 0, 0, Math.PI);
      g.closePath();
      g.fillStyle = CARD25D_INK;
      g.fill();
      g.beginPath();
      g.moveTo(exX - 20, exY);
      g.lineTo(exX + 20, exY);
      drawInk(8);
    }
  }

  // Lentes persistentes (no parpadean nunca)
  if (L.glasses) {
    g.strokeStyle = CARD25D_INK;
    g.lineWidth = 8;
    for (const s of [-1, 1]) {
      g.beginPath();
      g.arc(256 + s * 46, 200, 31, 0, Math.PI * 2);
      g.fillStyle = "rgba(255,255,255,0.16)";
      g.fill();
      g.stroke();
    }
    g.beginPath();
    g.moveTo(241, 198);
    g.lineTo(271, 198);
    g.stroke();
  }

  // Cejas expresivas
  g.strokeStyle = CARD25D_INK;
  g.lineWidth = 11;
  for (const s of [-1, 1]) {
    const ix = 256 + s * 22;
    const ox = 256 + s * 68;
    g.beginPath();
    if (ex.b === "angry") {
      g.moveTo(ix, 174);
      g.lineTo(ox, 152);
    } else if (ex.b === "worried") {
      g.moveTo(ix, 152);
      g.lineTo(ox, 174);
    } else if (ex.b === "high") {
      g.moveTo(ix, 150);
      g.quadraticCurveTo((ix + ox) / 2, 134, ox, 150);
    } else if (ex.b === "up") {
      g.moveTo(ix, 162);
      g.quadraticCurveTo((ix + ox) / 2, 144, ox, 160);
    } else if (ex.b === "smirk" && s > 0) {
      g.moveTo(ix, 154);
      g.lineTo(ox, 162);
    } else {
      g.moveTo(ix, 164);
      g.lineTo(ox, 164);
    }
    g.stroke();
  }

  // Bigote si aplica
  if (L.mustache) {
    g.fillStyle = L.hair;
    g.beginPath();
    g.ellipse(238, 244, 24, 11, -0.2, 0, Math.PI * 2);
    g.ellipse(274, 244, 24, 11, 0.2, 0, Math.PI * 2);
    g.fill();
    drawInk(6);
  }

  // Boca con lip-sync exacto (`M`, `A`, `E`, `O`)
  g.beginPath();
  if (viseme === "A" || ex.m === "grin") {
    g.ellipse(256, 260, 26, 22, 0, 0, Math.PI * 2);
    g.fillStyle = "#6a1e2a";
    g.fill();
    g.fillStyle = "#FFFFFF";
    g.fillRect(236, 242, 40, 12);
    drawInk(7);
  } else if (viseme === "O" || ex.m === "o") {
    g.ellipse(256, 262, 15, 20, 0, 0, Math.PI * 2);
    g.fillStyle = "#6a1e2a";
    g.fill();
    drawInk(7);
  } else if (viseme === "E" || ex.m === "teeth" || ex.m === "grit") {
    g.roundRect(226, 248, 60, 24, 8);
    g.fillStyle = "#FFFFFF";
    g.fill();
    drawInk(7);
  } else if (ex.m === "frown") {
    g.arc(256, 276, 24, Math.PI * 1.15, Math.PI * 1.85);
    drawInk(9);
  } else if (ex.m === "smile") {
    g.arc(256, 250, 26, Math.PI * 0.12, Math.PI * 0.88);
    drawInk(9);
  } else if (ex.m === "smirk") {
    g.moveTo(234, 262);
    g.quadraticCurveTo(260, 268, 282, 248);
    drawInk(9);
  } else if (ex.m === "wavy") {
    g.moveTo(226, 260);
    g.quadraticCurveTo(240, 248, 256, 260);
    g.quadraticCurveTo(272, 272, 286, 260);
    drawInk(8);
  } else {
    g.moveTo(236, 260);
    g.lineTo(276, 260);
    drawInk(9);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

const CardCharacter25D: React.FC<{
  ch: Card25DCharacterContract;
  t: number;
  isSpeaking: boolean;
  activeWord?: string | null;
  wordProgress: number;
}> = ({ ch, t, isSpeaking, activeWord, wordProgress }) => {
  const roleMeta = CARD25D_ROLES[ch.role] || CARD25D_ROLES.inventor;
  const blink = Math.sin(t * 1.9 + ch.x * 2.1) > 0.965;
  const viseme = isSpeaking && ch.speaking !== false ? classifyViseme(activeWord, wordProgress) : "M";
  const bob = ch.pose === "walk" ? Math.abs(Math.sin(t * 6.5)) * 0.04 : Math.sin(t * 2.4 + ch.x) * 0.015;
  const dir = ch.dir ?? 1;

  const tex = useMemo(
    () => makeCharacterCardTexture(ch.role, ch.expression, viseme, blink, ch.pose || "stand"),
    [ch.role, ch.expression, viseme, blink, ch.pose]
  );
  useEffect(() => () => tex?.dispose(), [tex]);

  return (
    <group position={[ch.x, (ch.y ?? 0) + bob, ch.z]} scale={[roleMeta.scale * dir, roleMeta.scale, 1]}>
      <mesh position={[0, 1.08, 0]} castShadow>
        <planeGeometry args={[1.42, 2.14]} />
        <meshBasicMaterial map={tex ?? undefined} alphaTest={0.4} side={THREE.FrontSide} />
      </mesh>
      {/* Sombra de contacto en suelo */}
      <mesh position={[0, 0.01, -0.02]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.38, 16]} />
        <meshBasicMaterial color={CARD25D_INK} transparent opacity={0.22} depthWrite={false} />
      </mesh>
      {ch.sweat && (
        <mesh position={[-0.28, 1.72 - ((t * 0.35) % 0.16), 0.04]}>
          <coneGeometry args={[0.045, 0.12, 8]} />
          <meshBasicMaterial color="#9fd8f0" />
        </mesh>
      )}
    </group>
  );
};

/** Props protagonistas detallados (con contornos `#241726`) */
const CardHeroProp3D: React.FC<{
  prop: Card25DHeroPropContract;
  t: number;
  toonGrad: THREE.DataTexture;
}> = ({ prop, t, toonGrad }) => {
  const sc = prop.scale ?? 1;
  const hover = Math.sin(t * 2.4) * 0.025;
  const basePos: [number, number, number] = [prop.x, (prop.y ?? 0.92) + hover, prop.z];

  if (prop.kind === "sticky_note_pad") {
    return (
      <group position={basePos} scale={[sc, sc, sc]} rotation={[0.16, -0.22 + Math.sin(t * 1.1) * 0.06, 0]}>
        {/* Bloque grueso amarillo canario */}
        <InkedBox size={[0.68, 0.24, 0.68]} color="#f6d84b" toonGrad={toonGrad} outlineWidth={0.014} />
        {/* Hoja superior despegándose ligeramente */}
        <InkedBox
          size={[0.68, 0.028, 0.68]}
          position={[0.02, 0.145, 0.04]}
          rotation={[0.24 + Math.sin(t * 2.5) * 0.05, 0, -0.06]}
          color="#fff07a"
          toonGrad={toonGrad}
          outlineWidth={0.01}
        />
        {/* Líneas escritas */}
        <mesh position={[0.02, 0.168, 0.04]} rotation={[-Math.PI / 2 + 0.24, 0, -0.06]}>
          <planeGeometry args={[0.48, 0.05]} />
          <meshBasicMaterial color={CARD25D_INK} />
        </mesh>
      </group>
    );
  }

  if (prop.kind === "glue_beaker") {
    return (
      <group position={basePos} scale={[sc, sc, sc]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.28, 0.31, 0.72, 18]} />
          <meshToonMaterial color="#d8f0f6" transparent opacity={0.78} gradientMap={toonGrad} />
        </mesh>
        <mesh position={[0, -0.14, 0]}>
          <cylinderGeometry args={[0.25, 0.27, 0.38, 18]} />
          <meshToonMaterial color="#f2b234" gradientMap={toonGrad} />
        </mesh>
        <InkedBox size={[0.64, 0.05, 0.64]} position={[0, -0.37, 0]} color="#8b4e29" toonGrad={toonGrad} outlineWidth={0.01} />
      </group>
    );
  }

  if (prop.kind === "choir_book") {
    return (
      <group position={basePos} scale={[sc, sc, sc]} rotation={[0.35, -0.15, 0]}>
        <InkedBox size={[0.92, 0.12, 0.68]} color="#6b3423" toonGrad={toonGrad} outlineWidth={0.012} />
        <InkedBox size={[0.84, 0.08, 0.6]} position={[0, 0.08, 0]} color="#f4ead6" toonGrad={toonGrad} outlineWidth={0.008} />
        {/* Separadores amarillos sobresaliendo */}
        {[-0.22, 0.05, 0.26].map((bx, i) => (
          <InkedBox
            key={bx}
            size={[0.16, 0.02, 0.24]}
            position={[bx, 0.13 + i * 0.01, 0.28]}
            rotation={[0, (i - 1) * 0.12, 0]}
            color="#f6d84b"
            toonGrad={toonGrad}
            outlineWidth={0.008}
          />
        ))}
      </group>
    );
  }

  if (prop.kind === "fresnel_lens") {
    return (
      <group position={basePos} scale={[sc, sc, sc]} rotation={[0.06, Math.sin(t * 0.9) * 0.28, 0]}>
        {/* Pedestal de madera y bronce */}
        <InkedBox size={[0.58, 0.14, 0.58]} position={[0, -0.38, 0]} color="#6b3423" toonGrad={toonGrad} outlineWidth={0.012} />
        <mesh position={[0, -0.22, 0]} castShadow>
          <cylinderGeometry args={[0.14, 0.22, 0.22, 16]} />
          <meshToonMaterial color="#c88d2c" gradientMap={toonGrad} />
        </mesh>
        {/* Núcleo luminoso cálido */}
        <mesh position={[0, 0.14, 0]}>
          <sphereGeometry args={[0.15, 16, 16]} />
          <meshBasicMaterial color="#fff3b0" />
        </mesh>
        {/* 3 anillos concéntricos escalonados Fresnel */}
        {[0.24, 0.34, 0.44].map((r, i) => (
          <mesh key={r} position={[0, 0.14, 0.08 - i * 0.035]}>
            <torusGeometry args={[r, 0.032, 10, 24]} />
            <meshToonMaterial color={i % 2 === 0 ? "#8ce0f5" : "#d8f3ff"} gradientMap={toonGrad} />
          </mesh>
        ))}
        {/* Contorno circular exterior en latón */}
        <mesh position={[0, 0.14, 0]}>
          <torusGeometry args={[0.5, 0.038, 10, 28]} />
          <meshToonMaterial color="#c88d2c" gradientMap={toonGrad} />
        </mesh>
        {/* Haz dorado sutil hacia delante */}
        <mesh position={[0, 0.14, 0.56]} rotation={[Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.42, 0.95, 20, 1, true]} />
          <meshBasicMaterial color="#ffe58f" transparent opacity={0.22} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
      </group>
    );
  }

  // rejection_stamp / fallback
  return (
    <group position={basePos} scale={[sc, sc, sc]} rotation={[0, 0.18, Math.sin(t * 2) * 0.04]}>
      <InkedBox size={[0.72, 0.18, 0.44]} position={[0, -0.05, 0]} color="#d0532f" toonGrad={toonGrad} outlineWidth={0.012} />
      <InkedBox size={[0.24, 0.46, 0.24]} position={[0, 0.26, 0]} color="#8b4e29" toonGrad={toonGrad} outlineWidth={0.01} />
    </group>
  );
};

/** Escenario 3D Toon cálido con tinta `#241726` coherente con las 5 referencias y 3 interiores marítimos/ópticos distintos */
const CardWorld3D: React.FC<{
  worldKind: Card25DWorldKind;
  signLines?: string[];
  toonGrad: THREE.DataTexture;
}> = ({ worldKind, signLines, toonGrad }) => {
  const isBoardroom = worldKind === "boardroom_1977";
  const isChoir = worldKind === "church_choir_hall";
  const isLantern = worldKind === "lighthouse_lantern_room";
  const isOptical = worldKind === "optical_workshop_1822";
  const isChartroom = worldKind === "harbor_chartroom";

  const floorColA = isLantern
    ? "#364d63"
    : isOptical
      ? "#c98b5b"
      : isChartroom
        ? "#5b3b24"
        : isChoir
          ? "#d8b482"
          : isBoardroom
            ? "#b78b56"
            : "#f4ead6";
  const floorColB = isLantern
    ? "#223447"
    : isOptical
      ? "#9e663d"
      : isChartroom
        ? "#3d2617"
        : isChoir
          ? "#9e7444"
          : isBoardroom
            ? "#8d6238"
            : "#2f8a82";
  const wallBase = isLantern
    ? "#1d3557"
    : isOptical
      ? "#e0be8d"
      : isChartroom
        ? "#2a4759"
        : isChoir
          ? "#f2d6a2"
          : isBoardroom
            ? "#8f613b"
            : "#d69b3a";
  const wallStripe = isLantern
    ? "#142742"
    : isOptical
      ? "#cfa974"
      : isChartroom
        ? "#1f3545"
        : isChoir
          ? "#e3c388"
          : isBoardroom
            ? "#754c2c"
            : "#c28629";

  const floorTex = useMemo(() => makeCheckerFloorTex(floorColA, floorColB), [floorColA, floorColB]);
  const wallTex = useMemo(() => makeStripedWallTex(wallBase, wallStripe), [wallBase, wallStripe]);
  const signTex = useMemo(
    () =>
      makeSignTex(
        signLines && signLines.length > 0
          ? signLines
          : isLantern
            ? ["FARO 1822", "LINTERNA"]
            : isOptical
              ? ["TALLER 1822", "ÓPTICA"]
              : isChartroom
                ? ["RUTA 40 KM", "NAVEGACIÓN"]
                : isBoardroom
                  ? ["COMITÉ", "5 AÑOS"]
                  : isChoir
                    ? ["DOMINGO", "CORO"]
                    : ["LABORATORIO", "1974"],
        isLantern ? "#13293d" : isChartroom ? "#1b3a4b" : isOptical ? "#5c3d22" : isChoir ? "#5b3b24" : "#234a3c"
      ),
    [signLines, isLantern, isOptical, isChartroom, isBoardroom, isChoir]
  );

  useEffect(() => () => {
    floorTex?.dispose();
    wallTex?.dispose();
    signTex?.dispose();
  }, [floorTex, wallTex, signTex]);

  const bgHex = isLantern ? "#0b192c" : isChartroom ? "#132638" : isOptical ? "#ebd2ab" : "#f2d6a2";

  return (
    <group>
      <color attach="background" args={[bgHex]} />
      <hemisphereLight
        args={[isLantern || isChartroom ? "#d8ecff" : "#fff2d6", isLantern ? "#1e3a5f" : "#7a5236", isLantern ? 1.05 : 1.15]}
      />
      <directionalLight
        position={[4.5, 8.5, 6.2]}
        color={isLantern ? "#ffe8a3" : "#ffe4b5"}
        intensity={1.75}
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <directionalLight
        position={[-4.2, 4.0, 3.0]}
        color={isLantern || isChartroom ? "#9ed8ff" : "#fff0d2"}
        intensity={isLantern || isChartroom ? 0.72 : 0.55}
      />

      {/* Piso tablero / tablones según escenario */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[18, 14]} />
        <meshToonMaterial map={floorTex ?? undefined} gradientMap={toonGrad} />
      </mesh>

      {/* Pared trasera y zócalo */}
      <InkedBox size={[18, 6.4, 0.3]} position={[0, 3.2, -3.2]} color={wallBase} map={wallTex} toonGrad={toonGrad} outlineWidth={0.01} />
      <InkedBox
        size={[18, isChartroom ? 1.55 : 1.15, 0.38]}
        position={[0, isChartroom ? 0.77 : 0.57, -3.12]}
        color={isLantern ? "#0f2238" : isChartroom ? "#4d2c19" : "#6f3f22"}
        toonGrad={toonGrad}
        outlineWidth={0.01}
      />

      {/* Arquitectura distintiva según el escenario */}
      {isLantern ? (
        <>
          {/* Costillas metálicas remachadas de la torre */}
          {[-2.5, -1.25, 1.25, 2.5].map((rx) => (
            <InkedBox key={rx} size={[0.16, 6.0, 0.16]} position={[rx, 3.0, -3.0]} color="#456585" toonGrad={toonGrad} outlineWidth={0.01} />
          ))}
          {/* Dos ojos de buey circulares de latón con vista al mar nocturno y haz */}
          {[-1.2, 1.2].map((ox, i) => (
            <group key={ox} position={[ox, 2.28, -2.97]}>
              <mesh>
                <torusGeometry args={[0.68, 0.11, 10, 28]} />
                <meshToonMaterial color="#c99536" gradientMap={toonGrad} />
              </mesh>
              <mesh position={[0, 0, -0.02]}>
                <circleGeometry args={[0.62, 24]} />
                <meshBasicMaterial color="#071830" />
              </mesh>
              <mesh position={[0, -0.22, -0.01]}>
                <planeGeometry args={[1.1, 0.34]} />
                <meshBasicMaterial color="#124570" />
              </mesh>
              <mesh position={[i === 0 ? -0.18 : 0.18, 0.24, 0.0]}>
                <circleGeometry args={[0.055, 10]} />
                <meshBasicMaterial color="#fff3b0" />
              </mesh>
              <mesh position={[0, 0.06, 0.01]} rotation={[0, 0, i === 0 ? -0.35 : 0.35]}>
                <planeGeometry args={[1.12, 0.18]} />
                <meshBasicMaterial color="#fde68a" transparent opacity={0.34} />
              </mesh>
            </group>
          ))}
          {/* Barandilla oscura de la pasarela */}
          <InkedBox size={[5.8, 0.08, 0.08]} position={[0, 1.48, -2.75]} color="#101d2d" toonGrad={toonGrad} outlineWidth={0.008} />
        </>
      ) : isOptical ? (
        <>
          {/* Vigas de madera vertical del taller de 1822 */}
          {[-2.4, -0.9, 0.9, 2.4].map((vx) => (
            <InkedBox key={vx} size={[0.18, 6.2, 0.2]} position={[vx, 3.1, -3.02]} color="#5c3820" toonGrad={toonGrad} outlineWidth={0.01} />
          ))}
          {/* Pizarra óptica con diagrama de anillos Fresnel a la izquierda */}
          <group position={[-1.45, 2.34, -2.97]}>
            <InkedBox size={[1.7, 1.48, 0.12]} color="#5c3820" toonGrad={toonGrad} outlineWidth={0.01} />
            <mesh position={[0, 0, 0.07]}>
              <planeGeometry args={[1.5, 1.28]} />
              <meshBasicMaterial color="#1f4139" />
            </mesh>
            {[0.18, 0.32, 0.46].map((r) => (
              <mesh key={r} position={[-0.2, 0, 0.08]}>
                <torusGeometry args={[r, 0.022, 8, 24]} />
                <meshBasicMaterial color="#f5e6c4" />
              </mesh>
            ))}
            {[0.16, 0, -0.16].map((ry) => (
              <mesh key={ry} position={[0.38, ry, 0.08]}>
                <planeGeometry args={[0.52, 0.032]} />
                <meshBasicMaterial color="#fde047" />
              </mesh>
            ))}
          </group>
          {/* Ventanal alto francés a la derecha */}
          <group position={[1.35, 2.34, -2.97]}>
            <InkedBox size={[1.65, 1.56, 0.14]} color="#6c4526" toonGrad={toonGrad} outlineWidth={0.01} />
            <mesh position={[0, 0, 0.08]}>
              <planeGeometry args={[1.42, 1.34]} />
              <meshBasicMaterial color="#fce1b6" />
            </mesh>
            <InkedBox size={[0.09, 1.42, 0.16]} position={[0, 0, 0.06]} color="#6c4526" toonGrad={toonGrad} outlineWidth={0.008} />
            <InkedBox size={[1.48, 0.09, 0.16]} position={[0, 0.12, 0.06]} color="#6c4526" toonGrad={toonGrad} outlineWidth={0.008} />
          </group>
        </>
      ) : isChartroom ? (
        <>
          {/* Ventanal panorámico naval al horizonte tormentoso con faro lejano */}
          <group position={[0.0, 2.34, -2.97]}>
            <InkedBox size={[4.2, 1.58, 0.16]} color="#54331d" toonGrad={toonGrad} outlineWidth={0.012} />
            <mesh position={[0, 0.16, 0.09]}>
              <planeGeometry args={[3.9, 1.05]} />
              <meshBasicMaterial color="#10253f" />
            </mesh>
            <mesh position={[0, -0.4, 0.09]}>
              <planeGeometry args={[3.9, 0.56]} />
              <meshBasicMaterial color="#1d5b7f" />
            </mesh>
            {/* Faro lejano con luz dorada en el horizonte */}
            <mesh position={[1.25, -0.02, 0.1]}>
              <planeGeometry args={[0.18, 0.62]} />
              <meshBasicMaterial color="#e2e8f0" />
            </mesh>
            <mesh position={[1.25, 0.02, 0.11]}>
              <planeGeometry args={[0.19, 0.16]} />
              <meshBasicMaterial color="#dc2626" />
            </mesh>
            <mesh position={[1.25, 0.34, 0.11]}>
              <circleGeometry args={[0.09, 12]} />
              <meshBasicMaterial color="#fde047" />
            </mesh>
            <mesh position={[0.35, 0.34, 0.1]} rotation={[0, 0, -0.06]}>
              <planeGeometry args={[1.9, 0.16]} />
              <meshBasicMaterial color="#fde68a" transparent opacity={0.32} />
            </mesh>
            {[-1.3, 0, 1.3].map((mx) => (
              <InkedBox key={mx} size={[0.09, 1.48, 0.18]} position={[mx, 0, 0.06]} color="#54331d" toonGrad={toonGrad} outlineWidth={0.008} />
            ))}
          </group>
          {/* Rosa de los vientos / brújula de latón en zócalo */}
          <mesh position={[-1.95, 1.25, -2.9]}>
            <torusGeometry args={[0.26, 0.045, 8, 20]} />
            <meshToonMaterial color="#c99536" gradientMap={toonGrad} />
          </mesh>
        </>
      ) : (
        /* Ventana luminosa vintage para mundos retro */
        <group position={[0.0, 2.32, -2.98]}>
          <InkedBox size={[3.6, 1.62, 0.14]} color="#2f6f73" toonGrad={toonGrad} outlineWidth={0.012} />
          <mesh position={[0, 0, 0.08]}>
            <planeGeometry args={[3.26, 1.34]} />
            <meshBasicMaterial color={isChoir ? "#fcd9a3" : "#f6cfa0"} />
          </mesh>
          <mesh position={[-0.9, -0.25, 0.09]}>
            <planeGeometry args={[0.68, 0.82]} />
            <meshBasicMaterial color="#d88f76" />
          </mesh>
          <mesh position={[0.8, -0.18, 0.09]}>
            <planeGeometry args={[0.76, 0.96]} />
            <meshBasicMaterial color="#d2836a" />
          </mesh>
          <InkedBox size={[0.12, 1.46, 0.18]} position={[0, 0, 0.06]} color="#6f3f22" toonGrad={toonGrad} outlineWidth={0.008} />
        </group>
      )}

      {/* Cartel diegético en zona segura (debajo del TopBanner, sin recortes en borde superior) */}
      <group position={[0, 3.52, -2.94]}>
        <mesh>
          <planeGeometry args={[2.5, 0.76]} />
          <meshBasicMaterial map={signTex ?? undefined} />
        </mesh>
      </group>

      {/* Mesa / banco según escenario */}
      <InkedBox
        size={[isBoardroom ? 4.4 : 3.4, 0.16, 1.25]}
        position={[0, 0.78, -0.65]}
        color={isLantern ? "#293f56" : "#8b4e29"}
        toonGrad={toonGrad}
        outlineWidth={0.012}
      />
      <InkedBox size={[0.2, 0.78, 0.2]} position={[-1.4, 0.39, -0.65]} color={isLantern ? "#182838" : "#5c341d"} toonGrad={toonGrad} outlineWidth={0.01} />
      <InkedBox size={[0.2, 0.78, 0.2]} position={[1.4, 0.39, -0.65]} color={isLantern ? "#182838" : "#5c341d"} toonGrad={toonGrad} outlineWidth={0.01} />

      {/* Lámparas colgantes */}
      {[-2.0, 2.0].map((lx) => (
        <group key={lx} position={[lx, 4.18, -0.6]}>
          <mesh position={[0, 0.8, 0]}>
            <cylinderGeometry args={[0.025, 0.025, 1.6, 6]} />
            <meshBasicMaterial color={CARD25D_INK} />
          </mesh>
          <mesh>
            <coneGeometry args={[0.48, 0.26, 16]} />
            <meshToonMaterial color={isLantern || isChartroom ? "#c99536" : "#2f8a82"} gradientMap={toonGrad} />
          </mesh>
          <mesh position={[0, -0.14, 0]}>
            <sphereGeometry args={[0.13, 10, 10]} />
            <meshBasicMaterial color="#fff7dc" />
          </mesh>
        </group>
      ))}
    </group>
  );
};

const CardCameraRig: React.FC<{
  spec: Card25DSceneContract;
  k: number;
}> = ({ spec, k }) => {
  const { camera, gl } = useThree();
  useEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.05;
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = THREE.PCFSoftShadowMap;
  }, [gl]);

  useEffect(() => {
    const s = k * k * (3 - 2 * k); // Ease-in-out suave
    const lerp = (a: number, b: number) => a + (b - a) * s;
    const rawPos: [number, number, number] = [
      lerp(spec.camera.fromPos[0], spec.camera.toPos[0]),
      lerp(spec.camera.fromPos[1], spec.camera.toPos[1]),
      lerp(spec.camera.fromPos[2], spec.camera.toPos[2]),
    ];
    const rawLook: [number, number, number] = [
      lerp(spec.camera.fromLook[0], spec.camera.toLook[0]),
      lerp(spec.camera.fromLook[1], spec.camera.toLook[1]),
      lerp(spec.camera.fromLook[2], spec.camera.toLook[2]),
    ];
    const safe = clampFrontFacingCamera(rawPos, rawLook, spec.characters || []);
    camera.position.set(safe.pos[0], safe.pos[1], safe.pos[2]);
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = spec.camera.fov ?? 44;
      camera.updateProjectionMatrix();
    }
    camera.lookAt(safe.look[0], safe.look[1], safe.look[2]);
  }, [camera, spec, k]);

  return null;
};

export const Illustrated25DPack: React.FC<{
  spec: Card25DSceneContract;
  sceneFrame: number;
  sceneDurationFrames: number;
  isSpeaking?: boolean;
  activeWord?: string | null;
  wordProgress?: number;
}> = ({
  spec,
  sceneFrame,
  sceneDurationFrames,
  isSpeaking = false,
  activeWord = null,
  wordProgress = 0.5,
}) => {
  const { width, height, fps } = useVideoConfig();
  const k = Math.min(1, Math.max(0, sceneFrame / Math.max(1, sceneDurationFrames)));
  const t = sceneFrame / Math.max(1, fps);
  const toonGrad = useMemo(() => makeToonGradient(), []);
  useEffect(() => () => toonGrad.dispose(), [toonGrad]);

  return (
    <AbsoluteFill style={{ backgroundColor: "#f2d6a2", overflow: "hidden" }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        camera={{
          position: spec.camera.fromPos,
          fov: spec.camera.fov ?? 44,
          near: 0.1,
          far: 60,
        }}
        gl={{ antialias: true, preserveDrawingBuffer: true }}
      >
        <CardCameraRig spec={spec} k={k} />
        <CardWorld3D worldKind={spec.worldKind} signLines={spec.signLines} toonGrad={toonGrad} />
        {(spec.characters || []).map((ch) => (
          <CardCharacter25D
            key={ch.id}
            ch={ch}
            t={t}
            isSpeaking={isSpeaking}
            activeWord={activeWord}
            wordProgress={wordProgress}
          />
        ))}
        {spec.heroProp && <CardHeroProp3D prop={spec.heroProp} t={t} toonGrad={toonGrad} />}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
