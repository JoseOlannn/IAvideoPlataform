import React from "react";
import { AbsoluteFill, interpolate, useVideoConfig } from "remotion";
import type { CameraMotion, ShotType } from "../types/video";

export type IllustratedSceneSpec = {
  theme: "watchmaker_workshop" | "watchmaker_gears_macro" | "mountain_sunset_summit" | "lost_city_temple" | "seal_activation_chamber" | "mystical_sanctum" | string;
  propKind: "antique_pocket_watch" | "warm_candle_lamp" | "turquoise_stone_seal" | "ancient_relic" | string;
  characterArchetype: "elder_watchmaker" | "fantasy_explorer" | "universal_illustrated_character" | string;
  companionArchetype?: "winged_mystic_creature" | null;
  lightingMood?: "warm_sunset" | "candlelight_night" | "golden_mystic" | "storm_night" | "dramatic" | string;
  palette?: {
    bg60?: string;
    mid30?: string;
    accent10?: string;
    skyTop?: string;
    skyHorizon?: string;
    fog?: string;
  };
  hasGlasses?: boolean;
  hasSeat?: boolean;
  isSeated?: boolean;
  isReaching?: boolean;
  sealIgniteProgress?: number;
  particles?: "warm_dust" | "turquoise_spores" | "rain" | "none";
};

type IllustratedCinema25DProps = {
  spec: IllustratedSceneSpec;
  sceneFrame: number;
  sceneDurationFrames: number;
  shotType?: ShotType;
  cameraMotion?: CameraMotion;
  isSpeaking?: boolean;
  activeWord?: string | null;
  wordProgress?: number;
};

function isPropFocusMode(theme: string): boolean {
  return (
    theme === "watchmaker_gears_macro" ||
    theme === "seal_activation_chamber" ||
    theme === "fresnel_lens_macro"
  );
}

/** Genera un trazado SVG de engranaje dentado real */
function gearPath(cx: number, cy: number, outerR: number, innerR: number, teeth: number): string {
  const pts: string[] = [];
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i += 1) {
    const a0 = i * step;
    const a1 = a0 + step * 0.22;
    const a2 = a0 + step * 0.5;
    const a3 = a0 + step * 0.72;
    pts.push(`${(cx + Math.cos(a0) * innerR).toFixed(1)},${(cy + Math.sin(a0) * innerR).toFixed(1)}`);
    pts.push(`${(cx + Math.cos(a1) * outerR).toFixed(1)},${(cy + Math.sin(a1) * outerR).toFixed(1)}`);
    pts.push(`${(cx + Math.cos(a2) * outerR).toFixed(1)},${(cy + Math.sin(a2) * outerR).toFixed(1)}`);
    pts.push(`${(cx + Math.cos(a3) * innerR).toFixed(1)},${(cy + Math.sin(a3) * innerR).toFixed(1)}`);
  }
  return `M${pts[0]} L${pts.slice(1).join(" L")} Z`;
}

