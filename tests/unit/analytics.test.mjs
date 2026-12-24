import assert from "node:assert/strict";
import test from "node:test";
import { buildAnalyticsSummary } from "../../src/lib/analytics/core.mjs";

test("buildAnalyticsSummary mantiene honestidad con cero snapshots", () => {
  const summary = buildAnalyticsSummary({
    projects: [
      { id: "p1", status: "renderizado", category: "science_technology", aspect_ratio: "9:16" },
    ],
    renderJobs: [
      { status: "done" },
      { status: "failed" },
    ],
    publishingRecords: [],
    snapshots: [],
    costs: [],
  });
  assert.equal(summary.videosProduced, 1);
  assert.equal(summary.renderSuccessRate, 50);
  assert.equal(summary.totals.views, 0);
  assert.equal(summary.totals.avgRetentionPct, null);
  assert.equal(summary.financials.actualRevenueUsd, null);
  assert.equal(summary.financials.estimatedRevenueUsd, null);
  assert.equal(summary.financials.totalProductionCostUsd, 0);
});

test("buildAnalyticsSummary separa ingresos reales de estimados y agrupa por formato/categoría", () => {
  const summary = buildAnalyticsSummary({
    projects: [
      { id: "p1", status: "renderizado", category: "history", aspect_ratio: "16:9" },
      { id: "p2", status: "renderizado", category: "psychology", aspect_ratio: "9:16" },
    ],
    snapshots: [
      {
        project_id: "p1",
        views: 1000,
        likes: 80,
        comments: 10,
        shares: 5,
        avg_retention_pct: 60,
        actual_revenue_usd: 1.5,
        estimated_revenue_usd: 4.2,
      },
      {
        project_id: "p2",
        views: 500,
        likes: 50,
        comments: 4,
        shares: 3,
        avg_retention_pct: 70,
        actual_revenue_usd: null,
        estimated_revenue_usd: 0.8,
      },
    ],
    costs: [{ amount_usd: 0 }],
  });
  assert.equal(summary.totals.views, 1500);
  assert.equal(summary.totals.avgRetentionPct, 65);
  assert.equal(summary.financials.actualRevenueUsd, 1.5);
  assert.equal(summary.financials.estimatedRevenueUsd, 5);
  assert.equal(summary.byCategory[0].key, "history");
  assert.equal(summary.byFormat[0].key, "16:9");
});
