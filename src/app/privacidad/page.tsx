import React from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";

export const metadata = {
  title: "Política de Privacidad — Stickman Explica / IAvideoPlataform",
  description:
    "Política de privacidad y manejo de datos OAuth de Stickman Explica y IAvideoPlataform.",
};

export default function PrivacidadPage() {
  return (
    <AppShell publicMode>
      <article className="studio-card mx-auto max-w-4xl rounded-3xl p-6 sm:p-10">
        <span className="inline-block rounded-lg bg-[var(--accent)] px-2.5 py-1 text-[11px] font-black uppercase tracking-wider text-[var(--accent-fg)]">
          Privacidad y Datos
        </span>
        <h1 className="font-display mt-3 text-3xl font-bold tracking-tight">
          Política de Privacidad
        </h1>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          Stickman Explica · IAvideoPlataform · Última actualización: 24 de diciembre de 2026
        </p>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-[var(--text-secondary)]">
          <section>
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              1. Qué datos recopilamos
            </h2>
            <p className="mt-2">
              Cuando conectas una cuenta mediante OAuth oficial, solicitamos únicamente los permisos necesarios para publicar contenido autorizado y leer métricas básicas de rendimiento:
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li>
                <strong className="text-[var(--text-primary)]">YouTube (Google):</strong>{" "}
                <code>youtube.upload</code> y <code>yt-analytics.readonly</code>.
              </li>
              <li>
                <strong className="text-[var(--text-primary)]">TikTok:</strong>{" "}
                <code>user.info.basic</code>, <code>video.upload</code> y <code>video.publish</code>.
              </li>
              <li>
                <strong className="text-[var(--text-primary)]">Meta (Instagram / Facebook):</strong>{" "}
                <code>instagram_basic</code>, <code>instagram_content_publish</code>, <code>pages_show_list</code>, <code>pages_manage_posts</code> y <code>publish_video</code>.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              2. Uso y almacenamiento de datos
            </h2>
            <p className="mt-2">
              Los metadatos de proyectos, guiones, escenas y tokens OAuth se utilizan exclusivamente para operar IAvideoPlataform en beneficio del titular de la cuenta. <strong className="text-[var(--text-primary)]">No vendemos, alquilamos ni compartimos datos personales con terceros</strong> ni con fines publicitarios. Los archivos audiovisuales pesados permanecen en el entorno local del propietario.
            </p>
          </section>

          <section>
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              3. Eliminación de datos y revocación OAuth
            </h2>
            <p className="mt-2">
              Puedes desconectar tu cuenta y revocar tokens de acceso en cualquier momento desde:
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li>Google Account → Seguridad → Conexiones con apps de terceros.</li>
              <li>TikTok → Ajustes y privacidad → Seguridad → Permisos de apps.</li>
              <li>Meta (Facebook / Instagram) → Configuración → Apps y sitios web.</li>
            </ul>
            <p className="mt-3">
              Al revocar el permiso, los tokens almacenados dejan de ser válidos de inmediato. Para consultar también las condiciones de uso, visita{" "}
              <Link
                href="/terminos"
                className="font-semibold text-[var(--text-primary)] underline"
              >
                Términos de Servicio
              </Link>
              .
            </p>
          </section>
        </div>
      </article>
    </AppShell>
  );
}
