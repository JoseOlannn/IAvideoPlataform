/**
 * Chequeo determinista de ortografía y tipografía en pantalla para español ($0).
 */

export function checkSpanishOrthography(rawText) {
  const text = String(rawText || "");
  const issues = [];

  if (!text.trim()) {
    return { valid: true, issues };
  }

  if (/\?/.test(text) && !/¿/.test(text)) {
    issues.push({
      kind: "missing_opening_question",
      excerpt: text.slice(0, 60),
      suggestion: "Añade signo de apertura '¿' para español correcto.",
    });
  }

  if (/!/.test(text) && !/¡/.test(text)) {
    issues.push({
      kind: "missing_opening_exclamation",
      excerpt: text.slice(0, 60),
      suggestion: "Añade signo de apertura '¡' para español correcto.",
    });
  }

  if (/[—–]/.test(text)) {
    issues.push({
      kind: "disallowed_dash",
      excerpt: text.slice(0, 60),
      suggestion: "Sustituye guiones largos (—/–) por dos puntos, coma o pausa limpia.",
    });
  }

  if (/  +/.test(text)) {
    issues.push({
      kind: "double_space",
      excerpt: text.slice(0, 60),
      suggestion: "Elimina espacios dobles.",
    });
  }

  return {
    valid: issues.length === 0,
    issues,
  };
}
