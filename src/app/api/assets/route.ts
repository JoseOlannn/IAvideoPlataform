import { requireOwnerApiSession } from "@/lib/auth/session";
import { NextResponse } from "next/server";
import { loadAssetCatalog, searchAssetLibrary } from "@/lib/assets/assetLibrary.mjs";
import { architectAssetsForProject } from "@/lib/assets/assetArchitect.mjs";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const __auth = await requireOwnerApiSession();
  if (!__auth.ok) return __auth.response;
  try {
    const url = new URL(req.url);
    const type = url.searchParams.get("type") || undefined;
    const tag = url.searchParams.get("tag") || "";
    if (type || tag) {
      const matches = searchAssetLibrary({ type, tags: tag ? [tag] : [], topic: tag });
      return NextResponse.json({
        version: "asset-library-10.0",
        assets: matches.map((m: { entry: Record<string, unknown>; score: number }) => ({ ...m.entry, score: m.score })),
      });
    }
    return NextResponse.json(loadAssetCatalog());
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Error interno leyendo librería de assets." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const __auth = await requireOwnerApiSession();
  if (!__auth.ok) return __auth.response;
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const slug = typeof body.slug === "string" ? body.slug.trim() : "";
    const topic = typeof body.topic === "string" ? body.topic.trim() : "";
    if (!slug || !topic) {
      return NextResponse.json({ error: "slug y topic son obligatorios." }, { status: 400 });
    }
    const report = architectAssetsForProject({
      slug,
      topic,
      scriptText: typeof body.scriptText === "string" ? body.scriptText : "",
      genre: typeof body.genre === "string" ? body.genre : "historia",
      style: typeof body.style === "string" ? body.style : "cinematic",
      reuseAssets: (body.reuseAssets && typeof body.reuseAssets === "object" ? body.reuseAssets : {}) as Record<string, string>,
    });
    return NextResponse.json({
      slug: report.slug,
      reusedCount: report.reusedCount,
      createdCount: report.createdCount,
      assets: report.assets,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Error arquitectando assets." },
      { status: 500 }
    );
  }
}
