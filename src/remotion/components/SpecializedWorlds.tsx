/**
 * 12 mundos especializados 3D-proyectados de alto rendimiento (Sección E).
 * Todos responden a `sceneFrame` y `worldAction` ("idle" | "pulse" | "accelerate" | "erupt" | "zoom_core" | "storm").
 */

export type WorldAction =
  | "idle"
  | "pulse"
  | "accelerate"
  | "erupt"
  | "zoom_core"
  | "storm";

export const SPECIALIZED_WORLD_IDS = new Set<string>([
  "sim_solar_system_3d",
  "sim_black_hole_3d",
  "sim_brain_neural_3d",
  "sim_dna_biology_3d",
  "sim_anatomy_heart_3d",
  "sim_ocean_depths_3d",
  "sim_ecosystem_forest_3d",
  "sim_city_skyline_3d",
  "sim_architecture_blueprint_3d",
  "sim_history_timeline_3d",
  "sim_tech_ai_matrix_3d",
  "sim_weather_storm_3d",
  "sim_christmas_clock_3d",
  "sim_christmas_rooftops_whip_3d",
  "sim_santa_sleigh_hypersonic_3d",
  "sim_reindeer_airwall_3d",
  "sim_christmas_magic_calm_3d",
  "sim_christmas_finale_3d",
  "sim_mystery_lighthouse_3d",
]);

function speedMul(action: WorldAction): number {
  if (action === "accelerate") return 2.1;
  if (action === "storm") return 1.8;
  if (action === "erupt") return 1.6;
  if (action === "pulse") return 1.3;
  return 1.0;
}

