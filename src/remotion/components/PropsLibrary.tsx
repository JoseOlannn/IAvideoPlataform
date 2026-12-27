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
