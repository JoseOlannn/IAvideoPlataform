import { NextResponse } from "next/server";
import { getProjectBundle } from "@/lib/projects";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import type { ProjectStatus } from "@/types/video";

const VALID_STATUSES = new Set<ProjectStatus>([
  "borrador",
  "en_revision",
  "correccion",
  "aprobado",
  "renderizado",
]);

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const bundle = await getProjectBundle(id);
    if (!bundle) {
      return NextResponse.json(
        { error: "Proyecto no encontrado." },
        { status: 404 }
      );
    }
    return NextResponse.json(bundle);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error interno." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = (await req.json()) as Record<string, unknown>;
    const update: Record<string, unknown> = {};

    if (body.status !== undefined) {
      if (
        typeof body.status !== "string" ||
        !VALID_STATUSES.has(body.status as ProjectStatus)
      ) {
        return NextResponse.json(
          { error: "Estado inválido." },
          { status: 400 }
        );
      }
      update.status = body.status;
    }

    if (body.script_text !== undefined) {
      if (typeof body.script_text !== "string") {
        return NextResponse.json(
          { error: "script_text debe ser texto." },
          { status: 400 }
        );
      }
      update.script_text = body.script_text;
    }

    if (body.title !== undefined) {
      if (typeof body.title !== "string" || !body.title.trim()) {
        return NextResponse.json(
          { error: "title no puede estar vacío." },
          { status: 400 }
        );
      }
      update.title = body.title.trim();
    }

    if (body.metadata_json !== undefined) {
      if (
        typeof body.metadata_json !== "object" ||
        body.metadata_json === null ||
        Array.isArray(body.metadata_json)
      ) {
        return NextResponse.json(
          { error: "metadata_json debe ser un objeto JSON." },
          { status: 400 }
        );
      }
      update.metadata_json = body.metadata_json;
    }

    if (Object.keys(update).length === 0) {
      return NextResponse.json(
        { error: "No se enviaron campos válidos para actualizar." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase
      .from("projects")
      .update(update)
      .eq("id", id)
      .select("*")
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    if (!data) {
      return NextResponse.json(
        { error: "Proyecto no encontrado." },
        { status: 404 }
      );
    }

    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error interno." },
      { status: 500 }
    );
  }
}
