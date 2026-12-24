import React from "react";
import { Easing, interpolate } from "remotion";
import type { BackgroundId, CameraMotion } from "../../types/video";

type SceneEnvironmentProps = {
  backgroundId: BackgroundId;
  cameraMotion: CameraMotion;
  sceneFrame: number;
  sceneDurationFrames: number;
  children?: React.ReactNode;
};

const RoomBackground: React.FC = () => (
  <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0 }}>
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
    {/* Pared y suelo */}
    <rect width="1080" height="1280" fill="url(#roomWall)" />
    <rect y="1280" width="1080" height="640" fill="url(#roomFloor)" />
    <rect y="1264" width="1080" height="22" fill="#D4C2A5" />
    {/* Líneas suaves de duela */}
    <g stroke="#8C6239" strokeWidth="2" opacity="0.22">
      <line x1="0" y1="1380" x2="1080" y2="1380" />
      <line x1="0" y1="1490" x2="1080" y2="1490" />
      <line x1="0" y1="1620" x2="1080" y2="1620" />
      <line x1="0" y1="1760" x2="1080" y2="1760" />
    </g>
    {/* Ventana */}
    <rect x="640" y="340" width="320" height="440" rx="18" fill="#BAE6FD" stroke="#78716C" strokeWidth="14" />
    <line x1="800" y1="340" x2="800" y2="780" stroke="#78716C" strokeWidth="10" />
    <line x1="640" y1="560" x2="960" y2="560" stroke="#78716C" strokeWidth="10" />
    {/* Haz de luz solar */}
    <polygon points="640,340 960,780 420,1540 120,1260" fill="url(#sunShaft)" />
    {/* Cuadro minimalista */}
    <rect x="120" y="420" width="240" height="290" rx="10" fill="#FFFFFF" stroke="#44403C" strokeWidth="10" />
    <circle cx="240" cy="540" r="56" fill="#FDE68A" />
    <path d="M138,686 L210,590 L265,642 L310,602 L342,686 Z" fill="#94A3B8" />
    {/* Alfombra */}
    <ellipse cx="540" cy="1420" rx="380" ry="76" fill="#E2E8F0" opacity="0.72" />
    {/* Planta */}
    <rect x="112" y="1146" width="84" height="128" rx="14" fill="#B45309" opacity="0.88" />
    <ellipse cx="132" cy="1096" rx="28" ry="62" transform="rotate(-18 132 1096)" fill="#4D7C0F" />
    <ellipse cx="176" cy="1102" rx="28" ry="58" transform="rotate(20 176 1102)" fill="#65A30D" />
    <ellipse cx="154" cy="1076" rx="26" ry="66" fill="#3F6212" />
    {/* Lámpara de pie */}
    <line x1="920" y1="860" x2="920" y2="1280" stroke="#44403C" strokeWidth="10" />
    <polygon points="860,860 980,860 956,770 884,770" fill="#FEF3C7" stroke="#44403C" strokeWidth="6" />
    <ellipse cx="920" cy="1280" rx="48" ry="12" fill="#44403C" />
  </svg>
);

const HospitalBackground: React.FC<{ sceneFrame: number }> = ({ sceneFrame }) => {
  const pulseOffset = (sceneFrame * 6) % 240;
  return (
    <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0 }}>
      <defs>
        <linearGradient id="hospWall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ECFEFF" />
          <stop offset="100%" stopColor="#CFFAFE" />
        </linearGradient>
        <linearGradient id="hospFloor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#E2E8F0" />
          <stop offset="100%" stopColor="#CBD5E1" />
        </linearGradient>
      </defs>
      <rect width="1080" height="1280" fill="url(#hospWall)" />
      <rect y="940" width="1080" height="340" fill="#BAE6FD" opacity="0.45" />
      <rect y="1280" width="1080" height="640" fill="url(#hospFloor)" />
      {/* Cuadrícula de piso clínico */}
      <g stroke="#94A3B8" strokeWidth="2" opacity="0.3">
        <line x1="0" y1="1400" x2="1080" y2="1400" />
        <line x1="0" y1="1540" x2="1080" y2="1540" />
        <line x1="0" y1="1700" x2="1080" y2="1700" />
        <line x1="270" y1="1280" x2="120" y2="1920" />
        <line x1="540" y1="1280" x2="540" y2="1920" />
        <line x1="810" y1="1280" x2="960" y2="1920" />
      </g>
      {/* Placa cruz médica */}
      <circle cx="220" cy="520" r="88" fill="#FFFFFF" stroke="#0284C7" strokeWidth="8" />
      <rect x="196" y="468" width="48" height="104" rx="8" fill="#EF4444" />
      <rect x="168" y="496" width="104" height="48" rx="8" fill="#EF4444" />
      {/* Monitor ECG animado */}
      <rect x="610" y="450" width="330" height="220" rx="18" fill="#0F172A" stroke="#334155" strokeWidth="10" />
      <rect x="634" y="474" width="282" height="172" rx="10" fill="#064E3B" />
      <g clipPath="inset(0 round 10px)">
        <polyline
          transform={`translate(${634 - pulseOffset * 0.4}, 560)`}
          points="0,0 60,0 80,-40 100,45 120,-62 140,20 160,0 240,0 260,-35 280,40 300,-62 320,20 340,0 440,0"
          fill="none"
          stroke="#34D399"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      {/* Cortina lateral */}
      <rect x="940" y="340" width="140" height="940" fill="#E0F2FE" opacity="0.82" />
      <line x1="940" y1="340" x2="940" y2="1280" stroke="#7DD3FC" strokeWidth="6" />
      <line x1="990" y1="340" x2="990" y2="1280" stroke="#7DD3FC" strokeWidth="4" />
    </svg>
  );
};

