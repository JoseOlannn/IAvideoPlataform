/**
 * Continuidad genérica de `TopBanner` entre escenas consecutivas (v5.1).
 * Si la escena N y la escena N+1 comparten el mismo texto normalizado,
 * el banner permanece fijo (sin parpadeo, sin reiniciar spring ni bajar opacidad).
 */

function normalizeBanner(raw) {
  return String(raw || "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, " ");
}

/**
 * Calcula estado visual nítido de `TopBanner` por frame (v6.1):
 * - Si continúa del plano previo: `opacity = 1`, sin movimiento ni reinicio.
 * - Si cambia de título en un `hard_cut`: sin fade-out (cero texto fantasmal) y snap
 *   limpio de 2–3 frames en entrada.
 */
export const HARD_CUT_TRANSITIONS = new Set([
  "hard_cut",
  "cut",
  "whip_pan",
  "zoom_punch",
  "wipe_band",
  "flash_impact",
]);

export function isZeroGhostTransition(transition) {
  return HARD_CUT_TRANSITIONS.has(String(transition || "hard_cut"));
}

export function computeBannerFrameState({
  sceneFrame,
  sceneDurationFrames = 90,
  continuesFromPrev = false,
  continuesToNext = false,
  isHardCut = true,
}) {
  if (continuesFromPrev) {
    return { opacity: 1, translateY: 0, scale: 1, exitOpacity: 1 };
  }
  const f = Math.max(0, Number(sceneFrame || 0));
  if (isHardCut) {
    // Snap nítido de máximo 3 frames (sin desvanecimiento lento ni texto fantasmal al salir)
    const snapT = f >= 2 ? 1 : f / 2;
    return {
      opacity: Number((0.86 + snapT * 0.14).toFixed(4)),
      translateY: Number((-10 * (1 - snapT)).toFixed(2)),
      scale: Number((0.97 + snapT * 0.03).toFixed(4)),
      exitOpacity: 1,
    };
  }
  const exitOpacity =
    continuesToNext || sceneDurationFrames <= 20
      ? 1
      : Math.max(0, Math.min(1, (sceneDurationFrames - 1 - f) / 6));
  return {
    opacity: Number(Math.min(1, f / 4).toFixed(4)),
    translateY: Number((-36 * Math.max(0, 1 - f / 4)).toFixed(2)),
    scale: Number((0.92 + 0.08 * Math.min(1, f / 4)).toFixed(4)),
    exitOpacity: Number(exitOpacity.toFixed(4)),
  };
}

/**
 * Calcula flags de continuidad por escena ordenada.
 * @param {Array<{ banner_text?: string | null }>} scenes
 * @returns {Array<{ continuesFromPrev: boolean, continuesToNext: boolean }>}
 */
export function computeBannerContinuityFlags(scenes) {
  const list = Array.isArray(scenes) ? scenes : [];
  return list.map((sc, idx) => {
    const cur = normalizeBanner(sc?.banner_text);
    if (!cur) {
      return { continuesFromPrev: false, continuesToNext: false };
    }
    const prev = idx > 0 ? normalizeBanner(list[idx - 1]?.banner_text) : "";
    const next = idx < list.length - 1 ? normalizeBanner(list[idx + 1]?.banner_text) : "";
    return {
      continuesFromPrev: prev.length > 0 && prev === cur,
      continuesToNext: next.length > 0 && next === cur,
    };
  });
}
