"use client";

// その場ステータス変更セレクト（UIコンポーネント仕様 3.3 / 4.3）
// 変更即保存 + トースト（「元に戻す」付き）。確認ダイアログは出さない（可逆操作）

import { useTransition } from "react";
import { toast } from "sonner";
import { updateTaskStatus } from "@/lib/actions/tasks";
import {
  STATUS_COLORS,
  STATUS_LABELS,
  TASK_STATUSES,
  type TaskStatus,
} from "@/lib/constants";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

export function StatusSelect({
  taskId,
  value,
  stopPropagation = true,
  size = "sm",
  className,
}: {
  taskId: number;
  value: TaskStatus;
  stopPropagation?: boolean;
  size?: "sm" | "default";
  className?: string;
}) {
  const [, startTransition] = useTransition();

  const handleChange = (next: string) => {
    const nextStatus = next as TaskStatus;
    if (nextStatus === value) return;
    const prev = value;
    startTransition(async () => {
      const result = await updateTaskStatus(taskId, nextStatus);
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      toast.success(`ステータスを「${STATUS_LABELS[nextStatus]}」に変更しました`, {
        action: {
          label: "元に戻す",
          onClick: () => {
            startTransition(async () => {
              const undo = await updateTaskStatus(taskId, prev);
              if (!undo.ok) toast.error(undo.message);
            });
          },
        },
      });
    });
  };

  return (
    <div
      onClick={stopPropagation ? (e) => e.stopPropagation() : undefined}
      className={className}
    >
      <Select value={value} onValueChange={handleChange}>
        <SelectTrigger
          size={size === "sm" ? "sm" : "default"}
          className="w-[7.5rem] bg-white"
          aria-label="ステータスを変更"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {TASK_STATUSES.map((status) => (
            <SelectItem key={status} value={status}>
              <span className="inline-flex items-center gap-1.5">
                <span className={cn("size-2 rounded-full", STATUS_COLORS[status].dot)} />
                {STATUS_LABELS[status]}
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
