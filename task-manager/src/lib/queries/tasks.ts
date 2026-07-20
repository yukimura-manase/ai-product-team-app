// タスク取得クエリ（API設計書 Q-01〜Q-04）
// 絞り込み・並び替えは SQLite 側（where / orderBy）で実行する（NF-01）

import type { Prisma } from "@prisma/client";
import { PRIORITY_ORDER, type TaskPriority, type TaskStatus } from "@/lib/constants";
import { getEndOfThisWeek, getMonthRange, getToday } from "@/lib/date";
import { prisma } from "@/lib/db";
import type { ArchivedTaskItem, TaskDetail, TaskFilter, TaskListItem } from "@/lib/types";

const listInclude = {
  project: { select: { id: true, name: true } },
  tags: { select: { tag: { select: { id: true, name: true, color: true } } } },
} satisfies Prisma.TaskInclude;

type TaskRow = Prisma.TaskGetPayload<{ include: typeof listInclude }>;

function toListItem(row: TaskRow): TaskListItem {
  return {
    id: row.id,
    title: row.title,
    status: row.status as TaskStatus,
    priority: row.priority as TaskPriority,
    dueDate: row.dueDate,
    isArchived: row.isArchived,
    project: row.project,
    tags: row.tags.map((t) => t.tag),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function buildWhere(filter: TaskFilter): Prisma.TaskWhereInput {
  const conditions: Prisma.TaskWhereInput[] = [{ isArchived: false }];

  if (filter.projectId === "none") {
    conditions.push({ projectId: null });
  } else if (typeof filter.projectId === "number") {
    conditions.push({ projectId: filter.projectId });
  }
  if (filter.statuses && filter.statuses.length > 0) {
    conditions.push({ status: { in: [...filter.statuses] } });
  }
  if (filter.priorities && filter.priorities.length > 0) {
    conditions.push({ priority: { in: [...filter.priorities] } });
  }
  if (filter.tagIds && filter.tagIds.length > 0) {
    conditions.push({ tags: { some: { tagId: { in: filter.tagIds } } } });
  }
  if (filter.due) {
    const today = getToday();
    switch (filter.due) {
      case "overdue":
        conditions.push({ dueDate: { lt: today } }, { status: { not: "DONE" } });
        break;
      case "today":
        conditions.push({ dueDate: today });
        break;
      case "week":
        conditions.push({ dueDate: { gte: today, lte: getEndOfThisWeek(today) } });
        break;
      case "none":
        conditions.push({ dueDate: null });
        break;
    }
  }
  if (filter.keyword) {
    conditions.push({ title: { contains: filter.keyword } });
  }
  return { AND: conditions };
}

// Q-01 タスク一覧取得（絞り込み・並び替え）
export async function getTasks(filter: TaskFilter = {}): Promise<TaskListItem[]> {
  // 既定は「期限が近い順」（期限なしは末尾。システム設計書 5.1 v1.1）
  const sort = filter.sort ?? "dueDate";
  const order = filter.order ?? "asc";

  // 優先度は辞書順が論理順と一致しないため、取得後に定義順マップで安定ソート（DB設計書 5章)
  if (sort === "priority") {
    const rows = await prisma.task.findMany({
      where: buildWhere(filter),
      include: listInclude,
      orderBy: { createdAt: "desc" },
    });
    const items = rows.map(toListItem);
    items.sort((a, b) => {
      const diff = PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
      return order === "asc" ? diff : -diff;
    });
    return items;
  }

  const orderBy: Prisma.TaskOrderByWithRelationInput =
    sort === "dueDate" ? { dueDate: { sort: order, nulls: "last" } } : { [sort]: order };

  const rows = await prisma.task.findMany({
    where: buildWhere(filter),
    include: listInclude,
    orderBy,
  });
  return rows.map(toListItem);
}

// Q-02 タスク詳細取得（存在しない場合は null）
export async function getTaskById(id: number): Promise<TaskDetail | null> {
  const row = await prisma.task.findUnique({
    where: { id },
    include: listInclude,
  });
  if (!row) return null;
  return { ...toListItem(row), note: row.note, completedAt: row.completedAt };
}

// Q-03 カレンダー用月間タスク取得（期限あり・未アーカイブのみ）
export async function getTasksForMonth(
  month: string,
  filter?: Pick<TaskFilter, "projectId" | "tagIds">,
): Promise<TaskListItem[]> {
  const { start, end } = getMonthRange(month);
  const conditions: Prisma.TaskWhereInput[] = [
    { isArchived: false },
    { dueDate: { gte: start, lte: end } },
  ];
  if (filter?.projectId === "none") {
    conditions.push({ projectId: null });
  } else if (typeof filter?.projectId === "number") {
    conditions.push({ projectId: filter.projectId });
  }
  if (filter?.tagIds && filter.tagIds.length > 0) {
    conditions.push({ tags: { some: { tagId: { in: filter.tagIds } } } });
  }
  const rows = await prisma.task.findMany({
    where: { AND: conditions },
    include: listInclude,
    orderBy: { dueDate: "asc" },
  });
  return rows.map(toListItem);
}

// Q-04 アーカイブ済みタスク一覧取得（completedAt 降順。表示用に completedAt を含める）
export async function getArchivedTasks(): Promise<ArchivedTaskItem[]> {
  const rows = await prisma.task.findMany({
    where: { isArchived: true },
    include: listInclude,
    orderBy: { completedAt: { sort: "desc", nulls: "last" } },
  });
  return rows.map((row) => ({ ...toListItem(row), completedAt: row.completedAt }));
}
