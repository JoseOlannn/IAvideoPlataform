import { requireOwnerApiSession } from "@/lib/auth/session";
import { NextResponse } from "next/server";
import { buildAnalyticsSummary } from "@/lib/analytics/core.mjs";
import { isMissingTableOrColumnError } from "@/lib/supabase/schemaCompat";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const __auth = await requireOwnerApiSession();
  if (!__auth.ok) return __auth.response;
  try {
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

    return NextResponse.json({
      summary,
      projects: (projectsRes.data ?? []).map((p) => ({
        id: p.id,
        title: p.title,
        slug: p.slug,
      })),
      migrationRequired,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error interno." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const __auth = await requireOwnerApiSession();
  if (!__auth.ok) return __auth.response;
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const supabase = getSupabaseServerClient();

    if (body.kind === "cost") {
      const amount = Number(body.amount_usd);
      if (!Number.isFinite(amount) || amount < 0) {
        return NextResponse.json(
          { error: "amount_usd debe ser un número >= 0." },
          { status: 400 }
        );
      }
      const { data, error } = await supabase
        .from("production_costs")
        .insert({
          project_id: typeof body.project_id === "string" && body.project_id ? body.project_id : null,
          category: typeof body.category === "string" ? body.category : "local_compute",
          provider: typeof body.provider === "string" ? body.provider : "local",
          amount_usd: amount,
          notes: typeof body.notes === "string" ? body.notes : null,
        })
        .select("*")
        .single();

      if (error && isMissingTableOrColumnError(error)) {
        return NextResponse.json(
          { error: "Aplica primero supabase/migrations/002_content_factory.sql." },
          { status: 503 }
        );
      }
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      return NextResponse.json(data, { status: 201 });
    }

    const projectId = typeof body.project_id === "string" ? body.project_id : "";
    const platform = typeof body.platform === "string" ? body.platform : "";
    if (!projectId || !platform) {
      return NextResponse.json(
        { error: "project_id y platform son obligatorios." },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("analytics_snapshots")
      .insert({
        project_id: projectId,
        platform,
        views: Math.max(0, Math.round(Number(body.views) || 0)),
        likes: Math.max(0, Math.round(Number(body.likes) || 0)),
        comments: Math.max(0, Math.round(Number(body.comments) || 0)),
        shares: Math.max(0, Math.round(Number(body.shares) || 0)),
        watch_time_seconds: Math.max(0, Math.round(Number(body.watch_time_seconds) || 0)),
        avg_retention_pct:
          body.avg_retention_pct !== undefined && body.avg_retention_pct !== "" && body.avg_retention_pct !== null
            ? Number(body.avg_retention_pct)
            : null,
        followers_gained: Math.round(Number(body.followers_gained) || 0),
        actual_revenue_usd:
          body.actual_revenue_usd !== undefined && body.actual_revenue_usd !== "" && body.actual_revenue_usd !== null
            ? Number(body.actual_revenue_usd)
            : null,
        estimated_revenue_usd:
          body.estimated_revenue_usd !== undefined && body.estimated_revenue_usd !== "" && body.estimated_revenue_usd !== null
            ? Number(body.estimated_revenue_usd)
            : null,
        source: body.source === "official_api" ? "official_api" : "manual_verified",
      })
      .select("*")
      .single();

    if (error && isMissingTableOrColumnError(error)) {
      return NextResponse.json(
        { error: "Aplica primero supabase/migrations/002_content_factory.sql." },
        { status: 503 }
      );
    }
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json(data, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error interno." },
      { status: 500 }
    );
  }
}
