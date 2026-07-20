"use client";

// カンバン 1 列（ドロップ領域。ワイヤーフレーム S-02）

import { useDroppable } from "@dnd-kit/core";
import type { ReactNode } from "react";
import { STATUS_COLORS, STATUS_LABELS, type TaskStatus } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function KanbanColumn({
  status,
  count,
  children,
  footer,
}: {
  status: TaskStatus;
  count: number;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status });

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-2">
      <div className="flex items-center gap-2 px-1">
        <span className={cn("size-2.5 rounded-full", STATUS_COLORS[status].dot)} />
        <span className="text-sm font-medium text-slate-700">
          {STATUS_LABELS[status]}
        </span>
        <span className="text-xs tabular-nums text-slate-500">({count})</span>
      </div>
      <div
        ref={setNodeRef}
        data-status={status}
        className={cn(
          "flex min-h-40 flex-1 flex-col gap-2 rounded-lg bg-slate-100/60 p-2 transition-colors",
          isOver && "bg-slate-200/70 outline-2 outline-dashed outline-slate-300",
        )}
      >
        {count === 0 && !isOver && (
          <p className="py-6 text-center text-xs text-slate-400">タスクなし</p>
        )}
        {children}
        {footer}
      </div>
    </div>
  );
}
