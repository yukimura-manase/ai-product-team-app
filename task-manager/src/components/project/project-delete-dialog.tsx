"use client";

// プロジェクト削除確認（配下タスクの扱いを2択で選択 + キャンセル。DB設計書 6.1 / システム設計書 7.3）

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import type { ProjectWithCount } from "@/lib/types";

export function ProjectDeleteDialog({
  project,
  onOpenChange,
  onDelete,
}: {
  project: ProjectWithCount | null;
  onOpenChange: (open: boolean) => void;
  onDelete: (mode: "cascade" | "detach") => void;
}) {
  // cascade / detach はいずれもアーカイブ済みタスクも対象になるため、総数で影響を明示する（BUG-01）
  const archived = project?.archivedTaskCount ?? 0;
  const total = (project?.taskCount ?? 0) + archived;
  const breakdown = archived > 0 ? `（うちアーカイブ済み ${archived} 件）` : "";

  return (
    <AlertDialog open={project !== null} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            プロジェクト「{project?.name ?? ""}」を削除しますか？
          </AlertDialogTitle>
          <AlertDialogDescription>
            配下に {total} 件のタスクがあります{breakdown}
            。タスクの扱いを選択してください。この操作は取り消せません。
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="flex-col gap-2 sm:flex-col sm:items-stretch">
          <Button
            variant="destructive"
            className="bg-red-600 hover:bg-red-700"
            onClick={() => onDelete("cascade")}
          >
            配下のタスク {total} 件もまとめて削除する
          </Button>
          <Button variant="outline" onClick={() => onDelete("detach")}>
            タスクは未所属として残す（{total} 件）
          </Button>
          <AlertDialogCancel className="w-full">キャンセル</AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
