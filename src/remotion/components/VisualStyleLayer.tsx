import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";

type VisualStyleLayerProps = {
  preset?: string;
};

/**
 * Nota de rendimiento Remotion CPU: evitamos cadenas largas de CSS `filter`
 * (grayscale+sepia+hue-rotate+saturate) sobre todo el árbol 1080×1920 porque multiplican x6
 * el tiempo de render en Chromium headless. La identidad visual de cada uno de los 10 estilos
 * se logra en `VisualStyleLayer` con overlays GPU/SVG nítidos y de costo mínimo.
 */
export function getVisualStyleFilter(_preset?: string): React.CSSProperties {
  return {};
}

const ASCII_ROWS = [
  " .:-=+*#%@ .:-=+*#%@ .:-=+*#%@ .:-=+*#%@ ",
  ":=+*#%@##*:=+*#%@##*:=+*#%@##*:=+*#%@##* ",
  "  ..::--==++**##@@  ..::--==++**##@@ ..  ",
  "##**++==--::..   ##**++==--::..   ##**++=",
  "@%#*+=-:.  .:-=+*#%@@%#*+=-:.  .:-=+*#%@ ",
  " .:-=+*#%@ .:-=+*#%@ .:-=+*#%@ .:-=+*#%@ ",
];

/**
 * Capa de identidad visual real por preset de estilo (Command Center 6.0 + 10 estilos en código).
 * Diferencia whiteboard, cómic, anime, documental, motion graphics y los 10 nuevos estilos:
 * soft-clay-3d, flat-cartoon, blueprint, riso-print, pixel-16bit, ink-silhouette,
 * rubber-hose, ascii, cardboard-cutout, low-poly-90s.
 */
