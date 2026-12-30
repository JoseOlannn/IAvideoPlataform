import { ImageResponse } from "next/og";

export const size = {
  width: 180,
  height: 180,
};
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundImage: "linear-gradient(135deg, #2D6BFF 0%, #1E5BFF 55%, #0D1538 100%)",
          borderRadius: 42,
        }}
      >
        <svg
          width="156"
          height="156"
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <rect
            x="4"
            y="4"
            width="40"
            height="40"
            rx="11"
            stroke="#FFFFFF"
            strokeOpacity="0.18"
            strokeWidth="1.2"
          />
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
          <circle cx="40.2" cy="7.6" r="1.15" fill="#FFFFFF" />
        </svg>
      </div>
    ),
    {
      ...size,
    }
  );
}
