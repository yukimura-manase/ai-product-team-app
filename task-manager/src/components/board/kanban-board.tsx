"use client";

// S-02 カンバンボード（dnd-kit）… F-07
// D&D でステータス変更 = 楽観更新 + Server Action。失敗時は元列に戻してエラートースト

import { useMemo, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { Archive } from "lucide-react";
import { toast } from "sonner";
import { archiveTask, updateTaskStatus } from "@/lib/actions/tasks";
import { STATUS_LABELS, TASK_STATUSES, type TaskStatus } from "@/lib/constants";
import type { TaskListItem } from "@/lib/types";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { KanbanCard, KanbanCardBody } from "@/components/board/kanban-card";
import { KanbanColumn } from "@/components/board/kanban-column";
import { buildQuery } from "@/lib/query-string";

export function KanbanBoard({
  tasks,
  showProject,
}: {
  tasks: TaskListItem[];
  showProject: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  // 楽観更新: taskId → 表示上のステータス（サーバー反映後は props が追いつく）
  const [overrides, setOverrides] = useState<Record<number, TaskStatus>>({});
  const [activeId, setActiveId] = useState<number | null>(null);
  const [archiveConfirmOpen, setArchiveConfirmOpen] = useState(false);
  const [, startTransition] = useTransition();

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
  );

  const effectiveStatus = (task: TaskListItem): TaskStatus =>
    overrides[task.id] ?? task.status;

  const columns = useMemo(() => {
    const map: Record<TaskStatus, TaskListItem[]> = {
      TODO: [],
      IN_PROGRESS: [],
      ON_HOLD: [],
      DONE: [],
    };
    for (const task of tasks) map[effectiveStatus(task)].push(task);
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tasks, overrides]);

  const activeTask = activeId !== null ? tasks.find((t) => t.id === activeId) : null;

  const openDetail = (id: number) => {
    router.push(`${pathname}${buildQuery(searchParams, { task: String(id) })}`);
  };

  const changeStatus = (task: TaskListItem, next: TaskStatus, prev: TaskStatus) => {
    setOverrides((o) => ({ ...o, [task.id]: next }));
    startTransition(async () => {
      const result = await updateTaskStatus(task.id, next);
      if (!result.ok) {
        // ロールバック
        setOverrides((o) => ({ ...o, [task.id]: prev }));
        toast.error(result.message);
        return;
      }
      toast.success(`ステータスを「${STATUS_LABELS[next]}」に変更しました`, {
        action: {
          label: "元に戻す",
          onClick: () => {
            setOverrides((o) => ({ ...o, [task.id]: prev }));
            startTransition(async () => {
              const undo = await updateTaskStatus(task.id, prev);
              if (!undo.ok) toast.error(undo.message);
            });
          },
        },
      });
    });
  };

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(Number(event.active.id));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveId(null);
    const { active, over } = event;
    if (!over) return;
    const task = tasks.find((t) => t.id === Number(active.id));
    if (!task) return;
    const next = over.id as TaskStatus;
    const prev = effectiveStatus(task);
    if (!TASK_STATUSES.includes(next) || next === prev) return;
    changeStatus(task, next, prev);
  };

  const doneTasks = columns.DONE;

  const handleBulkArchive = () => {
    setArchiveConfirmOpen(false);
    const targets = [...doneTasks];
    startTransition(async () => {
      let succeeded = 0;
      for (const task of targets) {
        const result = await archiveTask(task.id);
        if (result.ok) succeeded += 1;
      }
      toast.success(`${succeeded} 件の完了タスクをアーカイブしました`);
    });
  };

  return (
    <>
      <DndContext
        sensors={sensors}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragCancel={() => setActiveId(null)}
      >
        <div className="flex gap-4">
          {TASK_STATUSES.map((status) => (
            <KanbanColumn
              key={status}
              status={status}
              count={columns[status].length}
              footer={
                status === "DONE" && doneTasks.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => setArchiveConfirmOpen(true)}
                    className="mt-1 inline-flex items-center justify-center gap-1 rounded-md py-1.5 text-xs text-slate-500 hover:bg-slate-200/70 hover:text-slate-700"
                  >
                    <Archive className="size-3.5" />
                    完了タスクをまとめてアーカイブ
                  </button>
                ) : undefined
              }
            >
              {columns[status].map((task) => (
                <KanbanCard
                  key={task.id}
                  task={task}
                  showProject={showProject}
                  onOpenDetail={openDetail}
                />
              ))}
            </KanbanColumn>
          ))}
        </div>
        <DragOverlay>
          {activeTask ? (
            <KanbanCardBody task={activeTask} showProject={showProject} dragging />
          ) : null}
        </DragOverlay>
      </DndContext>

      <ConfirmDialog
        open={archiveConfirmOpen}
        onOpenChange={setArchiveConfirmOpen}
        title="完了タスクをまとめてアーカイブしますか？"
        description={`完了列の ${doneTasks.length} 件のタスクをアーカイブします。アーカイブ一覧からいつでも戻せます。`}
        confirmLabel="アーカイブする"
        onConfirm={handleBulkArchive}
      />
    </>
  );
}
