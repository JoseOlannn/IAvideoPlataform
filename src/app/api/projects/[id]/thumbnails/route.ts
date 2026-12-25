import { requireOwnerApiSession } from "@/lib/auth/session";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { getProjectBundle, PROJECTS_PUBLIC_ROOT } from "@/lib/projects";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import {
  applyThumbnailSelection,
  proposeThumbnailVariants,
} from "@/lib/thumbnails/core.mjs";
import type { ThumbnailStudioState, ThumbnailVariant } from "@/types/video";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

function loadState(slug: string, metadataJson: Record<string, unknown>): ThumbnailStudioState | null {
  const fromMeta = metadataJson?.thumbnails as ThumbnailStudioState | undefined;
  if (fromMeta && Array.isArray(fromMeta.variants) && fromMeta.variants.length > 0) {
    return fromMeta;
  }
  const manifestPath = path.resolve(PROJECTS_PUBLIC_ROOT, slug, "thumbnails", "thumbnails.json");
  if (fs.existsSync(manifestPath)) {
    try {
      return JSON.parse(fs.readFileSync(manifestPath, "utf8")) as ThumbnailStudioState;
    } catch {
      return null;
    }
  }
  return null;
}

async function persistState(
  projectId: string,
  slug: string,
  currentMeta: Record<string, unknown>,
  state: ThumbnailStudioState,
  thumbnailPath?: string | null
) {
  const supabase = getSupabaseServerClient();
  const nextMeta = { ...currentMeta, thumbnails: state };
  const updatePayload: Record<string, unknown> = {
    metadata_json: nextMeta,
    updated_at: new Date().toISOString(),
  };
  if (thumbnailPath !== undefined) {
    updatePayload.thumbnail_path = thumbnailPath;
  }
  const { error } = await supabase
    .from("projects")
    .update(updatePayload)
    .eq("id", projectId);
  if (error) throw new Error(error.message);

  // Guardar manifest local si existe la carpeta local del proyecto
  const thumbsDir = path.resolve(PROJECTS_PUBLIC_ROOT, slug, "thumbnails");
  if (fs.existsSync(path.resolve(PROJECTS_PUBLIC_ROOT, slug))) {
    fs.mkdirSync(thumbsDir, { recursive: true });
    fs.writeFileSync(path.join(thumbsDir, "thumbnails.json"), JSON.stringify(state, null, 2), "utf8");
  }
}

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const __auth = await requireOwnerApiSession();
  if (!__auth.ok) return __auth.response;

  const { id } = await context.params;
  const bundle = await getProjectBundle(id);
  if (!bundle) {
    return NextResponse.json({ error: "Proyecto no encontrado." }, { status: 404 });
  }

  let state = loadState(bundle.project.slug, bundle.project.metadata_json || {});
  if (!state) {
    state = proposeThumbnailVariants({
      slug: bundle.project.slug,
      title: bundle.project.title,
      topic: bundle.project.topic,
      scenes: bundle.scenes,
      category: bundle.project.category || (bundle.project.metadata_json?.category as string) || "science",
      format:
        bundle.project.aspect_ratio === "16:9"
          ? "1280x720"
          : bundle.project.aspect_ratio === "1:1"
            ? "1080x1080"
            : "1080x1920",
    }) as ThumbnailStudioState;
  }

  return NextResponse.json({ ok: true, state });
}

