import { requireOwnerApiSession } from "@/lib/auth/session";
import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { getProjectBundle, PROJECTS_PUBLIC_ROOT } from "@/lib/projects";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import type { ThumbnailStudioState } from "@/types/video";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BUCKET = "iavideo-media";

/**
 * Sincroniza ÚNICAMENTE la portada activa y sus variantes PNG a Supabase Storage,
 * sin re-codificar ni duplicar final.mp4.
 */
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
      return NextResponse.json({ error: "Proyecto no encontrado." }, { status: 404 });
    }

    const slug = bundle.project.slug;
    const projectDir = path.resolve(PROJECTS_PUBLIC_ROOT, slug);
    const thumbsDir = path.join(projectDir, "thumbnails");
    const rootThumb = path.join(projectDir, "thumbnail.png");

    if (!fs.existsSync(thumbsDir) && !fs.existsSync(rootThumb)) {
      return NextResponse.json(
        { error: "No hay portadas locales para sincronizar. Renderiza primero en tu PC." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseServerClient();
    const { data: bucket } = await supabase.storage.getBucket(BUCKET);
    if (!bucket) {
      await supabase.storage.createBucket(BUCKET, { public: true });
    }

    const meta = (bundle.project.metadata_json || {}) as Record<string, unknown>;
    const manifestPath = path.join(thumbsDir, "thumbnails.json");
    const state: ThumbnailStudioState | null = fs.existsSync(manifestPath)
      ? (JSON.parse(fs.readFileSync(manifestPath, "utf8")) as ThumbnailStudioState)
      : (meta.thumbnails as ThumbnailStudioState | null) || null;

    let uploadedCount = 0;
    let mainPublicUrl: string | null = bundle.project.thumbnail_path || null;

    if (fs.existsSync(rootThumb)) {
      const storagePath = `proyectos/${slug}/thumbnail.png`;
      const buf = fs.readFileSync(rootThumb);
      const { error } = await supabase.storage
        .from(BUCKET)
        .upload(storagePath, buf, { contentType: "image/png", upsert: true });
      if (error) throw new Error(error.message);
      mainPublicUrl = supabase.storage.from(BUCKET).getPublicUrl(storagePath).data.publicUrl;
      uploadedCount += 1;
    }

    if (state && Array.isArray(state.variants)) {
      for (const variant of state.variants) {
        const localPng = path.join(thumbsDir, `${variant.id}.png`);
        if (!fs.existsSync(localPng)) continue;
        const storagePath = `proyectos/${slug}/thumbnails/${variant.id}.png`;
        const buf = fs.readFileSync(localPng);
        const { error } = await supabase.storage
          .from(BUCKET)
          .upload(storagePath, buf, { contentType: "image/png", upsert: true });
        if (error) throw new Error(error.message);
        variant.cloudUrl = supabase.storage.from(BUCKET).getPublicUrl(storagePath).data.publicUrl;
        variant.status = "synced";
        uploadedCount += 1;
        if (variant.id === (state.lockedFavoriteId || state.activeVariantId) && !mainPublicUrl) {
          mainPublicUrl = variant.cloudUrl;
        }
      }
      state.updatedAt = new Date().toISOString();
      if (fs.existsSync(thumbsDir)) {
        fs.writeFileSync(manifestPath, JSON.stringify(state, null, 2), "utf8");
      }
    }

    const { error: dbErr } = await supabase
      .from("projects")
      .update({
        thumbnail_path: mainPublicUrl,
        metadata_json: state ? { ...meta, thumbnails: state } : meta,
        updated_at: new Date().toISOString(),
      })
      .eq("id", bundle.project.id);
    if (dbErr) throw new Error(dbErr.message);

    return NextResponse.json({
      ok: true,
      uploadedCount,
      thumbnailUrl: mainPublicUrl,
      state,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Error sincronizando portadas." },
      { status: 500 }
    );
  }
}
