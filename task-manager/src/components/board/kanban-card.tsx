"use client";

// カンバンカード（ワイヤーフレーム S-02: タイトル・優先度・期限・タグのみ）

import { useDraggable } from "@dnd-kit/core";
import { getDueState, getToday } from "@/lib/date";
import type { TaskListItem } from "@/lib/types";
import { DueDateLabel } from "@/components/task/due-date-label";
import { PriorityBadge } from "@/components/task/priority-badge";
import { TagChip } from "@/components/task/tag-chip";
import { cn } from "@/lib/utils";

export function KanbanCardBody({
  task,
  showProject,
  dragging = false,
}: {
  task: TaskListItem;
  showProject: boolean;
  dragging?: boolean;
}) {
  const dueState = getDueState(task, getToday());
  const isDone = task.status === "DONE";
  return (
    <div
      className={cn(
        "flex flex-col gap-1.5 rounded-lg border border-slate-200 bg-white p-3 shadow-sm",
        !dragging && "hover:border-slate-300 hover:shadow-md",
        dueState === "overdue" && "border-l-4 border-l-red-500 bg-red-50",
        dueState === "today" && "border-l-4 border-l-orange-400 bg-orange-50",
        dragging && "rotate-1 scale-[1.02] shadow-lg",
      )}
    >
      <p
        className={cn(
          "text-sm font-medium",
          isDone ? "text-slate-400 line-through" : "text-slate-800",
        )}
      >
        {task.title}
      </p>
      <div className="flex items-center gap-2">
        <PriorityBadge priority={task.priority} showLabel={false} />
        <DueDateLabel
          dueDate={task.dueDate}
          dueState={isDone ? (task.dueDate ? "normal" : "none") : dueState}
        />
      </div>
      {task.tags.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {task.tags.map((tag) => (
            <TagChip key={tag.id} tag={tag} />
          ))}
        </div>
      )}
      {showProject && task.project && (
        <p className="text-xs text-slate-400">{task.project.name}</p>
      )}
    </div>
  );
}

export function KanbanCard({
  task,
  showProject,
  onOpenDetail,
}: {
  task: TaskListItem;
  showProject: boolean;
  onOpenDetail: (id: number) => void;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: task.id,
  });

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      onClick={() => {
        if (!isDragging) onOpenDetail(task.id);
      }}
      className={cn("cursor-grab touch-none", isDragging && "opacity-40")}
    >
      <KanbanCardBody task={task} showProject={showProject} />
    </div>
  );
}
