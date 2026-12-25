import { requireOwnerApiSession } from "@/lib/auth/session";
import { NextResponse } from "next/server";
import { isMissingTableOrColumnError } from "@/lib/supabase/schemaCompat";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { scoreContentIdea } from "@/lib/strategy/core.mjs";
import type { ContentIdeaRecord } from "@/types/factory";

export const dynamic = "force-dynamic";

export async function GET() {
  const __auth = await requireOwnerApiSession();
  if (!__auth.ok) return __auth.response;
  try {
    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase
      .from("content_ideas")
      .select("*")
      .order("priority_score", { ascending: false })
      .order("created_at", { ascending: false });

    if (error) {
      if (isMissingTableOrColumnError(error)) {
        return NextResponse.json({ ideas: [], migrationRequired: true });
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({
      ideas: (data ?? []) as ContentIdeaRecord[],
      migrationRequired: false,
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
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const topic = typeof body.topic === "string" ? body.topic.trim() : "";

    if (!title || !topic) {
      return NextResponse.json(
        { error: "title y topic son obligatorios." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseServerClient();
    const [existingIdeasRes, existingProjectsRes] = await Promise.all([
      supabase.from("content_ideas").select("title, topic"),
      supabase.from("projects").select("title, topic"),
    ]);

    if (existingIdeasRes.error && isMissingTableOrColumnError(existingIdeasRes.error)) {
      return NextResponse.json(
        {
          error:
            "Aplica primero supabase/migrations/002_content_factory.sql en Supabase SQL Editor.",
          migrationRequired: true,
        },
        { status: 503 }
      );
    }

    const corpus: string[] = [
      ...(existingIdeasRes.data ?? []).map((r) => `${r.title} ${r.topic}`),
      ...(existingProjectsRes.data ?? []).map((r) => `${r.title} ${r.topic}`),
    ];

    const category = typeof body.category === "string" ? body.category : "educational_storytelling";
    const format = body.format === "long" ? "long" : "short";
    const aspect_ratio =
      body.aspect_ratio === "16:9" || body.aspect_ratio === "1:1"
        ? body.aspect_ratio
        : "9:16";
    const hook = typeof body.hook === "string" ? body.hook.trim() : "";
    const notes = typeof body.notes === "string" ? body.notes.trim() || null : null;

    const scoring = scoreContentIdea(
      {
        title,
        topic,
        category,
        format,
        hook,
        audience_interest: body.audience_interest ?? 72,
      },
      corpus
    );

    const { data, error } = await supabase
      .from("content_ideas")
      .insert({
        title,
        topic,
        category,
        format,
        aspect_ratio,
        hook,
        audience_interest: scoring.audience_interest,
        production_feasibility: scoring.production_feasibility,
        originality_score: scoring.originality_score,
        retention_potential: scoring.retention_potential,
        priority_score: scoring.priority_score,
        status: "backlog",
        notes,
      })
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { idea: data as ContentIdeaRecord, scoring },
      { status: 201 }
    );
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error interno." },
      { status: 500 }
    );
  }
}
