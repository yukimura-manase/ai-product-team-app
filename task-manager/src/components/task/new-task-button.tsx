"use client";

// 「+ 新規タスク」ボタン（全ページ常設。画面遷移図 3.2）
// サイドバーで絞り込み中のプロジェクトをフォーム既定値に引き継ぐ

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Plus } from "lucide-react";
import type { TagDto } from "@/lib/types";
import { TaskFormDialog } from "@/components/task/task-form-dialog";
import { Button } from "@/components/ui/button";

export function NewTaskButton({
  projects,
  tags,
  variant = "primary",
  label = "新規タスク",
  enableShortcut = false,
}: {
  projects: { id: number; name: string }[];
  tags: Pick<TagDto, "id" | "name" | "color">[];
  variant?: "primary" | "outline";
  label?: string;
  enableShortcut?: boolean; // ヘッダー常設ボタンのみ true（`N` で S-04 を開く）
}) {
  const [open, setOpen] = useState(false);

  // ショートカット `N`（入力中・モーダル表示中は無効。UIコンポーネント仕様 4.5）
  useEffect(() => {
    if (!enableShortcut) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key !== "n" && e.key !== "N") return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target?.closest(
          "input, textarea, select, [contenteditable='true'], [role='dialog'], [role='alertdialog']",
        )
      ) {
        return;
      }
      if (document.querySelector("[role='dialog'], [role='alertdialog']")) return;
      e.preventDefault();
      setOpen(true);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [enableShortcut]);
  const searchParams = useSearchParams();
  const projectParam = searchParams.get("project");
  const defaultProjectId =
    projectParam && /^\d+$/.test(projectParam) ? Number(projectParam) : null;

  return (
    <>
      <Button
        onClick={() => setOpen(true)}
        variant={variant === "outline" ? "outline" : "default"}
        className={variant === "primary" ? "bg-blue-600 hover:bg-blue-700" : undefined}
      >
        <Plus className="size-4" />
        {label}
      </Button>
      <TaskFormDialog
        open={open}
        onOpenChange={setOpen}
        projects={projects}
        tags={tags}
        defaultProjectId={defaultProjectId}
      />
    </>
  );
}
