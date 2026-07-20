// S-01 タスクリスト画面（ホーム）… F-06, F-08, F-12
// 一覧表示・行内ステータス変更・詳細パネル（?task=）・絞り込み/並び替え（URLクエリ）

import Link from "next/link";
import { CheckSquare } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { NewTaskButton } from "@/components/task/new-task-button";
import { TaskDetailPanel } from "@/components/task/task-detail-panel";
import { TaskFilterBar } from "@/components/task/task-filter-bar";
import { TaskTable } from "@/components/task/task-table";
import { Button } from "@/components/ui/button";
import { getProjects } from "@/lib/queries/projects";
import { getTags } from "@/lib/queries/tags";
import { getTaskById, getTasks } from "@/lib/queries/tasks";
import {
  parseTaskFilter,
  parseTaskIdParam,
  type RawSearchParams,
} from "@/lib/validation/task";

export const dynamic = "force-dynamic";

export default async function TaskListPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const params = await searchParams;
  const filter = parseTaskFilter(params);
  const taskId = parseTaskIdParam(params);
  const editOpen = params.edit === "1";

  const [tasks, projects, tags, detail] = await Promise.all([
    getTasks(filter),
    getProjects(),
    getTags(),
    taskId ? getTaskById(taskId) : Promise.resolve(null),
  ]);

  const projectOptions = projects.map(({ id, name }) => ({ id, name }));
  const hasFilter =
    !!filter.projectId ||
    !!filter.statuses ||
    !!filter.priorities ||
    !!filter.tagIds ||
    !!filter.due;

  return (
    <div className="flex flex-col gap-4">
      <TaskFilterBar tags={tags} />

      {tasks.length === 0 ? (
        hasFilter ? (
          <EmptyState
            icon={CheckSquare}
            title="表示できるタスクがありません"
            description="絞り込み条件を変えるか、新しいタスクを作成してください。"
          >
            <NewTaskButton
              projects={projectOptions}
              tags={tags}
              variant="outline"
              label="新規タスクを作成"
            />
            <Button variant="outline" asChild>
              <Link href="/">条件をクリア</Link>
            </Button>
          </EmptyState>
        ) : (
          <EmptyState
            icon={CheckSquare}
            title="最初のタスクを作成しましょう"
            description="「+ 新規タスク」からタイトルを入れて Enter を押すだけで登録できます。"
          >
            <NewTaskButton projects={projectOptions} tags={tags} label="新規タスクを作成" />
          </EmptyState>
        )
      ) : (
        <TaskTable tasks={tasks} />
      )}

      {taskId !== undefined && (
        <TaskDetailPanel
          task={detail}
          projects={projectOptions}
          tags={tags}
          initialEditOpen={editOpen}
        />
      )}
    </div>
  );
}
