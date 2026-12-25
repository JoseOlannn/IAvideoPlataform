import { LibraryClient } from "@/components/LibraryClient";
import { listProjects } from "@/lib/projects";

export const dynamic = "force-dynamic";

export default async function LibraryPage() {
  const projects = await listProjects();
  return <LibraryClient projects={projects} />;
}
