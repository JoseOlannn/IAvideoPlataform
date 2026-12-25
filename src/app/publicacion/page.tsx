import { PublishingClient } from "@/components/PublishingClient";
import { getAllPlatformsReadiness } from "@/lib/publishing/platforms";
import { isMissingTableOrColumnError } from "@/lib/supabase/schemaCompat";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import type { PlatformAccountRecord, PublishingRecord } from "@/types/factory";

export const dynamic = "force-dynamic";

export default async function PublishingPage() {
  const platforms = getAllPlatformsReadiness();
  let accounts: PlatformAccountRecord[] = [];
  let records: PublishingRecord[] = [];
  let projects: {
    id: string;
    title: string;
    slug: string;
    status?: string;
    video_path?: string | null;
    thumbnail_path?: string | null;
  }[] = [];
  let migrationRequired = false;

  try {
    const supabase = getSupabaseServerClient();
    const [accRes, recRes, projRes] = await Promise.all([
      supabase
        .from("platform_accounts")
        .select(
          "id, platform, account_name, external_account_id, scopes, token_expires_at, status, created_at, updated_at"
        ),
      supabase
        .from("publishing_records")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase
        .from("projects")
        .select("id, title, slug, status, video_path, thumbnail_path")
        .order("updated_at", { ascending: false }),
    ]);

    migrationRequired =
      isMissingTableOrColumnError(accRes.error) ||
      isMissingTableOrColumnError(recRes.error);

    if (!accRes.error) accounts = (accRes.data ?? []) as PlatformAccountRecord[];
    if (!recRes.error) records = (recRes.data ?? []) as PublishingRecord[];
    if (!projRes.error) projects = projRes.data ?? [];
  } catch {
    migrationRequired = true;
  }

  return (
    <PublishingClient
      platforms={platforms}
      accounts={accounts}
      initialRecords={records}
      projects={projects}
      migrationRequired={migrationRequired}
    />
  );
}
