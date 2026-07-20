// S-02 カンバンボード画面 … F-07, F-03, F-12
// ステータス絞り込みは列自体が担うため無効化（ワイヤーフレーム S-02）

import { KanbanBoard } from "@/components/board/kanban-board";
import { TaskDetailPanel } from "@/components/task/task-detail-panel";
import { TaskFilterBar } from "@/components/task/task-filter-bar";
import { getProjects } from "@/lib/queries/projects";
import { getTags } from "@/lib/queries/tags";
import { getTaskById, getTasks } from "@/lib/queries/tasks";
import {
  parseTaskFilter,
  parseTaskIdParam,
  type RawSearchParams,
} from "@/lib/validation/task";

export const dynamic = "force-dynamic";

export default async function BoardPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const params = await searchParams;
  const filter = parseTaskFilter(params);
  const taskId = parseTaskIdParam(params);

  const [tasks, projects, tags, detail] = await Promise.all([
    getTasks({ ...filter, statuses: undefined }), // 列分けのため全ステータス取得
    getProjects(),
    getTags(),
    taskId ? getTaskById(taskId) : Promise.resolve(null),
  ]);

  const projectOptions = projects.map(({ id, name }) => ({ id, name }));

  return (
    <div className="flex flex-col gap-4">
      <TaskFilterBar tags={tags} hideStatusFilter />
      <KanbanBoard tasks={tasks} showProject={filter.projectId === undefined} />
      {taskId !== undefined && (
        <TaskDetailPanel task={detail} projects={projectOptions} tags={tags} />
      )}
    </div>
  );
}
