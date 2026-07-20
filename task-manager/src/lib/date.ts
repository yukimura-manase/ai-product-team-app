// 期限判定ユーティリティ（システム設計書 8章）
// 期限は "YYYY-MM-DD" 文字列で保持し、文字列比較で判定する（TZ事故の構造的排除）

import { endOfMonth, endOfWeek, format, parseISO } from "date-fns";
import type { TaskStatus } from "@/lib/constants";

export type DueState = "overdue" | "today" | "normal" | "none";

export type DueCheckTask = {
  dueDate: string | null;
  status: TaskStatus;
  isArchived: boolean;
};

/** ローカルTZの現在日付を "yyyy-MM-dd" で返す */
export function getToday(now: Date = new Date()): string {
  return format(now, "yyyy-MM-dd");
}

/** today を含む週（月曜始まり）の日曜日を "yyyy-MM-dd" で返す */
export function getEndOfThisWeek(today: string = getToday()): string {
  return format(endOfWeek(parseISO(today), { weekStartsOn: 1 }), "yyyy-MM-dd");
}

/** 期限切れ: 期限あり かつ 期限 < 今日 かつ 未完了 かつ 未アーカイブ */
export function isOverdue(task: DueCheckTask, today: string = getToday()): boolean {
  return (
    task.dueDate !== null &&
    task.dueDate < today &&
    task.status !== "DONE" &&
    !task.isArchived
  );
}

/** 本日期限: 期限あり かつ 期限 = 今日 かつ 未完了 かつ 未アーカイブ */
export function isDueToday(task: DueCheckTask, today: string = getToday()): boolean {
  return (
    task.dueDate !== null &&
    task.dueDate === today &&
    task.status !== "DONE" &&
    !task.isArchived
  );
}

/** 今週期限: 今日〜今週日曜（期限切れは含めない）かつ 未完了・未アーカイブ */
export function isDueThisWeek(task: DueCheckTask, today: string = getToday()): boolean {
  if (task.dueDate === null || task.status === "DONE" || task.isArchived) {
    return false;
  }
  return today <= task.dueDate && task.dueDate <= getEndOfThisWeek(today);
}

/** 優先順 overdue > today > normal で1値に集約。期限なしは "none" */
export function getDueState(task: DueCheckTask, today: string = getToday()): DueState {
  if (task.dueDate === null) return "none";
  if (isOverdue(task, today)) return "overdue";
  if (isDueToday(task, today)) return "today";
  return "normal";
}

/** "YYYY-MM" の月初・月末を "yyyy-MM-dd" で返す（Q-03 の範囲検索用） */
export function getMonthRange(month: string): { start: string; end: string } {
  const first = parseISO(`${month}-01`);
  return { start: `${month}-01`, end: format(endOfMonth(first), "yyyy-MM-dd") };
}

/** 当月を "yyyy-MM" で返す */
export function getCurrentMonth(now: Date = new Date()): string {
  return format(now, "yyyy-MM");
}
