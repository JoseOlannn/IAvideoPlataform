import { NextResponse } from "next/server";
import {
  applySessionCookies,
  clearSessionCookies,
  getServerOwnerSession,
} from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getServerOwnerSession();
  if (!session.authenticated) {
    const res = NextResponse.json({ authenticated: false }, { status: 401 });
    clearSessionCookies(res);
    return res;
  }

  const res = NextResponse.json({
    authenticated: true,
    email: session.email,
  });
  if (session.refreshed) {
    applySessionCookies(res, session.refreshed);
  }
  return res;
}
