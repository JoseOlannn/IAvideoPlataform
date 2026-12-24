import fs from "node:fs";
import path from "node:path";
import { getSupabaseServerClient } from "./server";

export const DEFAULT_STORAGE_BUCKET =
  process.env.SUPABASE_STORAGE_BUCKET || "iavideo-assets";

export function isSupabaseStorageConfigured(): boolean {
  return Boolean(process.env.SUPABASE_STORAGE_BUCKET?.trim());
}

export async function uploadProjectAssetToStorage(params: {
  slug: string;
  localFilePath: string;
  objectName: string;
  contentType: string;
}): Promise<{ bucket: string; path: string }> {
  const supabase = getSupabaseServerClient();
  const bucket = DEFAULT_STORAGE_BUCKET;
  const resolved = path.resolve(params.localFilePath);
  if (!fs.existsSync(resolved)) {
    throw new Error(`No existe el archivo local: ${resolved}`);
  }

  const buffer = fs.readFileSync(resolved);
  const storagePath = `proyectos/${params.slug}/${params.objectName}`;

  const { error } = await supabase.storage
    .from(bucket)
    .upload(storagePath, buffer, {
      contentType: params.contentType,
      upsert: true,
    });

  if (error) {
    throw new Error(error.message);
  }

  return { bucket, path: storagePath };
}

export async function createSignedAssetUrl(
  storagePath: string,
  expiresInSeconds = 3600
): Promise<string> {
  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase.storage
    .from(DEFAULT_STORAGE_BUCKET)
    .createSignedUrl(storagePath, expiresInSeconds);

  if (error || !data?.signedUrl) {
    throw new Error(error?.message ?? "No se pudo firmar la URL del activo.");
  }

  return data.signedUrl;
}
