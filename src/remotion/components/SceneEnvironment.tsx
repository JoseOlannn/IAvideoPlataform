import React from "react";
import { Easing, interpolate, useVideoConfig } from "remotion";
import type {
  BackgroundId,
  CameraMotion,
  LightingMood,
  MediaAssetSpec,
  ShotType,
  WorldAction,
} from "../../types/video";
import {
  CinematicCanvas3D,
  isCinematicSimBackground,
} from "./CinematicCanvas3D";

type SceneEnvironmentProps = {
  backgroundId: BackgroundId;
  cameraMotion: CameraMotion;
  sceneFrame: number;
  sceneDurationFrames: number;
  shotType?: ShotType;
  lighting?: LightingMood;
  worldAction?: WorldAction;
  mediaAsset?: MediaAssetSpec | null;
  backLayer?: React.ReactNode;
  frontLayer?: React.ReactNode;
  children?: React.ReactNode;
};

const SVG_BASE: React.CSSProperties = {
  position: "absolute",
  inset: 0,
  width: "100%",
  height: "100%",
};

/* ---------- 5 MUNDOS CIENTÍFICOS ANIMADOS (DOCUMENTAL) ---------- */

const EarthSpaceSpin: React.FC<{ sceneFrame: number }> = ({ sceneFrame }) => {
  const slideX = (sceneFrame * 3.8) % 440;
  const orbitDeg = (sceneFrame * 0.9) % 360;
  const twinkle = 0.5 + 0.5 * Math.sin(sceneFrame * 0.14);
  return (
    <svg viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice" style={SVG_BASE}>
      <defs>
        <linearGradient id="essSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#020617" />
          <stop offset="50%" stopColor="#0B1120" />
          <stop offset="100%" stopColor="#172554" />
        </linearGradient>
        <radialGradient id="essAtmo" cx="50%" cy="50%" r="50%">
          <stop offset="68%" stopColor="#38BDF8" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="essSunRim" cx="28%" cy="30%" r="72%">
          <stop offset="0%" stopColor="#E0F2FE" stopOpacity="0.32" />
          <stop offset="55%" stopColor="#0284C7" stopOpacity="0" />
          <stop offset="100%" stopColor="#020617" stopOpacity="0.65" />
        </radialGradient>
        <clipPath id="essGlobe">
          <circle cx="540" cy="860" r="330" />
        </clipPath>
      </defs>
      <rect width="1080" height="1920" fill="url(#essSky)" />
      {/* Nebulosa sutil */}
      <ellipse cx="260" cy="480" rx="420" ry="260" fill="#4338CA" opacity="0.16" />
      <ellipse cx="860" cy="1280" rx="380" ry="240" fill="#0369A1" opacity="0.16" />
      {/* Estrellas */}
      <g fill="#F8FAFC">
        {[
          [90, 180, 3], [240, 290, 2], [430, 140, 3.5], [760, 220, 2.5], [960, 170, 3],
          [140, 620, 2], [930, 560, 2.8], [180, 1420, 2.5], [880, 1490, 3], [520, 1680, 2],
          [320, 1340, 2], [740, 1380, 2.2], [620, 310, 2.5], [880, 360, 2],
        ].map(([x, y, r], i) => (
          <circle key={i} cx={x} cy={y} r={r} opacity={i % 2 === 0 ? twinkle : 0.72} />
        ))}
      </g>
      {/* Halo atmosférico */}
      <circle cx="540" cy="860" r="420" fill="url(#essAtmo)" />
      {/* Globo terráqueo girando continuamente */}
      <circle cx="540" cy="860" r="330" fill="#0369A1" />
      <g clipPath="url(#essGlobe)">
        <g transform={`translate(${slideX - 220}, 0)`}>
          {[0, 440, 880].map((off) => (
            <g key={off} transform={`translate(${off}, 0)`}>
              <path d="M120,680 Q210,620 290,690 Q310,790 220,840 Q150,820 120,680 Z" fill="#16A34A" />
              <path d="M260,880 Q340,860 365,980 Q310,1110 245,1030 Q230,940 260,880 Z" fill="#22C55E" />
              <path d="M40,880 Q110,850 140,940 Q80,1010 30,950 Z" fill="#15803D" />
              {/* Nubes */}
              <ellipse cx="180" cy="740" rx="85" ry="18" fill="#FFFFFF" opacity="0.28" />
              <ellipse cx="320" cy="960" rx="95" ry="20" fill="#FFFFFF" opacity="0.24" />
            </g>
          ))}
        </g>
        {/* Sombra terminador 3D */}
        <circle cx="540" cy="860" r="330" fill="url(#essSunRim)" />
        {/* Línea ecuatorial animada */}
        <ellipse cx="540" cy="860" rx="330" ry="70" fill="none" stroke="#FACC15" strokeWidth="4" strokeDasharray="18 14" opacity="0.7" />
      </g>
      <circle cx="540" cy="860" r="330" fill="none" stroke="#7DD3FC" strokeWidth="6" opacity="0.75" />
      {/* Órbita / vector velocidad */}
      <ellipse cx="540" cy="860" rx="440" ry="118" fill="none" stroke="#FACC15" strokeWidth="3.5" opacity="0.45" transform="rotate(-12 540 860)" />
      <g transform={`rotate(${orbitDeg}, 540, 860)`}>
        <circle cx="540" cy="420" r="16" fill="#FEF08A" />
      </g>
    </svg>
  );
};