function drawStars(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  frame: number,
  count = 130
) {
  for (let i = 0; i < count; i += 1) {
    const x = (((i * 197.3) % 1000) / 1000) * w;
    const y = (((i * 353.7) % 1000) / 1000) * h;
    const r = (0.8 + (i % 4) * 0.65) * (w / 1080);
    const a = 0.25 + 0.6 * Math.abs(Math.sin(frame * 0.04 + i * 1.3));
    ctx.fillStyle = i % 7 === 0 ? `rgba(186,230,253,${a})` : `rgba(248,250,252,${a})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function renderSpecializedWorld(
  ctx: CanvasRenderingContext2D,
  worldId: string,
  w: number,
  h: number,
  sceneFrame: number,
  action: WorldAction = "idle"
): boolean {
  const sp = speedMul(action);
  const f = sceneFrame * sp;
  const cx = w * 0.5;
  const cy = h * 0.46;
  const minD = Math.min(w, h);
  const s = w / 1080;

  switch (worldId) {
    case "sim_solar_system_3d": {
      const bg = ctx.createRadialGradient(cx, cy, 40 * s, cx, cy, h * 0.85);
      bg.addColorStop(0, "#1e1b4b");
      bg.addColorStop(0.45, "#090f24");
      bg.addColorStop(1, "#020617");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      drawStars(ctx, w, h, sceneFrame, 150);

      // Sol con corona
      const sunGlow = ctx.createRadialGradient(cx, cy, 20 * s, cx, cy, 210 * s);
      sunGlow.addColorStop(0, "#FFFBEB");
      sunGlow.addColorStop(0.28, "#FACC15");
      sunGlow.addColorStop(0.6, "rgba(249,115,22,0.35)");
      sunGlow.addColorStop(1, "rgba(249,115,22,0)");
      ctx.fillStyle = sunGlow;
      ctx.beginPath();
      ctx.arc(cx, cy, 210 * s, 0, Math.PI * 2);
      ctx.fill();

      const planets = [
        { rx: 165, ry: 58, r: 10, c: "#94A3B8", spd: 0.045, ph: 0.2 },
        { rx: 230, ry: 82, r: 15, c: "#F59E0B", spd: 0.031, ph: 1.5 },
        { rx: 300, ry: 106, r: 18, c: "#38BDF8", spd: 0.022, ph: 3.1 },
        { rx: 375, ry: 132, r: 14, c: "#EF4444", spd: 0.017, ph: 4.6 },
        { rx: 465, ry: 164, r: 30, c: "#FDBA74", spd: 0.011, ph: 0.9 },
      ];
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-0.18);
      for (const p of planets) {
        ctx.strokeStyle = "rgba(148,163,184,0.28)";
        ctx.lineWidth = 2 * s;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.rx * s, p.ry * s, 0, 0, Math.PI * 2);
        ctx.stroke();

        const ang = f * p.spd + p.ph;
        const px = Math.cos(ang) * p.rx * s;
        const py = Math.sin(ang) * p.ry * s;
        const depth = 0.72 + (Math.sin(ang) + 1) * 0.28;
        ctx.fillStyle = p.c;
        ctx.beginPath();
        ctx.arc(px, py, p.r * s * depth, 0, Math.PI * 2);
        ctx.fill();
        // Brillo lateral
        ctx.fillStyle = "rgba(255,255,255,0.45)";
        ctx.beginPath();
        ctx.arc(px - p.r * 0.28 * s, py - p.r * 0.28 * s, p.r * 0.32 * s * depth, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      return true;
    }

    case "sim_black_hole_3d": {
      const bg = ctx.createRadialGradient(cx, cy, 80 * s, cx, cy, h * 0.9);
      bg.addColorStop(0, "#1c1917");
      bg.addColorStop(0.35, "#0c0a09");
      bg.addColorStop(1, "#020617");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      drawStars(ctx, w, h, sceneFrame, 160);

      ctx.save();
      ctx.translate(cx, cy);
      // Lente gravitacional vertical
      const lens = ctx.createRadialGradient(0, 0, 145 * s, 0, 0, 390 * s);
      lens.addColorStop(0, "rgba(254,215,170,0.85)");
      lens.addColorStop(0.24, "rgba(249,115,22,0.55)");
      lens.addColorStop(0.52, "rgba(180,83,9,0.22)");
      lens.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = lens;
      ctx.beginPath();
      ctx.arc(0, 0, 390 * s, 0, Math.PI * 2);
      ctx.fill();

      // Disco de acreción inclinado girando
      ctx.rotate(-0.2);
      for (let ring = 0; ring < 7; ring += 1) {
        const rx = (230 + ring * 38) * s;
        const ry = (46 + ring * 11) * s;
        const alpha = 0.72 - ring * 0.085;
        ctx.strokeStyle =
          ring % 2 === 0
            ? `rgba(253,186,116,${alpha})`
            : `rgba(249,115,22,${alpha})`;
        ctx.lineWidth = (18 - ring * 1.6) * s;
        ctx.setLineDash([120 * s, 40 * s]);
        ctx.lineDashOffset = -f * (5.5 + ring * 0.8);
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // Horizonte de eventos negro absoluto + anillo fotónico
      const ehR = (158 + (action === "zoom_core" ? Math.min(45, sceneFrame * 0.6) : 0)) * s;
      ctx.strokeStyle = "#FEF08A";
      ctx.lineWidth = 6 * s;
      ctx.shadowColor = "#F97316";
      ctx.shadowBlur = 28 * s;
      ctx.fillStyle = "#000000";
      ctx.beginPath();
      ctx.arc(0, 0, ehR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      return true;
    }

    case "sim_brain_neural_3d": {
      const bg = ctx.createRadialGradient(cx, cy, 30 * s, cx, cy, h * 0.85);
      bg.addColorStop(0, "#1e1b4b");
      bg.addColorStop(0.55, "#090f2a");
      bg.addColorStop(1, "#020617");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Silueta cerebral luminosa
      ctx.save();
      ctx.translate(cx, cy);
      const aura = ctx.createRadialGradient(0, 0, 80 * s, 0, 0, 380 * s);
      aura.addColorStop(0, "rgba(56,189,248,0.28)");
      aura.addColorStop(0.6, "rgba(139,92,246,0.16)");
      aura.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, 380 * s, 0, Math.PI * 2);
      ctx.fill();

      // Nodos neuronales en 3D proyectados
      const nodes: { x: number; y: number; z: number }[] = [];
      for (let i = 0; i < 36; i += 1) {
        const phi = Math.acos(1 - (2 * (i + 0.5)) / 36);
        const theta = Math.PI * (1 + Math.sqrt(5)) * i + f * 0.014;
        const x = Math.sin(phi) * Math.cos(theta) * 280 * s;
        const y = Math.cos(phi) * 215 * s;
        const z = Math.sin(phi) * Math.sin(theta);
        nodes.push({ x, y, z });
      }

      // Conexiones sinápticas + pulsos viajando
      for (let i = 0; i < nodes.length; i += 1) {
        for (let j = i + 1; j < nodes.length; j += 1) {
          const dist = Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y);
          if (dist < 145 * s) {
            const a = 0.14 + Math.max(0, (nodes[i].z + nodes[j].z) * 0.18);
            ctx.strokeStyle = `rgba(56,189,248,${a})`;
            ctx.lineWidth = 2 * s;
            ctx.beginPath();
            ctx.moveTo(nodes[i].x, nodes[i].y);
            ctx.lineTo(nodes[j].x, nodes[j].y);
            ctx.stroke();

            if ((i + j) % 5 === 0) {
              const t = (f * 0.035 + i * 0.17) % 1;
              const px = nodes[i].x + (nodes[j].x - nodes[i].x) * t;
              const py = nodes[i].y + (nodes[j].y - nodes[i].y) * t;
              ctx.fillStyle = "#FACC15";
              ctx.beginPath();
              ctx.arc(px, py, 4.5 * s, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      }
      for (const n of nodes) {
        const depth = 0.55 + (n.z + 1) * 0.32;
        ctx.fillStyle = n.z > 0 ? "#67E8F9" : "#818CF8";
        ctx.beginPath();
        ctx.arc(n.x, n.y, (5.5 + depth * 7) * s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      return true;
    }

    case "sim_dna_biology_3d": {
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, "#042f2e");
      bg.addColorStop(0.5, "#0f172a");
      bg.addColorStop(1, "#020617");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Bokeh celular
      for (let i = 0; i < 16; i += 1) {
        const bx = ((i * 173 + f * 0.8) % w);
        const by = ((i * 227) % h);
        const br = (28 + (i % 4) * 20) * s;
        ctx.fillStyle = i % 2 === 0 ? "rgba(45,212,191,0.08)" : "rgba(56,189,248,0.08)";
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
      }

      // Doble hélice 3D rotando
      const rungs = 24;
      const topY = h * 0.14;
      const spanY = h * 0.68;
      const amp = minD * 0.28;
      for (let i = 0; i < rungs; i += 1) {
        const y = topY + (i / (rungs - 1)) * spanY;
        const ang = i * 0.42 + f * 0.045;
        const x1 = cx + Math.sin(ang) * amp;
        const x2 = cx - Math.sin(ang) * amp;
        const z = Math.cos(ang);
        const lw = (5 + Math.abs(z) * 5) * s;

        ctx.strokeStyle = i % 2 === 0 ? "rgba(250,204,21,0.72)" : "rgba(56,189,248,0.72)";
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.moveTo(x1, y);
        ctx.lineTo(x2, y);
        ctx.stroke();

        const r1 = (16 + z * 7) * s;
        const r2 = (16 - z * 7) * s;
        ctx.fillStyle = "#2DD4BF";
        ctx.beginPath();
        ctx.arc(x1, y, Math.max(6 * s, r1), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#38BDF8";
        ctx.beginPath();
        ctx.arc(x2, y, Math.max(6 * s, r2), 0, Math.PI * 2);
        ctx.fill();
      }
      return true;
    }

    case "sim_anatomy_heart_3d": {
      const bg = ctx.createRadialGradient(cx, cy, 40 * s, cx, cy, h * 0.85);
      bg.addColorStop(0, "#450a0a");
      bg.addColorStop(0.5, "#1f0a12");
      bg.addColorStop(1, "#020617");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Latido doble lub-dub
      const cycle = (f * 0.085) % 1;
      const beat =
        1 +
        0.11 * Math.exp(-Math.pow((cycle - 0.14) * 14, 2)) +
        0.07 * Math.exp(-Math.pow((cycle - 0.3) * 16, 2));

      // Red arterial ECG de fondo
      ctx.strokeStyle = "rgba(248,113,113,0.45)";
      ctx.lineWidth = 4 * s;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 12) {
        const p = ((x / w) * 3 - f * 0.02 + 10) % 1;
        let spike = 0;
        if (p > 0.44 && p < 0.47) spike = -24;
        else if (p >= 0.47 && p < 0.5) spike = 96;
        else if (p >= 0.5 && p < 0.53) spike = -140;
        else if (p >= 0.53 && p < 0.57) spike = 42;
        const yy = h * 0.68 - spike * s;
        if (x === 0) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      }
      ctx.stroke();

      // Corazón estilizado 3D latiendo
      ctx.save();
      ctx.translate(cx, cy - 20 * s);
      ctx.scale(beat, beat);
      const hGlow = ctx.createRadialGradient(-30 * s, -40 * s, 20 * s, 0, 0, 260 * s);
      hGlow.addColorStop(0, "#FCA5A5");
      hGlow.addColorStop(0.35, "#DC2626");
      hGlow.addColorStop(1, "#7F1D1D");
      ctx.fillStyle = hGlow;
      ctx.shadowColor = "rgba(239,68,68,0.65)";
      ctx.shadowBlur = 42 * s;
      ctx.beginPath();
      ctx.moveTo(0, 210 * s);
      ctx.bezierCurveTo(-240 * s, 60 * s, -260 * s, -170 * s, -100 * s, -170 * s);
      ctx.bezierCurveTo(-30 * s, -170 * s, 0, -105 * s, 0, -70 * s);
      ctx.bezierCurveTo(0, -105 * s, 30 * s, -170 * s, 100 * s, -170 * s);
      ctx.bezierCurveTo(260 * s, -170 * s, 240 * s, 60 * s, 0, 210 * s);
      ctx.fill();
      ctx.restore();
      return true;
    }

    case "sim_ocean_depths_3d": {
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, "#0284C7");
      bg.addColorStop(0.32, "#0369A1");
      bg.addColorStop(0.7, "#082F49");
      bg.addColorStop(1, "#020617");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Rayos cáusticos desde superficie
      for (let i = 0; i < 6; i += 1) {
        const rx = w * (0.12 + i * 0.16) + Math.sin(f * 0.025 + i) * 45 * s;
        const g = ctx.createLinearGradient(rx, 0, rx + 80 * s, h * 0.78);
        g.addColorStop(0, "rgba(186,230,253,0.34)");
        g.addColorStop(1, "rgba(186,230,253,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(rx - 40 * s, 0);
        ctx.lineTo(rx + 60 * s, 0);
        ctx.lineTo(rx + 180 * s, h * 0.78);
        ctx.lineTo(rx - 10 * s, h * 0.78);
        ctx.closePath();
        ctx.fill();
      }
      // Burbujas + bioluminiscencia
      for (let i = 0; i < 36; i += 1) {
        const bx = ((i * 97 + Math.sin(f * 0.04 + i) * 35) % w + w) % w;
        const by = ((h - ((f * (2 + (i % 4)) + i * 63) % (h + 80))) + h) % h;
        const br = (3 + (i % 5) * 3.5) * s;
        ctx.strokeStyle = i % 3 === 0 ? "rgba(103,232,249,0.75)" : "rgba(224,242,254,0.45)";
        ctx.lineWidth = 2 * s;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.stroke();
      }
      return true;
    }

    case "sim_ecosystem_forest_3d": {
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, "#14532D");
      bg.addColorStop(0.55, "#052E16");
      bg.addColorStop(1, "#020617");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Rayos solares en el bosque
      const sun = ctx.createRadialGradient(w * 0.25, h * 0.14, 10, w * 0.25, h * 0.14, w * 0.75);
      sun.addColorStop(0, "rgba(254,240,138,0.48)");
      sun.addColorStop(0.5, "rgba(74,222,128,0.12)");
      sun.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = sun;
      ctx.fillRect(0, 0, w, h);

      // Árboles parallax 3 capas
      for (let layer = 0; layer < 3; layer += 1) {
        const count = 8 - layer;
        const color = layer === 0 ? "#064E3B" : layer === 1 ? "#052E16" : "#021B11";
        ctx.fillStyle = color;
        for (let i = 0; i < count; i += 1) {
          const shift = Math.sin(f * (0.01 + layer * 0.005)) * (8 + layer * 10) * s;
          const tx = (i / count) * (w + 180 * s) - 90 * s + shift;
          const tw = (36 + layer * 26) * s;
          ctx.fillRect(tx, h * (0.18 + layer * 0.04), tw, h);
          // Copa
          ctx.beginPath();
          ctx.arc(tx + tw / 2, h * (0.28 + layer * 0.05), tw * 2.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // Polen luminoso flotando
      for (let i = 0; i < 28; i += 1) {
        const px = ((i * 119 + f * 1.1) % w);
        const py = ((i * 157 + Math.sin(f * 0.05 + i) * 40) % h);
        ctx.fillStyle = "rgba(254,240,138,0.58)";
        ctx.beginPath();
        ctx.arc(px, py, (2.5 + (i % 3) * 2) * s, 0, Math.PI * 2);
        ctx.fill();
      }
      return true;
    }

    case "sim_city_skyline_3d": {
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, "#020617");
      bg.addColorStop(0.48, "#1E1B4B");
      bg.addColorStop(0.76, "#312E81");
      bg.addColorStop(1, "#09090B");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      drawStars(ctx, w, h * 0.55, sceneFrame, 90);

      // Rascacielos multicapa con luces encendidas
      const base = h * 0.78;
      for (let i = 0; i < 11; i += 1) {
        const bw = (78 + (i % 4) * 32) * s;
        const bh = (240 + ((i * 73) % 340)) * s;
        const bx = i * 96 * s - 20 * s;
        ctx.fillStyle = i % 2 === 0 ? "#090D1A" : "#0F172A";
        ctx.fillRect(bx, base - bh, bw, bh);
        for (let r = 16; r < bh - 20; r += 26 * s) {
          for (let c = 10; c < bw - 14; c += 22 * s) {
            if ((i * 13 + Math.round(r) + Math.round(c)) % 3 === 0) {
              ctx.fillStyle = (i + Math.round(r)) % 5 === 0 ? "rgba(56,189,248,0.65)" : "rgba(253,224,71,0.58)";
              ctx.fillRect(bx + c, base - bh + r, 10 * s, 14 * s);
            }
          }
        }
      }
      // Estelas de tráfico
      for (let i = 0; i < 10; i += 1) {
        const y = base + (24 + i * 28) * s;
        const x = ((f * (14 + (i % 3) * 7) + i * 190) % (w + 260)) - 130;
        ctx.strokeStyle = i % 2 === 0 ? "rgba(248,113,113,0.75)" : "rgba(254,240,138,0.8)";
        ctx.lineWidth = 4 * s;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 95 * s, y);
        ctx.stroke();
      }
      return true;
    }

    case "sim_architecture_blueprint_3d": {
      ctx.fillStyle = "#082F49";
      ctx.fillRect(0, 0, w, h);
      // Retícula blueprint
      ctx.strokeStyle = "rgba(125,211,252,0.16)";
      ctx.lineWidth = 1.5 * s;
      const grid = 60 * s;
      for (let x = 0; x < w; x += grid) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
      }
      for (let y = 0; y < h; y += grid) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      }
      // Torre isométrica 3D en construcción
      const build = Math.min(1, 0.25 + (sceneFrame / 65) * 0.75);
      const floors = Math.max(2, Math.round(9 * build));
      ctx.save();
      ctx.translate(cx, h * 0.68);
      for (let fl = 0; fl < floors; fl += 1) {
        const yOff = -fl * 68 * s;
        const hw = (170 - fl * 4) * s;
        const hh = 48 * s;
        ctx.fillStyle = fl === floors - 1 ? "rgba(56,189,248,0.34)" : "rgba(14,165,233,0.18)";
        ctx.strokeStyle = "#7DD3FC";
        ctx.lineWidth = 3 * s;
        ctx.beginPath();
        ctx.moveTo(0, yOff - hh);
        ctx.lineTo(hw, yOff);
        ctx.lineTo(0, yOff + hh);
        ctx.lineTo(-hw, yOff);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
      return true;
    }

    case "sim_history_timeline_3d": {
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, "#1C1917");
      bg.addColorStop(0.45, "#451A03");
      bg.addColorStop(0.85, "#78350F");
      bg.addColorStop(1, "#0C0A09");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Sol antiguo cálido
      const glow = ctx.createRadialGradient(cx, h * 0.42, 20, cx, h * 0.42, 340 * s);
      glow.addColorStop(0, "rgba(254,243,199,0.58)");
      glow.addColorStop(0.5, "rgba(245,158,11,0.22)");
      glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      // Pirámide / monumento silueta
      ctx.fillStyle = "#1C1917";
      ctx.beginPath();
      ctx.moveTo(cx - 320 * s, h * 0.72);
      ctx.lineTo(cx - 40 * s, h * 0.36);
      ctx.lineTo(cx + 220 * s, h * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#292524";
      ctx.beginPath();
      ctx.moveTo(cx + 20 * s, h * 0.72);
      ctx.lineTo(cx + 240 * s, h * 0.44);
      ctx.lineTo(cx + 460 * s, h * 0.72);
      ctx.closePath();
      ctx.fill();

      // Eje cronológico luminoso
      const lineY = h * 0.72;
      ctx.strokeStyle = "#FACC15";
      ctx.lineWidth = 6 * s;
      ctx.beginPath();
      ctx.moveTo(80 * s, lineY);
      ctx.lineTo(w - 80 * s, lineY);
      ctx.stroke();
      for (let i = 0; i < 5; i += 1) {
        const mx = 140 * s + i * ((w - 280 * s) / 4);
        const pulse = 1 + 0.2 * Math.sin(f * 0.1 + i);
        ctx.fillStyle = "#FEF08A";
        ctx.beginPath();
        ctx.arc(mx, lineY, 12 * s * pulse, 0, Math.PI * 2);
        ctx.fill();
      }
      return true;
    }

    case "sim_tech_ai_matrix_3d": {
      ctx.fillStyle = "#020617";
      ctx.fillRect(0, 0, w, h);
      // Horizonte de circuitos en perspectiva 3D
      const vpY = h * 0.42;
      ctx.strokeStyle = "rgba(34,211,238,0.34)";
      ctx.lineWidth = 2.5 * s;
      for (let i = -8; i <= 8; i += 1) {
        ctx.beginPath();
        ctx.moveTo(cx + i * 35 * s, vpY);
        ctx.lineTo(cx + i * 190 * s, h);
        ctx.stroke();
      }
      for (let r = 0; r < 12; r += 1) {
        const t = ((r / 12) + (f * 0.015) % (1 / 12));
        const y = vpY + Math.pow(t, 1.8) * (h - vpY);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      // Núcleo AI hexagonal flotante
      ctx.save();
      ctx.translate(cx, h * 0.34);
      ctx.rotate(f * 0.018);
      for (let ring = 0; ring < 3; ring += 1) {
        const rr = (120 + ring * 55) * s;
        ctx.strokeStyle = ring === 0 ? "#22D3EE" : ring === 1 ? "#818CF8" : "rgba(250,204,21,0.55)";
        ctx.lineWidth = (5 - ring) * s;
        ctx.beginPath();
        for (let k = 0; k <= 6; k += 1) {
          const ang = (k / 6) * Math.PI * 2;
          const x = Math.cos(ang) * rr;
          const y = Math.sin(ang) * rr;
          if (k === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.restore();
      return true;
    }

    case "sim_weather_storm_3d": {
      const bg = ctx.createRadialGradient(cx, cy, 40 * s, cx, cy, h * 0.85);
      bg.addColorStop(0, "#1E293B");
      bg.addColorStop(0.5, "#0F172A");
      bg.addColorStop(1, "#020617");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Espiral de huracán 3D
      ctx.save();
      ctx.translate(cx, cy);
      for (let arm = 0; arm < 5; arm += 1) {
        const baseAng = (arm / 5) * Math.PI * 2 + f * 0.04;
        ctx.strokeStyle = arm % 2 === 0 ? "rgba(186,230,253,0.45)" : "rgba(148,163,184,0.38)";
        ctx.lineWidth = 34 * s;
        ctx.lineCap = "round";
        ctx.beginPath();
        for (let step = 0; step < 32; step += 1) {
          const t = step / 31;
          const ang = baseAng + t * 2.8;
          const rad = (52 + t * 340) * s;
          const px = Math.cos(ang) * rad;
          const py = Math.sin(ang) * rad * 0.72;
          if (step === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      // Ojo del huracán
      ctx.fillStyle = "#082F49";
      ctx.beginPath();
      ctx.arc(0, 0, 48 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Relámpago breve determinista
      if (sceneFrame % 43 === 0 || sceneFrame % 43 === 1) {
        ctx.fillStyle = "rgba(224,242,254,0.38)";
        ctx.fillRect(0, 0, w, h);
      }
      return true;
    }

    case "sim_christmas_clock_3d": {
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, "#020617");
      sky.addColorStop(0.5, "#0B1D3A");
      sky.addColorStop(1, "#1E293B");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      drawStars(ctx, w, h, sceneFrame, 120);

      // Aurora invernal sutil
      const auroraGrad = ctx.createLinearGradient(0, h * 0.12, w, h * 0.36);
      auroraGrad.addColorStop(0, "rgba(16,185,129,0)");
      auroraGrad.addColorStop(0.4, "rgba(16,185,129,0.22)");
      auroraGrad.addColorStop(0.7, "rgba(56,189,248,0.18)");
      auroraGrad.addColorStop(1, "rgba(220,38,38,0)");
      ctx.fillStyle = auroraGrad;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.24);
      for (let x = 0; x <= w; x += 60 * s) {
        const y = h * 0.2 + Math.sin(x * 0.008 + f * 0.04) * 44 * s;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h * 0.42);
      ctx.lineTo(0, h * 0.42);
      ctx.closePath();
      ctx.fill();

      // Reloj gigante navideño en zona superior-derecha
      const clkX = w * 0.64;
      const clkY = h * 0.36;
      const clkR = w * 0.33;
      const urgencyPulse = 0.5 + 0.5 * Math.sin(f * 0.28);

      const halo = ctx.createRadialGradient(clkX, clkY, clkR * 0.4, clkX, clkY, clkR * 1.45);
      halo.addColorStop(0, `rgba(250,204,21,${0.25 + urgencyPulse * 0.18})`);
      halo.addColorStop(0.6, `rgba(220,38,38,${0.18 + urgencyPulse * 0.12})`);
      halo.addColorStop(1, "rgba(220,38,38,0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(clkX, clkY, clkR * 1.45, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(clkX, clkY);
      // Aro exterior carmesí y dorado
      ctx.fillStyle = "#991B1B";
      ctx.strokeStyle = "#FACC15";
      ctx.lineWidth = 14 * s;
      ctx.beginPath();
      ctx.arc(0, 0, clkR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Esfera crema luminosa
      const faceGrad = ctx.createRadialGradient(0, -clkR * 0.2, clkR * 0.1, 0, 0, clkR * 0.88);
      faceGrad.addColorStop(0, "#FFFBEB");
      faceGrad.addColorStop(1, "#FDE68A");
      ctx.fillStyle = faceGrad;
      ctx.strokeStyle = "#0F172A";
      ctx.lineWidth = 8 * s;
      ctx.beginPath();
      ctx.arc(0, 0, clkR * 0.87, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Marcas de horas
      for (let i = 0; i < 12; i += 1) {
        const ang = (i / 12) * Math.PI * 2 - Math.PI / 2;
        const inner = i % 3 === 0 ? clkR * 0.66 : clkR * 0.72;
        const outer = clkR * 0.81;
        ctx.strokeStyle = i === 0 ? "#DC2626" : "#0F172A";
        ctx.lineWidth = (i % 3 === 0 ? 11 : 6) * s;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * inner, Math.sin(ang) * inner);
        ctx.lineTo(Math.cos(ang) * outer, Math.sin(ang) * outer);
        ctx.stroke();
      }

      // Manecillas girando frenéticamente
      const minAng = f * 0.06 - Math.PI / 2;
      const secAng = f * 0.35 - Math.PI / 2;
      ctx.strokeStyle = "#0F172A";
      ctx.lineWidth = 14 * s;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(minAng) * clkR * 0.56, Math.sin(minAng) * clkR * 0.56);
      ctx.stroke();

      ctx.strokeStyle = "#DC2626";
      ctx.lineWidth = 9 * s;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(secAng) * clkR * 0.72, Math.sin(secAng) * clkR * 0.72);
      ctx.stroke();

      ctx.fillStyle = "#FACC15";
      ctx.strokeStyle = "#0F172A";
      ctx.lineWidth = 5 * s;
      ctx.beginPath();
      ctx.arc(0, 0, 18 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Nieve en el suelo
      ctx.fillStyle = "#E2E8F0";
      ctx.beginPath();
      ctx.moveTo(0, h * 0.84);
      ctx.quadraticCurveTo(w * 0.5, h * 0.79, w, h * 0.85);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();
      return true;
    }

    case "sim_christmas_rooftops_whip_3d": {
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, "#020617");
      sky.addColorStop(0.55, "#0F294A");
      sky.addColorStop(1, "#1E3A5F");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      drawStars(ctx, w, h, sceneFrame, 90);

      // Luna llena invernal
      ctx.fillStyle = "#FEF9C3";
      ctx.shadowColor = "#FEF08A";
      ctx.shadowBlur = 45 * s;
      ctx.beginPath();
      ctx.arc(w * 0.82, h * 0.16, 62 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Capa 1: colinas nevadas lejanas en whip-pan
      const hillShift = (f * 14 * s) % (w * 0.8);
      ctx.fillStyle = "#334155";
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = -w; x <= w * 2; x += w * 0.4) {
        const px = x - hillShift;
        ctx.quadraticCurveTo(px + w * 0.2, h * 0.52, px + w * 0.4, h * 0.62);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      // Capa 2: pinos silueta rápidos
      const pineSpan = 160 * s;
      const pineShift = (f * 26 * s) % pineSpan;
      for (let i = -1; i < Math.ceil(w / pineSpan) + 2; i += 1) {
        const px = i * pineSpan - pineShift;
        const ph = (130 + ((i * 37) & 3) * 28) * s;
        const py = h * 0.68;
        ctx.fillStyle = "#0F172A";
        ctx.beginPath();
        ctx.moveTo(px, py - ph);
        ctx.lineTo(px - 46 * s, py + 40 * s);
        ctx.lineTo(px + 46 * s, py + 40 * s);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#E2E8F0";
        ctx.beginPath();
        ctx.moveTo(px, py - ph);
        ctx.lineTo(px - 20 * s, py - ph * 0.56);
        ctx.lineTo(px + 20 * s, py - ph * 0.56);
        ctx.closePath();
        ctx.fill();
      }

      // Capa 3: casas navideñas pasando en whip-pan muy rápido
      const houseSpan = 340 * s;
      const houseShift = (f * 46 * s) % houseSpan;
      for (let i = -1; i < Math.ceil(w / houseSpan) + 2; i += 1) {
        const hx = i * houseSpan - houseShift;
        const hw = 250 * s;
        const hh = 210 * s;
        const hy = h * 0.8 - hh;
        const wallColor = i % 2 === 0 ? "#7F1D1D" : "#1E293B";

        // Cuerpo de la casa
        ctx.fillStyle = wallColor;
        ctx.strokeStyle = "#020617";
        ctx.lineWidth = 5 * s;
        ctx.fillRect(hx, hy, hw, hh);
        ctx.strokeRect(hx, hy, hw, hh);

        // Chimenea + humo veloz
        ctx.fillStyle = "#475569";
        ctx.fillRect(hx + hw * 0.68, hy - 86 * s, 40 * s, 72 * s);
        ctx.fillStyle = "rgba(226,232,240,0.45)";
        ctx.beginPath();
        ctx.ellipse(hx + hw * 0.68 - 36 * s, hy - 98 * s, 44 * s, 14 * s, -0.1, 0, Math.PI * 2);
        ctx.fill();

        // Techo nevado triangular
        ctx.fillStyle = "#F8FAFC";
        ctx.strokeStyle = "#0F172A";
        ctx.lineWidth = 6 * s;
        ctx.beginPath();
        ctx.moveTo(hx - 24 * s, hy + 8 * s);
        ctx.lineTo(hx + hw * 0.5, hy - 102 * s);
        ctx.lineTo(hx + hw + 24 * s, hy + 8 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Guirnalda de luces de colores en alero
        const bulbColors = ["#FACC15", "#EF4444", "#22C55E", "#38BDF8"];
        for (let b = 0; b < 6; b += 1) {
          const bx = hx + 16 * s + b * 44 * s;
          ctx.fillStyle = bulbColors[(b + Math.floor(f * 0.25)) % bulbColors.length];
          ctx.beginPath();
          ctx.arc(bx, hy + 16 * s, 7 * s, 0, Math.PI * 2);
          ctx.fill();
        }

        // Ventanas cálidas doradas
        ctx.fillStyle = "#FDE047";
        ctx.shadowColor = "#FACC15";
        ctx.shadowBlur = 18 * s;
        ctx.fillRect(hx + 34 * s, hy + 56 * s, 68 * s, 68 * s);
        ctx.fillRect(hx + 146 * s, hy + 56 * s, 68 * s, 68 * s);
        ctx.shadowBlur = 0;
        ctx.strokeStyle = "#0F172A";
        ctx.lineWidth = 5 * s;
        ctx.strokeRect(hx + 34 * s, hy + 56 * s, 68 * s, 68 * s);
        ctx.strokeRect(hx + 146 * s, hy + 56 * s, 68 * s, 68 * s);
      }

      // Piso nevado + estelas horizontales de motion blur
      ctx.fillStyle = "#F1F5F9";
      ctx.fillRect(0, h * 0.8, w, h * 0.2);
      ctx.strokeStyle = "rgba(255,255,255,0.45)";
      for (let l = 0; l < 10; l += 1) {
        const ly = h * 0.16 + l * (h * 0.068);
        const lx = w - ((f * (60 + l * 9) * s + l * 210) % (w + 420 * s));
        ctx.lineWidth = (l % 2 === 0 ? 5 : 2.5) * s;
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.lineTo(lx + (180 + (l % 3) * 100) * s, ly);
        ctx.stroke();
      }
      return true;
    }

    case "sim_santa_sleigh_hypersonic_3d": {
      const sky = ctx.createLinearGradient(0, 0, w, h);
      sky.addColorStop(0, "#020617");
      sky.addColorStop(0.55, "#0C244A");
      sky.addColorStop(1, "#1D4ED8");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      drawStars(ctx, w, h, sceneFrame * 2, 130);

      const bankAngle = Math.sin(f * 0.08) * 0.16;
      // Horizonte inclinado en curva
      ctx.save();
      ctx.translate(cx, h * 0.78);
      ctx.rotate(bankAngle);
      ctx.fillStyle = "#0F172A";
      ctx.fillRect(-w, 0, w * 2, h);
      const horizGlow = ctx.createLinearGradient(0, -140 * s, 0, 20 * s);
      horizGlow.addColorStop(0, "rgba(56,189,248,0)");
      horizGlow.addColorStop(1, "rgba(56,189,248,0.42)");
      ctx.fillStyle = horizGlow;
      ctx.fillRect(-w, -140 * s, w * 2, 160 * s);
      ctx.restore();

      // Cohete plateado quedando atrás a la izquierda
      const rocketX = w * 0.24 - (f % 45) * 1.8 * s;
      const rocketY = h * 0.61 + Math.sin(f * 0.14) * 10 * s;
      ctx.save();
      ctx.translate(rocketX, rocketY);
      ctx.rotate(-0.18 + bankAngle * 0.4);
      // Flama del cohete
      ctx.fillStyle = "#FB923C";
      ctx.beginPath();
      ctx.moveTo(-40 * s, -12 * s);
      ctx.lineTo(-125 * s - Math.sin(f * 0.9) * 20 * s, 0);
      ctx.lineTo(-40 * s, 12 * s);
      ctx.closePath();
      ctx.fill();
      // Fuselaje
      ctx.fillStyle = "#E2E8F0";
      ctx.strokeStyle = "#0F172A";
      ctx.lineWidth = 5 * s;
      ctx.beginPath();
      ctx.moveTo(-42 * s, -18 * s);
      ctx.lineTo(36 * s, -18 * s);
      ctx.quadraticCurveTo(86 * s, 0, 36 * s, 18 * s);
      ctx.lineTo(-42 * s, 18 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Aletas rojas
      ctx.fillStyle = "#EF4444";
      ctx.beginPath();
      ctx.moveTo(-22 * s, -18 * s);
      ctx.lineTo(-48 * s, -40 * s);
      ctx.lineTo(-42 * s, -18 * s);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-22 * s, 18 * s);
      ctx.lineTo(-48 * s, 40 * s);
      ctx.lineTo(-42 * s, 18 * s);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Trineo rojo y dorado hipersónico con estela plasma y cono Mach
      const slX = w * 0.62 + Math.sin(f * 0.11) * 28 * s;
      const slY = h * 0.42 + Math.cos(f * 0.09) * 24 * s;
      ctx.save();
      ctx.translate(slX, slY);
      ctx.rotate(bankAngle * 1.45 - 0.1);

      // Estela dorada y cian
      const trailGrad = ctx.createLinearGradient(-460 * s, 0, 20 * s, 0);
      trailGrad.addColorStop(0, "rgba(56,189,248,0)");
      trailGrad.addColorStop(0.55, "rgba(56,189,248,0.45)");
      trailGrad.addColorStop(1, "rgba(253,224,71,0.9)");
      ctx.fillStyle = trailGrad;
      ctx.beginPath();
      ctx.moveTo(0, -48 * s);
      ctx.lineTo(-520 * s, -110 * s);
      ctx.lineTo(-520 * s, 110 * s);
      ctx.lineTo(0, 48 * s);
      ctx.closePath();
      ctx.fill();

      // Trineo estilizado
      ctx.fillStyle = "#DC2626";
      ctx.strokeStyle = "#0F172A";
      ctx.lineWidth = 8 * s;
      ctx.beginPath();
      ctx.moveTo(-130 * s, 40 * s);
      ctx.lineTo(-150 * s, -54 * s);
      ctx.quadraticCurveTo(-80 * s, -36 * s, -40 * s, -4 * s);
      ctx.lineTo(120 * s, -4 * s);
      ctx.quadraticCurveTo(175 * s, -22 * s, 165 * s, -74 * s);
      ctx.quadraticCurveTo(212 * s, -40 * s, 164 * s, 44 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Saco de regalos
      ctx.fillStyle = "#92400E";
      ctx.beginPath();
      ctx.ellipse(-86 * s, -42 * s, 46 * s, 54 * s, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Patines dorados
      ctx.strokeStyle = "#FACC15";
      ctx.lineWidth = 14 * s;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-150 * s, 74 * s);
      ctx.lineTo(172 * s, 74 * s);
      ctx.quadraticCurveTo(234 * s, 74 * s, 214 * s, 12 * s);
      ctx.stroke();

      // Cono de choque Mach brillante en la punta
      ctx.strokeStyle = "rgba(224,242,254,0.88)";
      ctx.lineWidth = 12 * s;
      ctx.beginPath();
      ctx.moveTo(228 * s, 0);
      ctx.lineTo(-40 * s, -220 * s);
      ctx.moveTo(228 * s, 0);
      ctx.lineTo(-40 * s, 220 * s);
      ctx.stroke();

      ctx.strokeStyle = "rgba(250,204,21,0.75)";
      ctx.lineWidth = 6 * s;
      ctx.beginPath();
      ctx.arc(210 * s, 0, 128 * s, -0.95, 0.95);
      ctx.stroke();
      ctx.restore();
      return true;
    }

    case "sim_reindeer_airwall_3d": {
      const bg = ctx.createRadialGradient(w * 0.72, h * 0.44, 40 * s, w * 0.5, h * 0.5, h * 0.9);
      bg.addColorStop(0, "#7C2D12");
      bg.addColorStop(0.35, "#0C244A");
      bg.addColorStop(1, "#020617");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      drawStars(ctx, w, h, sceneFrame, 75);

      const impactPulse = 0.5 + 0.5 * Math.sin(f * 0.45);
      const wallX = w * 0.78;

      // Pared de aire (arco de choque blanco-cian-naranja)
      const wallGlow = ctx.createLinearGradient(wallX - 180 * s, 0, wallX + 90 * s, 0);
      wallGlow.addColorStop(0, "rgba(56,189,248,0)");
      wallGlow.addColorStop(0.55, "rgba(224,242,254,0.85)");
      wallGlow.addColorStop(0.8, "rgba(251,146,60,0.85)");
      wallGlow.addColorStop(1, "rgba(239,68,68,0)");
      ctx.fillStyle = wallGlow;
      ctx.beginPath();
      ctx.moveTo(wallX - 160 * s, 0);
      ctx.quadraticCurveTo(wallX + 60 * s, h * 0.45, wallX - 160 * s, h);
      ctx.lineTo(wallX + 95 * s, h);
      ctx.lineTo(wallX + 95 * s, 0);
      ctx.closePath();
      ctx.fill();

      // Anillos de onda expansiva en el punto de impacto
      for (let r = 0; r < 3; r += 1) {
        const p = (f * 0.045 + r * 0.33) % 1;
        ctx.strokeStyle = r === 1 ? "#FDE047" : "#38BDF8";
        ctx.lineWidth = (1 - p) * 14 * s;
        ctx.globalAlpha = (1 - p) * 0.78;
        ctx.beginPath();
        ctx.arc(wallX - 24 * s, h * 0.44, (60 + p * 380) * s, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // 3 renos estilizados con reacción física exagerada
      const reindeerList = [
        { rx: w * 0.62, ry: h * 0.36, sc: 1.05, leader: true, phase: 0 },
        { rx: w * 0.50, ry: h * 0.50, sc: 0.92, leader: false, phase: 1.4 },
        { rx: w * 0.60, ry: h * 0.61, sc: 0.85, leader: false, phase: 2.7 },
      ];
      for (const rd of reindeerList) {
        const recoilX = -Math.abs(Math.sin(f * 0.25 + rd.phase)) * 68 * s;
        const spin = Math.sin(f * 0.32 + rd.phase) * 0.48 - 0.25;
        ctx.save();
        ctx.translate(rd.rx + recoilX, rd.ry + Math.sin(f * 0.2 + rd.phase) * 18 * s);
        ctx.rotate(spin);
        ctx.scale(rd.sc * (1 + impactPulse * 0.06), rd.sc * (1 - impactPulse * 0.08));

        // Cuerpo
        ctx.fillStyle = "#92400E";
        ctx.strokeStyle = "#0F172A";
        ctx.lineWidth = 6 * s;
        ctx.beginPath();
        ctx.ellipse(0, 0, 56 * s, 26 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Patas agitándose hacia atrás
        ctx.strokeStyle = "#78350F";
        ctx.lineWidth = 10 * s;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(-34 * s, 18 * s);
        ctx.lineTo(-78 * s, 54 * s);
        ctx.moveTo(-18 * s, 22 * s);
        ctx.lineTo(-56 * s, 60 * s);
        ctx.moveTo(26 * s, 18 * s);
        ctx.lineTo(14 * s, 58 * s);
        ctx.stroke();

        // Cabeza + cuello
        ctx.fillStyle = "#92400E";
        ctx.strokeStyle = "#0F172A";
        ctx.lineWidth = 6 * s;
        ctx.beginPath();
        ctx.ellipse(54 * s, -34 * s, 26 * s, 18 * s, -0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Astas
        ctx.strokeStyle = "#FDE68A";
        ctx.lineWidth = 5 * s;
        ctx.beginPath();
        ctx.moveTo(48 * s, -48 * s);
        ctx.lineTo(38 * s, -84 * s);
        ctx.moveTo(42 * s, -68 * s);
        ctx.lineTo(62 * s, -78 * s);
        ctx.moveTo(42 * s, -64 * s);
        ctx.lineTo(24 * s, -72 * s);
        ctx.stroke();

        // Nariz roja brillante en el líder
        if (rd.leader) {
          ctx.fillStyle = "#EF4444";
          ctx.shadowColor = "#EF4444";
          ctx.shadowBlur = 24 * s;
          ctx.beginPath();
          ctx.arc(82 * s, -38 * s, 11 * s, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
        }
        ctx.restore();
      }
      return true;
    }

    case "sim_christmas_magic_calm_3d": {
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, "#0F172A");
      sky.addColorStop(0.55, "#1E293B");
      sky.addColorStop(0.86, "#451A03");
      sky.addColorStop(1, "#78350F");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      drawStars(ctx, w, h, sceneFrame * 0.4, 140);

      // Luna cálida y serena
      const moonGrad = ctx.createRadialGradient(w * 0.5, h * 0.24, 16 * s, w * 0.5, h * 0.24, 240 * s);
      moonGrad.addColorStop(0, "rgba(254,249,195,0.95)");
      moonGrad.addColorStop(0.32, "rgba(253,224,71,0.35)");
      moonGrad.addColorStop(1, "rgba(253,224,71,0)");
      ctx.fillStyle = moonGrad;
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.24, 240 * s, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#FEF9C3";
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.24, 68 * s, 0, Math.PI * 2);
      ctx.fill();

      // Orbes dorados ("imaginación") elevándose suavemente desde el pueblo
      for (let i = 0; i < 36; i += 1) {
        const bx = ((i * 73 + 29) % 100) / 100;
        const speed = 0.004 + (i % 4) * 0.0014;
        const p = (f * speed + i * 0.11) % 1;
        const ox = bx * w + Math.sin(f * 0.03 + i) * 28 * s;
        const oy = h * (0.88 - p * 0.8);
        const rad = (5 + (i % 4) * 3.5) * s;
        const alpha = Math.sin(p * Math.PI) * 0.85;
        ctx.fillStyle = `rgba(253,224,71,${alpha.toFixed(2)})`;
        ctx.shadowColor = "#FACC15";
        ctx.shadowBlur = 18 * s;
        ctx.beginPath();
        ctx.arc(ox, oy, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.shadowBlur = 0;

      // Pueblo nevado sereno abajo
      ctx.fillStyle = "#E2E8F0";
      ctx.beginPath();
      ctx.moveTo(0, h * 0.83);
      ctx.quadraticCurveTo(w * 0.5, h * 0.77, w, h * 0.84);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();

      const cottages = [0.1, 0.28, 0.5, 0.72, 0.88];
      for (let i = 0; i < cottages.length; i += 1) {
        const gx = w * cottages[i];
        const gy = h * 0.81 - (i % 2) * 18 * s;
        ctx.fillStyle = "#1E293B";
        ctx.fillRect(gx - 38 * s, gy - 42 * s, 76 * s, 56 * s);
        ctx.fillStyle = "#F8FAFC";
        ctx.beginPath();
        ctx.moveTo(gx - 48 * s, gy - 40 * s);
        ctx.lineTo(gx, gy - 82 * s);
        ctx.lineTo(gx + 48 * s, gy - 40 * s);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#FDE047";
        ctx.shadowColor = "#FACC15";
        ctx.shadowBlur = 14 * s;
        ctx.fillRect(gx - 12 * s, gy - 26 * s, 24 * s, 24 * s);
        ctx.shadowBlur = 0;
      }
      return true;
    }

    case "sim_christmas_finale_3d": {
      const bg = ctx.createRadialGradient(cx, h * 0.48, 60 * s, cx, h * 0.5, h * 0.85);
      bg.addColorStop(0, "#1E3A5F");
      bg.addColorStop(0.55, "#0F172A");
      bg.addColorStop(1, "#020617");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Bokeh cálido festivo (dorado, esmeralda, rojo)
      const bokehColors = [
        "rgba(250,204,21,0.22)",
        "rgba(16,185,129,0.18)",
        "rgba(239,68,68,0.18)",
        "rgba(254,240,138,0.16)",
      ];
      for (let i = 0; i < 20; i += 1) {
        const bx = (((i * 151 + 43) % 100) / 100) * w + Math.sin(f * 0.025 + i) * 18 * s;
        const by = (((i * 97 + 19) % 86) / 100) * h + Math.cos(f * 0.02 + i) * 14 * s;
        const br = (36 + (i % 4) * 26) * s;
        ctx.fillStyle = bokehColors[i % bokehColors.length];
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
      }

      // Guirnalda superior luminosa
      ctx.strokeStyle = "#0F172A";
      ctx.lineWidth = 6 * s;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.06);
      ctx.quadraticCurveTo(w * 0.5, h * 0.14, w, h * 0.06);
      ctx.stroke();

      const stringColors = ["#FACC15", "#EF4444", "#22C55E", "#38BDF8"];
      for (let i = 0; i < 11; i += 1) {
        const t = i / 10;
        const lx = t * w;
        const ly = (1 - t) * (1 - t) * h * 0.06 + 2 * (1 - t) * t * h * 0.14 + t * t * h * 0.06;
        const glow = 0.65 + 0.35 * Math.sin(f * 0.18 + i);
        const col = stringColors[i % stringColors.length];
        ctx.fillStyle = col;
        ctx.globalAlpha = glow;
        ctx.shadowColor = col;
        ctx.shadowBlur = 20 * s;
        ctx.beginPath();
        ctx.arc(lx, ly + 8 * s, 12 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;

      // Siluetas de pinos nevados en esquinas inferiores
      const drawCornerPine = (px: number, py: number, ps: number) => {
        ctx.fillStyle = "#064E3B";
        for (let tier = 0; tier < 3; tier += 1) {
          const tw = (120 - tier * 24) * ps * s;
          const ty = py - tier * 68 * ps * s;
          ctx.beginPath();
          ctx.moveTo(px, ty - 110 * ps * s);
          ctx.lineTo(px - tw, ty);
          ctx.lineTo(px + tw, ty);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = "#E2E8F0";
          ctx.beginPath();
          ctx.moveTo(px, ty - 110 * ps * s);
          ctx.lineTo(px - tw * 0.42, ty - 62 * ps * s);
          ctx.lineTo(px + tw * 0.42, ty - 62 * ps * s);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = "#064E3B";
        }
      };
      drawCornerPine(w * 0.08, h * 0.96, 1.15);
      drawCornerPine(w * 0.92, h * 0.96, 1.15);

      // Suelo nevado cálido
      ctx.fillStyle = "#E2E8F0";
      ctx.beginPath();
      ctx.moveTo(0, h * 0.85);
      ctx.quadraticCurveTo(w * 0.5, h * 0.81, w, h * 0.85);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();
      return true;
    }

    case "sim_mystery_lighthouse_3d": {
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, "#020617");
      sky.addColorStop(0.45, "#0B192C");
      sky.addColorStop(0.75, "#1E293B");
      sky.addColorStop(1, "#090D16");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      drawStars(ctx, w, h, sceneFrame * 0.5, 90);

      // Nubes densas de tormenta
      for (let i = 0; i < 6; i += 1) {
        const nx = ((i * 230 + f * (1.2 + i * 0.25)) % (w + 480)) - 240;
        const ny = h * (0.1 + (i % 3) * 0.08);
        ctx.fillStyle = "rgba(15,23,42,0.72)";
        ctx.beginPath();
        ctx.ellipse(nx, ny, 240 * s, 68 * s, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Acantilado rocoso
      ctx.fillStyle = "#0F172A";
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, h * 0.68);
      ctx.quadraticCurveTo(w * 0.24, h * 0.58, w * 0.42, h * 0.62);
      ctx.lineTo(w * 0.62, h * 0.72);
      ctx.lineTo(w, h * 0.74);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      // Torre del faro (icónico a rayas oscuras/crema)
      const lx = w * 0.34;
      const baseY = h * 0.62;
      const topY = h * 0.26;
      const lh = baseY - topY;
      ctx.fillStyle = "#CBD5E1";
      ctx.strokeStyle = "#020617";
      ctx.lineWidth = 6 * s;
      ctx.beginPath();
      ctx.moveTo(lx - 58 * s, baseY);
      ctx.lineTo(lx - 34 * s, topY);
      ctx.lineTo(lx + 34 * s, topY);
      ctx.lineTo(lx + 58 * s, baseY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Franjas carmesí apagadas
      for (let st = 0; st < 3; st += 1) {
        const y0 = topY + lh * (0.16 + st * 0.28);
        const y1 = y0 + lh * 0.12;
        const w0 = (34 + (st * 0.28 + 0.16) * 24) * s;
        const w1 = (34 + (st * 0.28 + 0.28) * 24) * s;
        ctx.fillStyle = "#7F1D1D";
        ctx.beginPath();
        ctx.moveTo(lx - w0, y0);
        ctx.lineTo(lx + w0, y0);
        ctx.lineTo(lx + w1, y1);
        ctx.lineTo(lx - w1, y1);
        ctx.closePath();
        ctx.fill();
      }

      // Haz volumétrico rotatorio dramático
      const beamSweep = Math.sin(f * 0.045) * 0.36;
      ctx.save();
      ctx.translate(lx, topY - 12 * s);
      ctx.rotate(beamSweep);
      const beam = ctx.createLinearGradient(0, 0, w * 0.9, 0);
      beam.addColorStop(0, "rgba(254,240,138,0.68)");
      beam.addColorStop(0.35, "rgba(253,224,71,0.22)");
      beam.addColorStop(1, "rgba(253,224,71,0)");
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(0, -14 * s);
      ctx.lineTo(w * 0.95, -180 * s);
      ctx.lineTo(w * 0.95, 180 * s);
      ctx.lineTo(0, 14 * s);
      ctx.closePath();
      ctx.fill();
      // Cúpula encendida
      ctx.fillStyle = "#FEF08A";
      ctx.shadowColor = "#FACC15";
      ctx.shadowBlur = 40 * s;
      ctx.beginPath();
      ctx.arc(0, 0, 22 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.restore();

      // Linterna / cúpula superior
      ctx.fillStyle = "#1E293B";
      ctx.beginPath();
      ctx.moveTo(lx - 42 * s, topY - 26 * s);
      ctx.lineTo(lx, topY - 62 * s);
      ctx.lineTo(lx + 42 * s, topY - 26 * s);
      ctx.closePath();
      ctx.fill();

      // Océano agitado + niebla baja
      for (let wave = 0; wave < 4; wave += 1) {
        const wy = h * (0.72 + wave * 0.068);
        ctx.fillStyle = wave % 2 === 0 ? "#0C4A6E" : "#082F49";
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let x = 0; x <= w; x += 40 * s) {
          const y = wy + Math.sin(x * 0.012 + f * (0.06 + wave * 0.02) + wave * 1.4) * (14 + wave * 4) * s;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();
      }
      const mist = ctx.createLinearGradient(0, h * 0.6, 0, h * 0.9);
      mist.addColorStop(0, "rgba(148,163,184,0)");
      mist.addColorStop(0.5, "rgba(148,163,184,0.2)");
      mist.addColorStop(1, "rgba(2,6,23,0.45)");
      ctx.fillStyle = mist;
      ctx.fillRect(0, h * 0.6, w, h * 0.35);
      return true;
    }

    default:
      return false;
  }
}