const StreetNightBackground: React.FC = () => (
  <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0 }}>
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
    {/* Estrellas deterministas */}
    <g fill="#F8FAFC" opacity="0.75">
      <circle cx="110" cy="180" r="3" />
      <circle cx="290" cy="240" r="2.5" />
      <circle cx="480" cy="140" r="3" />
      <circle cx="710" cy="210" r="2.5" />
      <circle cx="930" cy="160" r="3.5" />
      <circle cx="380" cy="360" r="2" />
      <circle cx="620" cy="310" r="2.5" />
      <circle cx="840" cy="340" r="2" />
    </g>
    {/* Luna */}
    <circle cx="210" cy="330" r="68" fill="#FEF9C3" />
    <circle cx="238" cy="314" r="58" fill="#171B3A" />
    {/* Edificios */}
    <rect x="0" y="640" width="220" height="640" fill="#0F172A" />
    <rect x="200" y="520" width="260" height="760" fill="#1E293B" />
    <rect x="440" y="690" width="240" height="590" fill="#0F172A" />
    <rect x="660" y="460" width="220" height="820" fill="#1E293B" />
    <rect x="860" y="610" width="220" height="670" fill="#0F172A" />
    {/* Ventanas encendidas */}
    <g fill="#FDE68A" opacity="0.65">
      <rect x="240" y="580" width="38" height="44" rx="4" />
      <rect x="310" y="580" width="38" height="44" rx="4" />
      <rect x="240" y="660" width="38" height="44" rx="4" />
      <rect x="380" y="740" width="38" height="44" rx="4" />
      <rect x="700" y="520" width="36" height="42" rx="4" />
      <rect x="770" y="600" width="36" height="42" rx="4" />
      <rect x="700" y="680" width="36" height="42" rx="4" />
      <rect x="920" y="670" width="38" height="42" rx="4" />
      <rect x="990" y="750" width="38" height="42" rx="4" />
    </g>
    {/* Banqueta y calle */}
    <rect y="1240" width="1080" height="90" fill="#475569" />
    <rect y="1330" width="1080" height="590" fill="#1E293B" />
    <g fill="#FACC15" opacity="0.72">
      <rect x="60" y="1560" width="160" height="16" rx="8" />
      <rect x="360" y="1560" width="160" height="16" rx="8" />
      <rect x="660" y="1560" width="160" height="16" rx="8" />
      <rect x="960" y="1560" width="160" height="16" rx="8" />
    </g>
    {/* Farola y cono de luz */}
    <polygon points="860,640 1080,1380 560,1380" fill="url(#lampGlow)" />
    <rect x="850" y="600" width="18" height="660" fill="#334155" />
    <path d="M858,606 L790,624" stroke="#334155" strokeWidth="14" strokeLinecap="round" />
    <ellipse cx="790" cy="634" rx="34" ry="12" fill="#FEF08A" />
  </svg>
);

