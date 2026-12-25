import React, { useLayoutEffect, useRef } from "react";
import { useVideoConfig } from "remotion";
import type { BackgroundId } from "../../types/video";
import {
  renderSpecializedWorld,
  SPECIALIZED_WORLD_IDS,
  type WorldAction,
} from "./SpecializedWorlds";

export const CINEMATIC_SIM_BACKGROUNDS = new Set<string>([
  "sim_earth_3d_orbit",
  "sim_earth_brake_shockwave",
  "sim_supersonic_wind",
  "sim_ocean_poles_3d",
  "sim_thermal_terminator_3d",
  "sim_magnetic_field_3d",
  ...SPECIALIZED_WORLD_IDS,
]);

export function isCinematicSimBackground(backgroundId: string): boolean {
  return CINEMATIC_SIM_BACKGROUNDS.has(backgroundId);
}

type CinematicCanvas3DProps = {
  backgroundId: BackgroundId;
  sceneFrame: number;
  sceneDurationFrames: number;
  worldAction?: WorldAction;
};

/* ---------------- Determinista: ruido y placas continentales ---------------- */

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function mix(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function fract(x: number): number {
  return x - Math.floor(x);
}

function hash2(x: number, y: number): number {
  return fract(Math.sin(x * 127.1 + y * 311.7) * 43758.5453123);
}

function trigNoise3(x: number, y: number, z: number): number {
  const n1 =
    Math.sin(x * 3.1 + z * 2.7) *
    Math.cos(y * 3.3 - x * 2.1) *
    0.5;
  const n2 =
    Math.sin(x * 7.3 - y * 6.1 + z * 5.2) *
    Math.cos(z * 6.9 + x * 4.8) *
    0.28;
  const n3 =
    Math.sin(y * 14.2 + z * 11.7 - x * 9.3) * 0.14;
  const n4 =
    Math.cos(x * 23.1 + y * 19.4 - z * 17.8) * 0.08;
  return n1 + n2 + n3 + n4;
}

// Placas continentales en (latDeg, lonDeg, rLat, rLon, peso) para siluetas realistas
const CONTINENT_LOBES: readonly [number, number, number, number, number][] = [
  // Norteamérica
  [48, -105, 22, 30, 1.0],
  [36, -96, 15, 22, 0.85],
  [24, -102, 11, 10, 0.72],
  [62, -145, 9, 18, 0.7],
  // Groenlandia
  [72, -42, 10, 14, 0.92],
  // Sudamérica
  [-8, -60, 16, 16, 0.95],
  [-24, -58, 16, 12, 0.85],
  [-42, -68, 14, 7, 0.75],
  // Europa
  [50, 14, 12, 18, 0.85],
  [62, 18, 10, 12, 0.72],
  // África
  [18, 14, 17, 22, 1.02],
  [-6, 24, 16, 14, 0.94],
  [-25, 24, 12, 10, 0.86],
  // Asia
  [56, 78, 19, 44, 1.0],
  [38, 92, 18, 32, 0.98],
  [24, 78, 12, 12, 0.84],
  [24, 46, 10, 11, 0.8],
  [14, 104, 10, 9, 0.74],
  [36, 138, 7, 6, 0.65],
  // Australia
  [-25, 134, 11, 17, 0.92],
  // Antártida
  [-81, 0, 12, 180, 1.0],
];

function continentMask(latDeg: number, lonDeg: number, sx: number, sy: number, sz: number): number {
  let acc = 0;
  for (let i = 0; i < CONTINENT_LOBES.length; i += 1) {
    const [cLat, cLon, rLat, rLon, weight] = CONTINENT_LOBES[i];
    const dLat = (latDeg - cLat) / rLat;
    let dLonRaw = lonDeg - cLon;
    if (dLonRaw > 180) dLonRaw -= 360;
    if (dLonRaw < -180) dLonRaw += 360;
    const dLon = rLon >= 170 ? 0 : dLonRaw / rLon;
    const d2 = dLat * dLat + dLon * dLon;
    if (d2 < 3.6) {
      acc += weight * Math.exp(-d2 * 1.45);
    }
  }
  const detail = trigNoise3(sx * 1.85, sy * 1.85, sz * 1.85) * 0.42;
  return acc + detail;
}

function drawStarfield(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  sceneFrame: number,
  driftFactor = 1,
  warmTint = false
) {
  const starCount = 190;
  for (let i = 0; i < starCount; i += 1) {
    const seedX = hash2(i, 1.7);
    const seedY = hash2(i, 9.3);
    const depth = 0.25 + hash2(i, 4.1) * 0.75;
    const x = ((seedX * w - sceneFrame * 0.22 * depth * driftFactor) % w + w) % w;
    const y = seedY * h;
    const r = (0.7 + depth * 2.1) * (w / 1080);
    const twinkle = 0.42 + 0.58 * Math.abs(Math.sin(sceneFrame * (0.04 + depth * 0.05) + i * 1.9));
    const alpha = twinkle * (0.28 + depth * 0.68);
    if (i % 9 === 0) {
      ctx.fillStyle = warmTint ? `rgba(254, 215, 170, ${alpha})` : `rgba(186, 230, 253, ${alpha})`;
    } else if (i % 13 === 0) {
      ctx.fillStyle = `rgba(254, 240, 138, ${alpha})`;
    } else {
      ctx.fillStyle = `rgba(248, 250, 252, ${alpha})`;
    }
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

type PlanetMode = "orbit" | "brake" | "ocean_poles" | "thermal" | "magnetic";

function renderPlanet3D(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  sceneFrame: number,
  mode: PlanetMode
) {
  const minDim = Math.min(w, h);
  const cx = w * 0.5;
  const cy = h * (w < h ? 0.46 : 0.5);
  const baseRadius = minDim * (w < h ? 0.37 : 0.36);

  // Trepidación en frenazo
  const shakeX =
    mode === "brake" ? Math.sin(sceneFrame * 2.6) * 7 * (w / 1080) : 0;
  const shakeY =
    mode === "brake" ? Math.cos(sceneFrame * 3.1) * 5 * (w / 1080) : 0;

  // Fondo espacial profundo con nebulosa volumétrica
  const sky = ctx.createRadialGradient(cx, cy * 0.85, baseRadius * 0.2, cx, cy, Math.max(w, h) * 0.95);
  if (mode === "brake") {
    sky.addColorStop(0, "#450a0a");
    sky.addColorStop(0.38, "#1c0a12");
    sky.addColorStop(1, "#020617");
  } else if (mode === "thermal") {
    sky.addColorStop(0, "#1e1b4b");
    sky.addColorStop(0.45, "#090f24");
    sky.addColorStop(1, "#020617");
  } else if (mode === "magnetic") {
    sky.addColorStop(0, "#0b1936");
    sky.addColorStop(0.5, "#040b1d");
    sky.addColorStop(1, "#020617");
  } else {
    sky.addColorStop(0, "#0f2550");
    sky.addColorStop(0.42, "#060e24");
    sky.addColorStop(1, "#020617");
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Nebulosa sutil diagonal
  ctx.save();
  const neb = ctx.createRadialGradient(w * 0.2, h * 0.25, 20, w * 0.2, h * 0.25, minDim * 0.72);
  neb.addColorStop(0, mode === "brake" ? "rgba(239,68,68,0.2)" : "rgba(56,189,248,0.16)");
  neb.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = neb;
  ctx.fillRect(0, 0, w, h);

  const neb2 = ctx.createRadialGradient(w * 0.85, h * 0.72, 20, w * 0.85, h * 0.72, minDim * 0.68);
  neb2.addColorStop(0, mode === "thermal" ? "rgba(245,158,11,0.18)" : "rgba(99,102,241,0.14)");
  neb2.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = neb2;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();

  drawStarfield(ctx, w, h, sceneFrame, mode === "brake" ? 0.3 : 1.0, mode === "brake" || mode === "thermal");

  // Destello solar volumétrico (arriba izquierda o derecha según modo)
  const sunX = mode === "thermal" ? w * 0.14 : w * 0.18;
  const sunY = mode === "thermal" ? cy - baseRadius * 0.22 : cy - baseRadius * 0.92;
  const sunGlow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, minDim * 0.56);
  if (mode === "brake") {
    sunGlow.addColorStop(0, "rgba(254,240,138,0.75)");
    sunGlow.addColorStop(0.18, "rgba(249,115,22,0.34)");
    sunGlow.addColorStop(1, "rgba(249,115,22,0)");
  } else {
    sunGlow.addColorStop(0, "rgba(255,251,235,0.85)");
    sunGlow.addColorStop(0.14, "rgba(253,224,71,0.32)");
    sunGlow.addColorStop(0.45, "rgba(56,189,248,0.12)");
    sunGlow.addColorStop(1, "rgba(56,189,248,0)");
  }
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, w, h);

  // Halo atmosférico Rayleigh detrás de la esfera
  const atmo = ctx.createRadialGradient(
    cx + shakeX,
    cy + shakeY,
    baseRadius * 0.88,
    cx + shakeX,
    cy + shakeY,
    baseRadius * 1.32
  );
  if (mode === "brake") {
    atmo.addColorStop(0, "rgba(251,146,60,0.75)");
    atmo.addColorStop(0.35, "rgba(239,68,68,0.32)");
    atmo.addColorStop(1, "rgba(239,68,68,0)");
  } else if (mode === "thermal") {
    atmo.addColorStop(0, "rgba(56,189,248,0.52)");
    atmo.addColorStop(0.5, "rgba(14,165,233,0.16)");
    atmo.addColorStop(1, "rgba(14,165,233,0)");
  } else if (mode === "magnetic") {
    atmo.addColorStop(0, "rgba(34,211,238,0.58)");
    atmo.addColorStop(0.45, "rgba(59,130,246,0.22)");
    atmo.addColorStop(1, "rgba(59,130,246,0)");
  } else {
    atmo.addColorStop(0, "rgba(56,189,248,0.72)");
    atmo.addColorStop(0.36, "rgba(14,165,233,0.28)");
    atmo.addColorStop(1, "rgba(14,165,233,0)");
  }
  ctx.fillStyle = atmo;
  ctx.beginPath();
  ctx.arc(cx + shakeX, cy + shakeY, baseRadius * 1.32, 0, Math.PI * 2);
  ctx.fill();

  // Renderizado píxel por píxel de la esfera 3D (resolución optimizada para velocidad + nitidez)
  const texSize = 220;
  const half = texSize / 2;
  const off = document.createElement("canvas");
  off.width = texSize;
  off.height = texSize;
  const octx = off.getContext("2d");
  if (!octx) return;

  const img = octx.createImageData(texSize, texSize);
  const data = img.data;

  // Ángulo de rotación longitudinal
  const rotSpeed =
    mode === "orbit"
      ? sceneFrame * 0.024
      : mode === "brake"
        ? 0.65 * (1 - Math.exp(-sceneFrame * 0.07))
        : mode === "ocean_poles"
          ? sceneFrame * 0.011
          : mode === "thermal"
            ? 0.32 + Math.sin(sceneFrame * 0.02) * 0.08
            : sceneFrame * 0.014;

  const tiltRad = 0.24; // inclinación axial ~14° visual
  const cosTilt = Math.cos(tiltRad);
  const sinTilt = Math.sin(tiltRad);
  const cloudDrift = sceneFrame * (mode === "brake" ? 0.055 : 0.032);

  // Dirección de luz solar normalizada
  const lx = mode === "thermal" ? -0.96 : -0.58;
  const ly = mode === "thermal" ? -0.14 : -0.42;
  const lz = mode === "thermal" ? 0.22 : 0.69;
  const lLen = Math.hypot(lx, ly, lz);
  const sunNx = lx / lLen;
  const sunNy = ly / lLen;
  const sunNz = lz / lLen;

  // Progreso de migración oceánica / térmico
  const floodProgress = smoothstep(0, 65, sceneFrame);
  const fracturePulse = 0.55 + 0.45 * Math.sin(sceneFrame * 0.4);

  const invHalf = 1 / (half - 1);

  for (let py = 0; py < texSize; py += 1) {
    const ny = (py - half) * invHalf;
    const ny2 = ny * ny;
    for (let px = 0; px < texSize; px += 1) {
      const nx = (px - half) * invHalf;
      const r2 = nx * nx + ny2;
      if (r2 > 1) continue;

      const nz = Math.sqrt(1 - r2);

      // Inclinación axial
      const ty = ny * cosTilt - nz * sinTilt;
      const tz = ny * sinTilt + nz * cosTilt;
      const tx = nx;

      // Coordenadas esféricas rotadas
      const latRad = Math.asin(clamp(-ty, -1, 1));
      const lonRad = Math.atan2(tx, tz) + rotSpeed;
      const latDeg = (latRad * 180) / Math.PI;
      let lonDeg = (((lonRad * 180) / Math.PI) % 360 + 540) % 360 - 180;

      const sx = Math.cos(latRad) * Math.sin(lonRad);
      const sy = Math.sin(latRad);
      const sz = Math.cos(latRad) * Math.cos(lonRad);

      // Iluminación Lambertiana + terminador suave
      const ndotl = nx * sunNx + ny * sunNy + nz * sunNz;
      const diffuse = smoothstep(-0.22, 0.85, ndotl);
      const nightFactor = 1 - smoothstep(-0.18, 0.14, ndotl);
      const fresnel = Math.pow(1 - nz, 3.1);

      const landVal = continentMask(latDeg, lonDeg, sx, sy, sz);
      const absLat = Math.abs(latDeg);

      // Nubes esféricas suaves (sin patrón de puntos) en rotación diferencial
      const cLon = lonRad + cloudDrift * (mode === "brake" ? 1.5 : 1.0);
      const cx3 = Math.cos(latRad) * Math.sin(cLon);
      const cz3 = Math.cos(latRad) * Math.cos(cLon);
      const swirl =
        Math.sin(cx3 * 2.1 + sy * 4.5 + cz3 * 1.4) * 0.45 +
        Math.cos(cz3 * 3.1 - sy * 2.8 + Math.sin(cx3 * 2.4) * 0.9) * 0.35 +
        Math.sin(cLon * 2.0 + latRad * 4.0) * 0.2;
      const cloudAlpha = smoothstep(0.28, 0.72, swirl) * (mode === "ocean_poles" ? 0.22 : 0.62);

      let r = 8;
      let g = 42;
      let b = 108;
      let isOcean = true;

      if (mode === "ocean_poles") {
        // Dos mega-océanos polares y supercontinente ecuatorial seco
        const oceanBandLat = mix(10, 42, floodProgress);
        const forcedOcean = absLat > oceanBandLat + trigNoise3(sx * 2.6, sy * 2.2, sz * 2.6) * 8;
        if (forcedOcean) {
          isOcean = true;
          const depthT = smoothstep(oceanBandLat, 82, absLat);
          r = mix(14, 4, depthT);
          g = mix(165, 58, depthT);
          b = mix(233, 142, depthT);
        } else {
          isOcean = false;
          const dryT = smoothstep(0, oceanBandLat, absLat);
          r = mix(194, 152, dryT);
          g = mix(132, 118, dryT);
          b = mix(54, 62, dryT);
        }
      } else {
        const isPolarIce = absLat > 71 + trigNoise3(sx * 4, sy * 4, sz * 4) * 5;
        if (isPolarIce) {
          isOcean = false;
          r = 226;
          g = 240;
          b = 252;
        } else if (landVal > 0.52) {
          isOcean = false;
          const elev = clamp((landVal - 0.52) * 2.4, 0, 1);
          const arid = smoothstep(10, 32, absLat) * (1 - smoothstep(32, 46, absLat));
          const lushR = mix(34, 88, elev);
          const lushG = mix(128, 108, elev);
          const lushB = mix(56, 62, elev);
          r = mix(lushR, 194, arid * 0.72);
          g = mix(lushG, 152, arid * 0.58);
          b = mix(lushB, 92, arid * 0.45);
        } else {
          // Batimetría oceánica
          const coastal = smoothstep(0.28, 0.52, landVal);
          r = mix(5, 14, coastal);
          g = mix(36, 138, coastal);
          b = mix(106, 196, coastal);
        }
      }

      // Modo térmico: día solar abrasador vs noche eterna congelada
      if (mode === "thermal") {
        const dayHeat = smoothstep(-0.08, 0.55, ndotl);
        const freezeNight = smoothstep(0.08, -0.5, ndotl);
        r = mix(r, mix(249, 254, dayHeat), dayHeat * 0.72);
        g = mix(g, mix(115, 202, dayHeat * 0.6), dayHeat * 0.46);
        b = mix(b, 32, dayHeat * 0.68);
        r = mix(r, 38, freezeNight * 0.68);
        g = mix(g, 92, freezeNight * 0.52);
        b = mix(b, 178, freezeNight * 0.78);
      }

      // Brillo especular Phong en océanos
      let spec = 0;
      if (isOcean) {
        const hx = sunNx;
        const hy = sunNy;
        const hz = sunNz + 1;
        const hLen = Math.hypot(hx, hy, hz) || 1;
        const ndoth = Math.max(0, (nx * hx + ny * hy + nz * hz) / hLen);
        spec = Math.pow(ndoth, 28) * diffuse * 0.55;
      }

      // Nubes
      if (cloudAlpha > 0.01) {
        const cloudR = mode === "brake" ? 254 : 242;
        const cloudG = mode === "brake" ? 215 : 248;
        const cloudB = mode === "brake" ? 170 : 255;
        r = mix(r, cloudR, cloudAlpha);
        g = mix(g, cloudG, cloudAlpha);
        b = mix(b, cloudB, cloudAlpha);
      }

      // Aplicar luz/sombra 3D
      const ambient = mode === "thermal" ? 0.24 : 0.09;
      let litR = r * (ambient + diffuse * 0.96) + spec * 255;
      let litG = g * (ambient + diffuse * 0.96) + spec * 255;
      let litB = b * (ambient + diffuse * 0.96) + spec * 255;

      // Luces de ciudad en el lado nocturno (orbit y brake)
      if (!isOcean && nightFactor > 0.25 && (mode === "orbit" || mode === "brake") && absLat < 60) {
        const citySpark = Math.sin(lonDeg * 2.1 + latDeg * 3.3) * Math.cos(lonDeg * 5.7 - latDeg * 4.2);
        if (citySpark > 0.78) {
          const glow = (citySpark - 0.78) * 4.5 * nightFactor;
          litR += glow * 255;
          litG += glow * 195;
          litB += glow * 90;
        }
      }

      // Grietas incandescentes de frenazo
      if (mode === "brake") {
        const crackNoise = Math.abs(Math.sin(lonRad * 5.2 + latRad * 3.1 + trigNoise3(sx * 3.5, sy * 3.5, sz * 3.5) * 2.4));
        const crackMask = (1 - smoothstep(0.0, 0.085, crackNoise)) * smoothstep(-0.35, 0.65, ny + 0.3);
        const heat = crackMask * fracturePulse;
        litR += heat * 255;
        litG += heat * 125;
        litB += heat * 25;
      }

      // Núcleo interno brillante visible en modo magnético
      if (mode === "magnetic") {
        const coreDist = Math.sqrt(nx * nx + ny * ny);
        const coreGlow = (1 - smoothstep(0.18, 0.56, coreDist)) * (0.65 + 0.35 * Math.sin(sceneFrame * 0.25));
        litR = mix(litR, 251, coreGlow * 0.78);
        litG = mix(litG, 146, coreGlow * 0.62);
        litB = mix(litB, 60, coreGlow * 0.35);
      }

      // Borde atmosférico Rayleigh Fresnel
      if (mode === "brake") {
        litR += fresnel * 255 * 0.85;
        litG += fresnel * 110 * 0.65;
        litB += fresnel * 40 * 0.3;
      } else if (mode === "thermal") {
        const rimDay = smoothstep(-0.1, 0.4, ndotl);
        litR += fresnel * mix(56, 251, rimDay) * 0.82;
        litG += fresnel * mix(189, 146, rimDay) * 0.78;
        litB += fresnel * mix(248, 60, rimDay) * 0.72;
      } else {
        litR += fresnel * 56 * 0.88;
        litG += fresnel * 189 * 0.88;
        litB += fresnel * 248 * 0.96;
      }

      const idx = (py * texSize + px) * 4;
      data[idx] = clamp(litR, 0, 255);
      data[idx + 1] = clamp(litG, 0, 255);
      data[idx + 2] = clamp(litB, 0, 255);
      data[idx + 3] = 255;
    }
  }

  octx.putImageData(img, 0, 0);

  // Dibujar esfera 3D proyectada con antialiasing
  ctx.save();
  ctx.translate(cx + shakeX, cy + shakeY);
  ctx.drawImage(off, -baseRadius, -baseRadius, baseRadius * 2, baseRadius * 2);

  // Capas de efectos específicos por modo alrededor de la esfera
  if (mode === "orbit") {
    // Anillo orbital HUD sutil
    ctx.rotate(-0.22);
    ctx.strokeStyle = "rgba(250, 204, 21, 0.55)";
    ctx.lineWidth = Math.max(2, w * 0.003);
    ctx.setLineDash([16, 12]);
    ctx.beginPath();
    ctx.ellipse(0, 0, baseRadius * 1.28, baseRadius * 0.28, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Vector luminoso en órbita
    const orbAngle = sceneFrame * 0.045;
    const ox = Math.cos(orbAngle) * baseRadius * 1.28;
    const oy = Math.sin(orbAngle) * baseRadius * 0.28;
    if (Math.sin(orbAngle) > -0.2) {
      ctx.fillStyle = "#FEF08A";
      ctx.shadowColor = "#FACC15";
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.arc(ox, oy, Math.max(5, w * 0.008), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (mode === "brake") {
    // Ondas de choque concéntricas expansivas
    for (let ring = 0; ring < 3; ring += 1) {
      const p = ((sceneFrame * 0.032 + ring * 0.33) % 1);
      const r = baseRadius * (0.98 + p * 0.92);
      const alpha = (1 - p) * 0.85;
      ctx.strokeStyle = ring === 1 ? `rgba(250, 204, 21, ${alpha})` : `rgba(239, 68, 68, ${alpha})`;
      ctx.lineWidth = Math.max(3, (1 - p) * 14 * (w / 1080));
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Estelas atmosféricas supersónicas
    ctx.restore();
    ctx.save();
    for (let i = 0; i < 16; i += 1) {
      const y = cy - baseRadius * 1.15 + (i / 15) * baseRadius * 2.3;
      const len = (140 + (i % 4) * 70) * (w / 1080);
      const x = ((sceneFrame * (28 + (i % 3) * 9) + i * 173) % (w + len * 2)) - len;
      const grad = ctx.createLinearGradient(x, y, x + len, y);
      grad.addColorStop(0, "rgba(254, 240, 138, 0)");
      grad.addColorStop(0.65, i % 2 === 0 ? "rgba(251, 146, 60, 0.7)" : "rgba(254, 240, 138, 0.75)");
      grad.addColorStop(1, "rgba(255, 255, 255, 0.9)");
      ctx.strokeStyle = grad;
      ctx.lineWidth = (i % 3 === 0 ? 5 : 2.5) * (w / 1080);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + len, y);
      ctx.stroke();
    }
  }

  if (mode === "ocean_poles") {
    // Flechas animadas de migración oceánica hacia ambos polos
    for (let col = -2; col <= 2; col += 1) {
      const xOff = col * baseRadius * 0.28;
      const flow = ((sceneFrame * 0.045) % 1);
      for (const dir of [-1, 1]) {
        const y0 = dir * baseRadius * (0.14 + flow * 0.56);
        const y1 = dir * baseRadius * (0.28 + flow * 0.56);
        const alpha = Math.sin(flow * Math.PI) * 0.92;
        ctx.strokeStyle = `rgba(125, 211, 252, ${alpha})`;
        ctx.lineWidth = Math.max(3, 5.5 * (w / 1080));
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(xOff, y0);
        ctx.lineTo(xOff, y1);
        ctx.stroke();
        // Punta de flecha
        ctx.beginPath();
        ctx.moveTo(xOff - 10 * (w / 1080), y1 - dir * 12 * (w / 1080));
        ctx.lineTo(xOff, y1);
        ctx.lineTo(xOff + 10 * (w / 1080), y1 - dir * 12 * (w / 1080));
        ctx.stroke();
      }
    }
  }

  if (mode === "thermal") {
    // Eje terminador + partículas solares y cristales de hielo
    ctx.strokeStyle = "rgba(255,255,255,0.65)";
    ctx.lineWidth = Math.max(2, 3 * (w / 1080));
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.moveTo(0, -baseRadius * 1.15);
    ctx.lineTo(0, baseRadius * 1.15);
    ctx.stroke();
    ctx.setLineDash([]);

    // Auroras en el borde nocturno
    const auroraGrad = ctx.createLinearGradient(baseRadius * 0.2, -baseRadius, baseRadius * 1.1, 0);
    auroraGrad.addColorStop(0, "rgba(52,211,153,0)");
    auroraGrad.addColorStop(0.5, `rgba(52,211,153,${0.25 + 0.15 * Math.sin(sceneFrame * 0.14)})`);
    auroraGrad.addColorStop(1, "rgba(56,189,248,0)");
    ctx.strokeStyle = auroraGrad;
    ctx.lineWidth = 18 * (w / 1080);
    ctx.beginPath();
    ctx.arc(0, 0, baseRadius * 1.07, -1.1, 0.35);
    ctx.stroke();

    // Etiquetas integradas en los hemisferios con píldora de alto contraste
    const pillFontSize = Math.round(w * 0.04);
    ctx.font = `900 ${pillFontSize}px "Inter", "Segoe UI", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const drawTempPill = (text: string, px: number, py: number, bg: string, border: string, fg: string) => {
      const tw = ctx.measureText(text).width + pillFontSize * 0.9;
      const th = pillFontSize * 1.55;
      const rx = px - tw / 2;
      const ry = py - th / 2;
      const rad = th * 0.34;
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.75)";
      ctx.shadowBlur = 14;
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.roundRect(rx, ry, tw, th, rad);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = border;
      ctx.lineWidth = Math.max(2, w * 0.003);
      ctx.stroke();
      ctx.fillStyle = fg;
      ctx.fillText(text, px, py + 1);
      ctx.restore();
    };
    drawTempPill("+60°C", -baseRadius * 0.48, -baseRadius * 0.02, "rgba(124,45,18,0.88)", "#FB923C", "#FEF08A");
    drawTempPill("-50°C", baseRadius * 0.48, -baseRadius * 0.02, "rgba(12,74,110,0.88)", "#38BDF8", "#E0F2FE");
  }

  if (mode === "magnetic") {
    // Líneas de campo magnetosférico 3D debilitándose / parpadeando
    const flicker = 0.45 + 0.55 * Math.abs(Math.sin(sceneFrame * 0.19));
    for (let i = 1; i <= 4; i += 1) {
      const rx = baseRadius * (0.95 + i * 0.28);
      const ry = baseRadius * (0.85 + i * 0.36);
      const alpha = (0.72 - i * 0.12) * flicker;
      ctx.strokeStyle = i % 2 === 0 ? `rgba(56, 189, 248, ${alpha})` : `rgba(34, 211, 238, ${alpha})`;
      ctx.lineWidth = Math.max(2, 3.8 * (w / 1080));
      ctx.setLineDash([14, 10]);
      ctx.lineDashOffset = -sceneFrame * (2.5 + i);
      ctx.beginPath();
      ctx.ellipse(-rx * 0.48, 0, rx * 0.65, ry * 0.85, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(rx * 0.48, 0, rx * 0.65, ry * 0.85, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Partículas de viento solar impactando desde la izquierda
    ctx.restore();
    ctx.save();
    for (let i = 0; i < 22; i += 1) {
      const py = cy - baseRadius * 1.1 + ((i * 89) % (baseRadius * 2.2));
      const px = ((sceneFrame * (16 + (i % 4) * 5) + i * 110) % (w * 0.72));
      ctx.strokeStyle = "rgba(253, 224, 71, 0.78)";
      ctx.lineWidth = Math.max(2, 3.5 * (w / 1080));
      ctx.beginPath();
      ctx.moveTo(px - 36 * (w / 1080), py);
      ctx.lineTo(px, py);
      ctx.stroke();
    }
  }

  ctx.restore();
}

function renderSupersonicWind(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  sceneFrame: number
) {
  const groundY = h * 0.79;
  const horizonY = h * 0.54;

  // Cielo apocalíptico tormentoso
  const sky = ctx.createLinearGradient(0, 0, 0, groundY);
  sky.addColorStop(0, "#0f172a");
  sky.addColorStop(0.32, "#1e293b");
  sky.addColorStop(0.68, "#7c2d12");
  sky.addColorStop(1, "#c2410c");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, groundY);

  // Relámpago intermitente determinista
  const flash = sceneFrame % 37 === 0 || sceneFrame % 37 === 1 ? 0.52 : 0;
  if (flash > 0) {
    ctx.fillStyle = `rgba(224, 242, 254, ${flash})`;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(255,255,255,0.95)";
    ctx.lineWidth = 6 * (w / 1080);
    ctx.beginPath();
    ctx.moveTo(w * 0.72, 0);
    ctx.lineTo(w * 0.66, h * 0.22);
    ctx.lineTo(w * 0.71, h * 0.28);
    ctx.lineTo(w * 0.62, h * 0.54);
    ctx.stroke();
  }

  // Nubes veloces rasgando hacia el este (derecha)
  for (let i = 0; i < 8; i += 1) {
    const cy = h * (0.08 + i * 0.065);
    const speed = 14 + (i % 3) * 8;
    const cw = w * (0.55 + (i % 3) * 0.18);
    const cx = ((sceneFrame * speed + i * 240) % (w + cw)) - cw * 0.5;
    const cloud = ctx.createRadialGradient(cx, cy, 10, cx, cy, cw * 0.5);
    cloud.addColorStop(0, "rgba(15, 23, 42, 0.75)");
    cloud.addColorStop(1, "rgba(15, 23, 42, 0)");
    ctx.fillStyle = cloud;
    ctx.fillRect(0, cy - cw * 0.2, w, cw * 0.4);
  }

  // Siluetas de edificios en perspectiva con parallax
  const buildings = [
    [0.02, 0.12, 0.34, 4],
    [0.14, 0.1, 0.42, 8],
    [0.25, 0.14, 0.28, 3],
    [0.41, 0.11, 0.46, 12],
    [0.54, 0.13, 0.31, 6],
    [0.68, 0.12, 0.4, 9],
    [0.82, 0.14, 0.35, 5],
    [0.94, 0.1, 0.26, 2],
  ];
  for (let i = 0; i < buildings.length; i += 1) {
    const [bxF, bwF, bhF, skew] = buildings[i];
    const x = bxF * w;
    const bw = bwF * w;
    const bh = bhF * h;
    const y = groundY - bh;
    const tremor = Math.sin(sceneFrame * 0.8 + i) * 3.5 * (w / 1080);

    ctx.fillStyle = i % 2 === 0 ? "#090f1d" : "#111827";
    ctx.beginPath();
    ctx.moveTo(x, groundY);
    ctx.lineTo(x + skew * (w / 1080) + tremor, y);
    ctx.lineTo(x + bw + skew * (w / 1080) + tremor, y);
    ctx.lineTo(x + bw, groundY);
    ctx.closePath();
    ctx.fill();

    // Ventanas ámbar parpadeantes
    const cols = 3;
    const rows = Math.max(4, Math.floor(bh / (h * 0.045)));
    for (let r = 1; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        if ((i * 7 + r * 3 + c * 5 + Math.floor(sceneFrame / 9)) % 5 === 0) {
          ctx.fillStyle = "rgba(253, 224, 71, 0.48)";
          const wx = x + bw * (0.18 + c * 0.26) + (skew * (1 - r / rows)) * (w / 1080);
          const wy = y + r * (bh / rows);
          ctx.fillRect(wx, wy, bw * 0.16, bh / (rows * 2.1));
        }
      }
    }
  }

  // Suelo asfaltado en perspectiva con neblina de polvo
  const road = ctx.createLinearGradient(0, groundY, 0, h);
  road.addColorStop(0, "#1c1917");
  road.addColorStop(1, "#09090b");
  ctx.fillStyle = road;
  ctx.fillRect(0, groundY, w, h - groundY);

  // Líneas de polvo / viento supersónico a Mach 1.3+
  for (let i = 0; i < 38; i += 1) {
    const fy = hash2(i, 3.1) * groundY * 1.05;
    const speed = 42 + (i % 5) * 18;
    const len = (110 + (i % 4) * 95) * (w / 1080);
    const x = ((sceneFrame * speed + i * 197) % (w + len * 2)) - len;
    const alpha = 0.22 + (i % 3) * 0.22;
    const grad = ctx.createLinearGradient(x, fy, x + len, fy);
    grad.addColorStop(0, "rgba(254, 215, 170, 0)");
    grad.addColorStop(0.7, `rgba(254, 240, 138, ${alpha})`);
    grad.addColorStop(1, `rgba(255, 255, 255, ${alpha + 0.2})`);
    ctx.strokeStyle = grad;
    ctx.lineWidth = (i % 4 === 0 ? 5.5 : 2.5) * (w / 1080);
    ctx.beginPath();
    ctx.moveTo(x, fy);
    ctx.lineTo(x + len, fy - 4 * (w / 1080));
    ctx.stroke();
  }

  // Escombros volando a gran velocidad
  for (let i = 0; i < 20; i += 1) {
    const dy = horizonY * 0.5 + hash2(i, 8.2) * (groundY - horizonY * 0.25);
    const speed = 30 + (i % 4) * 14;
    const dx = ((sceneFrame * speed + i * 155) % (w + 160)) - 80;
    const size = (8 + (i % 4) * 6) * (w / 1080);
    ctx.save();
    ctx.translate(dx, dy);
    ctx.rotate(sceneFrame * 0.28 + i);
    ctx.fillStyle = i % 3 === 0 ? "#451a03" : "#1f2937";
    ctx.fillRect(-size, -size * 0.35, size * 2, size * 0.7);
    ctx.restore();
  }
}

export const CinematicCanvas3D: React.FC<CinematicCanvas3DProps> = ({
  backgroundId,
  sceneFrame,
  worldAction = "idle",
}) => {
  const { width, height } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (renderSpecializedWorld(ctx, backgroundId, width, height, sceneFrame, worldAction)) {
      return;
    }

    switch (backgroundId) {
      case "sim_earth_3d_orbit":
        renderPlanet3D(ctx, width, height, sceneFrame, "orbit");
        break;
      case "sim_earth_brake_shockwave":
        renderPlanet3D(ctx, width, height, sceneFrame, "brake");
        break;
      case "sim_ocean_poles_3d":
        renderPlanet3D(ctx, width, height, sceneFrame, "ocean_poles");
        break;
      case "sim_thermal_terminator_3d":
        renderPlanet3D(ctx, width, height, sceneFrame, "thermal");
        break;
      case "sim_magnetic_field_3d":
        renderPlanet3D(ctx, width, height, sceneFrame, "magnetic");
        break;
      case "sim_supersonic_wind":
        renderSupersonicWind(ctx, width, height, sceneFrame);
        break;
      default:
        renderPlanet3D(ctx, width, height, sceneFrame, "orbit");
        break;
    }
  }, [backgroundId, sceneFrame, width, height, worldAction]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        display: "block",
      }}
    />
  );
};
