import React from "react";
import { interpolate, spring, useVideoConfig } from "remotion";
import type { SceneProp } from "../../types/video";
import { resolveCanvasCoord } from "./StickCharacter";

type PropsLibraryProps = {
  propsList?: SceneProp[];
  layer: "back" | "mid" | "front";
  sceneFrame: number;
};

const INK = "#0F172A";

function renderPropSvg(prop: SceneProp, sceneFrame: number): React.ReactNode {
  const pulse = 0.5 + 0.5 * Math.sin(sceneFrame * 0.2);

  switch (prop.id) {
    case "camilla":
      return (
        <svg viewBox="0 0 240 120" width={240} height={120}>
          <rect x="20" y="54" width="200" height="22" rx="8" fill="#E2E8F0" stroke={INK} strokeWidth="6" />
          <rect x="24" y="42" width="160" height="16" rx="8" fill="#FFFFFF" stroke={INK} strokeWidth="5" />
          <rect x="28" y="28" width="46" height="18" rx="8" fill="#BAE6FD" stroke={INK} strokeWidth="4" />
          <line x1="48" y1="76" x2="36" y2="108" stroke={INK} strokeWidth="7" strokeLinecap="round" />
          <line x1="192" y1="76" x2="204" y2="108" stroke={INK} strokeWidth="7" strokeLinecap="round" />
          <circle cx="36" cy="110" r="9" fill="#334155" stroke={INK} strokeWidth="4" />
          <circle cx="204" cy="110" r="9" fill="#334155" stroke={INK} strokeWidth="4" />
        </svg>
      );
    case "monitor_ecg": {
      const shift = (sceneFrame * 5) % 90;
      return (
        <svg viewBox="0 0 180 140" width={180} height={140}>
          <rect x="12" y="10" width="156" height="106" rx="14" fill="#1E293B" stroke={INK} strokeWidth="6" />
          <rect x="24" y="22" width="132" height="82" rx="8" fill="#052E16" />
          <g clipPath="inset(0 round 8px)">
            <polyline
              transform={`translate(${24 - shift * 0.5}, 66)`}
              points="0,0 24,0 34,-20 42,22 50,-32 60,12 68,0 98,0 108,-20 116,22 124,-32 134,12 142,0 180,0"
              fill="none"
              stroke="#34D399"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
          <circle cx="144" cy="34" r="5" fill="#EF4444" opacity={0.4 + pulse * 0.6} />
          <rect x="78" y="116" width="24" height="18" fill="#475569" stroke={INK} strokeWidth="4" />
        </svg>
      );
    }
    case "reloj": {
      const secAngle = (sceneFrame * 6) % 360;
      const minAngle = (sceneFrame * 0.4) % 360;
      return (
        <svg viewBox="0 0 120 120" width={120} height={120}>
          <circle cx="60" cy="60" r="50" fill="#FFFFFF" stroke={INK} strokeWidth="7" />
          <circle cx="60" cy="60" r="42" fill="none" stroke="#CBD5E1" strokeWidth="2" />
          <line x1="60" y1="60" x2="60" y2="28" stroke={INK} strokeWidth="5" strokeLinecap="round" transform={`rotate(${minAngle}, 60, 60)`} />
          <line x1="60" y1="60" x2="60" y2="20" stroke="#EF4444" strokeWidth="3.5" strokeLinecap="round" transform={`rotate(${secAngle}, 60, 60)`} />
          <circle cx="60" cy="60" r="5" fill={INK} />
        </svg>
      );
    }
    case "calendario":
      return (
        <svg viewBox="0 0 130 130" width={130} height={130}>
          <rect x="12" y="20" width="106" height="96" rx="12" fill="#FFFFFF" stroke={INK} strokeWidth="6" />
          <rect x="12" y="20" width="106" height="30" rx="10" fill="#EF4444" stroke={INK} strokeWidth="5" />
          <circle cx="38" cy="20" r="7" fill="#334155" />
          <circle cx="92" cy="20" r="7" fill="#334155" />
          <text x="65" y="92" textAnchor="middle" fontSize="42" fontWeight="900" fill={INK} fontFamily="sans-serif">
            {prop.label || "24"}
          </text>
        </svg>
      );
    case "telefono": {
      const vib = Math.sin(sceneFrame * 0.9) * 2.5;
      return (
        <svg viewBox="0 0 80 120" width={80} height={120} style={{ transform: `rotate(${vib}deg)` }}>
          <rect x="14" y="10" width="52" height="100" rx="12" fill="#1E293B" stroke={INK} strokeWidth="5" />
          <rect x="20" y="20" width="40" height="72" rx="6" fill="#38BDF8" opacity={0.85} />
          <circle cx="40" cy="100" r="4" fill="#94A3B8" />
        </svg>
      );
    }
    case "laptop":
      return (
        <svg viewBox="0 0 180 120" width={180} height={120}>
          <rect x="24" y="18" width="132" height="76" rx="8" fill="#1E293B" stroke={INK} strokeWidth="6" />
          <rect x="34" y="28" width="112" height="56" rx="4" fill="#0EA5E9" opacity={0.75 + pulse * 0.2} />
          <line x1="44" y1="44" x2="108" y2="44" stroke="#E0F2FE" strokeWidth="4" strokeLinecap="round" />
          <line x1="44" y1="58" x2="128" y2="58" stroke="#BAE6FD" strokeWidth="4" strokeLinecap="round" />
          <polygon points="8,94 172,94 162,108 18,108" fill="#64748B" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
        </svg>
      );
    case "escritorio":
      return (
        <svg viewBox="0 0 260 130" width={260} height={130}>
          <rect x="10" y="24" width="240" height="22" rx="6" fill="#92400E" stroke={INK} strokeWidth="6" />
          <rect x="26" y="46" width="20" height="76" fill="#78350F" stroke={INK} strokeWidth="5" />
          <rect x="214" y="46" width="20" height="76" fill="#78350F" stroke={INK} strokeWidth="5" />
          <rect x="150" y="46" width="60" height="44" fill="#B45309" stroke={INK} strokeWidth="5" />
          <circle cx="180" cy="68" r="4" fill="#FDE047" />
        </svg>
      );
    case "lampara":
      return (
        <svg viewBox="0 0 140 260" width={140} height={260}>
          <defs>
            <linearGradient id="propLampBeam" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.48" />
              <stop offset="100%" stopColor="#FEF08A" stopOpacity="0" />
            </linearGradient>
          </defs>
          <polygon points="36,68 104,68 136,245 4,245" fill="url(#propLampBeam)" />
          <polygon points="36,68 104,68 90,22 50,22" fill="#FEF3C7" stroke={INK} strokeWidth="6" />
          <line x1="70" y1="68" x2="70" y2="236" stroke={INK} strokeWidth="8" />
          <ellipse cx="70" cy="240" rx="34" ry="9" fill="#334155" stroke={INK} strokeWidth="4" />
        </svg>
      );
    case "puerta":
      return (
        <svg viewBox="0 0 140 260" width={140} height={260}>
          <rect x="14" y="14" width="112" height="236" rx="8" fill="#78350F" stroke={INK} strokeWidth="7" />
          <rect x="28" y="34" width="84" height="84" rx="6" fill="#92400E" stroke={INK} strokeWidth="4" />
          <rect x="28" y="138" width="84" height="88" rx="6" fill="#92400E" stroke={INK} strokeWidth="4" />
          <circle cx="104" cy="140" r="8" fill="#FACC15" stroke={INK} strokeWidth="4" />
        </svg>
      );
    case "ventana_barrotes":
      return (
        <svg viewBox="0 0 180 180" width={180} height={180}>
          <rect x="12" y="12" width="156" height="156" rx="10" fill="#1E3A5F" stroke={INK} strokeWidth="8" />
          <line x1="52" y1="12" x2="52" y2="168" stroke="#334155" strokeWidth="8" />
          <line x1="90" y1="12" x2="90" y2="168" stroke="#334155" strokeWidth="8" />
          <line x1="128" y1="12" x2="128" y2="168" stroke="#334155" strokeWidth="8" />
          <line x1="12" y1="90" x2="168" y2="90" stroke="#334155" strokeWidth="8" />
        </svg>
      );
    case "camioneta":
      return (
        <svg viewBox="0 0 280 140" width={280} height={140}>
          <defs>
            <linearGradient id="truckBeam" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#FEF08A" stopOpacity="0" />
            </linearGradient>
          </defs>
          <polygon points="244,78 280,58 280,108 244,96" fill="url(#truckBeam)" />
          <path d="M22,68 L138,68 L158,34 L218,34 L244,68 L254,72 L254,102 L22,102 Z" fill="#DC2626" stroke={INK} strokeWidth="6" strokeLinejoin="round" />
          <polygon points="154,66 168,42 212,42 228,66" fill="#BAE6FD" stroke={INK} strokeWidth="4" />
          <circle cx="72" cy="106" r="22" fill="#1E293B" stroke={INK} strokeWidth="6" />
          <circle cx="72" cy="106" r="8" fill="#CBD5E1" />
          <circle cx="206" cy="106" r="22" fill="#1E293B" stroke={INK} strokeWidth="6" />
          <circle cx="206" cy="106" r="8" fill="#CBD5E1" />
          <rect x="244" y="76" width="12" height="14" rx="4" fill="#FEF08A" />
        </svg>
      );
    case "helicoptero": {
      const bladeW = 90 + Math.abs(Math.sin(sceneFrame * 0.9)) * 120;
      const hoverY = Math.sin(sceneFrame * 0.14) * 6;
      return (
        <svg viewBox="0 0 280 140" width={280} height={140} style={{ transform: `translateY(${hoverY}px)` }}>
          <line x1={140 - bladeW / 2} y1="22" x2={140 + bladeW / 2} y2="22" stroke="#E2E8F0" strokeWidth="8" strokeLinecap="round" />
          <line x1="140" y1="22" x2="140" y2="48" stroke={INK} strokeWidth="6" />
          <path d="M24,62 L92,68 L118,46 L186,46 Q224,48 228,78 Q226,98 188,100 L118,100 L86,82 L24,78 Z" fill="#F8FAFC" stroke={INK} strokeWidth="6" strokeLinejoin="round" />
          <path d="M168,52 L192,52 Q216,56 218,76 L168,76 Z" fill="#38BDF8" stroke={INK} strokeWidth="4" />
          <rect x="136" y="70" width="24" height="8" rx="2" fill="#EF4444" />
          <rect x="144" y="62" width="8" height="24" rx="2" fill="#EF4444" />
          <line x1="118" y1="100" x2="112" y2="118" stroke={INK} strokeWidth="5" />
          <line x1="184" y1="100" x2="190" y2="118" stroke={INK} strokeWidth="5" />
          <line x1="94" y1="118" x2="210" y2="118" stroke={INK} strokeWidth="6" strokeLinecap="round" />
        </svg>
      );
    }
    case "mesa":
      return (
        <svg viewBox="0 0 220 120" width={220} height={120}>
          <rect x="10" y="28" width="200" height="20" rx="6" fill="#B45309" stroke={INK} strokeWidth="6" />
          <line x1="34" y1="48" x2="34" y2="110" stroke={INK} strokeWidth="9" strokeLinecap="round" />
          <line x1="186" y1="48" x2="186" y2="110" stroke={INK} strokeWidth="9" strokeLinecap="round" />
        </svg>
      );
    case "cama":
      return (
        <svg viewBox="0 0 250 130" width={250} height={130}>
          <rect x="14" y="28" width="22" height="90" rx="6" fill="#78350F" stroke={INK} strokeWidth="6" />
          <rect x="30" y="62" width="206" height="38" rx="8" fill="#E2E8F0" stroke={INK} strokeWidth="6" />
          <rect x="36" y="46" width="54" height="20" rx="8" fill="#FFFFFF" stroke={INK} strokeWidth="4" />
          <rect x="92" y="56" width="142" height="34" rx="8" fill="#3B82F6" stroke={INK} strokeWidth="5" />
          <line x1="226" y1="100" x2="226" y2="118" stroke={INK} strokeWidth="8" />
        </svg>
      );
    case "titulo_enmarcado":
      return (
        <svg viewBox="0 0 180 120" width={180} height={120}>
          <rect x="12" y="12" width="156" height="96" rx="6" fill="#FEF9C3" stroke="#92400E" strokeWidth="10" />
          <line x1="34" y1="42" x2="146" y2="42" stroke="#78350F" strokeWidth="6" strokeLinecap="round" />
          <line x1="46" y1="62" x2="134" y2="62" stroke="#78350F" strokeWidth="4" strokeLinecap="round" />
          <circle cx="90" cy="84" r="10" fill="#DC2626" />
        </svg>
      );
    case "frascos":
    case "frascos_rx":
      return (
        <svg viewBox="0 0 120 110" width={120} height={110}>
          <rect x="16" y="34" width="38" height="64" rx="8" fill="#F59E0B" stroke={INK} strokeWidth="5" />
          <rect x="12" y="22" width="46" height="14" rx="4" fill="#FFFFFF" stroke={INK} strokeWidth="4" />
          <rect x="20" y="54" width="30" height="24" fill="#FFFFFF" />
          <rect x="66" y="46" width="38" height="52" rx="8" fill="#D97706" stroke={INK} strokeWidth="5" />
          <rect x="62" y="34" width="46" height="14" rx="4" fill="#FFFFFF" stroke={INK} strokeWidth="4" />
        </svg>
      );
    case "jeringa":
      return (
        <svg viewBox="0 0 180 70" width={180} height={70}>
          <line x1="12" y1="35" x2="46" y2="35" stroke={INK} strokeWidth="6" strokeLinecap="round" />
          <line x1="12" y1="18" x2="12" y2="52" stroke={INK} strokeWidth="6" strokeLinecap="round" />
          <rect x="46" y="20" width="84" height="30" rx="6" fill="#E0F2FE" stroke={INK} strokeWidth="5" />
          <rect x="60" y="24" width="44" height="22" fill="#38BDF8" />
          <line x1="130" y1="35" x2="170" y2="35" stroke="#94A3B8" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );
    case "letrero_hospital":
      return (
        <svg viewBox="0 0 220 90" width={220} height={90}>
          <rect x="10" y="12" width="200" height="66" rx="12" fill="#FFFFFF" stroke="#0284C7" strokeWidth="7" />
          <rect x="26" y="28" width="34" height="14" rx="3" fill="#EF4444" />
          <rect x="36" y="18" width="14" height="34" rx="3" fill="#EF4444" />
          <text
            x="132"
            y="53"
            textAnchor="middle"
            fontSize={(prop.label || "URGENCIAS").length > 8 ? 18 : 24}
            fontWeight="900"
            fill="#0F172A"
            fontFamily="sans-serif"
          >
            {prop.label || "URGENCIAS"}
          </text>
        </svg>
      );
    case "ventana":
      return (
        <svg viewBox="0 0 180 180" width={180} height={180}>
          <rect x="14" y="14" width="152" height="152" rx="10" fill="#0F172A" stroke={INK} strokeWidth="7" />
          <rect x="24" y="24" width="132" height="132" rx="4" fill="#1E3A8A" />
          <circle cx="116" cy="58" r="18" fill="#FEF08A" opacity={0.8 + pulse * 0.2} />
          <polygon points="24,116 74,78 122,108 156,92 156,156 24,156" fill="#0F172A" opacity={0.45} />
          <line x1="90" y1="18" x2="90" y2="162" stroke="#E2E8F0" strokeWidth="8" />
          <line x1="18" y1="90" x2="162" y2="90" stroke="#E2E8F0" strokeWidth="8" />
          <rect x="8" y="156" width="164" height="16" rx="6" fill="#CBD5E1" stroke={INK} strokeWidth="5" />
        </svg>
      );
    case "avion": {
      const drift = Math.sin(sceneFrame * 0.08) * 6;
      return (
        <svg viewBox="0 0 240 110" width={240} height={110} style={{ transform: `translateY(${drift}px)` }}>
          <line x1="8" y1="60" x2="72" y2="60" stroke="#E0F2FE" strokeWidth="5" strokeLinecap="round" opacity={0.55 + pulse * 0.35} />
          <line x1="20" y1="70" x2="62" y2="70" stroke="#BAE6FD" strokeWidth="3.5" strokeLinecap="round" opacity={0.4} />
          <path d="M52,58 L178,44 Q216,42 224,52 Q216,66 176,66 L66,68 Z" fill="#F8FAFC" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
          <polygon points="106,56 146,16 164,18 142,54" fill="#CBD5E1" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
          <polygon points="118,64 156,96 172,94 148,64" fill="#94A3B8" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
          <polygon points="56,56 42,26 62,28 76,55" fill="#EF4444" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
          <circle cx="152" cy="54" r="3.5" fill="#38BDF8" />
          <circle cx="168" cy="53" r="3.5" fill="#38BDF8" />
          <circle cx="184" cy="52" r="3.5" fill="#38BDF8" />
        </svg>
      );
    }
    case "letreros":
      return (
        <svg viewBox="0 0 240 96" width={240} height={96}>
          <rect x="10" y="10" width="220" height="76" rx="14" fill="#FACC15" stroke={INK} strokeWidth="7" />
          <rect x="20" y="20" width="200" height="56" rx="8" fill="#111827" />
          <text x="120" y="57" textAnchor="middle" fontSize="28" fontWeight="900" fill="#FACC15" fontFamily="sans-serif" letterSpacing="1">
            {prop.label || "ALERTA"}
          </text>
        </svg>
      );
    case "autos": {
      const bounce = Math.sin(sceneFrame * 0.35) * 1.8;
      return (
        <svg viewBox="0 0 260 120" width={260} height={120} style={{ transform: `translateY(${bounce}px)` }}>
          {/* Auto trasero */}
          <g transform="translate(8, 6) scale(0.85)">
            <path d="M22,68 L44,34 L126,34 L154,68 Z" fill="#3B82F6" stroke={INK} strokeWidth="5.5" strokeLinejoin="round" />
            <rect x="10" y="64" width="166" height="30" rx="10" fill="#2563EB" stroke={INK} strokeWidth="5.5" />
            <circle cx="48" cy="96" r="14" fill="#1E293B" stroke={INK} strokeWidth="5" />
            <circle cx="140" cy="96" r="14" fill="#1E293B" stroke={INK} strokeWidth="5" />
          </g>
          {/* Auto principal */}
          <g transform="translate(76, 18)">
            <path d="M22,64 L46,32 L126,32 L152,64 Z" fill="#EF4444" stroke={INK} strokeWidth="5.5" strokeLinejoin="round" />
            <rect x="10" y="60" width="164" height="30" rx="10" fill="#DC2626" stroke={INK} strokeWidth="5.5" />
            <polygon points="170,66 196,60 196,82 170,78" fill="#FEF08A" opacity={0.5 + pulse * 0.45} />
            <circle cx="46" cy="92" r="14" fill="#0F172A" stroke={INK} strokeWidth="5" />
            <circle cx="46" cy="92" r="5" fill="#94A3B8" />
            <circle cx="138" cy="92" r="14" fill="#0F172A" stroke={INK} strokeWidth="5" />
            <circle cx="138" cy="92" r="5" fill="#94A3B8" />
          </g>
        </svg>
      );
    }
    case "olas": {
      const shift = Math.sin(sceneFrame * 0.14) * 14;
      return (
        <svg viewBox="0 0 320 120" width={320} height={120}>
          <path
            d={`M0,64 Q40,${28 + shift * 0.6} 80,64 T160,64 T240,64 T320,64 L320,120 L0,120 Z`}
            fill="#0284C7"
            stroke="#E0F2FE"
            strokeWidth="5"
          />
          <path
            d={`M0,84 Q45,${54 - shift * 0.7} 90,84 T180,84 T270,84 T320,84 L320,120 L0,120 Z`}
            fill="#0369A1"
            stroke="#7DD3FC"
            strokeWidth="4"
          />
          <circle cx={68 + shift} cy="48" r="6" fill="#FFFFFF" opacity={0.8} />
          <circle cx={210 - shift} cy="50" r="7" fill="#FFFFFF" opacity={0.75} />
        </svg>
      );
    }
    case "mapa":
      return (
        <svg viewBox="0 0 220 150" width={220} height={150}>
          <polygon points="14,26 78,14 142,28 206,14 206,124 142,138 78,122 14,136" fill="#FEF3C7" stroke={INK} strokeWidth="6" strokeLinejoin="round" />
          <line x1="78" y1="14" x2="78" y2="122" stroke="#D97706" strokeWidth="4" opacity="0.5" />
          <line x1="142" y1="28" x2="142" y2="138" stroke="#D97706" strokeWidth="4" opacity="0.5" />
          <path d="M36,78 Q72,44 112,72 T184,58" fill="none" stroke="#0284C7" strokeWidth="6" strokeDasharray="10 8" strokeLinecap="round" />
          <circle cx="148" cy="64" r={10 + pulse * 5} fill="#EF4444" opacity="0.28" />
          <path d="M148,38 C138,38 130,46 130,56 C130,68 148,84 148,84 C148,84 166,68 166,56 C166,46 158,38 148,38 Z" fill="#EF4444" stroke={INK} strokeWidth="4.5" />
          <circle cx="148" cy="56" r="6" fill="#FFFFFF" />
        </svg>
      );
    case "tierra": {
      const spin = (sceneFrame * 2.8) % 160;
      return (
        <svg viewBox="0 0 320 320" width={320} height={320}>
          <defs>
            <radialGradient id="propEarthGlow" cx="50%" cy="50%" r="50%">
              <stop offset="68%" stopColor="#38BDF8" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
            </radialGradient>
            <clipPath id="propEarthClip">
              <circle cx="160" cy="160" r="126" />
            </clipPath>
          </defs>
          <circle cx="160" cy="160" r="156" fill="url(#propEarthGlow)" />
          <circle cx="160" cy="160" r="126" fill="#0369A1" stroke="#E0F2FE" strokeWidth="6" />
          <g clipPath="url(#propEarthClip)">
            <g transform={`translate(${spin - 80}, 0)`}>
              {[0, 160].map((off) => (
                <g key={off} transform={`translate(${off}, 0)`}>
                  <path d="M36,92 Q78,64 114,98 Q120,148 82,164 Q44,152 36,92 Z" fill="#16A34A" />
                  <path d="M96,178 Q134,168 142,226 Q116,262 84,238 Q78,200 96,178 Z" fill="#22C55E" />
                  <ellipse cx="64" cy="122" rx="36" ry="9" fill="#FFFFFF" opacity="0.34" />
                  <ellipse cx="118" cy="212" rx="40" ry="10" fill="#FFFFFF" opacity="0.28" />
                </g>
              ))}
            </g>
            <ellipse cx="160" cy="160" rx="126" ry="28" fill="none" stroke="#FACC15" strokeWidth="5" strokeDasharray="16 10" />
          </g>
          <ellipse cx="160" cy="160" rx="150" ry="44" fill="none" stroke="#FACC15" strokeWidth="4" opacity="0.72" transform="rotate(-14 160 160)" />
        </svg>
      );
    }
    case "cerebro": {
      const spark = 0.5 + 0.5 * Math.sin(sceneFrame * 0.34);
      return (
        <svg viewBox="0 0 260 220" width={260} height={220}>
          <defs>
            <radialGradient id="brainGlow" cx="50%" cy="50%" r="50%">
              <stop offset="55%" stopColor="#F43F5E" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#F43F5E" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="130" cy="110" r={96 + spark * 12} fill="url(#brainGlow)" />
          <path d="M68,148 C34,142 26,102 48,76 C44,44 76,26 106,38 C122,22 154,24 168,42 C198,32 224,56 216,86 C236,108 224,148 190,152 C178,176 146,178 130,164 C112,178 82,174 68,148 Z" fill="#FB7185" stroke={INK} strokeWidth="7" strokeLinejoin="round" />
          <path d="M130,36 C124,78 136,120 130,164" fill="none" stroke="#881337" strokeWidth="6" strokeLinecap="round" />
          <path d="M68,78 Q94,68 106,92 T88,128" fill="none" stroke="#881337" strokeWidth="5.5" strokeLinecap="round" />
          <path d="M192,76 Q164,68 154,94 T172,130" fill="none" stroke="#881337" strokeWidth="5.5" strokeLinecap="round" />
          <circle cx="96" cy="86" r={6 + spark * 4} fill="#FEF08A" opacity={0.55 + spark * 0.45} />
          <circle cx="164" cy="96" r={7 + spark * 5} fill="#38BDF8" opacity={0.55 + spark * 0.45} />
          <circle cx="130" cy="64" r={5 + spark * 4} fill="#FACC15" opacity={0.6 + spark * 0.4} />
        </svg>
      );
    }
    case "wombat_cubos": {
      const bounce = Math.sin(sceneFrame * 0.16) * 5;
      const dropPhase = (sceneFrame % 60) / 60;
      const dropY = dropPhase < 0.35 ? -28 * (1 - dropPhase / 0.35) : Math.sin((dropPhase - 0.35) * Math.PI * 3) * 2.5 * Math.exp(-(dropPhase - 0.35) * 4);
      const blink = sceneFrame % 95 >= 91;
      return (
        <svg viewBox="0 0 280 220" width={280} height={220}>
          {/* Suelo / base */}
          <ellipse cx="140" cy="196" rx="118" ry="12" fill="rgba(0,0,0,0.28)" />
          {/* Wombat simple estilo Stickman */}
          <g transform={`translate(0, ${bounce * 0.45})`}>
            {/* Patas traseras y delanteras */}
            <rect x="44" y="168" width="24" height="24" rx="10" fill="#785A3F" stroke={INK} strokeWidth="5.5" />
            <rect x="108" y="168" width="24" height="24" rx="10" fill="#785A3F" stroke={INK} strokeWidth="5.5" />
            {/* Cuerpo redondeado */}
            <ellipse cx="90" cy="134" rx="64" ry="44" fill="#9A7653" stroke={INK} strokeWidth="6.5" />
            <ellipse cx="92" cy="146" rx="44" ry="22" fill="#C29D76" opacity="0.55" />
            {/* Orejas redondas */}
            <circle cx="116" cy="96" r="13" fill="#9A7653" stroke={INK} strokeWidth="5.5" />
            <circle cx="116" cy="96" r="5" fill="#E7C9A9" />
            <circle cx="144" cy="98" r="12" fill="#9A7653" stroke={INK} strokeWidth="5.5" />
            {/* Cabeza y hocico */}
            <ellipse cx="134" cy="122" rx="34" ry="28" fill="#A6825E" stroke={INK} strokeWidth="6" />
            <ellipse cx="158" cy="128" rx="12" ry="9" fill="#3B2B1E" stroke={INK} strokeWidth="4" />
            {/* Ojo con parpadeo */}
            {blink ? (
              <line x1="136" y1="115" x2="148" y2="115" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />
            ) : (
              <>
                <circle cx="142" cy="115" r="5.5" fill="#FFFFFF" stroke={INK} strokeWidth="3.2" />
                <circle cx="143.5" cy="115" r="2.4" fill={INK} />
              </>
            )}
            {/* Sonrisa simple */}
            <path d="M148,139 Q154,143 160,138" fill="none" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
          </g>

          {/* Torre de cubos perfectos (isométricos) */}
          {/* Cubo base inferior */}
          <g transform="translate(184, 146)">
            <polygon points="0,12 24,0 48,12 24,24" fill="#A16207" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
            <polygon points="0,12 24,24 24,48 0,36" fill="#78350F" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
            <polygon points="48,12 24,24 24,48 48,36" fill="#92400E" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
          </g>
          {/* Cubo base segundo */}
          <g transform="translate(216, 148)">
            <polygon points="0,11 22,0 44,11 22,22" fill="#B45309" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
            <polygon points="0,11 22,22 22,44 0,33" fill="#78350F" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
            <polygon points="44,11 22,22 22,44 44,33" fill="#92400E" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
          </g>
          {/* Cubo medio */}
          <g transform="translate(200, 114)">
            <polygon points="0,12 24,0 48,12 24,24" fill="#CA8A04" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
            <polygon points="0,12 24,24 24,48 0,36" fill="#854D0E" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
            <polygon points="48,12 24,24 24,48 48,36" fill="#A16207" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
          </g>
          {/* Cubo superior cayendo suavemente */}
          <g transform={`translate(200, ${82 + dropY})`}>
            <polygon points="0,12 24,0 48,12 24,24" fill="#FACC15" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
            <polygon points="0,12 24,24 24,48 0,36" fill="#A16207" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
            <polygon points="48,12 24,24 24,48 48,36" fill="#CA8A04" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
          </g>
          {/* Destellos de perfección */}
          <path d="M254,68 L258,76 L266,80 L258,84 L254,92 L250,84 L242,80 L250,76 Z" fill="#FEF08A" />
        </svg>
      );
    }
    case "silla": {
      const wobble = Math.sin(sceneFrame * 0.24) * 3.5;
      const slideX = Math.min(34, (sceneFrame / 45) * 28);
      const streakOff = (sceneFrame * 7) % 36;
      return (
        <svg viewBox="0 0 220 220" width={220} height={220}>
          {/* Líneas de velocidad / deslizamiento sin fricción */}
          <line x1={12 - streakOff * 0.25} y1="186" x2="72" y2="186" stroke="#38BDF8" strokeWidth="5" strokeLinecap="round" opacity="0.82" />
          <line x1={4 - streakOff * 0.35} y1="168" x2="62" y2="168" stroke="#BAE6FD" strokeWidth="4" strokeLinecap="round" opacity="0.65" />
          <line x1={18 - streakOff * 0.2} y1="142" x2="68" y2="142" stroke="#FACC15" strokeWidth="4" strokeLinecap="round" opacity="0.7" />
          {/* Sombra alargada */}
          <ellipse cx={116 + slideX * 0.4} cy="196" rx="68" ry="10" fill="rgba(0,0,0,0.34)" />
          <g transform={`translate(${slideX * 0.45}, 0) rotate(${wobble - 6}, 110, 170)`}>
            {/* Patas metálicas / ruedas de silla de oficina */}
            <line x1="112" y1="138" x2="112" y2="176" stroke="#334155" strokeWidth="10" strokeLinecap="round" />
            <line x1="112" y1="176" x2="72" y2="190" stroke="#475569" strokeWidth="7" strokeLinecap="round" />
            <line x1="112" y1="176" x2="152" y2="190" stroke="#475569" strokeWidth="7" strokeLinecap="round" />
            <circle cx="72" cy="192" r="9" fill="#0F172A" stroke="#94A3B8" strokeWidth="3" />
            <circle cx="112" cy="192" r="8" fill="#0F172A" stroke="#94A3B8" strokeWidth="3" />
            <circle cx="152" cy="192" r="9" fill="#0F172A" stroke="#94A3B8" strokeWidth="3" />
            {/* Respaldo curvo */}
            <rect x="64" y="42" width="22" height="84" rx="10" fill="#2563EB" stroke={INK} strokeWidth="6" />
            <rect x="69" y="50" width="6" height="62" rx="3" fill="#60A5FA" opacity="0.65" />
            {/* Brazo */}
            <path d="M84,96 L132,96 L132,126" fill="none" stroke="#1E293B" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
            {/* Asiento acolchado */}
            <rect x="66" y="120" width="90" height="22" rx="10" fill="#1D4ED8" stroke={INK} strokeWidth="6" />
            <rect x="74" y="124" width="72" height="6" rx="3" fill="#93C5FD" opacity="0.6" />
            {/* Destello de fricción cero bajo las ruedas */}
            <ellipse cx="112" cy="196" rx="52" ry="5" fill="#7DD3FC" opacity="0.45" />
          </g>
        </svg>
      );
    }
    case "pinguino_general": {
      const waddle = Math.sin(sceneFrame * 0.22) * 5.5;
      const footL = Math.max(0, Math.sin(sceneFrame * 0.22)) * -8;
      const footR = Math.max(0, -Math.sin(sceneFrame * 0.22)) * -8;
      const flipperWave = Math.sin(sceneFrame * 0.18) * 10;
      const blink = sceneFrame % 90 >= 86;
      const glint = 0.55 + 0.45 * Math.sin(sceneFrame * 0.35);
      return (
        <svg viewBox="0 0 240 260" width={240} height={260}>
          <ellipse cx="120" cy="242" rx="76" ry="12" fill="rgba(0,0,0,0.34)" />
          <g transform={`translate(0, ${Math.abs(Math.sin(sceneFrame * 0.22)) * -4}) rotate(${waddle}, 120, 210)`}>
            {/* Patas naranjas marchando */}
            <ellipse cx="96" cy={234 + footL} rx="22" ry="10" fill="#F97316" stroke={INK} strokeWidth="5" />
            <ellipse cx="144" cy={234 + footR} rx="22" ry="10" fill="#F97316" stroke={INK} strokeWidth="5" />
            {/* Aleta trasera */}
            <path
              d="M66,128 Q34,158 48,196 Q68,184 78,150 Z"
              fill="#0F172A"
              stroke={INK}
              strokeWidth="5.5"
              strokeLinejoin="round"
              transform={`rotate(${-flipperWave}, 72, 134)`}
            />
            {/* Cuerpo ovalado grande (pingüino rey) */}
            <ellipse cx="120" cy="158" rx="64" ry="78" fill="#0F172A" stroke={INK} strokeWidth="7" />
            {/* Panza blanca */}
            <ellipse cx="124" cy="166" rx="44" ry="62" fill="#F8FAFC" />
            {/* Cuello dorado/naranja típico de pingüino rey */}
            <path d="M88,108 Q122,126 156,108 Q144,128 122,130 Q100,128 88,108 Z" fill="#F59E0B" />
            {/* Banda militar roja cruzada */}
            <line x1="86" y1="120" x2="152" y2="194" stroke="#DC2626" strokeWidth="14" strokeLinecap="round" />
            <line x1="86" y1="120" x2="152" y2="194" stroke="#FACC15" strokeWidth="2.5" strokeDasharray="8 6" />
            {/* 3 medallas doradas brillantes en el pecho */}
            {[
              { x: 100, y: 152, rib: "#2563EB" },
              { x: 120, y: 158, rib: "#DC2626" },
              { x: 140, y: 152, rib: "#16A34A" },
            ].map((m, i) => (
              <g key={i}>
                <rect x={m.x - 5} y={m.y - 16} width="10" height="14" fill={m.rib} stroke={INK} strokeWidth="2.2" />
                <circle cx={m.x} cy={m.y + 2} r="9.5" fill="#FACC15" stroke={INK} strokeWidth="2.8" />
                <circle cx={m.x} cy={m.y + 2} r="4.2" fill="#FEF08A" opacity={glint} />
              </g>
            ))}
            {/* Aleta delantera */}
            <path
              d="M170,126 Q204,158 190,196 Q172,184 162,150 Z"
              fill="#1E293B"
              stroke={INK}
              strokeWidth="5.5"
              strokeLinejoin="round"
              transform={`rotate(${flipperWave}, 168, 134)`}
            />
            {/* Cabeza y pico largo elegante */}
            <circle cx="122" cy="84" r="38" fill="#0F172A" stroke={INK} strokeWidth="6.5" />
            <ellipse cx="142" cy="84" rx="14" ry="12" fill="#F59E0B" />
            {/* Pico */}
            <polygon points="152,78 194,88 152,96" fill="#F97316" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
            {/* Ojo con parpadeo */}
            {blink ? (
              <line x1="128" y1="76" x2="142" y2="76" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />
            ) : (
              <>
                <circle cx="135" cy="76" r="8" fill="#FFFFFF" stroke={INK} strokeWidth="3" />
                <circle cx="137" cy="76" r="3.6" fill="#0F172A" />
                <circle cx="138.5" cy="74" r="1.4" fill="#FFFFFF" />
              </>
            )}
            {/* Gorra militar de Mayor General con visera y estrella dorada */}
            <g transform="translate(0, -6)">
              <rect x="86" y="42" width="72" height="16" rx="5" fill="#1E3A8A" stroke={INK} strokeWidth="4.5" />
              <polygon points="78,42 122,22 168,42" fill="#1E40AF" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
              <rect x="92" y="54" width="74" height="9" rx="4" fill="#0F172A" stroke={INK} strokeWidth="3.5" />
              <circle cx="122" cy="39" r="7.5" fill="#FACC15" stroke={INK} strokeWidth="2.4" />
            </g>
          </g>
        </svg>
      );
    }
    case "soldados_fila": {
      const salutePop = Math.min(1, sceneFrame / 10);
      const breath = Math.sin(sceneFrame * 0.14) * 1.5;
      return (
        <svg viewBox="0 0 320 220" width={320} height={220}>
          {/* Sombra del escuadrón */}
          <ellipse cx="160" cy="204" rx="146" ry="11" fill="rgba(0,0,0,0.34)" />
          {[56, 160, 264].map((cx, idx) => (
            <g key={idx} transform={`translate(${cx}, ${breath * (idx === 1 ? 1.1 : 0.8)})`}>
              {/* Piernas firmes */}
              <line x1="-10" y1="146" x2="-12" y2="198" stroke={INK} strokeWidth="7" strokeLinecap="round" />
              <line x1="10" y1="146" x2="12" y2="198" stroke={INK} strokeWidth="7" strokeLinecap="round" />
              <line x1="-22" y1="198" x2="-6" y2="198" stroke="#0F172A" strokeWidth="7" strokeLinecap="round" />
              <line x1="6" y1="198" x2="22" y2="198" stroke="#0F172A" strokeWidth="7" strokeLinecap="round" />
              {/* Uniforme Guardia Real azul marino con botones dorados */}
              <rect x="-24" y="88" width="48" height="62" rx="16" fill="#1E3A8A" stroke={INK} strokeWidth="5.5" />
              <line x1="0" y1="98" x2="0" y2="144" stroke="#FACC15" strokeWidth="3.5" strokeDasharray="3 8" />
              <line x1="-24" y1="130" x2="24" y2="130" stroke="#F8FAFC" strokeWidth="6" />
              {/* Brazo izquierdo firme */}
              <line x1="-22" y1="96" x2="-30" y2="142" stroke="#1E3A8A" strokeWidth="8.5" strokeLinecap="round" />
              <circle cx="-30" cy="144" r="5" fill="#F8FAFC" stroke={INK} strokeWidth="2.5" />
              {/* Brazo derecho en SALUDO MILITAR sincronizado */}
              <path
                d={`M22,96 L${36 - salutePop * 4},${104 - salutePop * 26} L${14 + (1 - salutePop) * 18},${64 + (1 - salutePop) * 44}`}
                fill="none"
                stroke="#1E3A8A"
                strokeWidth="8.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle
                cx={14 + (1 - salutePop) * 18}
                cy={64 + (1 - salutePop) * 44}
                r="5.5"
                fill="#F8FAFC"
                stroke={INK}
                strokeWidth="2.5"
              />
              {/* Cabeza stickman */}
              <circle cx="0" cy="64" r="24" fill="#F8FAFC" stroke={INK} strokeWidth="5.5" />
              <circle cx="-8" cy="64" r="3" fill={INK} />
              <circle cx="8" cy="64" r="3" fill={INK} />
              <line x1="-7" y1="76" x2="7" y2="76" stroke={INK} strokeWidth="3" strokeLinecap="round" />
              {/* Gorro bombín con penacho de la Guardia Real de Noruega */}
              <path d="M-24,48 Q0,20 24,48 Z" fill="#0F172A" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
              <rect x="-26" y="46" width="52" height="7" rx="3" fill="#0F172A" stroke={INK} strokeWidth="3" />
              <ellipse cx="0" cy="24" rx="6" ry="14" fill="#E2E8F0" stroke={INK} strokeWidth="3" />
              <circle cx="0" cy="40" r="4.5" fill="#FACC15" stroke={INK} strokeWidth="1.8" />
            </g>
          ))}
        </svg>
      );
    }
    case "raton_madera": {
      const clickDown = sceneFrame % 36 >= 26 && sceneFrame % 36 <= 31 ? 5 : 0;
      const wheelRot = (sceneFrame * 9) % 360;
      const slide = Math.sin(sceneFrame * 0.14) * 6;
      return (
        <svg viewBox="0 0 260 220" width={260} height={220}>
          {/* Cable largo curvo ("cola de ratón") saliendo por detrás */}
          <path
            d={`M184,116 Q226,${92 + slide * 0.6} 234,62 Q242,32 254,18`}
            fill="none"
            stroke="#1E293B"
            strokeWidth="7"
            strokeLinecap="round"
          />
          {/* Líneas de movimiento horizontal */}
          <line x1="10" y1="138" x2="44" y2="138" stroke="#FACC15" strokeWidth="5" strokeLinecap="round" opacity="0.78" />
          <line x1="18" y1="158" x2="48" y2="158" stroke="#38BDF8" strokeWidth="4.5" strokeLinecap="round" opacity="0.72" />
          <ellipse cx="122" cy="186" rx="88" ry="12" fill="rgba(0,0,0,0.34)" />
          <g transform={`translate(${slide}, 0)`}>
            {/* Dos rueditas metálicas perpendiculares girando en la base */}
            <g transform={`translate(90, 174) rotate(${wheelRot})`}>
              <circle cx="0" cy="0" r="14" fill="#64748B" stroke={INK} strokeWidth="4.5" />
              <line x1="-10" y1="0" x2="10" y2="0" stroke="#E2E8F0" strokeWidth="3" />
              <line x1="0" y1="-10" x2="0" y2="10" stroke="#E2E8F0" strokeWidth="3" />
            </g>
            <g transform={`translate(152, 174) rotate(${-wheelRot})`}>
              <ellipse cx="0" cy="0" rx="8" ry="14" fill="#475569" stroke={INK} strokeWidth="4.5" />
              <line x1="-5" y1="0" x2="5" y2="0" stroke="#E2E8F0" strokeWidth="2.5" />
            </g>
            {/* Caja de madera 2.5D (cara superior, frente y lateral) */}
            <polygon points="56,104 102,76 196,94 150,124" fill="#D9A05B" stroke={INK} strokeWidth="5.5" strokeLinejoin="round" />
            <polygon points="56,104 150,124 150,168 56,148" fill="#B47635" stroke={INK} strokeWidth="5.5" strokeLinejoin="round" />
            <polygon points="150,124 196,94 196,138 150,168" fill="#8E5822" stroke={INK} strokeWidth="5.5" strokeLinejoin="round" />
            {/* Vetas de madera */}
            <line x1="72" y1="126" x2="136" y2="140" stroke="#78350F" strokeWidth="2.5" opacity="0.55" />
            <line x1="68" y1="139" x2="128" y2="152" stroke="#78350F" strokeWidth="2.2" opacity="0.45" />
            <line x1="88" y1="98" x2="162" y2="112" stroke="#92400E" strokeWidth="2.4" opacity="0.45" />
            {/* Un solo botón rojo en la parte superior */}
            <g transform={`translate(0, ${clickDown})`}>
              <rect x="108" y="80" width="38" height="22" rx="6" fill="#DC2626" stroke={INK} strokeWidth="4.5" />
              <rect x="114" y="84" width="22" height="6" rx="3" fill="#FCA5A5" opacity="0.7" />
            </g>
            {clickDown > 0 ? (
              <g>
                <line x1="126" y1="62" x2="126" y2="74" stroke="#FACC15" strokeWidth="4" strokeLinecap="round" />
                <line x1="106" y1="68" x2="114" y2="77" stroke="#FACC15" strokeWidth="4" strokeLinecap="round" />
                <line x1="146" y1="68" x2="138" y2="77" stroke="#FACC15" strokeWidth="4" strokeLinecap="round" />
              </g>
            ) : null}
          </g>
        </svg>
      );
    }
    case "pc_antigua": {
      const blink = sceneFrame % 24 < 12;
      const ledOn = sceneFrame % 16 < 8;
      const scanY = 58 + ((sceneFrame * 2) % 78);
      return (
        <svg viewBox="0 0 260 240" width={260} height={240}>
          <ellipse cx="130" cy="224" rx="108" ry="12" fill="rgba(0,0,0,0.34)" />
          {/* Base / gabinete vintage gigante de 1964 */}
          <rect x="26" y="166" width="208" height="54" rx="10" fill="#CBD5E1" stroke={INK} strokeWidth="6" />
          <rect x="42" y="182" width="84" height="20" rx="4" fill="#334155" stroke={INK} strokeWidth="3.5" />
          <circle cx="164" cy="192" r="7" fill={ledOn ? "#22C55E" : "#14532D"} stroke={INK} strokeWidth="2.5" />
          <circle cx="188" cy="192" r="7" fill={!ledOn ? "#FACC15" : "#713F12"} stroke={INK} strokeWidth="2.5" />
          <circle cx="212" cy="192" r="7" fill="#EF4444" stroke={INK} strokeWidth="2.5" />
          {/* Monitor CRT robusto */}
          <rect x="34" y="20" width="192" height="148" rx="18" fill="#E2E8F0" stroke={INK} strokeWidth="6.5" />
          <rect x="52" y="38" width="156" height="112" rx="12" fill="#0F172A" stroke={INK} strokeWidth="5" />
          {/* Pantalla CRT verde fosforescente */}
          <rect x="58" y="44" width="144" height="100" rx="8" fill="#052E16" />
          <line x1="60" y1={scanY} x2="200" y2={scanY} stroke="#4ADE80" strokeWidth="2" opacity="0.35" />
          {/* Gráfica / texto retro */}
          <line x1="72" y1="68" x2="148" y2="68" stroke="#4ADE80" strokeWidth="4.5" strokeLinecap="round" />
          <line x1="72" y1="86" x2="176" y2="86" stroke="#22C55E" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="72" y1="104" x2="124" y2="104" stroke="#4ADE80" strokeWidth="3.5" strokeLinecap="round" />
          <text x="72" y="130" fill="#86EFAC" fontSize="16" fontFamily="monospace" fontWeight="bold">
            X-Y 1964
          </text>
          {blink ? <rect x="164" y="116" width="12" height="16" fill="#4ADE80" /> : null}
          {/* Brillo cristal CRT */}
          <path d="M64,52 Q94,48 118,52" fill="none" stroke="#BBF7D0" strokeWidth="3.5" opacity="0.45" strokeLinecap="round" />
          {/* Etiqueta frontal */}
          <rect x="108" y="154" width="44" height="8" rx="3" fill="#475569" />
        </svg>
      );
    }
    case "luna_cuerda": {
      const drift = Math.min(28, (sceneFrame / 60) * 24) + Math.sin(sceneFrame * 0.14) * 3;
      const moonCx = 176 + drift * 0.65;
      const moonCy = 98;
      return (
        <svg viewBox="0 0 280 220" width={280} height={220}>
          {/* Halo suave lunar */}
          <circle cx={moonCx} cy={moonCy} r="72" fill="#BAE6FD" opacity="0.16" />
          {/* Cuerda tensa trenzada hacia la izquierda (hacia el stickman) */}
          <line x1="0" y1="126" x2={moonCx - 48} y2={moonCy + 8} stroke="#D97706" strokeWidth="8" strokeLinecap="round" />
          <line x1="0" y1="126" x2={moonCx - 48} y2={moonCy + 8} stroke="#FEF08A" strokeWidth="2.6" strokeDasharray="10 8" strokeLinecap="round" />
          {/* Flecha punteada indicando alejamiento +3.8 cm/año */}
          <line x1="48" y1="184" x2={172 + drift * 0.5} y2="184" stroke="#FACC15" strokeWidth="4.5" strokeDasharray="10 7" strokeLinecap="round" />
          <polygon points={`${172 + drift * 0.5},174 ${194 + drift * 0.5},184 ${172 + drift * 0.5},194`} fill="#FACC15" />
          <text x="64" y="208" fill="#FEF08A" fontSize="18" fontWeight="bold" fontFamily="sans-serif">
            +3.8 cm / año
          </text>
          {/* Luna grande con cráteres */}
          <g transform={`translate(${moonCx}, ${moonCy})`}>
            <circle cx="0" cy="0" r="56" fill="#E2E8F0" stroke={INK} strokeWidth="6" />
            <path d="M-20,-48 A56,56 0 0,0 -20,48 A46,46 0 0,1 -20,-48 Z" fill="#94A3B8" opacity="0.45" />
            <circle cx="-18" cy="-18" r="11" fill="#CBD5E1" stroke="#64748B" strokeWidth="2.5" />
            <circle cx="16" cy="14" r="14" fill="#CBD5E1" stroke="#64748B" strokeWidth="2.5" />
            <circle cx="18" cy="-22" r="7" fill="#CBD5E1" stroke="#64748B" strokeWidth="2" />
            <circle cx="-10" cy="24" r="8" fill="#CBD5E1" stroke="#64748B" strokeWidth="2" />
            {/* Nudo de la cuerda alrededor del borde lunar */}
            <rect x="-56" y="0" width="14" height="16" rx="5" fill="#B45309" stroke={INK} strokeWidth="3" />
          </g>
        </svg>
      );
    }
    case "una_gigante": {
      const grow = Math.min(1, sceneFrame / 58);
      const nailLen = 28 + grow * 62;
      const glint = 0.5 + 0.5 * Math.sin(sceneFrame * 0.35);
      return (
        <svg viewBox="0 0 240 240" width={240} height={240}>
          {/* Regla graduada de 0 a 3.8 cm */}
          <rect x="28" y="24" width="24" height="184" rx="5" fill="#FACC15" stroke={INK} strokeWidth="4" />
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <line key={i} x1="28" y1={196 - i * 22} x2={i % 2 === 0 ? 48 : 40} y2={196 - i * 22} stroke={INK} strokeWidth="3" />
          ))}
          <text x="12" y="226" fill="#FEF08A" fontSize="15" fontWeight="bold" fontFamily="sans-serif">
            0 → 3.8 cm
          </text>
          {/* Dedo estilizado 2.5D */}
          <rect x="92" y="132" width="84" height="92" rx="40" fill="#F1C27D" stroke={INK} strokeWidth="6" />
          <path d="M108,186 Q134,196 160,186" fill="none" stroke="#C68642" strokeWidth="3.5" strokeLinecap="round" />
          {/* Uña gigante creciendo hacia arriba */}
          <rect
            x="104"
            y={144 - nailLen}
            width="60"
            height={nailLen + 26}
            rx="28"
            fill="#F8FAFC"
            stroke={INK}
            strokeWidth="5.5"
          />
          <rect
            x="114"
            y={152 - nailLen}
            width="16"
            height={Math.max(12, nailLen)}
            rx="8"
            fill="#E0F2FE"
            opacity="0.72"
          />
          {/* Media luna base de la uña */}
          <path d="M112,162 Q134,144 156,162 Z" fill="#FDE68A" opacity="0.5" />
          {/* Flecha de crecimiento + destello */}
          <path
            d={`M194,168 L194,${144 - nailLen}`}
            fill="none"
            stroke="#38BDF8"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray="7 6"
          />
          <polygon points={`184,${148 - nailLen} 194,${126 - nailLen} 204,${148 - nailLen}`} fill="#38BDF8" />
          <circle cx="134" cy={140 - nailLen} r="10" fill="#FEF08A" opacity={glint} />
        </svg>
      );
    }
    case "refri_liga": {
      const wave = Math.sin(sceneFrame * 0.22) * 14;
      const grab = Math.sin(sceneFrame * 0.16) * 6;
      const glow = 0.72 + 0.28 * Math.sin(sceneFrame * 0.25);
      return (
        <svg viewBox="0 0 280 240" width={280} height={240}>
          <ellipse cx="182" cy="224" rx="84" ry="11" fill="rgba(0,0,0,0.34)" />
          {/* Refrigerador grande 2.5D con puerta abierta */}
          <rect x="122" y="20" width="122" height="200" rx="16" fill="#E2E8F0" stroke={INK} strokeWidth="6" />
          {/* Interior frío iluminado */}
          <rect x="134" y="34" width="98" height="172" rx="10" fill="#BAE6FD" opacity={glow} />
          <rect x="134" y="34" width="98" height="172" rx="10" fill="none" stroke={INK} strokeWidth="4" />
          {/* Repisas con comida */}
          <line x1="136" y1="88" x2="230" y2="88" stroke="#64748B" strokeWidth="4.5" />
          <line x1="136" y1="142" x2="230" y2="142" stroke="#64748B" strokeWidth="4.5" />
          {/* Lata roja y cartón de leche */}
          <rect x="184" y="54" width="24" height="34" rx="4" fill="#EF4444" stroke={INK} strokeWidth="3" />
          <rect x="148" y="46" width="24" height="42" rx="4" fill="#F8FAFC" stroke={INK} strokeWidth="3" />
          <rect x="148" y="58" width="24" height="10" fill="#2563EB" />
          {/* Rebanada de pizza siendo agarrada */}
          <g transform={`translate(${grab - 8}, 0)`}>
            <polygon points="154,126 198,108 190,140" fill="#FACC15" stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
            <circle cx="176" cy="122" r="4" fill="#DC2626" />
            <circle cx="186" cy="130" r="3.5" fill="#DC2626" />
          </g>
          {/* Puerta abierta lateral */}
          <polygon points="244,26 274,40 274,218 244,214" fill="#CBD5E1" stroke={INK} strokeWidth="5.5" strokeLinejoin="round" />
          <rect x="252" y="96" width="8" height="42" rx="4" fill="#475569" />
          {/* Brazo larguísimo y ondulado de stickman entrando desde el sillón (izquierda) */}
          <path
            d={`M0,136 C36,${136 - wave} 68,${136 + wave} 102,${126 - wave * 0.6} C126,${118 + wave * 0.4} 142,126 ${160 + grab},126`}
            fill="none"
            stroke="#0F172A"
            strokeWidth="12"
            strokeLinecap="round"
          />
          <path
            d={`M0,136 C36,${136 - wave} 68,${136 + wave} 102,${126 - wave * 0.6} C126,${118 + wave * 0.4} 142,126 ${160 + grab},126`}
            fill="none"
            stroke="#F8FAFC"
            strokeWidth="5"
            strokeLinecap="round"
          />
          {/* Mano agarrando la pizza */}
          <circle cx={162 + grab} cy="126" r="11" fill="#F8FAFC" stroke={INK} strokeWidth="4.5" />
          {/* Destellos elásticos */}
          <line x1="22" y1="106" x2="54" y2="106" stroke="#FACC15" strokeWidth="4" strokeLinecap="round" opacity="0.8" />
          <line x1="40" y1="164" x2="78" y2="164" stroke="#38BDF8" strokeWidth="4" strokeLinecap="round" opacity="0.8" />
        </svg>
      );
    }
    case "brazos_enredados": {
      const snap = Math.sin(sceneFrame * 0.36) * 8;
      const spin = (sceneFrame * 4) % 360;
      return (
        <svg viewBox="0 0 260 240" width={260} height={240}>
          {/* Destello de impacto radial */}
          <polygon
            points="130,12 152,66 212,48 184,104 246,124 190,152 214,212 154,186 128,232 104,184 44,210 70,152 14,124 74,100 48,46 106,66"
            fill="#FACC15"
            opacity="0.28"
            stroke="#FACC15"
            strokeWidth="3"
            transform={`rotate(${spin * 0.15}, 130, 122)`}
          />
          {/* Espiral / nudo gigante de brazos tipo liga regresando de golpe */}
          <g transform={`translate(130, 124) scale(${1 + Math.sin(sceneFrame * 0.32) * 0.05})`}>
            <path
              d={`M-84,-20 C-92,-92 38,-96 42,-28 C48,46 -56,64 -48,-6 C-40,-66 86,-60 88,16 C90,82 -26,96 -64,46`}
              fill="none"
              stroke={INK}
              strokeWidth="18"
              strokeLinecap="round"
            />
            <path
              d={`M-84,-20 C-92,-92 38,-96 42,-28 C48,46 -56,64 -48,-6 C-40,-66 86,-60 88,16 C90,82 -26,96 -64,46`}
              fill="none"
              stroke="#F8FAFC"
              strokeWidth="9"
              strokeLinecap="round"
            />
            <path
              d={`M-62,64 C-12,${18 + snap} 52,${-12 - snap} 84,38`}
              fill="none"
              stroke={INK}
              strokeWidth="14"
              strokeLinecap="round"
            />
            <path
              d={`M-62,64 C-12,${18 + snap} 52,${-12 - snap} 84,38`}
              fill="none"
              stroke="#38BDF8"
              strokeWidth="6"
              strokeLinecap="round"
            />
            {/* Manos atadas en el centro */}
            <circle cx="-44" cy="-8" r="12" fill="#F8FAFC" stroke={INK} strokeWidth="4.5" />
            <circle cx="44" cy="-24" r="12" fill="#F8FAFC" stroke={INK} strokeWidth="4.5" />
            {/* Estrellitas de rebote */}
            <circle cx="-86" cy="-54" r="7" fill="#FEF08A" stroke={INK} strokeWidth="2.5" />
            <circle cx="88" cy="-42" r="8" fill="#FEF08A" stroke={INK} strokeWidth="2.5" />
            <text x="-46" y="102" fill="#FACC15" stroke={INK} strokeWidth="5" paintOrder="stroke" fontSize="34" fontWeight="900" fontFamily="sans-serif">
              ¡ZAS!
            </text>
          </g>
        </svg>
      );
    }
    case "hueso_hioides": {
      const hover = Math.sin(sceneFrame * 0.14) * 5;
      const ringScale = 1 + Math.sin(sceneFrame * 0.18) * 0.08;
      const ligStretch = hover * 0.6;
      return (
        <svg viewBox="0 0 260 250" width={260} height={250}>
          {/* Halo de rayos X cian detrás del perfil */}
          <rect x="14" y="10" width="232" height="230" rx="26" fill="#0B192C" stroke="#38BDF8" strokeWidth="5" opacity="0.96" />
          <circle cx="122" cy="126" r="88" fill="#0EA5E9" opacity={0.14 + pulse * 0.08} />
          {/* Rejilla médica sutil */}
          <line x1="26" y1="68" x2="234" y2="68" stroke="#1E3A5F" strokeWidth="1.5" strokeDasharray="5 5" />
          <line x1="26" y1="126" x2="234" y2="126" stroke="#1E3A5F" strokeWidth="1.5" strokeDasharray="5 5" />
          <line x1="26" y1="184" x2="234" y2="184" stroke="#1E3A5F" strokeWidth="1.5" strokeDasharray="5 5" />
          {/* Silueta translúcida de mandíbula y cuello de perfil */}
          <path
            d="M46,28 C64,28 84,38 86,58 L90,78 C92,88 104,92 102,102 C96,112 78,116 74,126 L70,152 C68,176 74,200 62,226 L186,226 C188,186 196,142 192,98 C188,60 172,38 148,28 Z"
            fill="#0EA5E9"
            fillOpacity="0.16"
            stroke="#7DD3FC"
            strokeWidth="4.5"
            strokeLinejoin="round"
          />
          {/* Contorno óseo de mandíbula (arriba) */}
          <path
            d="M72,96 C92,100 124,96 144,72 L152,44"
            fill="none"
            stroke="#CBD5E1"
            strokeWidth="12"
            strokeLinecap="round"
            opacity="0.55"
          />
          {/* Columna cervical (atrás, sin tocar el hioides) */}
          <g fill="#CBD5E1" fillOpacity="0.5" stroke="#94A3B8" strokeWidth="2.5">
            <rect x="156" y="88" width="22" height="16" rx="5" />
            <rect x="158" y="110" width="22" height="16" rx="5" />
            <rect x="160" y="132" width="22" height="16" rx="5" />
            <rect x="162" y="154" width="22" height="16" rx="5" />
            <rect x="164" y="176" width="22" height="16" rx="5" />
          </g>
          {/* Cartílago tiroides / laringe (abajo, separado del hioides) */}
          <path
            d="M84,164 L118,164 L124,202 L86,204 C78,192 78,176 84,164 Z"
            fill="#38BDF8"
            fillOpacity="0.28"
            stroke="#7DD3FC"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          {/* Músculos y ligamentos elásticos tipo hamaca que lo sostienen */}
          <g stroke="#F472B6" strokeWidth="4" strokeLinecap="round" strokeDasharray="6 4" opacity="0.9">
            <line x1="92" y1="92" x2="102" y2={132 + ligStretch} />
            <line x1="138" y1="74" x2="132" y2={128 + ligStretch} />
            <line x1="100" y1={140 + ligStretch} x2="96" y2="164" />
            <line x1="126" y1={138 + ligStretch} x2="114" y2="164" />
          </g>
          {/* Anillo pulsante de enfoque sobre el espacio flotante */}
          <circle
            cx="116"
            cy={132 + hover}
            r={34 * ringScale}
            fill="none"
            stroke="#FACC15"
            strokeWidth="3.5"
            strokeDasharray="8 6"
            opacity={0.55 + pulse * 0.4}
          />
          {/* Hueso Hioides en forma de herradura flotando solo */}
          <g transform={`translate(116, ${132 + hover})`}>
            {/* Glow suave */}
            <path
              d="M-24,6 C-28,-12 24,-16 30,2 C26,12 12,8 2,10 C-8,12 -20,16 -24,6 Z"
              fill="#FACC15"
              opacity="0.32"
              transform="scale(1.22)"
            />
            {/* Forma de herradura anatómica (cuerpo + astas mayores y menores) */}
            <path
              d="M-24,4 C-22,-10 10,-14 26,-6 C30,-4 31,2 26,4 C16,6 2,8 -10,12 C-20,14 -25,10 -24,4 Z"
              fill="#FEF9C3"
              stroke={INK}
              strokeWidth="4.5"
              strokeLinejoin="round"
            />
            {/* Asta menor superior */}
            <path d="M-12,-2 L-6,-15" stroke="#FEF9C3" strokeWidth="6" strokeLinecap="round" />
            <path d="M-12,-2 L-6,-15" stroke={INK} strokeWidth="2.5" strokeLinecap="round" fill="none" />
            {/* Brillo cálido */}
            <path d="M-14,3 C-4,-2 8,-3 18,-1" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" opacity="0.9" />
          </g>
          {/* Etiqueta médica limpia (arriba-derecha para no solaparse con el personaje a la izquierda) */}
          <rect x="124" y="20" width="108" height="26" rx="13" fill="#FACC15" stroke={INK} strokeWidth="3" />
          <text x="178" y="38" textAnchor="middle" fill={INK} fontSize="14" fontWeight="900" fontFamily="sans-serif">
            HIOIDES
          </text>
        </svg>
      );
    }
    case "sombra_trastes": {
      const scrubX = Math.cos(sceneFrame * 0.28) * 12;
      const scrubY = Math.sin(sceneFrame * 0.28) * 8;
      const bubbleRise1 = (sceneFrame * 2.2) % 70;
      const bubbleRise2 = (sceneFrame * 1.7 + 30) % 70;
      const sparkle = 0.55 + 0.45 * Math.sin(sceneFrame * 0.35);
      return (
        <svg viewBox="0 0 280 250" width={280} height={250}>
          {/* Fondo de barra / fregadero acogedor */}
          <rect x="16" y="132" width="248" height="96" rx="14" fill="#E2E8F0" stroke={INK} strokeWidth="5" />
          {/* Cubierta de mesa/barra */}
          <rect x="10" y="122" width="260" height="22" rx="8" fill="#92400E" stroke={INK} strokeWidth="5" />
          {/* Lado izquierdo: comida del protagonista en la mesa */}
          <ellipse cx="56" cy="122" rx="28" ry="8" fill="#FFFFFF" stroke={INK} strokeWidth="3.5" />
          <path d="M36,120 C38,104 74,104 76,120 Z" fill="#F97316" stroke={INK} strokeWidth="3" />
          <rect x="86" y="96" width="20" height="26" rx="5" fill="#38BDF8" stroke={INK} strokeWidth="3.5" />
          <path d="M106,102 C114,102 114,114 106,114" fill="none" stroke={INK} strokeWidth="3" />
          {/* Lado derecho: tarja / fregadero con llave */}
          <rect x="136" y="124" width="114" height="32" rx="8" fill="#94A3B8" stroke={INK} strokeWidth="4" />
          <path d="M236,122 L236,88 C236,78 214,78 214,90" fill="none" stroke="#64748B" strokeWidth="8" strokeLinecap="round" />
          <path d="M236,122 L236,88 C236,78 214,78 214,90" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
          {/* Chorro de agua */}
          <line x1="214" y1="92" x2="214" y2="128" stroke="#38BDF8" strokeWidth="6" strokeDasharray="8 6" opacity="0.85" />
          {/* Halo sutil violeta/cian para que la sombra destaque en fondos oscuros y claros */}
          <g transform="translate(182, 74)">
            <ellipse cx="0" cy="16" rx="44" ry="58" fill="#6366F1" opacity={0.2 + pulse * 0.1} />
            {/* Silueta de sombra negra lavando un plato */}
            <circle cx="-4" cy="-34" r="21" fill="#0F172A" stroke="#818CF8" strokeWidth="3.5" />
            <circle cx="-11" cy="-36" r="3" fill="#E0E7FF" />
            <circle cx="3" cy="-36" r="3" fill="#E0E7FF" />
            <ellipse cx="-2" cy="12" rx="22" ry="30" fill="#0F172A" stroke="#818CF8" strokeWidth="3.5" />
            {/* Brazo sosteniendo el plato */}
            <path d="M-20,0 L-44,24 L-26,42" fill="none" stroke="#818CF8" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M-20,0 L-44,24 L-26,42" fill="none" stroke="#0F172A" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
            {/* Plato reluciente */}
            <ellipse cx="-22" cy="40" rx="28" ry="28" fill="#FFFFFF" stroke={INK} strokeWidth="4.5" />
            <ellipse cx="-22" cy="40" rx="18" ry="18" fill="#E0F2FE" stroke="#94A3B8" strokeWidth="2.5" />
            {/* Brazo frotando con esponja amarilla */}
            <path d={`M14,2 L${24 + scrubX * 0.4},${20 + scrubY * 0.4} L${-18 + scrubX},${38 + scrubY}`} fill="none" stroke="#818CF8" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" />
            <path d={`M14,2 L${24 + scrubX * 0.4},${20 + scrubY * 0.4} L${-18 + scrubX},${38 + scrubY}`} fill="none" stroke="#0F172A" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
            {/* Esponja con espuma */}
            <rect x={-30 + scrubX} y={28 + scrubY} width="26" height="18" rx="6" fill="#FACC15" stroke={INK} strokeWidth="3.5" />
            <circle cx={-12 + scrubX} cy={30 + scrubY} r="5" fill="#FFFFFF" opacity="0.9" />
          </g>
          {/* Burbujas animadas */}
          <g fill="#E0F2FE" stroke="#38BDF8" strokeWidth="2.5" opacity="0.9">
            <circle cx={148 + Math.sin(sceneFrame * 0.14) * 6} cy={112 - bubbleRise1} r="8" />
            <circle cx={176 + Math.cos(sceneFrame * 0.12) * 8} cy={104 - bubbleRise2} r="10" />
            <circle cx={200 + Math.sin(sceneFrame * 0.16) * 5} cy={118 - bubbleRise1 * 0.8} r="6" />
          </g>
          {/* Destellos de limpieza */}
          <g fill="#FACC15" stroke={INK} strokeWidth="1.5" opacity={sparkle}>
            <polygon points="136,80 140,90 150,94 140,98 136,108 132,98 122,94 132,90" />
            <polygon points="204,42 207,49 214,52 207,55 204,62 201,55 194,52 201,49" />
          </g>
        </svg>
      );
    }
    case "nube_sin_sombra": {
      const fadeAlpha = 0.22 + 0.28 * (0.5 + 0.5 * Math.sin(sceneFrame * 0.18));
      const dropY = (sceneFrame * 2.5) % 24;
      return (
        <svg viewBox="0 0 260 250" width={260} height={250}>
          {/* Sol cubierto atrás */}
          <circle cx="176" cy="52" r="30" fill="#FDE047" stroke="#EAB308" strokeWidth="4" opacity="0.55" />
          {/* Gran nube gris bloqueando el sol */}
          <g transform={`translate(${Math.sin(sceneFrame * 0.08) * 4}, 0)`}>
            <path
              d="M52,96 C32,96 22,78 36,64 C38,44 62,36 78,48 C92,22 140,20 158,46 C182,40 208,58 202,80 C216,88 208,104 188,104 L62,104 C56,104 54,100 52,96 Z"
              fill="#64748B"
              stroke={INK}
              strokeWidth="5"
              strokeLinejoin="round"
            />
            <path
              d="M66,92 C52,92 48,80 58,72 C66,58 92,58 102,68 C116,52 152,54 162,72 C178,70 190,82 184,92 Z"
              fill="#94A3B8"
              opacity="0.45"
            />
          </g>
          {/* Rayos de lluvia tenues */}
          <g stroke="#38BDF8" strokeWidth="3.5" strokeLinecap="round" opacity="0.65">
            <line x1="78" y1={112 + dropY * 0.6} x2="72" y2={126 + dropY * 0.6} />
            <line x1="126" y1={116 + dropY * 0.8} x2="120" y2={130 + dropY * 0.8} />
            <line x1="176" y1={112 + dropY * 0.5} x2="170" y2={126 + dropY * 0.5} />
          </g>
          {/* Silueta de sombra desvaneciéndose con líneas punteadas */}
          <g transform="translate(130, 178)" opacity={fadeAlpha}>
            <circle cx="0" cy="-32" r="22" fill="#0F172A" stroke="#CBD5E1" strokeWidth="3.5" strokeDasharray="6 5" />
            <ellipse cx="0" cy="18" rx="26" ry="34" fill="#0F172A" stroke="#CBD5E1" strokeWidth="3.5" strokeDasharray="6 5" />
            <path d="M-24,4 L-48,-8" fill="none" stroke="#94A3B8" strokeWidth="8" strokeLinecap="round" strokeDasharray="5 5" />
            <path d="M24,4 L48,-6" fill="none" stroke="#94A3B8" strokeWidth="8" strokeLinecap="round" strokeDasharray="5 5" />
          </g>
          {/* Partículas de humo/desvanecimiento */}
          <g fill="#CBD5E1" opacity={0.4 + pulse * 0.25}>
            <circle cx="96" cy={156 - dropY * 0.5} r="7" />
            <circle cx="164" cy={166 - dropY * 0.7} r="9" />
            <circle cx="128" cy={140 - dropY * 0.6} r="6" />
          </g>
          {/* Plato y esponja cayendo al aire */}
          <g transform={`translate(70, ${192 + dropY * 0.4}) rotate(-22)`}>
            <ellipse cx="0" cy="0" rx="24" ry="18" fill="#FFFFFF" stroke={INK} strokeWidth="4" />
            <ellipse cx="0" cy="0" rx="14" ry="10" fill="#E0F2FE" stroke="#94A3B8" strokeWidth="2" />
          </g>
          <g transform={`translate(188, ${188 + dropY * 0.5}) rotate(18)`}>
            <rect x="-14" y="-10" width="28" height="20" rx="6" fill="#FACC15" stroke={INK} strokeWidth="3.5" />
          </g>
          {/* Signo de interrogación / desaparición */}
          <text
            x="130"
            y="190"
            textAnchor="middle"
            fill="#FACC15"
            stroke={INK}
            strokeWidth="5"
            paintOrder="stroke"
            fontSize="44"
            fontWeight="900"
            fontFamily="sans-serif"
          >
            ?
          </text>
        </svg>
      );
    }
    default:
      return null;
  }
}

