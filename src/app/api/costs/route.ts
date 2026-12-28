import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { requireOwnerApiSession } from "@/lib/auth/session";
import { getProviderCatalog } from "@/lib/providers/registry.mjs";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type CostRow = {
  slug: string;
  stage: string;
  provider: string;
  totalUsd: number;
  cacheHit: boolean;
};

type QcTelemetryRow = {
  slug: string;
  videoScore: number | null;
  audioScore: number | null;
  animationScore: number | null;
  realAnimationScore: number | null;
  zoomOnlySuspected: boolean | null;
  pHashDuplicates: number | null;
  costUsd: number;
};

export async function GET() {
  const __auth = await requireOwnerApiSession();
  if (!__auth.ok) return __auth.response;

  try {
    const rows: CostRow[] = [];
    const byProjectMap = new Map<string, number>();
    const byProviderMap = new Map<string, { events: number; cacheHits: number; totalUsd: number }>();
    const qcTelemetry: QcTelemetryRow[] = [];

    // 1. Leer costos remotos de Supabase (si la migración 005 ya está aplicada)
    try {
      const supabase = getSupabaseServerClient();
      const { data, error } = await supabase
        .from("production_costs")
        .select("slug, stage, provider, total_usd, cache_hit")
        .limit(500);
      if (!error && Array.isArray(data)) {
        for (const r of data) {
          rows.push({
            slug: String(r.slug || "unknown"),
            stage: String(r.stage || "unknown"),
            provider: String(r.provider || "local"),
            totalUsd: Number(r.total_usd || 0),
            cacheHit: Boolean(r.cache_hit),
          });
        }
      }
    } catch {
      // Silencioso si no hay tabla/credenciales en local
    }

    // 2. Complementar con ledgers y reportes QC locales (public/proyectos/*/production_costs.json)
    const projectsRoot = path.join(process.cwd(), "public", "proyectos");
    if (fs.existsSync(projectsRoot)) {
      const seenSlugs = new Set(rows.map((r) => r.slug));
      for (const entry of fs.readdirSync(projectsRoot, { withFileTypes: true })) {
        if (!entry.isDirectory()) continue;
        const slug = entry.name;
        const dir = path.join(projectsRoot, slug);
        const costsFile = path.join(dir, "production_costs.json");
        let projCost = 0;

        if (fs.existsSync(costsFile)) {
          try {
            const parsed = JSON.parse(fs.readFileSync(costsFile, "utf8"));
            projCost = Number(parsed.totalUsd || 0);
            if (!seenSlugs.has(slug) && Array.isArray(parsed.entries)) {
              for (const e of parsed.entries) {
                rows.push({
                  slug,
                  stage: String(e.stage || "unknown"),
                  provider: String(e.provider || "local"),
                  totalUsd: Number(e.totalUsd || 0),
                  cacheHit: Boolean(e.cacheHit),
                });
              }
            }
          } catch {
            // ignorar JSON corrupto
          }
        }

        const masterPath = path.join(dir, "qc_master_report.json");
        if (fs.existsSync(masterPath)) {
          try {
            const m = JSON.parse(fs.readFileSync(masterPath, "utf8"));
            qcTelemetry.push({
              slug,
              videoScore: typeof m.videoScore === "number" ? m.videoScore : null,
              audioScore: typeof m.audioScore === "number" ? m.audioScore : null,
              animationScore: typeof m.animationScore === "number" ? m.animationScore : null,
              realAnimationScore: typeof m.realAnimationScore === "number" ? m.realAnimationScore : null,
              zoomOnlySuspected: typeof m.zoomOnlySuspected === "boolean" ? m.zoomOnlySuspected : null,
              pHashDuplicates: typeof m.pHashDuplicates === "number" ? m.pHashDuplicates : null,
              costUsd: Number(projCost.toFixed(6)),
            });
          } catch {
            // ignorar JSON corrupto
          }
        }
      }
    }

    let totalUsd = 0;
    let cacheHits = 0;
    for (const r of rows) {
      totalUsd += r.totalUsd;
      if (r.cacheHit) cacheHits += 1;
      byProjectMap.set(r.slug, Number(((byProjectMap.get(r.slug) ?? 0) + r.totalUsd).toFixed(6)));
      const pStat = byProviderMap.get(r.provider) ?? { events: 0, cacheHits: 0, totalUsd: 0 };
      pStat.events += 1;
      if (r.cacheHit) pStat.cacheHits += 1;
      pStat.totalUsd = Number((pStat.totalUsd + r.totalUsd).toFixed(6));
      byProviderMap.set(r.provider, pStat);
    }

    return NextResponse.json({
      totalUsd: Number(totalUsd.toFixed(6)),
      totalEvents: rows.length,
      cacheHits,
      cacheHitRatePct: rows.length > 0 ? Math.round((cacheHits / rows.length) * 100) : 0,
      byProvider: Array.from(byProviderMap.entries()).map(([provider, stats]) => ({
        provider,
        ...stats,
      })),
      byProject: Array.from(byProjectMap.entries()).map(([slug, costUsd]) => ({
        slug,
        costUsd,
      })),
      qcTelemetry,
      providerCatalog: getProviderCatalog(),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Error cargando telemetría de costos." },
      { status: 500 }
    );
  }
}
