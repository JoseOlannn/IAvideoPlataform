import React from "react";
import { interpolate, spring, useVideoConfig } from "remotion";
import type { StoryWidgetSpec } from "../../types/video";

type StoryWidgetsProps = {
  widget?: StoryWidgetSpec | null;
  sceneFrame: number;
  sceneDurationFrames: number;
};

/**
 * Widgets narrativos animados específicos por frase (estilo ejemplo/1 y ejemplo/2):
 * monitor escribiendo guion, abanico de tarjetas, ecualizador brillante, checklist CC,
 * tarjeta de publicación y píldora métrica flotante.
 */
export const StoryWidgets: React.FC<StoryWidgetsProps> = ({
  widget,
  sceneFrame,
  sceneDurationFrames,
}) => {
  const { fps } = useVideoConfig();
  if (!widget || widget.type === "none") return null;

  const enter = spring({
    frame: sceneFrame,
    fps,
    config: { damping: 14, stiffness: 170, mass: 0.7 },
  });
  const fadeOut =
    sceneDurationFrames > 18
      ? interpolate(sceneFrame, [sceneDurationFrames - 7, sceneDurationFrames - 1], [1, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 1;
  const opacity = Math.min(1, enter * 1.3) * fadeOut;

  if (widget.type === "metric_pill") {
    return (
      <div
        style={{
          position: "absolute",
          top: "52%",
          left: "50%",
          transform: `translate(-50%, -50%) scale(${0.75 + enter * 0.25})`,
          opacity,
          pointerEvents: "none",
          backgroundColor: "#0F172A",
          border: `5px solid ${widget.accent || "#22C55E"}`,
          borderRadius: 999,
          padding: "16px 40px",
          boxShadow: "0 14px 36px rgba(0,0,0,0.55)",
          fontFamily: '"Inter", "Segoe UI", system-ui, sans-serif',
          fontWeight: 900,
          fontSize: 52,
          color: widget.accent || "#4ADE80",
          letterSpacing: "-0.02em",
          whiteSpace: "nowrap",
        }}
      >
        {widget.value || widget.title || "+2,470"}
      </div>
    );
  }

  if (widget.type === "typing_monitor") {
    const fullText =
      widget.value ||
      "Gancho: Una noche sin luz cambió el hospital.\nNadie esperaba lo que hallaron en el expediente.";
    const chars = Math.max(1, Math.floor((sceneFrame / Math.max(1, sceneDurationFrames * 0.78)) * fullText.length));
    const shown = fullText.slice(0, chars);
    const cursor = sceneFrame % 16 < 9 ? "▋" : "";
    return (
      <div
        style={{
          position: "absolute",
          top: "15%",
          left: "50%",
          width: "82%",
          transform: `translate(-50%, 0) scale(${0.88 + enter * 0.12})`,
          opacity,
          pointerEvents: "none",
          backgroundColor: "#0F172A",
          border: "6px solid #1E293B",
          borderRadius: 22,
          overflow: "hidden",
          boxShadow: "0 20px 50px rgba(0,0,0,0.55)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            padding: "12px 18px",
            backgroundColor: "#1E293B",
          }}
        >
          <span style={{ width: 14, height: 14, borderRadius: 99, background: "#EF4444" }} />
          <span style={{ width: 14, height: 14, borderRadius: 99, background: "#FACC15" }} />
          <span style={{ width: 14, height: 14, borderRadius: 99, background: "#22C55E" }} />
          <span style={{ marginLeft: 10, color: "#CBD5E1", fontSize: 22, fontWeight: 700, fontFamily: "monospace" }}>
            {widget.title || "Guion · AI Director"}
          </span>
        </div>
        <div
          style={{
            padding: "24px 28px",
            backgroundColor: "#FFFBEB",
            color: "#0F172A",
            fontFamily: '"Inter", "Segoe UI", system-ui, sans-serif',
            fontSize: 32,
            fontWeight: 700,
            lineHeight: 1.38,
            minHeight: 185,
            whiteSpace: "pre-line",
          }}
        >
          {shown}
          <span style={{ color: "#EA580C" }}>{cursor}</span>
        </div>
      </div>
    );
  }

  if (widget.type === "idea_cards_fan") {
    const items = (widget.items && widget.items.length > 0
      ? widget.items
      : ["IDEA 1", "IDEA 2", "IDEA 3", "IDEA 4", "IDEA 5"]
    ).slice(0, 5);
    return (
      <div
        style={{
          position: "absolute",
          top: "20%",
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          gap: 14,
          paddingLeft: 28,
          paddingRight: 28,
          pointerEvents: "none",
          opacity,
        }}
      >
        {items.map((txt, i) => {
          const cardIn = spring({
            frame: Math.max(0, sceneFrame - i * 3),
            fps,
            config: { damping: 12, stiffness: 190 },
          });
          const tilt = (i - 2) * 5;
          return (
            <div
              key={i}
              style={{
                width: 170,
                padding: "16px 12px",
                backgroundColor: "#FFFBEB",
                border: "4px solid #111827",
                borderRadius: 18,
                boxShadow: "0 8px 0 #111827",
                textAlign: "center",
                fontFamily: '"Inter", system-ui, sans-serif',
                fontWeight: 900,
                fontSize: 22,
                color: "#111827",
                transform: `translateY(${(1 - cardIn) * -70}px) rotate(${tilt}deg) scale(${0.7 + cardIn * 0.3})`,
              }}
            >
              <div
                style={{
                  width: 44,
                  height: 44,
                  margin: "0 auto 10px",
                  borderRadius: 99,
                  backgroundColor: i % 2 === 0 ? "#FACC15" : "#38BDF8",
                  border: "3px solid #111827",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 20,
                }}
              >
                {i + 1}
              </div>
              {txt}
            </div>
          );
        })}
      </div>
    );
  }

  if (widget.type === "equalizer_3d") {
    const bars = 9;
    return (
      <div
        style={{
          position: "absolute",
          top: "52%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          display: "flex",
          alignItems: "flex-end",
          gap: 18,
          height: 280,
          opacity,
          pointerEvents: "none",
        }}
      >
        {Array.from({ length: bars }).map((_, i) => {
          const h = 70 + Math.abs(Math.sin(sceneFrame * 0.24 + i * 0.8)) * 200;
          return (
            <div
              key={i}
              style={{
                width: 54,
                height: h,
                borderRadius: "28px 28px 8px 8px",
                background: i % 2 === 0 ? "linear-gradient(180deg, #FEF08A, #F59E0B)" : "linear-gradient(180deg, #FDBA74, #EA580C)",
                boxShadow: "0 0 28px rgba(250,204,21,0.55)",
              }}
            />
          );
        })}
      </div>
    );
  }

  if (widget.type === "subtitle_checklist") {
    const items = (widget.items && widget.items.length > 0
      ? widget.items
      : ["Escenas 3D reales", "Voz sincronizada", "Subtítulos limpios", "Audio -16 LUFS"]
    ).slice(0, 5);
    return (
      <div
        style={{
          position: "absolute",
          top: "15%",
          left: "50%",
          width: "76%",
          transform: `translate(-50%, 0) scale(${0.88 + enter * 0.12})`,
          opacity,
          backgroundColor: "rgba(15,23,42,0.92)",
          border: "5px solid #38BDF8",
          borderRadius: 24,
          padding: "24px 30px",
          pointerEvents: "none",
          boxShadow: "0 18px 40px rgba(0,0,0,0.55)",
        }}
      >
        <div style={{ color: "#38BDF8", fontSize: 24, fontWeight: 900, marginBottom: 14, textTransform: "uppercase" }}>
          {widget.title || "Checklist de producción"}
        </div>
        {items.map((txt, i) => {
          const checked = sceneFrame >= i * 8 + 4;
          return (
            <div
              key={i}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "10px 14px",
                marginBottom: 8,
                borderRadius: 12,
                backgroundColor: checked ? "rgba(34,197,94,0.16)" : "rgba(255,255,255,0.06)",
                color: "#F8FAFC",
                fontSize: 28,
                fontWeight: 800,
              }}
            >
              <span>{txt}</span>
              <span style={{ color: checked ? "#4ADE80" : "#64748B", fontSize: 30 }}>
                {checked ? "✓" : "○"}
              </span>
            </div>
          );
        })}
      </div>
    );
  }

  if (widget.type === "publish_card" || widget.type === "timeline_card") {
    return (
      <div
        style={{
          position: "absolute",
          top: "27%",
          left: "50%",
          width: "78%",
          transform: `translate(-50%, 0) scale(${0.85 + enter * 0.15})`,
          opacity,
          backgroundColor: "#0F172A",
          border: "5px solid #FACC15",
          borderRadius: 22,
          padding: "26px 32px",
          color: "#F8FAFC",
          pointerEvents: "none",
          boxShadow: "0 20px 44px rgba(0,0,0,0.55)",
        }}
      >
        <div style={{ color: "#FACC15", fontSize: 22, fontWeight: 900, textTransform: "uppercase", marginBottom: 10 }}>
          {widget.title || (widget.type === "publish_card" ? "Listo para publicar" : "Línea temporal")}
        </div>
        <div style={{ fontSize: 36, fontWeight: 900, lineHeight: 1.2 }}>
          {widget.value || "TikTok · Shorts · Reels"}
        </div>
      </div>
    );
  }

  // icon_badges
  const badges = (widget.items && widget.items.length > 0 ? widget.items : ["3D", "VOZ", "FX", "CC"]).slice(0, 4);
  return (
    <div
      style={{
        position: "absolute",
        top: "22%",
        left: 0,
        right: 0,
        display: "flex",
        justifyContent: "center",
        gap: 20,
        opacity,
        pointerEvents: "none",
      }}
    >
      {badges.map((b, i) => (
        <div
          key={i}
          style={{
            padding: "16px 26px",
            borderRadius: 20,
            backgroundColor: ["#FACC15", "#38BDF8", "#FB923C", "#4ADE80"][i % 4],
            border: "5px solid #111827",
            boxShadow: "0 8px 0 #111827",
            color: "#111827",
            fontSize: 30,
            fontWeight: 900,
          }}
        >
          {b}
        </div>
      ))}
    </div>
  );
};
