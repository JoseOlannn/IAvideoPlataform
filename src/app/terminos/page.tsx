import React from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";

export const metadata = {
  title: "Términos de Servicio — Stickman Explica / IAvideoPlataform",
  description:
    "Condiciones de uso de Stickman Explica y la plataforma de producción y publicación asistida IAvideoPlataform.",
};

export default function TerminosPage() {
  return (
    <AppShell publicMode>
      <article className="studio-card mx-auto max-w-4xl rounded-3xl p-6 sm:p-10">
        <span className="inline-block rounded-lg bg-[var(--accent)] px-2.5 py-1 text-[11px] font-black uppercase tracking-wider text-[var(--accent-fg)]">
          Documento Legal
        </span>
        <h1 className="font-display mt-3 text-3xl font-bold tracking-tight">
          Términos de Servicio
        </h1>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          Stickman Explica · IAvideoPlataform · Última actualización: 24 de diciembre de 2026
        </p>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-[var(--text-secondary)]">
          <section>
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              1. Descripción del servicio
            </h2>
            <p className="mt-2">
              <strong className="text-[var(--text-primary)]">IAvideoPlataform</strong> es la herramienta oficial de producción y gestión audiovisual de <strong className="text-[var(--text-primary)]">Stickman Explica</strong>. Permite redactar guiones originales, organizar escenas animadas, gestionar revisiones y, únicamente bajo autorización explícita del titular de la cuenta, conectar canales oficiales de YouTube, TikTok, Instagram y Facebook mediante OAuth 2.0.
            </p>
          </section>

          <section>
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              2. Autorización explícita y uso de APIs oficiales
            </h2>
            <p className="mt-2">
              La plataforma utiliza exclusivamente APIs y flujos OAuth oficiales (YouTube Data API v3, TikTok Content Posting API v2 y Meta Graph API). Ningún video se publica ni se modifica en una red social sin la acción y autorización expresa del propietario del canal.
            </p>
          </section>

          <section>
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              3. Originalidad y derechos de contenido
            </h2>
            <p className="mt-2">
              El usuario conserva todos los derechos sobre los guiones, voces, gráficos y videos generados en su cuenta. Queda prohibido utilizar la plataforma para infringir derechos de autor, suplantar identidades, automatizar spam o incumplir las normas comunitarias de YouTube, TikTok, Instagram o Facebook.
            </p>
          </section>

          <section>
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              4. Revocación de acceso y contacto
            </h2>
            <p className="mt-2">
              Puedes revocar el acceso OAuth en cualquier momento desde la configuración de seguridad de tu cuenta de Google, TikTok o Meta. Para dudas sobre estos términos o solicitudes relacionadas con tu cuenta, escribe al administrador de Stickman Explica o revisa nuestra{" "}
              <Link
                href="/privacidad"
                className="font-semibold text-[var(--text-primary)] underline"
              >
                Política de Privacidad
              </Link>
              .
            </p>
          </section>
        </div>
      </article>
    </AppShell>
  );
}