const EarthSuddenBrake: React.FC<{ sceneFrame: number }> = ({ sceneFrame }) => {
  const wave1 = 330 + ((sceneFrame * 11) % 240);
  const wave2 = 330 + (((sceneFrame + 12) * 11) % 240);
  const streakShift = (sceneFrame * 24) % 1080;
  return (
    <svg viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice" style={SVG_BASE}>
      <defs>
        <linearGradient id="esbSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1F0A0A" />
          <stop offset="55%" stopColor="#450A0A" />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
      </defs>
      <rect width="1080" height="1920" fill="url(#esbSky)" />
      {/* Ondas de choque expansivas */}
      <circle cx="540" cy="860" r={wave1} fill="none" stroke="#EF4444" strokeWidth="10" opacity={Math.max(0, 1 - (wave1 - 330) / 240)} />
      <circle cx="540" cy="860" r={wave2} fill="none" stroke="#FACC15" strokeWidth="7" opacity={Math.max(0, 1 - (wave2 - 330) / 240)} />
      {/* Planeta frenando */}
      <circle cx="540" cy="860" r="320" fill="#1D4ED8" stroke="#FCA5A5" strokeWidth="10" />
      <path d="M360,720 Q480,640 590,740 Q620,860 510,930 Q390,890 360,720 Z" fill="#16A34A" />
      <path d="M590,940 Q680,910 720,1040 Q640,1110 560,1040 Z" fill="#22C55E" />
      {/* Vientos supersónicos desgarrando hacia el este */}
      <g stroke="#FEF08A" strokeLinecap="round" opacity="0.72">
        {[560, 680, 790, 920, 1050, 1180].map((y, idx) => (
          <line
            key={y}
            x1={(streakShift + idx * 190) % 1080 - 200}
            y1={y}
            x2={(streakShift + idx * 190) % 1080 + 180}
            y2={y}
            strokeWidth={idx % 2 === 0 ? 10 : 6}
          />
        ))}
      </g>
    </svg>
  );
};

const EarthOceansPoles: React.FC<{ sceneFrame: number }> = ({ sceneFrame }) => {
  const flow = (sceneFrame * 4) % 80;
  return (
    <svg viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice" style={SVG_BASE}>
      <defs>
        <linearGradient id="eopSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#020617" />
          <stop offset="100%" stopColor="#0C4A6E" />
        </linearGradient>
        <clipPath id="eopClip">
          <circle cx="540" cy="880" r="330" />
        </clipPath>
      </defs>
      <rect width="1080" height="1920" fill="url(#eopSky)" />
      <circle cx="540" cy="880" r="330" fill="#CA8A04" />
      <g clipPath="url(#eopClip)">
        {/* Super-océano norte */}
        <rect x="200" y="530" width="680" height="230" fill="#0284C7" />
        {/* Super-océano sur */}
        <rect x="200" y="1000" width="680" height="240" fill="#0284C7" />
        {/* Continente seco ecuatorial */}
        <rect x="200" y="760" width="680" height="240" fill="#D97706" />
        <path d="M220,820 Q420,780 620,840 Q760,810 860,860 L860,960 Q640,990 420,940 Q280,980 220,930 Z" fill="#F59E0B" opacity="0.85" />
        {/* Flechas de migración hacia los polos */}
        <g stroke="#7DD3FC" strokeWidth="8" strokeLinecap="round">
          {[360, 540, 720].map((x) => (
            <g key={x}>
              <line x1={x} y1={840 - flow * 0.6} x2={x} y2={660 - flow * 0.4} />
              <line x1={x} y1={920 + flow * 0.6} x2={x} y2={1100 + flow * 0.4} />
            </g>
          ))}
        </g>
      </g>
      <circle cx="540" cy="880" r="330" fill="none" stroke="#38BDF8" strokeWidth="7" />
    </svg>
  );
};

