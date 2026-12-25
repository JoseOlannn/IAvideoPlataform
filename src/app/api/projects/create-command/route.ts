import { requireOwnerApiSession } from "@/lib/auth/session";
import { NextResponse } from "next/server";
import {
  appendConfigVersion,
  resolveVideoCommand,
} from "@/lib/command-center/core.mjs";
import { buildCreativeBrief } from "@/lib/creative/brief.mjs";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const __auth = await requireOwnerApiSession();
  if (!__auth.ok) return __auth.response;

  try {
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const config = resolveVideoCommand({
      naturalPrompt: typeof body.naturalPrompt === "string" ? body.naturalPrompt : undefined,
      topic: typeof body.topic === "string" ? body.topic : undefined,
      title: typeof body.title === "string" ? body.title : undefined,
      slug: typeof body.slug === "string" ? body.slug : undefined,
      contentType: typeof body.contentType === "string" ? body.contentType : "auto",
      duration: body.duration,
      visualStyle: typeof body.visualStyle === "string" ? body.visualStyle : undefined,
      aspectRatio: typeof body.aspectRatio === "string" ? body.aspectRatio : undefined,
      customWidth: body.customWidth,
      customHeight: body.customHeight,
      distribution: typeof body.distribution === "string" ? body.distribution : undefined,
      language: typeof body.language === "string" ? body.language : "es-MX",
      voices: Array.isArray(body.voices) ? body.voices : undefined,
      subtitleStyle: typeof body.subtitleStyle === "string" ? body.subtitleStyle : undefined,
      generateThumbnails: body.generateThumbnails !== false,
      exportQualityCrf: body.exportQualityCrf ? Number(body.exportQualityCrf) : 24,
    });

    if (body.previewOnly) {
      return NextResponse.json({ ok: true, config });
    }

    const supabase = getSupabaseServerClient();
    const slug = String(config.slug);

    const { data: existing } = await supabase
      .from("projects")
      .select("id, metadata_json")
      .eq("slug", slug)
      .maybeSingle();

    const prevMeta = (existing?.metadata_json || {}) as Record<string, unknown>;
    const brief = buildCreativeBrief({
      slug,
      title: String(config.title),
      topic: String(config.topic),
      format: String(config.format),
      category: String(config.category),
      targetDurationSec: Number((config.plan as { targetDurationSec?: number })?.targetDurationSec || 75),
    });

    const nextMeta = appendConfigVersion(
      { ...prevMeta, creative_brief: brief },
      config,
      existing ? "command_center_update" : "command_center_create"
    );

    const payload = {
      slug,
      title: String(config.title),
      topic: String(config.topic),
      format: config.format === "long" ? "long" : "short",
      status: "borrador",
      metadata_json: nextMeta,
      updated_at: new Date().toISOString(),
    };

    const { data: saved, error } = existing
      ? await supabase
          .from("projects")
          .update(payload)
          .eq("id", existing.id)
          .select("*")
          .single()
      : await supabase.from("projects").insert(payload).select("*").single();

    if (error || !saved) {
      throw new Error(error?.message ?? "No se pudo guardar el proyecto.");
    }

    return NextResponse.json({
      ok: true,
      project: saved,
      config: nextMeta.video_config,
      localCommand: `node scripts/create_video_command.mjs --slug ${slug} --topic "${String(config.topic).replace(/"/g, "")}" --type ${config.contentType} --duration ${(config.plan as { targetDurationSec?: number })?.targetDurationSec || 75}s --style ${config.visualStyle} --aspect ${config.aspectRatio}`,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Error creando comando de video." },
      { status: 400 }
    );
  }
}
