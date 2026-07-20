"use client";

// S-01 タスクテーブル（ワイヤーフレーム S-01）
// 行クリック → S-05 詳細パネル / ステータスセルはインライン変更 / ホバーで ✎ 🗑

import { useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteTask } from "@/lib/actions/tasks";
import { getDueState, getToday } from "@/lib/date";
import type { TaskListItem } from "@/lib/types";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { DueDateLabel } from "@/components/task/due-date-label";
import { PriorityBadge } from "@/components/task/priority-badge";
import { StatusSelect } from "@/components/task/status-select";
import { TagChip } from "@/components/task/tag-chip";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { buildQuery } from "@/lib/query-string";
import { cn } from "@/lib/utils";

export function TaskTable({ tasks }: { tasks: TaskListItem[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [deleteTarget, setDeleteTarget] = useState<TaskListItem | null>(null);
  const [, startTransition] = useTransition();
  const today = getToday();

  const openDetail = (id: number, edit = false) => {
    router.push(
      `${pathname}${buildQuery(searchParams, {
        task: String(id),
        edit: edit ? "1" : null,
      })}`,
    );
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    startTransition(async () => {
      const result = await deleteTask(target.id);
      setDeleteTarget(null);
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      toast.success("タスクを削除しました");
    });
  };

  return (
    <>
      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-[36%] pl-4">タイトル</TableHead>
              <TableHead>プロジェクト</TableHead>
              <TableHead>ステータス</TableHead>
              <TableHead>優先度</TableHead>
              <TableHead>期限</TableHead>
              <TableHead>タグ</TableHead>
              <TableHead className="w-20" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {tasks.map((task) => {
              const dueState = getDueState(task, today);
              const isDone = task.status === "DONE";
              return (
                <TableRow
                  key={task.id}
                  onClick={() => openDetail(task.id)}
                  className={cn(
                    "group h-12 cursor-pointer border-l-4 border-l-transparent",
                    dueState === "overdue" &&
                      "border-l-red-500 bg-red-50 hover:bg-red-100/60",
                    dueState === "today" &&
                      "border-l-orange-400 bg-orange-50 hover:bg-orange-100/60",
                    dueState !== "overdue" && dueState !== "today" && "hover:bg-slate-50",
                  )}
                >
                  <TableCell className="pl-3">
                    <span
                      className={cn(
                        "text-sm font-medium",
                        isDone ? "text-slate-400 line-through" : "text-slate-800",
                      )}
                    >
                      {task.title}
                    </span>
                  </TableCell>
                  <TableCell
                    className={cn("text-xs", isDone ? "text-slate-400" : "text-slate-500")}
                  >
                    {task.project?.name ?? "未所属"}
                  </TableCell>
                  <TableCell>
                    <StatusSelect taskId={task.id} value={task.status} />
                  </TableCell>
                  <TableCell>
                    <PriorityBadge priority={task.priority} />
                  </TableCell>
                  <TableCell>
                    <DueDateLabel
                      dueDate={task.dueDate}
                      dueState={isDone ? (task.dueDate ? "normal" : "none") : dueState}
                    />
                  </TableCell>
                  <TableCell>
                    <span className="flex flex-wrap gap-1">
                      {task.tags.map((tag) => (
                        <TagChip key={tag.id} tag={tag} />
                      ))}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span
                      className="flex justify-end gap-0.5 opacity-0 transition-opacity group-hover:opacity-100"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="編集"
                        onClick={() => openDetail(task.id, true)}
                      >
                        <Pencil className="size-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="削除"
                        className="text-red-600 hover:bg-red-50 hover:text-red-700"
                        onClick={() => setDeleteTarget(task)}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </span>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={`タスク「${deleteTarget?.title ?? ""}」を削除しますか？`}
        description="この操作は取り消せません。"
        confirmLabel="削除する"
        destructive
        onConfirm={handleDelete}
      />
    </>
  );
}
