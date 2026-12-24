import { AnalyticsClient } from "@/components/AnalyticsClient";
import { buildAnalyticsSummary } from "@/lib/analytics/core.mjs";
import { isMissingTableOrColumnError } from "@/lib/supabase/schemaCompat";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AnalyticsPage() {
  const supabase = getSupabaseServerClient();
  const [projectsRes, jobsRes, pubRes, snapRes, costRes] = await Promise.all([
    supabase.from("projects").select("*"),
    supabase.from("render_jobs").select("*"),
    supabase.from("publishing_records").select("*"),
    supabase.from("analytics_snapshots").select("*"),
    supabase.from("production_costs").select("*"),
  ]);

  const migrationRequired =
    isMissingTableOrColumnError(pubRes.error) ||
    isMissingTableOrColumnError(snapRes.error) ||
    isMissingTableOrColumnError(costRes.error);

  const summary = buildAnalyticsSummary({
    projects: projectsRes.data ?? [],
    renderJobs: jobsRes.data ?? [],
    publishingRecords: pubRes.error ? [] : (pubRes.data ?? []),
    snapshots: snapRes.error ? [] : (snapRes.data ?? []),
    costs: costRes.error ? [] : (costRes.data ?? []),
  });

  return (
    <AnalyticsClient
      initialSummary={summary}
      projects={(projectsRes.data ?? []).map((p) => ({
        id: p.id,
        title: p.title,
        slug: p.slug,
      }))}
      migrationRequired={migrationRequired}
    />
  );
}
