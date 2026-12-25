import { NextResponse } from "next/server";
import { requireOwnerApiSession } from "@/lib/auth/session";
import {
  fetchTikTokUserInfo,
  getValidTikTokAccountToken,
  queryTikTokCreatorInfo,
} from "@/lib/publishing/platforms";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireOwnerApiSession();
  if (!auth.ok) return auth.response;

  try {
    const supabase = getSupabaseServerClient();
    const active = await getValidTikTokAccountToken(supabase);
    if (!active) {
      return NextResponse.json({ connected: false });
    }

    const { account, accessToken } = active;
    const [userInfoRes, creatorInfoRes] = await Promise.allSettled([
      fetchTikTokUserInfo(accessToken),
      queryTikTokCreatorInfo(accessToken),
    ]);

    if (userInfoRes.status === "rejected" && creatorInfoRes.status === "rejected") {
      const reason =
        userInfoRes.reason instanceof Error
          ? userInfoRes.reason.message
          : "No se pudo consultar la API de TikTok.";
      return NextResponse.json(
        {
          connected: true,
          error: `Error consultando TikTok API v2: ${reason}`,
        },
        { status: 502 }
      );
    }

    const userInfo = userInfoRes.status === "fulfilled" ? userInfoRes.value : null;
    const creatorInfo = creatorInfoRes.status === "fulfilled" ? creatorInfoRes.value : null;
    const warnings: string[] = [];
    if (userInfoRes.status === "rejected") {
      warnings.push(
        userInfoRes.reason instanceof Error
          ? userInfoRes.reason.message
          : "No se pudo obtener user.info.basic."
      );
    }
    if (creatorInfoRes.status === "rejected") {
      warnings.push(
        creatorInfoRes.reason instanceof Error
          ? creatorInfoRes.reason.message
          : "No se pudo obtener creator_info."
      );
    }

    if (userInfo?.displayName && userInfo.displayName !== account.account_name) {
      await supabase
        .from("platform_accounts")
        .update({
          account_name: userInfo.displayName,
          external_account_id: userInfo.openId ?? account.external_account_id,
        })
        .eq("id", account.id);
      account.account_name = userInfo.displayName;
    }

    return NextResponse.json({
      connected: true,
      account: {
        id: account.id,
        accountName: account.account_name,
        externalAccountId: account.external_account_id,
        scopes: account.scopes,
        tokenExpiresAt: account.token_expires_at,
      },
      userInfo,
      creatorInfo,
      warnings,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Error inesperado consultando TikTok.",
      },
      { status: 500 }
    );
  }
}
