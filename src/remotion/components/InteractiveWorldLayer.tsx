import React from "react";
import { useVideoConfig } from "remotion";
import { simulateParticles } from "../../lib/animation/physics.mjs";

type DoorState = {
  id: string;
  x: number;
  y: number;
  floorY: number;
  width: number;
  height: number;
  openAngleDeg: number;
  glowColor: string;
};

type PhysicsObjState = {
  id: string;
  kind: string;
  x: number;
  y: number;
  rotationDeg: number;
  radius: number;
  floorY: number;
  heightAboveFloor: number;
  color: string;
  heldBy?: string | null;
};

type InteractiveWorldLayerProps = {
  doorsState: Record<string, DoorState>;
  objectsState: Record<string, PhysicsObjState>;
  emitters: Record<string, unknown>[];
  sceneFrame: number;
};

const INK = "#0F172A";

export const InteractiveWorldLayer: React.FC<InteractiveWorldLayerProps> = ({
  doorsState,
  objectsState,
  emitters,
  sceneFrame,
}) => {
  const { fps, width, height } = useVideoConfig();
  const particles = simulateParticles(emitters, sceneFrame, fps);
  const doors = Object.values(doorsState || {});
  const objects = Object.values(objectsState || {});

  if (doors.length === 0 && objects.length === 0 && particles.length === 0) {
    return null;
  }

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{ position: "absolute", inset: 0, pointerEvents: "none", overflow: "visible" }}
    >
      <defs>
        <radialGradient id="orbEnergyGrad" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="38%" stopColor="#7DD3FC" />
          <stop offset="78%" stopColor="#0284C7" />
          <stop offset="100%" stopColor="#1E3A8A" />
        </radialGradient>
        <linearGradient id="doorBeamGrad" x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0%" stopColor="#E0F2FE" stopOpacity="0.62" />
          <stop offset="55%" stopColor="#38BDF8" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Puertas interactivas en perspectiva 2.5D con haz de luz interior */}
      {doors.map((door) => {
        const openRatio = Math.max(0, Math.min(1, door.openAngleDeg / 78));
        const left = door.x - door.width / 2;
        const top = door.floorY - door.height;
        const leafWidth = door.width * (1 - openRatio * 0.72);
        const skewY = openRatio * 18;
        return (
          <g key={door.id}>
            {/* Haz de luz saliendo de la puerta al abrirse */}
            {openRatio > 0.05 ? (
              <polygon
                points={`${left},${top} ${left + door.width},${top} ${left + door.width + 260 * openRatio},${door.floorY + 120} ${left - 80 * openRatio},${door.floorY + 120}`}
                fill="url(#doorBeamGrad)"
              />
            ) : null}
            {/* Marco */}
            <rect
              x={left - 12}
              y={top - 12}
              width={door.width + 24}
              height={door.height + 16}
              rx={10}
              fill="#334155"
              stroke={INK}
              strokeWidth={7}
            />
            {/* Interior iluminado */}
            <rect
              x={left}
              y={top}
              width={door.width}
              height={door.height}
              fill={openRatio > 0.05 ? "#BAE6FD" : "#0F172A"}
              opacity={0.4 + openRatio * 0.6}
            />
            {/* Hoja de puerta girando */}
            <polygon
              points={`${left},${top} ${left + leafWidth},${top - skewY} ${left + leafWidth},${door.floorY + skewY} ${left},${door.floorY}`}
              fill="#1E293B"
              stroke={INK}
              strokeWidth={6}
            />
            {/* Ventana de laboratorio en la hoja */}
            <polygon
              points={`${left + leafWidth * 0.22},${top + 42} ${left + leafWidth * 0.78},${top + 42 - skewY * 0.5} ${left + leafWidth * 0.78},${top + 116 - skewY * 0.4} ${left + leafWidth * 0.22},${top + 116}`}
              fill={door.glowColor}
              opacity={0.55}
              stroke={INK}
              strokeWidth={4}
            />
            {/* Manija metálica */}
            <circle
              cx={left + leafWidth * 0.8}
              cy={top + door.height * 0.56}
              r={9}
              fill="#FACC15"
              stroke={INK}
              strokeWidth={4}
            />
          </g>
        );
      })}

      {/* Objetos físicos 2.5D con sombra de contacto proporcional a la altura */}
      {objects.map((obj) => {
        const shadowScale = Math.max(0.32, 1 - obj.heightAboveFloor / 780);
        const shadowOpacity = Math.max(0.1, 0.38 * shadowScale);
        const pulse = 1 + Math.sin(sceneFrame * 0.32) * 0.05;

        return (
          <g key={obj.id}>
            {/* Sombra dinámica en el suelo */}
            <ellipse
              cx={obj.x}
              cy={obj.floorY}
              rx={obj.radius * 1.15 * shadowScale}
              ry={Math.max(5, obj.radius * 0.28 * shadowScale)}
              fill={`rgba(15, 23, 42, ${shadowOpacity.toFixed(3)})`}
            />

            <g transform={`translate(${obj.x}, ${obj.y}) rotate(${obj.rotationDeg})`}>
              {obj.kind === "crate" || obj.kind === "box" ? (
                <g>
                  <rect
                    x={-obj.radius}
                    y={-obj.radius}
                    width={obj.radius * 2}
                    height={obj.radius * 2}
                    rx={8}
                    fill={obj.color || "#D97706"}
                    stroke={INK}
                    strokeWidth={6}
                  />
                  <line x1={-obj.radius} y1={-obj.radius} x2={obj.radius} y2={obj.radius} stroke="#78350F" strokeWidth={5} />
                  <line x1={obj.radius} y1={-obj.radius} x2={-obj.radius} y2={obj.radius} stroke="#78350F" strokeWidth={5} />
                </g>
              ) : obj.kind === "ball" ? (
                <g>
                  <circle r={obj.radius} fill={obj.color || "#EF4444"} stroke={INK} strokeWidth={6} />
                  <path d={`M${-obj.radius * 0.7},0 Q0,${-obj.radius * 0.55} ${obj.radius * 0.7},0`} stroke="#FFFFFF" strokeWidth={5} fill="none" opacity={0.75} />
                </g>
              ) : (
                /* energy_orb (por defecto) */
                <g transform={`scale(${pulse})`}>
                  <circle r={obj.radius * 1.65} fill={obj.color || "#38BDF8"} opacity={0.22} />
                  <circle r={obj.radius} fill="url(#orbEnergyGrad)" stroke={INK} strokeWidth={5.5} />
                  <ellipse
                    rx={obj.radius * 1.25}
                    ry={obj.radius * 0.36}
                    fill="none"
                    stroke="#FACC15"
                    strokeWidth={4}
                    opacity={0.85}
                    transform={`rotate(${(sceneFrame * 7) % 360})`}
                  />
                  <circle cx={-obj.radius * 0.32} cy={-obj.radius * 0.34} r={obj.radius * 0.22} fill="#FFFFFF" opacity={0.85} />
                </g>
              )}
            </g>
          </g>
        );
      })}

      {/* Partículas físicas deterministas (dust, smoke, fire, sparks, debris) */}
      {particles.map((p) => {
        if (p.type === "debris") {
          return (
            <rect
              key={p.id}
              x={p.x - p.r}
              y={p.y - p.r * 0.7}
              width={p.r * 2}
              height={p.r * 1.4}
              rx={2}
              fill={p.color}
              stroke={INK}
              strokeWidth={1.8}
              opacity={p.opacity}
              transform={`rotate(${p.rotationDeg}, ${p.x}, ${p.y})`}
            />
          );
        }
        if (p.type === "sparks") {
          return (
            <ellipse
              key={p.id}
              cx={p.x}
              cy={p.y}
              rx={p.r * 2.2}
              ry={p.r * 0.7}
              fill={p.color}
              opacity={p.opacity}
              transform={`rotate(${p.rotationDeg}, ${p.x}, ${p.y})`}
            />
          );
        }
        return (
          <circle
            key={p.id}
            cx={p.x}
            cy={p.y}
            r={p.r}
            fill={p.color}
            opacity={p.opacity}
          />
        );
      })}
    </svg>
  );
};
