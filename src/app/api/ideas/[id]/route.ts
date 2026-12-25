import { requireOwnerApiSession } from "@/lib/auth/session";
import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";

function toSlug(input: string): string {
  const base = input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return base || `idea-${Date.now()}`;
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const __auth = await requireOwnerApiSession();
  if (!__auth.ok) return __auth.response;
  try {
    const { id } = await context.params;
    const body = (await req.json()) as Record<string, unknown>;
    const supabase = getSupabaseServerClient();

    if (body.action === "promote") {
      const { data: idea, error: ideaError } = await supabase
        .from("content_ideas")
        .select("*")
        .eq("id", id)
        .maybeSingle();

      if (ideaError) {
        return NextResponse.json({ error: ideaError.message }, { status: 500 });
      }
      if (!idea) {
        return NextResponse.json({ error: "Idea no encontrada." }, { status: 404 });
      }
      if (idea.promoted_project_id) {
        return NextResponse.json({
          projectId: idea.promoted_project_id,
          alreadyPromoted: true,
        });
      }

      const slug = `${toSlug(idea.title)}-${String(Date.now()).slice(-4)}`;
      const { data: project, error: projError } = await supabase
        .from("projects")
        .insert({
          slug,
          title: idea.title,
          topic: idea.topic,
          format: idea.format,
          status: "borrador",
          script_text: idea.hook ? `${idea.hook}\n\n` : "",
          metadata_json: {
            category: idea.category,
            aspect_ratio: idea.aspect_ratio,
            social_title: idea.title,
            voice: "es-MX-JorgeNeural",
          },
        })
        .select("*")
        .single();

      if (projError || !project) {
        return NextResponse.json(
          { error: projError?.message ?? "No se pudo crear el proyecto." },
          { status: 500 }
        );
      }

      await supabase
        .from("content_ideas")
        .update({ status: "in_production", promoted_project_id: project.id })
        .eq("id", id);

      return NextResponse.json({ project, ideaId: id }, { status: 201 });
    }

    const update: Record<string, unknown> = {};
    if (typeof body.status === "string") update.status = body.status;
    if (typeof body.notes === "string") update.notes = body.notes;
    if (Object.keys(update).length === 0) {
      return NextResponse.json(
        { error: "Sin campos válidos para actualizar." },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("content_ideas")
      .update(update)
      .eq("id", id)
      .select("*")
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    if (!data) {
      return NextResponse.json({ error: "Idea no encontrada." }, { status: 404 });
    }
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error interno." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const __auth = await requireOwnerApiSession();
  if (!__auth.ok) return __auth.response;
  try {
    const { id } = await context.params;
    const supabase = getSupabaseServerClient();
    const { error } = await supabase.from("content_ideas").delete().eq("id", id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ deleted: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error interno." },
      { status: 500 }
    );
  }
}
