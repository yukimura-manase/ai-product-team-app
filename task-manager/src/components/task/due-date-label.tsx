// 期限表示（UIコンポーネント仕様 3.4 / システム設計書 8.4）
// 期限切れ = 赤 + AlertCircle / 本日 = 橙 + Clock。色 + アイコンの二重符号化（色弱対応）

import { format, parseISO } from "date-fns";
import { AlertCircle, Clock } from "lucide-react";
import type { DueState } from "@/lib/date";
import { getToday } from "@/lib/date";
import { cn } from "@/lib/utils";

/** 相対 + 短縮表記（今日 / 明日 / M/d、年跨ぎは yyyy/M/d） */
export function formatDueDate(dueDate: string, today: string = getToday()): string {
  if (dueDate === today) return "今日";
  const d = parseISO(dueDate);
  const t = parseISO(today);
  if (format(new Date(t.getTime() + 86400000), "yyyy-MM-dd") === dueDate) return "明日";
  return d.getFullYear() === t.getFullYear() ? format(d, "M/d") : format(d, "yyyy/M/d");
}

export function DueDateLabel({
  dueDate,
  dueState,
  format: displayFormat = "relative",
  className,
}: {
  dueDate: string | null;
  dueState: DueState;
  format?: "relative" | "absolute";
  className?: string;
}) {
  if (dueDate === null) {
    return <span className={cn("text-xs text-slate-400", className)}>期限なし</span>;
  }
  const text =
    displayFormat === "absolute"
      ? format(parseISO(dueDate), "yyyy/MM/dd")
      : formatDueDate(dueDate);

  if (dueState === "overdue") {
    return (
      <span className={cn("inline-flex items-center gap-1 text-xs font-medium text-red-600", className)}>
        <AlertCircle className="size-3.5" />
        {text}
      </span>
    );
  }
  if (dueState === "today") {
    return (
      <span className={cn("inline-flex items-center gap-1 text-xs font-medium text-orange-600", className)}>
        <Clock className="size-3.5" />
        {text}
      </span>
    );
  }
  return <span className={cn("text-xs text-slate-500", className)}>{text}</span>;
}