export async function POST(
  req: Request,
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
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const action = String(body.action || "generate");
    const slug = bundle.project.slug;
    const currentMeta = (bundle.project.metadata_json || {}) as Record<string, unknown>;
    let state =
      loadState(slug, currentMeta) ||
      (proposeThumbnailVariants({
        slug,
        title: bundle.project.title,
        topic: bundle.project.topic,
        scenes: bundle.scenes,
        category: bundle.project.category || "science",
        format: "1080x1920",
      }) as ThumbnailStudioState);

    if (action === "generate") {
      if (state.lockedFavoriteId && !body.confirmOverwrite) {
        return NextResponse.json(
          {
            requiresConfirmation: true,
            error: "Hay una portada favorita fijada. Confirma para regenerar nuevas propuestas.",
          },
          { status: 409 }
        );
      }
      const nextFormat = String(body.format || "1080x1920");
      state = proposeThumbnailVariants({
        slug,
        title: bundle.project.title,
        topic: bundle.project.topic,
        scenes: bundle.scenes,
        category: String(body.category || bundle.project.category || "science"),
        format: nextFormat,
      }) as ThumbnailStudioState;
      await persistState(bundle.project.id, slug, currentMeta, state);
      return NextResponse.json({ ok: true, state });
    }

    if (action === "duplicate") {
      const sourceId = String(body.variantId || state.activeVariantId || "");
      const source = state.variants.find((v) => v.id === sourceId);
      if (!source) {
        return NextResponse.json({ error: "Variante origen no encontrada." }, { status: 404 });
      }
      const newId = `var-${Date.now().toString(36)}`;
      const copy: ThumbnailVariant = {
        ...source,
        id: newId,
        label: `${source.label} (copia)`,
        isFavorite: false,
        status: "draft",
        cloudUrl: null,
        imagePath: `/proyectos/${slug}/thumbnails/${newId}.png`,
        createdAt: new Date().toISOString(),
      };
      state = {
        ...state,
        activeVariantId: newId,
        variants: [...state.variants, copy],
        history: [
          ...(state.history || []).slice(-19),
          { at: new Date().toISOString(), action: "duplicated", variantId: newId, note: `Copia de ${source.id}` },
        ],
        updatedAt: new Date().toISOString(),
      };
      await persistState(bundle.project.id, slug, currentMeta, state);
      return NextResponse.json({ ok: true, state, variant: copy });
    }

    if (action === "upload") {
      const dataUrl = String(body.dataUrl || "");
      const match = dataUrl.match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/);
      if (!match) {
        return NextResponse.json(
          { error: "Formato inválido. Sube una imagen PNG, JPEG o WEBP." },
          { status: 400 }
        );
      }
      const buffer = Buffer.from(match[2], "base64");
      if (buffer.byteLength > MAX_UPLOAD_BYTES) {
        return NextResponse.json(
          { error: "La imagen excede el límite de 4 MB." },
          { status: 400 }
        );
      }
      const ext = match[1] === "image/jpeg" ? "jpg" : match[1] === "image/webp" ? "webp" : "png";
      const targetId = String(body.variantId || state.activeVariantId || "var-1");
      const thumbsDir = path.resolve(PROJECTS_PUBLIC_ROOT, slug, "thumbnails");
      fs.mkdirSync(thumbsDir, { recursive: true });
      const uploadName = `${targetId}-custom.${ext}`;
      fs.writeFileSync(path.join(thumbsDir, uploadName), buffer);
      const localUrl = `/proyectos/${slug}/thumbnails/${uploadName}`;
      state = {
        ...state,
        variants: state.variants.map((v) =>
          v.id === targetId
            ? { ...v, customImageUrl: localUrl, status: "draft" }
            : v
        ),
        history: [
          ...(state.history || []).slice(-19),
          { at: new Date().toISOString(), action: "upload", variantId: targetId, note: uploadName },
        ],
        updatedAt: new Date().toISOString(),
      };
      await persistState(bundle.project.id, slug, currentMeta, state);
      return NextResponse.json({ ok: true, state, localUrl });
    }

    if (action === "render") {
      const targetId = String(body.variantId || state.activeVariantId || "");
      const projectDir = path.resolve(PROJECTS_PUBLIC_ROOT, slug);
      if (!fs.existsSync(projectDir)) {
        return NextResponse.json(
          {
            error:
              "El render local de portadas requiere ejecutar la plataforma en tu PC (localhost:3000).",
          },
          { status: 400 }
        );
      }
      const args = ["scripts/generate_thumbnails.mjs", "--slug", slug];
      if (targetId) args.push("--only-id", targetId);
      if (body.confirmOverwrite) args.push("--force");

      await persistState(bundle.project.id, slug, currentMeta, state);
      const res = spawnSync(process.execPath, args, {
        cwd: process.cwd(),
        shell: false,
        encoding: "utf8",
        windowsHide: true,
        timeout: 240_000,
      });
      if (res.status !== 0) {
        return NextResponse.json(
          { error: (res.stderr || res.stdout || "Error renderizando portada.").slice(-500) },
          { status: 500 }
        );
      }
      const manifestPath = path.join(projectDir, "thumbnails", "thumbnails.json");
      const updatedState = fs.existsSync(manifestPath)
        ? (JSON.parse(fs.readFileSync(manifestPath, "utf8")) as ThumbnailStudioState)
        : state;
      await persistState(
        bundle.project.id,
        slug,
        currentMeta,
        updatedState,
        `/proyectos/${slug}/thumbnail.png`
      );
      return NextResponse.json({ ok: true, state: updatedState });
    }

    return NextResponse.json({ error: `Acción no soportada: ${action}` }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Error en Thumbnail Studio." },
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
    const bundle = await getProjectBundle(id);
    if (!bundle) {
      return NextResponse.json({ error: "Proyecto no encontrado." }, { status: 404 });
    }
    const body = (await req.json().catch(() => ({}))) as {
      variantId?: string;
      patch?: Partial<ThumbnailVariant>;
      setFavorite?: boolean;
      confirmOverwrite?: boolean;
    };
    const slug = bundle.project.slug;
    const currentMeta = (bundle.project.metadata_json || {}) as Record<string, unknown>;
    let state = loadState(slug, currentMeta);
    if (!state) {
      state = proposeThumbnailVariants({
        slug,
        title: bundle.project.title,
        topic: bundle.project.topic,
        scenes: bundle.scenes,
        category: bundle.project.category || "science",
        format: "1080x1920",
      }) as ThumbnailStudioState;
    }

    const variantId = String(body.variantId || state.activeVariantId || "");
    if (!state.variants.some((v) => v.id === variantId)) {
      return NextResponse.json({ error: "Variante no encontrada." }, { status: 404 });
    }

    if (body.patch) {
      const allowed: Partial<ThumbnailVariant> = {};
      const keys: (keyof ThumbnailVariant)[] = [
        "label",
        "style",
        "format",
        "layout",
        "headline",
        "kicker",
        "accentColor",
        "textColor",
        "shadowStrength",
        "textX",
        "textY",
        "textScale",
        "sceneIndex",
        "backgroundId",
        "showCharacter",
        "showLogo",
        "brief",
        "customImageUrl",
      ];
      for (const k of keys) {
        if (k in body.patch) {
          (allowed as Record<string, unknown>)[k] = body.patch[k];
        }
      }
      state = {
        ...state,
        activeVariantId: variantId,
        variants: state.variants.map((v) =>
          v.id === variantId ? { ...v, ...allowed, status: "draft" } : v
        ),
        history: [
          ...(state.history || []).slice(-19),
          { at: new Date().toISOString(), action: "edited", variantId, note: "Edición en vivo" },
        ],
        updatedAt: new Date().toISOString(),
      };
    }

    if (body.setFavorite) {
      const sel = applyThumbnailSelection(state, variantId, {
        confirmOverwrite: Boolean(body.confirmOverwrite),
      });
      if (!sel.ok && sel.requiresConfirmation) {
        return NextResponse.json(
          { requiresConfirmation: true, error: sel.message },
          { status: 409 }
        );
      }
      state = sel.state as ThumbnailStudioState;
    }

    await persistState(bundle.project.id, slug, currentMeta, state);
    return NextResponse.json({ ok: true, state });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Error guardando portada." },
      { status: 500 }
    );
  }
}
