import { ImageResponse } from "next/og";

export const alt = "IAvideoPlataform Studio — Estudio Audiovisual Local ($0.00)";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

const LANES = [
  { label: "clean_3d", accent: false },
  { label: "illustrated_25d", accent: false },
  { label: "progressive_3d", accent: false },
  { label: "illustrated_25d_cards", accent: false },
  { label: "motion_3d_studio", accent: true },
];

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          backgroundColor: "#07080D",
          backgroundImage:
            "radial-gradient(circle at 16% 36%, rgba(30,91,255,0.28) 0%, rgba(7,8,13,0) 48%), radial-gradient(circle at 88% 18%, rgba(185,255,102,0.14) 0%, rgba(7,8,13,0) 42%), linear-gradient(135deg, #07080D 0%, #0D1328 52%, #07080D 100%)",
          border: "2px solid #272C42",
          color: "#F4F5F8",
          fontFamily: "sans-serif",
        }}
      >
        {/* Top bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              fontSize: 18,
              fontWeight: 700,
              letterSpacing: "0.14em",
              color: "#7EE787",
            }}
          >
            <span>PRODUCCIÓN AUTÓNOMA · $0.00 EN APIs</span>
          </div>
          <div
            style={{
              display: "flex",
              padding: "8px 18px",
              borderRadius: 999,
              border: "1px solid #272C42",
              backgroundColor: "#0E1019",
              fontSize: 16,
              color: "#A2A8BF",
              fontWeight: 600,
            }}
          >
            iavideo-plataform.vercel.app
          </div>
        </div>

        {/* Main brand lockup */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 38,
            width: "100%",
          }}
        >
          {/* Squircle mark */}
          <div
            style={{
              display: "flex",
              width: 148,
              height: 148,
              borderRadius: 36,
              alignItems: "center",
              justifyContent: "center",
              backgroundImage:
                "linear-gradient(135deg, #2D6BFF 0%, #1E5BFF 55%, #0D1538 100%)",
              border: "2px solid rgba(255,255,255,0.22)",
              boxShadow: "0 20px 60px rgba(30,91,255,0.35)",
              flexShrink: 0,
            }}
          >
            <svg
              width="124"
              height="124"
              viewBox="0 0 48 48"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M27.8 11.4 A13.2 13.2 0 1 0 36.6 27.6"
                stroke="#FFFFFF"
                strokeOpacity="0.34"
                strokeWidth="1.9"
                strokeLinecap="round"
              />
              <circle cx="12.2" cy="18.2" r="1.4" fill="#B9FF66" />
              <path
                d="M15 18.8 C15 17.3 16.6 16.4 17.9 17.1 L29.6 23.7 C30.9 24.4 30.9 26.3 29.6 27 L17.9 33.6 C16.6 34.3 15 33.4 15 31.9 Z"
                fill="#FFFFFF"
                fillOpacity="0.28"
              />
              <path
                d="M18.5 15.6 C18.5 14.2 20.1 13.3 21.3 14.1 L32.6 21.2 C33.7 21.9 33.7 23.6 32.6 24.3 L21.3 31.4 C20.1 32.2 18.5 31.3 18.5 29.9 Z"
                fill="#FFFFFF"
              />
              <path
                d="M35.5 6.8 L36.85 10.65 L40.7 12 L36.85 13.35 L35.5 17.2 L34.15 13.35 L30.3 12 L34.15 10.65 Z"
                fill="#B9FF66"
              />
              <circle cx="40.2" cy="7.6" r="1.1" fill="#FFFFFF" />
            </svg>
          </div>

          {/* Text block */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 16,
              flex: 1,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
              <span
                style={{
                  fontSize: 74,
                  fontWeight: 800,
                  letterSpacing: "-0.03em",
                  color: "#F4F5F8",
                  lineHeight: 1,
                }}
              >
                IAvideoPlataform
              </span>
              <span
                style={{
                  display: "flex",
                  alignItems: "center",
                  padding: "10px 22px",
                  borderRadius: 14,
                  backgroundImage:
                    "linear-gradient(135deg, #2D6BFF 0%, #1E5BFF 100%)",
                  border: "1px solid rgba(255,255,255,0.22)",
                  fontSize: 22,
                  fontWeight: 800,
                  letterSpacing: "0.14em",
                  color: "#FFFFFF",
                }}
              >
                STUDIO
              </span>
            </div>
            <span
              style={{
                fontSize: 28,
                fontWeight: 500,
                color: "#A2A8BF",
                lineHeight: 1.3,
              }}
            >
              Estudio Audiovisual Local · $0.00 en APIs externas
            </span>
          </div>
        </div>

        {/* Bottom lane pills + spec */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
            gap: 16,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            {LANES.map((lane) => (
              <div
                key={lane.label}
                style={{
                  display: "flex",
                  padding: "10px 18px",
                  borderRadius: 10,
                  backgroundColor: "#131622",
                  border: "1px solid #272C42",
                  fontSize: 17,
                  fontWeight: 600,
                  color: lane.accent ? "#B9FF66" : "#DCE8FF",
                }}
              >
                {lane.label}
              </div>
            ))}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 16,
              fontWeight: 600,
              color: "#7B829C",
            }}
          >
            1080×1920 @ 30fps
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
