import React from "react";
import { useVideoConfig } from "remotion";
import type { BackgroundId, EnvironmentAnimationConfig } from "../../types/video";

type LivingEnvironmentLayerProps = {
  backgroundId: BackgroundId;
  sceneFrame: number;
  config?: EnvironmentAnimationConfig | null;
  layer: "far" | "front";
};

function isOutdoorBg(bg: string): boolean {
  return /rancho|calle|street|ciudad|city|hospital_exterior|oceano|ocean|ecosystem|forest|weather/.test(
    bg
  );
}

function isWaterBg(bg: string): boolean {
  return /oceano|ocean|lighthouse/.test(bg);
}

export const LivingEnvironmentLayer: React.FC<LivingEnvironmentLayerProps> = ({
  backgroundId,
  sceneFrame,
  config,
  layer,
}) => {
  const { width, height } = useVideoConfig();
  const wind = Number(config?.wind_strength ?? 1);
  const showClouds = config?.clouds ?? isOutdoorBg(backgroundId);
  const showFoliage = config?.vegetation ?? isOutdoorBg(backgroundId);
  const showWater = config?.water ?? isWaterBg(backgroundId);
  const showLights = config?.dynamic_lights ?? true;

  if (layer === "far") {
    return (
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
      >
        {/* Nubes multicapa desplazándose suavemente */}
        {showClouds ? (
          <g fill="#E2E8F0">
            {[
              { y: 260, w: 260, speed: 0.75, op: 0.14 },
              { y: 420, w: 340, speed: 0.48, op: 0.11 },
              { y: 580, w: 220, speed: 0.95, op: 0.09 },
            ].map((c, idx) => {
              const cx = ((sceneFrame * c.speed * wind + idx * 410) % (width + c.w * 2)) - c.w;
              return (
                <g key={idx} transform={`translate(${cx}, ${c.y})`} opacity={c.op}>
                  <ellipse cx={0} cy={0} rx={c.w * 0.5} ry={46} />
                  <ellipse cx={-c.w * 0.22} cy={14} rx={c.w * 0.3} ry={34} />
                  <ellipse cx={c.w * 0.25} cy={12} rx={c.w * 0.28} ry={32} />
                </g>
              );
            })}
          </g>
        ) : null}

        {/* Luces dinámicas ambientales (parpadeo orgánico sutil) */}
        {showLights ? (
          <g>
            {[0, 1].map((idx) => {
              const pulse = 0.65 + 0.35 * Math.sin(sceneFrame * (0.09 + idx * 0.05) + idx * 2.1);
              const lx = idx === 0 ? width * 0.22 : width * 0.78;
              const ly = height * 0.18;
              return (
                <circle
                  key={idx}
                  cx={lx}
                  cy={ly}
                  r={220 + pulse * 65}
                  fill={idx === 0 ? "#38BDF8" : "#FACC15"}
                  opacity={0.055 * pulse}
                />
              );
            })}
          </g>
        ) : null}

        {/* Reflejos / olas de agua animadas */}
        {showWater ? (
          <g stroke="#7DD3FC" fill="none" strokeLinecap="round" opacity={0.28}>
            {[0, 1, 2, 3].map((i) => {
              const y = height * 0.74 + i * 54;
              const shift = Math.sin(sceneFrame * 0.12 + i * 1.4) * 32 * wind;
              return (
                <path
                  key={i}
                  d={`M${-80 + shift},${y} Q${width * 0.25 + shift},${y - 18} ${width * 0.5 + shift},${y} T${width + 80 + shift},${y}`}
                  strokeWidth={6 - i}
                />
              );
            })}
          </g>
        ) : null}
      </svg>
    );
  }

  /* Capa FRONT (parallax 1.35x: vegetación mecida por viento + polvo flotante cercano) */
  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
    >
      {showFoliage ? (
        <g fill="#064E3B" opacity={0.78}>
          {Array.from({ length: 8 }, (_, i) => {
            const x = i * (width / 7);
            const sway = Math.sin(sceneFrame * 0.08 * Math.max(0.5, wind) + i * 0.9) * 18 * wind;
            const bladeH = 120 + (i % 3) * 48;
            return (
              <path
                key={i}
                d={`M${x - 24},${height + 10} Q${x + sway},${height - bladeH * 0.6} ${x + sway * 1.4},${height - bladeH} Q${x + 28 + sway * 0.5},${height - bladeH * 0.5} ${x + 24},${height + 10} Z`}
              />
            );
          })}
        </g>
      ) : null}

      {/* Partículas atmosféricas de primer plano para dar sensación real de profundidad */}
      <g fill="#E0F2FE">
        {Array.from({ length: 6 }, (_, i) => {
          const x = ((i * 211 + sceneFrame * (1.8 + (i % 3) * 0.7) * wind) % (width + 120)) - 60;
          const y = ((i * 317 + Math.sin(sceneFrame * 0.04 + i) * 45) % (height * 0.85)) + 90;
          return (
            <circle
              key={i}
              cx={x}
              cy={y}
              r={4 + (i % 3) * 2.5}
              opacity={0.14 + (i % 2) * 0.08}
            />
          );
        })}
      </g>
    </svg>
  );
};