const EarthDayNightSplit: React.FC<{ sceneFrame: number }> = ({ sceneFrame }) => {
  const drift = (sceneFrame * 2) % 100;
  return (
    <svg viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice" style={SVG_BASE}>
      <defs>
        <linearGradient id="daySide" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F97316" />
          <stop offset="55%" stopColor="#EA580C" />
          <stop offset="100%" stopColor="#7C2D12" />
        </linearGradient>
        <linearGradient id="nightSide" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#020617" />
          <stop offset="60%" stopColor="#1E3A8A" />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
      </defs>
      {/* Mitad día abrasador */}
      <rect x="0" y="0" width="540" height="1920" fill="url(#daySide)" />
      <circle cx="190" cy="480" r="140" fill="#FEF08A" opacity="0.92" />
      <circle cx="190" cy="480" r="195" fill="#FDE047" opacity="0.22" />
      {/* Mitad noche congelada */}
      <rect x="540" y="0" width="540" height="1920" fill="url(#nightSide)" />
      <circle cx="880" cy="480" r="95" fill="#E0F2FE" opacity="0.88" />
      {/* Cristales de hielo cayendo */}
      <g fill="#BAE6FD" opacity="0.72">
        {[610, 710, 820, 930, 1020].map((x, i) => (
          <circle key={x} cx={x} cy={(drift * 16 + i * 290) % 1920} r={6 + (i % 3) * 3} />
        ))}
      </g>
      {/* Línea divisoria dramática */}
      <rect x="532" y="0" width="16" height="1920" fill="#FFFFFF" opacity="0.85" />
    </svg>
  );
};

const CityInertiaStorm: React.FC<{ sceneFrame: number }> = ({ sceneFrame }) => {
  const streak = (sceneFrame * 32) % 1400;
  return (
    <svg viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice" style={SVG_BASE}>
      <defs>
        <linearGradient id="cisSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0F172A" />
          <stop offset="60%" stopColor="#334155" />
          <stop offset="100%" stopColor="#475569" />
        </linearGradient>
      </defs>
      <rect width="1080" height="1320" fill="url(#cisSky)" />
      {/* Edificios ligeramente inclinados por el viento */}
      <g transform="skewX(-4)">
        <rect x="60" y="640" width="190" height="720" fill="#0F172A" />
        <rect x="270" y="500" width="230" height="860" fill="#1E293B" />
        <rect x="520" y="690" width="210" height="670" fill="#0F172A" />
        <rect x="750" y="560" width="240" height="800" fill="#1E293B" />
        <g fill="#FEF08A" opacity="0.6">
          <rect x="305" y="560" width="38" height="44" rx="4" />
          <rect x="375" y="560" width="38" height="44" rx="4" />
          <rect x="795" y="630" width="38" height="44" rx="4" />
          <rect x="865" y="720" width="38" height="44" rx="4" />
        </g>
      </g>
      {/* Carretera */}
      <rect y="1280" width="1080" height="640" fill="#1E293B" />
      <rect y="1264" width="1080" height="22" fill="#64748B" />
      {/* Ráfagas horizontales supersónicas */}
      <g stroke="#E2E8F0" strokeLinecap="round" opacity="0.55">
        {[340, 520, 740, 960, 1140, 1460].map((y, idx) => (
          <line
            key={y}
            x1={((streak + idx * 240) % 1400) - 240}
            y1={y}
            x2={((streak + idx * 240) % 1400) + 120}
            y2={y + 8}
            strokeWidth={idx % 2 === 0 ? 7 : 4}
          />
        ))}
      </g>
    </svg>
  );
};

/* ---------- LOCACIONES NARRATIVAS DETALLADAS ---------- */

