import { requireOwnerApiSession } from "@/lib/auth/session";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { getProjectBundle, PROJECTS_PUBLIC_ROOT } from "@/lib/projects";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import type { QualityControlReport } from "@/types/factory";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const __auth = await requireOwnerApiSession();
  if (!__auth.ok) return __auth.response;

  try {
    const { id } = await context.params;
    const bundle = await getProjectBundle(id);
    if (!bundle) {
      return NextResponse.json(
        { error: "Proyecto no encontrado." },
        { status: 404 }
      );
    }

    const slug = bundle.project.slug;
    const aspectRatio =
      bundle.project.aspect_ratio ||
      (bundle.project.metadata_json?.aspect_ratio as string | undefined) ||
      "9:16";
    const projectDir = path.resolve(PROJECTS_PUBLIC_ROOT, slug);
    const reportPath = path.join(projectDir, "qc_report.json");
    const scenesPath = path.join(projectDir, "scenes.json");

    fs.mkdirSync(projectDir, { recursive: true });
    if (!fs.existsSync(scenesPath) && bundle.scenes.length > 0) {
      fs.writeFileSync(scenesPath, JSON.stringify(bundle.scenes, null, 2), "utf8");
    }

    const res = spawnSync(
      "python",
      ["scripts/qc_video.py", "--slug", slug, "--aspect-ratio", aspectRatio],
      {
        cwd: process.cwd(),
        shell: false,
        encoding: "utf8",
        windowsHide: true,
        timeout: 180_000,
      }
    );

    if (res.status !== 0 && res.status !== 2) {
      return NextResponse.json(
        { error: res.stderr || res.stdout || "qc_video.py falló." },
        { status: 500 }
      );
    }

    const qcReport = fs.existsSync(reportPath)
      ? (JSON.parse(fs.readFileSync(reportPath, "utf8")) as QualityControlReport)
      : null;

    if (!qcReport) {
      return NextResponse.json(
        { error: "No se generó qc_report.json." },
        { status: 500 }
      );
    }

    const supabase = getSupabaseServerClient();
    await supabase
      .from("projects")
      .update({
        qc_status: qcReport.passed ? "passed" : "failed",
        qc_report_json: qcReport as unknown as Record<string, unknown>,
      })
      .eq("id", id);

    return NextResponse.json({
      qcReport,
      contactSheetPath: qcReport.visual?.contactSheetPath ?? null,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error interno." },
      { status: 500 }
    );
  }
}
