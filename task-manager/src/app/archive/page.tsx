// S-08 アーカイブ一覧画面 … F-13

import { Archive } from "lucide-react";
import { ArchiveList } from "@/components/archive/archive-list";
import { EmptyState } from "@/components/empty-state";
import { TaskDetailPanel } from "@/components/task/task-detail-panel";
import { getProjects } from "@/lib/queries/projects";
import { getTags } from "@/lib/queries/tags";
import { getArchivedTasks, getTaskById } from "@/lib/queries/tasks";
import { parseTaskIdParam, type RawSearchParams } from "@/lib/validation/task";

export const dynamic = "force-dynamic";

export default async function ArchivePage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const params = await searchParams;
  const taskId = parseTaskIdParam(params);

  const [tasks, projects, tags, detail] = await Promise.all([
    getArchivedTasks(),
    getProjects(),
    getTags(),
    taskId ? getTaskById(taskId) : Promise.resolve(null),
  ]);

  const projectOptions = projects.map(({ id, name }) => ({ id, name }));

  return (
    <div className="flex flex-col gap-4">
      {tasks.length === 0 ? (
        <EmptyState
          icon={Archive}
          title="アーカイブされたタスクはありません"
          description="完了したタスクは詳細パネルからアーカイブできます。"
        />
      ) : (
        <ArchiveList tasks={tasks} />
      )}
      {taskId !== undefined && (
        <TaskDetailPanel task={detail} projects={projectOptions} tags={tags} />
      )}
    </div>
  );
}
