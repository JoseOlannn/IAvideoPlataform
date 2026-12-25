import { requireOwnerApiSession } from "@/lib/auth/session";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { getProjectBundle, PROJECTS_PUBLIC_ROOT } from "@/lib/projects";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const __auth = await requireOwnerApiSession();
  if (!__auth.ok) return __auth.response;

  try {
    const { id } = await context.params;
    const body = (await req.json().catch(() => ({}))) as { crf?: number };
    const rawCrf = Number(body.crf);
    const crf = Number.isFinite(rawCrf)
      ? Math.max(22, Math.min(29, Math.round(rawCrf)))
      : 25;

    const bundle = await getProjectBundle(id);
    if (!bundle) {
      return NextResponse.json(
        { error: "Proyecto no encontrado." },
        { status: 404 }
      );
    }

    const slug = bundle.project.slug;
    const projectDir = path.resolve(PROJECTS_PUBLIC_ROOT, slug);
    const mp4Path = path.join(projectDir, "final.mp4");

    if (!fs.existsSync(mp4Path) || fs.statSync(mp4Path).size === 0) {
      return NextResponse.json(
        {
          error: `No existe final.mp4 local para '${slug}'. Ejecuta esta acción desde tu entorno local (localhost:3000) después de renderizar el video.`,
        },
        { status: 400 }
      );
    }

    const res = spawnSync(
      process.execPath,
      ["scripts/sync_media.mjs", "--slug", slug, "--crf", String(crf)],
      {
        cwd: process.cwd(),
        shell: false,
        encoding: "utf8",
        windowsHide: true,
        timeout: 300_000,
      }
    );

    if (res.status !== 0) {
      return NextResponse.json(
        { error: res.stderr || res.stdout || "sync_media.mjs falló." },
        { status: 500 }
      );
    }

    let sync: Record<string, unknown> | null = null;
    try {
      sync = JSON.parse((res.stdout || "").trim()) as Record<string, unknown>;
    } catch {
      sync = null;
    }

    const supabase = getSupabaseServerClient();
    await supabase
      .from("projects")
      .update({
        status: "renderizado",
        updated_at: new Date().toISOString(),
      })
      .eq("id", id);

    const { data: updatedProject } = await supabase
      .from("projects")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    return NextResponse.json({
      sync,
      project: updatedProject ?? bundle.project,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error interno." },
      { status: 500 }
    );
  }
}
