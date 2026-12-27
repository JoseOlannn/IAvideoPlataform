/**
 * IAvideoPlataform Motor 5.0 — Hito 4: Cinematic Camera Director.
 * Controla tracking shots, dolly in/out, orbit, pan, tilt, rack focus, whip pan
 * y cámara reactiva a impactos físicos con parallax de 4 profundidades.
 */

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function easeInOutCubic(t) {
  const c = clamp(t, 0, 1);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

function shotBaseScale(shotType) {
  switch (shotType) {
    case "extreme_closeup":
      return 1.38;
    case "closeup":
      return 1.24;
    case "wide":
    case "establishing":
      return 1.0;
    case "medium":
    default:
      return 1.12;
  }
}

/**
 * @param {{
 *   cameraMotion?: string,
 *   shotType?: string,
 *   frame?: number,
 *   durationFrames?: number,
 *   fps?: number,
 *   canvasW?: number,
 *   canvasH?: number,
 *   subjectPos?: { x: number, y: number } | null,
 *   impactEvents?: { atMs: number, intensity?: number }[],
 * }} params
 */
export function computeCinematicCamera({
  cameraMotion = "static",
  shotType = "medium",
  frame = 0,
  durationFrames = 90,
  fps = 30,
  canvasW = 1080,
  canvasH = 1920,
  subjectPos = null,
  impactEvents = [],
}) {
  const progress = clamp(frame / Math.max(1, durationFrames), 0, 1);
  const eased = easeInOutCubic(progress);
  const baseScale = shotBaseScale(shotType);
  const panRange = canvasW * 0.085;
  const tiltRange = canvasH * 0.055;

  let camScale = baseScale;
  let camX = 0;
  let camY = 0;
  let rotateDeg = 0;
  let rackBlurPx = 0;

  switch (cameraMotion) {
    case "tracking": {
      camScale = baseScale * 1.06;
      if (subjectPos) {
        const offsetFromCenterX = canvasW * 0.5 - subjectPos.x;
        const offsetFromCenterY = canvasH * 0.56 - subjectPos.y;
        camX = clamp(offsetFromCenterX * 0.42, -panRange * 1.4, panRange * 1.4);
        camY = clamp(offsetFromCenterY * 0.24, -tiltRange, tiltRange);
      } else {
        camX = (0.5 - eased) * panRange * 1.1;
      }
      break;
    }
    case "dolly_in":
    case "zoom_in":
      camScale = baseScale * (1.0 + eased * 0.16);
      break;
    case "dolly_out":
      camScale = baseScale * (1.18 - eased * 0.18);
      break;
    case "zoom_out":
      camScale = baseScale * (1.14 - eased * 0.14);
      break;
    case "push_in_lento":
      camScale = baseScale * (1.0 + progress * 0.12);
      break;
    case "pan_left":
      camScale = baseScale * 1.08;
      camX = (0.5 - eased) * panRange;
      break;
    case "pan_right":
      camScale = baseScale * 1.08;
      camX = (eased - 0.5) * panRange;
      break;
    case "tilt_up":
      camScale = baseScale * 1.08;
      camY = (0.5 - eased) * tiltRange;
      break;
    case "tilt_down":
      camScale = baseScale * 1.08;
      camY = (eased - 0.5) * tiltRange;
      break;
    case "orbit_drift":
      camScale = baseScale * 1.08;
      camX = Math.sin(progress * Math.PI * 2) * panRange * 0.58;
      camY = Math.cos(progress * Math.PI * 2) * 16;
      rotateDeg = Math.sin(progress * Math.PI * 2) * 1.1;
      break;
    case "handheld":
      camScale = baseScale * 1.07;
      camX = Math.sin(frame * 0.21) * 11 + Math.cos(frame * 0.43) * 6;
      camY = Math.cos(frame * 0.19) * 8 + Math.sin(frame * 0.37) * 4;
      rotateDeg = Math.sin(frame * 0.17) * 0.6;
      break;
    case "whip_pan": {
      camScale = baseScale * 1.09;
      if (progress < 0.22) {
        const w = 1 - progress / 0.22;
        camX = w * w * canvasW * 0.26;
        rackBlurPx = w * 9;
      } else {
        camX = (0.5 - eased) * panRange * 0.4;
      }
      break;
    }
    case "rack_focus":
      camScale = baseScale * (1.03 + progress * 0.08);
      rackBlurPx =
        progress < 0.24
          ? (1 - progress / 0.24) * 7
          : progress > 0.76
            ? ((progress - 0.76) / 0.24) * 4.5
            : 0;
      break;
    case "shake_suave":
      camScale = baseScale * 1.06;
      camX = Math.sin(frame * 1.8) * 11 + Math.cos(frame * 2.9) * 5;
      camY = Math.cos(frame * 2.2) * 8;
      break;
    case "static":
    default:
      camScale = baseScale * (1.0 + progress * 0.08);
      break;
  }

  // Impulso reactivo determinista en cada impacto (aterrizaje, rebote, colisión)
  const currentSec = frame / Math.max(1, fps);
  let impulseX = 0;
  let impulseY = 0;
  let impulseZoom = 0;
  if (Array.isArray(impactEvents)) {
    for (const imp of impactEvents) {
      const impSec = Number(imp.atMs ?? 0) / 1000;
      const dt = currentSec - impSec;
      if (dt >= 0 && dt <= 0.42) {
        const k = Number(imp.intensity ?? 0.6) * Math.exp(-dt * 9.5);
        impulseX += Math.sin(dt * 68) * 18 * k;
        impulseY += Math.cos(dt * 54) * 16 * k;
        impulseZoom += 0.032 * k;
      }
    }
  }

  const finalScale = camScale + impulseZoom;
  const finalX = camX + impulseX;
  const finalY = camY + impulseY;

  return {
    scale: finalScale,
    translateX: finalX,
    translateY: finalY,
    rotateDeg,
    rackBlurPx,
    parallaxLayers: {
      far: {
        scale: 1 + (finalScale - 1) * 0.25,
        translateX: finalX * 0.25,
        translateY: finalY * 0.22,
      },
      mid: {
        scale: 1 + (finalScale - 1) * 0.55,
        translateX: finalX * 0.55,
        translateY: finalY * 0.48,
      },
      action: {
        scale: finalScale,
        translateX: finalX,
        translateY: finalY,
      },
      front: {
        scale: 1 + (finalScale - 1) * 1.25,
        translateX: finalX * 1.35,
        translateY: finalY * 1.15,
      },
    },
  };
}
