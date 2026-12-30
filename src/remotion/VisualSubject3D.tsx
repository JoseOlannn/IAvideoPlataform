import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import type { VisualSubjectSpec } from "../types/video";

type VisualSubject3DProps = {
  spec: VisualSubjectSpec;
  sceneFrame: number;
  sceneDurationFrames: number;
  renderMode?: string;
};

function makeCanvasTex(
  w: number,
  h: number,
  paint: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (ctx) paint(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

/**
 * Flecha 3D curva de torsión/rotación (para demostraciones físicas y diagramas 3D).
 */
const CurvedTorsionArrow3D: React.FC<{
  radius: number;
  color: string;
  direction?: 1 | -1;
  position?: [number, number, number];
  rotation?: [number, number, number];
  arc?: number;
}> = ({
  radius,
  color,
  direction = 1,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  arc = Math.PI * 1.15,
}) => {
  const headAngle = direction > 0 ? arc : 0;
  const headX = Math.cos(headAngle) * radius;
  const headY = Math.sin(headAngle) * radius;
  const headRotZ = direction > 0 ? headAngle : headAngle + Math.PI;
  return (
    <group position={position} rotation={rotation}>
      <mesh>
        <torusGeometry args={[radius, 0.048, 10, 28, arc]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.45}
          roughness={0.28}
        />
      </mesh>
      <mesh position={[headX, headY, 0]} rotation={[0, 0, headRotZ]}>
        <coneGeometry args={[0.125, 0.28, 12]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.55}
          roughness={0.25}
        />
      </mesh>
    </group>
  );
};

/**
 * Escenario arquitectónico limpio y con profundidad para demostraciones 3D (`subject_demo_3d` / `diagram_3d`).
 * Cero muebles/pizarras legacy colisionando con el sujeto; textura rica en 3 temas distintos por acto.
 */
export const OrbitalAtmosphereBackdrop3D: React.FC<{ t: number }> = ({ t }) => {
  const skyTex = useMemo(
    () =>
      makeCanvasTex(512, 1024, (ctx, w, h) => {
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0.0, "#020617");
        g.addColorStop(0.32, "#06152D");
        g.addColorStop(0.58, "#0C3159");
        g.addColorStop(0.76, "#1E6F9F");
        g.addColorStop(0.86, "#7DD3FC");
        g.addColorStop(0.92, "#0F2942");
        g.addColorStop(1.0, "#030B1A");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);

        // Estrellas sutiles únicamente en el cenit orbital (nunca sobre el sujeto)
        ctx.fillStyle = "#E0F2FE";
        for (let i = 0; i < 60; i += 1) {
          const sx = (i * 97 + 19) % w;
          const sy = (i * 53 + 11) % Math.floor(h * 0.44);
          const r = i % 7 === 0 ? 2.1 : 1.1;
          ctx.globalAlpha = 0.25 + ((i * 29) % 60) / 100;
          ctx.beginPath();
          ctx.arc(sx, sy, r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        // Nubes estratosféricas difusas en el horizonte inferior
        for (let i = 0; i < 12; i += 1) {
          const cx = (i * 78) % (w + 80) - 40;
          const cy = h * 0.8 + ((i * 19) % 36);
          const cg = ctx.createRadialGradient(cx, cy, 8, cx, cy, 90);
          cg.addColorStop(0, "rgba(224,242,254,0.34)");
          cg.addColorStop(1, "rgba(224,242,254,0)");
          ctx.fillStyle = cg;
          ctx.beginPath();
          ctx.ellipse(cx, cy, 96, 26, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }),
    []
  );
  useEffect(() => () => skyTex?.dispose(), [skyTex]);

  return (
    <group>
      <color attach="background" args={["#041024"]} />
      <fog attach="fog" args={["#0B2545", 10, 26]} />
      <ambientLight intensity={0.48} color="#DBEAFE" />
      <hemisphereLight args={["#E0F2FE", "#0C2D48", 0.52]} />
      <directionalLight position={[5.2, 6.4, 5.2]} intensity={1.65} color="#FFF7ED" castShadow />
      <directionalLight position={[-4.8, 3.8, -3.8]} intensity={0.95} color="#38BDF8" />
      <mesh position={[0, 2.2, -6.4]}>
        <planeGeometry args={[18, 22]} />
        <meshBasicMaterial map={skyTex ?? undefined} color="#FFFFFF" />
      </mesh>
      {/* Curvatura luminosa del horizonte terrestre en el tercio inferior */}
      <mesh position={[0, -5.8, -4.6]} rotation={[0, 0, Math.sin(t * 0.08) * 0.02]}>
        <sphereGeometry args={[6.1, 48, 24]} />
        <meshStandardMaterial color="#0C4A6E" emissive="#0284C7" emissiveIntensity={0.28} roughness={0.6} />
      </mesh>
      <mesh position={[0, -5.8, -4.6]}>
        <sphereGeometry args={[6.22, 48, 24]} />
        <meshBasicMaterial color="#7DD3FC" transparent opacity={0.18} side={THREE.BackSide} />
      </mesh>
    </group>
  );
};

export const VisualSubjectStudioBackdrop3D: React.FC<{
  backgroundId: string;
  spec: VisualSubjectSpec;
  t: number;
}> = ({ backgroundId, spec, t }) => {
  // v10.0 — Prohibido caer en cuarto azul de cuadrícula para temas espaciales/aviación/planetas
  if (spec.kind === "airplane_globe_3d" || spec.kind === "planet_orbit_3d") {
    return <OrbitalAtmosphereBackdrop3D t={t} />;
  }
  const themeKey = useMemo(() => {
    const id = String(backgroundId || "").toLowerCase();
    if (id.includes("hologram") || id.includes("grid") || id.includes("cyber")) return "holo_cyan";
    if (id.includes("physics") || id.includes("observatory") || id.includes("classic") || id.includes("lab")) {
      return "observatory_amber";
    }
    return "telemetry_navy";
  }, [backgroundId]);

  const palette = useMemo(() => {
    if (themeKey === "holo_cyan") {
      return {
        bg: "#071E30",
        wallTop: "#0B2942",
        wallMid: "#0E3B5A",
        wallBot: "#081C2E",
        grid: "rgba(56,189,248,0.28)",
        accent: "#38BDF8",
        accent2: "#22D3EE",
        floorBase: "#0A2236",
        pillar: "#0F314C",
        rim: "#38BDF8",
        key: "#E0F2FE",
      };
    }
    if (themeKey === "observatory_amber") {
      return {
        bg: "#161B26",
        wallTop: "#1F2636",
        wallMid: "#2A3142",
        wallBot: "#151924",
        grid: "rgba(250,204,21,0.22)",
        accent: "#F59E0B",
        accent2: "#38BDF8",
        floorBase: "#1C212E",
        pillar: "#262D3E",
        rim: "#FBBF24",
        key: "#FEF3C7",
      };
    }
    return {
      bg: "#081326",
      wallTop: "#0D1D3B",
      wallMid: "#13294E",
      wallBot: "#071122",
      grid: "rgba(125,211,252,0.24)",
      accent: spec.accentColor || "#FACC15",
      accent2: spec.secondaryColor || "#38BDF8",
      floorBase: "#0A1730",
      pillar: "#12264A",
      rim: "#60A5FA",
      key: "#FFF7ED",
    };
  }, [themeKey, spec.accentColor, spec.secondaryColor]);

  const wallTex = useMemo(
    () =>
      makeCanvasTex(512, 512, (ctx, w, h) => {
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, palette.wallTop);
        grad.addColorStop(0.55, palette.wallMid);
        grad.addColorStop(1, palette.wallBot);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        // Micro-gradiente radial central detrás del sujeto
        const rad = ctx.createRadialGradient(w * 0.5, h * 0.45, 18, w * 0.5, h * 0.45, w * 0.52);
        rad.addColorStop(0, themeKey === "observatory_amber" ? "rgba(245,158,11,0.22)" : "rgba(56,189,248,0.22)");
        rad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = rad;
        ctx.fillRect(0, 0, w, h);

        // Retícula arquitectónica / telemetría fina
        ctx.strokeStyle = palette.grid;
        ctx.lineWidth = 1.5;
        const step = themeKey === "observatory_amber" ? 32 : 42;
        for (let x = 0; x <= w; x += step) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, h);
          ctx.stroke();
        }
        if (themeKey !== "observatory_amber") {
          for (let y = 0; y <= h; y += step) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(w, y);
            ctx.stroke();
          }
        } else {
          // Paneles horizontales de observatorio
          for (let y = 0; y <= h; y += 64) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(w, y);
            ctx.stroke();
          }
        }

        // Diagonales/cruces sutiles en nodos para evitar zonas lisas
        ctx.fillStyle = palette.accent;
        ctx.globalAlpha = 0.25;
        for (let y = 32; y < h; y += 84) {
          for (let x = 32; x < w; x += 84) {
            ctx.fillRect(x - 2, y - 2, 4, 4);
          }
        }
        ctx.globalAlpha = 1;
      }),
    [palette, themeKey]
  );

  const floorTex = useMemo(
    () =>
      makeCanvasTex(512, 512, (ctx, w, h) => {
        ctx.fillStyle = palette.floorBase;
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = palette.grid;
        ctx.lineWidth = 2;
        for (let i = 0; i <= w; i += 32) {
          ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, h); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(w, i); ctx.stroke();
        }
        ctx.strokeStyle = palette.accent;
        ctx.globalAlpha = 0.35;
        ctx.lineWidth = 3;
        for (const r of [90, 155, 220]) {
          ctx.beginPath();
          ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }),
    [palette]
  );

  useEffect(
    () => () => {
      wallTex?.dispose();
      floorTex?.dispose();
    },
    [wallTex, floorTex]
  );

  const isCosmos = String(backgroundId || "").toLowerCase().includes("space");

  return (
    <group>
      <color attach="background" args={[palette.bg]} />
      <ambientLight intensity={0.62} color="#E2E8F0" />
      <hemisphereLight args={[palette.key, palette.bg, 0.55]} />
      <directionalLight position={[4.5, 6.8, 5.5]} intensity={1.45} color={palette.key} castShadow />
      <directionalLight position={[-4.5, 4.2, -3.5]} intensity={0.78} color={palette.rim} />
      <pointLight position={[0, 3.6, -2.2]} intensity={1.3} color={palette.accent2} distance={10} />

      {/* Pared de fondo curva/ancha con textura arquitectónica */}
      <mesh position={[0, 2.8, -5.2]} receiveShadow>
        <planeGeometry args={[18, 12]} />
        <meshStandardMaterial map={wallTex ?? undefined} color="#FFFFFF" roughness={0.78} />
      </mesh>

      {/* Suelo con retícula y anillos concéntricos */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[18, 16]} />
        <meshStandardMaterial map={floorTex ?? undefined} color="#FFFFFF" roughness={0.68} metalness={0.18} />
      </mesh>

      {/* Columnas laterales arquitectónicas con franja luminosa */}
      {[-3.4, -2.05, 2.05, 3.4].map((px, i) => (
        <group key={px} position={[px, 2.6, -3.9 + (i === 1 || i === 2 ? -0.45 : 0.25)]}>
          <mesh>
            <boxGeometry args={[0.36, 7.6, 0.36]} />
            <meshStandardMaterial color={palette.pillar} roughness={0.55} metalness={0.35} />
          </mesh>
          <mesh position={[0, 0, 0.19]}>
            <boxGeometry args={[0.055, 6.8, 0.03]} />
            <meshBasicMaterial color={i % 2 === 0 ? palette.accent : palette.accent2} transparent opacity={0.58} />
          </mesh>
        </group>
      ))}

      {/* Arcos orbitales de profundidad detrás del sujeto (varían por tema) */}
      <mesh position={[0, 2.15, -3.1]} rotation={[0.18, 0.12, t * 0.08]}>
        <torusGeometry args={[2.45, 0.035, 10, 56]} />
        <meshBasicMaterial color={palette.accent2} transparent opacity={0.42} />
      </mesh>
      <mesh position={[0, 2.15, -3.45]} rotation={[0.48, -0.25, -t * 0.06]}>
        <torusGeometry args={[3.15, 0.025, 8, 64]} />
        <meshBasicMaterial color={palette.accent} transparent opacity={0.3} />
      </mesh>

      {/* Estrellas sutiles si el escenario es espacial */}
      {isCosmos
        ? Array.from({ length: 28 }).map((_, idx) => {
            const sx = ((idx * 17) % 100) / 10 - 5.0;
            const sy = 0.8 + ((idx * 29) % 52) / 10;
            const sz = -4.6 - (idx % 3) * 0.2;
            return (
              <mesh key={idx} position={[sx, sy, sz]}>
                <sphereGeometry args={[0.028 + (idx % 3) * 0.012, 6, 6]} />
                <meshBasicMaterial color={idx % 3 === 0 ? "#BAE6FD" : "#FFFFFF"} transparent opacity={0.78} />
              </mesh>
            );
          })
        : null}

      {/* Anillo focal luminoso en el suelo bajo el sujeto */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0.15]}>
        <ringGeometry args={[1.45, 1.56, 48]} />
        <meshBasicMaterial color={palette.accent} transparent opacity={0.48} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
};

