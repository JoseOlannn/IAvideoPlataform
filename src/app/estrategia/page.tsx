import { StrategyClient } from "@/components/StrategyClient";
import { isMissingTableOrColumnError } from "@/lib/supabase/schemaCompat";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import type { ContentIdeaRecord } from "@/types/factory";

export const dynamic = "force-dynamic";

export default async function StrategyPage() {
  let ideas: ContentIdeaRecord[] = [];
  let migrationRequired = false;

  try {
    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase
      .from("content_ideas")
      .select("*")
      .order("priority_score", { ascending: false })
      .order("created_at", { ascending: false });

    if (error && isMissingTableOrColumnError(error)) {
      migrationRequired = true;
    } else if (!error) {
      ideas = (data ?? []) as ContentIdeaRecord[];
    }
  } catch {
    migrationRequired = true;
  }

  return (
    <StrategyClient
      initialIdeas={ideas}
      migrationRequired={migrationRequired}
    />
  );
}