const OfficeBackground: React.FC = () => (
  <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0 }}>
    <defs>
      <linearGradient id="officeWall" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#F8FAFC" />
        <stop offset="100%" stopColor="#E2E8F0" />
      </linearGradient>
      <linearGradient id="officeFloor" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#94A3B8" />
        <stop offset="100%" stopColor="#64748B" />
      </linearGradient>
    </defs>
    <rect width="1080" height="1280" fill="url(#officeWall)" />
    <rect y="1280" width="1080" height="640" fill="url(#officeFloor)" />
    {/* Ventanal panorámico */}
    <rect x="90" y="340" width="440" height="520" rx="14" fill="#DBEAFE" stroke="#475569" strokeWidth="14" />
    <rect x="130" y="590" width="90" height="260" fill="#93C5FD" />
    <rect x="240" y="500" width="110" height="350" fill="#60A5FA" />
    <rect x="370" y="620" width="120" height="230" fill="#93C5FD" />
    <line x1="310" y1="340" x2="310" y2="860" stroke="#475569" strokeWidth="10" />
    {/* Pizarrón blanco con gráfica */}
    <rect x="600" y="420" width="380" height="260" rx="12" fill="#FFFFFF" stroke="#64748B" strokeWidth="12" />
    <polyline points="640,620 710,560 770,585 850,490 930,515" fill="none" stroke="#10B981" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="850" cy="490" r="9" fill="#10B981" />
    <line x1="640" y1="640" x2="940" y2="640" stroke="#CBD5E1" strokeWidth="5" />
    {/* Escritorio y laptop */}
    <rect x="620" y="1090" width="360" height="26" rx="8" fill="#78350F" />
    <rect x="660" y="1116" width="18" height="170" fill="#451A03" />
    <rect x="920" y="1116" width="18" height="170" fill="#451A03" />
    <rect x="740" y="1028" width="110" height="62" rx="6" fill="#1E293B" />
    <rect x="724" y="1084" width="142" height="10" rx="4" fill="#475569" />
  </svg>
);

const ClassroomBackground: React.FC = () => (
  <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0 }}>
    <defs>
      <linearGradient id="classWall" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#FEFCE8" />
        <stop offset="100%" stopColor="#FDE68A" />
      </linearGradient>
      <linearGradient id="classFloor" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#D6A87C" />
        <stop offset="100%" stopColor="#B07D4F" />
      </linearGradient>
    </defs>
    <rect width="1080" height="1280" fill="url(#classWall)" />
    <rect y="1280" width="1080" height="640" fill="url(#classFloor)" />
    {/* Pizarrón verde */}
    <rect x="110" y="420" width="860" height="440" rx="14" fill="#166534" stroke="#78350F" strokeWidth="22" />
    <rect x="140" y="866" width="800" height="22" rx="6" fill="#92400E" />
    {/* Trazos de gis */}
    <g stroke="#F8FAFC" strokeWidth="5" opacity="0.45" strokeLinecap="round">
      <line x1="190" y1="530" x2="460" y2="530" />
      <line x1="190" y1="590" x2="390" y2="590" />
      <line x1="190" y1="650" x2="520" y2="650" />
      <circle cx="770" cy="600" r="78" fill="none" />
      <line x1="770" y1="600" x2="848" y2="600" />
    </g>
    {/* Reloj */}
    <circle cx="540" cy="300" r="52" fill="#FFFFFF" stroke="#334155" strokeWidth="9" />
    <line x1="540" y1="300" x2="540" y2="268" stroke="#334155" strokeWidth="6" strokeLinecap="round" />
    <line x1="540" y1="300" x2="564" y2="308" stroke="#EF4444" strokeWidth="5" strokeLinecap="round" />
  </svg>
);

export const SceneEnvironment: React.FC<SceneEnvironmentProps> = ({
  backgroundId,
  cameraMotion,
  sceneFrame,
  sceneDurationFrames,
  children,
}) => {
  const safeDuration = Math.max(2, sceneDurationFrames);
  const progress = interpolate(sceneFrame, [0, safeDuration], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.sin),
  });

  let scale = 1;
  let translateX = 0;

  switch (cameraMotion) {
    case "zoom_in":
      scale = interpolate(progress, [0, 1], [1.0, 1.1]);
      break;
    case "zoom_out":
      scale = interpolate(progress, [0, 1], [1.1, 1.0]);
      break;
    case "pan_left":
      scale = 1.08;
      translateX = interpolate(progress, [0, 1], [36, -36]);
      break;
    case "pan_right":
      scale = 1.08;
      translateX = interpolate(progress, [0, 1], [-36, 36]);
      break;
    case "static":
    default:
      scale = 1;
      translateX = 0;
      break;
  }

  const renderBackground = () => {
    switch (backgroundId) {
      case "hospital":
        return <HospitalBackground sceneFrame={sceneFrame} />;
      case "street_night":
        return <StreetNightBackground />;
      case "office":
        return <OfficeBackground />;
      case "classroom":
        return <ClassroomBackground />;
      case "room":
      default:
        return <RoomBackground />;
    }
  };

  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          transform: `scale(${scale}) translateX(${translateX}px)`,
          transformOrigin: "50% 50%",
        }}
      >
        {renderBackground()}
        {children}
      </div>

      {/* Viñeta sutil para profundidad 2.5D */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          background:
            "radial-gradient(ellipse at center, rgba(0,0,0,0) 58%, rgba(15,23,42,0.28) 100%)",
        }}
      />
    </div>
  );
};
