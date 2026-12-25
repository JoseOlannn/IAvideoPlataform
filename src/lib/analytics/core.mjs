/**
 * Agregación pura y honesta de analítica, costos e ingresos (reales vs estimados).
 * Nunca inventa vistas, retención ni ingresos.
 */

export function buildAnalyticsSummary({
  projects = [],
  renderJobs = [],
  publishingRecords = [],
  snapshots = [],
  costs = [],
}) {
  const videosProduced = projects.length;
  const renderedProjects = projects.filter((p) => p.status === "renderizado" || Boolean(p.video_path)).length;
  const totalRenderJobs = renderJobs.length;
  const doneRenderJobs = renderJobs.filter((j) => j.status === "done").length;
  const failedRenderJobs = renderJobs.filter((j) => j.status === "failed").length;
  const renderSuccessRate =
    doneRenderJobs + failedRenderJobs > 0
      ? Number(((doneRenderJobs / (doneRenderJobs + failedRenderJobs)) * 100).toFixed(1))
      : null;

  const publicationStatusCounts = {
    draft_package: 0,
    pending_approval: 0,
    scheduled: 0,
    uploading: 0,
    published: 0,
    failed: 0,
  };
  for (const rec of publishingRecords) {
    if (rec.status in publicationStatusCounts) {
      publicationStatusCounts[rec.status] += 1;
    }
  }

  let views = 0;
  let likes = 0;
  let comments = 0;
  let shares = 0;
  let watchTimeSeconds = 0;
  let followersGained = 0;
  let retentionSum = 0;
  let retentionCount = 0;
  let actualRevenueUsd = 0;
  let estimatedRevenueUsd = 0;
  let hasActualRevenue = false;
  let hasEstimatedRevenue = false;

  const projectById = new Map(projects.map((p) => [p.id, p]));
  const byCategoryMap = new Map();
  const byFormatMap = new Map();

  for (const p of projects) {
    const cat = p.category || p.metadata_json?.category || "educational_storytelling";
    const fmt = p.aspect_ratio || p.metadata_json?.aspect_ratio || "9:16";
    if (!byCategoryMap.has(cat)) {
      byCategoryMap.set(cat, { key: cat, videos: 0, views: 0, likes: 0, comments: 0, shares: 0 });
    }
    byCategoryMap.get(cat).videos += 1;
    if (!byFormatMap.has(fmt)) {
      byFormatMap.set(fmt, { key: fmt, videos: 0, views: 0, likes: 0, comments: 0, shares: 0 });
    }
    byFormatMap.get(fmt).videos += 1;
  }

  for (const snap of snapshots) {
    const v = Number(snap.views) || 0;
    const l = Number(snap.likes) || 0;
    const c = Number(snap.comments) || 0;
    const s = Number(snap.shares) || 0;
    const wt = Number(snap.watch_time_seconds) || 0;
    const fg = Number(snap.followers_gained) || 0;

    views += v;
    likes += l;
    comments += c;
    shares += s;
    watchTimeSeconds += wt;
    followersGained += fg;

    if (snap.avg_retention_pct !== null && snap.avg_retention_pct !== undefined) {
      retentionSum += Number(snap.avg_retention_pct);
      retentionCount += 1;
    }
    if (snap.actual_revenue_usd !== null && snap.actual_revenue_usd !== undefined) {
      actualRevenueUsd += Number(snap.actual_revenue_usd);
      hasActualRevenue = true;
    }
    if (snap.estimated_revenue_usd !== null && snap.estimated_revenue_usd !== undefined) {
      estimatedRevenueUsd += Number(snap.estimated_revenue_usd);
      hasEstimatedRevenue = true;
    }

    const proj = projectById.get(snap.project_id);
    if (proj) {
      const cat = proj.category || proj.metadata_json?.category || "educational_storytelling";
      const fmt = proj.aspect_ratio || proj.metadata_json?.aspect_ratio || "9:16";
      const cBucket = byCategoryMap.get(cat);
      if (cBucket) {
        cBucket.views += v;
        cBucket.likes += l;
        cBucket.comments += c;
        cBucket.shares += s;
      }
      const fBucket = byFormatMap.get(fmt);
      if (fBucket) {
        fBucket.views += v;
        fBucket.likes += l;
        fBucket.comments += c;
        fBucket.shares += s;
      }
    }
  }

  const totalProductionCostUsd = costs.reduce(
    (sum, item) => sum + (Number(item.amount_usd) || 0),
    0
  );

  const avgWatchTimeSeconds =
    views > 0 ? Number((watchTimeSeconds / views).toFixed(2)) : null;
  const avgCompletionRatePct =
    retentionCount > 0
      ? Number(Math.min(100, (retentionSum / retentionCount) * 1.0).toFixed(2))
      : null;
  const engagementRatePct =
    views > 0 ? Number((((likes + comments + shares) / views) * 100).toFixed(2)) : null;

  const realSnapshotsCount = snapshots.filter((s) => s.source === "official_api").length;
  const manualSnapshotsCount = snapshots.filter((s) => s.source !== "official_api").length;

  const calendar = publishingRecords
    .filter((r) => r.scheduled_for || r.published_at)
    .map((r) => ({
      id: r.id,
      project_id: r.project_id,
      platform: r.platform,
      title: r.title,
      status: r.status,
      date: r.published_at || r.scheduled_for,
    }))
    .sort((a, b) => String(a.date).localeCompare(String(b.date)));

  return {
    videosProduced,
    renderedProjects,
    totalRenderJobs,
    renderSuccessRate,
    publicationStatusCounts,
    totals: {
      views,
      likes,
      comments,
      shares,
      watchTimeSeconds,
      avgWatchTimeSeconds,
      avgCompletionRatePct,
      engagementRatePct,
      followersGained,
      avgRetentionPct:
        retentionCount > 0 ? Number((retentionSum / retentionCount).toFixed(2)) : null,
      snapshotCount: snapshots.length,
    },
    metricProvenance: {
      realApiSnapshotsCount: realSnapshotsCount,
      manualVerifiedSnapshotsCount: manualSnapshotsCount,
      hasEstimatedRevenue: hasEstimatedRevenue,
      hasActualRevenue: hasActualRevenue,
      fabricatedData: false,
      officialApisPlanned: ["youtube_analytics_api", "tiktok_research_display_api", "meta_graph_insights"],
    },
    financials: {
      totalProductionCostUsd: Number(totalProductionCostUsd.toFixed(4)),
      actualRevenueUsd: hasActualRevenue ? Number(actualRevenueUsd.toFixed(4)) : null,
      estimatedRevenueUsd: hasEstimatedRevenue ? Number(estimatedRevenueUsd.toFixed(4)) : null,
    },
    byCategory: [...byCategoryMap.values()].sort((a, b) => b.views - a.views || b.videos - a.videos),
    byFormat: [...byFormatMap.values()].sort((a, b) => b.views - a.views || b.videos - a.videos),
    calendar,
  };
}
