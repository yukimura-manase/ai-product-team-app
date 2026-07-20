// S-06 プロジェクト管理画面 … F-01

import { ProjectManager } from "@/components/project/project-manager";
import { getProjects } from "@/lib/queries/projects";

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const projects = await getProjects();
  return <ProjectManager projects={projects} />;
}