const HospitalExteriorNoche: React.FC<{ sceneFrame: number }> = ({ sceneFrame }) => {
  const siren = 0.5 + 0.5 * Math.sin(sceneFrame * 0.45);
  return (
    <svg viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice" style={SVG_BASE}>
      <rect width="1080" height="1920" fill="#0F172A" />
      <circle cx="170" cy="280" r="62" fill="#FEF9C3" />
      {/* Edificio hospital */}
      <rect x="120" y="540" width="840" height="760" rx="14" fill="#CBD5E1" stroke="#0F172A" strokeWidth="10" />
      <rect x="440" y="450" width="200" height="110" rx="12" fill="#FFFFFF" stroke="#0284C7" strokeWidth="8" />
      <rect x="524" y="468" width="32" height="74" rx="4" fill="#EF4444" />
      <rect x="503" y="489" width="74" height="32" rx="4" fill="#EF4444" />
      {/* Ventanas iluminadas */}
      {[180, 320, 620, 760].map((x) =>
        [640, 810, 980].map((y) => (
          <rect key={`${x}-${y}`} x={x} y={y} width="96" height="90" rx="8" fill="#FEF3C7" opacity="0.82" />
        ))
      )}
      {/* Acceso urgencias */}
      <rect x="410" y="1090" width="260" height="210" fill="#0284C7" />
      <rect x="440" y="1120" width="200" height="180" fill="#38BDF8" opacity="0.55" />
      {/* Resplandor sirena */}
      <ellipse cx="260" cy="1280" rx="220" ry="60" fill="#EF4444" opacity={0.18 + siren * 0.28} />
      <rect y="1300" width="1080" height="620" fill="#1E293B" />
    </svg>
  );
};

const UrgenciasBackground: React.FC<{ sceneFrame: number }> = ({ sceneFrame }) => {
  const pulse = (sceneFrame * 6) % 240;
  return (
    <svg viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice" style={SVG_BASE}>
      <rect width="1080" height="1280" fill="#ECFEFF" />
      <rect y="880" width="1080" height="400" fill="#BAE6FD" opacity="0.55" />
      <rect y="1280" width="1080" height="640" fill="#CBD5E1" />
      {/* Franja roja urgencias */}
      <rect y="360" width="1080" height="26" fill="#EF4444" />
      {/* Monitor pared */}
      <rect x="640" y="470" width="320" height="210" rx="16" fill="#0F172A" stroke="#334155" strokeWidth="10" />
      <rect x="662" y="492" width="276" height="166" rx="8" fill="#052E16" />
      <g clipPath="inset(0 round 8px)">
        <polyline
          transform={`translate(${662 - pulse * 0.4}, 575)`}
          points="0,0 50,0 70,-38 90,42 110,-62 130,18 150,0 230,0 250,-38 270,42 290,-62 310,18 330,0 420,0"
          fill="none"
          stroke="#34D399"
          strokeWidth="6"
          strokeLinecap="round"
        />
      </g>
      <rect x="0" y="386" width="160" height="894" fill="#E0F2FE" opacity="0.88" />
    </svg>
  );
};

const QuirofanoBackground: React.FC = () => (
  <svg viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice" style={SVG_BASE}>
    <rect width="1080" height="1280" fill="#E0F2FE" />
    <rect y="1280" width="1080" height="640" fill="#94A3B8" />
    {/* Lámpara quirúrgica */}
    <line x1="540" y1="0" x2="540" y2="380" stroke="#334155" strokeWidth="16" />
    <ellipse cx="540" cy="400" rx="180" ry="44" fill="#F8FAFC" stroke="#334155" strokeWidth="10" />
    <polygon points="360,400 720,400 940,1280 140,1280" fill="#FFFFFF" opacity="0.22" />
  </svg>
);

const CasaCocinaBackground: React.FC = () => (
  <svg viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice" style={SVG_BASE}>
    <rect width="1080" height="1280" fill="#FEF3C7" />
    <rect y="1280" width="1080" height="640" fill="#B45309" opacity="0.55" />
    <rect x="80" y="420" width="920" height="220" rx="12" fill="#D97706" stroke="#78350F" strokeWidth="10" />
    <rect x="80" y="960" width="920" height="320" rx="10" fill="#FFFFFF" stroke="#78350F" strokeWidth="10" />
    <rect x="420" y="700" width="240" height="190" rx="10" fill="#BAE6FD" stroke="#78350F" strokeWidth="10" />
  </svg>
);

const RecamaraBackground: React.FC = () => (
  <svg viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice" style={SVG_BASE}>
    <rect width="1080" height="1280" fill="#E0E7FF" />
    <rect y="1280" width="1080" height="640" fill="#854D0E" opacity="0.6" />
    <rect x="640" y="380" width="320" height="360" rx="14" fill="#1E293B" stroke="#475569" strokeWidth="12" />
    <circle cx="800" cy="520" r="44" fill="#FEF9C3" />
    <ellipse cx="540" cy="1440" rx="340" ry="64" fill="#C7D2FE" opacity="0.6" />
  </svg>
);

