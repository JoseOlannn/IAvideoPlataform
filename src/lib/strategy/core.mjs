/**
 * Puntuación determinista y control de originalidad para ideas de contenido.
 * No fabrica métricas de audiencia ni promete viralidad.
 */

const STOP_WORDS = new Set([
  "que", "qué", "como", "cómo", "para", "por", "con", "sin", "los", "las",
  "una", "uno", "unos", "unas", "del", "sobre", "entre", "cuando", "donde",
  "esta", "este", "esto", "pasaria", "pasaría", "si", "la", "el", "de", "en",
  "y", "o", "a", "un", "al", "se", "su", "tu", "mi", "te", "lo", "es", "son",
]);

export function tokenizeTopic(text) {
  return new Set(
    String(text ?? "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((tok) => tok.length >= 3 && !STOP_WORDS.has(tok))
  );
}

export function computeJaccardSimilarity(a, b) {
  const setA = tokenizeTopic(a);
  const setB = tokenizeTopic(b);
  if (setA.size === 0 || setB.size === 0) return 0;
  let intersection = 0;
  for (const token of setA) {
    if (setB.has(token)) intersection += 1;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export function clampScore(value) {
  return Math.max(0, Math.min(100, Math.round(Number(value) || 0)));
}

const CATEGORY_FEASIBILITY = {
  science_technology: 88,
  interesting_facts: 92,
  history: 82,
  psychology: 86,
  educational_storytelling: 90,
  futuristic_scenarios: 80,
  math_physics_simulations: 84,
  programming_ai: 88,
};

export function scoreContentIdea(idea, existingTopics = []) {
  let maxOverlap = 0;
  let closestTopic = null;
  const candidateText = `${idea.title ?? ""} ${idea.topic ?? ""}`;

  for (const existing of existingTopics) {
    if (!existing) continue;
    const sim = computeJaccardSimilarity(candidateText, existing);
    if (sim > maxOverlap) {
      maxOverlap = sim;
      closestTopic = existing;
    }
  }

  const originality_score = clampScore(100 - maxOverlap * 100);
  const baseFeasibility = CATEGORY_FEASIBILITY[idea.category] ?? 80;
  const formatBonus = idea.format === "short" ? 6 : -4;
  const production_feasibility = clampScore(baseFeasibility + formatBonus);

  const hook = String(idea.hook ?? "").trim();
  const hookWords = hook ? hook.split(/\s+/).length : 0;
  let retention = 52;
  if (hookWords >= 5 && hookWords <= 18) retention += 24;
  else if (hookWords > 0) retention += 12;
  if (/[?¿!]/.test(hook) || /[?¿]/.test(idea.topic ?? "")) retention += 12;
  if (/\b(secreto|nadie|error|pasaría|pasaria|verdad|nunca|mito|realmente)\b/i.test(`${hook} ${idea.title ?? ""}`)) {
    retention += 8;
  }
  const retention_potential = clampScore(retention);

  const audience_interest = clampScore(idea.audience_interest ?? 72);
  const priority_score = clampScore(
    audience_interest * 0.3 +
      production_feasibility * 0.25 +
      originality_score * 0.25 +
      retention_potential * 0.2
  );

  return {
    audience_interest,
    production_feasibility,
    originality_score,
    retention_potential,
    priority_score,
    duplicateWarning: maxOverlap >= 0.45,
    maxOverlap: Number(maxOverlap.toFixed(2)),
    closestTopic: maxOverlap >= 0.45 ? closestTopic : null,
  };
}
