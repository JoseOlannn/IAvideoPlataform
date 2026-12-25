import { redirect } from "next/navigation";
import { LoginClient } from "@/components/LoginClient";
import { sanitizeNextPath } from "@/lib/auth/core.mjs";
import { getServerOwnerSession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Acceso — Stickman Explica / IAvideoPlataform",
  description: "Inicio de sesión privado del propietario de IAvideoPlataform.",
};

export default async function LoginPage(props: {
  searchParams: Promise<{ next?: string }>;
}) {
  const session = await getServerOwnerSession();
  const params = await props.searchParams;
  const nextPath = sanitizeNextPath(params?.next);

  if (session.authenticated) {
    redirect(nextPath);
  }

  return <LoginClient nextPath={nextPath} />;
}