const ClinicaRuralBackground: React.FC = () => (
  <svg viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice" style={SVG_BASE}>
    <rect width="1080" height="1280" fill="#ECFDF5" />
    <rect y="1280" width="1080" height="640" fill="#D6D3D1" />
    <rect x="140" y="420" width="220" height="290" rx="12" fill="#FFFFFF" stroke="#059669" strokeWidth="10" />
    <rect x="235" y="480" width="30" height="110" fill="#EF4444" />
    <rect x="195" y="520" width="110" height="30" fill="#EF4444" />
  </svg>
);

const RanchoExteriorBackground: React.FC = () => (
  <svg viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice" style={SVG_BASE}>
    <defs>
      <linearGradient id="ranchoSky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#0284C7" />
        <stop offset="65%" stopColor="#BAE6FD" />
        <stop offset="100%" stopColor="#FEF3C7" />
      </linearGradient>
    </defs>
    <rect width="1080" height="1200" fill="url(#ranchoSky)" />
    <path d="M0,1180 Q280,980 560,1120 Q840,940 1080,1100 L1080,1300 L0,1300 Z" fill="#65A30D" />
    <rect y="1260" width="1080" height="660" fill="#A16207" opacity="0.72" />
    <g stroke="#78350F" strokeWidth="12">
      <line x1="0" y1="1210" x2="1080" y2="1210" />
      <line x1="0" y1="1250" x2="1080" y2="1250" />
      {[120, 320, 520, 720, 920].map((x) => (
        <line key={x} x1={x} y1="1160" x2={x} y2="1320" />
      ))}
    </g>
  </svg>
);

const SalaJuntasBackground: React.FC = () => (
  <svg viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice" style={SVG_BASE}>
    <rect width="1080" height="1280" fill="#F1F5F9" />
    <rect y="1280" width="1080" height="640" fill="#475569" />
    <rect x="120" y="380" width="840" height="440" rx="16" fill="#0F172A" stroke="#64748B" strokeWidth="14" />
    <rect x="180" y="460" width="120" height="280" fill="#38BDF8" opacity="0.8" />
    <rect x="340" y="540" width="120" height="200" fill="#34D399" opacity="0.8" />
    <rect x="500" y="490" width="120" height="250" fill="#FACC15" opacity="0.8" />
    <rect x="660" y="610" width="120" height="130" fill="#F87171" opacity="0.8" />
  </svg>
);

/* ---------- LOCACIONES ORIGINALES CONSERVADAS ---------- */

const RoomBackground: React.FC = () => (
  <svg viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice" style={SVG_BASE}>
    <defs>
      <linearGradient id="roomWall" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#FEF9EF" />
        <stop offset="100%" stopColor="#E9DEC8" />
      </linearGradient>
      <linearGradient id="roomFloor" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#C9A27C" />
        <stop offset="100%" stopColor="#A67C52" />
      </linearGradient>
      <linearGradient id="sunShaft" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FFFBEB" stopOpacity="0.55" />
        <stop offset="100%" stopColor="#FFFBEB" stopOpacity="0" />
      </linearGradient>
    </defs>
    <rect width="1080" height="1280" fill="url(#roomWall)" />
    <rect y="1280" width="1080" height="640" fill="url(#roomFloor)" />
    <rect y="1264" width="1080" height="22" fill="#D4C2A5" />
    <rect x="640" y="340" width="320" height="440" rx="18" fill="#BAE6FD" stroke="#78716C" strokeWidth="14" />
    <polygon points="640,340 960,780 420,1540 120,1260" fill="url(#sunShaft)" />
    <rect x="120" y="420" width="240" height="290" rx="10" fill="#FFFFFF" stroke="#44403C" strokeWidth="10" />
    <circle cx="240" cy="540" r="56" fill="#FDE68A" />
    <ellipse cx="540" cy="1420" rx="380" ry="76" fill="#E2E8F0" opacity="0.72" />
  </svg>
);

const HospitalBackground: React.FC<{ sceneFrame: number }> = ({ sceneFrame }) => (
  <UrgenciasBackground sceneFrame={sceneFrame} />
);