/**
 * Gato 3D estilizado articulado (2 segmentos de columna independientes, 4 patas
 * en contrafase real, cabeza expresiva, orejas, bigotes y cola contrapeso).
 */
const CatRightingModel3D: React.FC<{
  spec: VisualSubjectSpec;
  progress: number;
  t: number;
}> = ({ spec, progress, t }) => {
  const furColor = "#EA8C35";
  const furDark = "#9A4A12";
  const creamColor = "#FFF4DC";
  const nosePink = "#F472B6";
  const ease = progress * progress * (3 - 2 * progress);

  const stripeTex = useMemo(
    () =>
      makeCanvasTex(256, 256, (ctx, w, h) => {
        ctx.fillStyle = furColor;
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = furDark;
        for (let y = 18; y < h; y += 36) {
          ctx.beginPath();
          ctx.ellipse(w * 0.5, y, w * 0.48, 10, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }),
    []
  );
  useEffect(() => () => stripeTex?.dispose(), [stripeTex]);

  const phase = spec.phase || "hook_action";
  let bodyY = 1.9;
  let bodyRoll = Math.PI; // Boca arriba inicialmente
  let frontTwist = 0;
  let rearTwist = 0;
  let spineArch = 0;
  let headTwist = 0;
  let frontLegTuck = 0; // 0 = extendidas, 1 = encogidas al pecho
  let rearLegTuck = 0;
  let tailSwing = Math.sin(t * 6.5) * 0.35;
  let showLandingPad = false;
  let showSpeedStreaks = false;

  if (phase === "hook_action") {
    bodyY = 2.05 - ease * 0.23 + Math.sin(t * 5.0) * 0.05;
    bodyRoll = Math.PI - ease * 0.95;
    frontTwist = -0.55 * ease;
    rearTwist = 0.25 * ease;
    headTwist = -0.45 - 0.35 * ease;
    frontLegTuck = 0.65;
    rearLegTuck = 0.1;
    showSpeedStreaks = true;
  } else if (phase === "head_orient") {
    bodyY = 1.92 + Math.sin(t * 3.2) * 0.06;
    bodyRoll = Math.PI * 0.92;
    headTwist = -Math.PI * 0.68 * (0.35 + 0.65 * ease);
    frontTwist = -0.25 * ease;
    rearTwist = 0.12 * ease;
    spineArch = 0.18 * ease;
    frontLegTuck = 0.3;
    rearLegTuck = 0.1;
  } else if (phase === "front_tuck_twist") {
    bodyY = 1.88 + Math.sin(t * 2.8) * 0.05;
    bodyRoll = Math.PI * 0.85 - ease * 0.95;
    frontTwist = -1.25 * ease;
    rearTwist = 0.45 * ease;
    headTwist = -0.45;
    frontLegTuck = 0.95; // Patas delanteras encogidas → gira rápido
    rearLegTuck = 0.0; // Traseras extendidas → contrapeso
    spineArch = 0.32;
  } else if (phase === "rear_counter_twist") {
    bodyY = 1.85 + Math.sin(t * 2.8) * 0.05;
    bodyRoll = 0.55 - ease * 0.45;
    frontTwist = -0.25 * (1 - ease);
    rearTwist = -1.18 * ease;
    headTwist = -0.1;
    frontLegTuck = 0.05; // Delanteras extendidas → frenan
    rearLegTuck = 0.92; // Traseras encogidas → alcanzan al pecho
    spineArch = 0.28;
  } else if (phase === "rotation_180_complete") {
    bodyY = 1.88 + Math.sin(t * 2.6) * 0.05;
    bodyRoll = Math.PI * (1 - ease);
    frontTwist = Math.sin(ease * Math.PI) * -0.4;
    rearTwist = Math.sin(ease * Math.PI) * 0.4;
    spineArch = 0.22;
    frontLegTuck = 0.25;
    rearLegTuck = 0.25;
  } else if (phase === "parachute_land" || phase === "payoff_landing") {
    bodyY = phase === "parachute_land" ? 1.92 - ease * 0.78 : 1.12 + Math.sin(t * 3.0) * 0.03;
    bodyRoll = 0; // Totalmente de pie
    spineArch = phase === "parachute_land" ? 0.42 : 0.08;
    frontLegTuck = 0.1;
    rearLegTuck = 0.1;
    tailSwing = Math.sin(t * 4.5) * 0.25;
    showLandingPad = true;
  }

  const frontLegLenScale = 1 - frontLegTuck * 0.42;
  const rearLegLenScale = 1 - rearLegTuck * 0.42;
  const frontLegAngle = 0.18 + frontLegTuck * 0.95;
  const rearLegAngle = -0.16 - rearLegTuck * 0.92;

  return (
    <group position={[0, 0, 0]}>
      {/* Líneas de velocidad 3D verticales durante la caída */}
      {showSpeedStreaks
        ? [-1.35, -0.82, 0.85, 1.38, -0.4, 0.45].map((sx, idx) => {
            const sy = ((t * 5.2 + idx * 0.7) % 4.6) - 0.3;
            return (
              <mesh key={idx} position={[sx, sy, -0.55 - (idx % 2) * 0.4]}>
                <cylinderGeometry args={[0.022, 0.022, 0.95, 6]} />
                <meshBasicMaterial color="#FEF08A" transparent opacity={0.65} />
              </mesh>
            );
          })
        : null}

      {/* Plataforma y ondas concéntricas de aterrizaje */}
      {showLandingPad ? (
        <group position={[0, 0.04, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <circleGeometry args={[1.65, 32]} />
            <meshStandardMaterial color="#1E293B" roughness={0.65} metalness={0.2} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
            <ringGeometry args={[0.92 + Math.sin(t * 5) * 0.08, 1.05 + Math.sin(t * 5) * 0.08, 32]} />
            <meshBasicMaterial color={spec.accentColor || "#FACC15"} transparent opacity={0.78} side={THREE.DoubleSide} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
            <ringGeometry args={[1.38, 1.48, 32]} />
            <meshBasicMaterial color={spec.secondaryColor || "#38BDF8"} transparent opacity={0.55} side={THREE.DoubleSide} />
          </mesh>
        </group>
      ) : null}

      {/* GATO 3D ARTICULADO (eje X horizontal = frente a +X, lomo a +Y cuando está de pie) */}
      <group position={[0, bodyY, 0.2]} rotation={[0, -0.36, 0]} scale={[0.9, 0.9, 0.9]}>
        <group rotation={[bodyRoll, 0, 0]}>
          {/* SEGMENTO DELANTERO (pecho + patas delanteras + cabeza) */}
          <group position={[0.38, spineArch * 0.14, 0]} rotation={[frontTwist, 0, -spineArch * 0.35]}>
            <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
              <capsuleGeometry args={[0.32, 0.56, 10, 18]} />
              <meshStandardMaterial map={stripeTex ?? undefined} color={stripeTex ? "#FFFFFF" : furColor} roughness={0.65} />
            </mesh>
            {/* Pechera crema */}
            <mesh position={[0.24, -0.14, 0]} scale={[0.95, 0.85, 0.86]}>
              <sphereGeometry args={[0.24, 14, 12]} />
              <meshStandardMaterial color={creamColor} roughness={0.75} />
            </mesh>

            {/* CABEZA FELINA EXPRESIVA */}
            <group position={[0.62, 0.24, 0]} rotation={[headTwist, -0.22, spineArch * 0.25]}>
              <mesh castShadow>
                <sphereGeometry args={[0.34, 20, 16]} />
                <meshStandardMaterial color={furColor} roughness={0.62} />
              </mesh>
              {/* Hocico crema */}
              <mesh position={[0.26, -0.07, 0]} scale={[0.85, 0.7, 0.92]}>
                <sphereGeometry args={[0.16, 12, 10]} />
                <meshStandardMaterial color={creamColor} roughness={0.72} />
              </mesh>
              {/* Nariz rosada */}
              <mesh position={[0.38, -0.02, 0]}>
                <sphereGeometry args={[0.048, 8, 8]} />
                <meshStandardMaterial color={nosePink} roughness={0.4} />
              </mesh>
              {/* Orejas triangulares con interior rosado */}
              {[-1, 1].map((side) => (
                <group key={side} position={[0.02, 0.31, side * 0.19]} rotation={[side * -0.22, 0, 0.14]}>
                  <mesh castShadow>
                    <coneGeometry args={[0.13, 0.3, 4]} />
                    <meshStandardMaterial color={furColor} roughness={0.65} />
                  </mesh>
                  <mesh position={[0.03, -0.02, 0]}>
                    <coneGeometry args={[0.075, 0.2, 4]} />
                    <meshStandardMaterial color={nosePink} roughness={0.55} />
                  </mesh>
                </group>
              ))}
              {/* Ojos grandes expresivos (pupil vertical verde/amarillo) */}
              {[-1, 1].map((side) => (
                <group key={side} position={[0.26, 0.08, side * 0.14]}>
                  <mesh>
                    <sphereGeometry args={[0.088, 12, 10]} />
                    <meshStandardMaterial color="#FEF08A" emissive="#FACC15" emissiveIntensity={0.22} roughness={0.2} />
                  </mesh>
                  <mesh position={[0.068, 0, 0]} scale={[0.45, 0.9, 0.55]}>
                    <sphereGeometry args={[0.062, 8, 8]} />
                    <meshBasicMaterial color="#0F172A" />
                  </mesh>
                  <mesh position={[0.082, 0.03, side * 0.02]}>
                    <sphereGeometry args={[0.018, 6, 6]} />
                    <meshBasicMaterial color="#FFFFFF" />
                  </mesh>
                </group>
              ))}
              {/* Bigotes */}
              {[-1, 1].map((side) =>
                [-0.04, 0.02].map((wy, wi) => (
                  <mesh
                    key={`${side}-${wi}`}
                    position={[0.31, -0.07 + wy, side * 0.24]}
                    rotation={[Math.PI / 2, 0, side * (0.18 + wi * 0.12)]}
                  >
                    <cylinderGeometry args={[0.008, 0.006, 0.34, 5]} />
                    <meshBasicMaterial color="#F8FAFC" />
                  </mesh>
                ))
              )}
            </group>

            {/* 2 PATAS DELANTERAS ARTICULADAS */}
            {[-1, 1].map((side) => (
              <group key={side} position={[0.26, -0.18, side * 0.22]} rotation={[0, 0, frontLegAngle]}>
                <mesh position={[0, -0.28 * frontLegLenScale, 0]} scale={[1, frontLegLenScale, 1]} castShadow>
                  <capsuleGeometry args={[0.085, 0.44, 6, 10]} />
                  <meshStandardMaterial color={furColor} roughness={0.65} />
                </mesh>
                <mesh position={[0.03, -0.54 * frontLegLenScale, 0]}>
                  <sphereGeometry args={[0.092, 10, 8]} />
                  <meshStandardMaterial color={creamColor} roughness={0.7} />
                </mesh>
              </group>
            ))}
          </group>

          {/* ARTICULACIÓN FLEXIBLE CENTRAL (columna tipo dos cilindros) */}
          <mesh position={[0, spineArch * 0.26, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.24, 0.24, 0.24, 14]} />
            <meshStandardMaterial
              color={spec.showArrows ? spec.accentColor || "#FACC15" : furDark}
              emissive={spec.showArrows ? spec.accentColor || "#FACC15" : "#000000"}
              emissiveIntensity={spec.showArrows ? 0.35 : 0}
              roughness={0.5}
            />
          </mesh>

          {/* SEGMENTO TRASERO (caderas + patas traseras + cola) */}
          <group position={[-0.42, spineArch * 0.14, 0]} rotation={[rearTwist, 0, spineArch * 0.35]}>
            <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
              <capsuleGeometry args={[0.31, 0.56, 10, 18]} />
              <meshStandardMaterial map={stripeTex ?? undefined} color={stripeTex ? "#FFFFFF" : furColor} roughness={0.65} />
            </mesh>
            {/* 2 PATAS TRASERAS ARTICULADAS */}
            {[-1, 1].map((side) => (
              <group key={side} position={[-0.22, -0.18, side * 0.23]} rotation={[0, 0, rearLegAngle]}>
                <mesh position={[0, -0.3 * rearLegLenScale, 0]} scale={[1, rearLegLenScale, 1]} castShadow>
                  <capsuleGeometry args={[0.095, 0.46, 6, 10]} />
                  <meshStandardMaterial color={furDark} roughness={0.68} />
                </mesh>
                <mesh position={[0.04, -0.58 * rearLegLenScale, 0]}>
                  <sphereGeometry args={[0.098, 10, 8]} />
                  <meshStandardMaterial color={creamColor} roughness={0.7} />
                </mesh>
              </group>
            ))}
            {/* Cola larga contrapeso */}
            <group position={[-0.56, 0.12, 0]} rotation={[tailSwing, 0.32, 0.65]}>
              <mesh position={[-0.36, 0.28, 0]} rotation={[0, 0, 0.65]} castShadow>
                <capsuleGeometry args={[0.068, 0.68, 6, 10]} />
                <meshStandardMaterial color={furDark} roughness={0.65} />
              </mesh>
            </group>
          </group>
        </group>

        {/* FLECHAS 3D DE TORSIÓN OPUESTA (Conservación del momento angular) */}
        {spec.showArrows ? (
          <>
            <CurvedTorsionArrow3D
              radius={0.72}
              color={spec.accentColor || "#FACC15"}
              direction={-1}
              position={[0.52, 0, 0]}
              rotation={[0, Math.PI / 2, t * 1.4]}
              arc={phase === "rotation_180_complete" ? Math.PI : Math.PI * 1.05}
            />
            <CurvedTorsionArrow3D
              radius={0.68}
              color={spec.secondaryColor || "#38BDF8"}
              direction={1}
              position={[-0.52, 0, 0]}
              rotation={[0, Math.PI / 2, -t * 1.1]}
              arc={phase === "rotation_180_complete" ? Math.PI : Math.PI * 1.05}
            />
          </>
        ) : null}
      </group>
    </group>
  );
};

/**
 * Globo terráqueo 3D + avión comercial estilizado siguiendo arco geodésico polar vs línea recta falsa.
 */
const AirplaneGlobeModel3D: React.FC<{
  spec: VisualSubjectSpec;
  progress: number;
  t: number;
}> = ({ spec, progress, t }) => {
  const earthTex = useMemo(
    () =>
      makeCanvasTex(1024, 512, (ctx, w, h) => {
        const ocean = ctx.createLinearGradient(0, 0, 0, h);
        ocean.addColorStop(0, "#0E5A8A");
        ocean.addColorStop(0.5, "#083B66");
        ocean.addColorStop(1, "#0B4F7A");
        ctx.fillStyle = ocean;
        ctx.fillRect(0, 0, w, h);

        // Variación sutil de corrientes oceánicas
        ctx.strokeStyle = "rgba(56,189,248,0.14)";
        ctx.lineWidth = 4;
        for (let y = 70; y < h - 50; y += 54) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.bezierCurveTo(w * 0.25, y - 14, w * 0.75, y + 14, w, y);
          ctx.stroke();
        }

        const drawContinent = (pts: Array<[number, number]>, base: string, shade: string) => {
          ctx.save();
          ctx.beginPath();
          pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
          ctx.closePath();
          // Relieve costero sutil
          ctx.strokeStyle = "rgba(186,230,253,0.45)";
          ctx.lineWidth = 6;
          ctx.stroke();
          ctx.fillStyle = base;
          ctx.fill();
          ctx.clip();
          ctx.fillStyle = shade;
          ctx.beginPath();
          ctx.ellipse(pts[0][0] + 40, pts[0][1] + 22, 68, 34, 0.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        };

        // Continentes estilizados detallados (siluetas compuestas)
        // Norteamérica
        drawContinent(
          [[110, 108], [160, 82], [236, 76], [286, 104], [298, 138], [268, 168], [240, 206], [202, 224], [176, 188], [136, 152]],
          "#16A34A",
          "#15803D"
        );
        // Groenlandia
        drawContinent(
          [[312, 46], [362, 40], [386, 66], [362, 92], [322, 84]],
          "#DCEFFE",
          "#CBD5E1"
        );
        // Sudamérica
        drawContinent(
          [[248, 250], [292, 248], [332, 294], [320, 356], [292, 412], [268, 404], [254, 342], [240, 292]],
          "#22C55E",
          "#15803D"
        );
        // Europa
        drawContinent(
          [[462, 88], [520, 74], [588, 92], [600, 136], [560, 156], [500, 154], [468, 132]],
          "#16A34A",
          "#65A30D"
        );
        // África
        drawContinent(
          [[468, 174], [552, 168], [608, 208], [620, 266], [592, 346], [546, 374], [516, 318], [486, 260], [456, 220]],
          "#65A30D",
          "#A16207"
        );
        // Asia
        drawContinent(
          [[588, 86], [708, 68], [842, 88], [898, 138], [858, 198], [786, 212], [732, 252], [676, 228], [616, 186], [592, 134]],
          "#15803D",
          "#4D7C0F"
        );
        // Oceanía
        drawContinent(
          [[798, 304], [868, 298], [906, 342], [872, 386], [808, 374], [786, 336]],
          "#16A34A",
          "#CA8A04"
        );

        // Casquetes polares
        ctx.fillStyle = "#E0F2FE";
        ctx.fillRect(0, 0, w, 34);
        ctx.fillRect(0, h - 30, w, 30);

        // Bandas suaves de nubes semitransparentes
        ctx.fillStyle = "rgba(255,255,255,0.18)";
        for (const [cx, cy, rx, ry] of [
          [180, 140, 74, 10], [420, 190, 88, 12], [690, 120, 96, 11],
          [340, 310, 80, 10], [760, 280, 70, 9], [560, 250, 62, 8],
        ]) {
          ctx.beginPath();
          ctx.ellipse(cx, cy, rx, ry, -0.08, 0, Math.PI * 2);
          ctx.fill();
        }

        // Cuadrícula de meridianos y paralelos cada 30°
        ctx.strokeStyle = "rgba(186,230,253,0.34)";
        ctx.lineWidth = 2;
        for (let x = 0; x <= w; x += Math.round(w / 12)) {
          ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
        }
        for (let y = 0; y <= h; y += Math.round(h / 6)) {
          ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
        }
      }),
    []
  );
  useEffect(() => () => earthTex?.dispose(), [earthTex]);

  const globeRadius = 1.18;
  const { greatCircleGeo, flatChordGeo, curve, flatCurve } = useMemo(() => {
    // Ruta transcontinental real en el hemisferio norte (evita accidental "carita feliz")
    const start = new THREE.Vector3(-0.78, 0.72, 0.85).normalize().multiplyScalar(globeRadius + 0.055);
    const polarMid = new THREE.Vector3(-0.04, 1.38, 0.25).normalize().multiplyScalar(globeRadius + 0.14);
    const end = new THREE.Vector3(0.84, 0.68, 0.72).normalize().multiplyScalar(globeRadius + 0.055);
    const gcCurve = new THREE.CatmullRomCurve3([start, polarMid, end]);
    const gcGeo = new THREE.TubeGeometry(gcCurve, 48, 0.042, 8, false);

    // Ruta falsa "recta" por latitud inferior (más larga sobre la esfera)
    const flatMid = new THREE.Vector3(0.03, 0.62, 1.36).normalize().multiplyScalar(globeRadius + 0.04);
    const fCurve = new THREE.CatmullRomCurve3([start, flatMid, end]);
    const fGeo = new THREE.TubeGeometry(fCurve, 32, 0.022, 8, false);
    return { greatCircleGeo: gcGeo, flatChordGeo: fGeo, curve: gcCurve, flatCurve: fCurve };
  }, []);
  useEffect(
    () => () => {
      greatCircleGeo.dispose();
      flatChordGeo.dispose();
    },
    [greatCircleGeo, flatChordGeo]
  );

  const u = Math.min(0.95, Math.max(0.05, spec.phase === "hook_action" ? 0.18 + progress * 0.68 : 0.1 + progress * 0.82));
  const planePos = curve.getPointAt(u);
  const planeTan = curve.getTangentAt(u).normalize();
  const planeQuat = useMemo(() => {
    const q = new THREE.Quaternion();
    q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), planeTan);
    return q;
  }, [planeTan]);

  const showFlatMap = spec.phase === "flat_map_illusion";

  return (
    <group position={[0, 1.84, 0.1]}>
      {showFlatMap ? (
        <group rotation={[-0.24, Math.sin(t * 0.9) * 0.12, 0]}>
          {/* Marco metálico del mapa plano Mercator */}
          <mesh castShadow>
            <boxGeometry args={[2.86, 1.76, 0.1]} />
            <meshStandardMaterial color="#0F172A" metalness={0.62} roughness={0.32} />
          </mesh>
          {/* Proyección plana Mercator */}
          <mesh position={[0, 0, 0.03]}>
            <boxGeometry args={[2.7, 1.6, 0.08]} />
            <meshStandardMaterial map={earthTex ?? undefined} color="#FFFFFF" roughness={0.55} />
          </mesh>
          {/* Línea recta aparente en rojo (más larga en el globo) */}
          <mesh position={[0, 0.2, 0.095]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.024, 0.024, 1.98, 8]} />
            <meshBasicMaterial color="#EF4444" />
          </mesh>
          {/* Curva geodésica real en dorado por el norte */}
          <mesh position={[0, 0.2, 0.09]}>
            <torusGeometry args={[0.99, 0.024, 8, 36, Math.PI]} />
            <meshStandardMaterial color="#FACC15" emissive="#F59E0B" emissiveIntensity={0.55} />
          </mesh>
          {/* Avión volando exactamente sobre la curva dorada (comparando con la recta roja) */}
          <group
            position={[
              -0.98 * Math.cos(u * Math.PI),
              0.2 + 0.98 * Math.sin(u * Math.PI) * 0.56,
              0.18,
            ]}
            rotation={[0, Math.PI / 2, (0.5 - u) * 0.65]}
            scale={[0.46, 0.46, 0.46]}
          >
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.12, 0.09, 0.95, 10]} />
              <meshStandardMaterial color="#F8FAFC" roughness={0.3} metalness={0.35} />
            </mesh>
            <mesh>
              <boxGeometry args={[1.15, 0.05, 0.26]} />
              <meshStandardMaterial color="#38BDF8" roughness={0.35} />
            </mesh>
            <mesh position={[0, 0.2, -0.35]}>
              <boxGeometry args={[0.06, 0.32, 0.24]} />
              <meshStandardMaterial color="#FACC15" roughness={0.35} />
            </mesh>
          </group>
        </group>
      ) : (
        <group rotation={[0.46, -0.06 + Math.sin(t * 0.55) * 0.16, 0]}>
          {/* Globo terráqueo 3D */}
          <mesh castShadow>
            <sphereGeometry args={[globeRadius, 40, 30]} />
            <meshStandardMaterial map={earthTex ?? undefined} color="#FFFFFF" roughness={0.48} metalness={0.08} />
          </mesh>
          {/* Halo atmosférico */}
          <mesh>
            <sphereGeometry args={[globeRadius + 0.08, 32, 24]} />
            <meshBasicMaterial color="#7DD3FC" transparent opacity={0.18} side={THREE.BackSide} />
          </mesh>
          {/* Arco geodésico polar real (dorado brillante HDR) */}
          <mesh geometry={greatCircleGeo}>
            <meshStandardMaterial color="#FACC15" emissive="#F59E0B" emissiveIntensity={0.92} roughness={0.22} toneMapped={false} />
          </mesh>
          {/* Ruta "recta" falsa (roja punteada por marcadores discretos, sin parecer sonrisa) */}
          {Array.from({ length: 7 }, (_, di) => {
            const pt = flatCurve.getPointAt(0.12 + di * 0.125);
            return (
              <mesh key={di} position={[pt.x, pt.y, pt.z]}>
                <sphereGeometry args={[0.032, 8, 8]} />
                <meshBasicMaterial color="#EF4444" transparent opacity={0.85} />
              </mesh>
            );
          })}
          {/* Avión comercial 3D estilizado recorriendo exactamente la curva geodésica */}
          <group position={[planePos.x, planePos.y, planePos.z]} quaternion={planeQuat} scale={[0.48, 0.48, 0.48]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
              <capsuleGeometry args={[0.14, 0.85, 8, 12]} />
              <meshStandardMaterial color="#F8FAFC" metalness={0.4} roughness={0.24} />
            </mesh>
            <mesh position={[0, 0.08, 0.42]}>
              <sphereGeometry args={[0.1, 10, 8]} />
              <meshStandardMaterial color="#0284C7" roughness={0.18} metalness={0.65} />
            </mesh>
            <mesh position={[0, -0.02, 0.04]}>
              <boxGeometry args={[1.42, 0.055, 0.34]} />
              <meshStandardMaterial color="#E2E8F0" metalness={0.42} roughness={0.28} />
            </mesh>
            {[-0.36, 0.36].map((tx) => (
              <mesh key={tx} position={[tx, -0.1, 0.14]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.075, 0.068, 0.28, 10]} />
                <meshStandardMaterial color="#38BDF8" metalness={0.62} roughness={0.26} />
              </mesh>
            ))}
            <mesh position={[0, 0.2, -0.46]}>
              <boxGeometry args={[0.06, 0.36, 0.26]} />
              <meshStandardMaterial color="#FACC15" roughness={0.32} />
            </mesh>
          </group>
          {/* Pines de origen/destino discretos */}
          {[curve.getPointAt(0), curve.getPointAt(1)].map((pt, idx) => (
            <mesh key={idx} position={[pt.x, pt.y, pt.z]}>
              <octahedronGeometry args={[0.085]} />
              <meshStandardMaterial
                color={idx === 0 ? "#4ADE80" : "#F43F5E"}
                emissive={idx === 0 ? "#22C55E" : "#E11D48"}
                emissiveIntensity={0.6}
              />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
};

/**
 * Modelos universales genéricos para microchips, planetas, mecanismos y moléculas.
 */
const GenericSubjectModel3D: React.FC<{ spec: VisualSubjectSpec; t: number }> = ({ spec, t }) => {
  if (spec.kind === "microchip_wafer_3d") {
    return (
      <group position={[0, 1.95, 0.2]} rotation={[0.45, t * 0.55, 0]}>
        <mesh castShadow>
          <boxGeometry args={[2.1, 0.18, 2.1]} />
          <meshStandardMaterial color="#0F172A" metalness={0.75} roughness={0.25} />
        </mesh>
        <mesh position={[0, 0.12, 0]}>
          <boxGeometry args={[1.1, 0.12, 1.1]} />
          <meshStandardMaterial color="#38BDF8" emissive="#0284C7" emissiveIntensity={0.65} metalness={0.6} roughness={0.2} />
        </mesh>
      </group>
    );
  }
  if (spec.kind === "mechanical_system_3d") {
    return (
      <group position={[0, 1.95, 0.2]}>
        <mesh position={[-0.65, 0, 0]} rotation={[Math.PI / 2, t * 1.1, 0]}>
          <torusGeometry args={[0.68, 0.18, 10, 12]} />
          <meshStandardMaterial color="#F59E0B" metalness={0.7} roughness={0.3} />
        </mesh>
        <mesh position={[0.68, 0, 0]} rotation={[Math.PI / 2, -t * 1.1, 0]}>
          <torusGeometry args={[0.56, 0.16, 10, 12]} />
          <meshStandardMaterial color="#38BDF8" metalness={0.7} roughness={0.3} />
        </mesh>
      </group>
    );
  }
  // planet_orbit_3d / molecule_atom_3d fallback elegante
  return (
    <group position={[0, 1.95, 0.2]} rotation={[0.25, t * 0.7, 0]}>
      <mesh castShadow>
        <sphereGeometry args={[0.72, 24, 20]} />
        <meshStandardMaterial color={spec.secondaryColor || "#38BDF8"} emissive="#0284C7" emissiveIntensity={0.25} roughness={0.35} />
      </mesh>
      <mesh rotation={[Math.PI / 2.6, 0, 0]}>
        <torusGeometry args={[1.45, 0.04, 8, 40]} />
        <meshBasicMaterial color={spec.accentColor || "#FACC15"} />
      </mesh>
      <mesh position={[Math.cos(t * 2.2) * 1.45, Math.sin(t * 2.2) * 0.55, Math.sin(t * 2.2) * 1.32]}>
        <sphereGeometry args={[0.2, 14, 12]} />
        <meshStandardMaterial color={spec.accentColor || "#FACC15"} roughness={0.4} />
      </mesh>
    </group>
  );
};

export const VisualSubject3D: React.FC<VisualSubject3DProps> = ({
  spec,
  sceneFrame,
  sceneDurationFrames,
}) => {
  const progress = Math.min(1, Math.max(0, sceneFrame / Math.max(1, sceneDurationFrames)));
  const t = sceneFrame / 30;
  if (spec.kind === "cat_righting_3d") {
    return <CatRightingModel3D spec={spec} progress={progress} t={t} />;
  }
  if (spec.kind === "airplane_globe_3d") {
    return <AirplaneGlobeModel3D spec={spec} progress={progress} t={t} />;
  }
  return <GenericSubjectModel3D spec={spec} t={t} />;
};
