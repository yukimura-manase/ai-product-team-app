"use client";

// S-08 アーカイブ一覧（ワイヤーフレーム S-08）… F-13
// ↩ 戻す = 確認なし即実行 + トースト「元に戻す」。完全削除のみ確認ダイアログ

import { useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { format } from "date-fns";
import { Trash2, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { archiveTask, deleteTask, unarchiveTask } from "@/lib/actions/tasks";
import type { ArchivedTaskItem } from "@/lib/types";
import { ConfirmDialog } from "@/components/confirm-dialog";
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

export function ArchiveList({ tasks }: { tasks: ArchivedTaskItem[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [deleteTarget, setDeleteTarget] = useState<ArchivedTaskItem | null>(null);
  const [, startTransition] = useTransition();

  const openDetail = (id: number) => {
    router.push(`${pathname}${buildQuery(searchParams, { task: String(id) })}`);
  };

  const handleUnarchive = (task: ArchivedTaskItem) => {
    startTransition(async () => {
      const result = await unarchiveTask(task.id);
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      toast.success("アーカイブを解除しました", {
        action: {
          label: "元に戻す",
          onClick: async () => {
            const undo = await archiveTask(task.id);
            if (!undo.ok) toast.error(undo.message);
          },
        },
      });
    });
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
              <TableHead className="w-[40%] pl-4">タイトル</TableHead>
              <TableHead>プロジェクト</TableHead>
              <TableHead>タグ</TableHead>
              <TableHead>完了日</TableHead>
              <TableHead className="w-40" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {tasks.map((task) => (
              <TableRow
                key={task.id}
                onClick={() => openDetail(task.id)}
                className="group h-12 cursor-pointer hover:bg-slate-50"
              >
                <TableCell className="pl-4">
                  <span className="text-sm text-slate-400 line-through">{task.title}</span>
                </TableCell>
                <TableCell className="text-xs text-slate-400">
                  {task.project?.name ?? "未所属"}
                </TableCell>
                <TableCell>
                  <span className="flex flex-wrap gap-1 opacity-60">
                    {task.tags.map((tag) => (
                      <TagChip key={tag.id} tag={tag} />
                    ))}
                  </span>
                </TableCell>
                <TableCell className="text-xs tabular-nums text-slate-400">
                  {task.completedAt ? `完了: ${format(task.completedAt, "M/d")}` : "—"}
                </TableCell>
                <TableCell onClick={(e) => e.stopPropagation()}>
                  <span className="flex justify-end gap-1">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleUnarchive(task)}
                    >
                      <Undo2 className="size-3.5" />
                      戻す
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label="完全削除"
                      className="text-red-600 opacity-0 transition-opacity group-hover:opacity-100 hover:bg-red-50 hover:text-red-700"
                      onClick={() => setDeleteTarget(task)}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </span>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={`タスク「${deleteTarget?.title ?? ""}」を完全に削除しますか？`}
        description="この操作は取り消せません。"
        confirmLabel="削除する"
        destructive
        onConfirm={handleDelete}
      />
    </>
  );
}
