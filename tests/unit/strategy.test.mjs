import assert from "node:assert/strict";
import test from "node:test";
import { computeJaccardSimilarity, scoreContentIdea } from "../../src/lib/strategy/core.mjs";

test("scoreContentIdea penaliza temas duplicados con aviso", () => {
  const existing = ["¿Qué pasaría si la Tierra dejara de girar?"];
  const dup = scoreContentIdea(
    {
      title: "Qué pasaría si la Tierra dejara de girar hoy",
      topic: "Tierra dejara de girar física",
      category: "science_technology",
      format: "short",
      hook: "Si la Tierra frena un segundo todo saldría volando.",
      audience_interest: 80,
    },
    existing
  );
  assert.equal(dup.duplicateWarning, true);
  assert.ok(dup.originality_score < 60);
});

test("scoreContentIdea entrega puntajes en rango 0..100 para tema original", () => {
  const result = scoreContentIdea(
    {
      title: "Por qué las hormigas nunca tienen tráfico",
      topic: "Biología colectiva y algoritmos naturales",
      category: "interesting_facts",
      format: "short",
      hook: "¿Sabías que las hormigas evitan atascos mejor que nosotros?",
      audience_interest: 85,
    },
    ["Historia de la imprenta moderna"]
  );
  assert.equal(result.duplicateWarning, false);
  assert.ok(result.originality_score >= 90);
  assert.ok(result.priority_score >= 0 && result.priority_score <= 100);
  assert.ok(computeJaccardSimilarity("a b c", "x y z") === 0);
});
