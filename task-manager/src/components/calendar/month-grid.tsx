"use client";

// 月間グリッド（date-fns 自前実装。ワイヤーフレーム S-03）… F-09, F-12
// 月曜始まり 6 週固定。前月・翌月の日はグレーアウトするがタスクは表示する

import { useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { addDays, format, parseISO, startOfWeek } from "date-fns";
import { AlertCircle, Clock } from "lucide-react";
import { getDueState, getToday } from "@/lib/date";
import type { TagDto, TaskListItem } from "@/lib/types";
import { TaskFormDialog } from "@/components/task/task-form-dialog";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { buildQuery } from "@/lib/query-string";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["月", "火", "水", "木", "金", "土", "日"];
const MAX_VISIBLE = 3;

const PRIORITY_DOT: Record<string, string> = {
  HIGH: "bg-red-500",
  MEDIUM: "bg-yellow-500",
  LOW: "bg-slate-400",
};

function TaskBar({
  task,
  today,
  onClick,
}: {
  task: TaskListItem;
  today: string;
  onClick: () => void;
}) {
  const dueState = getDueState(task, today);
  const isDone = task.status === "DONE";

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className={cn(
        "flex w-full items-center gap-1 truncate rounded px-1.5 py-0.5 text-left text-xs",
        isDone && "bg-slate-100 text-slate-400 line-through",
        !isDone && dueState === "overdue" && "bg-red-600 font-medium text-white",
        !isDone && dueState === "today" && "bg-orange-100 font-medium text-orange-800",
        !isDone &&
          dueState !== "overdue" &&
          dueState !== "today" &&
          "border border-slate-200 bg-white text-slate-700 hover:border-slate-300",
      )}
      title={task.title}
    >
      {!isDone && dueState === "overdue" && <AlertCircle className="size-3 shrink-0" />}
      {!isDone && dueState === "today" && <Clock className="size-3 shrink-0" />}
      {!isDone && dueState !== "overdue" && dueState !== "today" && (
        <span
          className={cn("size-1.5 shrink-0 rounded-full", PRIORITY_DOT[task.priority])}
        />
      )}
      <span className="truncate">{task.title}</span>
    </button>
  );
}

export function MonthGrid({
  month,
  tasks,
  projects,
  tags,
}: {
  month: string;
  tasks: TaskListItem[];
  projects: { id: number; name: string }[];
  tags: Pick<TagDto, "id" | "name" | "color">[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [createDate, setCreateDate] = useState<string | null>(null);
  const today = getToday();

  const days = useMemo(() => {
    const gridStart = startOfWeek(parseISO(`${month}-01`), { weekStartsOn: 1 });
    return Array.from({ length: 42 }, (_, i) => format(addDays(gridStart, i), "yyyy-MM-dd"));
  }, [month]);

  const tasksByDate = useMemo(() => {
    const map = new Map<string, TaskListItem[]>();
    for (const task of tasks) {
      if (!task.dueDate) continue;
      const list = map.get(task.dueDate) ?? [];
      list.push(task);
      map.set(task.dueDate, list);
    }
    return map;
  }, [tasks]);

  const openDetail = (id: number) => {
    router.push(`${pathname}${buildQuery(searchParams, { task: String(id) })}`);
  };

  return (
    <>
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
        <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50">
          {WEEKDAYS.map((d) => (
            <div key={d} className="py-1.5 text-center text-xs font-medium text-slate-500">
              {d}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {days.map((date, i) => {
            const inMonth = date.startsWith(month);
            const isToday = date === today;
            const dayTasks = tasksByDate.get(date) ?? [];
            const visible = dayTasks.slice(0, MAX_VISIBLE);
            const overflow = dayTasks.length - visible.length;
            return (
              <div
                key={date}
                onClick={() => setCreateDate(date)}
                className={cn(
                  "flex min-h-24 cursor-pointer flex-col gap-1 border-slate-100 p-1.5",
                  i % 7 !== 6 && "border-r",
                  i < 35 && "border-b",
                  inMonth ? "bg-white hover:bg-slate-50" : "bg-slate-50/70",
                )}
              >
                <span
                  className={cn(
                    "flex size-6 items-center justify-center rounded-full text-xs tabular-nums",
                    isToday
                      ? "bg-blue-600 font-medium text-white"
                      : inMonth
                        ? "text-slate-700"
                        : "text-slate-400",
                  )}
                >
                  {Number(date.slice(8, 10))}
                </span>
                {visible.map((task) => (
                  <TaskBar
                    key={task.id}
                    task={task}
                    today={today}
                    onClick={() => openDetail(task.id)}
                  />
                ))}
                {overflow > 0 && (
                  <Popover>
                    <PopoverTrigger asChild>
                      <button
                        type="button"
                        onClick={(e) => e.stopPropagation()}
                        className="rounded px-1.5 py-0.5 text-left text-xs text-slate-500 hover:bg-slate-100"
                      >
                        +{overflow}件
                      </button>
                    </PopoverTrigger>
                    <PopoverContent
                      className="flex w-64 flex-col gap-1 p-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <p className="px-1 text-xs font-medium text-slate-500">
                        {format(parseISO(date), "M月d日")} のタスク
                      </p>
                      {dayTasks.map((task) => (
                        <TaskBar
                          key={task.id}
                          task={task}
                          today={today}
                          onClick={() => openDetail(task.id)}
                        />
                      ))}
                    </PopoverContent>
                  </Popover>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 日付セルの空き部分クリック → その日を期限に初期設定した S-04（ワイヤーフレーム S-03 #6） */}
      <TaskFormDialog
        open={createDate !== null}
        onOpenChange={(open) => {
          if (!open) setCreateDate(null);
        }}
        projects={projects}
        tags={tags}
        defaultDueDate={createDate}
      />
    </>
  );
}
