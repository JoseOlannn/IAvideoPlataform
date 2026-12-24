import { DashboardClient } from "@/components/DashboardClient";
import { listProjects, type ProjectSummary } from "@/lib/projects";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let projects: ProjectSummary[] = [];
  let errorMessage: string | null = null;

  try {
    projects = await listProjects();
  } catch (error) {
    errorMessage =
      error instanceof Error
        ? error.message
        : "No se pudo conectar con Supabase.";
  }

  if (errorMessage) {
    return (
      <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center gap-4 px-6 text-center">
        <span className="rounded-full border border-rose-500/30 bg-rose-500/10 px-3 py-1 text-xs font-semibold text-rose-300">
          Error de conexión con Supabase
        </span>
        <h1 className="text-2xl font-bold">No se pudo cargar el dashboard</h1>
        <p className="rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-3 font-mono text-xs text-rose-300">
          {errorMessage}
        </p>
        <p className="text-sm text-zinc-400">
          Verifica que <code className="rounded bg-zinc-800 px-1">.env.local</code>{" "}
          tenga tus credenciales y que{" "}
          <code className="rounded bg-zinc-800 px-1">supabase/schema.sql</code>{" "}
          (incluidos los <code className="rounded bg-zinc-800 px-1">GRANT</code>{" "}
          para <code className="rounded bg-zinc-800 px-1">service_role</code>)
          esté aplicado.
        </p>
      </main>
    );
  }

  return <DashboardClient projects={projects} />;
}
