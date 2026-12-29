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