export const IllustratedCinema25D: React.FC<IllustratedCinema25DProps> = ({
  spec,
  sceneFrame,
  sceneDurationFrames,
  shotType = "medium",
  cameraMotion = "push_in_lento",
  isSpeaking = false,
  wordProgress = 0.5,
}) => {
  const { fps } = useVideoConfig();
  const t = sceneFrame / Math.max(1, fps);
  const p = Math.min(1, Math.max(0, sceneFrame / Math.max(1, sceneDurationFrames)));
  const ease = p * p * (3 - 2 * p);

  // Cinemática de cámara 2.5D real (scale + pan + tilt/dutch + DOF)
  let baseScale = 1.04;
  let focusX = 0;
  let focusY = 0;
  let camRot = 0;
  let bgBlur = 0;

  switch (shotType) {
    case "extreme_wide":
      baseScale = 0.94;
      focusY = -14;
      break;
    case "wide":
    case "establishing":
      baseScale = 0.97;
      break;
    case "closeup":
      baseScale = 1.32;
      focusX = isPropFocusMode(spec.theme) ? 0 : 120;
      focusY = 60;
      bgBlur = 3.2;
      break;
    case "extreme_closeup":
    case "prop_focus":
      baseScale = isPropFocusMode(spec.theme) ? 1.08 : 1.48;
      focusX = isPropFocusMode(spec.theme) ? 0 : spec.propKind === "turquoise_stone_seal" ? -110 : -190;
      focusY = isPropFocusMode(spec.theme) ? 0 : -40;
      bgBlur = isPropFocusMode(spec.theme) ? 2.5 : 5.5;
      break;
    case "low_angle":
      baseScale = 1.18;
      focusY = 85;
      bgBlur = 1.5;
      break;
    case "high_angle":
      baseScale = 1.11;
      focusY = -58;
      break;
    case "dutch_angle":
      baseScale = 1.2;
      camRot = -4.2;
      bgBlur = 2.0;
      break;
    default:
      baseScale = 1.06;
      break;
  }

  let panX = 0;
  let panY = 0;
  let motionZoom = 0;
  switch (cameraMotion) {
    case "dolly_zoom":
    case "push_in_lento":
    case "dolly_in":
    case "zoom_in":
      motionZoom = ease * 0.1;
      break;
    case "dolly_out":
    case "zoom_out":
      motionZoom = (1 - ease) * 0.08;
      break;
    case "pan_left":
      panX = interpolate(ease, [0, 1], [34, -34]);
      break;
    case "pan_right":
      panX = interpolate(ease, [0, 1], [-34, 34]);
      break;
    case "orbit_drift":
    case "orbit_hero":
    case "dolly_track":
      panX = Math.sin(ease * Math.PI - Math.PI / 2) * 32;
      motionZoom = ease * 0.05;
      break;
    case "rack_focus":
      bgBlur = interpolate(ease, [0, 0.5, 1], [0.5, 5.2, 2.2]);
      motionZoom = ease * 0.06;
      break;
    case "whip_pan":
      panX = (1 - Math.min(1, p * 3.2)) * 120;
      break;
    default:
      panX = Math.sin(t * 0.6) * 8;
      break;
  }

  const totalScale = baseScale + motionZoom;
  const cx = focusX + panX;
  const cy = focusY + panY;

  const layerTransform = (depth: number) =>
    `translate(${(cx * depth).toFixed(1)}px, ${(cy * depth).toFixed(1)}px) scale(${(1 + (totalScale - 1) * depth).toFixed(4)}) rotate(${(camRot * depth).toFixed(2)}deg)`;

  const pal = spec.palette || {};
  const isNight = spec.lightingMood === "candlelight_night" || spec.lightingMood === "storm_night";
  const isMacroTheme = isPropFocusMode(spec.theme);
  const isFantasy =
    spec.theme === "lost_city_temple" ||
    spec.theme === "mystical_sanctum" ||
    spec.theme === "seal_activation_chamber";
  const isCoastal =
    spec.theme === "coastal_lighthouse_cliff" ||
    spec.theme === "stormy_sea_horizon" ||
    spec.theme === "fresnel_lens_macro";
  const skyTop = pal.skyTop || (isCoastal ? "#050E1E" : isFantasy ? "#071E30" : isNight ? "#0B0E1E" : "#1F1638");
  const skyMid = pal.bg60 || (isCoastal ? "#0B1E38" : isFantasy ? "#114B5F" : isNight ? "#1A1633" : "#4A2545");
  const skyHorizon = pal.skyHorizon || (isCoastal ? "#1D4E89" : isFantasy ? "#F59E0B" : isNight ? "#7C2D12" : "#F97316");
  const accent = pal.accent10 || (isCoastal ? "#FBBF24" : isFantasy ? "#2DD4BF" : "#F59E0B");

  // Animación de labios, parpadeo y respiración
  const blink = Math.sin(t * 1.65) > 0.965;
  const breathe = Math.sin(t * 2.1) * 4.5;
  const mouthOpen = isSpeaking ? 3 + Math.abs(Math.sin(wordProgress * Math.PI * 2 + t * 9)) * 11 : 1.5;
  const wingFlap = Math.sin(t * 5.2) * 16;
  const ignite = Math.min(1, Math.max(0.28, spec.sealIgniteProgress ?? 0.55 + Math.sin(t * 2.4) * 0.2));

  return (
    <AbsoluteFill style={{ overflow: "hidden", backgroundColor: skyTop }}>
      {/* CAPA 0 — Cielo, disco solar/lunar y nubes estilizadas (0.15x paralaje) */}
      <AbsoluteFill style={{ transform: layerTransform(0.15), transformOrigin: "center center" }}>
        <svg viewBox="0 0 1080 1920" width="1080" height="1920">
          <defs>
            <linearGradient id="skyGrad25" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={skyTop} />
              <stop offset="52%" stopColor={skyMid} />
              <stop offset="86%" stopColor={skyHorizon} />
              <stop offset="100%" stopColor="#0F172A" />
            </linearGradient>
            <radialGradient id="sunGlow25" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={isFantasy ? "#99F6E4" : "#FEF3C7"} stopOpacity="0.95" />
              <stop offset="38%" stopColor={accent} stopOpacity="0.45" />
              <stop offset="100%" stopColor={accent} stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="1080" height="1920" fill="url(#skyGrad25)" />
          {/* Halo celeste */}
          <circle cx={isFantasy ? 540 : 690} cy={isFantasy ? 520 : 640} r="360" fill="url(#sunGlow25)" />
          <circle
            cx={isFantasy ? 540 : 690}
            cy={isFantasy ? 520 : 640}
            r={isNight ? 96 : 122}
            fill={isNight ? "#E2E8F0" : "#FEF3C7"}
            opacity={isNight ? 0.85 : 0.92}
          />
          {/* Estrellas discretas en noche/mística */}
          {(isNight || isFantasy) &&
            Array.from({ length: 28 }).map((_, i) => (
              <circle
                key={i}
                cx={(i * 197 + 60) % 1080}
                cy={(i * 131 + 40) % 680}
                r={1.8 + (i % 3)}
                fill="#F8FAFC"
                opacity={0.35 + ((i * 17) % 50) / 100}
              />
            ))}
          {/* Nubes gráficas en capas suaves */}
          <g fill={isNight ? "#1E293B" : "#FDE68A"} opacity={isNight ? 0.45 : 0.22}>
            <ellipse cx={220 + Math.sin(t * 0.22) * 18} cy="420" rx="220" ry="38" />
            <ellipse cx={820 - Math.sin(t * 0.18) * 20} cy="340" rx="240" ry="42" />
            <ellipse cx={510 + Math.sin(t * 0.15) * 14} cy="560" rx="280" ry="34" />
          </g>
          {/* Cordilleras lejanas en capas */}
          <path
            d="M0 1090 L165 820 L345 980 L545 730 L745 950 L930 790 L1080 960 L1080 1920 L0 1920 Z"
            fill={isFantasy ? "#0C3547" : "#2D1E3E"}
            opacity="0.88"
          />
          <path
            d="M0 1190 L220 960 L460 1110 L690 880 L895 1060 L1080 970 L1080 1920 L0 1920 Z"
            fill={isFantasy ? "#092534" : "#1D132B"}
          />
        </svg>
      </AbsoluteFill>

      {/* CAPA 1 — Arquitectura / entorno temático lejano (0.35x paralaje + DOF) */}
      <AbsoluteFill
        style={{
          transform: layerTransform(0.35),
          filter: bgBlur > 0.1 ? `blur(${bgBlur.toFixed(1)}px)` : undefined,
        }}
      >
        <svg viewBox="0 0 1080 1920" width="1080" height="1920">
          {spec.theme === "watchmaker_workshop" ? (
            <g>
              {/* Pared de madera cálida del taller con ventana en arco hacia las montañas */}
              <rect x="0" y="0" width="210" height="1450" fill="#2A1811" />
              <rect x="870" y="0" width="210" height="1450" fill="#2A1811" />
              <rect x="0" y="0" width="1080" height="260" fill="#22130D" />
              {/* Marco de arco de la ventana */}
              <path
                d="M190 1280 L190 540 Q540 160 890 540 L890 1280"
                fill="none"
                stroke="#5C3A21"
                strokeWidth="36"
              />
              <line x1="540" y1="350" x2="540" y2="1280" stroke="#472B18" strokeWidth="14" />
              <line x1="190" y1="780" x2="890" y2="780" stroke="#472B18" strokeWidth="14" />
              {/* Relojes de péndulo colgantes en las paredes */}
              <g transform="translate(105, 520)">
                <rect x="-56" y="0" width="112" height="220" rx="14" fill="#3F2417" stroke="#D97706" strokeWidth="4" />
                <circle cx="0" cy="68" r="36" fill="#FEF3C7" stroke="#B45309" strokeWidth="6" />
                <line x1="0" y1="68" x2="0" y2="44" stroke="#1E293B" strokeWidth="4" strokeLinecap="round" />
                <line x1="0" y1="68" x2="18" y2="76" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />
                <g transform={`translate(0, 118) rotate(${Math.sin(t * 2.2) * 14})`}>
                  <line x1="0" y1="0" x2="0" y2="68" stroke="#F59E0B" strokeWidth="4" />
                  <circle cx="0" cy="70" r="14" fill="#F59E0B" />
                </g>
              </g>
              <g transform="translate(975, 500)">
                <rect x="-56" y="0" width="112" height="250" rx="14" fill="#3F2417" stroke="#D97706" strokeWidth="4" />
                <circle cx="0" cy="74" r="38" fill="#FEF3C7" stroke="#B45309" strokeWidth="6" />
                <g transform={`translate(0, 126) rotate(${-Math.sin(t * 1.9) * 12})`}>
                  <line x1="0" y1="0" x2="0" y2="78" stroke="#F59E0B" strokeWidth="4" />
                  <circle cx="0" cy="80" r="15" fill="#FBBF24" />
                </g>
              </g>
              {/* Estanterías laterales con frascos/engranajes */}
              <rect x="20" y="860" width="160" height="16" fill="#5C3A21" />
              <rect x="900" y="860" width="160" height="16" fill="#5C3A21" />
              <circle cx="70" cy="840" r="18" fill="none" stroke="#F59E0B" strokeWidth="5" />
              <circle cx="122" cy="834" r="14" fill="none" stroke="#FBBF24" strokeWidth="4" />
              <rect x="940" y="810" width="28" height="50" rx="6" fill="#D97706" opacity="0.8" />
              <rect x="985" y="822" width="32" height="38" rx="6" fill="#0E7490" opacity="0.85" />
            </g>
          ) : spec.theme === "watchmaker_gears_macro" ? (
            <g>
              {/* Fondo bokeh de engranajes gigantes y luz cálida para plano macro cinematográfico */}
              <rect x="0" y="0" width="1080" height="1920" fill={isNight ? "#120E1E" : "#22141A"} opacity="0.65" />
              <g transform={`translate(210, 460) rotate(${t * 14})`} opacity="0.22">
                <path d={gearPath(0, 0, 260, 210, 14)} fill="#B45309" />
              </g>
              <g transform={`translate(880, 1260) rotate(${-t * 18})`} opacity="0.20">
                <path d={gearPath(0, 0, 290, 235, 16)} fill="#D97706" />
              </g>
            </g>
          ) : spec.theme === "seal_activation_chamber" ? (
            <g>
              {/* Cámara interior de energía turquesa concéntrica para el clímax de activación */}
              <rect x="0" y="0" width="1080" height="1920" fill="#06212C" opacity="0.72" />
              {[280, 420, 560].map((r, i) => (
                <circle
                  key={r}
                  cx="540"
                  cy="920"
                  r={r}
                  fill="none"
                  stroke="#2DD4BF"
                  strokeWidth={i === 0 ? 6 : 3}
                  strokeDasharray="24 20"
                  opacity={0.18 + ignite * 0.25}
                />
              ))}
            </g>
          ) : spec.theme === "coastal_lighthouse_cliff" ? (
            <g>
              {/* Promontorio rocoso + faro costero a franjas rojo/blanco + haz giratorio */}
              <defs>
                <linearGradient id="lhBeam25" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.68" />
                  <stop offset="100%" stopColor="#FBBF24" stopOpacity="0" />
                </linearGradient>
              </defs>
              {/* Haz volumétrico doble barriendo la niebla */}
              <g transform={`translate(760, 495) rotate(${Math.sin(t * 0.9) * 14})`}>
                <polygon points="0,-24 -860,-230 -860,185 0,24" fill="url(#lhBeam25)" opacity="0.72" />
                <polygon points="0,-24 440,-130 440,110 0,24" fill="url(#lhBeam25)" opacity="0.45" />
              </g>
              {/* Acantilado costero */}
              <path d="M520 1320 L585 1135 L730 1055 L960 1085 L1080 1200 L1080 1920 L480 1920 Z" fill="#1E293B" />
              <path d="M620 1280 L690 1100 L860 1080 L1040 1210 L1040 1480 L600 1480 Z" fill="#334155" opacity="0.65" />
              {/* Torre del faro a franjas */}
              <g transform="translate(760, 520)">
                <polygon points="-78,560 78,560 52,0 -52,0" fill="#F1F5F9" />
                <polygon points="-71,445 71,445 64,325 -64,325" fill="#DC2626" />
                <polygon points="-60,210 60,210 55,105 -55,105" fill="#DC2626" />
                {/* Ventanita cálida en torre */}
                <rect x="-12" y="255" width="24" height="36" rx="12" fill="#FDE68A" />
                {/* Galería y linterna */}
                <rect x="-66" y="-12" width="132" height="22" rx="6" fill="#0F172A" />
                <rect x="-46" y="-76" width="92" height="66" rx="6" fill="#FEF08A" stroke="#0F172A" strokeWidth="6" />
                <path d="M-56 -76 Q0 -145 56 -76 Z" fill="#991B1B" />
                <circle cx="0" cy="-42" r="24" fill="#FFFFFF" opacity="0.92" />
              </g>
              {/* Olas oceánicas animadas en primer plano */}
              <path d={`M0 1245 Q180 ${1215 + Math.sin(t * 2.1) * 14} 360 1245 T720 1245 T1080 1245 L1080 1920 L0 1920 Z`} fill="#0F2C59" />
              <path d={`M0 1315 Q220 ${1280 - Math.sin(t * 1.8) * 16} 440 1315 T880 1315 T1080 1315 L1080 1920 L0 1920 Z`} fill="#0A1F40" />
            </g>
          ) : spec.theme === "stormy_sea_horizon" ? (
            <g>
              {/* Horizonte marítimo en tormenta con barco pesquero iluminado por el faro lejano */}
              <g transform={`translate(185, 580) rotate(${-6 + Math.sin(t * 0.8) * 10})`}>
                <polygon points="0,-16 960,-210 960,165 0,16" fill="#FBBF24" opacity="0.22" />
              </g>
              {/* Faro lejano sobre la línea de costa */}
              <g transform="translate(185, 620)">
                <polygon points="-22,290 22,290 12,0 -12,0" fill="#E2E8F0" opacity="0.88" />
                <polygon points="-18,180 18,180 15,120 -15,120" fill="#DC2626" opacity="0.88" />
                <circle cx="0" cy="-6" r="18" fill="#FEF08A" />
                <circle cx="0" cy="-6" r="46" fill="#FBBF24" opacity="0.32" />
              </g>
              {/* Olas de fondo */}
              <path d={`M0 910 Q210 ${882 + Math.sin(t * 2.0) * 14} 420 910 T840 910 T1080 910 L1080 1920 L0 1920 Z`} fill="#0E2A4D" />
              {/* Barco navegando en las olas */}
              <g transform={`translate(${660 + Math.sin(t * 0.35) * 32}, ${1060 + Math.sin(t * 2.2) * 16}) rotate(${Math.sin(t * 1.9) * 5})`}>
                <path d="M-155 0 L155 0 L120 68 L-125 68 Z" fill="#B91C1C" stroke="#7F1D1D" strokeWidth="5" />
                <rect x="-82" y="-76" width="112" height="76" rx="8" fill="#F1F5F9" />
                <rect x="-62" y="-58" width="28" height="24" rx="4" fill="#FDE68A" />
                <rect x="-24" y="-58" width="28" height="24" rx="4" fill="#FDE68A" />
                <rect x="44" y="-128" width="10" height="128" fill="#334155" />
                <circle cx="49" cy="-128" r="10" fill="#FEF08A" />
              </g>
              {/* Olas de primer plano */}
              <path d={`M0 1165 Q190 ${1132 - Math.sin(t * 2.3) * 16} 380 1165 T760 1165 T1080 1165 L1080 1920 L0 1920 Z`} fill="#081D38" />
              <path d={`M0 1285 Q240 ${1252 + Math.sin(t * 1.6) * 12} 480 1285 T960 1285 T1080 1285 L1080 1920 L0 1920 Z`} fill="#051326" />
            </g>
          ) : spec.theme === "fresnel_lens_macro" ? (
            <g>
              {/* Cámara óptica macro con rayos de luz refractados hacia un haz paralelo */}
              <rect x="0" y="0" width="1080" height="1920" fill="#06142A" opacity="0.78" />
              {[-220, -110, 0, 110, 220].map((dy, i) => (
                <line
                  key={dy}
                  x1="0"
                  y1={920 + dy}
                  x2="1080"
                  y2={920 + dy * 0.92}
                  stroke="#FDE68A"
                  strokeWidth={i === 2 ? 12 : 5}
                  opacity={0.22 + ignite * 0.25}
                />
              ))}
            </g>
          ) : spec.theme === "mountain_sunset_summit" ? (
            <g>
              {/* Gran cumbre rocosa al atardecer con pino silueta */}
              <path d="M0 1320 L310 1090 L560 1180 L830 1040 L1080 1230 L1080 1920 L0 1920 Z" fill="#3B2038" />
              <path d="M120 1260 L155 1040 L190 1260 Z" fill="#1E1428" />
              <path d="M890 1240 L935 980 L980 1240 Z" fill="#1E1428" />
            </g>
          ) : (
            <g>
              {/* Templo escalonado de piedra y pilares del santuario de Ciudad Perdida */}
              <rect x="220" y="640" width="640" height="110" fill="#2A2F32" />
              <rect x="275" y="545" width="530" height="100" fill="#343B3E" />
              <rect x="335" y="455" width="410" height="95" fill="#3F474A" />
              <rect x="395" y="385" width="290" height="75" fill="#4B5559" />
              {/* Pilares tallados monumentales */}
              {[130, 865].map((px) => (
                <g key={px}>
                  <rect x={px} y="310" width="88" height="1060" fill="#262D30" />
                  <rect x={px - 14} y="300" width="116" height="44" fill="#3E494D" />
                  <line x1={px + 44} y1="360" x2={px + 44} y2="1120" stroke={accent} strokeWidth="6" opacity={ignite * 0.75} />
                </g>
              ))}
              {/* Escalinata central */}
              {[0, 1, 2, 3, 4, 5, 6].map((st) => (
                <rect
                  key={st}
                  x={340 - st * 22}
                  y={760 + st * 72}
                  width={400 + st * 44}
                  height="64"
                  fill={st % 2 === 0 ? "#465054" : "#374145"}
                  stroke="#1E2528"
                  strokeWidth="3"
                />
              ))}
              {/* Dintel monumental */}
              <rect x="90" y="255" width="900" height="58" rx="8" fill="#323C40" />
              {/* Enredaderas colgantes */}
              <path d="M180 310 Q165 440 205 560" fill="none" stroke="#15803D" strokeWidth="10" opacity="0.82" />
              <path d="M895 310 Q915 470 865 600" fill="none" stroke="#166534" strokeWidth="10" opacity="0.82" />
            </g>
          )}
        </svg>
      </AbsoluteFill>

      {/* CAPA 2 — Escenario medio + Props héroe animados (0.65x paralaje) */}
      <AbsoluteFill style={{ transform: layerTransform(0.65) }}>
        <svg viewBox="0 0 1080 1920" width="1080" height="1920">
          <defs>
            <radialGradient id="propBloom25" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={accent} stopOpacity={isFantasy ? ignite * 0.75 : 0.65} />
              <stop offset="100%" stopColor={accent} stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Suelo / banco / terraza (oculto en macro) */}
          {isMacroTheme ? null : spec.theme === "watchmaker_workshop" ? (
            <g>
              <rect x="0" y="1320" width="1080" height="600" fill="#2A1710" />
              {/* Taburete/silla REAL bajo el relojero (nunca sentado en el aire) */}
              <g transform="translate(275, 1180)">
                <rect x="-78" y="0" width="156" height="28" rx="8" fill="#6D3F22" />
                <rect x="-64" y="26" width="22" height="150" fill="#4A2916" />
                <rect x="42" y="26" width="22" height="150" fill="#4A2916" />
                <rect x="-58" y="96" width="116" height="16" fill="#3B1F10" />
              </g>
              {/* Mesa robusta de trabajo */}
              <rect x="460" y="1140" width="580" height="36" rx="8" fill="#784421" stroke="#3F2417" strokeWidth="4" />
              <rect x="510" y="1176" width="44" height="280" fill="#452513" />
              <rect x="940" y="1176" width="44" height="280" fill="#452513" />
            </g>
          ) : (
            <g>
              <rect x="0" y="1290" width="1080" height="630" fill={isFantasy ? "#1F292E" : "#2B1A2F"} />
              <rect x="0" y="1290" width="1080" height="16" fill={accent} opacity="0.28" />
              {/* Banco de piedra cuando la escena es cumbre */}
              {spec.theme === "mountain_sunset_summit" ? (
                <g transform="translate(275, 1190)">
                  <rect x="-92" y="0" width="184" height="34" rx="6" fill="#57534E" />
                  <rect x="-72" y="34" width="38" height="100" fill="#44403C" />
                  <rect x="34" y="34" width="38" height="100" fill="#44403C" />
                </g>
              ) : null}
            </g>
          )}

          {/* PROP HÉROE ANIMADO */}
          {spec.propKind === "antique_pocket_watch" ? (
            <g transform={isMacroTheme ? "translate(540, 920) scale(1.85)" : "translate(745, 920)"}>
              <circle r="245" fill="url(#propBloom25)" />
              {/* Anillo superior del reloj de bolsillo */}
              <circle cx="0" cy="-185" r="28" fill="none" stroke="#D97706" strokeWidth="14" />
              <rect x="-24" y="-168" width="48" height="28" rx="6" fill="#B45309" />
              {/* Caja de bronce */}
              <circle r="158" fill="#1E140E" stroke="#F59E0B" strokeWidth="18" />
              <circle r="136" fill="none" stroke="#B45309" strokeWidth="4" />
              {/* 3 engranajes dentados girando engranados */}
              <g transform={`translate(-36, 18) rotate(${t * 36})`}>
                <path d={gearPath(0, 0, 62, 48, 12)} fill="#D97706" stroke="#78350F" strokeWidth="3" />
                <circle r="16" fill="#1E140E" />
              </g>
              <g transform={`translate(48, -26) rotate(${-t * 48 + 15})`}>
                <path d={gearPath(0, 0, 44, 33, 9)} fill="#FBBF24" stroke="#78350F" strokeWidth="3" />
                <circle r="11" fill="#1E140E" />
              </g>
              <g transform={`translate(42, 58) rotate(${-t * 62 + 8})`}>
                <path d={gearPath(0, 0, 32, 23, 8)} fill="#B45309" stroke="#FEF3C7" strokeWidth="2" />
                <circle r="8" fill="#1E140E" />
              </g>
              {/* Manecillas del reloj */}
              <g transform={`rotate(${t * 18})`}>
                <line x1="0" y1="10" x2="0" y2="-108" stroke="#FEF3C7" strokeWidth="7" strokeLinecap="round" />
              </g>
              <g transform={`rotate(${t * 4 + 125})`}>
                <line x1="0" y1="10" x2="0" y2="-74" stroke="#FDE68A" strokeWidth="10" strokeLinecap="round" />
              </g>
              <circle r="11" fill="#FEF3C7" />
            </g>
          ) : spec.propKind === "warm_candle_lamp" ? (
            <g transform={isMacroTheme ? "translate(540, 920) scale(1.75)" : "translate(740, 960)"}>
              <circle r="240" fill="url(#propBloom25)" />
              {/* Carta doblada sellada en cera */}
              <rect x="-150" y="132" width="160" height="48" rx="6" fill="#FEF3C7" stroke="#B45309" strokeWidth="3" transform="rotate(-6)" />
              <circle cx="-72" cy="156" r="14" fill="#DC2626" />
              {/* Candelero de bronce y llama viva */}
              <rect x="-26" y="110" width="52" height="70" rx="6" fill="#B45309" />
              <rect x="-62" y="164" width="124" height="20" rx="8" fill="#92400E" />
              <rect x="-20" y="-12" width="40" height="128" rx="6" fill="#FEFCE8" />
              <path
                d={`M0 ${-18 - Math.sin(t * 10) * 6} Q${24 + Math.sin(t * 14) * 5} ${-60} 0 ${-98 - Math.sin(t * 8) * 10} Q${-24 - Math.cos(t * 11) * 4} ${-60} 0 ${-18 - Math.sin(t * 10) * 6} Z`}
                fill="#F59E0B"
              />
              <ellipse cx="0" cy="-48" rx="10" ry="20" fill="#FEF3C7" />
            </g>
          ) : spec.propKind === "fresnel_lens_optics" ? (
            /* Lente escalonada de Fresnel animada con anillos de cristal y haz paralelo */
            <g transform={isMacroTheme ? "translate(540, 920) scale(1.7)" : "translate(690, 900)"}>
              <circle r="275" fill="url(#propBloom25)" />
              {/* Rayos paralelos dorados saliendo hacia la derecha */}
              {[-130, -65, 0, 65, 130].map((ry) => (
                <line key={ry} x1="40" y1={ry} x2="360" y2={ry} stroke="#FDE68A" strokeWidth={ry === 0 ? 12 : 6} strokeLinecap="round" opacity={0.48 + Math.sin(t * 2.5 + ry) * 0.18} />
              ))}
              {/* Base de latón */}
              <rect x="-92" y="172" width="184" height="30" rx="8" fill="#B45309" stroke="#78350F" strokeWidth="4" />
              <rect x="-54" y="138" width="108" height="38" rx="6" fill="#D97706" />
              {/* Anillos de cristal escalonados girando */}
              <g transform={`rotate(${t * 14})`}>
                <circle r="168" fill="#0C2D48" fillOpacity="0.45" stroke="#FBBF24" strokeWidth="14" />
                <circle r="132" fill="none" stroke="#7DD3FC" strokeWidth="12" strokeDasharray="36 12" />
                <circle r="92" fill="none" stroke="#BAE6FD" strokeWidth="10" strokeDasharray="24 10" />
                <circle r="52" fill="none" stroke="#FDE68A" strokeWidth="8" />
              </g>
              <circle r="28" fill="#FEF9C3" />
              <circle r="14" fill="#FFFFFF" />
            </g>
          ) : (
            /* Sello circular de piedra tallada con anillos rúnicos turquesa */
            <g transform={isMacroTheme ? "translate(540, 920) scale(1.62)" : "translate(650, 860)"}>
              <circle r="290" fill="url(#propBloom25)" />
              <circle r="196" fill="#263238" stroke="#475569" strokeWidth="18" />
              <g transform={`rotate(${t * 22})`}>
                <circle r="154" fill="none" stroke="#2DD4BF" strokeWidth="10" strokeDasharray="28 18" opacity={ignite} />
              </g>
              <g transform={`rotate(${-t * 32})`}>
                <circle r="110" fill="none" stroke="#5EEAD4" strokeWidth="8" strokeDasharray="18 14" opacity={ignite} />
              </g>
              <polygon
                points="0,-64 56,0 0,64 -56,0"
                fill="#14B8A6"
                stroke="#CCFBF1"
                strokeWidth="5"
                opacity={0.75 + ignite * 0.25}
              />
              <circle r="20" fill="#F0FDFA" opacity={ignite} />
            </g>
          )}
        </svg>
      </AbsoluteFill>

      {/* CAPA 3 — Personajes y Criaturas 2.5D articuladas (1.0x paralaje, oculta en macro de prop) */}
      {isMacroTheme ? null : (
      <AbsoluteFill style={{ transform: layerTransform(1.0) }}>
        <svg viewBox="0 0 1080 1920" width="1080" height="1920">
          {/* Criatura alada mística estilizada (SOLO fantasía — cero cápsulas ni rectángulos negros) */}
          {spec.companionArchetype === "winged_mystic_creature" ? (
            <g transform={`translate(760, ${520 + Math.sin(t * 2.2) * 26})`}>
              <defs>
                <linearGradient id="wingGrad25" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#99F6E4" stopOpacity="0.92" />
                  <stop offset="55%" stopColor="#0EA5E9" stopOpacity="0.78" />
                  <stop offset="100%" stopColor="#1E3A8A" stopOpacity="0.65" />
                </linearGradient>
              </defs>
              {/* Ala trasera */}
              <path
                d={`M-20 0 Q-140 ${-160 - wingFlap} -240 ${-50 - wingFlap * 1.2} Q-170 40 -75 28 Z`}
                fill="url(#wingGrad25)"
                opacity="0.7"
              />
              {/* Cola fluida luminosa */}
              <path
                d={`M-45 38 Q-145 ${95 + Math.sin(t * 3.1) * 22} -230 ${62 + Math.cos(t * 2.8) * 18}`}
                fill="none"
                stroke="#5EEAD4"
                strokeWidth="16"
                strokeLinecap="round"
                opacity="0.82"
              />
              {/* Cuerpo elegante */}
              <path d="M-55 24 Q10 -48 92 -18 Q120 12 72 48 Q-10 66 -55 24 Z" fill="#0E7490" stroke="#99F6E4" strokeWidth="3" />
              {/* Cabeza estilizada con cresta */}
              <path d="M72 -18 Q128 -54 152 -8 Q124 22 72 16 Z" fill="#155E75" stroke="#99F6E4" strokeWidth="3" />
              <path d="M98 -34 Q118 -86 78 -68" fill="#5EEAD4" />
              <circle cx="122" cy="-14" r="6" fill="#FDE047" />
              {/* Ala delantera orgánica por capas */}
              <path
                d={`M-10 -6 Q45 ${-195 + wingFlap} 165 ${-145 + wingFlap * 1.1} Q95 ${-40 + wingFlap * 0.4} 28 18 Z`}
                fill="url(#wingGrad25)"
                stroke="#CCFBF1"
                strokeWidth="2.5"
              />
              <path
                d={`M0 4 Q28 ${-130 + wingFlap * 0.9} 120 ${-98 + wingFlap} Q70 -20 18 14 Z`}
                fill="#5EEAD4"
                opacity="0.4"
              />
            </g>
          ) : null}

          {/* Protagonista articulado 2.5D */}
          {spec.characterArchetype === "elder_watchmaker" ? (
            <g transform={`translate(305, ${spec.isSeated ? 1165 : 1195})`}>
              {/* Piernas (sentadas sobre el taburete REAL o de pie) */}
              <rect x="-58" y="0" width="44" height="165" rx="18" fill="#1E293B" />
              <rect x="14" y="0" width="44" height="165" rx="18" fill="#1E293B" />
              <ellipse cx="-34" cy="172" rx="34" ry="18" fill="#451A03" />
              <ellipse cx="42" cy="172" rx="34" ry="18" fill="#451A03" />

              {/* Torso con respiración suave */}
              <g transform={`translate(0, ${breathe})`}>
                {/* Chaleco de lana y camisa enrollada */}
                <path d="M-86 -20 L-70 -240 Q0 -268 70 -240 L86 -20 Z" fill="#334155" stroke="#1E293B" strokeWidth="4" />
                {/* Delantal de cuero de relojero */}
                <path d="M-64 -180 L64 -180 L76 -12 L-76 -12 Z" fill="#78350F" stroke="#451A03" strokeWidth="4" />
                <rect x="-32" y="-96" width="64" height="44" rx="8" fill="#92400E" />
                {/* Brazo articulado extendiéndose hacia el reloj/lámpara */}
                <g transform={`translate(62, -198) rotate(${spec.isReaching ? -34 + Math.sin(t * 2.2) * 5 : -14 + Math.sin(t * 1.8) * 6})`}>
                  <rect x="-18" y="-12" width="138" height="42" rx="20" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="3" />
                  <circle cx="128" cy="10" r="24" fill="#E0B38A" />
                </g>
                {/* Cuello y cabeza */}
                <rect x="-24" y="-282" width="48" height="52" rx="18" fill="#D4A373" />
                <g transform={`translate(0, -350) rotate(${isSpeaking ? Math.sin(t * 4.2) * 2.8 : Math.sin(t * 1.4) * 1.4})`}>
                  <circle r="92" fill="#E0B38A" />
                  {/* Cabello plateado + barba cuidada */}
                  <path d="M-92 -10 Q-84 -108 0 -106 Q84 -108 92 -10 Q66 -58 0 -54 Q-66 -58 -92 -10 Z" fill="#CBD5E1" />
                  <path d="M-76 26 Q0 128 76 26 Q42 74 0 74 Q-42 74 -76 26 Z" fill="#E2E8F0" />
                  {/* Ojos mirando hacia el reloj */}
                  {[-30, 30].map((ex) => (
                    <g key={ex}>
                      <ellipse cx={ex + 6} cy="-4" rx="12" ry={blink ? 2 : 12} fill="#FFFFFF" />
                      {!blink && <circle cx={ex + 10} cy="-4" r="6" fill="#1E293B" />}
                    </g>
                  ))}
                  {/* Lentes de latón PERSISTENTES (nunca parpadean ni desaparecen) */}
                  <g stroke="#F59E0B" strokeWidth="5" fill="rgba(254,243,199,0.14)">
                    <circle cx="-24" cy="-4" r="24" />
                    <circle cx="36" cy="-4" r="24" />
                    <line x1="0" y1="-4" x2="12" y2="-4" />
                  </g>
                  {/* Boca con lip-sync exacto */}
                  <ellipse cx="6" cy="40" rx="15" ry={mouthOpen * 0.72} fill="#7C2D12" />
                </g>
              </g>
            </g>
          ) : spec.characterArchetype === "coastal_engineer" ? (
            /* Ingeniero óptico Fresnel con abrigo naval y lentes persistentes */
            <g transform="translate(270, 1215)">
              <rect x="-46" y="-8" width="40" height="175" rx="16" fill="#0F172A" />
              <rect x="14" y="-8" width="40" height="175" rx="16" fill="#0F172A" />
              <ellipse cx="-24" cy="172" rx="34" ry="18" fill="#1E293B" />
              <ellipse cx="36" cy="172" rx="34" ry="18" fill="#1E293B" />
              <g transform={`translate(0, ${breathe})`}>
                <path d="M-82 -16 L-64 -240 Q0 -266 64 -240 L82 -16 Z" fill="#1E3A5F" stroke="#38BDF8" strokeWidth="3.5" />
                <rect x="-14" y="-235" width="28" height="218" fill="#0F2942" />
                {[-180, -125, -70].map((by) => (
                  <circle key={by} cx="0" cy={by} r="6" fill="#FBBF24" />
                ))}
                <g transform={`translate(60, -198) rotate(${spec.isReaching ? -30 + Math.sin(t * 2.1) * 5 : -14 + Math.sin(t * 1.8) * 5})`}>
                  <rect x="-16" y="-12" width="142" height="38" rx="18" fill="#1E3A5F" stroke="#60A5FA" strokeWidth="3" />
                  <circle cx="132" cy="6" r="22" fill="#E6BC98" />
                </g>
                <rect x="-24" y="-282" width="48" height="52" rx="18" fill="#D4A373" />
                <g transform={`translate(0, -348) rotate(${isSpeaking ? Math.sin(t * 4.2) * 2.6 : Math.sin(t * 1.3) * 1.2})`}>
                  <circle r="88" fill="#E6BC98" />
                  <path d="M-88 -14 Q-78 -108 0 -104 Q78 -108 88 -14 Q58 -60 0 -54 Q-58 -60 -88 -14 Z" fill="#2C1D14" />
                  {[-28, 28].map((ex) => (
                    <g key={ex}>
                      <ellipse cx={ex + 6} cy="-4" rx="12" ry={blink ? 2 : 12} fill="#FFFFFF" />
                      {!blink && <circle cx={ex + 10} cy="-4" r="6" fill="#0F172A" />}
                    </g>
                  ))}
                  <g stroke="#FBBF24" strokeWidth="5" fill="rgba(254,243,199,0.12)">
                    <circle cx="-22" cy="-4" r="22" />
                    <circle cx="34" cy="-4" r="22" />
                    <line x1="0" y1="-4" x2="12" y2="-4" />
                  </g>
                  <ellipse cx="6" cy="40" rx="14" ry={mouthOpen * 0.72} fill="#7C2D12" />
                </g>
              </g>
            </g>
          ) : (
            /* Explorador humano de fantasía (capa turquesa, bolso de cuero, cero cápsulas) */
            <g transform="translate(290, 1185)">
              {/* Capa ondeando al viento */}
              <path
                d={`M-35 -235 Q-145 ${-60 + Math.sin(t * 2.5) * 14} -168 ${140 + Math.sin(t * 2.8) * 18} L-28 96 Z`}
                fill="#0E7490"
                stroke="#083344"
                strokeWidth="4"
              />
              {/* Botas y piernas */}
              <rect x="-46" y="-12" width="40" height="175" rx="16" fill="#1E293B" />
              <rect x="16" y="-12" width="40" height="175" rx="16" fill="#1E293B" />
              <ellipse cx="-24" cy="172" rx="34" ry="18" fill="#451A03" />
              <ellipse cx="38" cy="172" rx="34" ry="18" fill="#451A03" />
              {/* Torso con túnica y bandolera */}
              <g transform={`translate(0, ${breathe})`}>
                <path d="M-76 -16 L-62 -236 Q0 -264 62 -236 L76 -16 Z" fill="#155E75" stroke="#2DD4BF" strokeWidth="4" />
                <line x1="-58" y1="-224" x2="62" y2="-36" stroke="#78350F" strokeWidth="18" />
                <rect x="-94" y="-68" width="52" height="62" rx="10" fill="#78350F" stroke="#451A03" strokeWidth="3" />
                {/* Brazo alcanzando el sello turquesa */}
                <g transform={`translate(56, -196) rotate(${spec.isReaching ? -32 + Math.sin(t * 2.0) * 6 : -18 + Math.sin(t * 1.6) * 5})`}>
                  <rect x="-16" y="-14" width="152" height="38" rx="18" fill="#0E7490" stroke="#5EEAD4" strokeWidth="3" />
                  <circle cx="142" cy="5" r="22" fill="#DEB089" />
                  {spec.isReaching && <circle cx="148" cy="5" r="34" fill="#5EEAD4" opacity="0.32" />}
                </g>
                {/* Cabeza expresiva */}
                <rect x="-22" y="-278" width="44" height="48" rx="16" fill="#C99870" />
                <g transform={`translate(0, -342) rotate(${isSpeaking ? Math.sin(t * 4.5) * 2.6 : 0})`}>
                  <circle r="86" fill="#DEB089" />
                  <path d="M-86 -16 Q-74 -106 16 -102 Q90 -96 86 -18 Q48 -60 -8 -54 Q-52 -50 -86 -16 Z" fill="#1E293B" />
                  {[-24, 30].map((ex) => (
                    <g key={ex}>
                      <ellipse cx={ex + 6} cy="-4" rx="11" ry={blink ? 2 : 11} fill="#FFFFFF" />
                      {!blink && <circle cx={ex + 10} cy="-4" r="5.5" fill="#0F172A" />}
                    </g>
                  ))}
                  <ellipse cx="6" cy="36" rx="13" ry={mouthOpen * 0.7} fill="#7C2D12" />
                </g>
              </g>
            </g>
          )}
        </svg>
      </AbsoluteFill>
      )}

      {/* CAPA 4 — Rayos de luz, partículas contextuales y viñeta cinematográfica */}
      <AbsoluteFill style={{ pointerEvents: "none" }}>
        <svg viewBox="0 0 1080 1920" width="1080" height="1920">
          <defs>
            <radialGradient id="vignette25" cx="50%" cy="48%" r="72%">
              <stop offset="56%" stopColor="#000000" stopOpacity="0" />
              <stop offset="100%" stopColor="#020617" stopOpacity="0.62" />
            </radialGradient>
          </defs>
          {/* Haz diagonal de luz solar o mística */}
          <polygon
            points={isFantasy ? "440,0 780,0 980,1920 260,1920" : "580,0 1040,0 820,1920 240,1920"}
            fill={accent}
            opacity={isNight ? 0.08 : 0.11}
          />
          {/* Partículas contextuales */}
          {spec.particles !== "none" &&
            Array.from({ length: 18 }).map((_, i) => {
              const px = (i * 173 + 90 + Math.sin(t * 0.9 + i) * 28) % 1080;
              const py = (1820 - ((t * (28 + (i % 5) * 8) + i * 110) % 1620));
              return (
                <circle
                  key={i}
                  cx={px}
                  cy={py}
                  r={3 + (i % 4)}
                  fill={spec.particles === "turquoise_spores" ? "#5EEAD4" : "#FDE68A"}
                  opacity={0.32 + (i % 3) * 0.16}
                />
              );
            })}
          <rect width="1080" height="1920" fill="url(#vignette25)" />
        </svg>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