export const VisualStyleLayer: React.FC<VisualStyleLayerProps> = ({ preset }) => {
  const { width, height } = useVideoConfig();
  const frame = useCurrentFrame();
  if (!preset || preset === "2d-animation" || preset === "2.5d-animation") {
    return null;
  }

  const isLandscape = width > height;

  // --- 10 ESTILOS DE ANIMACIÓN EN CÓDIGO ($0) ---

  if (preset === "soft-clay-3d") {
    return (
      <>
        <div
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            background:
              "radial-gradient(ellipse at 32% 18%, rgba(255,248,235,0.22) 0%, transparent 55%), radial-gradient(ellipse at 70% 85%, rgba(244,114,182,0.12) 0%, transparent 50%)",
            boxShadow: "inset 0 0 140px rgba(30,41,59,0.24), inset 0 18px 60px rgba(255,255,255,0.14)",
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            backgroundImage: "radial-gradient(rgba(255,255,255,0.06) 1.5px, transparent 1.5px)",
            backgroundSize: "18px 18px",
            opacity: 0.4,
          }}
        />
      </>
    );
  }

  if (preset === "flat-cartoon") {
    return (
      <div
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          border: "10px solid rgba(15,23,42,0.9)",
          boxShadow: "inset 0 0 0 4px rgba(250,204,21,0.7)",
        }}
      />
    );
  }

  if (preset === "blueprint") {
    const shift = (frame * 0.4) % 80;
    return (
      <>
        <div
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            backgroundColor: "rgba(3,56,148,0.44)",
            backgroundImage:
              "linear-gradient(to right, rgba(186,230,253,0.28) 1px, transparent 1px), linear-gradient(to bottom, rgba(186,230,253,0.28) 1px, transparent 1px), linear-gradient(to right, rgba(224,242,254,0.52) 1.5px, transparent 1.5px), linear-gradient(to bottom, rgba(224,242,254,0.52) 1.5px, transparent 1.5px)",
            backgroundSize: "24px 24px, 24px 24px, 120px 120px, 120px 120px",
            backgroundPosition: `0px ${shift}px`,
            boxShadow: "inset 0 0 0 8px rgba(224,242,254,0.78), inset 0 0 110px rgba(7,89,133,0.5)",
          }}
        />
        <svg
          width={width}
          height={height}
          style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
        >
          {/* Marcas de registro y cotas técnicas */}
          <g stroke="rgba(224,242,254,0.72)" strokeWidth={2} fill="none">
            <path d="M 32 76 L 32 32 L 76 32" />
            <path d={`M ${width - 76} 32 L ${width - 32} 32 L ${width - 32} 76`} />
            <path d={`M 32 ${height - 76} L 32 ${height - 32} L 76 ${height - 32}`} />
            <path d={`M ${width - 76} ${height - 32} L ${width - 32} ${height - 32} L ${width - 32} ${height - 76}`} />
            <line x1={32} y1={height / 2} x2={64} y2={height / 2} strokeDasharray="6 4" />
            <line x1={width - 64} y1={height / 2} x2={width - 32} y2={height / 2} strokeDasharray="6 4" />
          </g>
          <text
            x={width - 270}
            y={height - 52}
            fill="rgba(224,242,254,0.88)"
            fontFamily="monospace"
            fontSize={22}
            fontWeight={700}
            letterSpacing={2}
          >
            FIG. {Math.floor(frame / 30) + 1} · ESC 1:1
          </text>
        </svg>
      </>
    );
  }

  if (preset === "riso-print") {
    return (
      <>
        <div
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            mixBlendMode: "multiply",
            backgroundImage:
              "radial-gradient(rgba(255,72,110,0.28) 2px, transparent 2.2px), radial-gradient(rgba(0,168,210,0.24) 2px, transparent 2.2px)",
            backgroundSize: "10px 10px",
            backgroundPosition: "0px 0px, 4px 3px",
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            backgroundColor: "rgba(254,243,218,0.14)",
            border: "16px solid rgba(254,243,218,0.92)",
            boxShadow: "inset 0 0 0 3px rgba(255,72,110,0.7)",
          }}
        />
      </>
    );
  }

  if (preset === "pixel-16bit") {
    return (
      <>
        <div
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            backgroundImage:
              "repeating-linear-gradient(0deg, rgba(2,6,23,0.24) 0px, rgba(2,6,23,0.24) 2px, transparent 2px, transparent 6px), repeating-linear-gradient(90deg, rgba(2,6,23,0.12) 0px, rgba(2,6,23,0.12) 2px, transparent 2px, transparent 6px)",
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            boxShadow: "inset 0 0 110px rgba(2,6,23,0.58)",
          }}
        />
      </>
    );
  }

  if (preset === "ink-silhouette") {
    const pulse = 0.06 + 0.025 * Math.sin(frame * 0.08);
    return (
      <>
        <div
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            background:
              `radial-gradient(circle at 50% 42%, rgba(15,23,42,${(0.28 + pulse).toFixed(3)}) 0%, rgba(2,6,23,0.62) 58%, rgba(0,0,0,0.92) 100%)`,
            boxShadow: "inset 0 0 0 10px rgba(248,250,252,0.18)",
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            backgroundImage: "radial-gradient(rgba(255,255,255,0.11) 1px, transparent 1px)",
            backgroundSize: "7px 7px",
            opacity: 0.42,
          }}
        />
      </>
    );
  }

  if (preset === "rubber-hose") {
    const flicker = 0.04 + ((frame * 17) % 10) * 0.008;
    const scratchX = ((frame * 53) % width);
    return (
      <>
        <div
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            background:
              `radial-gradient(circle at 50% 50%, rgba(254,243,199,${flicker.toFixed(3)}) 0%, rgba(68,50,28,0.28) 66%, rgba(15,10,5,0.86) 100%)`,
          }}
        />
        <div
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            left: scratchX,
            width: 2,
            backgroundColor: "rgba(255,250,235,0.22)",
            pointerEvents: "none",
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            backgroundImage: "radial-gradient(rgba(15,10,5,0.18) 1px, transparent 1px)",
            backgroundSize: "6px 6px",
            opacity: 0.55,
          }}
        />
      </>
    );
  }

  if (preset === "ascii") {
    const rowShift = Math.floor(frame / 4) % ASCII_ROWS.length;
    return (
      <>
        <div
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            backgroundColor: "rgba(0,18,6,0.28)",
            backgroundImage:
              "repeating-linear-gradient(0deg, rgba(0,255,110,0.08) 0px, rgba(0,255,110,0.08) 1px, transparent 1px, transparent 4px)",
            boxShadow: "inset 0 0 120px rgba(0,0,0,0.75)",
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            overflow: "hidden",
            fontFamily: "monospace",
            fontSize: 22,
            lineHeight: "30px",
            color: "rgba(74,222,128,0.17)",
            whiteSpace: "pre",
            letterSpacing: 3,
          }}
        >
          {Array.from({ length: Math.ceil(height / 30) }).map((_, idx) => (
            <div key={idx}>{ASCII_ROWS[(idx + rowShift) % ASCII_ROWS.length].repeat(3)}</div>
          ))}
        </div>
        <div
          style={{
            position: "absolute",
            top: 28,
            left: 34,
            fontFamily: "monospace",
            fontSize: 22,
            fontWeight: 700,
            color: "rgba(74,222,128,0.85)",
            pointerEvents: "none",
          }}
        >
          {`> TERMINAL_RENDER // F${String(frame).padStart(4, "0")}`}
        </div>
      </>
    );
  }

  if (preset === "cardboard-cutout") {
    return (
      <>
        <div
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            backgroundImage:
              "repeating-linear-gradient(90deg, rgba(120,82,42,0.11) 0px, rgba(120,82,42,0.11) 6px, rgba(255,244,222,0.06) 6px, rgba(255,244,222,0.06) 14px)",
            border: "16px solid rgba(196,158,108,0.86)",
            boxShadow: "inset 0 0 0 4px rgba(102,68,34,0.65), inset 0 12px 48px rgba(30,20,10,0.28)",
          }}
        />
      </>
    );
  }

  if (preset === "low-poly-90s") {
    return (
      <>
        <svg
          width={width}
          height={height}
          style={{ position: "absolute", inset: 0, pointerEvents: "none", opacity: 0.24 }}
        >
          <polygon points={`0,0 ${width * 0.45},0 0,${height * 0.35}`} fill="rgba(56,189,248,0.38)" />
          <polygon points={`${width},0 ${width * 0.55},0 ${width},${height * 0.32}`} fill="rgba(167,139,250,0.34)" />
          <polygon points={`0,${height} ${width * 0.5},${height * 0.72} ${width},${height}`} fill="rgba(16,185,129,0.26)" />
          <g stroke="rgba(255,255,255,0.22)" strokeWidth={1.5} fill="none">
            <line x1={0} y1={height * 0.35} x2={width * 0.45} y2={0} />
            <line x1={width} y1={height * 0.32} x2={width * 0.55} y2={0} />
            <line x1={0} y1={height} x2={width * 0.5} y2={height * 0.72} />
            <line x1={width} y1={height} x2={width * 0.5} y2={height * 0.72} />
          </g>
        </svg>
        <div
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            boxShadow: "inset 0 0 90px rgba(15,23,42,0.32)",
          }}
        />
      </>
    );
  }

  // --- PRESETS EXISTENTES COMMAND CENTER 6.0 ---

  if (preset === "whiteboard-animation") {
    return (
      <div
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          border: "18px solid rgba(254,249,195,0.88)",
          boxShadow: "inset 0 0 0 4px #334155, inset 0 0 80px rgba(254,243,199,0.18)",
          backgroundImage:
            "linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px)",
          backgroundSize: "52px 52px",
        }}
      />
    );
  }

  if (preset === "comic-animation") {
    return (
      <div
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          border: "14px solid #020617",
          boxShadow: "inset 0 0 0 5px #FACC15",
          backgroundImage:
            "radial-gradient(rgba(2,6,23,0.18) 1.5px, transparent 1.5px)",
          backgroundSize: "12px 12px",
          opacity: 0.72,
        }}
      />
    );
  }

  if (preset === "anime-inspired-original") {
    const barH = isLandscape ? "6%" : "4%";
    return (
      <>
        <div
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            background:
              "linear-gradient(125deg, rgba(244,63,94,0.08) 0%, transparent 40%, rgba(56,189,248,0.1) 100%)",
          }}
        />
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: barH, backgroundColor: "rgba(2,6,23,0.82)", pointerEvents: "none" }} />
        <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: barH, backgroundColor: "rgba(2,6,23,0.82)", pointerEvents: "none" }} />
      </>
    );
  }

  if (preset === "realistic-documentary" || preset === "3d-animation" || preset === "cinematic-cartoon") {
    const barH = isLandscape ? "7%" : "0%";
    return (
      <>
        <div
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            backgroundImage:
              "radial-gradient(rgba(255,255,255,0.04) 1px, transparent 0)",
            backgroundSize: "5px 5px",
            opacity: 0.65,
          }}
        />
        {barH !== "0%" ? (
          <>
            <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: barH, backgroundColor: "#020617", pointerEvents: "none" }} />
            <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: barH, backgroundColor: "#020617", pointerEvents: "none" }} />
          </>
        ) : null}
      </>
    );
  }

  if (preset === "motion-graphics" || preset === "educational-illustration") {
    return (
      <div
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          backgroundImage:
            "linear-gradient(to right, rgba(56,189,248,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.06) 1px, transparent 1px)",
          backgroundSize: "64px 64px",
        }}
      />
    );
  }

  if (preset === "storytime-cartoon") {
    return (
      <div
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          boxShadow: "inset 0 0 110px rgba(251,191,36,0.16)",
        }}
      />
    );
  }

  return null;
};