const StreetNightBackground: React.FC<{ sceneFrame: number }> = ({ sceneFrame }) => {
  const twinkle = 0.55 + Math.sin(sceneFrame * 0.14) * 0.3;
  return (
    <svg viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice" style={SVG_BASE}>
      <defs>
        <linearGradient id="nightSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0F172A" />
          <stop offset="65%" stopColor="#1E1B4B" />
          <stop offset="100%" stopColor="#312E81" />
        </linearGradient>
        <linearGradient id="lampGlow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FDE047" stopOpacity="0.42" />
          <stop offset="100%" stopColor="#FDE047" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="1080" height="1280" fill="url(#nightSky)" />
      <g fill="#F8FAFC" opacity={twinkle}>
        <circle cx="110" cy="180" r="3" />
        <circle cx="290" cy="240" r="2.5" />
        <circle cx="710" cy="210" r="2.5" />
        <circle cx="930" cy="160" r="3.5" />
      </g>
      <circle cx="210" cy="330" r="68" fill="#FEF9C3" />
      <rect x="0" y="640" width="220" height="640" fill="#0F172A" />
      <rect x="200" y="520" width="260" height="760" fill="#1E293B" />
      <rect x="660" y="460" width="220" height="820" fill="#1E293B" />
      <rect y="1240" width="1080" height="90" fill="#475569" />
      <rect y="1330" width="1080" height="590" fill="#1E293B" />
      <polygon points="860,640 1080,1380 560,1380" fill="url(#lampGlow)" />
      <rect x="850" y="600" width="18" height="660" fill="#334155" />
    </svg>
  );
};

const OfficeBackground: React.FC = () => (
  <svg viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice" style={SVG_BASE}>
    <rect width="1080" height="1280" fill="#F8FAFC" />
    <rect y="1280" width="1080" height="640" fill="#64748B" />
    <rect x="90" y="340" width="440" height="520" rx="14" fill="#DBEAFE" stroke="#475569" strokeWidth="14" />
    <rect x="600" y="420" width="380" height="260" rx="12" fill="#FFFFFF" stroke="#64748B" strokeWidth="12" />
    <polyline points="640,620 710,560 770,585 850,490 930,515" fill="none" stroke="#10B981" strokeWidth="10" strokeLinecap="round" />
  </svg>
);

const ClassroomBackground: React.FC<{ sceneFrame: number }> = ({ sceneFrame }) => {
  const secAngle = (sceneFrame * 2) % 360;
  return (
    <svg viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice" style={SVG_BASE}>
      <rect width="1080" height="1280" fill="#FEFCE8" />
      <rect y="1280" width="1080" height="640" fill="#B07D4F" />
      <rect x="110" y="420" width="860" height="440" rx="14" fill="#166534" stroke="#78350F" strokeWidth="22" />
      <circle cx="540" cy="300" r="52" fill="#FFFFFF" stroke="#334155" strokeWidth="9" />
      <line x1="540" y1="300" x2="540" y2="262" stroke="#EF4444" strokeWidth="4" strokeLinecap="round" transform={`rotate(${secAngle}, 540, 300)`} />
    </svg>
  );
};

const SpaceLabBackground: React.FC<{ sceneFrame: number }> = ({ sceneFrame }) => {
  const orbitDeg = (sceneFrame * 1.1) % 360;
  return (
    <svg viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice" style={SVG_BASE}>
      <rect width="1080" height="1920" fill="#020617" />
      <circle cx="540" cy="640" r="165" fill="#0284C7" stroke="#38BDF8" strokeWidth="6" />
      <path d="M460,570 Q510,540 555,585 Q585,625 535,665 Q485,645 460,570 Z" fill="#22C55E" opacity="0.88" />
      <ellipse cx="540" cy="640" rx="250" ry="72" fill="none" stroke="#38BDF8" strokeWidth="3" opacity="0.5" transform="rotate(-14 540 640)" />
      <g transform={`rotate(${orbitDeg}, 540, 640)`}>
        <circle cx="540" cy="390" r="14" fill="#FACC15" />
      </g>
      <rect y="1280" width="1080" height="640" fill="#1E293B" />
      <line x1="0" y1="1280" x2="1080" y2="1280" stroke="#38BDF8" strokeWidth="6" opacity="0.7" />
    </svg>
  );
};

const ChalkPhysicsBackground: React.FC<{ sceneFrame: number }> = ({ sceneFrame }) => {
  const phase = sceneFrame * 0.14;
  const wavePoints = Array.from({ length: 24 }, (_, i) => {
    const x = 180 + i * 31;
    const y = 760 + Math.sin(phase + i * 0.45) * 62;
    return `${x},${y.toFixed(1)}`;
  }).join(" ");
  return (
    <svg viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice" style={SVG_BASE}>
      <rect width="1080" height="1920" fill="#0F172A" />
      <rect x="80" y="520" width="920" height="520" rx="18" fill="#064E3B" stroke="#94A3B8" strokeWidth="14" />
      <polyline points={wavePoints} fill="none" stroke="#FDE047" strokeWidth="8" strokeLinecap="round" />
      <rect y="1280" width="1080" height="640" fill="#1E293B" />
    </svg>
  );
};

