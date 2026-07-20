"use client";

// S-05 タスク詳細パネル（右スライドイン Sheet。ワイヤーフレーム S-05）
// 開閉は URL クエリ ?task=<id> で表現（システム設計書 3.1）

import { useEffect, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { format } from "date-fns";
import { Archive, Check, Pencil, Trash2, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { archiveTask, deleteTask, unarchiveTask, updateTask, updateTaskStatus } from "@/lib/actions/tasks";
import { getDueState } from "@/lib/date";
import type { TagDto, TaskDetail, TaskInput } from "@/lib/types";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { DueDateLabel } from "@/components/task/due-date-label";
import { PriorityBadge } from "@/components/task/priority-badge";
import { StatusSelect } from "@/components/task/status-select";
import { TagChip } from "@/components/task/tag-chip";
import { TaskFormDialog } from "@/components/task/task-form-dialog";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { buildQuery } from "@/lib/query-string";

function toInput(task: TaskDetail): TaskInput {
  return {
    title: task.title,
    projectId: task.project?.id ?? null,
    status: task.status,
    priority: task.priority,
    dueDate: task.dueDate,
    tagIds: task.tags.map((t) => t.id),
    note: task.note,
  };
}

export function TaskDetailPanel({
  task,
  projects,
  tags,
  initialEditOpen = false,
}: {
  task: TaskDetail | null; // null = 対象が見つからない（削除済みID等）
  projects: { id: number; name: string }[];
  tags: Pick<TagDto, "id" | "name" | "color">[];
  initialEditOpen?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [editOpen, setEditOpen] = useState(initialEditOpen);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [editingNote, setEditingNote] = useState(false);
  const [noteDraft, setNoteDraft] = useState(task?.note ?? "");
  const [, startTransition] = useTransition();

  useEffect(() => {
    setNoteDraft(task?.note ?? "");
    setEditingNote(false);
  }, [task?.id, task?.note]);

  const close = () => {
    router.push(`${pathname}${buildQuery(searchParams, { task: null, edit: null })}`);
  };

  const handleQuickStatus = (next: "DONE" | "TODO") => {
    if (!task) return;
    const prev = task.status;
    startTransition(async () => {
      const result = await updateTaskStatus(task.id, next);
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      toast.success(next === "DONE" ? "完了にしました" : "未着手に戻しました", {
        action: {
          label: "元に戻す",
          onClick: async () => {
            const undo = await updateTaskStatus(task.id, prev);
            if (!undo.ok) toast.error(undo.message);
          },
        },
      });
    });
  };

  const handleArchive = () => {
    if (!task) return;
    startTransition(async () => {
      const result = await archiveTask(task.id);
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      toast.success("アーカイブしました", {
        action: {
          label: "元に戻す",
          onClick: async () => {
            const undo = await unarchiveTask(task.id);
            if (!undo.ok) toast.error(undo.message);
          },
        },
      });
      close();
    });
  };

  const handleDelete = () => {
    if (!task) return;
    startTransition(async () => {
      const result = await deleteTask(task.id);
      setDeleteConfirmOpen(false);
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      toast.success("タスクを削除しました");
      close();
    });
  };

  const saveNote = () => {
    setEditingNote(false);
    if (!task || noteDraft === (task.note ?? "")) return;
    startTransition(async () => {
      const result = await updateTask(task.id, {
        ...toInput(task),
        note: noteDraft === "" ? null : noteDraft,
      });
      if (!result.ok) {
        toast.error(result.message);
        setNoteDraft(task.note ?? "");
        return;
      }
      toast.success("メモを保存しました");
    });
  };

  const dueState = task ? getDueState(task) : "none";

  return (
    <>
      <Sheet open onOpenChange={(open) => !open && close()}>
        <SheetContent side="right" className="w-[400px] overflow-y-auto sm:max-w-[400px]">
          {task === null ? (
            <div className="flex flex-col gap-2 p-6">
              <SheetTitle>タスクが見つかりません</SheetTitle>
              <p className="text-sm text-slate-500">
                削除された可能性があります。パネルを閉じてください。
              </p>
            </div>
          ) : (
            <div className="flex h-full flex-col gap-4 p-6 pt-10">
              <SheetHeader className="p-0">
                <div className="flex items-start justify-between gap-2">
                  <SheetTitle
                    className={
                      task.status === "DONE"
                        ? "text-slate-400 line-through"
                        : "text-slate-800"
                    }
                  >
                    {task.title}
                  </SheetTitle>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setEditOpen(true)}
                    className="shrink-0"
                  >
                    <Pencil className="size-3.5" />
                    編集
                  </Button>
                </div>
              </SheetHeader>

              <Separator />

              <dl className="grid grid-cols-[6rem_1fr] items-center gap-y-3 text-sm">
                <dt className="text-slate-500">ステータス</dt>
                <dd>
                  <StatusSelect taskId={task.id} value={task.status} stopPropagation={false} />
                </dd>
                <dt className="text-slate-500">プロジェクト</dt>
                <dd className="text-slate-700">{task.project?.name ?? "未所属"}</dd>
                <dt className="text-slate-500">優先度</dt>
                <dd>
                  <PriorityBadge priority={task.priority} />
                </dd>
                <dt className="text-slate-500">期限</dt>
                <dd className="flex items-center gap-2">
                  <DueDateLabel dueDate={task.dueDate} dueState={dueState} />
                  {task.dueDate && (
                    <span className="text-xs text-slate-400">
                      ({format(new Date(task.dueDate), "yyyy/MM/dd")})
                    </span>
                  )}
                </dd>
                <dt className="text-slate-500">タグ</dt>
                <dd className="flex flex-wrap gap-1">
                  {task.tags.length === 0 ? (
                    <span className="text-xs text-slate-400">なし</span>
                  ) : (
                    task.tags.map((tag) => <TagChip key={tag.id} tag={tag} />)
                  )}
                </dd>
              </dl>

              <Separator />

              {/* メモ（クリックでその場編集 → フォーカスアウトで保存） */}
              <div className="flex flex-col gap-1.5">
                <p className="text-sm text-slate-500">メモ</p>
                {editingNote ? (
                  <Textarea
                    autoFocus
                    rows={6}
                    value={noteDraft}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    onBlur={saveNote}
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setEditingNote(true)}
                    className="min-h-16 rounded-lg border border-transparent p-2 text-left text-sm whitespace-pre-wrap text-slate-700 hover:border-slate-200 hover:bg-slate-50"
                  >
                    {task.note ?? (
                      <span className="text-slate-400">クリックしてメモを追加</span>
                    )}
                  </button>
                )}
              </div>

              <Separator />

              <p className="text-xs text-slate-400">
                作成: {format(task.createdAt, "yyyy/MM/dd")}　更新:{" "}
                {format(task.updatedAt, "yyyy/MM/dd")}
              </p>

              <div className="mt-auto flex flex-col gap-2">
                {task.status === "DONE" ? (
                  <Button variant="outline" onClick={() => handleQuickStatus("TODO")}>
                    <Undo2 className="size-4" />
                    未着手に戻す
                  </Button>
                ) : (
                  <Button
                    className="bg-blue-600 hover:bg-blue-700"
                    onClick={() => handleQuickStatus("DONE")}
                  >
                    <Check className="size-4" />
                    完了にする
                  </Button>
                )}
                <Button
                  variant="outline"
                  disabled={task.status !== "DONE"}
                  onClick={handleArchive}
                  title={task.status !== "DONE" ? "完了タスクのみアーカイブできます" : undefined}
                >
                  <Archive className="size-4" />
                  アーカイブ
                </Button>
                <Button
                  variant="ghost"
                  className="text-red-600 hover:bg-red-50 hover:text-red-700"
                  onClick={() => setDeleteConfirmOpen(true)}
                >
                  <Trash2 className="size-4" />
                  削除
                </Button>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>

      {task && (
        <>
          <TaskFormDialog
            open={editOpen}
            onOpenChange={setEditOpen}
            projects={projects}
            tags={tags}
            task={task}
          />
          <ConfirmDialog
            open={deleteConfirmOpen}
            onOpenChange={setDeleteConfirmOpen}
            title={`タスク「${task.title}」を削除しますか？`}
            description="この操作は取り消せません。"
            confirmLabel="削除する"
            destructive
            onConfirm={handleDelete}
          />
        </>
      )}
    </>
  );
}
