import { NextResponse } from "next/server";
import { isAllowedOwnerEmail } from "@/lib/auth/core.mjs";
import {
  applySessionCookies,
  createSupabaseAuthClient,
} from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      email?: string;
      password?: string;
    };
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!email || !password) {
      return NextResponse.json(
        { ok: false, error: "Debes ingresar correo y contraseña." },
        { status: 400 }
      );
    }

    if (!isAllowedOwnerEmail(email)) {
      return NextResponse.json(
        { ok: false, error: "Acceso restringido únicamente al propietario." },
        { status: 403 }
      );
    }

    const authClient = createSupabaseAuthClient();
    const { data, error } = await authClient.auth.signInWithPassword({
      email,
      password,
    });

    if (error || !data?.session || !data?.user) {
      return NextResponse.json(
        { ok: false, error: "Correo o contraseña incorrectos." },
        { status: 401 }
      );
    }

    if (!isAllowedOwnerEmail(data.user.email)) {
      return NextResponse.json(
        { ok: false, error: "Esta cuenta no tiene permiso de acceso." },
        { status: 403 }
      );
    }

    const res = NextResponse.json({
      ok: true,
      email: String(data.user.email).toLowerCase(),
    });
    applySessionCookies(res, {
      accessToken: data.session.access_token,
      refreshToken: data.session.refresh_token,
      expiresIn: data.session.expires_in,
    });
    return res;
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : "Error interno al iniciar sesión.",
      },
      { status: 500 }
    );
  }
}
