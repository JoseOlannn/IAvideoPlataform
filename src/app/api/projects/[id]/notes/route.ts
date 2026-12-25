import { requireOwnerApiSession } from "@/lib/auth/session";
import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const __auth = await requireOwnerApiSession();
  if (!__auth.ok) return __auth.response;
  try {
    const { id } = await context.params;
    const body = (await req.json()) as Record<string, unknown>;
    const note = typeof body.note === "string" ? body.note.trim() : "";

    if (!note) {
      return NextResponse.json(
        { error: "La nota no puede estar vacía." },
        { status: 400 }
      );
    }

    let sceneOrder: number | null = null;
    if (body.scene_order !== undefined && body.scene_order !== null && body.scene_order !== "") {
      const parsed = Number(body.scene_order);
      if (!Number.isInteger(parsed) || parsed < 0) {
        return NextResponse.json(
          { error: "scene_order debe ser un entero >= 0." },
          { status: 400 }
        );
      }
      sceneOrder = parsed;
    }

    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase
      .from("review_notes")
      .insert({
        project_id: id,
        scene_order: sceneOrder,
        note,
        resolved: false,
      })
      .select("*")
      .single();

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

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const __auth = await requireOwnerApiSession();
  if (!__auth.ok) return __auth.response;
  try {
    const { id } = await context.params;
    const body = (await req.json()) as Record<string, unknown>;
    const noteId = typeof body.noteId === "string" ? body.noteId : "";

    if (!noteId || typeof body.resolved !== "boolean") {
      return NextResponse.json(
        { error: "Debes enviar noteId y resolved (boolean)." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase
      .from("review_notes")
      .update({ resolved: body.resolved })
      .eq("id", noteId)
      .eq("project_id", id)
      .select("*")
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    if (!data) {
      return NextResponse.json(
        { error: "Nota no encontrada." },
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
