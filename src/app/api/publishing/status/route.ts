import { requireOwnerApiSession } from "@/lib/auth/session";
import { NextResponse } from "next/server";
import { getAllPlatformsReadiness } from "@/lib/publishing/platforms";
import { isMissingTableOrColumnError } from "@/lib/supabase/schemaCompat";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const __auth = await requireOwnerApiSession();
  if (!__auth.ok) return __auth.response;
  try {
    const platforms = getAllPlatformsReadiness();
    const supabase = getSupabaseServerClient();
    const { data: accounts, error } = await supabase
      .from("platform_accounts")
      .select("id, platform, account_name, external_account_id, scopes, token_expires_at, status, created_at, updated_at")
      .order("created_at", { ascending: false });

    if (error && isMissingTableOrColumnError(error)) {
      return NextResponse.json({
        platforms,
        accounts: [],
        migrationRequired: true,
      });
    }
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      platforms,
      accounts: accounts ?? [],
      migrationRequired: false,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error interno." },
      { status: 500 }
    );
  }
}
