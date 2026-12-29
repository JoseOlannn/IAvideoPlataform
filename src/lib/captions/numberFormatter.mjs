/**
 * Formatea cantidades habladas en español a dígitos limpios para subtítulos verticales,
 * preservando exactamente startMs y endMs.
 */

const NUMBER_PHRASES = [
  { tokens: ["veinte", "mil"], value: "20,000" },
  { tokens: ["cuatro", "mil", "quinientos"], value: "4,500" },
  { tokens: ["cuatro", "mil"], value: "4,000" },
  { tokens: ["tres", "mil"], value: "3,000" },
  { tokens: ["dos", "mil"], value: "2,000" },
  { tokens: ["mil", "setecientos"], value: "1,700" },
  { tokens: ["dos", "millones"], value: "2,000,000" },
  { tokens: ["tres", "y", "siete"], value: "3:07" },
  { tokens: ["doscientos", "cincuenta"], value: "250" },
  { tokens: ["dos", "toneladas", "y", "media"], value: "2.5 TONELADAS" },
  { tokens: ["dos", "toneladas"], value: "2 TONELADAS" },
];

function normToken(w) {
  return String(w || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

/**
 * @param {Array<{ word: string, startMs: number, endMs: number, [k: string]: any }>} captions
 */
export function formatCaptionNumbers(captions) {
  if (!Array.isArray(captions) || captions.length === 0) return [];
  const out = [];
  let i = 0;
  while (i < captions.length) {
    let matched = false;
    for (const rule of NUMBER_PHRASES) {
      const len = rule.tokens.length;
      if (i + len > captions.length) continue;
      let ok = true;
      for (let j = 0; j < len; j += 1) {
        if (normToken(captions[i + j].word) !== rule.tokens[j]) {
          ok = false;
          break;
        }
      }
      if (ok) {
        const lastRaw = String(captions[i + len - 1].word || "");
        const trailingPunct = (lastRaw.match(/[.,;:!?]+$/) || [""])[0];
        out.push({
          ...captions[i],
          word: `${rule.value}${trailingPunct}`,
          endMs: captions[i + len - 1].endMs,
        });
        i += len;
        matched = true;
        break;
      }
    }
    if (!matched) {
      out.push(captions[i]);
      i += 1;
    }
  }
  return out;
}
