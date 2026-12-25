import { NextResponse, type NextRequest } from "next/server";
import {
  isAuthApiPath,
  isOAuthCallbackPath,
  isPublicPagePath,
} from "@/lib/auth/core.mjs";
import {
  ACCESS_COOKIE,
  applySessionCookies,
  REFRESH_COOKIE,
  verifyOwnerTokens,
} from "@/lib/auth/session";

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  // Páginas legales públicas (/terminos, /privacidad) y endpoints propios de auth
  if (pathname === "/terminos" || pathname === "/privacidad" || isAuthApiPath(pathname)) {
    return NextResponse.next();
  }

  // Callbacks OAuth se validan internamente con sesión del dueño + state CSRF
  if (isOAuthCallbackPath(pathname)) {
    return NextResponse.next();
  }

  const accessToken = request.cookies.get(ACCESS_COOKIE)?.value;
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
  const session = await verifyOwnerTokens(accessToken, refreshToken);

  if (isPublicPagePath(pathname)) {
    // Si ya hay sesión válida en /login, redirigir al panel principal
    if (pathname === "/login" && session.authenticated) {
      const res = NextResponse.redirect(new URL("/", request.url));
      if (session.refreshed) applySessionCookies(res, session.refreshed);
      return res;
    }
    return NextResponse.next();
  }

  // Todas las APIs internas requieren sesión válida -> 401 sin sesión
  if (pathname.startsWith("/api/")) {
    if (!session.authenticated) {
      return NextResponse.json(
        { error: "No autorizado. Inicia sesión como propietario." },
        { status: 401 }
      );
    }
    const res = NextResponse.next();
    if (session.refreshed) applySessionCookies(res, session.refreshed);
    return res;
  }

  // Todas las rutas del panel y estudio redirigen a /login sin sesión
  if (!session.authenticated) {
    const loginUrl = new URL("/login", request.url);
    const nextValue = `${pathname}${search || ""}`;
    if (nextValue && nextValue !== "/") {
      loginUrl.searchParams.set("next", nextValue);
    } else {
      loginUrl.searchParams.set("next", "/");
    }
    return NextResponse.redirect(loginUrl);
  }

  const res = NextResponse.next();
  if (session.refreshed) applySessionCookies(res, session.refreshed);
  return res;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|icon\\.svg|logo\\.svg|favicon\\.ico).*)",
  ],
};
