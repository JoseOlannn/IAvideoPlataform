import { requireOwnerApiSession } from "@/lib/auth/session";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { getProjectBundle, PROJECTS_PUBLIC_ROOT } from "@/lib/projects";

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
    const projectDir = path.resolve(PROJECTS_PUBLIC_ROOT, slug);
    const stateFile = path.join(projectDir, "pipeline_state.json");
    if (!fs.existsSync(stateFile)) {
      return NextResponse.json(
        { error: `No existe pipeline_state.json para '${slug}'.` },
        { status: 400 }
      );
    }

    const runnerPath = path.join(process.cwd(), "scripts", "pipeline_runner.mjs");
    const res = spawnSync(
      process.execPath,
      [runnerPath, "resume", "--slug", slug],
      {
        cwd: process.cwd(),
        shell: false,
        encoding: "utf8",
        windowsHide: true,
        timeout: 240_000,
      }
    );

    const refreshed = await getProjectBundle(id);
    if (res.status !== 0) {
      return NextResponse.json(
        {
          error: (res.stderr || res.stdout || "Error al reintentar etapa.").slice(-1200),
          pipelineState: refreshed?.pipelineState ?? null,
          qcReport: refreshed?.qcReport ?? null,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      pipelineState: refreshed?.pipelineState ?? null,
      qcReport: refreshed?.qcReport ?? null,
      publishingPackage: refreshed?.publishingPackage ?? null,
      output: res.stdout ? res.stdout.slice(-1200) : null,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error interno." },
      { status: 500 }
    );
  }
}