const SHOT_SCALE: Record<ShotType, number> = {
  establishing: 1.0,
  wide: 1.04,
  medium: 1.14,
  closeup: 1.26,
  extreme_closeup: 1.4,
};

const LIGHTING_OVERLAY: Record<LightingMood, string | null> = {
  neutral: null,
  warm: "linear-gradient(180deg, rgba(251,146,60,0.14) 0%, rgba(120,53,15,0.18) 100%)",
  cold: "linear-gradient(180deg, rgba(56,189,248,0.14) 0%, rgba(15,23,42,0.28) 100%)",
  dramatic: "radial-gradient(ellipse at center, rgba(0,0,0,0) 40%, rgba(2,6,23,0.55) 100%)",
  alert: "radial-gradient(ellipse at center, rgba(239,68,68,0.06) 45%, rgba(127,29,29,0.42) 100%)",
};

export const SceneEnvironment: React.FC<SceneEnvironmentProps> = ({
  backgroundId,
  cameraMotion,
  sceneFrame,
  sceneDurationFrames,
  shotType = "wide",
  lighting = "neutral",
  worldAction = "idle",
  mediaAsset = null,
  backLayer,
  frontLayer,
  children,
}) => {
  const { width } = useVideoConfig();
  const safeDuration = Math.max(2, sceneDurationFrames);
  const progress = interpolate(sceneFrame, [0, safeDuration], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.sin),
  });

  const baseShotScale = SHOT_SCALE[shotType] ?? 1.0;
  const panRange = Math.round(width * 0.036);
  let camScale = baseShotScale;
  let camX = 0;
  let camY = 0;
  let rackBlurPx = 0;

  switch (cameraMotion) {
    case "zoom_in":
      camScale = baseShotScale * interpolate(progress, [0, 1], [1.0, 1.12]);
      break;
    case "zoom_out":
    case "dolly_out":
      camScale = baseShotScale * interpolate(progress, [0, 1], [1.16, 1.0]);
      break;
    case "push_in_lento":
      camScale = baseShotScale * interpolate(progress, [0, 1], [1.0, 1.08]);
      break;
    case "pan_left":
      camScale = baseShotScale * 1.08;
      camX = interpolate(progress, [0, 1], [panRange, -panRange]);
      break;
    case "pan_right":
      camScale = baseShotScale * 1.08;
      camX = interpolate(progress, [0, 1], [-panRange, panRange]);
      break;
    case "whip_pan":
      camScale = baseShotScale * 1.12;
      camX = interpolate(progress, [0, 0.22, 1], [panRange * 2.4, -panRange * 0.25, 0], {
        easing: Easing.out(Easing.cubic),
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      break;
    case "handheld":
      camScale = baseShotScale * 1.06;
      camX = Math.sin(sceneFrame * 0.21) * 7 + Math.cos(sceneFrame * 0.37) * 4;
      camY = Math.cos(sceneFrame * 0.19) * 6 + Math.sin(sceneFrame * 0.43) * 3;
      break;
    case "rack_focus":
      camScale = baseShotScale * interpolate(progress, [0, 1], [1.03, 1.09]);
      rackBlurPx = interpolate(progress, [0, 0.35, 1], [6, 0.5, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      break;
    case "shake_suave":
      camScale = baseShotScale * 1.05;
      camX = Math.sin(sceneFrame * 1.8) * 10 + Math.cos(sceneFrame * 2.9) * 5;
      camY = Math.cos(sceneFrame * 2.2) * 8;
      break;
    case "orbit_drift":
      camScale = baseShotScale * 1.07;
      camX = Math.sin(progress * Math.PI * 2) * (panRange * 0.55);
      camY = Math.cos(progress * Math.PI * 2) * 14;
      break;
    case "static":
    default:
      camScale = baseShotScale * interpolate(progress, [0, 1], [1.0, 1.08]);
      break;
  }

  const renderBackground = () => {
    if (isCinematicSimBackground(backgroundId)) {
      return (
        <CinematicCanvas3D
          backgroundId={backgroundId}
          sceneFrame={sceneFrame}
          sceneDurationFrames={sceneDurationFrames}
          worldAction={worldAction}
        />
      );
    }

    switch (backgroundId) {
      case "earth_space_spin":
      case "espacio":
        return <EarthSpaceSpin sceneFrame={sceneFrame} />;
      case "earth_sudden_brake":
        return <EarthSuddenBrake sceneFrame={sceneFrame} />;
      case "earth_oceans_poles":
      case "oceano":
        return <EarthOceansPoles sceneFrame={sceneFrame} />;
      case "earth_day_night_split":
        return <EarthDayNightSplit sceneFrame={sceneFrame} />;
      case "city_inertia_storm":
      case "ciudad":
        return <CityInertiaStorm sceneFrame={sceneFrame} />;
      case "hospital_exterior_noche":
        return <HospitalExteriorNoche sceneFrame={sceneFrame} />;
      case "urgencias":
        return <UrgenciasBackground sceneFrame={sceneFrame} />;
      case "quirofano":
        return <QuirofanoBackground />;
      case "casa_cocina":
        return <CasaCocinaBackground />;
      case "recamara":
        return <RecamaraBackground />;
      case "clinica_rural":
        return <ClinicaRuralBackground />;
      case "rancho_exterior":
      case "rancho":
        return <RanchoExteriorBackground />;
      case "sala_juntas":
        return <SalaJuntasBackground />;
      case "hospital":
        return <HospitalBackground sceneFrame={sceneFrame} />;
      case "street_night":
      case "calle_noche":
        return <StreetNightBackground sceneFrame={sceneFrame} />;
      case "office":
      case "oficina":
        return <OfficeBackground />;
      case "classroom":
      case "aula":
        return <ClassroomBackground sceneFrame={sceneFrame} />;
      case "space_lab":
        return <SpaceLabBackground sceneFrame={sceneFrame} />;
      case "chalk_physics":
        return <ChalkPhysicsBackground sceneFrame={sceneFrame} />;
      case "room":
      default:
        return <RoomBackground />;
    }
  };

  const isSimWorld = isCinematicSimBackground(backgroundId);
  const lightingBg = LIGHTING_OVERLAY[lighting];

  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
      {/* Capa FONDO (nitidez total en mundos 3D sim_*; desenfoque DOF 4.0 en fondos 2D ilustrados) */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          transform: isSimWorld
            ? `scale(${1 + (camScale - 1) * 0.48}) translate(${camX * 0.35}px, ${camY * 0.35}px)`
            : `scale(${1 + (camScale - 1) * 0.65}) translate(${camX * 0.55}px, ${camY * 0.55}px)`,
          transformOrigin: "50% 50%",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            transform: isSimWorld ? "scale(1.02)" : "scale(1.04)",
            filter: isSimWorld
              ? rackBlurPx > 0.2
                ? `blur(${rackBlurPx.toFixed(1)}px)`
                : undefined
              : `blur(${(3 + rackBlurPx).toFixed(1)}px) brightness(0.76) saturate(0.92)`,
          }}
        >
          {renderBackground()}
          {mediaAsset?.src ? (
            <img
              src={mediaAsset.src}
              alt=""
              style={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                objectFit: "cover",
                opacity: mediaAsset.opacity ?? 0.32,
                pointerEvents: "none",
              }}
            />
          ) : null}
        </div>
        {backLayer}
      </div>

      {/* Capa MEDIA (parallax 1.0x — personajes y props principales, foco en rostro/torso) */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          transform: `scale(${camScale}) translate(${camX}px, ${camY}px)`,
          transformOrigin:
            shotType === "closeup" || shotType === "extreme_closeup"
              ? "50% 42%"
              : "50% 50%",
        }}
      >
        {children}
      </div>

      {/* Capa FRENTE (parallax 1.3x) */}
      {frontLayer ? (
        <div
          style={{
            position: "absolute",
            inset: 0,
            transform: `scale(${1 + (camScale - 1) * 1.15}) translate(${camX * 1.3}px, ${camY * 1.3}px)`,
            transformOrigin: "50% 50%",
            pointerEvents: "none",
          }}
        >
          {frontLayer}
        </div>
      ) : null}

      {/* Iluminación y viñeta cinematográfica */}
      {lightingBg ? (
        <div style={{ position: "absolute", inset: 0, background: lightingBg, pointerEvents: "none" }} />
      ) : null}
      <div
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          background:
            "radial-gradient(ellipse at center, rgba(0,0,0,0) 56%, rgba(15,23,42,0.34) 100%)",
        }}
      />
    </div>
  );
};
