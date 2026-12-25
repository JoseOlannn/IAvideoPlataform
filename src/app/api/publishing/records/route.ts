import { requireOwnerApiSession } from "@/lib/auth/session";
import { NextResponse } from "next/server";
import { isMissingTableOrColumnError } from "@/lib/supabase/schemaCompat";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const __auth = await requireOwnerApiSession();
  if (!__auth.ok) return __auth.response;
  try {
    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase
      .from("publishing_records")
      .select("*")
      .order("created_at", { ascending: false });

    if (error && isMissingTableOrColumnError(error)) {
      return NextResponse.json({ records: [], migrationRequired: true });
    }
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ records: data ?? [], migrationRequired: false });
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
    const projectId = typeof body.project_id === "string" ? body.project_id : "";
    const platform = typeof body.platform === "string" ? body.platform : "";
    const title = typeof body.title === "string" ? body.title.trim() : "";

    if (!projectId || !platform || !title) {
      return NextResponse.json(
        { error: "project_id, platform y title son obligatorios." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase
      .from("publishing_records")
      .insert({
        project_id: projectId,
        platform,
        title,
        description: typeof body.description === "string" ? body.description : "",
        hashtags: Array.isArray(body.hashtags) ? body.hashtags : [],
        thumbnail_path: typeof body.thumbnail_path === "string" ? body.thumbnail_path : null,
        captions_srt_path:
          typeof body.captions_srt_path === "string" ? body.captions_srt_path : null,
        scheduled_for: typeof body.scheduled_for === "string" && body.scheduled_for
          ? body.scheduled_for
          : null,
        status:
          typeof body.scheduled_for === "string" && body.scheduled_for
            ? "scheduled"
            : "pending_approval",
        user_authorized: Boolean(body.user_authorized ?? false),
      })
      .select("*")
      .single();

    if (error && isMissingTableOrColumnError(error)) {
      return NextResponse.json(
        {
          error: "Aplica primero supabase/migrations/002_content_factory.sql.",
          migrationRequired: true,
        },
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

export async function PATCH(req: Request) {
  const __auth = await requireOwnerApiSession();
  if (!__auth.ok) return __auth.response;
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const id = typeof body.id === "string" ? body.id : "";
    if (!id) {
      return NextResponse.json({ error: "id es obligatorio." }, { status: 400 });
    }

    const update: Record<string, unknown> = {};
    if (typeof body.user_authorized === "boolean") {
      update.user_authorized = body.user_authorized;
    }
    if (typeof body.scheduled_for === "string") {
      update.scheduled_for = body.scheduled_for || null;
    }
    if (typeof body.status === "string") {
      update.status = body.status;
    }

    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase
      .from("publishing_records")
      .update(update)
      .eq("id", id)
      .select("*")
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    if (!data) {
      return NextResponse.json({ error: "Registro no encontrado." }, { status: 404 });
    }
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error interno." },
      { status: 500 }
    );
  }
}
