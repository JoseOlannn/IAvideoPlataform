import { notFound } from "next/navigation";
import { ProjectStudio } from "@/components/ProjectStudio";
import { getProjectBundle } from "@/lib/projects";

export const dynamic = "force-dynamic";

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const bundle = await getProjectBundle(id);

  if (!bundle) {
    notFound();
  }

  return <ProjectStudio bundle={bundle} />;
}
