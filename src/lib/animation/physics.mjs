/**
 * IAvideoPlataform Motor 5.0 — Hito 3: Deterministic Physics Engine.
 * Integrador sub-paso fijo (dt = 1/120 s) y emisores de partículas 100% reproducibles.
 * PROHIBIDO Math.random(): usa PRNG sembrado `mulberry32`.
 */

export function createSeededRandom(seedInput = 42) {
  let state = 0;
  if (typeof seedInput === "number" && Number.isFinite(seedInput)) {
    state = Math.floor(seedInput) >>> 0;
  } else {
    const s = String(seedInput);
    for (let i = 0; i < s.length; i += 1) {
      state = (Math.imul(state, 31) + s.charCodeAt(i)) >>> 0;
    }
  }
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

/**
 * Simula un cuerpo rígido 2D con gravedad, arrastre aéreo, rebotes con restitución,
 * fricción en el suelo y rotación angular. Devuelve estado en `tSec` y lista de impactos.
 */
export function simulateRigidBody(spec, tSec) {
  const startX = Number(spec?.x ?? 540);
  const startY = Number(spec?.y ?? 1200);
  const initVx = Number(spec?.vx ?? 0);
  const initVy = Number(spec?.vy ?? 0);
  const gravity = Number(spec?.gravity ?? 1520);
  const drag = Number(spec?.drag ?? 0.08);
  const restitution = clamp(Number(spec?.restitution ?? 0.62), 0.05, 0.95);
  const friction = clamp(Number(spec?.friction ?? 0.78), 0.1, 0.99);
  const radius = Math.max(8, Number(spec?.radius ?? 26));
  const floorY = Number(spec?.floorY ?? 1500);
  const minX = spec?.minX !== undefined ? Number(spec.minX) : null;
  const maxX = spec?.maxX !== undefined ? Number(spec.maxX) : null;
  const initRotDeg = Number(spec?.rotationDeg ?? 0);
  const initAngularVel = Number(spec?.angularVelDeg ?? initVx * 0.65);

  const clampedT = Math.max(0, Number(tSec) || 0);
  const dt = 1 / 120;
  const steps = Math.floor(clampedT / dt);

  let x = startX;
  let y = startY;
  let vx = initVx;
  let vy = initVy;
  let rotationDeg = initRotDeg;
  let omega = initAngularVel;
  const impacts = [];

  for (let i = 1; i <= steps; i += 1) {
    const timeSec = i * dt;
    vy += gravity * dt;
    vx *= Math.max(0, 1 - drag * dt);
    vy *= Math.max(0, 1 - drag * dt);

    x += vx * dt;
    y += vy * dt;
    rotationDeg += omega * dt;

    // Colisión con suelo
    if (y + radius >= floorY) {
      y = floorY - radius;
      if (Math.abs(vy) > 65) {
        const intensity = clamp(Math.abs(vy) / 900, 0.15, 1.0);
        impacts.push({ timeSec, x, y: floorY, intensity, surface: "floor" });
        vy = -vy * restitution;
        vx *= friction;
        omega = vx * 0.75;
      } else {
        vy = 0;
        vx *= Math.max(0, 1 - 4.2 * dt);
        omega = vx * 0.65;
      }
    }

    // Paredes opcionales
    if (minX !== null && x - radius < minX) {
      x = minX + radius;
      if (Math.abs(vx) > 45) {
        impacts.push({
          timeSec,
          x: minX,
          y,
          intensity: clamp(Math.abs(vx) / 800, 0.15, 1.0),
          surface: "wall_left",
        });
      }
      vx = Math.abs(vx) * restitution;
      omega *= -0.7;
    } else if (maxX !== null && x + radius > maxX) {
      x = maxX - radius;
      if (Math.abs(vx) > 45) {
        impacts.push({
          timeSec,
          x: maxX,
          y,
          intensity: clamp(Math.abs(vx) / 800, 0.15, 1.0),
          surface: "wall_right",
        });
      }
      vx = -Math.abs(vx) * restitution;
      omega *= -0.7;
    }
  }

  const heightAboveFloor = Math.max(0, floorY - (y + radius));
  return {
    x,
    y,
    vx,
    vy,
    rotationDeg,
    radius,
    floorY,
    heightAboveFloor,
    grounded: heightAboveFloor <= 2,
    impacts,
  };
}

/**
 * Simula partículas físicas deterministas para todos los emisores activos en `frame`.
 * Tipos soportados: `dust` | `smoke` | `fire` | `sparks` | `debris`.
 */
export function simulateParticles(emitters, frame, fps = 30) {
  if (!Array.isArray(emitters) || emitters.length === 0) return [];
  const tNow = frame / Math.max(1, fps);
  const particles = [];

  for (let ei = 0; ei < emitters.length; ei += 1) {
    const em = emitters[ei];
    const type = em.type || "dust";
    const startSec = Number(em.startSec ?? (em.start_ms ?? 0) / 1000);
    const age = tNow - startSec;
    const lifetime = Math.max(0.18, Number(em.lifetimeSec ?? (type === "smoke" ? 1.4 : type === "fire" ? 0.9 : 0.75)));
    if (age < 0 || age > lifetime) continue;

    const count = Math.min(40, Math.max(1, Math.round(Number(em.count ?? 12))));
    const originX = Number(em.x ?? 540);
    const originY = Number(em.y ?? 1400);
    const floorY = em.floorY !== undefined ? Number(em.floorY) : originY + 18;
    const rng = createSeededRandom(`${em.id || ei}_${type}_${Math.round(originX)}_${Math.round(originY)}`);

    for (let i = 0; i < count; i += 1) {
      const u = age / lifetime;
      const spread = rng();
      const speedSeed = 0.55 + rng() * 0.95;
      const sizeSeed = 0.65 + rng() * 0.8;

      if (type === "dust") {
        const angle = -Math.PI * (0.12 + spread * 0.76);
        const speed = (95 + spread * 145) * speedSeed;
        const x = originX + Math.cos(angle) * speed * age * 1.1;
        const y = originY + Math.sin(angle) * speed * age + 180 * age * age;
        const r = (9 + u * 22) * sizeSeed;
        const opacity = (1 - u) * 0.52;
        particles.push({
          id: `${em.id || ei}-d-${i}`,
          type,
          x,
          y: Math.min(floorY, y),
          r,
          rotationDeg: age * 40 * (i % 2 === 0 ? 1 : -1),
          color: em.color || "#CBD5E1",
          opacity,
        });
      } else if (type === "smoke") {
        const sway = (spread - 0.5) * 110;
        const x = originX + sway * age + Math.sin(tNow * 3 + i) * 14;
        const y = originY - (110 + spread * 95) * speedSeed * age;
        const r = (18 + u * 52) * sizeSeed;
        const opacity = (1 - u) * 0.36;
        particles.push({
          id: `${em.id || ei}-s-${i}`,
          type,
          x,
          y,
          r,
          rotationDeg: u * 90,
          color: em.color || "#94A3B8",
          opacity,
        });
      } else if (type === "fire") {
        const x = originX + (spread - 0.5) * 62 + Math.sin(tNow * 10 + i * 1.7) * 10;
        const y = originY - (180 + rng() * 140) * speedSeed * age;
        const r = (12 * (1 - u * 0.72)) * sizeSeed;
        const color = u < 0.3 ? "#FEF08A" : u < 0.65 ? "#F97316" : "#DC2626";
        particles.push({
          id: `${em.id || ei}-f-${i}`,
          type,
          x,
          y,
          r,
          rotationDeg: 0,
          color: em.color || color,
          opacity: (1 - u) * 0.85,
        });
      } else if (type === "sparks") {
        const angle = -Math.PI * (0.08 + spread * 0.84);
        const speed = (280 + rng() * 340) * speedSeed;
        const x = originX + Math.cos(angle) * speed * age;
        let y = originY + Math.sin(angle) * speed * age + 980 * age * age;
        if (y > floorY) y = floorY - Math.abs(y - floorY) * 0.45;
        particles.push({
          id: `${em.id || ei}-k-${i}`,
          type,
          x,
          y,
          r: (4.5 - u * 2) * sizeSeed,
          rotationDeg: (angle * 180) / Math.PI,
          color: em.color || (i % 2 === 0 ? "#FEF08A" : "#38BDF8"),
          opacity: (1 - u) * 0.95,
        });
      } else {
        // debris
        const angle = -Math.PI * (0.15 + spread * 0.7);
        const speed = (180 + rng() * 260) * speedSeed;
        const x = originX + Math.cos(angle) * speed * age;
        let y = originY + Math.sin(angle) * speed * age + 1250 * age * age;
        if (y > floorY) y = floorY - Math.abs(y - floorY) * 0.35;
        particles.push({
          id: `${em.id || ei}-b-${i}`,
          type: "debris",
          x,
          y,
          r: 6.5 * sizeSeed,
          rotationDeg: age * (220 + i * 45) * (i % 2 === 0 ? 1 : -1),
          color: em.color || (i % 2 === 0 ? "#64748B" : "#F59E0B"),
          opacity: (1 - u) * 0.88,
        });
      }
    }
  }

  return particles;
}