const PROP_NATIVE_WIDTH: Record<string, number> = {
  camilla: 240,
  monitor_ecg: 180,
  reloj: 120,
  calendario: 130,
  telefono: 80,
  laptop: 180,
  escritorio: 260,
  lampara: 120,
  puerta: 150,
  ventana: 180,
  ventana_barrotes: 180,
  camioneta: 260,
  helicoptero: 260,
  avion: 240,
  mesa: 240,
  cama: 260,
  titulo_enmarcado: 180,
  frascos: 120,
  frascos_rx: 120,
  jeringa: 180,
  letreros: 240,
  letrero_hospital: 220,
  autos: 260,
  olas: 320,
  mapa: 220,
  tierra: 320,
  cerebro: 260,
  wombat_cubos: 280,
  silla: 220,
  pinguino_general: 240,
  soldados_fila: 320,
  raton_madera: 260,
  pc_antigua: 260,
  luna_cuerda: 280,
  una_gigante: 240,
  refri_liga: 280,
  brazos_enredados: 260,
  hueso_hioides: 260,
  sombra_trastes: 280,
  nube_sin_sombra: 260,
};

export const PropsLibrary: React.FC<PropsLibraryProps> = ({
  propsList = [],
  layer,
  sceneFrame,
}) => {
  const { fps, width, height } = useVideoConfig();
  const filtered = propsList.filter((p) => (p.layer ?? "mid") === layer);
  if (filtered.length === 0) return null;

  return (
    <>
      {filtered.map((prop, idx) => {
        const px = resolveCanvasCoord(prop.x, width);
        const py = resolveCanvasCoord(prop.y, height);
        const nativeWidth = PROP_NATIVE_WIDTH[prop.id] ?? 200;
        const targetBaseWidth = width * 0.64; // Sistema 4.0: prop clave >= 64% del ancho a scale=1.0
        const scale = (targetBaseWidth / nativeWidth) * (prop.scale ?? 1);

        let offsetX = 0;
        let offsetY = 0;
        let opacity = 1;
        let extraScale = 1;

        if (prop.animate === "float") {
          offsetY = Math.sin(sceneFrame * 0.08 + idx) * 10;
        } else if (prop.animate === "blink") {
          opacity = 0.45 + 0.55 * Math.abs(Math.sin(sceneFrame * 0.16 + idx));
        } else if (prop.animate === "pulse") {
          extraScale = 1 + Math.sin(sceneFrame * 0.18 + idx) * 0.05;
        } else if (prop.animate === "enter_left") {
          const p = spring({ frame: sceneFrame, fps, config: { damping: 14, stiffness: 120 } });
          offsetX = interpolate(p, [0, 1], [-width * 0.35, 0]);
        } else if (prop.animate === "enter_right") {
          const p = spring({ frame: sceneFrame, fps, config: { damping: 14, stiffness: 120 } });
          offsetX = interpolate(p, [0, 1], [width * 0.35, 0]);
        }

        return (
          <div
            key={`${prop.id}-${idx}`}
            style={{
              position: "absolute",
              left: px,
              top: py,
              transform: `translate(-50%, -50%) translate(${offsetX}px, ${offsetY}px) scale(${scale * extraScale})`,
              opacity,
              pointerEvents: "none",
            }}
          >
            {renderPropSvg(prop, sceneFrame)}
          </div>
        );
      })}
    </>
  );
};
