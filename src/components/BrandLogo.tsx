"use client";

import React from "react";

type BrandLogoProps = {
  compact?: boolean;
  size?: number;
};

export const BrandLogo: React.FC<BrandLogoProps> = ({
  compact = false,
  size = 40,
}) => (
  <div className="group inline-flex items-center gap-3 select-none">
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className="shrink-0 transition-transform duration-200 group-hover:scale-[1.04]"
    >
      {/* Squircle studio frame — adapts cleanly to Light (#B9FF66 + #191A23) and Dark (#1E5BFF + subtle border) */}
      <rect
        x="2"
        y="2"
        width="44"
        height="44"
        rx="12.5"
        fill="var(--accent)"
        stroke="var(--border-strong)"
        strokeWidth="2.25"
      />

      {/* Inner specular rim */}
      <rect
        x="5.75"
        y="5.75"
        width="36.5"
        height="36.5"
        rx="9"
        stroke="var(--accent-fg)"
        strokeOpacity="0.16"
        strokeWidth="1"
      />

      {/* Cinematic aperture arc */}
      <path
        d="M27.8 11.4 A13.2 13.2 0 1 0 36.6 27.6"
        stroke="var(--accent-fg)"
        strokeOpacity="0.34"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <circle
        cx="12.2"
        cy="18.2"
        r="1.4"
        fill="var(--accent-fg)"
        fillOpacity="0.72"
      />

      {/* Layered 2.5D play prism — back depth facet */}
      <path
        d="M16.5 16.4 C16.5 14.9 18.1 14 19.4 14.7 L31.1 21.3 C32.4 22 32.4 23.9 31.1 24.6 L19.4 31.2 C18.1 31.9 16.5 31 16.5 29.5 Z"
        transform="translate(-1.5 2.4)"
        fill="var(--accent-fg)"
        fillOpacity="0.28"
      />

      {/* Primary crisp play prism */}
      <path
        d="M18.5 15.6 C18.5 14.2 20.1 13.3 21.3 14.1 L32.6 21.2 C33.7 21.9 33.7 23.6 32.6 24.3 L21.3 31.4 C20.1 32.2 18.5 31.3 18.5 29.9 Z"
        fill="var(--accent-fg)"
      />

      {/* Subtle optical highlight across prism edge */}
      <path
        d="M20.2 16.2 L30.7 22.75"
        stroke="var(--accent)"
        strokeOpacity="0.35"
        strokeWidth="1.15"
        strokeLinecap="round"
      />

      {/* 4-point AI spark */}
      <path
        d="M35.5 6.8 L36.85 10.65 L40.7 12 L36.85 13.35 L35.5 17.2 L34.15 13.35 L30.3 12 L34.15 10.65 Z"
        fill="var(--accent-fg)"
      />
      <circle
        cx="40.2"
        cy="7.6"
        r="1.1"
        fill="var(--accent-fg)"
        fillOpacity="0.82"
      />
    </svg>

    {!compact ? (
      <div className="leading-none">
        <div className="font-display flex items-center gap-1.5 text-[17px] font-bold tracking-[-0.03em] text-[var(--text-primary)]">
          <span>
            IA<span className="font-medium opacity-90">video</span>
          </span>
          <span className="rounded-md border border-[var(--border-strong)] bg-[var(--accent)] px-1.5 py-0.5 text-[9px] font-black uppercase tracking-[0.12em] text-[var(--accent-fg)]">
            Studio
          </span>
        </div>
        <div className="mt-1 text-[10px] font-medium tracking-[0.02em] text-[var(--text-secondary)]">
          Fábrica local · $0 APIs
        </div>
      </div>
    ) : null}
  </div>
);
